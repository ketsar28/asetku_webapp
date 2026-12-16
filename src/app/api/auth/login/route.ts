import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signToken } from "@/lib/auth";
import { clearLimit, limit } from "@/lib/ratelimit";
let dummy: string | undefined; // hash palsu: email tak terdaftar tetap menjalankan bcrypt agar waktu respons tidak membocorkan keberadaan akun
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return NextResponse.json({ error: "Format data tidak valid" }, { status: 400 });
  const email = String(b.email ?? "").trim().toLowerCase(), password = String(b.password ?? "");
  // limiter per akun (tidak bergantung IP/X-Forwarded-For yang bisa dipalsukan) + limiter per IP+akun
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local", key = `login:${ip}:${email}`, acct = `login-acct:${email}`;
  if (!limit(acct, 10, 15 * 60_000) || !limit(key, 8, 15 * 60_000)) return NextResponse.json({ error: "Terlalu banyak percobaan login. Coba lagi dalam 15 menit." }, { status: 429 });
  const u = email ? await prisma.user.findUnique({ where: { email } }) : null;
  const ok = await bcrypt.compare(password, u?.passwordHash ?? (dummy ??= bcrypt.hashSync("dummy-password-0", 10)));
  if (!u || !ok) return NextResponse.json({ error: "Email atau password salah" }, { status: 401 });
  if (!u.isActive) return NextResponse.json({ error: "Akun dinonaktifkan. Hubungi admin." }, { status: 403 });
  clearLimit(key); clearLimit(acct);
  const res = NextResponse.json({ role: u.role });
  res.cookies.set("token", await signToken({ id: u.id, role: u.role, name: u.name }),
    { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 28800 });
  return res;
}
