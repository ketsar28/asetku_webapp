"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { thumb } from "@/lib/asset-photo";
import { due } from "@/lib/pricing";
import { Icon } from "../icons";
import { useMe } from "../session";
import { api, Badge, Empty, ErrorBox, Loading, rp, Stat, tgl } from "../ui";
const LANGKAH = ["Pilih aset di katalog, lalu masukkan ke keranjang", "Tentukan tanggal mulai dan selesai, lalu ajukan", "Bayar lewat transfer, QRIS, dompet, atau tunai saat mengambil", "Ambil aset setelah disetujui, lalu kembalikan tepat waktu"];
export default function Portal() {
  const me = useMe(), [rows, setRows] = useState<any[] | null>(null), [bal, setBal] = useState(0), [err, setErr] = useState("");
  const load = () => { api("/api/loans").then((x) => { setRows(x); setErr(""); }).catch((e) => setErr(e.message)); if (me?.role === "user") api("/api/wallet").then((w) => setBal(Number(w.balance))).catch(() => {}); };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const r = rows ?? [], c = (...s: string[]) => r.filter((x) => s.includes(x.status)).length;
  const unpaid = r.filter((x) => ["pending", "approved"].includes(x.status) && x.paymentStatus === "unpaid" && Number(x.rentalFee) > 0);
  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-2xl bg-ink text-white"><img src="/img/foto/ruang-seminar.jpg" alt="" className="absolute inset-y-0 right-0 hidden h-full w-1/2 object-cover opacity-50 [mask-image:linear-gradient(to_right,transparent,black)] sm:block" />
        <div className="stagger relative p-6 sm:p-10"><p className="text-sm text-white/70">Selamat datang,</p><h1 className="text-2xl font-extrabold sm:text-4xl">{me?.name}</h1><p className="mt-2 max-w-md text-white/80">Sewa atau beli gedung, lapangan, kendaraan, dan perlengkapan dalam beberapa klik.</p>
          <Link href="/catalog" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-leaf px-5 py-2.5 font-bold text-ink transition hover:-translate-y-0.5 hover:bg-white">Lihat katalog <Icon n="arrow" s={18} /></Link></div></div>
      {err && <ErrorBox text={err} retry={load} />}
      {unpaid.length > 0 && <Link href={`/checkout?${unpaid[0].groupNo ? `group=${unpaid[0].groupNo}` : `loan=${unpaid[0].id}`}`} className="flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 transition hover:bg-amber-100"><Icon n="alert" /><span className="flex-1"><b>{unpaid.length} pesanan belum dibayar.</b> Selesaikan sebelum batas waktunya agar tidak dibatalkan otomatis.</span><Icon n="arrow" s={18} /></Link>}
      {!rows ? !err && <Loading cards={4} rows={5} /> : <>
        <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Sewa berjalan" value={c("on_loan", "overdue")} icon="swap" href="/loans" /><Stat label="Menunggu persetujuan" value={c("pending")} icon="clock" href="/loans?status=pending" /><Stat label="Siap diambil" value={c("approved")} icon="check" tone="good" href="/loans?status=approved" /><Stat label="Saldo dompet" value={bal} icon="wallet" fmt={rp} href="/wallet" /></div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card"><div className="mb-2 flex items-center justify-between"><p className="font-bold">Sewa terbaru</p><Link href="/loans" className="link py-1.5 text-sm">Lihat semua</Link></div>
            {r.length === 0 ? <Empty text="Belum ada sewa."><Link href="/catalog" className="btn">Buka katalog</Link></Empty> : <ul className="divide-y">{r.slice(0, 5).map((x) => <li key={x.id} className="flex items-center gap-3 py-2.5 text-sm"><img src={thumb(x.asset.imageUrl) || "/logo.png"} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover" /><div className="min-w-0 flex-1"><p className="font-semibold leading-snug">{x.asset.name}</p><p className="text-xs text-slate-500"><span className="inline-block">{tgl(x.startDate)} –&nbsp;</span><span className="inline-block">{tgl(x.expectedReturnDate)}</span> • <span className="whitespace-nowrap">{Number(x.rentalFee) ? rp(due(x)) : "Gratis"}</span></p></div><span className="shrink-0"><Badge v={x.status} /></span></li>)}</ul>}</div>
          <div className="card"><p className="mb-4 font-bold">Cara menyewa</p><ol className="space-y-4">{LANGKAH.map((t, i) => <li key={t} className="flex gap-3 text-sm"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-moss text-xs font-bold text-white">{i + 1}</span><span className="pt-1">{t}</span></li>)}</ol><Link href="/help" className="link mt-4 inline-block py-1.5 text-sm">Panduan lengkap</Link></div>
        </div></>}
    </div>
  );
}
