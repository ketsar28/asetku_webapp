# AsetKu

Aplikasi web untuk mengelola aset perusahaan dari satu tempat: katalog, penyewaan, jual beli, perawatan, karyawan, sampai laporan keuangan. Setiap sewa, penjualan, denda, perawatan, dan gaji langsung tercatat di buku kas, jadi laporan tidak perlu disusun ulang dari catatan terpisah.

**Coba langsung:** <https://asetku.ketsarali.my.id>

![Dashboard AsetKu](docs/laporan/uas/tangkapan-layar/03-dashboard-admin.jpg)

| Katalog penyewa | Kartu finansial aset |
|---|---|
| ![Katalog](docs/laporan/uas/tangkapan-layar/04-katalog.jpg) | ![Kartu finansial](docs/laporan/uas/tangkapan-layar/13-kartu-finansial.jpg) |

**Dibangun dengan** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Prisma 5, dan MySQL 8.

## Isi
1. [Yang bisa dilakukan](#1-yang-bisa-dilakukan)
2. [Menjalankan di laptop](#2-menjalankan-di-laptop)
3. [Akun contoh](#3-akun-contoh)
4. [Mode pengembangan dan mode produksi](#4-mode-pengembangan-dan-mode-produksi)
5. [Memperbarui dari versi lama](#5-memperbarui-dari-versi-lama)
6. [Pengaturan `.env`](#6-pengaturan-env)
7. [Pemeriksaan dan pengujian](#7-pemeriksaan-dan-pengujian)
8. [Backup dan pemulihan](#8-backup-dan-pemulihan)
9. [Memasang di server](#9-memasang-di-server)
10. [Kendala yang sering muncul](#10-kendala-yang-sering-muncul)
11. [Susunan folder dan dokumentasi](#11-susunan-folder-dan-dokumentasi)

## 1. Yang bisa dilakukan

| Bagian | Isi |
|---|---|
| **Katalog dan sewa** | Cari dan saring aset, kalender ketersediaan, keranjang, hitungan sewa + asuransi + PPN, perpanjangan, denda keterlambatan dan kerusakan. Dua orang tidak bisa memesan aset yang sama pada tanggal yang beririsan, termasuk bila dikirim bersamaan |
| **Jual beli** | Aset yang punya harga jual dapat dibeli. Stok ditahan sejak pesanan diajukan dan kembali ke katalog bila pesanan batal |
| **Pembayaran dan dompet** | Transfer atau QRIS dengan bukti, tunai, atau saldo dompet ber-PIN. Pesanan lunas yang ditolak dikembalikan otomatis ke dompet dan bisa ditarik ke rekening |
| **Gudang** | Kelola aset, kartu finansial per aset (pendapatan, biaya, nilai buku, balik modal), perawatan, dan stock opname |
| **Keuangan** | Arus kas dengan filter per aset, analitik dan peringatan, PPN, neraca dan penyusutan, anggaran, rekonsiliasi, tutup buku, jejak audit, ekspor Excel, cetak PDF |
| **Karyawan** | Data karyawan, slip gaji, lembur dengan foto bukti, dan reimburse dengan foto nota |
| **Umum** | Pencarian cepat <kbd>Ctrl</kbd>+<kbd>K</kbd>, notifikasi, bantuan sesuai peran, tampilan ponsel, dan dapat dipasang sebagai aplikasi (PWA) |

Lima peran: **admin**, **staf gudang**, **keuangan**, **penyewa**, dan **karyawan**. Menu dan data yang bisa dibuka mengikuti peran, diperiksa di halaman dan sekali lagi di API.

Alur lengkapnya ada di [docs/USE-CASE-DAN-ALUR.md](docs/USE-CASE-DAN-ALUR.md).

## 2. Menjalankan di laptop

Yang perlu terpasang: **Node.js 20.6 atau lebih baru** dan **MySQL 8**. Di Windows, MySQL paling mudah didapat lewat [Laragon](https://laragon.org/download/) versi Full.

1. Ambil kode:
   ```
   git clone https://github.com/ketsar28/asetku_webapp.git
   cd asetku_webapp
   ```
2. Nyalakan MySQL (Laragon: **Start All**), lalu buat database kosong bernama `asset_db`.
3. Salin contoh pengaturan: `copy .env.example .env` (PowerShell/CMD) atau `cp .env.example .env` (Git Bash, Linux, macOS).
4. Buka `.env`, lalu isi tiga baris ini:
   - `DATABASE_URL`: root tanpa password memakai `mysql://root:@localhost:3306/asset_db`, root dengan password memakai `mysql://root:PASSWORD@localhost:3306/asset_db`
   - `JWT_SECRET`: teks acak minimal 32 karakter
   - `CRON_SECRET`: teks acak
5. Pasang, siapkan data, lalu jalankan:
   ```
   npm install
   npx prisma db push
   npm run db:seed
   npm run build
   npm start
   ```
6. Buka http://localhost:3000.

`npm run db:seed` mengisi 470 aset, 26 karyawan, riwayat sewa, dan akun contoh. Perintah ini aman diulang.

## 3. Akun contoh

Email versi online dan versi laptop sama, hanya password-nya yang berbeda. Versi online dibuka di <https://asetku.ketsarali.my.id/login>.

| Kelompok akun | Password online | Password laptop |
|---|---|---|
| Akun contoh (`@example.com`) | `P@ssw0rd#D3m0` | `Password123!` |
| Administrator tim | `P@ssw0rd#T3@m` | `123456789` |
| Karyawan (password awal) | `P@ssw0rd#K@ry@w@n` | `123456789` |

| Email | Peran | Halaman pertama |
|---|---|---|
| `admin@example.com` | Admin | Dashboard, semua menu |
| `staff@example.com` | Staf gudang | Dashboard, aset, transaksi |
| `finance@example.com` | Keuangan | Laporan keuangan |
| `user@example.com` (Nadia Putri), `bagas@example.com`, `majujaya@example.com`, `sinarmandiri@example.com` | Penyewa | Beranda penyewa |
| `rizaldi@asetku.org`, `zidan@asetku.org`, `ketsar@asetku.org`, `ibrahim@asetku.org`, `handika@asetku.org` | Administrator tim | Dashboard, semua menu |
| Nama depan + `@asetku.org`, misalnya `budi@asetku.org` (Facility), `joko@asetku.org` (Staf Gudang), `ahmad@asetku.org` (Satpam) | Karyawan | Lembur dan reimburse |

Password online diatur lewat `SEED_DEMO_PASSWORD`, `SEED_TEAM_PASSWORD`, dan `EMPLOYEE_DEFAULT_PASSWORD` di `.env` server. Semua data di aplikasi adalah data contoh, jadi jangan memasukkan data asli.

Akun yang dibuat admin lewat aplikasi wajib mengganti password saat pertama kali masuk. Mengganti password otomatis mengeluarkan akun itu dari perangkat lain.

## 4. Mode pengembangan dan mode produksi

| | `npm run dev` | `npm run build` lalu `npm start` |
|---|---|---|
| Dipakai untuk | Mengubah kode | Presentasi, demo, dan server |
| Halaman yang baru pertama dibuka | Dirakit dulu, bisa belasan detik | Langsung tampil |

**Untuk presentasi, selalu pakai mode produksi.** Mode pengembangan merakit setiap halaman saat pertama kali dibuka, sehingga terasa lambat atau tampak macet di depan penonton.

## 5. Memperbarui dari versi lama

```
git pull
npm install
npx prisma db push
npm run db:seed
npm run build
npm start
```

- `db push` menambah tabel dan kolom baru tanpa menghapus data.
- `db:seed` tidak menggandakan data. Perintah ini juga merapikan nama, merek, dan foto pada data contoh lama. Data yang Anda buat sendiri tidak disentuh.
- Error `EPERM` saat `npm install` berarti aplikasi masih berjalan. Hentikan dengan <kbd>Ctrl</kbd>+<kbd>C</kbd>, lalu ulangi.
- Riwayat commit repositori ini pernah dirapikan pada 1 Januari 2027. Bila `git pull` menolak, simpan `.env` dan folder `uploads/`, lalu clone ulang.

## 6. Pengaturan `.env`

| Variabel | Kegunaan |
|---|---|
| `DATABASE_URL`, `JWT_SECRET`, `CRON_SECRET` | Wajib |
| `APP_URL` | Alamat aplikasi, dipakai di tautan email |
| `UPLOAD_DIR` | Folder unggahan. Di server, letakkan di luar folder kode |
| `FINE_PER_DAY` | Denda keterlambatan per hari (Rp) |
| `PAY_DEADLINE_HOURS`, `NEXT_PUBLIC_PAY_DEADLINE_HOURS` | Batas waktu bayar. Lewat dari ini pesanan dibatalkan otomatis |
| `APPROVAL_LIMIT` | Pengeluaran manual oleh Keuangan mulai dari nilai ini menunggu persetujuan admin |
| `NEXT_PUBLIC_TRANSFER_INFO` | Rekening tujuan yang tampil di halaman bayar |
| `SEED_DEMO_PASSWORD`, `SEED_TEAM_PASSWORD`, `EMPLOYEE_DEFAULT_PASSWORD` | Password akun contoh, administrator, dan karyawan baru |
| `DEMO_LOGIN` | `"true"` menampilkan tombol masuk dengan akun contoh. Siapa pun yang membuka halaman masuk dapat memakainya, termasuk sebagai admin |
| `SMTP_*`, `MAIL_FROM`, `FONNTE_TOKEN` | Notifikasi email dan WhatsApp (opsional) |
| `PAYMENT_MODE`, `NEXT_PUBLIC_ONLINE_PAYMENT`, `MIDTRANS_*` | Pembayaran online (opsional, bawaan nonaktif) |
| `BACKUP_KEEP`, `MYSQLDUMP_PATH` | Jumlah backup yang disimpan dan lokasi `mysqldump` |

Variabel berawalan `NEXT_PUBLIC_` dibaca saat build, jadi jalankan `npm run build` lagi setelah mengubahnya. Tanpa SMTP, tautan lupa password ditampilkan di terminal.

**Tugas terjadwal** dipanggil dengan header `Authorization: Bearer <CRON_SECRET>`:

| Alamat | Jadwal | Isi |
|---|---|---|
| `/api/cron/reminders` | Tiap jam | Pengingat jatuh tempo, pembatalan pesanan yang tidak dibayar |
| `/api/cron/finance` | Harian | Peringatan anomali, PPN, dan rekonsiliasi |
| `/api/cron/monthly-report` | Tanggal 1 | Laporan bulan sebelumnya |

## 7. Pemeriksaan dan pengujian

| Perintah | Yang diperiksa |
|---|---|
| `npm run verify` | Impor, ekspor, nama model, dan handler API |
| `npm test` | 20 uji unit: harga, PPN, asuransi, denda, lembur, tanggal WIB, dan navigasi |
| `npm run typecheck` | Tipe TypeScript |
| `npm run check` | Semua di atas ditambah build |
| `npm run test:alur` | 51 pemeriksaan dari daftar akun sampai tutup buku lewat API |

`test:alur` membuat data baru, jadi arahkan ke server yang memakai **database uji**, bukan data utama: `BASE=http://localhost:3101 npm run test:alur`. Hasil terakhir ada di [docs/UJI-ALUR-DAN-UAT.md](docs/UJI-ALUR-DAN-UAT.md).

## 8. Backup dan pemulihan

- **Backup:** `npm run db:backup` menyimpan file `.sql` ke folder `backups/`. Empat belas file terbaru dipertahankan. Lokasi `mysqldump` dicari otomatis di PATH, Laragon, dan MySQL Server.
- **Pemulihan:** di HeidiSQL pilih `asset_db`, lalu **File > Run SQL file**. Lewat terminal: `mysql -u root asset_db < backups/namafile.sql`. Pemulihan **menimpa** data yang ada.
- Folder `uploads/` berisi bukti bayar dan nota. Salin juga folder ini.

## 9. Memasang di server

Folder `deploy/` berisi skrip pemasangan, pembaruan, jadwal, serta konfigurasi PM2 dan Nginx. Langkah lengkapnya di [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## 10. Kendala yang sering muncul

| Pesan atau gejala | Penyebab dan solusi |
|---|---|
| `Can't reach database server` | MySQL belum menyala, atau `DATABASE_URL` salah |
| `Authentication failed against database server` | Password MySQL di `DATABASE_URL` tidak cocok |
| `Unknown database 'asset_db'` | Database belum dibuat |
| `Environment variable not found: DATABASE_URL` | File `.env` belum ada, atau seed tidak dijalankan lewat `npm run db:seed` |
| Halaman lambat saat pertama dibuka | Aplikasi berjalan dengan `npm run dev`. Lihat bagian 4 |
| `Could not find a production build` | `npm run build` belum dijalankan |
| Port 3000 sudah dipakai | `npm start -- -p 3001`, lalu buka http://localhost:3001 |
| Tabel atau kolom tidak ditemukan | `npx prisma db push` |
| Bisa masuk tetapi kembali ke halaman masuk (di server) | Dibuka lewat `http://`. Sesi pada mode produksi memerlukan HTTPS, kecuali di `localhost` |
| Terlalu banyak percobaan masuk | Tunggu beberapa menit, lalu coba lagi |

## 11. Susunan folder dan dokumentasi

```
prisma/          skema database dan data contoh
src/app/         halaman dan API
src/lib/         aturan bisnis: harga, sewa, dompet, keuangan, pajak, gaji
src/middleware.ts pembatasan halaman per peran
tests/           uji unit
scripts/         pemeriksaan struktur, uji alur, backup
deploy/          skrip dan konfigurasi server
public/          logo, ikon, dan foto aset
docs/            dokumentasi
```

| Dokumen | Isi |
|---|---|
| [docs/USE-CASE-DAN-ALUR.md](docs/USE-CASE-DAN-ALUR.md) | Peran, alur sewa, alur beli, dan pencatatan otomatis |
| [docs/ERD.md](docs/ERD.md) | Rancangan 22 tabel database |
| [docs/UJI-ALUR-DAN-UAT.md](docs/UJI-ALUR-DAN-UAT.md) | Hasil uji dan lembar uji pengguna |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Pemasangan di VPS |
| [docs/RENCANA-PENGEMBANGAN.md](docs/RENCANA-PENGEMBANGAN.md) | Yang sudah selesai dan yang berikutnya |
| [docs/CATATAN-PENYESUAIAN.md](docs/CATATAN-PENYESUAIAN.md) | Permintaan penyesuaian dan statusnya |
| [docs/panduan/](docs/panduan/) | Panduan tim dalam PDF: proses bisnis, teknis, dan instalasi |
| [docs/laporan/](docs/laporan/) | Laporan, presentasi, dan tangkapan layar |

Foto aset di `public/img/foto/` berlisensi CC0 atau domain publik; sumbernya di `public/img/foto/SUMBER.md`.

---
Dibuat oleh Rizaldi, M. Zidan Khalil Gibran, M. Ketsar Ali Abi Wahid, Ibrahim Saleh Siregar, dan Handika Nur Ichsan. Hak cipta dan ketentuan penggunaan ada di [LICENSE](LICENSE).
