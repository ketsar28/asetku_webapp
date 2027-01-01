#!/usr/bin/env bash
# Pemasangan pertama di VPS. Jalankan dari folder project setelah .env diisi: bash deploy/pasang.sh
# Tidak mengubah Nginx, firewall, atau aplikasi lain di server.
set -euo pipefail
cd "$(dirname "$0")/.."
gagal() { echo "GAGAL: $1" >&2; exit 1; }

command -v node >/dev/null || gagal "Node.js belum terpasang"
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ] || gagal "Node.js minimal versi 20 (sekarang $(node -v))"
command -v pm2 >/dev/null || gagal "PM2 belum terpasang: sudo npm install -g pm2"
[ -f .env ] || gagal ".env belum ada: cp .env.example .env lalu isi"
chmod 600 .env
ambil() { grep -E "^$1=" .env | tail -1 | cut -d= -f2- | sed 's/^"//; s/"[[:space:]]*$//'; }
case "$(ambil JWT_SECRET)" in ""|ganti-*) gagal "JWT_SECRET masih contoh. Buat dengan: openssl rand -hex 32";; esac
case "$(ambil CRON_SECRET)" in ""|ganti-*) gagal "CRON_SECRET masih contoh. Buat dengan: openssl rand -hex 24";; esac
case "$(ambil APP_URL)" in https://*) ;; *) gagal "APP_URL harus alamat https, misalnya https://asetku.ketsarali.my.id";; esac
for k in SEED_DEMO_PASSWORD SEED_TEAM_PASSWORD EMPLOYEE_DEFAULT_PASSWORD; do [ -n "$(ambil $k)" ] || gagal "$k belum diisi. Password versi laptop di README tidak boleh dipakai di server"; done
PORT="${PORT:-3600}"
if command -v ss >/dev/null && ss -ltn | grep -q ":$PORT " && ! pm2 describe asetku >/dev/null 2>&1; then gagal "Port $PORT dipakai aplikasi lain. Ulangi dengan: PORT=3700 bash deploy/pasang.sh (samakan juga di Nginx)"; fi

echo "1/4 Memasang dependensi";   npm ci --no-audit --no-fund
echo "2/4 Menyiapkan database";   npx prisma db push --skip-generate && npx prisma generate && npm run db:seed
echo "3/4 Membangun aplikasi";    SKIP_TYPECHECK=1 nice -n 15 npm run build
echo "4/4 Menyalakan aplikasi";   PORT="$PORT" pm2 start deploy/ecosystem.config.js && pm2 save
for _ in $(seq 20); do curl -fsS -o /dev/null "http://127.0.0.1:$PORT/login" && { echo "Selesai. Aplikasi berjalan di 127.0.0.1:$PORT. Lanjutkan ke langkah Nginx di docs/DEPLOYMENT.md"; exit 0; }; sleep 1; done
gagal "Aplikasi belum merespons. Periksa: pm2 logs asetku"
