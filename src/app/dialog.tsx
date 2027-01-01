"use client";
// Dialog seragam pengganti window.confirm / alert / prompt bawaan browser + toast.
// Pakai dari komponen client mana saja:  if (await confirmDialog({ title: "Hapus aset?", tone: "danger" })) ...
import { useEffect, useRef, useState } from "react";

type Tone = "danger" | "warning" | "primary" | "success" | "info";
type Input = { label?: string; placeholder?: string; defaultValue?: string; required?: boolean; multiline?: boolean; money?: boolean };
type Opts = { title: string; message?: React.ReactNode; confirmText?: string; cancelText?: string | false; tone?: Tone; input?: Input };
type Req = Opts & { kind: "confirm" | "alert" | "prompt"; done: (v: unknown) => void };

let push: ((r: Req) => void) | null = null;
const queue: Req[] = [];
function open<T>(kind: Req["kind"], o: Opts): Promise<T> {
  return new Promise((done) => { const r = { ...o, kind, done } as Req; push ? push(r) : queue.push(r); });
}

/** Konfirmasi ya/tidak. Hasil true kalau pengguna menekan tombol konfirmasi. */
export const confirmDialog = (o: Opts) => open<boolean>("confirm", { tone: "primary", confirmText: "Ya, lanjutkan", cancelText: "Batal", ...o });
/** Pemberitahuan dengan satu tombol. */
export const alertDialog = (o: Opts) => open<void>("alert", { tone: "info", confirmText: "Mengerti", cancelText: false, ...o });
/** Minta isian teks. Hasil null kalau dibatalkan; kalau input.money, hasilnya angka dalam bentuk string tanpa titik. */
export const promptDialog = (o: Opts & { input: Input }) => open<string | null>("prompt", { tone: "primary", confirmText: "Simpan", cancelText: "Batal", ...o });

type Toast = { id: number; text: string; tone: Tone };
let pushToast: ((t: Toast) => void) | null = null, hapusToast: (() => void) | null = null;
/** Notifikasi singkat di pojok layar (hilang sendiri). */
export const toast = (text: string, tone: Tone = "success") => pushToast?.({ id: Date.now() + Math.random(), text, tone });

/** Dipanggil saat jendela isian dibuka, supaya notifikasi lama tidak menutupi isinya. */
export const clearToasts = () => hapusToast?.();

