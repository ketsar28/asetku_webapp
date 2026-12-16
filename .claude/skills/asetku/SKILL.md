---
name: asetku
description: Panduan kerja expert untuk codebase AsetKu (Next.js 14 + Prisma + MySQL): arsitektur, RBAC 5 peran, alur sewa/jual-beli/pembayaran/dompet, buku kas & pajak, HR (gaji, lembur, reimburse), konvensi kode, resep menambah fitur, dan jebakan yang sudah pernah bikin bug. Pakai SETIAP kali mengerjakan apa pun di repo asetku_webapp (fitur baru, bug, review, dokumentasi, presentasi, install/run).
---

# AsetKu: buku pegangan expert

Baca bagian yang relevan sebelum ngoding. Detail alur ada di `references/flows.md`, resep langkah demi langkah di `references/recipes.md`, daftar jebakan dan hutang teknis di `references/pitfalls.md`.

## Gambaran 30 detik
- **Produk:** sistem inventaris aset perusahaan yang terintegrasi keuangan. Aset bisa **disewa** (per hari/bulan), **dijual**, dirawat, di-stock-opname. Semua uang masuk/keluar otomatis tercatat di **buku kas** (`Transaction`), lengkap dengan PPN, tutup buku, audit. Ada modul HR: karyawan, slip gaji, lembur, reimburse.
- **Tim:** kelompok 07 PPPTIK UNSIA (Rizaldi, M. Zidan Khalil Gibran, M. Ketsar Ali Abi Wahid, Ibrahim Saleh Siregar, Handika Nur Ichsan). Tugas kuliah, tapi kualitas dijaga seperti produk beneran.
- **Stack:** Next.js 14.2 App Router + TypeScript, Tailwind, Prisma 5 + MySQL, JWT HS256 (`jose`) di cookie httpOnly `token` (8 jam), bcryptjs, nodemailer (opsional), Fonnte WA (opsional), Midtrans (opsional, default mati), exceljs, recharts.
- **Bahasa:** UI, pesan error, komentar kode = **Bahasa Indonesia**. Pertahankan.

## Peta folder
```
prisma/schema.prisma      22 model (lihat flows.md). Migrasi: migrations/20261107132102_init (= skema penuh)
prisma/seed.ts            data demo idempoten (470 aset, akun demo, 26 karyawan). Jalankan: npm run db:seed
src/middleware.ts         RBAC level HALAMAN (edge, pakai role di JWT). /api TIDAK lewat middleware
src/lib/api.ts            route(roles, fn) = wrapper WAJIB semua API: auth + cek DB isActive/role + error JSON
src/lib/auth.ts           signToken / getSession (JWT saja, tanpa cek DB)
src/lib/loan.ts           uniqueNo, lockAssets (FOR UPDATE), returnDeadline/lateDays/overdueBefore, markOverdue
src/lib/pricing.ts        charges() sewa, saleCharges() jual, PPN efektif 11%, asuransi, due()
src/lib/finance.ts        payInfo() validasi cara bayar, loanIncomeTx(), queryTx() (+ re-export helper periode)
src/lib/period.ts         periodOf/parseDayStart/parseDayEnd/monthStart WIB. MURNI: aman di-import halaman client
src/lib/wallet.ts         checkPin, walletMove (atomik, saldo >= 0), refundToWallet
src/lib/purchase.ts       saleIncomeTx, releaseAssets, refundPurchase, expireStale
src/lib/payments.ts       settleOrder (pelunasan idempoten), Midtrans mapPay/reconcile
src/lib/prisma.ts         PrismaClient + middleware TUTUP BUKU (blok tulis Transaction di periode tertutup)
src/lib/notify.ts         notify(userId,..) in-app + email + WA (tidak pernah throw), notifyRoles
src/lib/reports.ts tax.ts depreciation.ts anomaly.ts   laporan, rekap PPN, penyusutan, deteksi anomali
src/lib/payroll.ts overtime.ts reimburse.ts employee-*.ts   HR
src/app/<halaman>/page.tsx   semua halaman "use client", ambil data via api() dari src/app/ui.tsx
src/app/layout.tsx           pilih shell per role: Sidebar (admin/staff/finance) atau TopNav (user/employee) + <DialogHost/>
src/app/nav.tsx              Icon, Logo, ROLE_LABEL, logout(), TopNav (bar atas + menu bawah di HP)
src/app/Sidebar.tsx          sidebar admin/staf/keuangan: grup menu, lebar bisa digeser (localStorage "sb"), mode ciut, laci di HP
src/app/dialog.tsx           confirmDialog / promptDialog / alertDialog / toast (pengganti confirm/alert/prompt)
src/lib/asset-photo.ts       assetPhoto(name): foto bawaan per jenis aset (public/img/foto, CC0)
public/brand/                logo (svg + png); public/logo.png dipakai kwitansi/slip/offline; naikkan CACHE di public/sw.js bila ganti gambar
src/app/api/**/route.ts      ~70 endpoint REST
scripts/verify.mjs        cek cepat impor/ekspor/model/handler (npm run verify)
docs/                     proposal, ERD, use case, UAT, panduan/ (PDF belajar tim + generator)
```

