"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "../icons";
import { api, Empty, ErrorBox, Loading, tglWaktu } from "../ui";
const IKON: [RegExp, string][] = [[/bayar|refund|saldo|dompet|dana|tagihan/i, "wallet"], [/beli|pesanan/i, "cart"], [/lembur/i, "clock"], [/reimburse|gaji|pengeluaran/i, "receipt"], [/password|akun/i, "shield"]];
export default function Notifications() {
  const [d, setD] = useState<any>(null), [err, setErr] = useState(""), [only, setOnly] = useState(false);
  const load = () => api("/api/notifications?take=200").then((x) => { setD(x); setErr(""); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const items: any[] = (d?.items ?? []).filter((n: any) => !only || !n.readAt);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center gap-2"><h1 className="mr-auto text-2xl font-extrabold">Notifikasi</h1>
        <button className="btn-ghost" onClick={() => setOnly(!only)}>{only ? "Tampilkan semua" : "Belum dibaca saja"}</button>
        {d?.unread > 0 && <button className="btn" onClick={() => api("/api/notifications", "POST").then(load).catch((e) => setErr(e.message))}>Tandai semua dibaca ({d.unread})</button>}</div>
      {err && <ErrorBox text={err} retry={load} />}
      {!d ? !err && <Loading rows={8} /> : items.length === 0 ? <div className="card"><Empty icon="bell" text={only ? "Semua notifikasi sudah dibaca." : "Belum ada notifikasi. Kabar tentang pesanan dan pembayaran akan muncul di sini."} /></div> :
        <ul className="card divide-y p-0">{items.map((n) => <li key={n.id}><Link href={n.link ?? "#"} className={`flex gap-3 p-4 transition hover:bg-paper ${n.readAt ? "" : "bg-emerald-50/50"}`}>
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${n.readAt ? "bg-paper text-slate-500" : "bg-moss text-white"}`}><Icon n={IKON.find(([r]) => r.test(n.title))?.[1] ?? "swap"} s={18} /></span>
          <span className="min-w-0 flex-1 text-sm"><b>{n.title}</b><span className="block text-slate-600">{n.body}</span><span className="text-xs text-slate-500">{tglWaktu(n.createdAt)}</span></span></Link></li>)}</ul>}
    </div>
  );
}
