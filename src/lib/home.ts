// Halaman awal tiap peran setelah login. MURNI: aman dipakai middleware, server, dan client.
const HOME: Record<string, string> = { user: "/portal", employee: "/overtime", finance: "/finance" };
export const homeOf = (role?: string | null) => HOME[role ?? ""] ?? "/dashboard";
/** Tujuan setelah login: hanya alamat di dalam aplikasi, supaya tidak bisa dibelokkan ke situs lain. */
export const safeNext = (v?: string | null) => (v && /^\/(?![/\\])/.test(v) && !/^\/(login|api)\b/.test(v) ? v : null);
