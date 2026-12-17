# Rencana Pengembangan UAS & Panduan Deployment AsetKu

Dokumen kerja tim Kelompok 07: apa yang masih harus dikembangkan sampai UAS (minggu ke-12), dan langkah memublikasikan AsetKu secara online di VPS.

Status per 17 Desember 2026: fitur inti UTS selesai, kode di branch `perbaikan-uts` (lolos `npm run check`), aplikasi masih berjalan lokal.

---

## Daftar isi
1. [Sisa pekerjaan UTS](#1-sisa-pekerjaan-uts)
2. [Rencana pengembangan sampai UAS](#2-rencana-pengembangan-sampai-uas)
3. [Catatan audit kode yang ditunda](#3-catatan-audit-kode-yang-ditunda)
4. [Pilihan hosting](#4-pilihan-hosting)
5. [Deployment ke VPS langkah demi langkah](#5-deployment-ke-vps-langkah-demi-langkah)
6. [Memperbarui aplikasi setelah online](#6-memperbarui-aplikasi-setelah-online)
7. [Checklist keamanan produksi](#7-checklist-keamanan-produksi)
8. [Kendala umum saat deployment](#8-kendala-umum-saat-deployment)

---

## 1. Sisa pekerjaan UTS

Batas pengumpulan: **20 Desember 2026**.

- [ ] Rekam video demo 3–6 menit (naskah: `docs/panduan/03-Panduan-Presentasi-dan-Demo-UTS.pdf`, bagian 3).
- [ ] Unggah ke YouTube sebagai **Unlisted**, tempel tautannya di slide 8, lalu ekspor ulang PDF presentasi.
- [ ] Buat pull request `perbaikan-uts` → `main` di GitHub, cek, lalu merge.
- [ ] Setiap anggota memeriksa kolom kontribusinya di slide 7.
- [ ] **Setiap anggota** mengunggah sendiri file `UTS_PPPTIK_KEL07_IF701_ASETKU.pdf` beserta tautan video dan repositori di LMS.

---

## 2. Rencana pengembangan sampai UAS

Urutan mengikuti slide 8 presentasi UTS. Estimasi adalah perkiraan kasar untuk satu orang.

### Minggu 8–9: Penguatan keamanan akun & uji coba pengguna

| # | Pekerjaan | Alasan | Bagian yang diubah | Estimasi |
|---|---|---|---|---|
| 1 | Wajib ganti kata sandi saat login pertama | Semua karyawan memakai kata sandi awal yang sama (`123456789`) | Kolom baru `mustChangePassword` di `User`, cek di `src/middleware.ts` + halaman ganti sandi, seed mengisi `true` | 0,5–1 hari |
| 2 | Mengakhiri sesi lain saat logout atau ganti/reset kata sandi | Token JWT tetap berlaku sampai 8 jam meski kata sandi sudah diganti | Kolom `tokenVersion` di `User`, ikut dimasukkan ke JWT, dicek di `route()` (`src/lib/api.ts`) | 0,5 hari |
| 3 | UAT per peran dengan pengguna di luar tim | Bukti uji untuk UAS dan masukan perbaikan tampilan | Skenario di `docs/UJI-ALUR-DAN-UAT.md`, hasil dicatat di dokumen yang sama | 2–3 hari |

### Minggu 9–10: Publikasi online

| # | Pekerjaan | Keterangan |
|---|---|---|
| 4 | Deploy ke VPS + domain + HTTPS | Ikuti [bagian 5](#5-deployment-ke-vps-langkah-demi-langkah) |
| 5 | Aktifkan penjadwal otomatis (cron) | Pengingat bayar, pembatalan otomatis, cek keuangan harian, laporan bulanan |
| 6 | Backup database harian | `npm run db:backup` lewat crontab |
| 7 | (Opsional) Email notifikasi | Isi `SMTP_*` di `.env` produksi, misalnya Gmail + App Password |

### Minggu 10–11: Laporan keuangan & pembayaran online

| # | Pekerjaan | Alasan | Estimasi |
|---|---|---|---|
| 8 | Modal awal di neraca | Saat ini kas = total masuk − total keluar, sehingga bisa negatif di data demo | 1 hari |
| 9 | Beban penyusutan masuk laporan laba rugi | Penyusutan baru tampil di neraca, belum mengurangi laba | 0,5–1 hari |
| 10 | Penjualan aset dicatat sebagai laba/rugi terhadap nilai buku | Sekarang dicatat sebagai pendapatan penuh | 1 hari |
| 11 | Midtrans mode sandbox penuh | Saat ini baru mode simulasi (`PAYMENT_MODE="demo"`). Perlu akun Midtrans sandbox + URL notifikasi publik, jadi **dikerjakan setelah deploy** | 1–2 hari |

### Minggu 11–12: Pengujian & finalisasi

| # | Pekerjaan | Keterangan |
|---|---|---|
| 12 | Pengujian otomatis (unit test) | Mulai dari fungsi murni: `charges()`/`saleCharges()` di `src/lib/pricing.ts`, perhitungan denda di `src/lib/loan.ts`, lembur di `src/lib/overtime.ts`. Disarankan memakai Vitest |
| 13 | Perbaikan dari masukan UAT | Daftar dari hasil nomor 3 |
| 14 | Finalisasi dokumentasi | README, `docs/ERD.md` bila skema berubah, panduan tim (`docs/panduan/src/*.html` → `node docs/panduan/build-pdf.mjs`) |
| 15 | Presentasi & video UAS | Bisa memakai ulang struktur presentasi UTS di `docs/presentasi/` |

---

## 3. Catatan audit kode yang ditunda

Hal-hal berikut sudah diketahui tetapi sengaja belum dikerjakan karena berisiko mengubah alur uang menjelang UTS. Kerjakan bila waktu memungkinkan, **selalu** diikuti `npm run check` dan uji alur sewa/beli/refund secara manual.

| Prioritas | Temuan | Saran |
|---|---|---|
| Sedang | Rekap pajak (`src/lib/tax.ts`) menghitung DPP dengan angka `11/12` yang ditulis langsung, bukan konstanta `VAT_DPP` di `src/lib/pricing.ts`. Label kolom "Harga jual (sewa)" di halaman pajak dan ekspor Excel juga sudah mencakup penjualan aset | Pakai `VAT_DPP` dari `pricing.ts` dan ganti label menjadi "Harga jual (sewa + penjualan)". Cocokkan hasil rekap dengan jumlah baris PPN keluaran di buku kas |
| Sedang | Alur checkout dan refund untuk sewa dan pembelian masih ditulis terpisah dengan logika yang mirip | Satukan menjadi helper bersama agar perubahan berikutnya cukup di satu tempat |
| Rendah | Biaya perawatan dan setoran PPN tidak melewati batas persetujuan `APPROVAL_LIMIT` | Tambahkan pengecekan yang sama seperti pengeluaran manual |
| Rendah | "Satu lembur per hari" baru dicek di aplikasi, belum di database | Tambahkan unique constraint pada kombinasi karyawan + tanggal |
| Rendah | Pembatas percobaan login disimpan di memori server | Aman untuk satu server. Perlu Redis atau tabel database bila nanti memakai lebih dari satu server |
| Rendah | Pengambilan data pengguna (`/api/me`) diulang di 9 halaman, dan daftar halaman per peran ditulis di beberapa tempat | Rapikan menjadi satu hook dan satu konstanta bersama |

Daftar lengkap hutang teknis ada di `.claude/skills/asetku/references/pitfalls.md`.

---

## 4. Pilihan hosting

**Rekomendasi: VPS milik tim (Sumopod) + domain sendiri.**

| | VPS + domain sendiri | Gratis (Vercel + database cloud gratis) |
|---|---|---|
| Biaya tambahan | Tidak ada (sudah tersedia) | Gratis |
| File upload (bukti bayar, foto aset, nota) | Tersimpan permanen di folder `uploads/` | **Hilang** karena penyimpanan Vercel tidak permanen. Perlu pindah ke penyimpanan cloud (ubah kode) |
| Penjadwal otomatis | Penuh lewat `crontab` | Terbatas |
| Database | MySQL di server yang sama | Layanan terpisah dengan batas kuota |
| Perubahan kode | Hampir tidak ada | Cukup banyak |

**Kebutuhan minimum VPS**
- Ubuntu 22.04 atau 24.04
- RAM **2 GB** (1 GB masih bisa dengan swap, lihat langkah 5.1)
- Disk 20 GB
- Akses SSH dengan root atau user ber-`sudo`
- Domain/subdomain yang bisa diatur DNS-nya

---

## 5. Deployment ke VPS langkah demi langkah

Contoh di bawah memakai subdomain `asetku.domainanda.com`. Ganti dengan domain asli. Semua perintah dijalankan di VPS lewat SSH kecuali disebutkan lain.

### 5.1 Persiapan server

```bash
ssh root@IP_VPS

# Perbarui sistem, atur zona waktu ke WIB
apt update && apt upgrade -y
timedatectl set-timezone Asia/Jakarta

# Buat user khusus aplikasi (jangan menjalankan aplikasi sebagai root)
adduser asetku
usermod -aG sudo asetku

# Firewall: hanya SSH, HTTP, HTTPS
ufw allow OpenSSH
ufw allow 80
ufw allow 443
ufw enable
```

Jika RAM hanya 1 GB, tambahkan swap 2 GB agar proses build tidak gagal:

```bash
fallocate -l 2G /swapfile && chmod 600 /swapfile
mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

### 5.2 Pasang Node.js 20, MySQL, Nginx, PM2

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs mysql-server nginx git
npm install -g pm2
node -v   # harus v20.x
```

### 5.3 Siapkan database

```bash
mysql_secure_installation   # ikuti petunjuk, aktifkan validasi password
mysql -u root -p
```

```sql
CREATE DATABASE asset_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'asetku'@'localhost' IDENTIFIED BY 'GANTI_PASSWORD_KUAT';
GRANT ALL PRIVILEGES ON asset_db.* TO 'asetku'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

MySQL cukup diakses dari `localhost`. Port 3306 **tidak** dibuka di firewall.

### 5.4 Ambil kode dan isi konfigurasi

```bash
su - asetku
git clone https://github.com/ketsar28/asetku_webapp.git
cd asetku_webapp
git checkout main          # atau perbaikan-uts bila belum di-merge
cp .env.example .env
nano .env
```

Nilai `.env` yang **wajib** diubah untuk produksi:

```env
DATABASE_URL="mysql://asetku:GANTI_PASSWORD_KUAT@localhost:3306/asset_db"
JWT_SECRET="hasil openssl rand -hex 32"
CRON_SECRET="hasil openssl rand -hex 24"
APP_URL="https://asetku.domainanda.com"
UPLOAD_DIR="/home/asetku/uploads"
NEXT_PUBLIC_TRANSFER_INFO="BCA 1234567890 a.n. PT AsetKu Corporate"
```

Buat nilai acak dengan `openssl rand -hex 32`. **Jangan** memakai secret yang sama dengan laptop, dan jangan pernah meng-commit `.env`.

Folder upload ditaruh di luar folder kode agar tidak terhapus saat aplikasi diperbarui:

```bash
mkdir -p /home/asetku/uploads
```

Variabel berawalan `NEXT_PUBLIC_` dibaca saat build. Jika diubah, jalankan ulang `npm run build`.

### 5.5 Build dan isi database

```bash
npm ci
npx prisma db push
npm run db:seed        # data demo; lihat catatan di bawah
npm run build
```

> **Data demo di server publik.** Seed membuat akun demo yang kata sandinya tercantum di README (repositori publik). Untuk keperluan demo ke dosen hal ini dapat diterima, tetapi **ganti kata sandi akun admin anggota tim** setelah seed lewat menu Akun. Untuk penggunaan sungguhan, jangan jalankan seed demo.

### 5.6 Jalankan dengan PM2

```bash
pm2 start npm --name asetku -- start
pm2 save
pm2 startup     # jalankan perintah sudo yang ditampilkan, agar aplikasi menyala lagi setelah server restart
pm2 logs asetku # cek log
```

Aplikasi sekarang berjalan di `http://localhost:3000` di dalam server.

### 5.7 Arahkan domain

Di pengelola DNS domain (panel Sumopod atau registrar), buat record:

| Tipe | Nama | Nilai |
|---|---|---|
| A | `asetku` | IP publik VPS |

Tunggu beberapa menit sampai `ping asetku.domainanda.com` menunjuk ke IP VPS.

### 5.8 Nginx sebagai reverse proxy

```bash
sudo nano /etc/nginx/sites-available/asetku
```

```nginx
server {
    listen 80;
    server_name asetku.domainanda.com;

    client_max_body_size 5M;   # upload maksimal 3 MB di aplikasi, beri sedikit kelonggaran

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;   # dipakai pembatas percobaan login
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

`X-Forwarded-For` sengaja diisi `$remote_addr` (bukan ditambahkan ke header dari klien) agar alamat IP tidak bisa dipalsukan pengguna.

```bash
sudo ln -s /etc/nginx/sites-available/asetku /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### 5.9 HTTPS gratis (Let's Encrypt)

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d asetku.domainanda.com
```

Sertifikat diperpanjang otomatis. HTTPS **wajib**, karena cookie login hanya dikirim lewat koneksi aman saat mode produksi.

### 5.10 Penjadwal otomatis & backup

```bash
crontab -e
```

```cron
# Ganti RAHASIA dengan nilai CRON_SECRET di .env
# Harian 07:00 WIB: pengingat jatuh tempo + pembatalan pesanan belum dibayar
0 7 * * * curl -fsS -H "Authorization: Bearer RAHASIA" https://asetku.domainanda.com/api/cron/reminders > /dev/null
# Setiap jam: agar pembatalan otomatis 24 jam lebih tepat waktu
15 * * * * curl -fsS -H "Authorization: Bearer RAHASIA" https://asetku.domainanda.com/api/cron/reminders > /dev/null
# Harian 07:30 WIB: cek anomali keuangan + pengingat PPN
30 7 * * * curl -fsS -H "Authorization: Bearer RAHASIA" https://asetku.domainanda.com/api/cron/finance > /dev/null
# Tanggal 1, 08:00 WIB: laporan bulanan
0 8 1 * * curl -fsS -H "Authorization: Bearer RAHASIA" https://asetku.domainanda.com/api/cron/monthly-report > /dev/null
# Backup database harian 02:00 WIB (menyimpan 14 file terakhir)
0 2 * * * cd /home/asetku/asetku_webapp && npm run db:backup >> /home/asetku/backup.log 2>&1
```

`npm run db:backup` membutuhkan `mysqldump`, yang sudah terpasang bersama `mysql-server`. Salin isi folder `backups/` ke tempat lain (misalnya Google Drive) secara berkala.

### 5.11 Uji hasil deployment

- [ ] `https://asetku.domainanda.com` terbuka dengan ikon gembok (HTTPS)
- [ ] Login keempat akun demo berhasil
- [ ] Unggah bukti bayar, lalu restart aplikasi (`pm2 restart asetku`): gambar masih tampil
- [ ] Jalankan satu perintah cron secara manual, hasilnya JSON tanpa error
- [ ] Buka di ponsel dan coba pasang sebagai aplikasi (PWA)
- [ ] Jalankan `npm run db:backup` sekali, file muncul di `backups/`

---

## 6. Memperbarui aplikasi setelah online

```bash
ssh asetku@IP_VPS
cd asetku_webapp
npm run db:backup          # backup dulu
git pull
npm ci
npx prisma db push         # hanya bila schema.prisma berubah
npm run build
pm2 restart asetku
```

Jika build gagal, aplikasi lama tetap berjalan sampai `pm2 restart` dijalankan. Perbaiki dulu, baru restart.

Jika ada perubahan gambar statis (logo, foto aset), naikkan versi `CACHE` di `public/sw.js` agar browser pengguna mengambil versi terbaru.

---

## 7. Checklist keamanan produksi

- [ ] `JWT_SECRET`, `CRON_SECRET`, dan kata sandi database baru dan acak, berbeda dari laptop
- [ ] `.env` tidak ada di GitHub (`git status` bersih, `.env` tercantum di `.gitignore`)
- [ ] Aplikasi berjalan sebagai user `asetku`, bukan root
- [ ] Firewall hanya membuka port 22, 80, 443
- [ ] Kata sandi akun admin anggota tim sudah diganti setelah seed
- [ ] HTTPS aktif
- [ ] Backup harian berjalan dan pernah dicoba dipulihkan sekali
- [ ] (Disarankan) Login SSH memakai kunci, login password SSH dinonaktifkan

---

## 8. Kendala umum saat deployment

| Gejala | Penyebab & solusi |
|---|---|
| Build berhenti dengan `Killed` atau `JavaScript heap out of memory` | RAM kurang. Tambahkan swap (langkah 5.1) lalu build ulang |
| `502 Bad Gateway` dari Nginx | Aplikasi belum berjalan. Cek `pm2 status` dan `pm2 logs asetku` |
| Bisa login tetapi langsung kembali ke halaman login | Diakses lewat `http://`, bukan `https://`. Cookie login hanya dikirim lewat HTTPS di mode produksi |
| `Authentication failed against database server` | `DATABASE_URL` salah. Periksa user, kata sandi, dan nama database (langkah 5.3) |
| Gambar upload hilang setelah update | `UPLOAD_DIR` masih di dalam folder kode. Pindahkan ke `/home/asetku/uploads` |
| Upload gagal dengan `413 Request Entity Too Large` | Tambahkan `client_max_body_size` di konfigurasi Nginx (langkah 5.8) |
| Cron membalas `Tidak diizinkan` | Nilai di header `Authorization: Bearer ...` berbeda dengan `CRON_SECRET` di `.env` |
| Tanggal laporan atau denda bergeser | Seharusnya tidak terjadi karena perhitungan memakai helper WIB. Pastikan zona waktu server `Asia/Jakarta` (langkah 5.1) dan laporkan sebagai bug bila masih terjadi |
| `EACCES` saat menyimpan upload | Folder upload bukan milik user `asetku`: `sudo chown -R asetku:asetku /home/asetku/uploads` |
