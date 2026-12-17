"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import NotifBell from "./NotifBell";
import { Icon, Logo, logout, ROLE_LABEL } from "./nav";

type Item = [href: string, label: string, icon: string];
type Group = [title: string, items: Item[]];

function groups(role: string): Group[] {
  if (role === "finance") return [["Keuangan", [["/finance", "Laporan Keuangan", "chart"]]]];
  if (role === "employee") return [["Pengajuan", [["/overtime", "Input Lembur", "clock"], ["/reimburse", "Reimburse", "receipt"]]], ["Pekerjaan", [["/maintenance", "Perawatan Aset", "wrench"]]], ["Akun", [["/profile", "Profil", "user"]]]];
  if (role === "user") return [["Menu", [["/portal", "Beranda", "home"]]], ["Transaksi", [["/catalog", "Sewa Aset", "grid"], ["/loans", "Sewa Saya", "swap"], ["/purchases", "Beli Saya", "cart"]]], ["Keuangan & Akun", [["/wallet", "Dompet", "wallet"], ["/profile", "Profil", "user"]]]];
  const g: Group[] = [];
  g.push(["Gudang", [["/dashboard", "Dashboard", "home"], ["/assets", "Kelola Aset", "box"], ["/maintenance", "Perawatan Aset", "wrench"], ["/stock-opname", "Stock Opname", "clipboard"]]]);
  g.push(["Transaksi", [["/catalog", "Katalog Aset", "grid"], ["/loans", "Sewa & Serah Terima", "swap"], ["/purchases", "Pesanan Pembelian", "cart"], ["/withdrawals", "Penarikan Saldo", "wallet"]]]);
  if (role === "admin") {
    g.push(["SDM", [["/employees", "Karyawan", "users"], ["/payroll", "Penggajian", "cash"], ["/overtime", "Lembur Karyawan", "clock"], ["/reimburse", "Reimburse Karyawan", "receipt"]]]);
    g.push(["Keuangan & Akun", [["/finance", "Laporan Keuangan", "chart"], ["/users", "Akun Penyewa & Staf", "key"]]]);
  }
  return g;
}

const MIN = 208, MAX = 360, DEF = 256;

export default function Sidebar({ role, name }: { role: string; name: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);        // laci di HP
  const [mini, setMini] = useState(false);        // mode ikon saja (desktop)
  const [w, setW] = useState(DEF);                // lebar desktop (px)
  const drag = useRef(false);

  useEffect(() => {
    const s = localStorage.getItem("sb");
    if (s) { const [a, b] = s.split(":"); setW(Math.min(MAX, Math.max(MIN, Number(a) || DEF))); setMini(b === "1"); }
  }, []);
  useEffect(() => { localStorage.setItem("sb", `${w}:${mini ? 1 : 0}`); }, [w, mini]);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);
  useEffect(() => {
    const move = (e: PointerEvent) => { if (drag.current) setW(Math.min(MAX, Math.max(MIN, e.clientX))); };
    const up = () => { if (drag.current) { drag.current = false; document.body.style.cursor = ""; document.body.style.userSelect = ""; } };
    addEventListener("pointermove", move); addEventListener("pointerup", up);
    return () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); };
  }, []);

  const active = (h: string) => path === h || path.startsWith(h + "/");
  const nav = (compact: boolean) => (
    <nav className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 pb-4 [scrollbar-width:thin]">
      {groups(role).map(([t, items]) => (
        <div key={t}>
          {compact ? <div className="mx-2 mb-2 border-t border-white/10" /> : <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/40">{t}</p>}
          <div className="space-y-0.5">
            {items.map(([h, l, ic]) => (
              <Link key={h} href={h} title={compact ? l : undefined} aria-current={active(h) ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg py-2 text-sm font-medium transition ${compact ? "justify-center px-2" : "px-3"} ${active(h) ? "bg-white text-ink shadow-sm" : "text-white/75 hover:bg-white/10 hover:text-white"}`}>
                <Icon n={ic} /> {!compact && <span className="truncate">{l}</span>}
              </Link>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
  const footer = (compact: boolean) => (
    <div className={`border-t border-white/10 p-3 ${compact ? "space-y-2" : ""}`}>
      <div className={`flex items-center gap-3 ${compact ? "flex-col" : ""}`}>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-moss text-sm font-bold uppercase" title={compact ? `${name} · ${ROLE_LABEL[role] ?? role}` : undefined}>{name.slice(0, 1)}</span>
        {!compact && <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold" title={name}>{name}</p><p className="text-xs text-white/55">{ROLE_LABEL[role] ?? role}</p></div>}
        <NotifBell up dark alignLeft />
      </div>
      <button onClick={logout} title="Keluar" className={`mt-2 flex w-full items-center gap-2 rounded-lg py-2 text-sm font-medium text-amber-400 hover:bg-white/10 ${compact ? "justify-center" : "px-3"}`}>
        <Icon n="logout" /> {!compact && "Keluar"}
      </button>
    </div>
  );

  return (
    <>
      {/* HP / tablet: bar atas + laci */}
      <header className="sticky top-0 z-40 flex items-center justify-between bg-ink px-3 py-2 text-white lg:hidden print:hidden">
        <button onClick={() => setOpen(true)} aria-label="Buka menu" className="rounded-lg p-2 hover:bg-white/10"><Icon n="menu" /></button>
        <Logo dark />
        <NotifBell dark />
      </header>
      <div className={`fixed inset-0 z-50 lg:hidden ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
        <div onClick={() => setOpen(false)} className={`absolute inset-0 bg-black/50 transition-opacity ${open ? "opacity-100" : "opacity-0"}`} />
        <aside className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-ink text-white shadow-2xl transition-transform ${open ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex items-center justify-between p-3">
            <Logo dark />
            <button onClick={() => setOpen(false)} aria-label="Tutup menu" className="rounded-lg p-2 hover:bg-white/10"><Icon n="x" /></button>
          </div>
          {nav(false)}{footer(false)}
        </aside>
      </div>

      {/* Desktop: sidebar tetap, bisa dilebarkan / diciutkan */}
      <aside style={{ width: mini ? 76 : w }} className="sticky top-0 hidden h-screen shrink-0 flex-col bg-ink text-white lg:flex print:hidden">
        <div className={`flex items-center gap-2 p-3 ${mini ? "flex-col" : ""}`}>
          <Logo dark compact={mini} className={mini ? "" : "flex-1 px-1 py-2"} />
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
