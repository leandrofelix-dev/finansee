#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RELEASE="$ROOT/.release"

# Preferência: variáveis já exportadas no shell > .deploy.env > defaults
_DEPLOY_HOST="${DEPLOY_HOST-}"
_DEPLOY_USER="${DEPLOY_USER-}"
_APP_DIR="${APP_DIR-}"

if [[ -f "$ROOT/.deploy.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT/.deploy.env"
  set +a
fi

[[ -n "${_DEPLOY_HOST}" ]] && DEPLOY_HOST="${_DEPLOY_HOST}"
[[ -n "${_DEPLOY_USER}" ]] && DEPLOY_USER="${_DEPLOY_USER}"
[[ -n "${_APP_DIR}" ]] && APP_DIR="${_APP_DIR}"

if [[ ! -d "$RELEASE/api/dist" ]]; then
  echo "==> .release/ não encontrado. Rode primeiro: npm run release:build"
  exit 1
fi

: "${DEPLOY_HOST:?Defina DEPLOY_HOST em .deploy.env ou no ambiente (ex: orange-pi.local)}"
DEPLOY_USER="${DEPLOY_USER:-$USER}"
APP_DIR="${APP_DIR:-/home/${DEPLOY_USER}/finansee}"
SSH_TARGET="${DEPLOY_USER}@${DEPLOY_HOST}"

# Sempre envia o apply-release mais recente (não depende de rebuild)
mkdir -p "$RELEASE/scripts"
cp "$ROOT/scripts/apply-release.sh" "$RELEASE/scripts/apply-release.sh"
chmod +x "$RELEASE/scripts/apply-release.sh"

echo "==> Enviando release para ${SSH_TARGET}:${APP_DIR}"

rsync -avz --delete \
  --exclude '.env' \
  --exclude '.deploy.env' \
  --exclude 'ecosystem.config.cjs' \
  --exclude 'api/.env' \
  --exclude 'frontend/.env' \
  "$RELEASE/" "${SSH_TARGET}:${APP_DIR}/"

echo "==> Aplicando no servidor"
# Login shell para carregar nvm do .bashrc / .profile
REMOTE_CMD="export APP_DIR=$(printf %q "$APP_DIR"); cd $(printf %q "$APP_DIR"); bash scripts/apply-release.sh"
ssh "$SSH_TARGET" "bash -lc $(printf %q "$REMOTE_CMD")"
