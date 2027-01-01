import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { homeOf } from "@/lib/home";
import { alamat } from "@/lib/alamat";

/** Halaman yang boleh dibuka tiap peran. Admin boleh semuanya. Keamanan data tetap dijaga di API (route()). */
const COMMON = ["/profile", "/notifications", "/help", "/akses-ditolak"];
const ALLOW: Record<string, string[]> = {
  staff: ["/dashboard", "/assets", "/maintenance", "/stock-opname", "/catalog", "/loans", "/purchases", "/withdrawals", "/checkout", "/buy-checkout", "/pay", "/portal", "/wallet"],
  finance: ["/finance"],
  user: ["/portal", "/catalog", "/loans", "/purchases", "/checkout", "/buy-checkout", "/wallet", "/pay"],
  employee: ["/overtime", "/reimburse", "/maintenance"],
};
const under = (p: string, list: string[]) => list.some((x) => p === x || p.startsWith(`${x}/`));

export async function middleware(req: NextRequest) {
  const { pathname: p, search } = req.nextUrl;
  const go = (to: string) => NextResponse.redirect(alamat(req, to));
  const login = `/login?next=${encodeURIComponent(p + search)}`;
  const token = req.cookies.get("token")?.value;
  if (!token) return go(login);
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.JWT_SECRET!));
    const role = String(payload.role);
    if (payload.mcp && p !== "/profile") return go("/profile?wajib=1"); // password awal harus diganti dulu
    if (role === "admin" || under(p, COMMON) || under(p, ALLOW[role] ?? [])) return NextResponse.next();
    return p === "/dashboard" ? go(homeOf(role)) : go(`/akses-ditolak?dari=${encodeURIComponent(p)}`);
  } catch { return go(login); }
}
export const config = { matcher: ["/dashboard/:path*", "/catalog/:path*", "/loans/:path*", "/purchases/:path*", "/overtime/:path*", "/reimburse/:path*", "/buy-checkout/:path*", "/assets/:path*", "/maintenance/:path*", "/users/:path*", "/finance/:path*", "/portal/:path*", "/profile/:path*", "/pay/:path*", "/checkout/:path*", "/employees/:path*", "/payroll/:path*", "/wallet/:path*", "/withdrawals/:path*", "/stock-opname/:path*", "/notifications/:path*", "/help/:path*", "/akses-ditolak"] };
