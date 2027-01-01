import { prisma } from "@/lib/prisma";
import { route } from "@/lib/api";
import { overdueBefore } from "@/lib/loan";
import { monthStart, periodOf } from "@/lib/period";
export const GET = route(["admin", "staff"], async () => {
  const live = { status: { notIn: ["disposed" as const, "sold" as const] } }; // aset yang masih dimiliki (sama untuk total, kondisi, kategori)
  const [total, borrowed, damaged, pending, pendingPurchases, inMaint, cond, cats, overdue, pendingList, logs, rows] = await Promise.all([
    prisma.asset.count({ where: live }),
    prisma.asset.count({ where: { status: "borrowed" } }),
    prisma.asset.count({ where: { condition: "damaged", status: { notIn: ["disposed", "sold"] } } }),
    prisma.loanRequest.count({ where: { status: "pending" } }),
    prisma.purchase.count({ where: { status: "pending" } }),
    // Jumlah ASET berkondisi "perawatan" (bukan jumlah catatan perawatan), sejalan dengan kartu "Aset rusak"
    prisma.asset.count({ where: { condition: "maintenance", ...live } }),
    prisma.asset.groupBy({ by: ["condition"], where: live, _count: true }),
    prisma.category.findMany({ select: { name: true, _count: { select: { assets: { where: live } } } } }),
    prisma.loanRequest.findMany({ where: { status: { in: ["on_loan", "overdue"] }, extensionOf: null, expectedReturnDate: { lt: overdueBefore() } }, include: { asset: { select: { name: true } }, user: { select: { name: true } } }, orderBy: { expectedReturnDate: "asc" }, take: 5 }),
    prisma.loanRequest.findMany({ where: { status: "pending" }, include: { asset: { select: { name: true } }, user: { select: { name: true } } }, orderBy: { createdAt: "asc" }, take: 5 }),
    prisma.assetLog.findMany({ include: { asset: { select: { name: true } }, user: { select: { name: true } } }, orderBy: { timestamp: "desc" }, take: 8 }),
    prisma.$queryRaw<{ month: string; total: bigint }[]>`
      SELECT DATE_FORMAT(request_date, '%Y-%m') AS month, COUNT(*) AS total
      FROM loan_requests WHERE request_date > DATE_SUB(NOW(), INTERVAL 12 MONTH) GROUP BY month ORDER BY month`,
  ]);
  return {
    total, borrowed, damaged, pending, pendingPurchases, inMaint,
    condition: cond.map((c) => ({ name: c.condition, value: c._count })),
    categories: cats.map((c) => ({ name: c.name, value: c._count.assets })),
    overdue, pendingList, logs,
    monthly: Array.from({ length: 12 }, (_, i) => { const month = periodOf(monthStart(periodOf(new Date()), i - 11)); return { month, total: Number(rows.find((r) => r.month === month)?.total ?? 0) }; }),
  };
});
