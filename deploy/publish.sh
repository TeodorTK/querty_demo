#!/usr/bin/env bash
# De pe laptop:
#   ./deploy/publish.sh            # doar fișierele din /opt/quertydemo
#   ./deploy/publish.sh --setup    # și blocul Caddy, o singură dată
#
# Pe VPS porturile 80/443 sunt deja ale Caddy din Docker (COC).
# Nu instalăm nginx și nu folosim certbot — Caddy face HTTPS singur.
set -euo pipefail

HOST="${DEPLOY_HOST:-root@46.225.226.107}"
DEST="/opt/quertydemo"
SETUP=0

if [[ "${1:-}" == "--setup" ]]; then
  SETUP=1
elif [[ -n "${1:-}" ]]; then
  echo "Argument necunoscut: $1"
  echo "Folosire: ./deploy/publish.sh [--setup]"
  exit 1
fi

if [[ "$DEST" != "/opt/quertydemo" ]]; then
  echo "Destinație refuzată: $DEST"
  exit 1
fi

cd "$(dirname "$0")/.."

echo "Build static (fără Tauri, fără server Node)…"
npm run build:web

echo "Verific $HOST …"
ssh "$HOST" "mkdir -p '$DEST' && test \"\$(readlink -f '$DEST')\" = '$DEST'"

if ! ssh "$HOST" "command -v rsync >/dev/null"; then
  echo "Pe VPS lipsește rsync. Instalează-l cu: apt install rsync"
  exit 1
fi

echo "Copiez dist/ în ${HOST}:${DEST}/"
rsync -az --delete \
  --exclude '.well-known/' \
  --exclude '.DS_Store' \
  dist/ "${HOST}:${DEST}/"

if [[ "$SETUP" -eq 1 ]]; then
  echo "Configurez doar site-ul Caddy quertydemo (celelalte site-uri rămân)."
  ssh "$HOST" "mkdir -p /tmp/quertydemo-setup"
  scp deploy/setup-vps.sh deploy/caddy-quertydemo.block "$HOST:/tmp/quertydemo-setup/"
  ssh "$HOST" "bash /tmp/quertydemo-setup/setup-vps.sh"
fi

echo "Gata. Deschide https://quertydemo.duckdns.org"
echo "Nu rula certbot pe Mac — Caddy pe VPS emite certificatul automat."
if [[ "$SETUP" -eq 0 ]]; then
  if ! ssh "$HOST" "grep -Fq quertydemo.duckdns.org /opt/COC_statistic/Caddyfile"; then
    echo "Site-ul Caddy nu există încă. Rulează o dată: ./deploy/publish.sh --setup"
  fi
fi
