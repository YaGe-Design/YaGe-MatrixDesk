#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_PATH="$ROOT_DIR/YaGe-MatrixDesk.app"
DATA_DIR="$ROOT_DIR/Data"

mkdir -p "$DATA_DIR"

# 解除 macOS 首次下载的 Gatekeeper 隔离属性（完全开源无付费开发者证书）
for target in "$APP_PATH" "$ROOT_DIR/kernel" "$ROOT_DIR/bin"; do
  if [ -e "$target" ]; then
    xattr -dr com.apple.quarantine "$target" 2>/dev/null || true
  fi
done
chmod +x "$APP_PATH/Contents/MacOS/"* 2>/dev/null || true
chmod +x "$ROOT_DIR/bin/"* 2>/dev/null || true

export MATRIXDESK_DATA="$DATA_DIR"
echo "🦆 正在启动 鸭哥开源 · 电脑矩阵指纹工作台（macOS Apple Silicon 版）..."
echo "   数据目录：$MATRIXDESK_DATA"
nohup "$APP_PATH/Contents/MacOS/YaGe-MatrixDesk" >/dev/null 2>&1 &
disown || true
