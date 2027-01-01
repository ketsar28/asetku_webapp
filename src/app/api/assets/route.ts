import { prisma } from "@/lib/prisma";
import { route, need, ApiError } from "@/lib/api";
import { payInfo, stamp } from "@/lib/finance";
import { assetPhoto } from "@/lib/asset-photo";
export const GET = route(["admin", "staff", "finance", "user", "employee"], async (s, req: Request) => {
  const q = new URL(req.url).searchParams;
  const search = q.get("q") ?? "";
  const rows = await prisma.asset.findMany({
    where: {
      ...(s!.role === "user" ? { status: "available", condition: "good" } : {}),
      ...(search ? { OR: [{ name: { contains: search } }, { assetCode: { contains: search } }] } : {}),
    },
    // Hanya kolom yang tampil di daftar. Spesifikasi, deskripsi, dan harga beli diambil lewat /api/assets/[id].
    select: { id: true, assetCode: true, name: true, brand: true, model: true, imageUrl: true, condition: true, status: true, location: true, rentalRate: true, rentalUnit: true, salePrice: true, soldAt: true, category: { select: { name: true } } },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }], take: 1000,
  });
  return rows;
});
/** Angka >= 0; kosong -> nilai `empty`. */
const money = (v: any, label: string, empty: number | null) => {
  if (v === undefined || v === "" || v === null) return empty;
  const n = Number(v); if (!Number.isFinite(n) || n < 0) throw new ApiError(400, `${label} harus berupa angka 0 atau lebih`); return n;
};
export const POST = route(["admin", "staff"], async (s, req: Request) => {
  const b = await req.json();
  need(String(b.assetCode ?? "").trim() && String(b.name ?? "").trim() && b.categoryId, "Kode, nama, dan kategori wajib diisi");
  const rentalRate = money(b.rentalRate, "Tarif sewa", 0)!, salePrice = money(b.salePrice, "Harga jual", null), purchaseCost = money(b.purchaseCost, "Harga beli", null);
  const purchaseDate = b.purchaseDate ? new Date(b.purchaseDate) : null;
  if (purchaseDate && isNaN(+purchaseDate)) throw new ApiError(400, "Tanggal beli tidak valid");
  return prisma.$transaction(async (tx) => {
    const a = await tx.asset.create({ data: {
      assetCode: b.assetCode, name: b.name, categoryId: Number(b.categoryId), brand: b.brand, model: b.model,
      serialNumber: b.serialNumber, location: b.location, imageUrl: b.imageUrl || assetPhoto(String(b.name ?? "")), rentalRate, rentalUnit: b.rentalUnit === "month" ? "month" : "day", salePrice: salePrice && salePrice > 0 ? salePrice : null, description: b.description || null, specs: b.specs || null,
      purchaseDate, purchaseCost: purchaseCost || null } });
    await tx.assetLog.create({ data: { assetId: a.id, actionType: "created", description: "Aset dibuat", performedBy: s!.id } });
    if (purchaseCost && purchaseCost > 0) await tx.transaction.create({ data: { type: "expense", category: "Pembelian aset", amount: purchaseCost, description: `Pembelian ${a.name} (${a.assetCode})`, txDate: stamp(a.purchaseDate), source: "purchase", assetId: a.id, refNo: a.assetCode, ...payInfo(b), createdBy: s!.id, createdByName: s!.name } });
    return a;
  });
});
