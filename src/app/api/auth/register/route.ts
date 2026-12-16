import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { route, need, ApiError } from "@/lib/api";
import { limit } from "@/lib/ratelimit";
import { PASSWORD_HINT, passwordOk } from "@/lib/password";
export const POST = route(null, async (_s, req: Request) => {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!limit(`register:${ip}`, 5, 3_600_000) || !limit("register:all", 100, 3_600_000)) throw new ApiError(429, "Terlalu banyak pendaftaran. Coba lagi nanti.");
  const b = await req.json(), email = String(b?.email ?? "").trim().toLowerCase(), name = typeof b?.name === "string" ? b.name.trim() : "", phone = typeof b?.phone === "string" ? b.phone.trim() : "";
  need(name && name.length <= 100 && email.length <= 150 && phone.length <= 30 && /^\S+@\S+\.\S+$/.test(email), "Nama/email tidak valid");
  need(passwordOk(b.password), PASSWORD_HINT);
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) throw new ApiError(409, "Email sudah terdaftar");
  // departmentId dari klien diabaikan; role selalu default "user"
  const u = await prisma.user.create({ data: { name, email, phone: phone || null, passwordHash: await bcrypt.hash(b.password, 10) } })
    .catch((e) => { throw e?.code === "P2002" ? new ApiError(409, "Email sudah terdaftar") : e; });
  return { id: u.id };
});
