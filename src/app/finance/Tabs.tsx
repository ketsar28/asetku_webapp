"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
const T = [["/finance", "Arus Kas"], ["/finance/analytics", "Analitik & Peringatan"], ["/finance/tax", "Pajak"], ["/finance/depreciation", "Neraca & Penyusutan"], ["/finance/budget", "Anggaran"], ["/finance/reconcile", "Rekonsiliasi"], ["/finance/close", "Tutup Buku"], ["/finance/audit", "Audit"]];
export default function FinanceTabs() {
  const p = usePathname(), nav = useRef<HTMLElement>(null);
  useEffect(() => { const n = nav.current, a = n?.querySelector<HTMLElement>("[aria-current]"); if (n && a) n.scrollLeft = a.offsetLeft - n.offsetLeft - (n.clientWidth - a.offsetWidth) / 2; }, [p]); // tab aktif selalu terlihat di layar sempit
  return <nav ref={nav} className="flex gap-1.5 overflow-x-auto pb-1 print:hidden">{T.map(([h, l]) => <Link key={h} href={h} aria-current={p === h ? "page" : undefined} className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-semibold ${p === h ? "border-moss bg-moss text-white" : "border-slate-200 bg-white text-slate-600"}`}>{l}</Link>)}</nav>;
}
