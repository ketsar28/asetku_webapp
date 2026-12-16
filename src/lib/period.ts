// Helper tanggal WIB yang MURNI (tanpa Prisma / next/headers), aman di-import halaman client maupun server.
/** Periode "YYYY-MM" menurut WIB (UTC+7), tidak bergantung zona waktu server. */
export const periodOf = (d: Date) => { const x = new Date(+d + 7 * 3600000); return `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, "0")}`; };
/** Awal/akhir hari "YYYY-MM-DD" dalam WIB. */
export const parseDayStart = (s: string) => new Date(`${s.slice(0, 10)}T00:00:00+07:00`);
export const parseDayEnd = (s: string) => new Date(`${s.slice(0, 10)}T23:59:59.999+07:00`);
/** Awal bulan "YYYY-MM" (+n bulan) dalam WIB. */
export const monthStart = (p: string, n = 0) => { const y = Number(p.slice(0, 4)), m = Number(p.slice(5, 7)) - 1 + n, yy = y + Math.floor(m / 12), mm = ((m % 12) + 12) % 12; return new Date(`${yy}-${String(mm + 1).padStart(2, "0")}-01T00:00:00+07:00`); };
