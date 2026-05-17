#!/usr/bin/env bash
set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND="$ROOT/backend"
FRONTEND="$ROOT/frontend"
MOBILE="$ROOT/mobile"
MOBILE_MODE="${1:-tunnel}"
LOG_DIR="$ROOT/.logs"
BACKEND_LOG="$LOG_DIR/backend.log"
FRONTEND_LOG="$LOG_DIR/frontend.log"
EXPO_PORT=8082

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RESET='\033[0m'

log_backend()  { echo -e "${RED}[BACKEND]${RESET}  $*"; }
log_frontend() { echo -e "${GREEN}[FRONTEND]${RESET} $*"; }
log_mobile()   { echo -e "${CYAN}[EXPO]${RESET}     $*"; }
log_info()     { echo -e "${YELLOW}[INFO]${RESET}     $*"; }

stop_port_process() {
  local port="$1"
  local pids
  pids="$(lsof -ti tcp:"$port" 2>/dev/null || true)"
  if [ -n "$pids" ]; then
    log_info "Libération du port $port: $pids"
    kill $pids 2>/dev/null || true
  fi
}

cleanup() {
  echo ""
  echo "Arrêt des processus..."
  kill "${BACKEND_PID:-}" "${FRONTEND_PID:-}" "${MOBILE_PID:-}" 2>/dev/null || true
  wait "${BACKEND_PID:-}" "${FRONTEND_PID:-}" "${MOBILE_PID:-}" 2>/dev/null || true
  exit 0
}
trap cleanup SIGINT SIGTERM

case "$MOBILE_MODE" in
  tunnel)
    MOBILE_SCRIPT="start"
    MOBILE_LABEL="Tunnel"
    ;;
  lan)
    MOBILE_SCRIPT="start:lan"
    MOBILE_LABEL="LAN"
    ;;
  *)
    echo "Usage: $0 [tunnel|lan]"
    exit 1
    ;;
esac

mkdir -p "$LOG_DIR"
: > "$BACKEND_LOG"
: > "$FRONTEND_LOG"

stop_port_process 3000
stop_port_process 4000
stop_port_process "$EXPO_PORT"

echo ""
log_info "GAME CHENGER — Dev Stack"
log_info "Mobile API  : https://gameapi.coredeskafrica.cloud"
log_info "Web Backend : http://localhost:4000"
log_info "Web Front   : http://localhost:3000"
log_info "Expo Mode   : $MOBILE_LABEL"
echo ""

LOCAL_IPS="$(hostname -I 2>/dev/null | tr ' ' '\n' | sed '/^$/d' | paste -sd, -)"
DEFAULT_DEV_ORIGINS="localhost,127.0.0.1,0.0.0.0,game.coredeskafrica.cloud,gameapi.coredeskafrica.cloud"
TUNNEL_PUBLIC_URL="${TUNNEL_PUBLIC_URL:-${NEXT_PUBLIC_TUNNEL_URL:-}}"
if [ -n "$TUNNEL_PUBLIC_URL" ]; then
  DEFAULT_DEV_ORIGINS="$DEFAULT_DEV_ORIGINS,$TUNNEL_PUBLIC_URL"
fi
if [ -n "$LOCAL_IPS" ]; then
  export NEXT_ALLOWED_DEV_ORIGINS="$DEFAULT_DEV_ORIGINS,$LOCAL_IPS"
else
  export NEXT_ALLOWED_DEV_ORIGINS="$DEFAULT_DEV_ORIGINS"
fi
log_info "Dev Origins : $NEXT_ALLOWED_DEV_ORIGINS"
echo ""

# ── Backend (pour le web) ─────────────────────────────────────────────────────
log_backend "Démarrage NestJS (port 4000)..."
log_backend "Logs: $BACKEND_LOG"
cd "$BACKEND"
npm run start:dev > "$BACKEND_LOG" 2>&1 &
BACKEND_PID=$!

# ── Frontend Next.js ──────────────────────────────────────────────────────────
log_frontend "Démarrage Next.js (port 3000)..."
log_frontend "Logs: $FRONTEND_LOG"
cd "$FRONTEND"
npm run dev > "$FRONTEND_LOG" 2>&1 &
FRONTEND_PID=$!

# ── Expo Mobile ───────────────────────────────────────────────────────────────
# Le mobile se connecte à gameapi.coredeskafrica.cloud (pas au backend local).
# Tunnel: le QR code marche même hors LAN local.
# LAN: à utiliser seulement si le téléphone et la machine voient bien l'IP locale.
log_backend  "PID $BACKEND_PID"
log_frontend "PID $FRONTEND_PID"
echo ""
echo "Expo reste interactif pour afficher le QR code."
echo "Ctrl+C dans cette fenêtre pour tout arrêter."
echo "tail -f $BACKEND_LOG"
echo "tail -f $FRONTEND_LOG"
echo ""

log_mobile "Démarrage Expo $MOBILE_LABEL (sortie brute pour conserver le QR code)..."
cd "$MOBILE"
if [ "$MOBILE_MODE" = "tunnel" ]; then
  set +e
  npm run "$MOBILE_SCRIPT"
  EXPO_EXIT_CODE=$?
  set -e

  if [ "$EXPO_EXIT_CODE" -ne 0 ]; then
    echo ""
    log_mobile "Tunnel Expo indisponible ou instable. Bascule automatique vers LAN."
    log_mobile "Relance sur le meme reseau Wi-Fi si le QR tunnel ne sort pas."
    echo ""
    npm run start:lan
  fi
else
  npm run "$MOBILE_SCRIPT"
fi
