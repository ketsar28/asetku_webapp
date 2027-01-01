"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon, Logo } from "./icons";
import { groups, logout, ROLE_LABEL } from "./nav";

const MIN = 208, MAX = 360, DEF = 256;

export default function Sidebar({ role, name, open, close }: { role: string; name: string; open: boolean; close: () => void }) {
  const path = usePathname();
  const [mini, setMini] = useState(false);        // mode ikon saja (desktop)
  const [w, setW] = useState(DEF);                // lebar desktop (px)
  const drag = useRef(false), loaded = useRef(false);

  useEffect(() => {
    const s = localStorage.getItem("sb");
    if (s) { const [a, b] = s.split(":"); setW(Math.min(MAX, Math.max(MIN, Number(a) || DEF))); setMini(b === "1"); }
  }, []);
  useEffect(() => { if (!loaded.current) { loaded.current = true; return; } localStorage.setItem("sb", `${w}:${mini ? 1 : 0}`); }, [w, mini]);
  useEffect(() => { close(); }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);
  useEffect(() => {
    const move = (e: PointerEvent) => { if (drag.current) setW(Math.min(MAX, Math.max(MIN, e.clientX))); };
    const up = () => { if (drag.current) { drag.current = false; document.body.style.cursor = ""; document.body.style.userSelect = ""; } };
    addEventListener("pointermove", move); addEventListener("pointerup", up);
    return () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); };
  }, []);

  const active = (h: string) => path === h || path.startsWith(h + "/");
  const nav = (compact: boolean) => (
    <nav aria-label="Menu utama" className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 pb-4 [scrollbar-color:#ffffff30_transparent] [scrollbar-width:thin]">
      {groups(role).map(([t, items]) => (
        <div key={t}>
          {compact ? <div className="mx-2 mb-2 border-t border-white/10" /> : <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/50">{t}</p>}
          <div className="space-y-0.5">
            {items.map(([h, l, ic]) => (
              <Link key={h} href={h} title={compact ? l : undefined} aria-label={compact ? l : undefined} aria-current={active(h) ? "page" : undefined}
                className={`group relative flex items-center gap-3 rounded-lg py-2 text-sm font-medium transition duration-200 ${compact ? "justify-center px-2" : "px-3"} ${active(h) ? "bg-white text-ink shadow-sm" : "text-white/75 hover:bg-white/10 hover:text-white"}`}>
                <span className={`absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-leaf transition-transform duration-300 ${active(h) ? "scale-y-100" : "scale-y-0"}`} />
                <span className="transition-transform duration-200 group-hover:scale-110"><Icon n={ic} /></span>{!compact && <span className="truncate">{l}</span>}
              </Link>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
  const footer = (compact: boolean) => (
    <div className={`border-t border-white/10 p-3 ${compact ? "space-y-2" : ""}`}>
      <Link href="/profile" title={compact ? `${name} · ${ROLE_LABEL[role] ?? role}` : "Buka profil"} className={`flex items-center gap-3 rounded-lg p-1 transition hover:bg-white/10 ${compact ? "flex-col" : ""}`}>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-moss text-sm font-bold uppercase">{name.slice(0, 1)}</span>
        {!compact && <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{name}</span><span className="block text-xs text-white/60">{ROLE_LABEL[role] ?? role}</span></span>}
      </Link>
      <button onClick={logout} title="Keluar" className={`mt-1 flex w-full items-center gap-2 rounded-lg py-2 text-sm font-medium text-amber-300 transition hover:bg-white/10 ${compact ? "justify-center" : "px-3"}`}>
        <Icon n="logout" /> {!compact && "Keluar"}
      </button>
    </div>
  );

  return (
    <>
      {/* HP / tablet: laci */}
      <div className={`fixed inset-0 z-50 lg:hidden ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
        <div onClick={close} className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} />
        <aside className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-ink text-white shadow-2xl transition-all duration-300 ${open ? "visible translate-x-0" : "invisible -translate-x-full"}`}>
          <div className="flex items-center justify-between p-3">
            <Logo dark />
            <button onClick={close} aria-label="Tutup menu" className="rounded-lg p-2 hover:bg-white/10"><Icon n="x" /></button>
          </div>
          {nav(false)}{footer(false)}
        </aside>
      </div>

      {/* Desktop: sidebar tetap, bisa dilebarkan / diciutkan */}
      <aside style={{ width: mini ? 76 : w }} className="sticky top-0 hidden h-screen shrink-0 flex-col bg-ink text-white lg:flex print:hidden">
        <div className={`flex items-center gap-2 p-3 ${mini ? "flex-col" : ""}`}>
          <Link href="/" aria-label="Beranda AsetKu" className={mini ? "" : "flex-1"}><Logo dark compact={mini} className={mini ? "" : "px-1 py-2"} /></Link>
          <button onClick={() => setMini(!mini)} aria-label={mini ? "Lebarkan sidebar" : "Ciutkan sidebar"} title={mini ? "Lebarkan sidebar" : "Ciutkan sidebar"} className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white">
            <Icon n={mini ? "right" : "left"} />
          </button>
        </div>
        {nav(mini)}{footer(mini)}
        {!mini && <div onPointerDown={(e) => { e.preventDefault(); drag.current = true; document.body.style.cursor = "col-resize"; document.body.style.userSelect = "none"; }}
          onDoubleClick={() => setW(DEF)} title="Geser untuk mengatur lebar (klik dua kali: ukuran awal)"
          className="absolute inset-y-0 -right-1 w-2 cursor-col-resize hover:bg-moss/60 active:bg-moss" />}
      </aside>
    </>
  );
}
