"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const IS_WIN = process.platform === "win32";
const IS_MAC = process.platform === "darwin";
const IS_LINUX = process.platform === "linux";

function normPathKey(p) {
  const r = path.resolve(String(p || ""));
  return IS_WIN ? r.toLowerCase() : r;
}

function isExecutableFile(p) {
  if (!p) return false;
  try {
    const st = fs.statSync(p);
    if (!st.isFile()) return false;
    if (!IS_WIN) {
      fs.accessSync(p, fs.constants.X_OK);
    }
    return true;
  } catch {
    return false;
  }
}

function tryMakeWritableDir(dir) {
  if (!dir) return "";
  try {
    const root = path.parse(dir).root;
    if (root && !fs.existsSync(root)) return "";
    fs.mkdirSync(dir, { recursive: true });
    fs.accessSync(dir, fs.constants.W_OK);
    return dir;
  } catch {
    return "";
  }
}

/**
 * Resolve the outer portable container directory next to the app binary/bundle.
 * - Windows: `<root>/App/MatrixDesk.exe` -> `<root>` (or `exeDir`)
 * - macOS: `<root>/YaGe-MatrixDesk.app/Contents/MacOS/...` -> `<root>` (never inside `.app` or AppTranslocation!)
 * - Linux: `process.env.APPIMAGE` dir or `<root>/App/matrixdesk` -> `<root>`
 */
function resolveMacBundleInfo(execPath) {
  const exe = path.resolve(execPath || process.execPath);
  const m = exe.match(/^(.+?\.app)[\\/]Contents[\\/]MacOS[\\/]/i);
  if (!m) return { inAppBundle: false, appBundlePath: "", containerDir: path.dirname(exe), translocated: false, inApplications: false };
  const appBundlePath = m[1];
  const containerDir = path.dirname(appBundlePath);
  const translocated = appBundlePath.includes("/AppTranslocation/");
  const homeApps = path.join(os.homedir(), "Applications");
  const inApplications = appBundlePath.startsWith("/Applications/") || appBundlePath.startsWith(homeApps + path.sep);
  return { inAppBundle: true, appBundlePath, containerDir, translocated, inApplications };
}

function resolvePortableConfigCandidates(execPath) {
  const exeDir = path.dirname(execPath || process.execPath);
  const list = [];
  if (IS_MAC) {
    const info = resolveMacBundleInfo(execPath);
    if (info.inAppBundle && !info.translocated) {
      list.push(path.join(info.containerDir, "matrixdesk.config.json"));
    }
    if (process.resourcesPath) {
      list.push(path.join(process.resourcesPath, "matrixdesk.config.json"));
    }
  } else if (IS_LINUX) {
    if (process.env.APPIMAGE) {
      list.push(path.join(path.dirname(process.env.APPIMAGE), "matrixdesk.config.json"));
    }
    list.push(path.join(exeDir, "matrixdesk.config.json"));
    list.push(path.resolve(exeDir, "..", "matrixdesk.config.json"));
  } else {
    list.push(path.join(exeDir, "matrixdesk.config.json"));
  }
  return list;
}

function resolvePortableDataDir(execPath, cfg) {
  const exeDir = path.dirname(execPath || process.execPath);
  if (IS_MAC) {
    const info = resolveMacBundleInfo(execPath);
    if (cfg && cfg.dataRoot && String(cfg.dataRoot).trim()) {
      const raw = String(cfg.dataRoot).trim();
      const baseDir = info.inAppBundle ? info.containerDir : exeDir;
      const p = path.isAbsolute(raw) ? raw : path.resolve(baseDir, raw);
      if ((!info.inAppBundle || !p.startsWith(info.appBundlePath + path.sep)) && !info.translocated) {
        const w = tryMakeWritableDir(p);
        if (w) return w;
      }
    }
    if (info.inAppBundle && !info.translocated && !info.inApplications) {
      const siblingData = path.join(info.containerDir, "Data");
      if (fs.existsSync(siblingData)) {
        const w = tryMakeWritableDir(siblingData);
        if (w) return w;
      }
    }
    return "";
  }

  if (IS_LINUX) {
    if (process.env.APPIMAGE) {
      const appImgData = path.join(path.dirname(process.env.APPIMAGE), "Data");
      if (fs.existsSync(appImgData)) {
        const w = tryMakeWritableDir(appImgData);
        if (w) return w;
      }
    }
    if (cfg && cfg.dataRoot && String(cfg.dataRoot).trim()) {
      const raw = String(cfg.dataRoot).trim();
      const p = path.isAbsolute(raw) ? raw : path.resolve(exeDir, raw);
      const w = tryMakeWritableDir(p);
      if (w) return w;
    }
    for (const cand of [path.resolve(exeDir, "..", "Data"), path.join(exeDir, "Data")]) {
      if (fs.existsSync(cand)) {
        const w = tryMakeWritableDir(cand);
        if (w) return w;
      }
    }
    return "";
  }

  // Windows
  if (cfg && cfg.dataRoot && String(cfg.dataRoot).trim()) {
    const raw = String(cfg.dataRoot).trim();
    const p = path.isAbsolute(raw) ? raw : path.resolve(exeDir, raw);
    const w = tryMakeWritableDir(p);
    if (w) return w;
  }
  const winPortable = path.resolve(exeDir, "..", "Data");
  if (fs.existsSync(winPortable)) {
    const w = tryMakeWritableDir(winPortable);
    if (w) return w;
  }
  return "";
}

