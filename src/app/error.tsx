"use client";
import { useEffect } from "react";
import StatusPage from "./StatusPage";
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <StatusPage code="Ups" icon="alert" title="Halaman gagal ditampilkan" text={<>Datamu aman. Coba muat ulang; kalau masih terjadi, sampaikan ke admin{error.digest && <> dengan kode <code className="rounded bg-white px-1.5 py-0.5">{error.digest}</code></>}.</>}><button className="btn-ghost" onClick={reset}>Coba lagi</button></StatusPage>;
}
