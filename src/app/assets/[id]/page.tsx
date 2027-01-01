"use client";
// Kartu lengkap satu aset: data umum, kartu finansial, jadwal sewa, perawatan, dan riwayat.
import Link from "next/link";
import { useEffect, useState } from "react";
import AvailabilityCalendar from "../../AvailabilityCalendar";
import { TrendChart } from "../../charts";
import { Icon } from "../../icons";
import { useMe } from "../../session";
import { api, Badge, Empty, ErrorBox, Loading, parseSpecs, rp, Stat, tgl } from "../../ui";
export default function AssetDetail({ params }: { params: { id: string } }) {
  const admin = useMe()?.role === "admin", [a, setA] = useState<any>(null), [err, setErr] = useState("");
  const load = () => api(`/api/assets/${params.id}`).then((x) => { setA(x); setErr(""); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [params.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const back = <Link href="/assets" className="inline-flex min-h-8 items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-moss print:hidden"><Icon n="back" s={16} />Kelola aset</Link>;
  if (!a) return <div className="space-y-4">{back}{err ? <ErrorBox text={err} retry={load} /> : <Loading cards={4} rows={6} />}</div>;
  const f = a.finance, pct = f.cost ? Math.max(0, Math.min(100, (f.net / f.cost) * 100)) : 0, info: [string, React.ReactNode][] = [["Kategori", a.category.name], ["Merek / model", [a.brand, a.model].filter((x: string) => x && x !== "-").join(" ") || "-"], ["Nomor seri", a.serialNumber || "-"], ["Lokasi", a.location || "-"], ["Tanggal beli", a.purchaseDate ? tgl(a.purchaseDate) : "-"], ["Tarif sewa", Number(a.rentalRate) ? `${rp(a.rentalRate)} / ${a.rentalUnit === "month" ? "bulan" : "hari"}` : "-"], ["Harga jual", a.salePrice ? rp(a.salePrice) : "-"]];
  return (
    <div className="space-y-4">{back}
      <div className="card grid gap-5 p-5 md:grid-cols-[280px_1fr]">
        {a.imageUrl ? <img src={a.imageUrl} alt={a.name} className="aspect-[4/3] w-full rounded-xl object-cover" /> : <div className="grid aspect-[4/3] place-items-center rounded-xl bg-ink text-5xl font-extrabold text-white/80">{a.name.slice(0, 2).toUpperCase()}</div>}
        <div><div className="flex flex-wrap items-start gap-3"><div className="mr-auto"><p className="font-mono text-xs text-slate-500">{a.assetCode}</p><h1 className="text-2xl font-extrabold text-ink">{a.name}</h1><div className="mt-2 flex gap-2"><Badge v={a.status} /><Badge v={a.condition} /></div></div>
          <div className="flex flex-wrap gap-2 print:hidden">{admin && <Link className="btn-ghost" href={`/finance?asset=${a.id}`}><Icon n="chart" s={16} />Mutasi kas</Link>}<button className="btn-ghost" onClick={() => print()}>Cetak</button><Link className="btn" href={`/assets?ubah=${a.id}`}>Ubah data</Link></div></div>
          <dl className="mt-4 grid gap-x-8 text-sm sm:grid-cols-2">{info.map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-slate-100 py-1.5"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}</dl>{a.description && <p className="mt-3 text-sm leading-relaxed text-slate-600">{a.description}</p>}</div></div>
      <section className="space-y-3"><h2 className="text-lg font-bold text-ink">Kartu finansial</h2>
        <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Harga perolehan" value={f.cost} fmt={rp} icon="tag" hint={f.book != null ? `nilai buku ${rp(f.book)}` : "belum diisi"} /><Stat label="Pendapatan sewa & denda" value={f.revenue} fmt={rp} icon="cash" tone="good" hint={f.refund ? `refund ${rp(f.refund)}` : "sejak aset tercatat"} /><Stat label="Biaya perawatan" value={f.maintenance} fmt={rp} icon="wrench" tone="warn" /><Stat label="Laba bersih aset" value={f.net} fmt={rp} icon="chart" tone="dark" hint={f.roi == null ? "ROI belum bisa dihitung" : `ROI ${(f.roi * 100).toFixed(1)}%`} /></div>
        <div className="grid gap-4 lg:grid-cols-3"><div className="card lg:col-span-2"><p className="mb-3 font-bold">Uang masuk dan keluar aset ini</p><TrendChart data={f.months} label={`Arus kas ${a.name} 12 bulan`} series={[{ key: "income", name: "Masuk", color: "#078A4B" }, { key: "expense", name: "Keluar", color: "#DC2626", striped: true }]} /></div>
          <div className="card space-y-4 text-sm"><p className="font-bold">Balik modal</p>{f.cost ? <><div><div className="h-3 overflow-hidden rounded-full bg-paper"><div className="grow-x h-3 rounded-full bg-moss" style={{ width: `${Math.max(1, pct)}%` }} /></div><p className="mt-2 text-slate-600"><b className="text-ink">{pct.toFixed(1)}%</b> harga perolehan sudah kembali.</p></div><p className="text-slate-600">{f.paybackMonths === 0 ? "Aset ini sudah balik modal." : f.paybackMonths ? `Dengan laju sekarang, balik modal sekitar ${f.paybackMonths} bulan lagi.` : "Belum ada laba, jadi waktu balik modal belum bisa diperkirakan."}</p>{f.lifeMonths != null && <p className="border-t pt-3 text-slate-600">Umur pakai {f.ageMonths} dari {f.lifeMonths} bulan. Akumulasi penyusutan {rp(f.accumulated)}.</p>}</> : <p className="text-slate-600">Isi harga beli aset supaya balik modal dan penyusutan bisa dihitung.</p>}</div></div></section>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="card"><p className="mb-2 font-bold">Sewa terakhir</p>{a.loans.length === 0 ? <Empty icon="swap" text="Aset ini belum pernah disewa." /> : <ul className="divide-y text-sm">{a.loans.map((l: any) => <li key={l.id} className="flex items-center justify-between gap-3 py-2"><span><b>{l.user.name}</b><span className="block text-xs text-slate-500">{tgl(l.startDate)} – {tgl(l.expectedReturnDate)} • {l.requestNumber}</span></span><Badge v={l.status} /></li>)}</ul>}</div>
        <div className="card"><p className="mb-2 font-bold">Perawatan</p>{a.maintenance.length === 0 ? <Empty icon="wrench" text="Belum ada catatan perawatan." /> : <ul className="divide-y text-sm">{a.maintenance.map((m: any) => <li key={m.id} className="flex items-center justify-between gap-3 py-2"><span><b>{m.description}</b><span className="block text-xs text-slate-500">{tgl(m.maintenanceDate)}{Number(m.cost) ? ` • ${rp(m.cost)}` : ""}</span></span><Badge v={m.status} /></li>)}</ul>}</div>
        <div className="card"><AvailabilityCalendar assetId={a.id} /></div>
        {parseSpecs(a.specs).length > 0 && <div className="card text-sm"><p className="mb-2 font-bold">Spesifikasi</p><dl className="divide-y">{parseSpecs(a.specs).map(([k, v], i) => <div key={i} className="grid grid-cols-[2fr_3fr] gap-3 py-2"><dt className="text-slate-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl></div>}
        <div className="card lg:col-span-2"><p className="mb-3 font-bold">Riwayat</p>{a.logs.length === 0 ? <Empty icon="clock" text="Belum ada catatan." /> : <ol className="space-y-3 border-l-2 border-moss/25 pl-5">{a.logs.map((x: any) => <li key={x.id} className="relative"><span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-moss" /><p className="text-sm font-medium">{x.description}</p><p className="text-xs text-slate-500">{new Date(x.timestamp).toLocaleString("id-ID")} oleh {x.user.name}</p></li>)}</ol>}</div>
      </div>
    </div>
  );
}
