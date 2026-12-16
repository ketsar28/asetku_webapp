import bcrypt from "bcryptjs";
import type { Prisma } from "@prisma/client";
import { ApiError } from "./api";
import { prisma } from "./prisma";
import { due } from "./pricing";
type Tx = Prisma.TransactionClient;
export const PIN_RE = /^\d{6}$/;
export { rpS } from "./html";
/**
 * Memeriksa PIN. 5 kali salah = terkunci 15 menit. (Status 403/429, bukan 401, agar tidak memicu logout.)
 * Percobaan "dipesan" dulu secara atomik (increment) sebelum bcrypt, jadi request paralel tidak bisa melewati batas 5x.
 */
export async function checkPin(userId: number, pin: unknown) {
  const u = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!u.pinHash) throw new ApiError(400, "Anda belum membuat PIN. Buat PIN di menu Dompet.");
  const now = new Date();
  if (u.pinLockedUntil && u.pinLockedUntil > now) throw new ApiError(429, `PIN terkunci sampai ${u.pinLockedUntil.toLocaleTimeString("id-ID")}. Coba lagi nanti.`);
  const slot = await prisma.user.updateMany({ where: { id: userId, pinFailed: { lt: 5 }, OR: [{ pinLockedUntil: null }, { pinLockedUntil: { lte: now } }] }, data: { pinFailed: { increment: 1 } } });
  if (!slot.count) { await prisma.user.update({ where: { id: userId }, data: { pinFailed: 0, pinLockedUntil: new Date(Date.now() + 15 * 60000) } }); throw new ApiError(429, "PIN salah 5 kali. Dompet dikunci 15 menit."); }
  if (await bcrypt.compare(String(pin ?? ""), u.pinHash)) { await prisma.user.update({ where: { id: userId }, data: { pinFailed: 0, pinLockedUntil: null } }); return; }
  const f = (await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { pinFailed: true } })).pinFailed;
  if (f >= 5) { await prisma.user.update({ where: { id: userId }, data: { pinFailed: 0, pinLockedUntil: new Date(Date.now() + 15 * 60000) } }); throw new ApiError(403, "PIN salah 5 kali. Dompet dikunci 15 menit."); }
  throw new ApiError(403, `PIN salah. Sisa percobaan: ${5 - f}.`);
}
/** Mengubah saldo secara atomik (delta + masuk, - keluar) dan mencatat riwayatnya. Saldo tidak boleh negatif. */
export async function walletMove(tx: Tx, userId: number, delta: number, w: { type: string; description: string; refNo?: string; status?: string; bankName?: string; accountName?: string; accountNo?: string }) {
  const u = await tx.user.update({ where: { id: userId }, data: { walletBalance: { increment: delta } } });
  if (Number(u.walletBalance) < 0) throw new ApiError(409, "Saldo dompet tidak cukup");
  return tx.walletTx.create({ data: { userId, amount: delta, balanceAfter: u.walletBalance, ...w } });
}
/** Refund pesanan yang sudah dibayar: saldo masuk ke Dompet penyewa; pendapatan dibalik di buku kas. */
export async function refundToWallet(tx: Tx, loan: any, assetName: string, by: { id: number; name: string }) {
  // Klaim status dulu: hanya pesanan yang masih "paid"/"refund_due" yang boleh direfund, jadi klik ganda / request bersamaan tidak merefund dua kali.
  const claim = await tx.loanRequest.updateMany({ where: { id: loan.id, paymentStatus: { in: ["paid", "refund_due"] } }, data: { paymentStatus: "refunded" } });
  if (!claim.count) throw new ApiError(409, `Pesanan ${loan.requestNumber} sudah direfund atau belum dibayar`);
  const amt = due(loan), u = await tx.user.findUniqueOrThrow({ where: { id: loan.userId } });
  await walletMove(tx, loan.userId, amt, { type: "refund", description: `Refund sewa ${assetName} (${loan.requestNumber})`, refNo: loan.requestNumber });
  // PPN dipisah (refund_vat) agar mengurangi PPN keluaran, bukan laba.
  const vat = Math.min(amt, Math.max(0, Number(loan.vatAmount ?? 0))), at = new Date();
  const row = { type: "expense" as const, description: `Refund ke Saldo Dompet ${u.name}: ${loan.requestNumber}`, txDate: at, assetId: loan.assetId, refNo: `RF-${loan.requestNumber}`, paymentMethod: "wallet", bankName: "Saldo Dompet Penyewa", accountName: u.name, createdBy: by.id, createdByName: by.name };
  await tx.transaction.create({ data: { ...row, category: "Refund sewa", amount: amt - vat, source: "refund" } });
  if (vat > 0) await tx.transaction.create({ data: { ...row, category: "Retur PPN keluaran", amount: vat, source: "refund_vat", description: `Retur PPN 11% atas ${loan.requestNumber}` } });
}
