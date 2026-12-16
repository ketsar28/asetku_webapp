import { randomBytes } from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
type Tx = Prisma.TransactionClient;
export const DAY = 86400000;

/** Nomor dokumen unik: PREFIX-<waktu base36><4 hex acak><suffix>. Acak supaya dua request di milidetik yang sama tidak bentrok. */
export const uniqueNo = (prefix: string, suffix: string | number = "") =>
  `${prefix}-${Date.now().toString(36).toUpperCase()}${randomBytes(2).toString("hex").toUpperCase()}${suffix}`;

/**
 * Tanggal dari <input type="date"> tersimpan 00:00 UTC (= 07:00 WIB). Hari kembali ikut dibayar penyewa,
 * jadi batas pengembalian adalah akhir hari itu: 23:59 WIB = 00:00 UTC + 17 jam.
 */
export const returnDeadline = (d: Date) => new Date(+d + 17 * 3600000);
/** Jumlah hari keterlambatan (0 bila dikembalikan sebelum batas akhir hari jatuh tempo). */
export const lateDays = (expected: Date, now = new Date()) => Math.max(0, Math.ceil((+now - +returnDeadline(expected)) / DAY));
/** Sewa dengan expectedReturnDate < nilai ini sudah lewat batas pengembalian. */
export const overdueBefore = (now = new Date()) => new Date(+now - 17 * 3600000);

/** Tandai sewa berjalan yang lewat batas sebagai overdue. Baris perpanjangan ikut induknya, jadi tidak disentuh. */
export const markOverdue = () =>
  prisma.loanRequest.updateMany({ where: { status: "on_loan", extensionOf: null, expectedReturnDate: { lt: overdueBefore() } }, data: { status: "overdue" } });

/**
 * Kunci baris aset (SELECT ... FOR UPDATE) sebelum cek bentrok jadwal, supaya dua pesanan bersamaan
 * untuk aset yang sama tidak lolos dua-duanya. WAJIB dipanggil sebagai query pertama di dalam transaksi.
 */
export async function lockAssets(tx: Tx, ids: number[]) {
  const list = Array.from(new Set(ids)).sort((a, b) => a - b);
  if (list.length) await tx.$queryRaw`SELECT id FROM assets WHERE id IN (${Prisma.join(list)}) FOR UPDATE`;
}

/** Status pesanan yang memblokir tanggal di kalender. */
/** Filter satu pesanan grup (keranjang): semua baris dengan groupNo yang sama, atau baris itu saja bila tanpa grup. */
export const groupWhere = (x: { groupNo: string | null; id: number }) => (x.groupNo ? { groupNo: x.groupNo } : { id: x.id });
export const BLOCKING = ["pending", "approved", "on_loan", "overdue"] as ("pending" | "approved" | "on_loan" | "overdue")[];
