"use client";
import { promptDialog, toast } from "../dialog";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { TrendChart } from "../charts";
import { api, Empty, Field, Modal, PayFields, UploadField, rp, tgl, tglWaktu, todayLocal, Loading, Stat, ErrorBox } from "../ui";
import FinanceTabs from "./Tabs";
import Pending from "./Pending";
import { Icon } from "../icons";
import { PAY_LABEL as PM } from "@/lib/banks";
const src: Record<string, string> = { manual: "Manual", capital: "Modal", fine: "Denda", purchase: "Pembelian", maintenance: "Perawatan", rental: "Sewa", refund: "Refund", damage: "Denda", payroll: "Gaji", rental_ins: "Asuransi", rental_vat: "PPN", sale: "Penjualan", sale_ins: "Asuransi", sale_vat: "PPN", refund_vat: "Retur PPN" };
/** Tanggal 1, sekian bulan sebelum bulan ini (jam lokal). */
const mundur = (n: number) => { const [y, m] = todayLocal().split("-").map(Number), d = new Date(Date.UTC(y, m - 1 - n, 1)); return d.toISOString().slice(0, 10); };
const PERIODE: [string, () => string][] = [["Bulan ini", () => mundur(0)], ["3 bulan", () => mundur(2)], ["12 bulan", () => mundur(11)], ["Tahun ini", () => `${todayLocal().slice(0, 4)}-01-01`]];
export default function Finance() {
  const [f, setF] = useState({ from: mundur(11), to: todayLocal(), type: "", method: "", asset: useSearchParams().get("asset") ?? "" }), [all, setAll] = useState(false);
  const [assets, setAssets] = useState<any[]>([]), [cari, setCari] = useState("");
  useEffect(() => { api("/api/assets").then(setAssets).catch(() => {}); }, []);
  const aset = assets.find((a) => String(a.id) === f.asset);
  // Begitu isian cocok dengan satu aset (walau daftar baru selesai dimuat), filternya langsung aktif
  useEffect(() => { const a = cari && assets.find((x) => `${x.assetCode} ${x.name}` === cari); if (a) { setF((v) => ({ ...v, asset: String(a.id) })); setCari(""); } }, [cari, assets]);
  const [d, setD] = useState<any>(null); const [open, setOpen] = useState(false); const [err, setErr] = useState("");
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
  const load = () => api(`/api/finance?${qs}${all ? "&limit=all" : ""}`).then((x) => { setD(x); setErr(""); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [qs, all]);
  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try { await api("/api/finance", "POST", Object.fromEntries(new FormData(e.currentTarget))); setOpen(false); setErr(""); load(); } catch (x: any) { setErr(x.message); }
  }
  const del = async (id: number) => { const reason = await promptDialog({ title: "Batalkan transaksi?", message: "Transaksi tidak dihapus, hanya ditandai batal dan tercatat di Jejak Audit.", tone: "danger", confirmText: "Batalkan transaksi", input: { label: "Alasan", required: true, multiline: true } }); if (reason?.trim()) api("/api/finance", "DELETE", { id, reason }).then(load).catch((x) => setErr(x.message)); };
  const s = d?.summary;
  return (
    <div className="space-y-4">
      <div className="hidden print:block"><h1 className="text-xl font-extrabold">Laporan Keuangan AsetKu Corporate</h1><p className="text-sm">Periode {tgl(f.from)} – {tgl(f.to)} • dicetak <span suppressHydrationWarning>{tglWaktu(new Date().toISOString())}</span></p></div>
      <div className="!mt-0 flex flex-wrap items-center gap-3 print:hidden"><h1 className="mr-auto text-2xl font-extrabold">Laporan Keuangan</h1>
        <button className="btn-ghost" onClick={() => api("/api/finance/sync", "POST").then((r) => { toast(`${r.added} transaksi ditambahkan dari data yang sudah ada.`); load(); }).catch((x) => setErr(x.message))}>Sinkronkan data lama</button><a className="btn-ghost" href={`/api/finance/export?${qs}`}>Export Excel</a><button className="btn-ghost" onClick={() => print()}>Cetak / PDF</button><button className="btn" onClick={() => setOpen(true)}>Catat transaksi</button></div>
      <FinanceTabs /><Pending />
      <div className="card flex flex-wrap items-end gap-3 print:hidden">
        <Field l="Dari"><input type="date" className="inp" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></Field>
        <Field l="Sampai"><input type="date" className="inp" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></Field>
        <Field l="Jenis"><select className="inp" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="">Semua</option><option value="income">Uang masuk</option><option value="expense">Uang keluar</option></select></Field>
        <Field l="Pembayaran"><select className="inp" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}><option value="">Semua</option><option value="cash">Tunai</option><option value="transfer">Transfer</option><option value="qris">QRIS</option><option value="wallet">Saldo Dompet</option></select></Field>
        <div className="min-w-[200px] flex-1"><Field l="Aset">{f.asset ? <span className="flex items-center gap-2 rounded-lg border border-moss bg-emerald-50 px-3 py-2 text-sm"><b className="flex-1 truncate">{aset ? `${aset.assetCode} ${aset.name}` : `Aset #${f.asset}`}</b><button type="button" aria-label="Hapus filter aset" onClick={() => setF({ ...f, asset: "" })}><Icon n="x" s={16} /></button></span> : <input className="inp" list="aset" placeholder="Semua aset, ketik kode atau nama" value={cari} onChange={(e) => setCari(e.target.value)} />}</Field><datalist id="aset">{assets.map((a) => <option key={a.id} value={`${a.assetCode} ${a.name}`} />)}</datalist></div>
        <div className="flex flex-wrap gap-1.5">{PERIODE.map(([l, v]) => <button key={l} className={`btn-ghost ${f.from === v() && f.to === todayLocal() ? "!border-moss !text-moss" : ""}`} onClick={() => setF({ ...f, from: v(), to: todayLocal() })}>{l}</button>)}</div>
      </div>
      {err && <ErrorBox text={err} retry={load} />}
      {!d ? !err && <Loading cards={3} rows={8} /> : <>
        <div className="stagger grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"><Stat label="Uang masuk" value={s.income} fmt={rp} icon="cash" tone="good" hint={s.modal ? `termasuk modal ${rp(s.modal)}` : undefined} /><Stat label="Uang keluar" value={s.expense} fmt={rp} icon="receipt" tone="bad" hint={s.investasi ? `termasuk beli aset ${rp(s.investasi)}` : undefined} /><Stat label="Selisih periode ini" value={s.balance} fmt={rp} icon="swap" hint={s.investasi || s.modal ? `operasional saja ${rp(s.balance - s.modal + s.investasi)}` : undefined} /><Stat label={`Saldo kas per ${tgl(f.to)}`} value={s.saldoAkhir} fmt={rp} icon="wallet" tone="dark" hint="semua transaksi, tanpa filter" /></div>
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="card lg:col-span-2"><p className="font-bold">Arus kas operasional per bulan</p><p className="mb-3 text-xs text-slate-500">Tanpa pembelian aset dan setoran modal.</p>
            {d.monthly.length === 0 ? <Empty text="Belum ada transaksi pada periode ini." /> :
            <TrendChart data={d.monthly} height={260} label="Uang masuk dan keluar per bulan" series={[{ key: "income", name: "Masuk", color: "#078A4B" }, { key: "expense", name: "Keluar", color: "#DC2626", striped: true }]} />}</div>
          <div className="card"><p className="mb-3 font-bold">Per kategori</p>
            {d.categories.length === 0 ? <Empty text="Belum ada data." /> : <ul className="max-h-[300px] space-y-2.5 overflow-y-auto pr-1 text-sm">{d.categories.map((c: any) => <li key={c.type + c.name} className="flex justify-between gap-2"><span className="flex items-center gap-2"><i className={`h-2.5 w-2.5 rounded-full ${c.type === "income" ? "bg-moss" : "bg-red-600"}`} />{c.name}</span><b>{rp(c.total)}</b></li>)}</ul>}</div>
        </div>
        <div className="card"><p className="mb-3 font-bold">Rekap metode pembayaran</p>{d.payments.length === 0 ? <Empty text="Belum ada data." /> : <div className="max-h-80 overflow-auto print:max-h-none"><table className="w-full text-sm"><thead className="sticky top-0 bg-white"><tr>{["Metode", "Bank / penyedia", "Uang masuk", "Uang keluar"].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead><tbody className="divide-y">{d.payments.map((p: any) => <tr key={p.method + p.bank}><td className="td font-semibold">{PM[p.method]}</td><td className="td">{p.bank || "-"}</td><td className="td text-emerald-700">{p.income ? rp(p.income) : ""}</td><td className="td text-red-700">{p.expense ? rp(p.expense) : ""}</td></tr>)}</tbody></table></div>}</div>
        <div className="card overflow-x-auto p-0">
          {d.rows.length === 0 ? <Empty icon="receipt" text="Tidak ada transaksi pada periode dan filter ini." /> :
          <table className="cards-sm w-full text-sm"><thead className="border-b bg-paper"><tr>{["Tanggal & Jam", "Kategori", "Keterangan", "Sumber", "Pembayaran", "Masuk", "Keluar", ""].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y">{d.rows.map((r: any) => <tr key={r.id}><td className="td">{tglWaktu(r.txDate)}</td><td className="td font-semibold">{r.category}</td><td className="td min-w-[160px] 2xl:min-w-[260px]">{r.description}<div className="text-xs text-slate-500">oleh {r.createdByName}{r.attachmentUrl && <> • <a className="text-moss underline" href={r.attachmentUrl} target="_blank" rel="noreferrer">lampiran</a></>}</div></td><td className="td"><span className="rounded-full bg-paper px-2 py-0.5 text-xs">{src[r.source] ?? r.source}</span></td><td className="td"><b>{PM[r.paymentMethod]}</b>{r.bankName && <div className="text-xs text-slate-500">{r.bankName}</div>}{(r.accountName || r.accountNo) && <div className="text-xs text-slate-500">{r.accountName} {r.accountNo && `• ${r.accountNo}`}</div>}</td>
              <td className="td whitespace-nowrap font-semibold text-emerald-700">{r.type === "income" ? rp(r.amount) : ""}</td><td className="td whitespace-nowrap font-semibold text-red-700">{r.type === "expense" ? rp(r.amount) : ""}</td>
              <td className="td">{["manual", "capital"].includes(r.source) ? <button className="btn-ghost btn-danger" onClick={() => del(r.id)}>Batalkan</button> : null}</td></tr>)}</tbody>
            <tfoot className="border-t-2 bg-paper font-bold"><tr><td className="td" colSpan={5}>Total</td><td className="td text-emerald-700" data-label="Masuk">{rp(s.income)}</td><td className="td text-red-700" data-label="Keluar">{rp(s.expense)}</td><td /></tr></tfoot></table>}
        </div>{d.totalRows > d.rows.length && <button className="btn-ghost mx-auto block print:hidden" onClick={() => setAll(true)}>Tampilkan semua {d.totalRows} transaksi</button>}</>}
      {open && <Modal title="Catat transaksi" onClose={() => setOpen(false)}>
        <form onSubmit={add} className="space-y-3">
          <div className="grid grid-cols-2 gap-3"><Field l="Jenis"><select name="type" className="inp"><option value="income">Uang masuk</option><option value="expense">Uang keluar</option></select></Field><Field l="Tanggal & jam"><input name="txDate" type="datetime-local" step="1" defaultValue={new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 19)} className="inp" required /></Field></div>
          <Field l="Kategori"><input name="category" list="cats" className="inp" placeholder="mis. Operasional" required /></Field>
          <datalist id="cats">{["Setoran modal", "Hibah / pemasukan lain", "Operasional", "Pembelian aset", "Perawatan aset", "Asuransi", "Lain-lain"].map((c) => <option key={c} value={c} />)}</datalist>
          <PayFields />
          <UploadField kind="receipts" name="attachmentUrl" label="Lampiran bukti (nota/foto, opsional)" />
          <Field l="Nominal (Rp)"><input name="amount" type="number" min="1" className="inp" required /></Field>
          <Field l="Keterangan"><textarea name="description" rows={2} className="inp" required /></Field>
          <button className="btn w-full">Simpan</button>
        </form></Modal>}
    </div>
  );
}
