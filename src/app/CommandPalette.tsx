"use client";
// Pencarian cepat (Ctrl+K): lompat ke menu mana pun atau langsung ke sebuah aset.
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { thumb } from "@/lib/asset-photo";
import { Icon } from "./icons";
import { groups } from "./nav";
import { api, useDebounced } from "./ui";

type Hit = { href: string; title: string; sub: string; icon?: string; img?: string };
const FINANCE: Hit[] = [["/finance/analytics", "Analitik & Peringatan"], ["/finance/tax", "Pajak"], ["/finance/depreciation", "Neraca & Penyusutan"], ["/finance/budget", "Anggaran"], ["/finance/reconcile", "Rekonsiliasi"], ["/finance/close", "Tutup Buku"], ["/finance/audit", "Jejak Audit"]].map(([href, title]) => ({ href, title, sub: "Keuangan", icon: "chart" }));

export default function CommandPalette({ role, onClose }: { role: string; onClose: () => void }) {
  const r = useRouter(), [q, setQ] = useState(""), [assets, setAssets] = useState<Hit[]>([]), [i, setI] = useState(0), dq = useDebounced(q.trim(), 200), box = useRef<HTMLUListElement>(null);
  const menus = useMemo<Hit[]>(() => [...groups(role).flatMap(([g, it]) => it.map(([href, title, icon]) => ({ href, title, sub: g, icon }))), ...(role === "admin" || role === "finance" ? FINANCE : []), { href: "/notifications", title: "Notifikasi", sub: "Akun", icon: "bell" }], [role]);
  useEffect(() => {
    if (dq.length < 2 || role === "finance" || role === "employee") { setAssets([]); return; }
    let live = true; const staff = role !== "user";
    api(`/api/assets?q=${encodeURIComponent(dq)}`).then((a: any[]) => live && setAssets(a.slice(0, 6).map((x) => ({ href: staff ? `/assets/${x.id}` : `/catalog?aset=${x.id}`, title: x.name, sub: `${x.assetCode} • ${x.category.name}`, img: thumb(x.imageUrl) })))).catch(() => {});
    return () => { live = false; };
  }, [dq, role]);
  const hits = [...menus.filter((m) => `${m.title} ${m.sub}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, q ? 6 : 9), ...assets];
  useEffect(() => { setI(0); }, [q]);
  useEffect(() => { box.current?.children[i]?.scrollIntoView({ block: "nearest" }); }, [i]);
  const go = (h?: Hit) => { if (h) { onClose(); r.push(h.href); } };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setI((v) => Math.min(hits.length - 1, v + 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setI((v) => Math.max(0, v - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); go(hits[i]); } else if (e.key === "Escape") onClose();
  };
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-start justify-center bg-ink/50 p-4 pt-[12vh] backdrop-blur-[2px] animate-[fade_.15s_ease-out]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Pencarian cepat" className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl animate-[pop_.18s_ease-out]">
        <div className="flex items-center gap-3 border-b px-4 text-slate-400"><Icon n="search" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={key} placeholder="Ketik nama menu, aset, atau kode aset…" className="w-full py-4 text-slate-800 outline-none placeholder:text-slate-400" /><button onClick={onClose} className="rounded border px-1.5 py-0.5 text-[11px] font-semibold text-slate-500">Esc</button></div>
        <ul ref={box} className="max-h-[50vh] overflow-y-auto p-2">
          {hits.map((h, n) => <li key={h.href + h.title}><button onMouseMove={() => setI(n)} onClick={() => go(h)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${n === i ? "bg-moss text-white" : "text-slate-700"}`}>
            {h.img ? <img src={h.img} alt="" className="h-9 w-9 rounded-lg object-cover" /> : <span className={`grid h-9 w-9 place-items-center rounded-lg ${n === i ? "bg-white/15" : "bg-paper text-ink"}`}><Icon n={h.icon ?? "box"} s={18} /></span>}
            <span className="min-w-0 flex-1"><b className="block truncate">{h.title}</b><span className={`text-xs ${n === i ? "text-white/75" : "text-slate-500"}`}>{h.sub}</span></span><Icon n="arrow" s={16} /></button></li>)}
          {!hits.length && <li className="p-8 text-center text-sm text-slate-500">Tidak ada yang cocok dengan “{q}”.</li>}
        </ul>
      </div>
    </div>, document.body);
}
