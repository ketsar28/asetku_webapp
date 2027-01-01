"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CountUp } from "./motion";
import { clearToasts } from "./dialog";
import { Icon } from "./icons";
import Link from "next/link";
import { BANKS, EWALLETS } from "@/lib/banks";
import type { UploadKind } from "@/lib/uploads";
const tone: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-800", refund_due: "bg-amber-50 text-amber-800", refunded: "bg-sky-50 text-sky-800", verifying: "bg-sky-50 text-sky-800", unpaid: "bg-amber-50 text-amber-800",
  scheduled: "bg-amber-50 text-amber-800", in_progress: "bg-sky-50 text-sky-800", completed: "bg-emerald-50 text-emerald-800",
  available: "bg-emerald-50 text-emerald-800", good: "bg-emerald-50 text-emerald-800", returned: "bg-emerald-50 text-emerald-800", approved: "bg-sky-50 text-sky-800",
  borrowed: "bg-sky-50 text-sky-800", on_loan: "bg-sky-50 text-sky-800", pending: "bg-amber-50 text-amber-800", maintenance: "bg-amber-50 text-amber-800",
  damaged: "bg-red-50 text-red-800", overdue: "bg-red-50 text-red-800", rejected: "bg-red-50 text-red-800", disposed: "bg-slate-100 text-slate-600", sold: "bg-red-100 text-red-800",
};
const label: Record<string, string> = { available: "Tersedia", borrowed: "Dipinjam", disposed: "Dihapus", sold: "Terjual / ditahan", good: "Baik", damaged: "Rusak", maintenance: "Perawatan",
  pending: "Menunggu", approved: "Disetujui", rejected: "Ditolak", on_loan: "Dipinjam", returned: "Dikembalikan", overdue: "Terlambat", paid: "Lunas", refund_due: "Menunggu refund", refunded: "Refund selesai", verifying: "Menunggu verifikasi", unpaid: "Belum dibayar", scheduled: "Dijadwalkan", in_progress: "Dikerjakan", completed: "Selesai" };
