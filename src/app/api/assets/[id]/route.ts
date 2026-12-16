import { prisma } from "@/lib/prisma";
import { route, ApiError } from "@/lib/api";
import { lockAssets } from "@/lib/loan";
import type { Prisma } from "@prisma/client";
type P = { params: { id: string } };
/** Angka >= 0; kosong -> nilai `empty`. */
const money = (v: any, label: string, empty: number | null) => {
  if (v === "" || v === null) return empty;
  const n = Number(v); if (!Number.isFinite(n) || n < 0) throw new ApiError(400, `${label} harus berupa angka 0 atau lebih`); return n;
};
/** Pesan bila aset sedang terikat sewa aktif atau pesanan pembelian terbuka (status tidak boleh diubah manual). */
async function busyReason(tx: Prisma.TransactionClient, id: number) {
  if (await tx.loanRequest.count({ where: { assetId: id, status: { in: ["pending", "approved", "on_loan", "overdue"] } } })) return "Aset masih memiliki peminjaman aktif";
  if (await tx.purchase.count({ where: { assetId: id, status: { in: ["pending", "approved"] } } })) return "Aset masih memiliki pesanan pembelian aktif";
  return null;
}
export const PATCH = route(["admin", "staff"], async (s, req: Request, { params }: P) => {
  const id = Number(params.id), b = await req.json();
  const old = await prisma.asset.findUnique({ where: { id } });
  if (!old) throw new ApiError(404, "Aset tidak ditemukan");
  const data: any = {};
  for (const k of ["name", "brand", "model", "location", "serialNumber", "imageUrl", "description", "specs"]) if (b[k] !== undefined) data[k] = b[k];
  if (data.name !== undefined && !String(data.name).trim()) throw new ApiError(400, "Nama aset wajib diisi");
  if (b.rentalRate !== undefined) data.rentalRate = money(b.rentalRate, "Tarif sewa", 0);
  if (b.rentalUnit !== undefined) { if (!["day", "month"].includes(b.rentalUnit)) throw new ApiError(400, "Satuan tarif tidak valid"); data.rentalUnit = b.rentalUnit; }
  if (b.salePrice !== undefined) { const n = money(b.salePrice, "Harga jual", null); data.salePrice = n && n > 0 ? n : null; }
  if (b.condition !== undefined) { if (!["good", "damaged", "maintenance"].includes(b.condition)) throw new ApiError(400, "Kondisi tidak valid"); data.condition = b.condition; }
  // "Dipinjam" dan "Terjual" hanya diatur otomatis oleh alur sewa/pembelian, tidak boleh diubah manual
  if (b.status !== undefined && b.status !== old.status) {
    if (!["available", "disposed"].includes(b.status)) throw new ApiError(400, "Status hanya bisa diubah ke Tersedia atau Dihapus");
    if (old.status === "sold") throw new ApiError(409, "Aset sudah terjual atau ditahan pesanan pembelian; statusnya tidak bisa diubah manual");
    data.status = b.status;
  }
  return prisma.$transaction(async (tx) => {
    if (data.status) { await lockAssets(tx, [id]); const why = await busyReason(tx, id); if (why) throw new ApiError(409, `${why}; status tidak bisa diubah`); }
    const a = await tx.asset.update({ where: { id }, data });
    await tx.assetLog.create({ data: { assetId: id, performedBy: s!.id,
      actionType: data.condition && data.condition !== old.condition ? "condition_change" : "updated",
      description: `Perubahan: ${Object.keys(data).join(", ")}` } });
    return a;
  });
});
export const DELETE = route(["admin"], async (s, _r: Request, { params }: P) => {
  const id = Number(params.id) || 0;
  await prisma.$transaction(async (tx) => {
    await lockAssets(tx, [id]);
    const a = await tx.asset.findUnique({ where: { id } });
    if (!a) throw new ApiError(404, "Aset tidak ditemukan");
    if (a.status === "sold") throw new ApiError(409, "Aset sudah terjual atau ditahan pesanan pembelian");
    if (a.status === "borrowed") throw new ApiError(409, "Aset sedang dipinjam");
    const why = await busyReason(tx, id); if (why) throw new ApiError(409, why);
    if (a.status === "disposed") return;
    await tx.asset.update({ where: { id }, data: { status: "disposed" } }); // soft delete: riwayat tetap terjaga
    await tx.assetLog.create({ data: { assetId: id, actionType: "updated", description: "Aset dihapus (status: disposed)", performedBy: s!.id } });
  });
  return { ok: true };
});
export const GET = route(["admin", "staff"], async (_s, _r: Request, { params }: P) =>
  prisma.assetLog.findMany({ where: { assetId: Number(params.id) }, include: { user: { select: { name: true } } }, orderBy: { timestamp: "desc" }, take: 50 }));