## Peran (RBAC)
| Role | Login demo | Halaman | Catatan |
|---|---|---|---|
| admin | admin@example.com / Password123! (+5 akun tim `Nama@Asetku.org` / 123456789) | semua | satu-satunya yang kelola user, karyawan, gaji, lembur, reimburse, buka periode |
| staff | staff@example.com | dashboard, aset, perawatan, stock opname, pengajuan sewa & beli, penarikan | tidak boleh /finance, /users, HR |
| finance | finance@example.com | /finance*, /profile | pengeluaran manual >= APPROVAL_LIMIT butuh persetujuan admin |
| user (penyewa) | user@example.com | portal, katalog, sewa/beli saya, checkout, dompet, profil | data selalu di-scope `userId = s.id` |
| employee | `namadepan@asetku.org` / 123456789 | lembur, reimburse, perawatan aset, profil | data di-scope ke Employee miliknya (`myEmployee`) |

Dua lapis: **middleware** (halaman, role dari JWT) dan **`route([...roles])`** (API, role dari DB). Keamanan sebenarnya ada di API. Kalau menambah halaman, daftarkan prefix-nya di `matcher` middleware. Kalau menambah API, SELALU bungkus `route()`. Handler yang tidak bisa pakai `route()` (mis. mengembalikan HTML/XLSX) WAJIB pakai `activeSession()` dari `src/lib/api.ts`, bukan `getSession()`.

## Konvensi kode (ikuti persis)
- **Gaya padat:** banyak statement per baris, nama pendek (`s` = session, `b` = body, `tx` = transaksi Prisma). Jangan reformat file yang tidak kamu ubah.
- **API:** `export const POST = route(["admin","staff"], async (s, req: Request, { params }) => { ... return obj; })`. Validasi pakai `need(cond, "pesan")` (400) atau `throw new ApiError(status, "pesan")`. P2002→409 duplikat, P2025→404, PERIOD_CLOSED→409 sudah otomatis.
- **Client:** `api(url, method, body)` dari `src/app/ui.tsx` (throw Error berisi pesan server). Komponen UI bersama: `Badge, Modal, Field, Empty, UploadField, PayFields, rp, tgl, tglWaktu`. Warna tema: `ink #14342F`, `moss #078A4B`, `paper`. Class util: `btn`, `btn-ghost`, `btn-danger`, `inp`, `card`, `td`.
- **Uang:** kolom `Decimal(14,2)`; di kode selalu `Number(x)` lalu `Math.round`. Hitung harga di SERVER, jangan pernah percaya angka dari client.
- **Nomor dokumen:** pakai `uniqueNo("LN"|"GRP"|"PB"|"GRB"|"RB"|..., suffix)`. Jangan `Date.now()` polos (pernah bentrok).
- **Transisi status:** di dalam `prisma.$transaction`, KUNCI dulu (query pertama `SELECT ... FOR UPDATE` lewat `lockAssets`/lock baris) atau KLAIM dengan `updateMany({ where: { id, status: <yang diharapkan> } })` lalu cek `count`. Jangan pola "baca dulu, cek, lalu update" (MySQL REPEATABLE READ → race, pernah bikin double booking, bayar dobel, refund dobel).
- **Buku kas:** setiap kejadian uang = baris `Transaction` dengan `source` yang benar (tabel di flows.md). Jangan hapus baris; koreksi = void (`voidedAt`) untuk `manual`, atau baris pembalik.
- **Tanggal:** input `<input type=date>` tersimpan 00:00 UTC (= 07:00 WIB). Periode "YYYY-MM" dan batas hari dihitung dalam **WIB** (helper di finance.ts / loan.ts). Jangan `toISOString().slice(0,7)` untuk periode.
- **Batas client/server:** halaman `"use client"` hanya boleh import lib MURNI (pricing, banks, company, payroll, reimburse, overtime, period). Lib yang menyentuh `prisma`/`api`/`auth` (next/headers) di-import halaman client = build gagal. Cek dengan `npm run check`, bukan cuma typecheck.
- **Pop-up:** DILARANG `confirm()/alert()/prompt()` bawaan. Pakai `await confirmDialog({ title, message, tone: "danger"|"warning"|"success"|"primary", confirmText })`, `await promptDialog({ title, input: { label, required, multiline, money } })` (null = batal; `money` mengembalikan angka tanpa titik), `toast("pesan")` untuk info sukses. Handler yang memanggilnya harus `async`.
- **Navigasi:** menu baru untuk admin/staf/keuangan ditambah di `groups()` Sidebar.tsx (format `[href, label, ikon]`, ikon dari peta `P` di nav.tsx); untuk penyewa/karyawan di `ITEMS` TenantNav/EmployeeNav (elemen ke-4 opsional = label pendek menu bawah HP). Jangan lupa `matcher` middleware.
- **Tampilan responsif:** tabel lebar dibungkus `overflow-x-auto`; halaman penyewa/karyawan punya menu bawah di HP (main sudah `pb-24`), jadi elemen `fixed bottom-*` pakai `bottom-20 md:bottom-4`.
- **Notifikasi:** `notify()` / `notifyRoles()` di LUAR transaksi DB (setelah commit).
- **Komentar:** singkat, bahasa Indonesia, jelaskan "kenapa", bukan "apa".

