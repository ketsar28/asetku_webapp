#!/usr/bin/env bash
# Memperbarui aplikasi yang sudah online: bash deploy/perbarui.sh
# Urutan: backup, ambil kode, pasang, build, nyalakan ulang. Bila build gagal, versi lama dikembalikan.
set -euo pipefail
cd "$(dirname "$0")/.."
PORT="${PORT:-3600}"

npm run db:backup
git pull --ff-only
npm ci --no-audit --no-fund
npx prisma generate
npx prisma db push --skip-generate
rm -rf .next-lama; [ -d .next ] && cp -a .next .next-lama
if ! SKIP_TYPECHECK=1 nice -n 15 npm run build; then
  rm -rf .next; [ -d .next-lama ] && mv .next-lama .next
  pm2 restart asetku; echo "Build gagal. Versi sebelumnya tetap dipakai." >&2; exit 1
fi
pm2 restart asetku
for _ in $(seq 20); do curl -fsS -o /dev/null "http://127.0.0.1:$PORT/login" && { rm -rf .next-lama; echo "Selesai diperbarui: $(git log -1 --format='%h %s')"; exit 0; }; sleep 1; done
echo "Aplikasi belum merespons. Periksa: pm2 logs asetku" >&2; exit 1
