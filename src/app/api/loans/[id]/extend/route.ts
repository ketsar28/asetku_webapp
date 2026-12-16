import { prisma } from "@/lib/prisma";
import { route, need, ApiError } from "@/lib/api";
import { notifyRoles } from "@/lib/notify";
import { charges } from "@/lib/pricing";
import { BLOCKING, DAY, lockAssets, uniqueNo } from "@/lib/loan";
/** Perpanjang sewa: membuat pesanan perpanjangan (disetujui & dibayar seperti pesanan biasa) untuk hari setelah tanggal kembali saat ini. */
export const POST = route(["user", "staff", "admin"], async (s, req: Request, { params }: { params: { id: string } }) => {
  const b = await req.json();
  const loan = await prisma.loanRequest.findUnique({ where: { id: Number(params.id) }, include: { asset: true } });
  if (!loan || (s!.role === "user" && loan.userId !== s!.id)) throw new ApiError(404, "Pesanan tidak ditemukan");
  if (loan.status !== "on_loan" || loan.extensionOf) throw new ApiError(409, "Hanya sewa yang sedang berjalan (pesanan utama) yang bisa diperpanjang");
  const newEnd = new Date(b.newEnd); need(!isNaN(+newEnd) && newEnd > loan.expectedReturnDate, "Tanggal baru harus setelah tanggal kembali saat ini");
  const start = new Date(+loan.expectedReturnDate + DAY);
  const days = Math.max(1, Math.round((+newEnd - +start) / DAY) + 1), fee = Number(loan.asset.rentalRate) * (loan.asset.rentalUnit === "month" ? Math.ceil(days / 30) : days), ch = charges(fee, false), groupNo = uniqueNo("GRP");
  const ext = await prisma.$transaction(async (tx) => {
    await lockAssets(tx, [loan.assetId]); // query pertama: cegah dua perpanjangan / pesanan lain lolos bersamaan
    if (await tx.loanRequest.count({ where: { extensionOf: loan.requestNumber, status: { in: ["pending", "approved"] } } })) throw new ApiError(409, "Sudah ada permintaan perpanjangan yang menunggu");
    if (await tx.loanRequest.count({ where: { assetId: loan.assetId, id: { not: loan.id }, status: { in: BLOCKING }, startDate: { lte: newEnd }, expectedReturnDate: { gte: start } } })) throw new ApiError(409, "Aset sudah dipesan pihak lain pada tanggal tersebut");
    return tx.loanRequest.create({ data: { requestNumber: uniqueNo("LN", "X"), userId: loan.userId, assetId: loan.assetId, startDate: start, expectedReturnDate: newEnd, purpose: `Perpanjangan ${loan.requestNumber}`, groupNo, extensionOf: loan.requestNumber, termsAcceptedAt: new Date(), rentalFee: fee, vatAmount: ch.vat, totalAmount: ch.total } });
  });
  await notifyRoles(["admin", "staff"], "Permintaan perpanjangan sewa", `${s!.name} memperpanjang ${loan.asset.name} hingga ${newEnd.toLocaleDateString("id-ID")}.`, "/loans");
  return { id: ext.id, groupNo, total: ch.total };
});
