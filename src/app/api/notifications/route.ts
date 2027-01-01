import { prisma } from "@/lib/prisma";
import { route } from "@/lib/api";
const ALL = ["admin", "staff", "finance", "user", "employee"] as const;
export const GET = route([...ALL], async (s, req: Request) => {
  const take = Math.min(200, Number(new URL(req.url).searchParams.get("take")) || 15);
  const [items, unread] = await Promise.all([
    prisma.notification.findMany({ where: { userId: s!.id }, orderBy: { createdAt: "desc" }, take }),
    prisma.notification.count({ where: { userId: s!.id, readAt: null } }),
  ]);
  return { items, unread };
});
/** Tandai semua sudah dibaca. */
export const POST = route([...ALL], async (s) => { await prisma.notification.updateMany({ where: { userId: s!.id, readAt: null }, data: { readAt: new Date() } }); return { ok: true }; });
