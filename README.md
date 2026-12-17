# AsetKu: Sistem Manajemen Inventaris, Sewa, dan Jual-Beli Aset
Next.js 14 (App Router) + TypeScript + Tailwind + Prisma + MySQL + JWT (cookie httpOnly) + RBAC.

**Fitur utama:** katalog aset, sewa (keranjang, pembayaran, asuransi, serah terima, denda), jual-beli aset, perawatan aset, stock opname, keuangan (kas, pajak, anggaran, audit), karyawan dan penggajian, lembur, reimburse, serta registrasi akun dan lupa password.

## Daftar isi
1. [Yang harus dipasang dulu](#1-yang-harus-dipasang-dulu)
2. [Instalasi sampai aplikasi berjalan](#2-instalasi-sampai-aplikasi-berjalan)
3. [Akun untuk login](#3-akun-untuk-login)
4. [Setiap kali membuka project lagi](#4-setiap-kali-membuka-project-lagi)
5. [Memperbarui dari versi lama](#5-memperbarui-dari-versi-lama)
6. [Backup dan restore database](#6-backup-dan-restore-database)
7. [Jika ada masalah](#7-jika-ada-masalah)
8. [Fitur dan alur](#8-fitur-dan-alur)
9. [Pengaturan lain (.env, email, cron, pemeriksaan)](#9-pengaturan-lain)
10. [Dokumentasi tim & panduan presentasi](#10-dokumentasi-tim--panduan-presentasi)
11. [Pembaruan terbaru (Desember 2026)](#11-pembaruan-terbaru-desember-2026)

---

## 1. Yang harus dipasang dulu
| Perangkat lunak | Keterangan | Unduh |
|---|---|---|
| Laragon (versi Full) | Sudah berisi MySQL dan HeidiSQL. **Tidak perlu** XAMPP atau MySQL terpisah | https://laragon.org/download/ |
| Node.js 20 LTS atau lebih baru | Sudah termasuk `npm`. Cek: `node -v` | https://nodejs.org/ |
| Visual Studio Code | Editor dan terminal | https://code.visualstudio.com/ |
| Google Chrome / Edge | Browser untuk membuka aplikasi | |

Docker **tidak dipakai**. Catatan lengkap perangkat lunak ada di `docs/Catatan-Perangkat-Lunak-AsetKu.pdf`.

## 2. Instalasi sampai aplikasi berjalan
1. **Salin project** ke laptop (jika `.zip`, ekstrak dulu) atau `git clone`. **Jangan** ikut menyalin folder `node_modules`, `.next`, dan file `.env`.
2. Buka VS Code, **File > Open Folder**, pilih folder project (yang berisi `package.json`).
3. Buka Laragon dan klik **Start All** sampai MySQL berjalan.
4. **Buat database kosong** bernama `asset_db`: klik **Database** di Laragon (HeidiSQL), klik kanan, **Create new > Database**, isi `asset_db`. Bisa juga lewat phpMyAdmin.
5. Buka terminal VS Code (**Terminal > New Terminal**), lalu salin file env:
   - PowerShell / CMD: `copy .env.example .env`
   - Git Bash: `cp .env.example .env`
6. Buka `.env`, lalu atur:
   - `DATABASE_URL`: sesuaikan dengan user dan password MySQL Anda.
     - Laragon bawaan (root **tanpa password**): `mysql://root:@localhost:3306/asset_db`
     - Root dengan password (contoh `root`): `mysql://root:root@localhost:3306/asset_db`
   - `JWT_SECRET`: teks acak minimal 32 karakter
   - `CRON_SECRET`: teks acak apa saja
7. Pasang dependensi: `npm install`
8. Buat tabel di database: `npx prisma db push`
9. Isi data awal (akun, 470 aset, karyawan, dan lainnya): `npm run db:seed` (sekitar 30 detik)
10. Jalankan: `npm run dev`, lalu buka http://localhost:3000

Folder `uploads/` (bukti pembayaran, foto lembur, nota reimburse) dibuat otomatis. Foto aset bawaan (foto asli per jenis aset) sudah ada di `public/img/foto/`.

## 3. Akun untuk login
### Akun demo (password `Password123!`)
| Email | Peran | Bisa membuka |
|---|---|---|
| `admin@example.com` | Admin | Semua menu |
| `staff@example.com` | Staf gudang | Dashboard, aset, perawatan, stock opname, pengajuan sewa dan beli |
| `finance@example.com` | Keuangan | Laporan Keuangan |
| `user@example.com` | Penyewa / pembeli | Katalog, Sewa Saya, Beli Saya, Dompet |

Penyewa baru juga bisa mendaftar sendiri lewat **Belum punya akun? Daftar** di halaman `/login`.

### Akun administrator tim (password `123456789`)
`Rizaldi@Asetku.org`, `Zidan@Asetku.org`, `Ketsar@Asetku.org`, `Ibrahim@Asetku.org`, `Handika@Asetku.org`

### Akun karyawan (password awal `123456789`)
Email = **nama depan + `@asetku.org`**. Akun ini hanya bisa membuka **Input Lembur**, **Reimburse**, **Perawatan Aset**, dan **Profil**. Dibuat otomatis oleh `npm run db:seed` dan saat admin menambah karyawan baru. Karyawan nonaktif tidak bisa login.

| Jabatan | Email login |
|---|---|
| SVP | `hendra@`, `ratna@` |
| Area Coordinator | `andi@`, `dewi@`, `rizky@`, `yuliana@` |
| Admin | `siti@`, `putri@`, `fajar@`, `maya@` |
| Facility | `budi@`, `agus@`, `dian@`, `eko@` |
| Staf Gudang | `joko@`, `rudi@`, `bayu@`, `imam@`, `dedi@`, `taufik@` |
| Satpam | `ahmad@`, `surya@`, `herman@`, `irwan@`, `zulkifli@`, `bambang@` |

(semua diakhiri `asetku.org`, contoh `budi@asetku.org`)

Password `123456789` hanya untuk demo/lokal. Sebelum dipakai di server yang bisa diakses orang lain, ganti semua password lewat menu Profil.

## 4. Setiap kali membuka project lagi
1. Start Laragon (**Start All**).
2. Buka folder project di VS Code, lalu `npm run dev`.
3. Langkah 7 sampai 9 pada bagian 2 **tidak perlu diulang**.

## 5. Memperbarui dari versi lama
Jika sudah punya database dan menimpa file project dengan versi baru:
```
npm install
npx prisma db push
npm run db:seed
npm run dev
```
- `npx prisma db push` menambah tabel dan kolom baru tanpa menghapus data.
- `npm run db:seed` **aman diulang**: data lama tidak diduplikasi atau ditimpa. Seed juga membuat akun karyawan yang belum ada dan membersihkan kategori lama "Layanan Internet".
- Jika muncul error `EPERM` saat `npm install` atau `npx prisma generate`, hentikan dulu `npm run dev` (Ctrl+C), lalu ulangi.
- **Setelah pembaruan tampilan (foto aset asli & logo baru):** `npm run db:seed` wajib dijalankan sekali. Seed mengganti gambar ilustrasi lama (`/img/assets/*.svg`, sudah dihapus) dengan foto di `public/img/foto/`. Foto yang diunggah admin tidak disentuh. Kalau logo lama masih muncul, tekan Ctrl+F5.

## 6. Backup dan restore database
**Backup lewat terminal:** `npm run db:backup`. Hasilnya di folder `backups/` (misalnya `asetku-202611061530.sql`); 14 file terbaru disimpan.
- Butuh `mysqldump`. Jika muncul "Backup gagal. Pastikan mysqldump terpasang", tambahkan MySQL Laragon ke PATH: Laragon, **Menu > Tools > Path > Add Laragon to Path**, lalu buka ulang VS Code.

**Backup tanpa terminal:** Laragon, **Database** (HeidiSQL), klik kanan `asset_db`, **Export database as SQL**.

**Restore:** HeidiSQL, buka `asset_db`, **File > Run SQL file**, pilih file backup. Atau `mysql -u root asset_db < backups\namafile.sql`. Restore **menimpa** data yang ada.

## 7. Jika ada masalah
| Masalah | Penyebab dan solusi |
|---|---|
| `Can't reach database server` | MySQL Laragon belum jalan, atau `DATABASE_URL` di `.env` salah |
| `Authentication failed ... credentials for root are not valid` | Password root di `DATABASE_URL` tidak cocok. Coba `root:@` (tanpa password) atau `root:root` |
| `Unknown database 'asset_db'` | Database belum dibuat (langkah 4) |
| `Environment variable not found: DATABASE_URL` | File `.env` belum ada (langkah 5), atau seed dijalankan dengan `npx tsx prisma/seed.ts`. Gunakan `npm run db:seed` |
| Port 3000 sudah dipakai | `npm run dev -- -p 3001`, lalu buka http://localhost:3001 |
| Error `prisma` atau `@prisma/client` | `npx prisma generate` |
| Tabel atau kolom tidak ditemukan | `npx prisma db push` |
| Login karyawan gagal | Pastikan `npm run db:seed` sudah dijalankan; email memakai nama depan, misalnya `agus@asetku.org` |
| Ingin mengulang data dari awal | Hapus database `asset_db`, buat lagi yang kosong, lalu ulangi langkah 8 dan 9 |
| Perubahan tidak tampil | Hentikan `npm run dev`, jalankan lagi, lalu refresh browser (Ctrl+F5) |
| Gambar aset tidak muncul (ikon rusak) | Database masih menunjuk ilustrasi lama. Jalankan `npm run db:seed` sekali |

## 8. Fitur dan alur
### Sewa aset
Penyewa memilih aset di **Katalog**, memasukkan ke **keranjang sewa**, mengisi tanggal dan keperluan, lalu membayar di **Pembayaran** (asuransi opsional, saldo dompet + PIN, transfer bank, QRIS/e-wallet, atau tunai). Bukti transfer wajib diunggah untuk pembayaran non-tunai.
Alur status: pending, approve, checkout (aset `borrowed`), checkin (cek kondisi, denda = hari telat x `FINE_PER_DAY`, aset `available`). Hari telat dihitung mulai lewat tengah malam WIB tanggal kembali, jadi pengembalian di hari jatuh tempo tidak didenda. Admin dan staf mengelolanya di **Pengajuan & Serah Terima**.

### Jual-beli aset
- Admin/staf mengisi **Harga jual** di Kelola Aset. Jika **Tarif sewa** kosong/0 dan ada harga jual, aset **hanya dijual**.
- Penyewa menambah aset ke **keranjang beli** lalu **Ajukan pembelian**. Alurnya: pengajuan, **Pembayaran** (`/buy-checkout`), persetujuan admin, verifikasi bukti, **serah terima** (Struk / Berita Acara).
- Menu penyewa: **Beli Saya**. Menu admin/staf: **Pesanan Pembelian**.
- Stok ditahan sejak diajukan (tampil **Stok habis** di Kelola Aset) dan kembali tersedia jika pesanan ditolak, dibatalkan, atau tidak dibayar sampai batas waktu.
- Menolak pesanan yang sudah dibayar: **Tolak pesanan & refund ke dompet**.
- Pembayaran tercatat di keuangan sebagai "Penjualan aset", "Premi asuransi", dan "PPN keluaran 11%".

### Perawatan aset
Menu **Perawatan Aset** (admin, staf, dan tim facility/karyawan) menampilkan aset berkondisi Rusak atau Perlu perawatan. Klik **Perbaiki**, lalu konfirmasi. Biaya otomatis tercatat di keuangan.

### Lembur karyawan
- Karyawan mengisi tanggal, jam, jenis hari, kegiatan, dan foto bukti di **Input Lembur**. Satu pengajuan per tanggal kerja (gabungkan jamnya), supaya pengali lembur dihitung per hari sesuai aturan.
- Admin menyetujui di **Lembur Karyawan**. Upah per jam = (gaji pokok + tunjangan) / 173; hari kerja jam pertama 1,5x lalu 2x; hari libur 2x (jam 1 sampai 8), 3x (jam ke-9), 4x (jam ke-10 dan seterusnya). Rumus di `src/lib/overtime.ts`.
- Lembur yang disetujui masuk ke slip gaji periode terkait, atau periode berikutnya jika slip sudah dibayar.

### Reimburse karyawan
Karyawan memilih jenis biaya, mengisi keperluan, dan mengunggah foto nota. Admin membayar di **Reimburse Karyawan**; pembayaran tercatat sebagai kas keluar kategori "Reimburse karyawan".

### Keuangan
Menu **Laporan Keuangan** (admin dan keuangan): arus kas, analitik dan peringatan, pajak (PPN), neraca dan penyusutan, anggaran, rekonsiliasi, tutup buku, dan **Jejak Audit**. Ekspor ke Excel dan cetak PDF.

### Registrasi dan lupa password
- **Daftar:** di `/login` klik **Belum punya akun? Daftar**, isi nama, email, password (min. 8 karakter huruf dan angka), dan WhatsApp (opsional). Akun dibuat dengan peran penyewa.
- **Lupa password** di `/forgot`:
  - Tanpa SMTP (lokal): tautan reset dicetak di terminal tempat `npm run dev` berjalan, misalnya `[DEV] Tautan reset password untuk user@example.com: http://localhost:3000/reset?token=...`
  - Dengan SMTP: email reset berisi tombol "Atur Ulang Password" (berlaku 1 jam). Lihat pengaturan SMTP di bagian 9.

## 9. Pengaturan lain
### Isi `.env`
| Variabel | Fungsi |
|---|---|
| `DATABASE_URL`, `JWT_SECRET`, `CRON_SECRET` | Wajib diisi (langkah 6 bagian 2) |
| `FINE_PER_DAY` | Denda keterlambatan per hari (Rp) |
| `PAY_DEADLINE_HOURS`, `NEXT_PUBLIC_PAY_DEADLINE_HOURS` | Batas jam pembayaran (default 24). Pesanan sewa dan beli yang belum dibayar sampai batas ini dibatalkan otomatis, **termasuk yang tunai** |
| `PAYMENT_MODE`, `NEXT_PUBLIC_ONLINE_PAYMENT`, `MIDTRANS_*` | Pembayaran online (nonaktif secara bawaan) |
| `SMTP_*`, `MAIL_FROM`, `FONNTE_TOKEN` | Notifikasi email dan WhatsApp (opsional) |
| `UPLOAD_DIR` | Folder unggahan (bawaan `uploads`) |
| `APPROVAL_LIMIT` | Pengeluaran manual peran Keuangan di atas batas ini menunggu persetujuan admin |
| `BACKUP_KEEP` | Jumlah file backup yang disimpan |

### Email sungguhan (opsional, contoh Gmail)
Buat **App Password** di akun Google (Security > 2-Step Verification > App Passwords), lalu isi `.env`:
```env
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="alamat-email-pengirim@gmail.com"
SMTP_PASS="sandi-aplikasi-16-karakter"
MAIL_FROM="AsetKu <alamat-email-pengirim@gmail.com>"
```
Restart `npm run dev` setiap kali mengubah `.env`. File `.env` sudah ada di `.gitignore`, jadi tidak ikut ter-upload ke GitHub.

### Jadwal otomatis (cron)
Panggil dengan header `Authorization: Bearer <CRON_SECRET>`:
- Harian: `GET /api/cron/reminders` (pengingat jatuh tempo, pembatalan otomatis pesanan belum dibayar) dan `GET /api/cron/finance` (peringatan anomali, pengingat PPN, rekonsiliasi Midtrans)
- Tanggal 1 tiap bulan: `GET /api/cron/monthly-report` (laporan bulan lalu; `?period=YYYY-MM` untuk bulan tertentu)

### Pemeriksaan sebelum dipakai atau deploy
- `npm run verify`: cek cepat impor/ekspor, nama model Prisma, dan handler API
- `npm run typecheck`: pemeriksaan tipe TypeScript penuh
- `npm run check`: verify, typecheck, dan build
- `npm run build` lalu `npm start`: menjalankan versi produksi
- Dokumentasi: folder `docs/` (ERD, use case dan alur, skenario uji dan UAT, proposal)


## 10. Dokumentasi tim & panduan presentasi
| File | Isi |
|---|---|
| `docs/panduan/01-Probis-dan-Alur-AsetKu.pdf` | Proses bisnis, aktor, alur sewa/jual/bayar, keuangan otomatis, HR, kamus status |
| `docs/panduan/02-Arsitektur-dan-Teknis-AsetKu.pdf` | Tech stack, arsitektur, database, keamanan, integritas data, cara install, pengujian |
| `docs/panduan/03-Panduan-Presentasi-dan-Demo-UTS.pdf` | Checklist soal UTS, kerangka slide, naskah video, bahan pengujian, kendala, Q&A |
| `docs/presentasi/UTS_PPPTIK_KEL07_IF701_ASETKU.pptx` / `.pdf` | Slide UTS 8 halaman (bisa diedit, ada catatan pembicara per slide). Tempel link YouTube di slide 8 sebelum dikumpulkan |
| `docs/ERD.md`, `docs/USE-CASE-DAN-ALUR.md`, `docs/UJI-ALUR-DAN-UAT.md` | ERD, use case, skenario uji |
| `docs/RENCANA-UAS-DAN-DEPLOYMENT.md` | Sisa pekerjaan UTS, rencana pengembangan sampai UAS, catatan audit yang ditunda, dan panduan deploy ke VPS (Nginx, PM2, HTTPS, cron, backup) |
| `docs/catatan/penyesuaian-dari-dosen.txt` | Catatan revisi dari dosen dan ide fitur (dulu `penyesuaian.txt` di root) |

PDF dibuat dari `docs/panduan/src/*.html`. Setelah mengedit, jalankan `node docs/panduan/build-pdf.mjs` (butuh Chrome atau Edge).

### Tampilan & aset gambar
| Lokasi | Isi |
|---|---|
| `public/img/foto/` | 47 foto asli, satu per jenis aset (CC0 / public domain, sumber di `SUMBER.md`). Aset baru tanpa foto otomatis memakai foto jenisnya (`src/lib/asset-photo.ts`) |
| `public/brand/` | Logo AsetKu: `asetku-mark.svg` (ikon), `asetku-logo.png`, `asetku-logo-white.png` (untuk latar gelap/slide) |
| `src/app/dialog.tsx` | Pop-up seragam: `confirmDialog`, `promptDialog`, `alertDialog`, `toast`. **Jangan pakai `confirm()`/`alert()`/`prompt()` bawaan browser** |
| `src/app/nav.tsx`, `Sidebar.tsx` | Navigasi semua role dalam satu sidebar (menu per peran di `groups()`). Lebarnya bisa digeser atau diciutkan (tombol di samping logo); di HP jadi laci |

Folder `.claude/skills/asetku/` berisi buku pegangan untuk Claude Code (arsitektur, alur, konvensi, jebakan). Anggota tim yang memakai Claude Code otomatis mendapat konteks proyek ini.

## 11. Pembaruan terbaru (Desember 2026)
Setelah `git pull`, jalankan **`npm install`**, **`npm run db:seed`** (sekali), lalu restart `npm run dev` dan tekan Ctrl+F5 di browser.

**Tampilan**
- Sidebar baru untuk admin, staf, dan keuangan: menu berkelompok dengan ikon, lebar bisa digeser dari tepi kanan, bisa diciutkan jadi ikon saja, dan menjadi laci di HP.
- Semua peran, termasuk penyewa dan karyawan, memakai sidebar yang sama seperti dashboard admin. Tabel daftar (sewa, beli, aset, lembur, reimburse, akun, dan lainnya) tampil sebagai kartu di layar kecil.
- Semua konfirmasi memakai pop-up seragam (`src/app/dialog.tsx`), bukan pop-up bawaan browser.
- 470 aset memakai foto asli (47 foto CC0), dan logo AsetKu baru dipakai di aplikasi, ikon, kwitansi, dan slip gaji.

**Perilaku yang berubah**
- Satu pesanan aset untuk tanggal yang sama hanya bisa lolos satu kali, walaupun dikirim bersamaan.
- Pembayaran, refund, gaji, lembur, dan reimburse hanya bisa diproses sekali, walaupun tombolnya diklik dua kali.
- Pesanan yang dibayar setelah dibatalkan otomatis langsung dikembalikan ke Saldo Dompet penyewa.
- Denda dan periode laporan dihitung dalam WIB. Mengembalikan aset tepat di hari jatuh tempo tidak didenda.
- Lembur: satu pengajuan per tanggal kerja. Pesanan beli yang belum dibayar 24 jam ikut dibatalkan otomatis, termasuk yang tunai.
- Akun karyawan dan keuangan tidak bisa lagi mengunduh export data penyewa. Login punya batas percobaan per akun.

**Kode**
- Next.js 14.2.35 (menambal CVE-2025-29927). Library `qrcode.react` yang tidak terpakai dihapus.
- Helper bersama baru: `src/lib/loan.ts`, `period.ts`, `html.ts`, `uploads.ts`, `asset-photo.ts`. Detail konvensi ada di `.claude/skills/asetku/`.

---
Dibuat oleh **Rizaldi, M. Zidan Khalil Gibran, M. Ketsar Ali Abi Wahid, Ibrahim Saleh Siregar, Handika Nur Ichsan**. Hak cipta (c) 2026 Rizaldi, M. Zidan Khalil Gibran, M. Ketsar Ali Abi Wahid, Ibrahim Saleh Siregar, Handika Nur Ichsan.
