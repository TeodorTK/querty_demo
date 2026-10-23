#!/usr/bin/env bash
# O singură dată, pe VPS. Creează /var/www/quertydemo și un site nginx doar
# pentru quertydemo.duckdns.org. Nu instalează pachete, nu oprește servicii
# și nu modifică fișierele celorlalte site-uri.
set -euo pipefail

ROOT="/var/www/quertydemo"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TEMPLATE="${SCRIPT_DIR}/nginx-quertydemo.conf"

if [[ ! -f "$TEMPLATE" ]]; then
  echo "Lipsește $TEMPLATE. Copiază și nginx-quertydemo.conf lângă acest script."
  exit 1
fi

if ! command -v nginx >/dev/null 2>&1; then
  echo "nginx nu este instalat. Nu instalez nimic: portul 80 poate fi folosit de celelalte proiecte."
  exit 1
fi

if [[ -d /etc/nginx/sites-available && -d /etc/nginx/sites-enabled ]]; then
  CONF="/etc/nginx/sites-available/quertydemo.conf"
  LINK="/etc/nginx/sites-enabled/quertydemo.conf"
elif [[ -d /etc/nginx/conf.d ]]; then
  CONF="/etc/nginx/conf.d/quertydemo.conf"
  LINK=""
else
  echo "Nu găsesc sites-available sau conf.d. Mă opresc, fără modificări."
  exit 1
fi

sudo mkdir -p "$ROOT"
sudo chown "$(id -un):$(id -gn)" "$ROOT"
sudo chmod 755 "$ROOT"

created=0
if [[ -e "$CONF" ]]; then
  echo "Există deja $CONF — nu îl suprascriu."
else
  sudo cp "$TEMPLATE" "$CONF"
  created=1
  echo "Am scris $CONF"
fi

link_created=0
if [[ -n "$LINK" && ! -e "$LINK" ]]; then
  sudo ln -s "$CONF" "$LINK"
  link_created=1
  echo "Am legat $LINK"
fi

if ! sudo nginx -t; then
  echo "nginx -t a eșuat. Configurația activă rămâne cea veche (reload nu a rulat)."
  if [[ "$created" -eq 1 ]]; then
    sudo rm -f "$CONF"
    echo "Am șters doar $CONF"
  fi
  if [[ "$link_created" -eq 1 ]]; then
    sudo rm -f "$LINK"
    echo "Am șters doar legătura $LINK"
  fi
  exit 1
fi

sudo systemctl reload nginx
echo "Gata. Site-ul ascultă doar quertydemo.duckdns.org, din $ROOT."
echo "Celelalte site-uri nginx nu au fost editate."
