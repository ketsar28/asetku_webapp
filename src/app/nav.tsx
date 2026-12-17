"use client";
// Bagian navigasi bersama: ikon, logo, label peran, dan tombol keluar (dipakai Sidebar).
import { confirmDialog } from "./dialog";

export const ROLE_LABEL: Record<string, string> = { admin: "Administrator", staff: "Staf Gudang", finance: "Keuangan", user: "Penyewa", employee: "Karyawan" };

export async function logout() {
  if (!(await confirmDialog({ title: "Keluar dari AsetKu?", message: "Kamu perlu login lagi untuk membuka aplikasi.", tone: "warning", confirmText: "Keluar", cancelText: "Tetap di sini" }))) return;
  await fetch("/api/auth/logout", { method: "POST" });
  location.href = "/login";
}

const P: Record<string, string> = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  box: "M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8",
  wrench: "M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z",
  clipboard: "M9 4h6v3H9zM9 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3M9 13l2 2 4-4",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  swap: "M7 7h13l-4-4M17 17H4l4 4",
  cart: "M3 4h2l2.4 11h11L21 8H6.2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  wallet: "M3 7a2 2 0 0 1 2-2h13v4M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2zM16 14h.01",
  users: "M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 20v-2a4 4 0 0 0-3-3.9M16 2.1a4 4 0 0 1 0 7.8",
  cash: "M2 6h20v12H2zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 12h.01M18 12h.01",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2",
  receipt: "M5 2v20l3-2 2 2 2-2 2 2 2-2 3 2V2l-3 2-2-2-2 2-2-2-2 2zM9 8h6M9 12h6M9 16h4",
  chart: "M3 3v18h18M7 15l4-4 3 3 6-6",
  key: "M15 7a4 4 0 1 1-3.9 5H3v3h3v3h3v-3h2.1A4 4 0 0 1 15 7zM16 11h.01",
  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  menu: "M3 6h18M3 12h18M3 18h18",
  x: "M18 6 6 18M6 6l12 12",
  left: "M15 18l-6-6 6-6M20 4v16",
  right: "M9 18l6-6-6-6M4 4v16",
};
export const Icon = ({ n, s = 20 }: { n: string; s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden><path d={P[n] ?? P.grid} /></svg>
);

/** Logo AsetKu: ikon kubus + tulisan (tajam di semua ukuran). Versi gambar ada di public/logo.png & public/brand/. */
export function Logo({ dark, compact, className = "" }: { dark?: boolean; compact?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`} aria-label="AsetKu Corporate">
      <svg viewBox="0 0 64 64" className="h-9 w-9 shrink-0" aria-hidden><rect width="64" height="64" rx="16" fill={dark ? "#ffffff1a" : "#14342F"} /><path d="M32 12.5 49.5 22.3 32 32.1 14.5 22.3Z" fill="#3DD28A" /><path d="M14.5 22.3 32 32.1V51.5L14.5 41.7Z" fill="#078A4B" /><path d="M32 32.1 49.5 22.3V41.7L32 51.5Z" fill="#05663A" /><path d="M35.8 39.6 39.6 43.4 45.8 34.2" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {!compact && <span className="leading-none"><span className={`block text-xl font-extrabold tracking-tight ${dark ? "text-white" : "text-ink"}`}>Aset<span className={dark ? "text-emerald-400" : "text-moss"}>Ku</span></span><span className={`mt-0.5 block text-[9px] font-bold tracking-[0.3em] ${dark ? "text-white/50" : "text-slate-400"}`}>CORPORATE</span></span>}
    </span>
  );
}
