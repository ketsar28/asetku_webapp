// Helper HTML/teks untuk dokumen server (kwitansi, berita acara, email, notifikasi). MURNI: tanpa import.
/** Escape teks sebelum disisipkan ke HTML. */
export const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
/** Rupiah dibulatkan, untuk teks server (bukan rp() di ui.tsx). */
export const rpS = (n: unknown) => `Rp ${Math.round(Number(n ?? 0)).toLocaleString("id-ID")}`;
/** Tanggal panjang WIB ("01 Januari 2026"), opsional dengan jam. */
export const tglWIB = (d?: Date | null, time = false) => (d ? d.toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "long", year: "numeric", ...(time ? { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false } : {}) }) : "-");
/** Halaman HTML siap cetak (kerangka sama untuk kwitansi & berita acara). */
export const htmlPage = (title: string, body: string, status = 200, cache = "no-store") => new Response(`<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><body style="font-family:system-ui,Arial;background:#F4F5F2;margin:0;padding:16px;color:#1f2937">${body}</body></html>`, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": cache } });
