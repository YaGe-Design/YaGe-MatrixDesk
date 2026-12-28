#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const repo = process.env.GITHUB_REPOSITORY || "YaGe-Design/YaGe-MatrixDesk";
const tag = process.env.TAG || "v1.1.0";
const dir = path.resolve(process.argv[2] || "release-files");

const files = fs.readdirSync(dir).sort();
console.log("[publish] Release files:", files);

const shaRows = [];
for (const fn of files) {
  if (!fn.endsWith(".sha256")) continue;
  const line = fs.readFileSync(path.join(dir, fn), "utf8").trim();
  const [hash, name] = line.split(/\s+/);
  if (hash && name) {
    const assetPath = path.join(dir, name);
    const mb = fs.existsSync(assetPath) ? `${(fs.statSync(assetPath).size / 1024 / 1024).toFixed(2)} MB` : "-";
    shaRows.push(`| \`${name}\` | ${mb} | \`${hash}\` |`);
  }
}

const notes = [
  `## 🦆 鸭哥开源 · 电脑矩阵指纹工作台 ${tag}（Windows / macOS 苹果电脑 / Linux 三端原生版）`,
  "",
  "> **完全公开免费开源（MIT 协议）· 任何人无需登录即可直接领取 · 全部三端安装包均已在云端真实 Windows / Apple Silicon Mac / Ubuntu Linux 上完成空库启动与真实 C++ 内核指纹验真！**",
  "",
  "### 📥 按你的电脑系统一键免费领取（免安装解压即用）",
  "",
  "| 电脑系统 | 内置 C++ 防关联内核 | 真实硬件指纹池 | 一键直接下载 |",
  "| :--- | :--- | :--- | :--- |",
  `| **🍎 macOS 苹果电脑（M1/M2/M3/M4/M5）** | Fury Core 158（上游签名公证内核 + 原生 \`fd 3\` 零痕迹启动器） | **1,000 套苹果 Apple Silicon Metal 真机指纹** | [**\`YaGe-MatrixDesk-${tag}-macOS-arm64.zip\`**](https://github.com/${repo}/releases/download/${tag}/YaGe-MatrixDesk-${tag}-macOS-arm64.zip) |`,
  `| **🐧 Linux（Ubuntu / Debian / Fedora x64）** | fingerprint-chromium 158.0.8127.107（Linux x64 原生内核） | **1,000 套 Linux 硬件指纹组合** | [**\`YaGe-MatrixDesk-${tag}-Linux-x64.tar.gz\`**](https://github.com/${repo}/releases/download/${tag}/YaGe-MatrixDesk-${tag}-Linux-x64.tar.gz) |`,
  `| **🪟 Windows 10/11（64位）** | Fury Core 158（Win64 C++ 内核） | **1,000 套真实 Windows 硬件指纹** | [**\`YaGe-MatrixDesk-${tag}-Win64-Portable.zip\`**](https://github.com/${repo}/releases/download/${tag}/YaGe-MatrixDesk-${tag}-Win64-Portable.zip) |`,
  "",
  "### 🚀 各系统极速上手提示",
  "- **🍎 macOS 苹果电脑（仅支持 M1–M5 Apple Silicon，暂不支持老款 Intel Mac）**：解压后首次右键点击 **`一键启动-苹果Mac电脑.command` → 打开**（自动解除开源无付费证书的隔离属性，并以同级 `Data/` 目录纯本地绿色运行）。",
  "- **🐧 Linux 电脑**：解压后终端运行 `./start-matrixdesk-linux.sh`（自动适配 Ubuntu 24.04 AppArmor 沙箱策略）。",
  "- **🪟 Windows 电脑**：解压到非 C 盘目录，双击 **`启动电脑矩阵指纹工作台.bat`** 即可。",
  "",
  "### 🔐 文件 SHA-256 校验信息",
  "",
  "| 文件名 | 大小 | SHA-256 |",
  "| :--- | :---: | :--- |",
  ...shaRows,
  ""
].join("\n");

const notesFile = path.join(dir, "..", "release-notes.md");
fs.writeFileSync(notesFile, notes, "utf8");

const assetPaths = files.map((f) => path.join(dir, f));
const title = `🦆 鸭哥开源 · 电脑矩阵指纹工作台 ${tag}（Windows / macOS / Linux 三端原生版）`;

let exists = false;
try {
  execFileSync("gh", ["release", "view", tag, "--repo", repo], { stdio: "ignore" });
  exists = true;
} catch {}

if (exists) {
  execFileSync("gh", ["release", "upload", tag, ...assetPaths, "--repo", repo, "--clobber"], { stdio: "inherit" });
  execFileSync("gh", ["release", "edit", tag, "--repo", repo, "--title", title, "--notes-file", notesFile, "--latest"], { stdio: "inherit" });
} else {
  execFileSync("gh", ["release", "create", tag, ...assetPaths, "--repo", repo, "--title", title, "--notes-file", notesFile, "--latest"], { stdio: "inherit" });
}
console.log(`[publish] Successfully published ${repo} ${tag}!`);
