# Jebakan yang sudah pernah terjadi (jangan diulang) + hutang teknis

## Sudah diperbaiki (Desember 2026) — pola salahnya jangan dipakai lagi
| Bug lama | Pola salah | Pola benar sekarang |
|---|---|---|
| 4 pesanan sewa bersamaan untuk aset+tanggal sama lolos semua | `count()` bentrok di dalam transaksi tanpa lock (snapshot REPEATABLE READ) | `lockAssets(tx, ids)` sebagai query PERTAMA, baru cek bentrok |
| Nomor grup/pesanan kembar | `` `GRP-${Date.now().toString(36)}` `` | `uniqueNo("GRP")` |
| Bayar dompet / verifikasi / refund / bayar gaji / reimburse dobel saat dobel klik | baca di luar tx → update by id | klaim: `updateMany({ where: { id, status/paymentStatus: <lama> } })` + cek `count` |
| Penyewa bayar VA setelah pesanan batal otomatis → uang hilang | settleOrder tidak cek status pesanan | settleOrder mencatat lalu refund otomatis ke dompet |
| Denda Rp10.000 padahal dikembalikan di hari jatuh tempo | `ceil((now - expectedReturnDate)/hari)` dengan tanggal 00:00 UTC | `lateDays()` dari akhir hari WIB |
| Baris perpanjangan nyangkut "overdue" selamanya | sweep overdue kena baris perpanjangan; checkin cuma tutup yang on_loan | sweep hanya `extensionOf: null`; checkin tutup on_loan+overdue dan batalkan yang pending |
| Prisma `where: { col: { not: "x" } }` | di MySQL ikut membuang baris NULL | tambahkan `OR: [{ col: null }, ...]` bila NULL harus ikut |
| Karyawan/keuangan bisa unduh semua data penyewa lewat export/kwitansi | blacklist `role === "user"` | allow-list role + cek pemilik |
| Handler non-`route()` pakai `getSession()` → akun nonaktif masih bisa akses 8 jam | percaya role di JWT | `activeSession()` |
| Rate limit login bisa diakali ganti X-Forwarded-For / huruf besar email | key dari input client mentah | normalisasi email + limiter per akun |
| Next.js 14.2.18 kena CVE-2025-29927 (header x-middleware-subrequest) | versi lama | next 14.2.35 |
| Refund PPN mengurangi laba | refund 1 baris termasuk PPN | 2 baris: refund + refund_vat |
| PPN penjualan tidak masuk DPP | PPN jual diberi source rental_vat | source sale_vat, DPP ikut "sale" |
| Periode bulan meleset jam 00:00–07:00 WIB tanggal 1 | `toISOString().slice(0,7)` (UTC) | `periodOf()` WIB |
| `npm run db:seed` gagal "DATABASE_URL not found" | `tsx prisma/seed.ts` tidak membaca .env | `prisma db seed` |
| `npm run db:push` menjalankan `migrate dev` (bisa minta reset DB) | nama skrip menyesatkan | `prisma db push` |
| Seed ulang menimpa data uang asli dengan nomor rekening palsu | update massal tanpa filter | hanya baris milik seed / first-run |

## Hutang teknis yang DIKETAHUI (belum dikerjakan, sengaja)
- Password awal semua karyawan `123456789` dan tidak dipaksa ganti saat login pertama (butuh kolom `mustChangePassword`).
- Tidak ada pencabutan token di server: logout/reset password tidak mematikan sesi lain sampai 8 jam (butuh `tokenVersion` di User).
- Neraca sederhana: kas = semua masuk − keluar tanpa modal awal (bisa negatif besar di data demo); penyusutan belum dibebankan ke laba rugi; penjualan aset dicatat sebagai pendapatan penuh (bukan laba/rugi terhadap nilai buku).
- Biaya perawatan & setoran PPN tidak lewat batas persetujuan APPROVAL_LIMIT.
- "Satu lembur per hari" dicek di aplikasi, belum unique constraint DB (dua submit di milidetik sama masih mungkin).
- Midtrans: order lama yang masih bisa dibayar setelah order baru diterbitkan tidak ditandai (mode online default mati).
- Rate limiter in-memory (hilang saat restart, tidak dibagi antar instance).
- Server harus jalan di zona WIB atau pakai helper WIB; jangan tambah kode tanggal baru tanpa helper.

## Aturan praktis
- Sebelum mengubah alur uang: cari semua penulis `transaction.create`/`createMany` terkait, pastikan source/category konsisten dengan tabel di flows.md, dan laporan (reports.ts, tax.ts, anomaly.ts, depreciation route) ikut paham source baru.
- Ubah skema → `npx prisma db push` + `npx prisma generate` (stop dev server di Windows) + update docs/ERD.md + seed bila perlu.
- Jangan pernah menaruh file sementara/cookie jar di folder repo.
