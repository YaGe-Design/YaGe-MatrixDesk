#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="$ROOT_DIR/App"
DATA_DIR="$ROOT_DIR/Data"

mkdir -p "$DATA_DIR"
export MATRIXDESK_DATA="$DATA_DIR"

chmod +x "$APP_DIR/yage-matrixdesk" 2>/dev/null || true
chmod +x "$APP_DIR/resources/bin/yt-dlp" 2>/dev/null || true

EXTRA_FLAGS=()
# 自动适配 Ubuntu 24.04+ AppArmor 限制非特权用户命名空间导致 Electron 沙箱无法启动的问题
if [ -f /proc/sys/kernel/apparmor_restrict_unprivileged_userns ]; then
  if [ "$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null || echo 0)" = "1" ]; then
    EXTRA_FLAGS+=("--no-sandbox")
    export MATRIXDESK_LINUX_NO_SANDBOX=1
  fi
fi

echo "🦆 正在启动 鸭哥开源 · 电脑矩阵指纹工作台（Linux x64 版）..."
echo "   数据目录：$MATRIXDESK_DATA"
exec "$APP_DIR/yage-matrixdesk" "${EXTRA_FLAGS[@]}" "$@"