export const Badge = ({ v }: { v: string }) => <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone[v] ?? "bg-slate-100"}`}>{label[v] ?? v}</span>;
export const rp = (n: unknown) => { const v = Number(n ?? 0); return `${v < 0 ? "\u2212" : ""}Rp\u00a0${Math.abs(v).toLocaleString("id-ID")}`; };
/** Merek dan model aset; tanda "-" berarti tanpa merek (gedung, lapangan). */
export const merek = (a: any): string => [a.brand, a.model].filter((x) => x && x !== "-").join(" ");
export const tglWaktu = (d?: string) => (d ? new Date(d).toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).replace(/\./g, ":") : "-");
export const tgl = (d?: string) => (d ? new Date(d).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "-");
/** Tanggal/bulan hari ini menurut jam lokal browser ("YYYY-MM-DD" / "YYYY-MM"), untuk nilai awal input. */
export const todayLocal = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const monthLocal = () => todayLocal().slice(0, 7);
/** Tombol kecil untuk aksi di baris tabel. */
export const BTN_SM = "btn !px-3 !py-1.5 !text-[13px]", BTN_GHOST_SM = "btn-ghost !px-2.5 !py-1.5 !text-[13px]", BTN_DANGER_SM = "btn-ghost btn-danger !px-2.5 !py-1.5 !text-[13px]";
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);
  useEffect(() => { clearToasts(); const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = o; }; }, []);
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 p-0 backdrop-blur-[2px] animate-[fade_.15s_ease-out] sm:items-center sm:p-4">
      <div role="dialog" aria-modal="true" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl animate-[pop_.18s_ease-out] sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 -mx-5 -mt-5 mb-1 flex items-center justify-between gap-3 bg-white px-5 pb-3 pt-5"><h2 className="text-lg font-bold">{title}</h2><button onClick={onClose} aria-label="Tutup" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-2xl leading-none text-slate-400 hover:bg-slate-100 hover:text-slate-700">×</button></div>
        {children}
      </div>
    </div>, document.body);
}
export const Empty = ({ text, icon = "box", children }: { text: string; icon?: string; children?: React.ReactNode }) => (
  <div className="grid place-items-center gap-3 px-4 py-10 text-center text-sm text-slate-500"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-paper text-slate-400"><Icon n={icon} s={24} /></span><p>{text}</p>{children}</div>
);
/** Kerangka abu-abu saat data dimuat. */
export const Skeleton = ({ className = "h-4 w-full" }: { className?: string }) => <div className={`skeleton ${className}`} aria-hidden />;
export const Loading = ({ rows = 5, cards = 0 }: { rows?: number; cards?: number }) => (
  <div className="space-y-4" role="status" aria-label="Memuat data">
    {cards > 0 && <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: cards }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>}
    <div className="card space-y-3">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className={`h-5 ${i % 3 === 2 ? "w-2/3" : "w-full"}`} />)}</div>
  </div>
);
/** Angka besar yang mengecil mengikuti lebar kartunya, jadi nominal panjang tidak terpotong di layar sempit. */
const lebar = (s: string) => Array.from(s).reduce((n, c) => n + (/[.,\s\u00a0]/.test(c) ? 0.28 : 0.63), 0);
export const Angka = ({ t, maks = 1.5, className = "", children }: { t: string | number; maks?: number; className?: string; children?: React.ReactNode }) => (
  <span className={`mt-1 block [container-type:inline-size] ${className}`}><span className="block whitespace-nowrap font-extrabold leading-tight tracking-tight" style={{ fontSize: `clamp(.7rem, ${(100 / lebar(String(t))).toFixed(1)}cqi, ${maks}rem)` }}>{children ?? t}</span></span>
);
/** Kartu angka ringkas dengan ikon; angka menghitung naik saat tampil. */
export function Stat({ label, value, icon, fmt, hint, tone = "plain", href }: { label: string; value: number; icon?: string; fmt?: (n: number) => string; hint?: React.ReactNode; tone?: "plain" | "dark" | "good" | "bad" | "warn"; href?: string }) {
  const dark = tone === "dark", ic = { plain: "bg-paper text-ink", dark: "bg-white/10 text-white", good: "bg-emerald-50 text-moss", bad: "bg-red-50 text-red-700", warn: "bg-amber-50 text-amber-700" }[tone];
  const body = <><div className="flex items-start justify-between gap-2"><p className={`min-w-0 text-sm ${dark ? "text-white/70" : "text-slate-500"}`}>{label}</p>{icon && <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl max-[379px]:hidden ${ic}`}><Icon n={icon} s={18} /></span>}</div>
    <Angka t={fmt ? fmt(value) : value} maks={fmt ? 1.5 : 1.875}><CountUp value={value} fmt={fmt} /></Angka>{hint && <div className={`mt-1 text-xs ${dark ? "text-white/60" : "text-slate-500"}`}>{hint}</div>}</>;
  const cls = `block min-w-0 rounded-xl border p-4 ${dark ? "border-ink bg-ink text-white" : "border-slate-200 bg-white"} ${href ? "card-hover" : ""}`;
  return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}
export const ErrorBox = ({ text, retry }: { text: string; retry?: () => void }) => <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><span className="mr-auto">{text}</span>{retry && <button className="btn-ghost" onClick={retry}>Coba lagi</button>}</div>;
/** Nilai yang baru berubah setelah pengguna berhenti mengetik. */
export function useDebounced<T>(v: T, ms = 250) { const [d, setD] = useState(v); useEffect(() => { const t = setTimeout(() => setD(v), ms); return () => clearTimeout(t); }, [v, ms]); return d; }
export const Field = ({ l, req, children }: { l: string; req?: boolean; children: React.ReactNode }) => <label className="block space-y-1 text-sm font-medium">{l}{req && <span className="ml-1 font-bold text-red-500">*</span>}{children}</label>;
export const api = async (url: string, method = "GET", body?: unknown) => {
  const r = await fetch(url, { method, body: body ? JSON.stringify(body) : undefined }).catch(() => { throw new Error("Tidak bisa terhubung ke server. Periksa koneksi, lalu coba lagi."); });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && typeof location !== "undefined" && location.pathname !== "/login") location.href = `/login?next=${encodeURIComponent(location.pathname + location.search)}`;
  if (!r.ok) throw new Error(d.error ?? "Terjadi kesalahan");
  return d;
};

