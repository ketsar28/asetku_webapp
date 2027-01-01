#!/usr/bin/env bash
# Dipanggil crontab: bash deploy/jadwal.sh reminders|finance|monthly-report|backup
# CRON_SECRET dibaca dari .env, jadi tidak perlu ditulis di crontab.
set -euo pipefail
cd "$(dirname "$0")/.."
PORT="${PORT:-3100}"
case "${1:-}" in
  backup) exec npm run -s db:backup ;;
  reminders|finance|monthly-report)
    KUNCI="$(grep -E '^CRON_SECRET=' .env | tail -1 | cut -d= -f2- | sed 's/^"//; s/"[[:space:]]*$//')"
    printf 'header = "Authorization: Bearer %s"\n' "$KUNCI" | curl -fsS -K - "http://127.0.0.1:$PORT/api/cron/$1"; echo ;;
  *) echo "Pemakaian: jadwal.sh reminders|finance|monthly-report|backup" >&2; exit 1 ;;
esac
