#!/usr/bin/env bash
# Lockfile gerado em x64 não traz binários nativos no ARM64 (npm/cli#4828).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FRONTEND="$ROOT/frontend/node_modules"

if [[ ! -d "$FRONTEND/rollup" ]]; then
  echo "==> rollup não encontrado; rode npm ci antes"
  exit 1
fi

rollup_ver="$(node -p "require('$FRONTEND/rollup/package.json').version")"
lc_ver="$(node -p "require('$FRONTEND/lightningcss/package.json').version")"
oxide_ver="$(node -p "require('$FRONTEND/@tailwindcss/oxide/package.json').version")"

case "$(uname -s)-$(uname -m)" in
  Linux-x86_64|Linux-amd64)
    rollup_pkg="@rollup/rollup-linux-x64-gnu"
    lc_pkg="lightningcss-linux-x64-gnu"
    oxide_pkg="@tailwindcss/oxide-linux-x64-gnu"
    ;;
  Linux-aarch64|Linux-arm64)
    rollup_pkg="@rollup/rollup-linux-arm64-gnu"
    lc_pkg="lightningcss-linux-arm64-gnu"
    oxide_pkg="@tailwindcss/oxide-linux-arm64-gnu"
    ;;
  Darwin-x86_64|Darwin-amd64)
    rollup_pkg="@rollup/rollup-darwin-x64"
    lc_pkg="lightningcss-darwin-x64"
    oxide_pkg="@tailwindcss/oxide-darwin-x64"
    ;;
  Darwin-arm64)
    rollup_pkg="@rollup/rollup-darwin-arm64"
    lc_pkg="lightningcss-darwin-arm64"
    oxide_pkg="@tailwindcss/oxide-darwin-arm64"
    ;;
  *)
    echo "==> Plataforma não mapeada; pulando binários nativos opcionais"
    exit 0
    ;;
esac

need=()
[[ ! -d "$ROOT/node_modules/$rollup_pkg" && ! -d "$ROOT/node_modules/@rollup/${rollup_pkg#@rollup/}" ]] \
  && need+=("${rollup_pkg}@${rollup_ver}")
[[ ! -d "$ROOT/node_modules/$lc_pkg" ]] && need+=("${lc_pkg}@${lc_ver}")
[[ ! -d "$ROOT/node_modules/$oxide_pkg" ]] && need+=("${oxide_pkg}@${oxide_ver}")

if ((${#need[@]})); then
  echo "==> Instalando binários nativos: ${need[*]}"
  cd "$ROOT"
  npm install "${need[@]}" --no-save --no-audit --no-fund
fi
