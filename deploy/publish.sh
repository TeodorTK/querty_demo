#!/usr/bin/env bash
# De pe laptop:
#   ./deploy/publish.sh            # doar fișierele statice
#   ./deploy/publish.sh --setup    # și site-ul nginx, o singură dată
#
# Nu deschide porturi noi și nu atinge alte directoare de pe VPS.
set -euo pipefail

HOST="${DEPLOY_HOST:-root@46.225.226.107}"
DEST="/var/www/quertydemo"
SETUP=0

if [[ "${1:-}" == "--setup" ]]; then
  SETUP=1
elif [[ -n "${1:-}" ]]; then
  echo "Argument necunoscut: $1"
  echo "Folosire: ./deploy/publish.sh [--setup]"
  exit 1
fi

if [[ "$DEST" != "/var/www/quertydemo" ]]; then
  echo "Destinație refuzată: $DEST"
  exit 1
fi

cd "$(dirname "$0")/.."

echo "Build static (fără Tauri, fără server Node)…"
npm run build:web

echo "Verific $HOST …"
ssh "$HOST" "mkdir -p '$DEST' && test \"\$(readlink -f '$DEST')\" = '$DEST'"

if [[ "$SETUP" -eq 1 ]]; then
  echo "Instalez doar site-ul nginx quertydemo (celelalte fișiere rămân)."
  ssh "$HOST" "mkdir -p /tmp/quertydemo-setup"
  scp deploy/setup-vps.sh deploy/nginx-quertydemo.conf "$HOST:/tmp/quertydemo-setup/"
  ssh "$HOST" "bash /tmp/quertydemo-setup/setup-vps.sh"
fi

if ! ssh "$HOST" "command -v rsync >/dev/null"; then
  echo "Pe VPS lipsește rsync. Instalează-l cu: sudo apt install rsync"
  echo "Este un pachet mic și nu repornește celelalte proiecte."
  exit 1
fi

echo "Copiez dist/ în ${HOST}:${DEST}/"
rsync -az --delete \
  --exclude '.well-known/' \
  --exclude '.DS_Store' \
  dist/ "${HOST}:${DEST}/"

echo "Gata. Aplicația este în ${DEST} pe server."
echo "nginx nu a fost modificat de copia de fișiere."
if [[ "$SETUP" -eq 0 ]]; then
  if ! ssh "$HOST" "test -f /etc/nginx/sites-enabled/quertydemo.conf || test -f /etc/nginx/sites-available/quertydemo.conf || test -f /etc/nginx/conf.d/quertydemo.conf"; then
    echo "Site-ul nginx nu există încă. Rulează o dată: ./deploy/publish.sh --setup"
  fi
fi
