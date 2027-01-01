"use client";
// Gerak halus yang dipakai bersama. Semua berhenti bila pengguna memilih "kurangi gerakan" di perangkatnya.
import { useEffect, useRef, useState } from "react";
const still = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Angka yang menghitung naik saat pertama tampil. */
export function CountUp({ value, fmt = (n) => Math.round(n).toLocaleString("id-ID"), ms = 900 }: { value: number; fmt?: (n: number) => string; ms?: number }) {
  const [v, setV] = useState(value), from = useRef(0);
  useEffect(() => {
    if (still() || document.hidden) { setV(value); from.current = value; return; }
    const a = from.current, t0 = performance.now(); let id = 0;
    const step = (t: number) => { const p = Math.min(1, (t - t0) / ms), e = 1 - (1 - p) ** 3; setV(a + (value - a) * e); if (p < 1) id = requestAnimationFrame(step); else from.current = value; };
    id = requestAnimationFrame(step);
    const done = setTimeout(() => setV(value), ms + 300); // pengaman bila tab dipindah saat angka berjalan
    return () => { cancelAnimationFrame(id); clearTimeout(done); };
  }, [value, ms]);
  return <span className="tabular-nums">{fmt(v)}</span>;
}

/** Muncul perlahan saat elemen masuk layar. */
export function Reveal({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null), [on, setOn] = useState(false);
  useEffect(() => {
    if (!ref.current) return; if (still()) { setOn(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: "0px 0px -8% 0px" });
    io.observe(ref.current); return () => io.disconnect();
  }, []);
  return <div ref={ref} data-on={on} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}
