# Memasang AsetKu di VPS

Panduan ini ditulis untuk VPS Ubuntu yang **sudah menjalankan aplikasi lain**, seperti server tim. Karena itu AsetKu memakai port sendiri (3600), database sendiri, dan berkas Nginx sendiri. Situs lain tidak disentuh.

| Yang dipakai | Nilai |
|---|---|
| Alamat | `https://asetku.ketsarali.my.id` |
| Server | `43.133.151.165`, pengguna `ubuntu`, 2 core, RAM 4 GB |
| Port aplikasi | `127.0.0.1:3600`, hanya bisa dicapai lewat Nginx |
| Folder kode | `/home/ubuntu/asetku_webapp` |
| Folder unggahan | `/home/ubuntu/asetku-uploads` |

**Status:** terpasang sejak 1 Januari 2027. Untuk perubahan berikutnya cukup jalankan [langkah 9](#9-memperbarui-aplikasi). Langkah lainnya dipakai bila pindah server.

Perkiraan alurnya: DNS → periksa server → database → kode dan `.env` → pasang → Nginx dan HTTPS → jadwal otomatis → uji.

## 1. Tambahkan alamat di DNS

Di panel domain `ketsarali.my.id`, tambahkan satu record:

| Tipe | Nama | Nilai | TTL |
|---|---|---|---|
| A | `asetku` | `43.133.151.165` | bawaan |

Periksa dari laptop: `nslookup asetku.ketsarali.my.id`. Lanjutkan setelah alamat IP di atas muncul. Record lain jangan diubah.

## 2. Periksa isi server

Masuk dengan `ssh ubuntu@43.133.151.165`, lalu:

```bash
node -v; pm2 -v; nginx -v; mysql --version; git --version
free -h; df -h /
sudo ss -ltnp | grep -E ':(80|443|3600|3306) '
```

| Hasil | Tindakan |
|---|---|
| Node.js belum ada atau di bawah 20.6 | Pasang Node.js 20. Bila aplikasi lain memakai Node versi lama, pasang lewat `nvm` agar tidak ikut berubah |
| PM2 belum ada | `sudo npm install -g pm2` |
| MySQL belum ada | `sudo apt update && sudo NEEDRESTART_SUSPEND=1 apt install -y mysql-server`. Bagian `NEEDRESTART_SUSPEND=1` mencegah layanan lain ikut dinyalakan ulang |
| Port 3600 sudah dipakai | Pilih port lain, misalnya 3700. Jalankan skrip dengan `PORT=3700` di depan dan ganti angkanya di berkas Nginx |
| Port 80/443 dipegang selain Nginx (misalnya Caddy, Traefik, atau Docker) | Jangan memasang Nginx baru. Tambahkan alamat AsetKu di program yang sudah ada, arahkan ke `127.0.0.1:3600` |
| RAM tersisa di bawah 1,5 GB | Tambahkan swap seperti di bawah. Build memerlukan memori cukup besar |

```bash
# Hanya bila swap belum ada (cek dengan: swapon --show)
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

## 3. Buat database

Server ini dipakai bersama, jadi pemakaian memori MySQL dibatasi lebih dulu:

```bash
sudo tee /etc/mysql/mysql.conf.d/zz-hemat.cnf <<'EOF'
[mysqld]
performance_schema = OFF
innodb_buffer_pool_size = 128M
max_connections = 40
mysqlx = OFF
skip-log-bin
EOF
sudo systemctl restart mysql
```

```bash
sudo mysql
```
```sql
CREATE DATABASE asetku CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'asetku'@'localhost' IDENTIFIED BY 'PASSWORD_DATABASE';
GRANT ALL PRIVILEGES ON asetku.* TO 'asetku'@'localhost';
EXIT;
```

Pakai huruf dan angka saja untuk password database, karena simbol seperti `@` atau `/` merusak `DATABASE_URL`. Port 3306 tidak perlu dibuka ke internet.

## 4. Ambil kode dan isi `.env`

```bash
cd ~
git clone https://github.com/ketsar28/asetku_webapp.git
mkdir -p ~/asetku-uploads
cd asetku_webapp
cp .env.example .env
openssl rand -hex 32   # untuk JWT_SECRET
openssl rand -hex 24   # untuk CRON_SECRET
nano .env
```

Yang wajib diubah:

```env
DATABASE_URL="mysql://asetku:PASSWORD_DATABASE@localhost:3306/asetku"
JWT_SECRET="hasil openssl pertama"
CRON_SECRET="hasil openssl kedua"
APP_URL="https://asetku.ketsarali.my.id"
UPLOAD_DIR="/home/ubuntu/asetku-uploads"
SEED_DEMO_PASSWORD="password akun contoh"
SEED_TEAM_PASSWORD="password administrator"
EMPLOYEE_DEFAULT_PASSWORD="password awal karyawan"
```

- Tiga password terakhir adalah password akun online yang tercantum di README. Bila diganti di sini, sesuaikan juga README. Akun yang sudah ada tidak ikut berubah; gantilah lewat menu Profil & Keamanan atau Akun Pengguna.
- `DEMO_LOGIN="true"` memudahkan peragaan, tetapi siapa pun yang membuka halaman masuk bisa masuk sebagai admin contoh. Nyalakan saat peragaan saja, lalu kembalikan ke `"false"` dan jalankan `pm2 restart asetku`.
- `.env` tidak boleh masuk ke Git. Berkas ini sudah dikecualikan di `.gitignore`.

## 5. Pasang dan nyalakan

```bash
bash deploy/pasang.sh
```

Skrip memeriksa versi Node, isi `.env`, dan port, lalu memasang paket, menyiapkan tabel, mengisi data contoh, membangun aplikasi, dan menyalakannya dengan PM2. Skrip berhenti dengan pesan `GAGAL: …` bila ada yang kurang.

Agar aplikasi menyala lagi setelah server dinyalakan ulang, jalankan `pm2 startup`, lalu jalankan perintah `sudo` yang ditampilkannya. Lewati langkah ini bila sudah pernah dilakukan untuk aplikasi lain; `pm2 save` sudah dijalankan skrip.

## 6. Nginx dan HTTPS

```bash
sudo cp deploy/nginx-asetku.conf /etc/nginx/sites-available/asetku.ketsarali.my.id
sudo ln -s /etc/nginx/sites-available/asetku.ketsarali.my.id /etc/nginx/sites-enabled/asetku.ketsarali.my.id
sudo nginx -t
sudo systemctl reload nginx
```

`nginx -t` harus menampilkan `syntax is ok`. Bila tidak, hapus tautan di `sites-enabled/asetku.ketsarali.my.id` supaya situs lain tetap aman, lalu perbaiki.

Pasang sertifikat HTTPS (gratis, diperpanjang otomatis):

```bash
sudo apt install -y certbot python3-certbot-nginx   # lewati bila sudah ada
sudo certbot --nginx -d asetku.ketsarali.my.id
```

HTTPS wajib. Pada mode produksi, sesi masuk hanya dikirim lewat koneksi aman.

## 7. Jadwal otomatis dan backup

Periksa dulu zona waktu server dengan `timedatectl`. Zona waktunya tidak perlu diubah, karena aplikasi lain bisa ikut terpengaruh. AsetKu sendiri selalu menghitung dalam WIB.

Jalankan `crontab -e`, lalu tambahkan salah satu blok di bawah. Jadwal milik aplikasi lain jangan dihapus.

Server ini memakai **Asia/Shanghai**, satu jam lebih cepat dari WIB:

```cron
15 * * * * bash /home/ubuntu/asetku_webapp/deploy/jadwal.sh reminders >> /home/ubuntu/asetku-jadwal.log 2>&1
30 8 * * * bash /home/ubuntu/asetku_webapp/deploy/jadwal.sh finance >> /home/ubuntu/asetku-jadwal.log 2>&1
0 9 1 * * bash /home/ubuntu/asetku_webapp/deploy/jadwal.sh monthly-report >> /home/ubuntu/asetku-jadwal.log 2>&1
0 3 * * * bash /home/ubuntu/asetku_webapp/deploy/jadwal.sh backup >> /home/ubuntu/asetku-jadwal.log 2>&1
```

Waktunya setara dengan pukul 07.30, 08.00 tanggal 1, dan 02.00 WIB. Bila zona waktu server berbeda, ganti awal tiga baris terakhir:

| Zona waktu | finance | monthly-report | backup |
|---|---|---|---|
| UTC | `30 0 * * *` | `0 1 1 * *` | `0 19 * * *` |
| Asia/Jakarta | `30 7 * * *` | `0 8 1 * *` | `0 2 * * *` |

Bila Node dipasang lewat `nvm`, tambahkan baris `PATH=` di atasnya yang memuat hasil `dirname $(which node)` serta `/usr/bin:/bin`, supaya backup menemukan `npm`.

Coba sekali dengan tangan: `bash deploy/jadwal.sh reminders` harus menampilkan JSON, dan `bash deploy/jadwal.sh backup` harus membuat file di `backups/`.

## 8. Uji setelah terpasang

- [ ] Alamat terbuka dengan ikon gembok
- [ ] Masuk dengan akun admin, staf, keuangan, penyewa, dan satu karyawan
- [ ] Ajukan sewa, unggah bukti bayar, lalu `pm2 restart asetku`: gambarnya masih bisa dibuka
- [ ] Setujui pesanan dan serahkan aset, lalu lihat pencatatannya di Arus Kas
- [ ] Buka di ponsel
- [ ] Situs lain di server masih terbuka seperti biasa
- [ ] `free -h` masih menyisakan memori

## 9. Memperbarui aplikasi

```bash
cd ~/asetku_webapp && bash deploy/perbarui.sh
```

Skrip membuat backup, mengambil kode terbaru, membangun, lalu menyalakan ulang. Bila build gagal, versi sebelumnya dipasang kembali. Aplikasi bisa terganggu sebentar selama build, jadi jangan memperbarui saat presentasi.

## 10. Kendala yang mungkin muncul

| Gejala | Penyebab dan solusi |
|---|---|
| Build berhenti dengan `Killed` | Memori habis. Tambahkan swap (langkah 2), lalu ulangi |
| `502 Bad Gateway` | Aplikasi belum berjalan. Periksa `pm2 status` dan `pm2 logs asetku` |
| `Authentication failed against database server` | Periksa nama, password, dan database di `DATABASE_URL` |
| Certbot gagal memverifikasi | DNS belum menyebar, atau port 80 tertutup di firewall panel VPS |
| Setelah masuk kembali ke halaman masuk | Dibuka lewat `http://`. Pastikan langkah HTTPS selesai |
| Halaman berpindah ke `localhost:3600` | Baris `proxy_set_header Host $host;` hilang dari berkas Nginx AsetKu |
| `413 Request Entity Too Large` | `client_max_body_size` belum ada di berkas Nginx AsetKu |
| Jadwal menjawab `401` | `CRON_SECRET` berubah tetapi aplikasi belum dinyalakan ulang: `pm2 restart asetku` |
| Skrip `.sh` error `\r: command not found` | Berkas diunggah dari Windows tanpa Git. Ambil lewat `git clone` |

## 11. Yang perlu diingat

- **VPS aktif sampai 15 Januari 2027.** Perpanjangan otomatis menyala, jadi pastikan saldo mencukupi (Rp 90.000 per bulan) sebelum tanggal itu. Domain aktif sampai 15 Mei 2027.
- Unduh isi `backups/` dan `asetku-uploads/` ke tempat lain secara berkala. Backup yang hanya ada di server ikut hilang bila server hilang.
- Bila server sedang bermasalah saat presentasi, jalankan versi laptop dengan `npm run build` lalu `npm start`.