function getKernelRoots(resourcesPath, execPath) {
  const roots = [
    String(process.env.MATRIXDESK_KERNEL_DIR || "").trim()
  ];
  if (IS_MAC) {
    const info = resolveMacBundleInfo(execPath);
    if (info.inAppBundle && !info.translocated) {
      roots.push(path.join(info.containerDir, "kernel"));
    }
    if (resourcesPath) roots.push(path.join(resourcesPath, "kernel"));
  } else {
    if (resourcesPath) roots.push(path.join(resourcesPath, "kernel"));
    roots.push(path.join(path.dirname(execPath || process.execPath), "resources", "kernel"));
  }
  const out = [];
  const seen = new Set();
  for (const r of roots) {
    if (!r) continue;
    const norm = path.resolve(r);
    const key = normPathKey(norm);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(norm);
  }
  return out;
}

function findFuryLauncherBinary(resourcesPath, execPath, baseDir) {
  const binNames = IS_WIN ? ["fury-launcher.exe"] : ["fury-launcher", "fury-launcher-mac"];
  const dirs = [];
  if (IS_MAC) {
    const info = resolveMacBundleInfo(execPath);
    if (info.inAppBundle && !info.translocated) {
      dirs.push(path.join(info.containerDir, "bin"));
    }
  }
  if (resourcesPath) dirs.push(path.join(resourcesPath, "bin"));
  if (!IS_MAC) dirs.push(path.join(path.dirname(execPath || process.execPath), "resources", "bin"));
  if (baseDir) dirs.push(path.join(baseDir, "..", "..", "resources", "bin"));
  for (const d of dirs) {
    for (const n of binNames) {
      const c = path.join(d, n);
      if (isExecutableFile(c)) return c;
    }
  }
  return "";
}

function findMacAppExecutable(dir, depth = 0) {
  if (depth > 2 || !dir || !fs.existsSync(dir)) return "";
  let entries = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return "";
  }
  // Prefer Fury.app first, then Chromium/Chrome .app bundles
  const apps = entries.filter((e) => e.isDirectory() && /\.app$/i.test(e.name));
  apps.sort((a, b) => (/fury/i.test(b.name) ? 1 : 0) - (/fury/i.test(a.name) ? 1 : 0));
  for (const appEnt of apps) {
    const macOsDir = path.join(dir, appEnt.name, "Contents", "MacOS");
    if (!fs.existsSync(macOsDir)) continue;
    const baseName = appEnt.name.replace(/\.app$/i, "");
    const preferred = [
      path.join(macOsDir, baseName),
      path.join(macOsDir, "Fury"),
      path.join(macOsDir, "Chromium"),
      path.join(macOsDir, "Google Chrome")
    ];
    for (const p of preferred) {
      if (isExecutableFile(p)) return p;
    }
    try {
      for (const f of fs.readdirSync(macOsDir)) {
        const p = path.join(macOsDir, f);
        if (isExecutableFile(p)) return p;
      }
    } catch {}
  }
  if (depth < 2) {
    for (const ent of entries) {
      if (ent.isDirectory() && !/\.app$/i.test(ent.name)) {
        const hit = findMacAppExecutable(path.join(dir, ent.name), depth + 1);
        if (hit) return hit;
      }
    }
  }
  return "";
}

