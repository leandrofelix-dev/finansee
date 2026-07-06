#!/usr/bin/env bash
# Lockfile gerado em x64 não traz binários nativos no ARM64 (npm/cli#4828).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

resolve_pkg_dir() {
  local pkg_path="$1"
  if [[ -d "$ROOT/node_modules/$pkg_path" ]]; then
    echo "$ROOT/node_modules/$pkg_path"
    return 0
  fi
  if [[ -d "$ROOT/frontend/node_modules/$pkg_path" ]]; then
    echo "$ROOT/frontend/node_modules/$pkg_path"
    return 0
  fi
  return 1
}

rollup_dir="$(resolve_pkg_dir rollup || true)"
lc_dir="$(resolve_pkg_dir lightningcss || true)"
oxide_dir="$(resolve_pkg_dir "@tailwindcss/oxide" || true)"

if [[ -z "$rollup_dir" || -z "$lc_dir" || -z "$oxide_dir" ]]; then
  echo "==> Pacotes nativos não encontrados após npm ci (rollup/lightningcss/@tailwindcss/oxide)"
  echo "    Verifique node_modules na raiz do monorepo."
  exit 1
fi

rollup_ver="$(node -p "require('$rollup_dir/package.json').version")"
lc_ver="$(node -p "require('$lc_dir/package.json').version")"
oxide_ver="$(node -p "require('$oxide_dir/package.json').version")"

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
