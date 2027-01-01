"use client";
import Link from "next/link";
import { useState } from "react";
import { homeOf } from "@/lib/home";
import { Icon } from "../icons";
import { api, Field } from "../ui";
const DEMO = [["Admin", "admin@example.com"], ["Staf gudang", "staff@example.com"], ["Keuangan", "finance@example.com"], ["Penyewa", "user@example.com"]];
export default function LoginForm({ next, register, demo }: { next: string | null; register: boolean; demo: string | null }) {
  const [reg, setReg] = useState(register), [err, setErr] = useState(""), [ok, setOk] = useState(""), [busy, setBusy] = useState(false), [show, setShow] = useState(false), [email, setEmail] = useState(""), [pw, setPw] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setOk(""); setBusy(true);
    const f = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (reg) { await api("/api/auth/register", "POST", f); setReg(false); setOk("Akun berhasil dibuat. Silakan masuk."); setBusy(false); return; }
      const d = await api("/api/auth/login", "POST", f);
      location.href = d.mustChangePassword ? "/profile?wajib=1" : next ?? homeOf(d.role); // muat penuh agar kerangka aplikasi memakai sesi baru
    } catch (x: any) { setErr(x.message); setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <div><h2 className="text-2xl font-extrabold text-ink">{reg ? "Buat akun penyewa" : "Selamat datang kembali"}</h2><p className="mt-1 text-sm text-slate-500">{reg ? "Gratis, langsung bisa memesan." : "Masuk untuk melanjutkan."}</p></div>
      {ok && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{ok}</p>}
      {err && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</p>}
      {reg && <><Field l="Nama lengkap" req><input name="name" autoComplete="name" className="inp" required /></Field><Field l="No. telepon / WhatsApp"><input name="phone" inputMode="tel" autoComplete="tel" className="inp" placeholder="08xxxxxxxxxx" /></Field></>}
      <Field l="Email" req><input name="email" type="email" autoComplete="email" className="inp" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" /></Field>
      <Field l="Password" req><span className="relative block"><input name="password" type={show ? "text" : "password"} autoComplete={reg ? "new-password" : "current-password"} minLength={8} className="inp pr-10" required value={pw} onChange={(e) => setPw(e.target.value)} /><button type="button" onClick={() => setShow(!show)} aria-label={show ? "Sembunyikan password" : "Lihat password"} className={`absolute inset-y-0 right-0 grid w-10 place-items-center ${show ? "text-moss" : "text-slate-400"}`}><Icon n="eye" s={18} /></button></span></Field>
      {reg ? <p className="text-xs text-slate-500">Minimal 8 karakter, gabungan huruf dan angka.</p> : <Link href="/forgot" className="link ml-auto block w-fit py-1 text-sm">Lupa password?</Link>}
      <button className="btn w-full !py-2.5" disabled={busy}>{busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}{busy ? "Sebentar…" : reg ? "Daftar" : "Masuk"}</button>
      <p className="text-center text-sm text-slate-600">{reg ? "Sudah punya akun?" : "Belum punya akun?"} <button type="button" className="link" onClick={() => { setReg(!reg); setErr(""); setOk(""); }}>{reg ? "Masuk" : "Daftar"}</button></p>
      {demo && !reg && <div className="border-t pt-4"><p className="mb-2 text-xs font-medium text-slate-500">Coba dengan akun contoh</p><div className="grid grid-cols-2 gap-2">{DEMO.map(([l, m]) => <button key={m} type="button" className="btn-ghost justify-center" onClick={() => { setEmail(m); setPw(demo); }}>{l}</button>)}</div></div>}
    </form>
  );
}