function findKernelExecutableInDir(baseDir) {
  if (!baseDir || !fs.existsSync(baseDir)) return "";
  if (IS_WIN) {
    const directCands = [
      path.join(baseDir, "Fury", "chrome.exe"),
      path.join(baseDir, "chrome.exe")
    ];
    for (const c of directCands) {
      if (fs.existsSync(c)) return c;
    }
    try {
      for (const sub of fs.readdirSync(baseDir, { withFileTypes: true })) {
        if (!sub.isDirectory()) continue;
        const nested = path.join(baseDir, sub.name, "chrome.exe");
        if (fs.existsSync(nested)) return nested;
      }
    } catch {}
    return "";
  }

  if (IS_MAC) {
    const appHit = findMacAppExecutable(baseDir, 0);
    if (appHit) return appHit;
    const rawCands = [
      path.join(baseDir, "Fury", "Fury"),
      path.join(baseDir, "Fury", "chrome"),
      path.join(baseDir, "chrome")
    ];
    for (const c of rawCands) {
      if (isExecutableFile(c)) return c;
    }
    return "";
  }

  // Linux
  const linuxDirect = [
    path.join(baseDir, "Fury", "chrome"),
    path.join(baseDir, "chrome"),
    path.join(baseDir, "chromium"),
    path.join(baseDir, "chrome-wrapper")
  ];
  for (const c of linuxDirect) {
    if (isExecutableFile(c)) return c;
  }
  try {
    for (const sub of fs.readdirSync(baseDir, { withFileTypes: true })) {
      if (!sub.isDirectory()) continue;
      for (const name of ["chrome", "chromium"]) {
        const nested = path.join(baseDir, sub.name, name);
        if (isExecutableFile(nested)) return nested;
      }
    }
  } catch {}
  return "";
}

function isFuryKernelPath(exe) {
  const s = String(exe || "");
  if (!s) return false;
  return /(fury-core|[\\/]fury(?:\.app[\\/]Contents[\\/]MacOS)?[\\/](?:chrome(?:\.exe)?|fury)$)/i.test(s);
}

function isFingerprintKernelPath(exe) {
  const s = String(exe || "");
  if (!s) return false;
  return /(fingerprint-chromium|ungoogled-chromium)/i.test(s);
}

function readMacAppBundleVersion(exePath) {
  try {
    const m = String(exePath || "").match(/^(.+?\.app)[\\/]Contents[\\/]MacOS[\\/]/i);
    if (!m) return "";
    const plist = path.join(m[1], "Contents", "Info.plist");
    if (fs.existsSync(plist)) {
      const txt = fs.readFileSync(plist, "utf8");
      const vm = txt.match(/<key>CFBundleShortVersionString<\/key>\s*<string>\s*(\d{2,3}\.\d+\.\d+\.\d+)\s*<\/string>/i);
      if (vm) return vm[1];
    }
    const fwVersions = path.join(m[1], "Contents", "Frameworks");
    if (fs.existsSync(fwVersions)) {
      for (const fw of fs.readdirSync(fwVersions)) {
        const vDir = path.join(fwVersions, fw, "Versions");
        if (!fs.existsSync(vDir)) continue;
        for (const ent of fs.readdirSync(vDir)) {
          if (/^\d{2,3}\.\d+\.\d+\.\d+$/.test(ent)) return ent;
        }
      }
    }
  } catch {}
  return "";
}

function listSystemBrowserFallbacks(resourcesPath, execPath) {
  const exeResources = path.join(path.dirname(execPath || process.execPath), "resources");
  if (IS_WIN) {
    const tigerRoot = path.join(process.env.APPDATA || "", "@tigerai", "client", "tigerai_cwd", "kernel", "chrome");
    return [
      path.join(tigerRoot, "151", "TigerBrowser.exe"),
      path.join(tigerRoot, "150", "TigerBrowser.exe"),
      path.join(tigerRoot, "149", "TigerBrowser.exe"),
      path.join(resourcesPath || "", "ms-playwright", "chromium-1248", "chrome-win64", "chrome.exe"),
      path.join(exeResources, "ms-playwright", "chromium-1248", "chrome-win64", "chrome.exe"),
      "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe"
    ];
  }
  if (IS_MAC) {
    return [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Chromium.app/Contents/MacOS/Chromium",
      path.join(os.homedir(), "Applications", "Google Chrome.app", "Contents", "MacOS", "Google Chrome")
    ];
  }
  return [
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser"
  ];
}