## Perintah penting
```bash
npm run dev            # http://localhost:3000
npm run db:seed        # = prisma db seed (baca .env). JANGAN `npx tsx prisma/seed.ts` (env tidak terbaca)
npx prisma db push     # sinkron skema → DB tanpa hapus data (npm run db:push sama)
npx prisma generate    # setelah ubah schema (stop dev server dulu kalau EPERM di Windows)
npm run verify         # cek cepat
npm run typecheck      # tsc --noEmit
npm run check          # verify + typecheck + build
node docs/panduan/build-pdf.mjs   # render ulang PDF panduan tim (butuh Chrome/Edge)
```
Laptop pemilik: MySQL `root:root` di 3306 (bukan default Laragon tanpa password). Jangan pernah `prisma migrate reset` / `migrate dev` di DB yang berisi data tanpa izin eksplisit.

## Alur inti (ringkas, detail di flows.md)
- **Sewa:** katalog → keranjang → `POST /api/loans` (pending/unpaid, harga dihitung server, tanggal dikunci) → bayar (dompet+PIN / upload bukti transfer→verifikasi / tunai saat serah terima / Midtrans) → admin `approve` → `checkout` (aset `borrowed`) → `checkin` (denda telat = hari telat × FINE_PER_DAY, dari akhir hari jatuh tempo WIB; denda rusak manual; aset `available` + kondisi). Belum bayar > 24 jam → batal otomatis (cron). Perpanjangan = LoanRequest baru `extensionOf`.
- **Jual:** aset dengan `salePrice` → `POST /api/purchases` langsung **menahan stok** (status aset `sold`) → bayar → approve → `handover` (completed). Ditolak/batal/kedaluwarsa → stok dilepas + refund ke dompet bila sudah bayar.
- **Dompet:** saldo hanya bertambah dari refund (dan penyesuaian admin), dipakai bayar (PIN 6 digit, 5x salah = kunci 15 menit), bisa ditarik ke bank (diproses staff di /withdrawals).
- **Keuangan:** arus kas, PPN (12% × DPP 11/12 = 11% efektif), anggaran, rekonsiliasi, penyusutan garis lurus, tutup buku per bulan, jejak audit, laporan bulanan via cron.
- **HR:** slip gaji per periode (draft→paid → baris kas "Gaji karyawan"), lembur (Kepmen 102/2004: upah/jam = (gaji pokok+tunjangan)/173), reimburse (pending→paid → kas keluar).

## Cara kerja yang diharapkan
1. Pahami dulu alurnya di flows.md, cari file lewat peta di atas, baca file target sebelum ubah.
2. Ubah seminimal mungkin, ikuti konvensi. Kalau menyentuh uang/status, cek pitfalls.md.
3. Verifikasi: `npm run typecheck` + `npm run verify`, lalu uji nyata dengan curl/browser (login: `POST /api/auth/login {email,password}` → cookie `token`). Simpan cookie jar di folder temp, bukan di repo.
4. Update dokumentasi yang terdampak (README, docs/, skill ini) bila perilaku berubah.
