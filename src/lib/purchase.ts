import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { walletMove } from "./wallet";
import { ApiError } from "./api";
import { uniqueNo } from "./loan";
import { notify } from "./notify";
import { PAY_HOURS } from "./pricing";
type Tx = Prisma.TransactionClient;
export type PayInfo = { paymentMethod: string; bankName: string | null; accountName: string | null; accountNo: string | null };
export const orderNo = (i = 0) => uniqueNo("PB", i);
/** Baris buku kas pembelian: penjualan aset, premi asuransi, dan PPN keluaran dipisah. */
export function saleIncomeTx(p: any, assetName: string, pay: PayInfo, at: Date, by: { id: number; name: string }) {
  const base = { type: "income" as const, txDate: at, assetId: p.assetId, refNo: p.orderNumber, createdBy: by.id, createdByName: by.name, ...pay };
  const rows = [{ ...base, source: "sale", category: "Penjualan aset", amount: Number(p.price), description: `Penjualan ${assetName} (${p.orderNumber})` }];
  if (Number(p.insuranceFee) > 0) rows.push({ ...base, source: "sale_ins", category: "Premi asuransi", amount: Number(p.insuranceFee), description: `Asuransi barang ${assetName} (${p.orderNumber})` });
  if (Number(p.vatAmount) > 0) rows.push({ ...base, source: "sale_vat", category: "PPN keluaran 11%", amount: Number(p.vatAmount), description: `PPN 11% atas ${p.orderNumber}` });
  return rows;
}
/** Mengembalikan stok: aset yang tertahan (status terjual) pada pesanan yang batal atau ditolak menjadi tersedia lagi. */
export async function releaseAssets(tx: Tx, assetIds: number[]) {
  if (assetIds.length) await tx.asset.updateMany({ where: { id: { in: assetIds }, status: "sold" }, data: { status: "available", soldAt: null } });
}
/** Refund pesanan yang sudah dibayar ke Saldo Dompet pembeli; pendapatan dibalik di buku kas. */
export async function refundPurchase(tx: Tx, p: any, assetName: string, by: { id: number; name: string }) {
  const claim = await tx.purchase.updateMany({ where: { id: p.id, paymentStatus: "paid" }, data: { paymentStatus: "refunded" } });
  if (!claim.count) throw new ApiError(409, `Pesanan ${p.orderNumber} sudah direfund atau belum dibayar`);
  const amt = Number(p.totalAmount), u = await tx.user.findUniqueOrThrow({ where: { id: p.userId } });
  await walletMove(tx, p.userId, amt, { type: "refund", description: `Refund pembelian ${assetName} (${p.orderNumber})`, refNo: p.orderNumber });
  // PPN dipisah (refund_vat) agar mengurangi PPN keluaran, bukan laba.
  const vat = Math.min(amt, Math.max(0, Number(p.vatAmount ?? 0))), at = new Date();
  const row = { type: "expense" as const, description: `Refund ke Saldo Dompet ${u.name}: ${p.orderNumber}`, txDate: at, assetId: p.assetId, refNo: `RF-${p.orderNumber}`, paymentMethod: "wallet", bankName: "Saldo Dompet", accountName: u.name, createdBy: by.id, createdByName: by.name };
  await tx.transaction.create({ data: { ...row, category: "Refund pembelian", amount: amt - vat, source: "refund" } });
  if (vat > 0) await tx.transaction.create({ data: { ...row, category: "Retur PPN keluaran", amount: vat, source: "refund_vat", description: `Retur PPN 11% atas ${p.orderNumber}` } });
}
/** Pesanan (semua metode, termasuk tunai) yang belum dibayar melewati batas waktu dibatalkan otomatis, stoknya dikembalikan, dan pembeli diberi tahu. */
export async function expireStale() {
  const cut = new Date(Date.now() - PAY_HOURS * 3600000);
  const where = { status: { in: ["pending", "approved"] as ("pending" | "approved")[] }, paymentStatus: "unpaid", createdAt: { lt: cut } };
  if (!(await prisma.purchase.count({ where }))) return 0;
  const done = await prisma.$transaction(async (tx) => {
    // Kunci baris yang memenuhi syarat dulu, supaya hanya aset dari pesanan yang benar-benar dibatalkan di sini yang dilepas (bukan yang baru saja dibayar)
    const rows = await tx.$queryRaw<{ id: number }[]>`SELECT id FROM purchases WHERE status IN ('pending', 'approved') AND payment_status = 'unpaid' AND created_at < ${cut} FOR UPDATE`;
    const list = rows.length ? await tx.purchase.findMany({ where: { id: { in: rows.map((r) => Number(r.id)) } }, select: { id: true, assetId: true, userId: true, orderNumber: true } }) : [];
    if (!list.length) return [];
    await tx.purchase.updateMany({ where: { id: { in: list.map((o) => o.id) } }, data: { status: "rejected", adminNote: "Dibatalkan otomatis: melewati batas waktu pembayaran" } });
    await releaseAssets(tx, list.map((o) => o.assetId));
    return list;
  });
  for (const o of done) await notify(o.userId, "Pesanan dibatalkan otomatis", `Pesanan ${o.orderNumber} dibatalkan karena belum dibayar dalam ${PAY_HOURS} jam. Stok aset dikembalikan.`, { link: "/purchases", ref: `expire-${o.orderNumber}`, external: false });
  return done.length;
}