function closeProfileProcessesPosix(userDataDir, force = false) {
  if (!userDataDir) return 0;
  const targetArg = `--user-data-dir=${userDataDir}`;
  let out = "";
  try {
    out = execFileSync("ps", ["-eww", "-o", "pid=,args="], { encoding: "utf8", timeout: 8000, maxBuffer: 8 * 1024 * 1024 });
  } catch {
    return 0;
  }
  const browserRe = /(chrome|chromium|google chrome|fury|fury-launcher)/i;
  const helperRe = /--type=(renderer|gpu-process|utility|zygote|crashpad-handler)/i;
  const pids = [];
  for (const line of String(out || "").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const sp = trimmed.indexOf(" ");
    if (sp <= 0) continue;
    const pid = Number(trimmed.slice(0, sp).trim());
    const cmd = trimmed.slice(sp + 1);
    if (!Number.isInteger(pid) || pid <= 1 || pid === process.pid) continue;
    if (!browserRe.test(cmd)) continue;
    const idx = cmd.indexOf(targetArg);
    if (idx === -1) continue;
    const after = cmd[idx + targetArg.length];
    if (after !== undefined && after !== " " && after !== "\t") continue;
    if (!force && helperRe.test(cmd)) continue;
    pids.push(pid);
  }
  let signaled = 0;
  const sig = force ? "SIGKILL" : "SIGTERM";
  for (const pid of pids) {
    try {
      process.kill(pid, sig);
      signaled += 1;
    } catch {}
  }
  return signaled;
}

function findExecutableCrossPlatform(names, extraPaths = []) {
  for (const p of extraPaths) {
    if (isExecutableFile(p)) return p;
  }
  const searchDirs = String(process.env.PATH || "").split(path.delimiter).filter(Boolean);
  if (IS_MAC) {
    for (const d of ["/opt/homebrew/bin", "/usr/local/bin", "/usr/bin"]) {
      if (!searchDirs.includes(d)) searchDirs.push(d);
    }
  } else if (IS_LINUX) {
    for (const d of ["/usr/local/bin", "/usr/bin", path.join(os.homedir(), ".local", "bin")]) {
      if (!searchDirs.includes(d)) searchDirs.push(d);
    }
  }
  for (const dir of searchDirs) {
    for (const n of names) {
      const full = path.join(dir, n);
      if (isExecutableFile(full)) return full;
    }
  }
  return "";
}

function resolveUserDownloadsCrossPlatform(fallbackDir = "") {
  const candidates = [];
  if (IS_WIN) {
    try {
      const regVal = execFileSync(
        "powershell.exe",
        ["-NoProfile", "-NonInteractive", "-Command", "(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders' -EA SilentlyContinue).'{374DE290-123F-4565-9164-39C4925E467B}'"],
        { encoding: "utf8", timeout: 4000, windowsHide: true }
      ).trim();
      if (regVal) {
        const expanded = regVal.replace(/%([^%]+)%/g, (_, k) => process.env[k] || "");
        if (expanded) candidates.push(expanded);
      }
    } catch {}
  } else if (IS_LINUX) {
    try {
      const xdg = execFileSync("xdg-user-dir", ["DOWNLOAD"], { encoding: "utf8", timeout: 2500 }).trim();
      if (xdg && path.isAbsolute(xdg)) candidates.push(xdg);
    } catch {}
  }
  candidates.push(path.join(os.homedir(), "Downloads"), fallbackDir);
  for (const c of candidates) {
    const w = tryMakeWritableDir(c);
    if (w) return w;
  }
  const fb = fallbackDir || path.join(os.tmpdir(), "MatrixDesk_Downloads");
  fs.mkdirSync(fb, { recursive: true });
  return fb;
}

function defaultHostOsTag() {
  if (IS_MAC) return "macos";
  if (IS_LINUX) return "linux";
  return "windows";
}

module.exports = {
  IS_WIN,
  IS_MAC,
  IS_LINUX,
  normPathKey,
  isExecutableFile,
  tryMakeWritableDir,
  resolveMacBundleInfo,
  resolvePortableConfigCandidates,
  resolvePortableDataDir,
  getKernelRoots,
  findFuryLauncherBinary,
  findKernelExecutableInDir,
  isFuryKernelPath,
  isFingerprintKernelPath,
  readMacAppBundleVersion,
  listSystemBrowserFallbacks,
  closeProfileProcessesPosix,
  findExecutableCrossPlatform,
  resolveUserDownloadsCrossPlatform,
  defaultHostOsTag
};
