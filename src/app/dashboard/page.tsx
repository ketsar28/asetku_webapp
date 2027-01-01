"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Donut, RankBars, TrendChart } from "../charts";
import { Icon } from "../icons";
import { useMe } from "../session";
import { api, Badge, Empty, ErrorBox, Loading, Stat, tgl } from "../ui";
const KONDISI: Record<string, [string, string]> = { good: ["Baik", "#078A4B"], maintenance: ["Perawatan", "#D9822B"], damaged: ["Rusak", "#DC2626"] };
const salam = () => { const h = new Date().getHours(); return h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam"; };
const List = ({ title, rows, empty, icon, children }: { title: string; rows: any[]; empty: string; icon: string; children: (r: any) => React.ReactNode }) => (
  <div className="card"><p className="mb-2 font-bold">{title}</p>{rows.length === 0 ? <Empty icon={icon} text={empty} /> : <ul className="divide-y">{rows.map((r) => <li key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">{children(r)}</li>)}</ul>}</div>
);
export default function Dashboard() {
  const me = useMe(), [d, setD] = useState<any>(null), [err, setErr] = useState("");
  const load = () => api("/api/stats").then((x) => { setD(x); setErr(""); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const wait = d ? d.pending + d.pendingPurchases : 0, util = d?.total ? Math.round((d.borrowed / d.total) * 100) : 0;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold text-ink"><span suppressHydrationWarning>{salam()}</span>, {me?.name.split(" ")[0]}</h1><p className="text-sm text-slate-500" suppressHydrationWarning>{new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}{d && (wait ? ` • ${wait} pengajuan menunggu keputusan` : " • tidak ada pengajuan yang menunggu")}</p></div>
        <div className="flex flex-wrap gap-2"><Link href="/assets?tambah=1" className="btn-ghost"><Icon n="box" s={18} />Tambah aset</Link><Link href="/loans" className="btn"><Icon n="swap" s={18} />Proses pengajuan</Link></div>
      </div>
      {err && <ErrorBox text={err} retry={load} />}
      {!d ? !err && <Loading cards={4} rows={8} /> : <>
        <div className="stagger grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          <Stat label="Total aset" value={d.total} icon="box" tone="dark" href="/assets" hint={`${util}% sedang dipinjam`} />
          <Stat label="Sedang dipinjam" value={d.borrowed} icon="swap" href="/loans?status=on_loan" />
          <Stat label="Menunggu keputusan" value={wait} icon="clock" tone={wait ? "warn" : "plain"} href={d.pending || !d.pendingPurchases ? "/loans?status=pending" : "/purchases"} />
          <Stat label="Aset rusak" value={d.damaged} icon="alert" tone={d.damaged ? "bad" : "plain"} href="/maintenance" />
          <Stat label="Perlu perawatan" value={d.inMaint} icon="wrench" href="/maintenance" />
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="card lg:col-span-2"><p className="mb-3 font-bold">Pengajuan sewa 12 bulan terakhir</p><TrendChart data={d.monthly} int fmt={(v) => String(v)} label="Jumlah pengajuan sewa per bulan" series={[{ key: "total", name: "Pengajuan", color: "#078A4B", kind: "area" }]} /></div>
          <div className="card flex flex-col"><p className="mb-4 font-bold">Kondisi aset</p><div className="my-auto"><Donut center={`${d.total ? Math.round(((d.condition.find((c: any) => c.name === "good")?.value ?? 0) / d.total) * 100) : 0}%`} sub="siap pakai" data={["good", "maintenance", "damaged"].map((k) => ({ name: KONDISI[k][0], color: KONDISI[k][1], value: d.condition.find((c: any) => c.name === k)?.value ?? 0 }))} /></div></div>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <List title="Menunggu persetujuan" rows={d.pendingList} icon="check" empty="Semua pengajuan sudah diproses.">{(r) => <><div className="min-w-0"><p className="truncate font-semibold">{r.asset.name}</p><p className="text-xs text-slate-500">{r.user.name} • mulai {tgl(r.startDate)}</p></div><Link href="/loans?status=pending" className="btn-ghost">Tinjau</Link></>}</List>
          <List title="Terlambat dikembalikan" rows={d.overdue} icon="calendar" empty="Semua aset kembali tepat waktu.">{(r) => <><div className="min-w-0"><p className="truncate font-semibold">{r.asset.name}</p><p className="text-xs text-slate-500">{r.user.name} • seharusnya {tgl(r.expectedReturnDate)}</p></div><Badge v="overdue" /></>}</List>
          <div className="card"><p className="mb-4 font-bold">Aset per kategori</p><RankBars rows={[...d.categories].sort((a: any, b: any) => b.value - a.value)} /></div>
          <div className="card"><p className="mb-4 font-bold">Aktivitas terbaru</p>
            {d.logs.length === 0 ? <Empty icon="clock" text="Belum ada aktivitas." /> : <ol className="space-y-4 border-l-2 border-moss/25 pl-5">{d.logs.map((l: any) => <li key={l.id} className="relative"><span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-moss" /><p className="text-sm"><Link href={`/assets/${l.assetId}`} className="font-semibold hover:text-moss">{l.asset.name}</Link>: {l.description}</p><p className="text-xs text-slate-500">{new Date(l.timestamp).toLocaleString("id-ID")} oleh {l.user.name}</p></li>)}</ol>}</div>
        </div></>}
    </div>
  );
}
