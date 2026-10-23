#!/usr/bin/env bash
# O singură dată, pe VPS. Adaugă quertydemo.duckdns.org în Caddy-ul Docker
# din /opt/COC_statistic — același model ca portaljudeteandemo.
# Nu instalează nginx, nu deschide porturi noi, nu atinge containerele
# coc_statistic-web-1 sau orar-app.
set -euo pipefail

ROOT="/opt/quertydemo"
COC="/opt/COC_statistic"
CADDYFILE="${COC}/Caddyfile"
COMPOSE="${COC}/docker-compose.yml"
MARKER="quertydemo.duckdns.org"
VOLUME_LINE='- /opt/quertydemo:/srv/quertydemo:ro'
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BLOCK_FILE="${SCRIPT_DIR}/caddy-quertydemo.block"
STAMP="$(date +%Y%m%d-%H%M%S)"

if [[ ! -f "$BLOCK_FILE" ]]; then
  echo "Lipsește $BLOCK_FILE"
  exit 1
fi

if [[ ! -f "$CADDYFILE" || ! -f "$COMPOSE" ]]; then
  echo "Nu găsesc Caddy în $COC. Mă opresc, fără modificări."
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "docker lipsește. Mă opresc."
  exit 1
fi

mkdir -p "$ROOT"
chmod 755 "$ROOT"

caddy_changed=0
compose_changed=0

if grep -Fq "$MARKER" "$CADDYFILE"; then
  echo "Caddyfile are deja $MARKER — nu îl rescriu."
else
  cp -a "$CADDYFILE" "${CADDYFILE}.bak-querty-${STAMP}"
  {
    echo ""
    echo ""
    cat "$BLOCK_FILE"
  } >> "$CADDYFILE"
  caddy_changed=1
  echo "Am adăugat blocul $MARKER în Caddyfile (backup: ${CADDYFILE}.bak-querty-${STAMP})"
fi

if grep -Fq "/opt/quertydemo:/srv/quertydemo" "$COMPOSE"; then
  echo "docker-compose.yml montează deja /opt/quertydemo — nu îl rescriu."
else
  if ! grep -Fq "/opt/portal-judetean:/srv/portal-judetean:ro" "$COMPOSE"; then
    echo "Nu găsesc linia portal-judetean în compose. Mă opresc ca să nu stric fișierul."
    if [[ "$caddy_changed" -eq 1 ]]; then
      mv "${CADDYFILE}.bak-querty-${STAMP}" "$CADDYFILE"
      echo "Am restaurat Caddyfile din backup."
    fi
    exit 1
  fi
  cp -a "$COMPOSE" "${COMPOSE}.bak-querty-${STAMP}"
  # Inserăm volumul imediat după mount-ul portalului (același serviciu caddy).
  python3 - <<'PY' "$COMPOSE" "$VOLUME_LINE"
import pathlib, sys
path = pathlib.Path(sys.argv[1])
volume = sys.argv[2]
text = path.read_text()
needle = "      - /opt/portal-judetean:/srv/portal-judetean:ro\n"
if needle not in text:
    raise SystemExit("needle missing")
if volume in text:
    raise SystemExit(0)
path.write_text(text.replace(needle, needle + f"      {volume}\n", 1))
PY
  compose_changed=1
  echo "Am adăugat volumul în docker-compose.yml (backup: ${COMPOSE}.bak-querty-${STAMP})"
fi

# Validare Caddyfile înainte de recreate (folosește imaginea caddy:2, read-only pe config).
if ! docker run --rm -v "${CADDYFILE}:/etc/caddy/Caddyfile:ro" caddy:2 caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile; then
  echo "Caddyfile invalid. Restaurez backup-urile și nu recreez containerul."
  if [[ "$caddy_changed" -eq 1 ]]; then
    mv "${CADDYFILE}.bak-querty-${STAMP}" "$CADDYFILE"
  fi
  if [[ "$compose_changed" -eq 1 ]]; then
    mv "${COMPOSE}.bak-querty-${STAMP}" "$COMPOSE"
  fi
  exit 1
fi

if [[ "$compose_changed" -eq 1 || "$caddy_changed" -eq 1 ]]; then
  echo "Recreez doar serviciul caddy (web + orar rămân sus)…"
  (cd "$COC" && docker compose up -d caddy)
else
  echo "Nicio schimbare de config — reîncarc Caddy."
  docker exec coc_statistic-caddy-1 caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
fi

echo "Gata. Fișierele: $ROOT → /srv/quertydemo în Caddy."
echo "COC (web) și orar-app nu au fost recreate."
