"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { confirmDialog, toast } from "../dialog";
import { Icon } from "../icons";
import { ROLE_LABEL } from "../nav";
import { api, ErrorBox, Field, Loading, tgl } from "../ui";
function Profile() {
  const wajib = !!useSearchParams().get("wajib"), [u, setU] = useState<any>(null), [err, setErr] = useState(""), [perr, setPerr] = useState(""), [pw, setPw] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { api("/api/profile").then(setU).catch((e) => setErr(e.message)); }, []);
  async function save(e: React.FormEvent<HTMLFormElement>) { e.preventDefault(); setBusy(true); try { setU(await api("/api/profile", "PATCH", Object.fromEntries(new FormData(e.currentTarget)))); setErr(""); toast("Profil disimpan."); } catch (x: any) { setErr(x.message); } setBusy(false); }
  async function change(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const el = e.currentTarget, f: any = Object.fromEntries(new FormData(el)); if (f.newPassword !== f.confirm) return setPerr("Ulangi password baru dengan isian yang sama.");
    setBusy(true); try { await api("/api/profile", "PATCH", { currentPassword: f.currentPassword, newPassword: f.newPassword }); if (wajib) { location.href = "/"; return; } setPerr(""); setPw(""); el.reset(); toast("Password diganti. Perangkat lain otomatis keluar."); } catch (x: any) { setPerr(x.message); } setBusy(false);
  }
  const others = async () => { if (await confirmDialog({ title: "Keluar dari perangkat lain?", message: "Semua perangkat selain yang sedang kamu pakai harus masuk ulang.", tone: "warning", confirmText: "Ya, keluarkan" })) api("/api/profile", "POST").then(() => toast("Perangkat lain sudah dikeluarkan.")).catch((e) => setErr(e.message)); };
  const rule: [string, boolean][] = [["8 karakter", pw.length >= 8], ["huruf", /[A-Za-z]/.test(pw)], ["angka", /\d/.test(pw)]];
  if (!u) return err ? <ErrorBox text={err} /> : <Loading />;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {wajib && <p className="flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"><Icon n="shield" /><span><b>Ganti password dulu.</b> Password sekarang dibuatkan admin, jadi perlu diganti sebelum memakai aplikasi.</span></p>}
      <div className="flex items-center gap-4"><span className="grid h-16 w-16 place-items-center rounded-2xl bg-ink text-2xl font-extrabold uppercase text-white">{u.name.slice(0, 1)}</span><div><h1 className="text-2xl font-extrabold">{u.name}</h1><p className="text-sm text-slate-500">{ROLE_LABEL[u.role]} • bergabung {tgl(u.createdAt)}</p></div></div>
      <div className="grid items-start gap-4 md:grid-cols-2">
        {!wajib && <form onSubmit={save} className="card space-y-3"><p className="font-bold">Data diri</p>{err && <ErrorBox text={err} />}<Field l="Email"><input value={u.email} disabled className="inp bg-paper" /></Field><Field l="Nama lengkap" req><input name="name" defaultValue={u.name} className="inp" required /></Field><Field l="No. telepon / WhatsApp"><input name="phone" defaultValue={u.phone ?? ""} className="inp" /></Field><button className="btn w-full" disabled={busy}>Simpan profil</button></form>}
        <div className="space-y-4"><form onSubmit={change} className="card space-y-3"><p className="font-bold">Ganti password</p>{perr && <ErrorBox text={perr} />}<Field l="Password saat ini" req><input name="currentPassword" type="password" autoComplete="current-password" className="inp" required /></Field><Field l="Password baru" req><input name="newPassword" type="password" autoComplete="new-password" minLength={8} className="inp" required value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          <p className="flex gap-3 text-xs">{rule.map(([t, ok]) => <span key={t} className={`inline-flex items-center gap-1 transition ${ok ? "font-semibold text-moss" : "text-slate-500"}`}><Icon n={ok ? "check" : "x"} s={12} />{t}</span>)}</p><Field l="Ulangi password baru" req><input name="confirm" type="password" autoComplete="new-password" minLength={8} className="inp" required /></Field><button className="btn w-full" disabled={busy}>Ganti password</button></form>
          {!wajib && <div className="card flex flex-wrap items-center gap-3 text-sm"><Icon n="lock" /><span className="min-w-[12rem] flex-1">Pernah masuk di komputer umum?</span><button className="btn-ghost" onClick={others}>Keluarkan perangkat lain</button></div>}</div>
      </div>
    </div>
  );
}
export default function Page() { return <Suspense fallback={<Loading />}><Profile /></Suspense>; }
