import { prisma } from "@/lib/prisma";
import { route, need, ApiError } from "@/lib/api";
import { payInfo } from "@/lib/finance";
import { lockAssets } from "@/lib/loan";
const OPEN = { status: { not: "completed" as const } };
/** Biaya opsional: kosong -> 0, selain itu wajib angka >= 0. */
const costOf = (v: any) => { const n = v === undefined || v === null || v === "" ? 0 : Number(v); if (!Number.isFinite(n) || n < 0) throw new ApiError(400, "Biaya harus berupa angka 0 atau lebih"); return n; };
export const GET = route(["admin", "staff", "employee"], async () => prisma.maintenanceRecord.findMany({ include: { asset: true }, orderBy: { maintenanceDate: "desc" }, take: 200 }));
export const POST = route(["admin", "staff", "employee"], async (s, req: Request) => {
  const b = await req.json(), assetId = Number(b.assetId), date = new Date(b.maintenanceDate), cost = costOf(b.cost);
  need(Number.isInteger(assetId) && assetId > 0 && String(b.description ?? "").trim() && b.maintenanceDate, "Aset, tanggal, dan deskripsi wajib diisi");
  if (isNaN(+date)) throw new ApiError(400, "Tanggal perawatan tidak valid");
  const pay = cost > 0 ? payInfo(b) : {};
  return prisma.$transaction(async (tx) => {
    await lockAssets(tx, [assetId]); // cek & buat di bawah kunci agar tidak ada dua perawatan terbuka untuk aset yang sama
    const a = await tx.asset.findUnique({ where: { id: assetId } });
    if (!a) throw new ApiError(404, "Aset tidak ditemukan");
    if (a.status === "borrowed") throw new ApiError(409, "Aset sedang dipinjam. Selesaikan check-in dulu.");
    if (a.status === "sold" || a.status === "disposed") throw new ApiError(409, "Aset sudah terjual atau dihapus");
    if (await tx.maintenanceRecord.count({ where: { assetId, ...OPEN } })) throw new ApiError(409, "Aset ini sudah punya perawatan yang belum selesai");
    const m = await tx.maintenanceRecord.create({ data: { assetId: a.id, maintenanceDate: date, description: b.description, vendor: b.vendor || null, cost: cost > 0 ? cost : null } });
    await tx.asset.update({ where: { id: a.id }, data: { condition: "maintenance" } });
    if (cost > 0) await tx.transaction.create({ data: { type: "expense", category: "Perawatan aset", amount: cost, description: `Perawatan: ${b.description}`, txDate: date, source: "maintenance", refNo: `MT-${m.id}`, assetId: a.id, ...pay, createdBy: s!.id, createdByName: s!.name } });
    await tx.assetLog.create({ data: { assetId: a.id, actionType: "maintenance", description: `Perawatan dijadwalkan: ${b.description}`, performedBy: s!.id } });
    return m;
  });
});
export const PATCH = route(["admin", "staff", "employee"], async (s, req: Request) => {
  const b = await req.json(), id = Number(b.id), cost = costOf(b.cost); need(["in_progress", "completed"].includes(b.status), "Status tidak valid");
  need(Number.isInteger(id) && id > 0, "Data perawatan tidak valid");
  // Hanya maju: scheduled -> in_progress -> completed (scheduled boleh langsung selesai). Diklaim dengan updateMany agar klik ganda tidak diproses dua kali.
  const from: ("scheduled" | "in_progress")[] = b.status === "in_progress" ? ["scheduled"] : ["scheduled", "in_progress"];
  return prisma.$transaction(async (tx) => {
    const c = await tx.maintenanceRecord.updateMany({ where: { id, status: { in: from } }, data: { status: b.status, ...(cost > 0 ? { cost } : {}), completionDate: b.status === "completed" ? new Date() : null } });
    if (!c.count) throw new ApiError(409, "Status perawatan sudah berubah atau tidak bisa diubah ke status ini. Muat ulang halaman.");
    const m = await tx.maintenanceRecord.findUniqueOrThrow({ where: { id } });
    // Kondisi baik hanya jika tidak ada perawatan lain yang masih terbuka untuk aset ini
    const others = b.status === "completed" ? await tx.maintenanceRecord.count({ where: { assetId: m.assetId, ...OPEN } }) : 0;
    if (b.status === "completed" && !others) await tx.asset.update({ where: { id: m.assetId }, data: { condition: "good" } });
    const ref = { source: "maintenance", refNo: `MT-${m.id}` }, ledger = b.status === "completed" && Number(m.cost) > 0 ? await tx.transaction.count({ where: ref }) : -1;
    if (ledger > 0) await tx.transaction.updateMany({ where: { ...ref, voidedAt: null }, data: { amount: m.cost! } }); // baris yang sudah di-void tidak diubah
    if (ledger === 0) await tx.transaction.create({ data: { type: "expense", category: "Perawatan aset", amount: m.cost!, description: `Perawatan: ${m.description}`, txDate: new Date(), source: "maintenance", refNo: `MT-${m.id}`, assetId: m.assetId, createdBy: s!.id, createdByName: s!.name } });
    await tx.assetLog.create({ data: { assetId: m.assetId, actionType: "maintenance", description: b.status !== "completed" ? "Perawatan dikerjakan" : others ? "Perawatan selesai (masih ada perawatan lain berjalan)" : "Perawatan selesai, kondisi kembali baik", performedBy: s!.id } });
    return m;
  });
});
