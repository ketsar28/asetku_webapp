# Resep cepat

## Menambah endpoint API
```ts
// src/app/api/<nama>/route.ts
import { prisma } from "@/lib/prisma";
import { route, need, ApiError } from "@/lib/api";
export const GET = route(["admin", "staff"], async (s, req: Request) => {
  const sp = new URL(req.url).searchParams;
  return prisma.asset.findMany({ where: { status: "available" }, take: 200 });
});
export const POST = route(["admin"], async (s, req: Request, { params }: { params: { id: string } }) => {
  const b = await req.json(); need(String(b.name ?? "").trim(), "Nama wajib diisi");
  return prisma.$transaction(async (tx) => {
    const r = await tx.purchase.updateMany({ where: { id: Number(params.id), status: "pending" }, data: { status: "approved", approvedBy: s!.id } });
    if (!r.count) throw new ApiError(409, "Status pesanan sudah berubah. Muat ulang halaman.");
    return { ok: true };
  });
});
```
- Role `user` → selalu filter `userId: s!.id`. Role `employee` → `const e = await myEmployee(s!.id)` lalu filter `employeeId: e.id`.
- Response non-JSON (HTML kwitansi, XLSX): pakai `activeSession()` + cek role manual + cek pemilik.

## Menambah halaman
1. `src/app/<path>/page.tsx` dengan `"use client"`, ambil data `api("/api/...")`, pakai komponen `Badge/Modal/Field/Empty` dari `../ui`.
2. Tambahkan prefix ke `config.matcher` dan aturan role di `src/middleware.ts`.
3. Tambahkan menu: `Sidebar.tsx` (admin/staff/finance), `TenantNav.tsx` (user), `EmployeeNav.tsx` (employee).
4. Tombol aksi yang memanggil API ubah status/uang: beri state `busy` dan `disabled` supaya tidak dobel klik.

## Menambah kolom / tabel
1. Edit `prisma/schema.prisma` (snake_case lewat `@map`, uang `Decimal @db.Decimal(14, 2)`).
2. Stop `npm run dev` → `npx prisma db push` → `npx prisma generate` → jalankan lagi.
3. Bila perlu data awal: tambahkan di `prisma/seed.ts` secara idempoten (upsert / cek dulu).
4. Update `docs/ERD.md` dan `references/flows.md` skill ini.

## Menambah kejadian uang baru
1. Tentukan `type`, `category` (bahasa manusia), `source` (kode pendek, ≤ 20 char), `refNo` (nomor dokumen), `assetId` bila terkait aset.
2. Tulis di dalam transaksi yang sama dengan perubahan status (atomik).
3. Daftarkan klasifikasinya di `src/lib/reports.ts` (`kind`), dan bila terkait PPN di `src/lib/tax.ts`.
4. Tambahkan label source di `src/app/finance/page.tsx` bila ada mapping label.

## Uji cepat lewat curl (Git Bash)
```bash
cd "$TEMP" && curl -s -c a.txt -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d '{"email":"admin@example.com","password":"Password123!"}'
curl -s -b a.txt http://localhost:3000/api/stats
curl -s -b a.txt -X POST http://localhost:3000/api/loans/123 -H "Content-Type: application/json" -d '{"action":"approve"}'
rm -f a.txt
```
Cron lokal: `curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/reminders`.

## Reset data demo dari nol (HANYA bila diminta pemilik)
Hapus database `asset_db`, buat lagi kosong → `npx prisma db push` → `npm run db:seed`.

## Regenerasi PDF panduan tim
Edit `docs/panduan/src/*.html` (style bersama `style.css`) → `node docs/panduan/build-pdf.mjs`.

## Persiapan presentasi UTS/UAS
Soal UTS: 5–8 slide (identitas, masalah & sasaran, target, fitur, bukti kemajuan, pengujian awal, kendala, rencana s/d minggu 12), video 3–6 menit di YouTube, ≥ 2 pengujian awal termasuk yang gagal, kontribusi anggota. Lihat `docs/panduan/03-*` untuk naskah demo dan bahan Q&A.
