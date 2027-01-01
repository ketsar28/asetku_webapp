import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { route, need, ApiError } from "@/lib/api";
import { startSession } from "@/lib/auth";
import { PASSWORD_HINT, passwordOk } from "@/lib/password";
const sel = { name: true, email: true, phone: true, role: true, createdAt: true, mustChangePassword: true } as const;
export const GET = route(["admin", "staff", "finance", "user", "employee"], async (s) => prisma.user.findUnique({ where: { id: s!.id }, select: sel }));
export const PATCH = route(["admin", "staff", "finance", "user", "employee"], async (s, req: Request) => {
  const b = await req.json(); const data: any = {};
  if (b.name !== undefined) { need(typeof b.name === "string" && b.name.trim(), "Nama wajib diisi"); data.name = b.name.trim(); }
  if (b.phone !== undefined) data.phone = b.phone || null;
  if (b.newPassword) {
    need(passwordOk(b.newPassword), PASSWORD_HINT);
    const u = await prisma.user.findUniqueOrThrow({ where: { id: s!.id } });
    if (!(await bcrypt.compare(String(b.currentPassword ?? ""), u.passwordHash))) throw new ApiError(400, "Password saat ini salah");
    if (b.newPassword === b.currentPassword) throw new ApiError(400, "Password baru harus berbeda dari password saat ini");
    data.passwordHash = await bcrypt.hash(b.newPassword, 10); data.mustChangePassword = false; data.tokenVersion = { increment: 1 }; // sesi di perangkat lain ikut berakhir
  }
  const u = await prisma.user.update({ where: { id: s!.id }, data });
  await startSession(u); // nama & versi token di cookie ikut diperbarui
  return { name: u.name, email: u.email, phone: u.phone, role: u.role, createdAt: u.createdAt, mustChangePassword: u.mustChangePassword };
});
/** Keluar dari semua perangkat lain: token lama tidak berlaku, perangkat ini mendapat token baru. */
export const POST = route(["admin", "staff", "finance", "user", "employee"], async (s) => {
  await startSession(await prisma.user.update({ where: { id: s!.id }, data: { tokenVersion: { increment: 1 } } }));
  return { ok: true };
});
