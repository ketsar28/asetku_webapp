"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { thumb } from "@/lib/asset-photo";
import { charges, saleCharges } from "@/lib/pricing";
import AvailabilityCalendar from "../AvailabilityCalendar";
import { toast } from "../dialog";
import { Icon } from "../icons";
import { api, Badge, Empty, ErrorBox, Field, Modal, parseSpecs, merek, rp, Skeleton, tgl, todayLocal, useDebounced } from "../ui";

const unit = (a: any) => (a.rentalUnit === "month" ? "bulan" : "hari");
const forSale = (a: any) => a.status === "available" && Number(a.salePrice) > 0;
const saleOnly = (a: any) => Number(a.salePrice) > 0 && !(Number(a.rentalRate) > 0); // hanya dijual, tidak disewakan
const canRent = (a: any) => a.status === "available" && !saleOnly(a);
/** Tarif disetarakan per hari supaya sewa harian dan bulanan bisa diurutkan bersama. */
const perDay = (a: any) => (saleOnly(a) ? Infinity : Number(a.rentalRate) / (a.rentalUnit === "month" ? 30 : 1));
const SORT: Record<string, [string, (a: any, b: any) => number]> = { new: ["Terbaru", () => 0], name: ["Nama A–Z", (a, b) => a.name.localeCompare(b.name)], low: ["Sewa termurah", (a, b) => perDay(a) - perDay(b)], high: ["Sewa termahal", (a, b) => (saleOnly(b) ? -1 : perDay(b)) - (saleOnly(a) ? -1 : perDay(a))] };
const PAGE = 24, KEY = "keranjang";

