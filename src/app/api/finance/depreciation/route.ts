import { prisma } from "@/lib/prisma";
import { route } from "@/lib/api";
import { assetDepr } from "@/lib/depreciation";
/** Penyusutan garis lurus per aset + neraca sederhana (aset, kewajiban, ekuitas). */
export const GET = route(["admin", "finance"], async () => {
  const [modalTx, assets, ledger, wallets, vatIn, vatPaid, refunded, refundedSale] = await Promise.all([
    prisma.transaction.aggregate({ where: { source: "capital", voidedAt: null, approval: "approved" }, _sum: { amount: true } }),
    prisma.asset.findMany({ where: { status: { notIn: ["disposed", "sold"] }, purchaseCost: { gt: 0 } }, include: { category: true } }),
    prisma.transaction.groupBy({ by: ["type"], where: { voidedAt: null, approval: "approved" }, _sum: { amount: true } }),
    prisma.user.aggregate({ _sum: { walletBalance: true } }),
    prisma.transaction.aggregate({ where: { source: { in: ["rental_vat", "sale_vat"] }, voidedAt: null, approval: "approved" }, _sum: { amount: true } }),
    prisma.transaction.aggregate({ where: { source: "tax_vat", voidedAt: null, approval: "approved" }, _sum: { amount: true } }),
    prisma.loanRequest.aggregate({ where: { paymentStatus: "refunded" }, _sum: { vatAmount: true } }),
    prisma.purchase.aggregate({ where: { paymentStatus: "refunded" }, _sum: { vatAmount: true } }),
  ]);
  const rows = assets.map((a) => { const d = assetDepr(a), { cost, life } = d; return { id: a.id, code: a.assetCode, name: a.name, category: a.category.name, cost, lifeMonths: life, ageMonths: d.months, monthly: Math.round(d.monthly), accumulated: Math.round(d.acc), book: Math.round(d.book) }; });
  const sum = (k: "cost" | "monthly" | "accumulated" | "book") => rows.reduce((t, r) => t + r[k], 0), cat = new Map<string, any>();
  for (const r of rows) { const c = cat.get(r.category) ?? { name: r.category, n: 0, cost: 0, monthly: 0, accumulated: 0, book: 0 }; c.n++; c.cost += r.cost; c.monthly += r.monthly; c.accumulated += r.accumulated; c.book += r.book; cat.set(r.category, c); }
  const inc = Number(ledger.find((l) => l.type === "income")?._sum.amount ?? 0), exp = Number(ledger.find((l) => l.type === "expense")?._sum.amount ?? 0);
  const modal = Number(modalTx._sum.amount ?? 0), kas = inc - exp, aset = sum("book"), wallet = Number(wallets._sum.walletBalance ?? 0), ppn = Math.max(0, Number(vatIn._sum.amount ?? 0) - Number(refunded._sum.vatAmount ?? 0) - Number(refundedSale._sum.vatAmount ?? 0) - Number(vatPaid._sum.amount ?? 0));
  return { rows: rows.sort((a, b) => b.book - a.book), categories: Array.from(cat.values()), totals: { cost: sum("cost"), monthly: sum("monthly"), accumulated: sum("accumulated"), book: aset },
    balance: { kas, aset, totalAset: kas + aset, wallet, ppn, kewajiban: wallet + ppn, ekuitas: kas + aset - wallet - ppn, modal, laba: kas + aset - wallet - ppn - modal } };
});
