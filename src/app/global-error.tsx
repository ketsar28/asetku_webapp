"use client";
// Pengaman terakhir bila kerangka aplikasi sendiri gagal dimuat (mis. database belum menyala).
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="id"><body style={{ fontFamily: "system-ui", background: "#F4F5F2", color: "#14342F", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, textAlign: "center", padding: 24 }}>
      <div><img src="/logo.png" alt="AsetKu" width={150} /><h1>Aplikasi belum bisa dibuka</h1><p>Server atau database sedang tidak merespons. Tunggu sebentar, lalu coba lagi.</p>
        <button onClick={reset} style={{ padding: "10px 22px", border: 0, borderRadius: 8, background: "#078A4B", color: "#fff", fontWeight: 700, cursor: "pointer" }}>Coba lagi</button></div>
    </body></html>
  );
}
