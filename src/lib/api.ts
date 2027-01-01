import { NextResponse } from "next/server";
import { getSession, Session } from "./auth";
import { prisma } from "./prisma";
export class ApiError extends Error { constructor(public status: number, msg: string) { super(msg); } }
type Role = Session["role"];
/**
 * Sesi dari cookie + cek ke database: akun masih ada & aktif, role diambil dari DB (bukan dari JWT yang bisa basi 8 jam).
 * Pakai ini (bukan getSession) di handler yang tidak dibungkus route(), mis. export file / kwitansi HTML.
 */
export async function activeSession(token?: Session | null): Promise<Session | null> {
  const s = token === undefined ? await getSession() : token; if (!s) return null;
  const u = await prisma.user.findUnique({ where: { id: s.id }, select: { isActive: true, role: true, name: true, tokenVersion: true } });
  return u?.isActive && (s.tv ?? 0) === u.tokenVersion ? { ...s, role: u.role, name: u.name } : null;
}
/** Membungkus handler: autentikasi, RBAC, dan error handling JSON seragam. */
export function route<T extends unknown[]>(roles: Role[] | null, fn: (s: Session | null, ...a: T) => Promise<unknown>) {
  return async (...a: T) => {
    try {
      const raw = await getSession(), s = raw && (await activeSession(raw));
      if (raw && !s) throw new ApiError(401, "Sesi sudah berakhir atau akun dinonaktifkan. Silakan login ulang.");
      if (roles && !s) throw new ApiError(401, "Belum login");
      if (roles && s && !roles.includes(s.role)) throw new ApiError(403, "Akses ditolak");
      return NextResponse.json(await fn(s, ...a));
    } catch (e: any) {
      if (e?.digest === "DYNAMIC_SERVER_USAGE") throw e; // sinyal internal Next.js (rute dinamis), bukan error aplikasi
      if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
      if (e?.code === "PERIOD_CLOSED") return NextResponse.json({ error: e.message }, { status: 409 });
      if (e?.code === "P2002") return NextResponse.json({ error: "Data duplikat" }, { status: 409 });
      if (e?.code === "P2025") return NextResponse.json({ error: "Data tidak ditemukan" }, { status: 404 });
      if (e instanceof SyntaxError) return NextResponse.json({ error: "Format data tidak valid" }, { status: 400 });
      if (e?.code === "P2003") return NextResponse.json({ error: "Data terkait tidak ditemukan. Muat ulang halaman atau login ulang." }, { status: 409 });
      console.error(e);
      return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
    }
  };
}
/** Endpoint cron: wajib header Authorization: Bearer <CRON_SECRET> (dan CRON_SECRET harus di-set). */
export const cronOk = (req: Request) => !!process.env.CRON_SECRET && req.headers.get("authorization") === `Bearer ${process.env.CRON_SECRET}`;
export const need = (c: unknown, msg: string) => { if (!c) throw new ApiError(400, msg); };
