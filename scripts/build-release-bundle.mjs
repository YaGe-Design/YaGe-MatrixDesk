#!/usr/bin/env node
/**
 * Cross-platform portable release builder executed on GitHub Actions runners:
 *   --target macos-arm64 | linux-x64 | win-x64
 *   --version v1.1.0
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

function parseArg(flag, def = "") {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 && idx + 1 < process.argv.length ? process.argv[idx + 1] : def;
}

const target = parseArg("--target");
const version = parseArg("--version", "v1.1.0");
const electronVer = parseArg("--electron", "45.8.2");

if (!["macos-arm64", "linux-x64", "win-x64"].includes(target)) {
  throw new Error(`Unsupported --target=${target}`);
}

const FURY_VER = "0.11.1";
const FP_LINUX_VER = "158.0.8127.107";

const outBase = path.join(repoRoot, "dist-release", target);
const stageAsar = path.join(repoRoot, "dist-release", `stage-asar-${target}`);
const dlCache = path.join(repoRoot, "dist-release", "downloads");

fs.rmSync(outBase, { recursive: true, force: true });
fs.rmSync(stageAsar, { recursive: true, force: true });
fs.mkdirSync(outBase, { recursive: true });
fs.mkdirSync(dlCache, { recursive: true });

function run(cmd, args, opts = {}) {
  const needsShell = process.platform === "win32" && /\.(cmd|bat)$/i.test(cmd);
  console.log(`[build] >> ${cmd} ${args.join(" ")}`);
  execFileSync(cmd, args, { stdio: "inherit", shell: needsShell, ...opts });
}

function download(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 1000) {
    console.log(`[build] Cached: ${path.basename(dest)}`);
    return;
  }
  run("curl", ["-fSL", "--retry", "4", "--retry-delay", "3", "-o", dest, url]);
}

function sha256File(file) {
  const h = crypto.createHash("sha256");
  const fd = fs.openSync(file, "r");
  const buf = Buffer.allocUnsafe(8 * 1024 * 1024);
  try {
    let n;
    while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
      h.update(buf.subarray(0, n));
    }
  } finally {
    fs.closeSync(fd);
  }
  return h.digest("hex");
}

// 1. Run fingerprint consistency lint first
run("node", [path.join(repoRoot, "scripts", "ci-fingerprint-lint.cjs")]);

// 2. Prepare clean src + prod node_modules and pack app.asar
fs.cpSync(path.join(repoRoot, "src"), stageAsar, { recursive: true });
run(process.platform === "win32" ? "npm.cmd" : "npm", ["install", "--omit=dev", "--no-audit", "--no-fund"], { cwd: stageAsar });

const asarOutDir = path.join(repoRoot, "dist-release", `asar-${target}`);
fs.rmSync(asarOutDir, { recursive: true, force: true });
fs.mkdirSync(asarOutDir, { recursive: true });
const packedAsar = path.join(asarOutDir, "app.asar");
run(
  process.platform === "win32" ? "npx.cmd" : "npx",
  [
    "@electron/asar",
    "pack",
    stageAsar,
    packedAsar,
    "--unpack",
    "{**/node_modules/playwright-core/**/*,**/node_modules/ssh2/**/*,**/node_modules/asn1/**/*}"
  ],
  { cwd: repoRoot }
);
fs.rmSync(stageAsar, { recursive: true, force: true });

// Helper: copy clean media-saver extension (4 files only, ZERO config.json)
function copyCleanExtension(dataDir) {
  const dst = path.join(dataDir, "extensions", "matrixdesk-media-saver");
  fs.mkdirSync(dst, { recursive: true });
  for (const fn of ["manifest.json", "background.js", "popup.html", "popup.js"]) {
    fs.copyFileSync(path.join(repoRoot, "extensions", "matrixdesk-media-saver", fn), path.join(dst, fn));
  }
  return dst;
}

const artifactDir = path.join(repoRoot, "dist-release", "artifacts");
fs.mkdirSync(artifactDir, { recursive: true });

let smokeExe = "";
let smokeExt = "";
let bundleRoot = "";
let archivePath = "";

