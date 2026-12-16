import { prisma } from "@/lib/prisma";
import { route, need, ApiError } from "@/lib/api";
import { payInfo } from "@/lib/finance";
/** Membayar gaji: slip menjadi "paid" dan pengeluaran otomatis masuk Laporan Keuangan. */
export const POST = route(["admin"], async (s, req: Request) => {
  const b = await req.json(); need(Array.isArray(b.ids) && b.ids.length, "Pilih slip yang akan dibayar");
  const pay = payInfo(b); const now = new Date();
  const slips = await prisma.payroll.findMany({ where: { id: { in: b.ids.map(Number) }, status: "draft" }, include: { employee: true } });
  if (!slips.length) throw new ApiError(409, "Tidak ada slip draft yang bisa dibayar");
  // Klaim tiap slip (draft -> paid) secara atomik: request bersamaan tidak mencatat gaji dua kali.
  const done = await prisma.$transaction(async (tx) => {
    const ok: typeof slips = [];
    for (const p0 of slips) {
      const c = await tx.payroll.updateMany({ where: { id: p0.id, status: "draft" }, data: { status: "paid", paidAt: now, paymentMethod: pay.paymentMethod, bankName: pay.bankName } });
      if (c.count !== 1) continue;
      const p = { ...p0, ...(await tx.payroll.findUniqueOrThrow({ where: { id: p0.id } })) };
      await tx.transaction.create({ data: { type: "expense", category: "Gaji karyawan", amount: p.net, description: `Gaji ${p.period} - ${p.employee.name} (${p.employee.position})${p.employee.bankName ? ` ke ${p.employee.bankName} ${p.employee.accountNo ?? ""}` : ""}`, txDate: now, source: "payroll", refNo: p.slipNo, ...pay, createdBy: s!.id, createdByName: s!.name } });
      ok.push(p);
    }
    return ok;
  });
  if (!done.length) throw new ApiError(409, "Tidak ada slip draft yang bisa dibayar");
  return { paid: done.length, total: done.reduce((t, p) => t + Number(p.net), 0) };
});
