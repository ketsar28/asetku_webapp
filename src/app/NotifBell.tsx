"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { api, tglWaktu } from "./ui";

export default function NotifBell() {
  const [d, setD] = useState<any>({ items: [], unread: 0 }), [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null);
  const load = () => { if (!document.hidden) api("/api/notifications").then(setD).catch(() => {}); };
  useEffect(() => { load(); const t = setInterval(load, 60000); document.addEventListener("visibilitychange", load); return () => { clearInterval(t); document.removeEventListener("visibilitychange", load); }; }, []);
  useEffect(() => {
    if (!open) return;
    const out = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false), esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("mousedown", out); addEventListener("keydown", esc); return () => { removeEventListener("mousedown", out); removeEventListener("keydown", esc); };
  }, [open]);
  function toggle() { setOpen(!open); if (!open && d.unread) api("/api/notifications", "POST").then(() => setD((x: any) => ({ ...x, unread: 0 }))).catch(() => {}); }
  return (
    <div ref={box} className="relative print:hidden">
      <button onClick={toggle} aria-label={`Notifikasi${d.unread ? `, ${d.unread} belum dibaca` : ""}`} aria-expanded={open} className="relative rounded-lg p-2 transition hover:bg-white/10 lg:hover:bg-paper">
        <Icon n="bell" />
        {d.unread > 0 && <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white"><span className="absolute inset-0 animate-ping rounded-full bg-red-500 opacity-40 [animation-iteration-count:3]" /><span className="relative">{d.unread > 99 ? "99+" : d.unread}</span></span>}
      </button>
      {open && <div className="absolute right-0 top-full z-50 mt-2 w-96 max-w-[90vw] overflow-hidden rounded-xl border bg-white text-slate-800 shadow-2xl animate-[pop_.16s_ease-out]">
        <p className="border-b p-3 text-sm font-bold">Notifikasi</p>
        <ul className="max-h-96 divide-y overflow-y-auto">
          {d.items.length === 0 && <li className="p-8 text-center text-sm text-slate-500">Belum ada notifikasi.</li>}
          {d.items.map((n: any) => <li key={n.id}><Link href={n.link ?? "/notifications"} onClick={() => setOpen(false)} className={`block p-3 text-sm transition hover:bg-paper ${n.readAt ? "" : "border-l-4 border-moss bg-emerald-50/60"}`}><b>{n.title}</b><span className="block text-slate-600">{n.body}</span><span className="text-xs text-slate-500">{tglWaktu(n.createdAt)}</span></Link></li>)}
        </ul>
        <Link href="/notifications" onClick={() => setOpen(false)} className="block border-t p-3 text-center text-sm font-semibold text-moss hover:bg-paper">Lihat semua notifikasi</Link></div>}
    </div>
  );
}
