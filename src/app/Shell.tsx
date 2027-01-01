"use client";
// Kerangka aplikasi setelah login: sidebar, bilah atas (pencarian cepat + notifikasi), isi halaman, dan kaki halaman.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import CommandPalette from "./CommandPalette";
import NotifBell from "./NotifBell";
import Sidebar from "./Sidebar";
import { Icon, Logo } from "./icons";
import { groups } from "./nav";
import { useMe } from "./session";

const EXTRA: Record<string, string> = { "/checkout": "Pembayaran Sewa", "/buy-checkout": "Pembayaran Pembelian", "/notifications": "Notifikasi", "/akses-ditolak": "Akses Ditolak", "/terms": "Syarat & Ketentuan", "/portal": "Beranda", "/pay": "Pembayaran" };
/** Garis tipis di atas layar sejak tautan diklik sampai halaman baru tampil. */
function NavProgress() {
  const path = usePathname(), [on, setOn] = useState(false);
  useEffect(() => { setOn(false); }, [path]);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || a.target || a.origin !== location.origin || a.pathname === location.pathname || a.pathname.startsWith("/api/")) return;
      setOn(true);
    };
    addEventListener("click", h, true); return () => removeEventListener("click", h, true);
  }, []);
  useEffect(() => { if (!on) return; const t = setTimeout(() => setOn(false), 8000); return () => clearTimeout(t); }, [on]);
  return on ? <div className="nav-bar print:hidden" /> : null;
}

export default function Shell({ year, children }: { year: number; children: React.ReactNode }) {
  const me = useMe()!, path = usePathname(), [open, setOpen] = useState(false), [find, setFind] = useState(false), close = useCallback(() => setOpen(false), []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setFind((v) => !v); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  const all = groups(me.role).flatMap(([g, items]) => items.map(([h, l]) => ({ h, l, g }))), cur = all.filter((x) => path === x.h || path.startsWith(x.h + "/")).sort((a, b) => b.h.length - a.h.length)[0];
  const title = cur?.l ?? Object.entries(EXTRA).find(([h]) => path.startsWith(h))?.[1] ?? "AsetKu", narrow = me.role === "user" || me.role === "employee";
  return (
    <div className="lg:flex">
      <NavProgress />
      <Sidebar role={me.role} name={me.name} open={open} close={close} />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex items-center gap-2 border-b border-white/10 bg-ink px-3 py-2 text-white lg:border-slate-200 lg:bg-white/85 lg:px-8 lg:text-slate-700 lg:backdrop-blur print:hidden">
          <button onClick={() => setOpen(true)} aria-label="Buka menu" className="rounded-lg p-2 hover:bg-white/10 lg:hidden"><Icon n="menu" /></button>
          <span className="lg:hidden"><Logo dark /></span>
          <p className="hidden truncate text-sm text-slate-500 lg:block">{cur?.g && <>{cur.g} <span className="mx-1.5 text-slate-300">/</span></>}<b className="text-ink">{title}</b></p>
          <span className="flex-1" />
          <button onClick={() => setFind(true)} aria-label="Cari menu atau aset" className="flex items-center gap-2 rounded-lg p-2 text-sm transition hover:bg-white/10 lg:w-72 lg:border lg:border-slate-200 lg:bg-paper lg:px-3 lg:py-1.5 lg:text-slate-500 lg:hover:border-moss/50 lg:hover:bg-white">
            <Icon n="search" s={18} /><span className="hidden flex-1 text-left lg:block">Cari menu atau aset…</span><kbd className="hidden rounded border border-slate-300 bg-white px-1.5 text-[11px] font-semibold lg:block">Ctrl K</kbd>
          </button>
          <NotifBell />
        </header>
        <main key={path} className={`page-in w-full flex-1 p-4 sm:p-6 lg:p-8 ${narrow ? "mx-auto max-w-6xl" : ""}`}>{children}</main>
        <footer className="app flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-4 text-xs text-slate-500 sm:px-6 lg:px-8"><span>© {year} AsetKu Corporate</span><span className="flex gap-4"><Link href="/help" className="py-1.5 hover:text-moss">Bantuan</Link><Link href="/terms" className="py-1.5 hover:text-moss">Syarat & Ketentuan</Link></span></footer>
      </div>
      {find && <CommandPalette role={me.role} onClose={() => setFind(false)} />}
    </div>
  );
}