export default function Catalog() {
  const router = useRouter(), deep = Number(useSearchParams().get("aset")) || 0;
  const [assets, setAssets] = useState<any[] | null>(null), [err, setErr] = useState(""), [cat, setCat] = useState(""), [q, setQ] = useState(""), [sort, setSort] = useState("new"), [n, setN] = useState(PAGE), dq = useDebounced(q.trim().toLowerCase(), 120);
  const [cart, setCart] = useState<number[]>([]), [buy, setBuy] = useState<number[]>([]), [open, setOpen] = useState<"" | "rent" | "buy">(""), [d, setD] = useState({ start: "", end: "" }), [agree, setAgree] = useState(false), [formErr, setFormErr] = useState(""), [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<any>(null);
  const load = () => api("/api/assets").then((x) => { setAssets(x); setErr(""); }).catch((e) => setErr(e.message));
  const show = (a: any) => { setInfo(a); api(`/api/assets/${a.id}`).then((x) => setInfo((i: any) => (i?.id === x.id ? { ...x, ready: true } : i))).catch((e) => { setInfo(null); setErr(e.message); }); };
  useEffect(() => { load(); try { const s = JSON.parse(sessionStorage.getItem(KEY) ?? "{}"); setCart(s.cart ?? []); setBuy(s.buy ?? []); } catch {} }, []);
  useEffect(() => { if (!deep || !assets) return; const a = assets.find((x) => x.id === deep); if (a) show(a); else api(`/api/assets/${deep}`).then((x) => setInfo({ ...x, ready: true })).catch((e) => setErr(e.message)); }, [deep, assets]); // aset yang sedang dipinjam tidak ada di daftar, tetapi kalendernya tetap bisa dilihat
  // Keranjang ikut tersimpan selama tab terbuka, jadi tidak hilang saat pindah halaman
  const save = (c: number[], b: number[]) => { setCart(c); setBuy(b); sessionStorage.setItem(KEY, JSON.stringify({ cart: c, buy: b })); };
  const toggle = (id: number) => save(cart.includes(id) ? cart.filter((x) => x !== id) : [...cart, id], buy.filter((x) => x !== id));
  const toggleBuy = (id: number) => save(cart.filter((x) => x !== id), buy.includes(id) ? buy.filter((x) => x !== id) : [...buy, id]);
  const all = assets ?? [], cats = useMemo(() => Array.from(all.reduce((m, a) => m.set(a.category.name, (m.get(a.category.name) ?? 0) + 1), new Map<string, number>())) as [string, number][], [assets]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = useMemo(() => all.filter((a) => (cat === "__sale" ? forSale(a) : !cat || a.category.name === cat) && (!dq || `${a.name} ${a.assetCode} ${a.brand ?? ""} ${a.model ?? ""} ${a.location ?? ""}`.toLowerCase().includes(dq))).sort(SORT[sort][1]), [assets, cat, dq, sort]); // eslint-disable-line react-hooks/exhaustive-deps
  const picked = all.filter((a) => cart.includes(a.id) && canRent(a)), buying = all.filter((a) => buy.includes(a.id) && forSale(a));
  const buyTotal = buying.reduce((t, a) => t + Number(a.salePrice), 0), buyVat = buying.reduce((t, a) => t + saleCharges(Number(a.salePrice), false).vat, 0);
  const days = d.start && d.end && d.end >= d.start ? Math.round((+new Date(d.end) - +new Date(d.start)) / 86400000) + 1 : 0;
  const fee = (a: any) => Number(a.rentalRate) * (a.rentalUnit === "month" ? Math.ceil(days / 30) : days), rentSum = picked.reduce((t, a) => t + fee(a), 0), vatSum = picked.reduce((t, a) => t + charges(fee(a), false).vat, 0);
  const start = (k: "rent" | "buy") => { setOpen(k); setFormErr(""); setAgree(false); };
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setFormErr(""); setBusy(true); const f = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (open === "rent") { const r = await api("/api/loans", "POST", { ...f, startDate: d.start, expectedReturnDate: d.end, assetIds: picked.map((a) => a.id), terms: agree }); save([], buy); router.push(`/checkout?group=${r.groupNo}`); }
      else { const r = await api("/api/purchases", "POST", { ...f, assetIds: buying.map((a) => a.id), terms: agree }); save(cart, []); router.push(`/buy-checkout?group=${r.groupNo}`); }
    } catch (x: any) { setFormErr(x.message); setBusy(false); load(); }
  }
  const Price = ({ a }: { a: any }) => <div>{saleOnly(a) ? null : <p className="font-extrabold text-ink">{Number(a.rentalRate) > 0 ? <>{rp(a.rentalRate)} <span className="whitespace-nowrap text-xs font-medium text-slate-500">/ {unit(a)}</span></> : "Gratis"}</p>}{forSale(a) && <p className={saleOnly(a) ? "font-extrabold text-ink" : "text-xs text-slate-500"}>{saleOnly(a) ? rp(a.salePrice) : `atau beli ${rp(a.salePrice)}`}</p>}</div>;
  const line = (a: any, harga: string, hapus: () => void) => <li key={a.id} className="flex items-center gap-3 p-2"><img src={thumb(a.imageUrl) || "/logo.png"} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover max-[379px]:hidden" /><span className="min-w-0 flex-1"><span className="block font-medium leading-snug">{a.name}</span><span className="text-xs text-slate-500">{a.assetCode}</span></span><b className="shrink-0 tabular-nums">{harga}</b><button type="button" aria-label={`Hapus ${a.name}`} className="rounded p-1 text-red-700 hover:bg-red-50" onClick={hapus}><Icon n="x" s={16} /></button></li>;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3"><div className="mr-auto"><h1 className="text-2xl font-extrabold text-ink">Katalog aset</h1><p className="text-sm text-slate-500">{assets ? `${list.length} aset` : "Memuat katalog"}{cat && cat !== "__sale" ? ` di ${cat}` : ""}</p></div>
        <label className="relative w-full sm:w-72"><span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-slate-400"><Icon n="search" s={18} /></span><input className="inp pl-10" placeholder="Cari nama, kode, merek, lokasi" aria-label="Cari aset" value={q} onChange={(e) => { setQ(e.target.value); setN(PAGE); }} /></label>
        <select className="inp w-auto" aria-label="Urutkan" value={sort} onChange={(e) => setSort(e.target.value)}>{Object.entries(SORT).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></div>
      <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap">{[["", all.length] as [string, number], ...cats, ["__sale", all.filter(forSale).length] as [string, number]].map(([c, k]) => <button key={c} aria-pressed={cat === c} onClick={() => { setCat(c); setN(PAGE); }} className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${cat === c ? "border-ink bg-ink text-white" : "border-slate-300 bg-white hover:border-moss"}`}>{c === "__sale" ? "Bisa dibeli" : c || "Semua"}<span className={`text-xs ${cat === c ? "text-white/70" : "text-slate-400"}`}>{k}</span></button>)}</div>
      {err && <ErrorBox text={err} retry={load} />}
      {!assets ? !err && <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-72" />)}</div> : list.length === 0 ? <div className="card"><Empty icon="search" text="Tidak ada aset yang cocok dengan pencarian ini."><button className="btn-ghost" onClick={() => { setQ(""); setCat(""); }}>Hapus filter</button></Empty></div> :
        <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">{list.slice(0, n).map((a) => { const on = cart.includes(a.id), onBuy = buy.includes(a.id); return (
          <article key={a.id} className={`card-hover group flex flex-col overflow-hidden rounded-2xl border bg-white ${on || onBuy ? "border-moss ring-2 ring-moss/30" : "border-slate-200"}`}>
            <button onClick={() => show(a)} className="relative block overflow-hidden text-left" aria-label={`Detail ${a.name}`}>{a.imageUrl ? <img src={thumb(a.imageUrl)} alt={a.name} loading="lazy" className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="grid aspect-[4/3] place-items-center bg-ink text-4xl font-extrabold text-white/80">{a.name.slice(0, 2).toUpperCase()}</div>}
              {a.status !== "available" && <span className="absolute left-2 top-2"><Badge v={a.status} /></span>}{(on || onBuy) && <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-moss text-white shadow animate-[pop_.2s_ease-out]"><Icon n="check" s={18} /></span>}</button>
            <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4"><div><button onClick={() => show(a)} className="line-clamp-2 min-h-6 text-left font-bold leading-snug hover:text-moss">{a.name}</button><p className="mt-0.5 truncate text-xs text-slate-500">{[a.assetCode, merek(a)].filter(Boolean).join(" • ")}</p></div>
              {a.location && <p className="flex items-center gap-1 truncate text-xs text-slate-500"><Icon n="pin" s={13} />{a.location}</p>}
              <div className="mt-auto space-y-2 pt-1"><Price a={a} />
                {canRent(a) && <button className={`w-full ${on ? "btn-ghost justify-center !border-moss !text-moss" : "btn"}`} onClick={() => { toggle(a.id); if (!on) toast(`${a.name} masuk keranjang sewa.`); }}>{on ? "Batal pilih" : "Sewa"}</button>}
                {forSale(a) && <button className={`w-full ${onBuy ? "btn-ghost justify-center !border-moss !text-moss" : saleOnly(a) ? "btn" : "btn-ghost justify-center"}`} onClick={() => { toggleBuy(a.id); if (!onBuy) toast(`${a.name} masuk keranjang beli.`); }}>{onBuy ? "Batal beli" : "Beli"}</button>}</div></div>
          </article>); })}</div>}
      {list.length > n && <button className="btn-ghost mx-auto block" onClick={() => setN(n + PAGE)}>Tampilkan {Math.min(PAGE, list.length - n)} aset lagi dari {list.length - n}</button>}
      {(picked.length > 0 || buying.length > 0) && <div className="slide-up sticky bottom-3 z-30 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl bg-ink p-3 text-white shadow-2xl sm:px-5">
        {picked.length > 0 && <div className="flex flex-1 items-center justify-between gap-3"><p className="text-sm"><b>{picked.length} aset</b> untuk disewa</p><button className="btn !bg-leaf !text-ink hover:!bg-white" onClick={() => start("rent")}>Atur tanggal</button></div>}
        {buying.length > 0 && <div className="flex flex-1 items-center justify-between gap-3"><p className="text-sm"><b>{buying.length} aset</b> dibeli, {rp(buyTotal)}</p><button className="btn !bg-white !text-ink" onClick={() => start("buy")}>Lanjut beli</button></div>}</div>}

      {info && <Modal title={info.name} onClose={() => setInfo(null)}><div className="space-y-4 text-sm">
        {info.imageUrl && <img src={info.imageUrl} alt={info.name} className="aspect-[4/3] w-full rounded-xl object-cover" style={{ background: `url(${thumb(info.imageUrl)}) center/cover` }} />}
        <div className="flex flex-wrap items-center gap-2"><Badge v={info.status} /><span className="text-slate-500">{info.assetCode} • {info.category.name}{info.location ? ` • ${info.location}` : ""}</span></div>
        <div className="grid grid-cols-2 gap-3">{!saleOnly(info) && <div className="rounded-xl bg-paper p-3"><p className="text-xs text-slate-500">Sewa per {unit(info)}</p><p className="text-lg font-extrabold text-moss">{Number(info.rentalRate) > 0 ? rp(info.rentalRate) : "Gratis"}</p></div>}{forSale(info) && <div className="rounded-xl bg-paper p-3"><p className="text-xs text-slate-500">Harga beli</p><p className="text-lg font-extrabold text-ink">{rp(info.salePrice)}</p></div>}</div>
        <p className="text-xs text-slate-500">Harga belum termasuk PPN 11%.</p>
        {!info.ready ? <div className="space-y-2"><Skeleton /><Skeleton /><Skeleton className="h-4 w-2/3" /></div> : <>{info.description && <p className="leading-relaxed text-slate-700">{info.description}</p>}
          {!saleOnly(info) && <AvailabilityCalendar assetId={info.id} />}
          {parseSpecs(info.specs).length > 0 && <div><p className="mb-1 font-bold">Spesifikasi</p><dl className="divide-y rounded-lg border">{parseSpecs(info.specs).map(([k, v], i) => <div key={i} className="grid grid-cols-[2fr_3fr] gap-3 px-3 py-2"><dt className="text-slate-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl></div>}</>}
        {info.status !== "available" && <p className="rounded-xl bg-amber-50 p-3 text-amber-800">{info.status === "borrowed" ? "Aset ini sedang disewa. Lihat kalender untuk tanggal yang masih kosong, lalu cek katalog lagi setelah aset dikembalikan." : "Aset ini sudah tidak tersedia."}</p>}
        <div className="grid gap-2 sm:grid-cols-2">{canRent(info) && <button className="btn" onClick={() => { if (!cart.includes(info.id)) toggle(info.id); setInfo(null); }}>{cart.includes(info.id) ? "Sudah di keranjang sewa" : "Sewa aset ini"}</button>}{forSale(info) && <button className={saleOnly(info) ? "btn" : "btn-ghost justify-center"} onClick={() => { if (!buy.includes(info.id)) toggleBuy(info.id); setInfo(null); }}>{buy.includes(info.id) ? "Sudah di keranjang beli" : "Beli aset ini"}</button>}</div>
      </div></Modal>}

      {open && (open === "rent" ? picked : buying).length > 0 && <Modal title={open === "rent" ? "Ajukan sewa" : "Ajukan pembelian"} onClose={() => setOpen("")}><form onSubmit={submit} className="space-y-4">
        {formErr && <ErrorBox text={formErr} />}
        <ul className="max-h-56 divide-y overflow-y-auto rounded-lg border text-sm">{open === "rent" ? picked.map((a) => line(a, days ? rp(fee(a)) : Number(a.rentalRate) ? `${rp(a.rentalRate)}/${unit(a)}` : "Gratis", () => toggle(a.id))) : buying.map((a) => line(a, rp(a.salePrice), () => toggleBuy(a.id)))}</ul>
        {open === "rent" && <><div className="grid grid-cols-2 gap-3"><Field l="Tanggal mulai" req><input type="date" min={todayLocal()} className="inp" required value={d.start} onChange={(e) => setD({ start: e.target.value, end: d.end && d.end < e.target.value ? e.target.value : d.end })} /></Field><Field l="Tanggal selesai" req><input type="date" min={d.start || todayLocal()} className="inp" required value={d.end} onChange={(e) => setD({ ...d, end: e.target.value })} /></Field></div>
          <div className="flex flex-wrap gap-2">{([[1, "1 hari"], [3, "3 hari"], [7, "1 minggu"], [30, "30 hari"]] as [number, string][]).map(([k, l]) => <button key={k} type="button" className="btn-ghost" onClick={() => { const s = d.start || todayLocal(); setD({ start: s, end: new Date(+new Date(s) + (k - 1) * 86400000).toISOString().slice(0, 10) }); }}>{l}</button>)}</div></>}
        <Field l="Keperluan" req><textarea name="purpose" rows={2} className="inp" required placeholder={open === "rent" ? "Misalnya: rapat kerja divisi pemasaran" : "Misalnya: kebutuhan kantor cabang"} /></Field>
        <dl className="space-y-1 rounded-xl bg-paper p-3 text-sm">{(open === "rent" ? [["Lama sewa", days ? `${days} hari, sampai ${tgl(d.end)}` : "Pilih tanggal"], ["Biaya sewa", days ? rp(rentSum) : "-"], ["PPN 11%", days ? rp(vatSum) : "-"]] : [["Harga barang", rp(buyTotal)], ["PPN 11%", rp(buyVat)]]).map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-slate-600">{k}</dt><dd className="tabular-nums">{v}</dd></div>)}<div className="flex justify-between border-t pt-2 font-extrabold"><dt>Total</dt><dd className="text-moss">{open === "rent" ? (days ? rp(rentSum + vatSum) : "-") : rp(buyTotal + buyVat)}</dd></div></dl>
        <p className="text-xs text-slate-500">Asuransi barang bisa ditambahkan di halaman pembayaran. Kamu bisa membayar lewat transfer, QRIS, saldo dompet, atau tunai saat mengambil aset.</p>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>Saya menyetujui <Link href="/terms" target="_blank" className="link">syarat dan ketentuan</Link>{open === "buy" && <> dan memahami bahwa aset ini <b>dibeli, bukan disewa</b></>}.</span></label>
        <button className="btn w-full" disabled={busy || !agree || (open === "rent" && !days)}>{busy ? "Mengirim…" : open === "rent" ? "Ajukan sewa" : "Ajukan pembelian"}</button></form></Modal>}
    </div>
  );
}