const TONE: Record<Tone, { ring: string; btn: string; icon: string }> = {
  danger: { ring: "bg-red-50 text-red-600", btn: "bg-red-600 hover:bg-red-700 focus-visible:outline-red-600", icon: "M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" },
  warning: { ring: "bg-amber-50 text-amber-600", btn: "bg-amber-600 hover:bg-amber-700 focus-visible:outline-amber-600", icon: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 8v4M12 16h.01" },
  primary: { ring: "bg-emerald-50 text-moss", btn: "bg-moss hover:bg-ink focus-visible:outline-moss", icon: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01" },
  success: { ring: "bg-emerald-50 text-moss", btn: "bg-moss hover:bg-ink focus-visible:outline-moss", icon: "M22 11.1V12a10 10 0 1 1-5.9-9.1M22 4 12 14l-3-3" },
  info: { ring: "bg-sky-50 text-sky-600", btn: "bg-moss hover:bg-ink focus-visible:outline-moss", icon: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01" },
};
const Ico = ({ d, c = "h-6 w-6" }: { d: string; c?: string }) => <svg className={c} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
const fmt = (s: string) => { const n = s.replace(/\D/g, ""); return n ? Number(n).toLocaleString("id-ID") : ""; };

/** Dipasang sekali di layout. */
export function DialogHost() {
  const [cur, setCur] = useState<Req | null>(null);
  const [val, setVal] = useState("");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const inp = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const ok = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    push = (r) => setCur((c) => { if (c) { queue.push(r); return c; } return r; });
    pushToast = (t) => { setToasts((x) => [...x, t]); setTimeout(() => setToasts((x) => x.filter((y) => y.id !== t.id)), 3800); };
    hapusToast = () => setToasts([]);
    if (queue.length) setCur(queue.shift()!);
    return () => { push = null; pushToast = null; hapusToast = null; };
  }, []);
  useEffect(() => {
    if (!cur) return;
    const d = cur.input?.defaultValue ?? ""; setVal(cur.input?.money ? fmt(d) : d);
    const prev = document.activeElement as HTMLElement | null;
    setTimeout(() => (cur.input ? inp.current : ok.current)?.focus(), 30);
    return () => prev?.focus?.();
  }, [cur]);

  const raw = cur?.input?.money ? val.replace(/\D/g, "") : val;
  const invalid = !!cur?.input?.required && !raw.trim();
  function close(v: unknown) { if (!cur) return; cur.done(v); setCur(queue.shift() ?? null); }
  const cancel = () => close(cur?.kind === "confirm" ? false : cur?.kind === "prompt" ? null : undefined);
  const accept = () => { if (!cur || invalid) return; close(cur.kind === "confirm" ? true : cur.kind === "prompt" ? raw.trim() : undefined); };

  useEffect(() => {
    if (!cur) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); cancel(); } else if (e.key === "Enter" && !(e.target instanceof HTMLTextAreaElement) && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); accept(); } };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  });

  const t = TONE[cur?.tone ?? "primary"];
  return (
    <>
      {cur && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-ink/55 p-0 backdrop-blur-[2px] animate-[fade_.15s_ease-out] sm:items-center sm:p-4 print:hidden" onMouseDown={(e) => e.target === e.currentTarget && cur.cancelText !== false && cancel()}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="dlg-t" className="w-full max-w-md rounded-t-2xl bg-white p-6 shadow-2xl animate-[pop_.18s_ease-out] sm:rounded-2xl">
            <div className="flex gap-4">
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${t.ring}`}><Ico d={t.icon} /></span>
              <div className="min-w-0 flex-1 pt-1">
                <h2 id="dlg-t" className="text-lg font-bold leading-snug text-slate-900">{cur.title}</h2>
                {cur.message && <div className="mt-1.5 text-sm leading-relaxed text-slate-600">{cur.message}</div>}
              </div>
            </div>
            {cur.input && (
              <label className="mt-5 block space-y-1.5 text-sm font-medium text-slate-700">
                {cur.input.label && <span>{cur.input.label}{cur.input.required && <span className="ml-1 text-red-500">*</span>}</span>}
                {cur.input.multiline
                  ? <textarea ref={inp} rows={3} value={val} onChange={(e) => setVal(e.target.value)} placeholder={cur.input.placeholder} className="inp resize-none" />
                  : <div className="relative">{cur.input.money && <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-slate-400">Rp</span>}
                      <input ref={inp} value={val} inputMode={cur.input.money ? "numeric" : undefined} onChange={(e) => setVal(cur.input!.money ? fmt(e.target.value) : e.target.value)} placeholder={cur.input.placeholder} className={`inp ${cur.input.money ? "pl-10" : ""}`} /></div>}
              </label>
            )}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              {cur.cancelText !== false && <button onClick={cancel} className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">{cur.cancelText}</button>}
              <button ref={ok} onClick={accept} disabled={invalid} className={`rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${t.btn}`}>{cur.confirmText}</button>
            </div>
          </div>
        </div>
      )}
      <div className="pointer-events-none fixed inset-x-0 top-[4.5rem] z-[110] flex flex-col items-center gap-2 px-3 sm:inset-x-auto sm:right-4 sm:items-end print:hidden" aria-live="polite">
        {toasts.map((x) => (
          <div key={x.id} className="flex max-w-sm items-start gap-2.5 rounded-xl border bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-lg animate-[pop_.18s_ease-out]">
            <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${TONE[x.tone].ring}`}><Ico d={TONE[x.tone].icon} c="h-4 w-4" /></span><span className="pt-0.5">{x.text}</span>
          </div>
        ))}
      </div>
    </>
  );
}