if (target === "macos-arm64") {
  bundleRoot = path.join(outBase, "YaGe-MatrixDesk-macOS-arm64");
  const dataDir = path.join(bundleRoot, "Data");
  fs.mkdirSync(dataDir, { recursive: true });

  // Download official Electron macOS arm64 prebuilt zip
  const electronZip = path.join(dlCache, `electron-v${electronVer}-darwin-arm64.zip`);
  download(`https://github.com/electron/electron/releases/download/v${electronVer}/electron-v${electronVer}-darwin-arm64.zip`, electronZip);
  const electronTmp = path.join(outBase, "_electron");
  fs.mkdirSync(electronTmp, { recursive: true });
  run("ditto", ["-xk", electronZip, electronTmp]);

  const appBundle = path.join(bundleRoot, "YaGe-MatrixDesk.app");
  fs.renameSync(path.join(electronTmp, "Electron.app"), appBundle);
  fs.rmSync(electronTmp, { recursive: true, force: true });

  // Rename binary & update Info.plist so macOS displays YaGe-MatrixDesk cleanly
  const macOsDir = path.join(appBundle, "Contents", "MacOS");
  const mainBin = path.join(macOsDir, "YaGe-MatrixDesk");
  fs.renameSync(path.join(macOsDir, "Electron"), mainBin);
  fs.chmodSync(mainBin, 0o755);

  const plistPath = path.join(appBundle, "Contents", "Info.plist");
  let plist = fs.readFileSync(plistPath, "utf8");
  plist = plist
    .replace(/(<key>CFBundleExecutable<\/key>\s*<string>)[^<]+(<\/string>)/, "$1YaGe-MatrixDesk$2")
    .replace(/(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]+(<\/string>)/, "$1电脑矩阵指纹工作台$2")
    .replace(/(<key>CFBundleName<\/key>\s*<string>)[^<]+(<\/string>)/, "$1电脑矩阵指纹工作台$2")
    .replace(/(<key>CFBundleIdentifier<\/key>\s*<string>)[^<]+(<\/string>)/, "$1dev.yagedesign.matrixdesk$2");
  fs.writeFileSync(plistPath, plist, "utf8");

  const resDir = path.join(appBundle, "Contents", "Resources");
  fs.rmSync(path.join(resDir, "default_app.asar"), { force: true });
  fs.copyFileSync(packedAsar, path.join(resDir, "app.asar"));
  if (fs.existsSync(packedAsar + ".unpacked")) {
    fs.cpSync(packedAsar + ".unpacked", path.join(resDir, "app.asar.unpacked"), { recursive: true });
  }

  // Place native bin/ & upstream notarized Fury.app OUTSIDE YaGe-MatrixDesk.app (macOS bundle compliance!)
  const outerBinDir = path.join(bundleRoot, "bin");
  fs.mkdirSync(outerBinDir, { recursive: true });
  const launcherBin = path.join(outerBinDir, "fury-launcher");
  run("clang", ["-O2", "-Wall", "-Wextra", "-arch", "arm64", path.join(repoRoot, "native", "fury-launcher-unix.c"), "-o", launcherBin]);
  fs.chmodSync(launcherBin, 0o755);

  const resBinDir = path.join(resDir, "bin");
  fs.mkdirSync(resBinDir, { recursive: true });
  fs.copyFileSync(path.join(repoRoot, "mcp", "matrixdesk-mcp.mjs"), path.join(resBinDir, "matrixdesk-mcp.mjs"));

  // Download yt-dlp_macos into outer bin/
  const ytDlpMac = path.join(outerBinDir, "yt-dlp");
  download("https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos", ytDlpMac);
  fs.chmodSync(ytDlpMac, 0o755);

  // Download upstream signed & notarized fury-core 158 (macos-arm64) into sibling kernel/ (preserves Apple notarization!)
  const kernelDir = path.join(bundleRoot, "kernel");
  const furyDir = path.join(kernelDir, "fury-core-158");
  fs.mkdirSync(furyDir, { recursive: true });
  fs.copyFileSync(path.join(repoRoot, "src", "kernel-config.json"), path.join(kernelDir, "kernel-config.json"));
  const furyTar = path.join(dlCache, `fury-core-${FURY_VER}-macos-arm64.tar.xz`);
  download(`https://github.com/furyteamtop/fury-antidetect-browser/releases/download/v${FURY_VER}/fury-core-${FURY_VER}-macos-arm64.tar.xz`, furyTar);
  run("tar", ["-xJf", furyTar, "-C", furyDir]);

  // Ad-hoc sign launcher + Electron frameworks/helpers bottom-up, then outer appBundle (Fury.app remains untouched!)
  run("xattr", ["-cr", appBundle]);
  run("codesign", ["--force", "--sign", "-", launcherBin]);
  const fwDir = path.join(appBundle, "Contents", "Frameworks");
  if (fs.existsSync(fwDir)) {
    for (const ent of fs.readdirSync(fwDir)) {
      const full = path.join(fwDir, ent);
      if (/\.(dylib|framework|app)$/i.test(ent)) {
        run("codesign", ["--force", "--sign", "-", full]);
      }
    }
  }
  run("codesign", ["--force", "--sign", "-", appBundle]);

  // Write portable config, launcher & guide
  fs.writeFileSync(path.join(bundleRoot, "matrixdesk.config.json"), JSON.stringify({ portable: true, dataRoot: "./Data" }, null, 2) + "\n", "utf8");
  const cmdFile = path.join(bundleRoot, "一键启动-苹果Mac电脑.command");
  fs.copyFileSync(path.join(repoRoot, "launcher", "一键启动-苹果Mac电脑.command"), cmdFile);
  fs.chmodSync(cmdFile, 0o755);
  fs.writeFileSync(
    path.join(bundleRoot, "必看-苹果Mac电脑3步上手说明.txt"),
    [
      "====================================================================",
      `🦆 鸭哥开源 · 电脑矩阵指纹工作台 ${version}（苹果 Mac M1/M2/M3/M4 专属版）`,
      "内置 1,000 套真实苹果 Apple Silicon Metal 硬件指纹 · Fury Core 158 C++ 内核级防关联",
      "开源广场：https://github.com/YaGe-Design",
      "软件主页：https://github.com/YaGe-Design/YaGe-MatrixDesk",
      "====================================================================",
      "",
      "【适用机型】Apple Silicon 苹果电脑（M1 / M2 / M3 / M4 / M5 全系列，macOS 12+）",
      "",
      "【3 步极速上手】",
      "第 1 步：将解压后的整个文件夹放到你常用的目录（例如 桌面 或 ~/Apps）。",
      "第 2 步：首次打开，请右键点击「一键启动-苹果Mac电脑.command」-> 点【打开】（自动解除 macOS 开源未付费证书隔离属性并启动软件）。",
      "        * 若终端提示权限，也可在终端执行：chmod +x 一键启动-苹果Mac电脑.command && ./一键启动-苹果Mac电脑.command",
      "        * 或直接解除隔离后双击打开 App：xattr -dr com.apple.quarantine ./YaGe-MatrixDesk.app",
      "第 3 步：在左侧【代理管理】填入你的独立代理 IP，点右上角【新建环境】，系统会从 1,000 套真机 Apple Metal 硬件池全库去重分配全新苹果设备指纹！",
      ""
    ].join("\n"),
    "utf8"
  );

  smokeExt = copyCleanExtension(dataDir);
  smokeExe = mainBin;
  archivePath = path.join(artifactDir, `YaGe-MatrixDesk-${version}-macOS-arm64.zip`);

  // Run REAL macOS Apple Silicon boot + live Fury 158 browser fingerprint smoke test!
  run("node", [path.join(repoRoot, "scripts", "ci-e2e-smoke.mjs"), "--exe", smokeExe, "--ext", smokeExt]);

  // Package with ditto to preserve all macOS permissions, symlinks, and bundle integrity
  run("ditto", ["-c", "-k", "--sequesterRsrc", "--keepParent", bundleRoot, archivePath]);
} else if (target === "linux-x64") {
  bundleRoot = path.join(outBase, "YaGe-MatrixDesk-Linux-x64");
  const appDir = path.join(bundleRoot, "App");
  const dataDir = path.join(bundleRoot, "Data");
  fs.mkdirSync(appDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });

  const electronZip = path.join(dlCache, `electron-v${electronVer}-linux-x64.zip`);
  download(`https://github.com/electron/electron/releases/download/v${electronVer}/electron-v${electronVer}-linux-x64.zip`, electronZip);
  run("unzip", ["-q", electronZip, "-d", appDir]);

  const mainBin = path.join(appDir, "yage-matrixdesk");
  fs.renameSync(path.join(appDir, "electron"), mainBin);
  fs.chmodSync(mainBin, 0o755);

  const resDir = path.join(appDir, "resources");
  fs.rmSync(path.join(resDir, "default_app.asar"), { force: true });
  fs.copyFileSync(packedAsar, path.join(resDir, "app.asar"));
  if (fs.existsSync(packedAsar + ".unpacked")) {
    fs.cpSync(packedAsar + ".unpacked", path.join(resDir, "app.asar.unpacked"), { recursive: true });
  }

  const binDir = path.join(resDir, "bin");
  fs.mkdirSync(binDir, { recursive: true });
  fs.copyFileSync(path.join(repoRoot, "mcp", "matrixdesk-mcp.mjs"), path.join(binDir, "matrixdesk-mcp.mjs"));
  const ytDlpLinux = path.join(binDir, "yt-dlp");
  download("https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux", ytDlpLinux);
  fs.chmodSync(ytDlpLinux, 0o755);

  // Download upstream adryfish/fingerprint-chromium 158.0.8127.107 Linux x64
  const kernelDir = path.join(resDir, "kernel");
  const fpDir = path.join(kernelDir, "fingerprint-chromium-158");
  fs.mkdirSync(fpDir, { recursive: true });
  fs.copyFileSync(path.join(repoRoot, "src", "kernel-config.json"), path.join(kernelDir, "kernel-config.json"));
  const fpTar = path.join(dlCache, `ungoogled-chromium-${FP_LINUX_VER}-1-x86_64_linux.tar.xz`);
  download(`https://github.com/adryfish/fingerprint-chromium/releases/download/${FP_LINUX_VER}/ungoogled-chromium-${FP_LINUX_VER}-1-x86_64_linux.tar.xz`, fpTar);
  run("tar", ["-xJf", fpTar, "-C", fpDir]);

  fs.writeFileSync(path.join(appDir, "matrixdesk.config.json"), JSON.stringify({ portable: true, dataRoot: "../Data" }, null, 2) + "\n", "utf8");
  const startSh = path.join(bundleRoot, "start-matrixdesk-linux.sh");
  fs.copyFileSync(path.join(repoRoot, "launcher", "start-matrixdesk-linux.sh"), startSh);
  fs.chmodSync(startSh, 0o755);
  fs.writeFileSync(
    path.join(bundleRoot, "必看-Linux电脑3步上手说明.txt"),
    [
      "====================================================================",
      `🦆 鸭哥开源 · 电脑矩阵指纹工作台 ${version}（Linux x86_64 专属绿色版）`,
      "内置 fingerprint-chromium 158 C++ 防关联内核 + 1,000 套 Linux 硬件指纹组合",
      "开源广场：https://github.com/YaGe-Design",
      "软件主页：https://github.com/YaGe-Design/YaGe-MatrixDesk",
      "====================================================================",
      "",
      "【适用系统】Ubuntu 22.04/24.04、Debian 12、Fedora 等 64 位 x86_64 Linux 桌面系统",
      "",
      "【3 步极速上手】",
      "第 1 步：解压 tar.gz：tar -xzf YaGe-MatrixDesk-v1.1.0-Linux-x64.tar.gz",
      "第 2 步：进入目录执行：./start-matrixdesk-linux.sh（脚本会自动检测 Ubuntu 24.04 AppArmor 沙箱策略）",
      "第 3 步：左侧【代理管理】添加代理，点右上角【新建环境】自动分配独立 Linux x64 硬件指纹与种子！",
      ""
    ].join("\n"),
    "utf8"
  );

  smokeExt = copyCleanExtension(dataDir);
  smokeExe = mainBin;
  archivePath = path.join(artifactDir, `YaGe-MatrixDesk-${version}-Linux-x64.tar.gz`);

  // Run REAL Ubuntu Linux boot + live fingerprint-chromium 158 browser test under xvfb-run!
  run("xvfb-run", ["-a", "--server-args=-screen 0 1920x1080x24", "node", path.join(repoRoot, "scripts", "ci-e2e-smoke.mjs"), "--exe", smokeExe, "--ext", smokeExt]);

  run("tar", ["-czf", archivePath, "-C", outBase, "YaGe-MatrixDesk-Linux-x64"]);
} else if (target === "win-x64") {
  bundleRoot = path.join(outBase, "YaGe-MatrixDesk-Win64");
  const appDir = path.join(bundleRoot, "App");
  const dataDir = path.join(bundleRoot, "Data");
  fs.mkdirSync(appDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });

  const electronZip = path.join(dlCache, `electron-v${electronVer}-win32-x64.zip`);
  download(`https://github.com/electron/electron/releases/download/v${electronVer}/electron-v${electronVer}-win32-x64.zip`, electronZip);
  run("7z", ["x", "-y", `-o${appDir}`, electronZip]);

  const mainBin = path.join(appDir, "MatrixDesk.exe");
  fs.renameSync(path.join(appDir, "electron.exe"), mainBin);

  const resDir = path.join(appDir, "resources");
  fs.rmSync(path.join(resDir, "default_app.asar"), { force: true });
  fs.copyFileSync(packedAsar, path.join(resDir, "app.asar"));
  if (fs.existsSync(packedAsar + ".unpacked")) {
    fs.cpSync(packedAsar + ".unpacked", path.join(resDir, "app.asar.unpacked"), { recursive: true });
  }

  const binDir = path.join(resDir, "bin");
  fs.mkdirSync(binDir, { recursive: true });
  // Compile static Windows fury-launcher.exe (zero external MinGW DLL dependencies!)
  const launcherWin = path.join(binDir, "fury-launcher.exe");
  const gccCand = [
    "C:\\msys64\\ucrt64\\bin\\gcc.exe",
    "C:\\msys64\\mingw64\\bin\\gcc.exe",
    "gcc"
  ].find((c) => c === "gcc" || fs.existsSync(c));
  run(gccCand, ["-O2", "-Wall", "-municode", "-static", path.join(repoRoot, "native", "fury-launcher-win.c"), "-o", launcherWin]);
  fs.copyFileSync(path.join(repoRoot, "mcp", "matrixdesk-mcp.mjs"), path.join(binDir, "matrixdesk-mcp.mjs"));
  download("https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe", path.join(binDir, "yt-dlp.exe"));

  // Download latest upstream fury-core 0.11.1 windows-x64 and extract safely via 2-step 7z (avoids MSYS tar drive-colon bug)
  const kernelDir = path.join(resDir, "kernel");
  const furyDir = path.join(kernelDir, "fury-core-158");
  fs.mkdirSync(furyDir, { recursive: true });
  fs.copyFileSync(path.join(repoRoot, "src", "kernel-config.json"), path.join(kernelDir, "kernel-config.json"));
  const furyTarXz = path.join(dlCache, `fury-core-${FURY_VER}-windows-x64.tar.xz`);
  download(`https://github.com/furyteamtop/fury-antidetect-browser/releases/download/v${FURY_VER}/fury-core-${FURY_VER}-windows-x64.tar.xz`, furyTarXz);
  const tarStage = path.join(outBase, "_tar_stage");
  fs.rmSync(tarStage, { recursive: true, force: true });
  fs.mkdirSync(tarStage, { recursive: true });
  run("7z", ["x", "-y", `-o${tarStage}`, furyTarXz]);
  const innerTar = fs.readdirSync(tarStage).find((f) => f.endsWith(".tar"));
  if (!innerTar) throw new Error("Expected inner .tar after 7z decompression of .tar.xz");
  run("7z", ["x", "-y", `-o${furyDir}`, path.join(tarStage, innerTar)]);
  fs.rmSync(tarStage, { recursive: true, force: true });

  fs.writeFileSync(path.join(appDir, "matrixdesk.config.json"), JSON.stringify({ portable: true, dataRoot: "../Data" }, null, 2) + "\n", "utf8");
  fs.copyFileSync(path.join(repoRoot, "launcher", "启动矩阵指纹工作台.bat"), path.join(bundleRoot, "启动电脑矩阵指纹工作台.bat"));
  fs.writeFileSync(
    path.join(bundleRoot, "必看-鸭哥粉丝3步上手说明.txt"),
    [
      "====================================================================",
      `🦆 鸭哥开源 · 电脑矩阵指纹工作台 ${version}（Windows 64位免安装绿色版）`,
      "内置 1,000 套真实 Windows 硬件指纹 · Fury Core 158 C++ 内核级防关联",
      "开源广场：https://github.com/YaGe-Design",
      "软件主页：https://github.com/YaGe-Design/YaGe-MatrixDesk",
      "====================================================================",
      "",
      "【3 步极速上手】",
      "第 1 步：完整解压到非 C 盘目录（例如 D:\\YaGe-MatrixDesk-Win64），全部账号数据默认存在当前 Data 目录，零占 C 盘。",
      "第 2 步：双击「启动电脑矩阵指纹工作台.bat」（首次若弹出蓝屏保护提示，点【更多信息】->【仍要运行】）。",
      "第 3 步：左侧【代理管理】填入独立代理 IP，点右上角【新建环境】自动从 1,000 套真机指纹库全库去重分配全新电脑！",
      ""
    ].join("\r\n"),
    "utf8"
  );

  smokeExt = copyCleanExtension(dataDir);
  smokeExe = mainBin;
  archivePath = path.join(artifactDir, `YaGe-MatrixDesk-${version}-Win64-Portable.zip`);

  // Run REAL Windows boot + live Fury 158 browser fingerprint smoke test!
  run("node", [path.join(repoRoot, "scripts", "ci-e2e-smoke.mjs"), "--exe", smokeExe, "--ext", smokeExt]);

  run("7z", ["a", "-tzip", "-mx=5", "-mmt=on", "-bso0", "-bsp0", archivePath, bundleRoot]);
}

const sz = fs.statSync(archivePath).size;
const sha = sha256File(archivePath);
fs.writeFileSync(archivePath + ".sha256", `${sha}  ${path.basename(archivePath)}\n`, "utf8");
console.log(`[DONE] ${path.basename(archivePath)} | ${(sz / 1024 / 1024).toFixed(2)} MB | SHA256=${sha}`);
