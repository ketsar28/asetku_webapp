"use client";
// Grafik ringan berbasis SVG (tanpa pustaka tambahan): batang/garis per bulan, area, dan donat.
// Ukuran mengikuti lebar kartu, nilai muncul saat kursor atau jari menyentuh kolomnya.
import { useEffect, useId, useRef, useState } from "react";

export type Series = { key: string; name: string; color: string; kind?: "bar" | "line" | "area"; striped?: boolean };
type Row = Record<string, any>;

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
/** "2027-01" menjadi "Jan 27". */
export const bulanPendek = (p: string) => (/^\d{4}-\d{2}$/.test(p) ? `${BULAN[Number(p.slice(5)) - 1]} ${p.slice(2, 4)}` : p);
/** Angka sumbu: 1,5 M / 250 jt / 40 rb. */
export const ringkas = (v: number) => {
  const a = Math.abs(v), f = (n: number, s: string) => `${n.toLocaleString("id-ID", { maximumFractionDigits: 1 })} ${s}`;
  return a >= 1e9 ? f(v / 1e9, "M") : a >= 1e6 ? f(v / 1e6, "jt") : a >= 1e3 ? f(v / 1e3, "rb") : String(Math.round(v));
};
function useWidth() {
  const ref = useRef<HTMLDivElement>(null), [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(ref.current); return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}
/** Langkah sumbu yang bulat (1, 2, 5 x 10^n). */
function ticks(min: number, max: number, int: boolean) {
  const span = max - min || 1, raw = span / 4, p = 10 ** Math.floor(Math.log10(raw)), step = Math.max(int ? 1 : 0, [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw)!);
  const out: number[] = []; for (let v = Math.floor(min / step) * step; v < max + step * 0.999; v += step) out.push(v);
  return out;
}

export function TrendChart({ data, x = "month", series, height = 240, fmt = ringkas, int = false, label }: { data: Row[]; x?: string; series: Series[]; height?: number; fmt?: (v: number) => string; int?: boolean; label: string }) {
  const [ref, w] = useWidth(), [hi, setHi] = useState<number | null>(null), id = useId().replace(/:/g, "");
  const vals = data.flatMap((d) => series.map((s) => Number(d[s.key]) || 0)), T = ticks(Math.min(0, ...vals), Math.max(int ? 4 : 1, ...vals), int);
  const lo = T[0], top = T[T.length - 1], L = 52, R = 8, TP = 10, BT = 26, iw = Math.max(0, w - L - R), ih = height - TP - BT;
  const y = (v: number) => TP + ih - ((v - lo) / (top - lo)) * ih, slot = iw / Math.max(1, data.length), cx = (i: number) => L + slot * (i + 0.5);
  const bars = series.filter((s) => !s.kind || s.kind === "bar"), lines = series.filter((s) => s.kind === "line" || s.kind === "area");
  const bw = Math.min(22, (slot * 0.64) / Math.max(1, bars.length) - 2), every = Math.ceil(56 / Math.max(1, slot));
  const path = (k: string) => data.map((d, i) => `${i ? "L" : "M"}${cx(i).toFixed(1)},${y(Number(d[k]) || 0).toFixed(1)}`).join("");
  /** Batang dengan ujung data membulat dan pangkal rata di garis nol. */
  const bar = (bx: number, v: number) => { const a = y(0), b = y(v), h = Math.abs(a - b), r = Math.min(4, h, bw / 2), s = v >= 0 ? 1 : -1; return h < 0.5 ? "" : `M${bx},${a}V${b + s * r}Q${bx},${b} ${bx + r},${b}H${bx + bw - r}Q${bx + bw},${b} ${bx + bw},${b + s * r}V${a}Z`; };
  return (
    <div>
      {series.length > 1 && <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">{series.map((s) => <span key={s.key} className="inline-flex items-center gap-1.5"><svg width="12" height="12" aria-hidden>{s.kind === "line" ? <path d="M0 6h12" stroke={s.color} strokeWidth="2.5" /> : <rect width="12" height="12" rx="3" fill={s.striped ? `url(#${id}-${s.key})` : s.color} />}</svg>{s.name}</span>)}</div>}
      <div ref={ref} className="relative" style={{ height }} onMouseLeave={() => setHi(null)}>
        {w > 0 && <svg width={w} height={height} role="img" aria-label={label} className="block">
          <defs>{series.map((s) => s.kind === "area"
            ? <linearGradient key={s.key} id={`${id}-${s.key}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={s.color} stopOpacity=".28" /><stop offset="100%" stopColor={s.color} stopOpacity="0" /></linearGradient>
            : <pattern key={s.key} id={`${id}-${s.key}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill={s.color} /><path d="M0 0V6" stroke="#fff" strokeOpacity=".45" strokeWidth="3" /></pattern>)}</defs>
          {T.map((t) => <g key={t}><path d={`M${L} ${y(t)}H${w - R}`} stroke={t === 0 ? "#94a3b8" : "#e2e8f0"} strokeWidth="1" /><text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#64748b">{fmt(t)}</text></g>)}
          {hi !== null && <rect x={L + slot * hi} y={TP} width={slot} height={ih} fill="#14342F" opacity=".06" rx="6" />}
          {data.map((d, i) => <g key={i}>{bars.map((s, k) => <path key={s.key} d={bar(cx(i) - (bars.length * (bw + 2) - 2) / 2 + k * (bw + 2), Number(d[s.key]) || 0)} fill={s.striped ? `url(#${id}-${s.key})` : s.color} className="grow-bar" style={{ transformOrigin: `0 ${y(0)}px`, animationDelay: `${i * 35}ms` }} />)}
            {i % every === 0 && <text x={cx(i)} y={height - 8} textAnchor="middle" fontSize="11" fill="#64748b">{bulanPendek(String(d[x]))}</text>}</g>)}
          {lines.map((s) => <g key={s.key}>{s.kind === "area" && data.length > 1 && <path d={`${path(s.key)}L${cx(data.length - 1)},${y(0)}L${cx(0)},${y(0)}Z`} fill={`url(#${id}-${s.key})`} className="fade-in" />}
            <path d={path(s.key)} pathLength={1} fill="none" stroke={s.color} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" className="draw-line" />
            {data.map((d, i) => (hi === i || data.length === 1) && <circle key={i} cx={cx(i)} cy={y(Number(d[s.key]) || 0)} r="4.5" fill={s.color} stroke="#fff" strokeWidth="2" />)}</g>)}
          {data.map((_, i) => <rect key={i} x={L + slot * i} y="0" width={slot} height={height} fill="transparent" onMouseEnter={() => setHi(i)} onTouchStart={() => setHi(i)} />)}
        </svg>}
        {hi !== null && data[hi] && <div className="pointer-events-none absolute z-10 min-w-[150px] rounded-lg bg-ink px-3 py-2 text-xs text-white shadow-xl" style={{ top: 4, ...(cx(hi) > w / 2 ? { right: w - cx(hi) + slot / 2 + 4 } : { left: cx(hi) + slot / 2 + 4 }) }}>
          <p className="mb-1 font-semibold">{bulanPendek(String(data[hi][x]))}</p>
          {series.map((s) => <p key={s.key} className="flex justify-between gap-4"><span className="text-white/70">{s.name}</span><b className="tabular-nums">{int ? Number(data[hi][s.key]) || 0 : `Rp ${Math.round(Number(data[hi][s.key]) || 0).toLocaleString("id-ID")}`}</b></p>)}</div>}
      </div>
    </div>
  );
}

export function Donut({ data, center, sub }: { data: { name: string; value: number; color: string }[]; center: string; sub: string }) {
  const total = data.reduce((t, d) => t + d.value, 0) || 1, R = 60, C = 2 * Math.PI * R; let acc = 0;
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" role="img" aria-label={data.map((d) => `${d.name} ${d.value}`).join(", ")}>
          {data.map((d) => { const len = (d.value / total) * C, off = acc; acc += len; return <circle key={d.name} cx="80" cy="80" r={R} fill="none" stroke={d.color} strokeWidth="20" strokeDasharray={`${Math.max(0, len - 3)} ${C}`} strokeDashoffset={-off} className="fade-in"><title>{`${d.name}: ${d.value}`}</title></circle>; })}
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center"><b className="text-2xl font-extrabold text-ink">{center}</b><span className="text-[11px] text-slate-500">{sub}</span></div>
      </div>
      <ul className="space-y-2 text-sm">{data.map((d) => <li key={d.name} className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} /><span className="w-24 text-slate-600">{d.name}</span><b className="tabular-nums">{d.value}</b></li>)}</ul>
    </div>
  );
}

/** Daftar batang horizontal (peringkat kategori). */
export function RankBars({ rows, fmt = (v) => String(v) }: { rows: { name: string; value: number }[]; fmt?: (v: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return <div className="space-y-3">{rows.map((r, i) => <div key={r.name}><div className="mb-1 flex justify-between gap-2 text-sm"><span className="min-w-0">{r.name}</span><b className="shrink-0 tabular-nums">{fmt(r.value)}</b></div><div className="h-2 overflow-hidden rounded-full bg-paper"><div className="grow-x h-2 rounded-full bg-moss" style={{ width: `${Math.max(1.5, (r.value / max) * 100)}%`, animationDelay: `${i * 60}ms` }} /></div></div>)}</div>;
}