export function PayFields({ label = "Metode pembayaran", def }: { label?: string; def?: any }) {
  const [m, setM] = useState(def?.paymentMethod ?? "cash");
  return (
    <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
      <Field l={label} req><select name="paymentMethod" className="inp" value={m} onChange={(e) => setM(e.target.value)}><option value="cash">Tunai (Cash)</option><option value="transfer">Transfer Bank</option><option value="qris">QRIS</option></select></Field>
      {m !== "cash" && <Field l={m === "qris" ? "Bank / e-wallet penerbit QRIS" : "Bank"} req><select name="bankName" defaultValue={def?.bankName ?? undefined} className="inp" required>{(m === "qris" ? [...BANKS, ...EWALLETS] : BANKS).map((b) => <option key={b}>{b}</option>)}</select></Field>}
      {m !== "cash" && <><Field l="Nama pemilik rekening asal" req={m === "transfer"}><input name="accountName" defaultValue={def?.accountName ?? ""} className="inp" required={m === "transfer"} placeholder="mis. Budi Santoso" /></Field><Field l={m === "qris" ? "No. rekening / HP e-wallet (opsional)" : "No. rekening asal"} req={m === "transfer"}><input name="accountNo" defaultValue={def?.accountNo ?? ""} inputMode="numeric" className="inp" required={m === "transfer"} placeholder="mis. 1234567890" /></Field></>}
    </div>
  );
}

export function UploadField({ kind, name, label, current, required }: { kind: UploadKind; name: string; label: string; current?: string | null; required?: boolean }) {
  const [url, setUrl] = useState(current ?? ""); const [prev, setPrev] = useState(current ?? ""); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return; setErr(""); setBusy(true); setPrev(URL.createObjectURL(f));
    try { const fd = new FormData(); fd.append("file", f); const r = await fetch(`/api/upload?kind=${kind}`, { method: "POST", body: fd }); const d = await r.json(); if (!r.ok) throw new Error(d.error); setUrl(d.url); }
    catch (x: any) { setErr(x.message); setPrev(""); setUrl(""); } finally { setBusy(false); }
  }
  return (
    <div className="space-y-2 text-sm"><p className="font-medium">{label}{required && <span className="ml-1 font-bold text-red-500">*</span>}</p>
      {prev && <img src={prev} alt="Pratinjau" className="h-32 rounded-lg border object-cover" />}
      <input type="file" accept="image/jpeg,image/png,image/webp" required={required && !url} onChange={pick} className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-paper file:px-3 file:py-2" />
      {busy && <p className="text-xs text-slate-500">Mengunggah…</p>}{err && <p className="text-xs text-red-700">{err}</p>}
      <input type="hidden" name={name} value={url} required={required} /></div>
  );
}

export const Avatar = ({ e, s = 48 }: { e: { name: string; photoUrl?: string | null }; s?: number }) =>
  e.photoUrl ? <img src={e.photoUrl} alt={e.name} style={{ width: s, height: s }} className="shrink-0 rounded-full object-cover" /> : <span style={{ width: s, height: s }} className="grid shrink-0 place-items-center rounded-full bg-moss font-bold text-white">{e.name.slice(0, 1)}</span>;

export const parseSpecs = (s?: string | null): [string, string][] => (s ?? "").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { const i = l.indexOf(":"); return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : ["", l]; });
