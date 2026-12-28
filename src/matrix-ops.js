"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const { withPageCdp } = require("./fury-ai-engine.js");

function readManifestInfo(dirPath) {
  const norm = path.resolve(String(dirPath || "").trim());
  const mfPath = path.join(norm, "manifest.json");
  if (!fs.existsSync(mfPath)) {
    throw new Error("所选文件夹下未找到 manifest.json（请选择已解压的 Chrome 扩展目录）");
  }
  const raw = JSON.parse(fs.readFileSync(mfPath, "utf8"));
  let name = String(raw.name || path.basename(norm));
  if (/^__MSG_/.test(name)) {
    // Try resolving _locales/en or zh_CN messages.json
    const key = name.replace(/^__MSG_|__$/g, "");
    for (const loc of ["zh_CN", "en", "en_US"]) {
      const mp = path.join(norm, "_locales", loc, "messages.json");
      if (fs.existsSync(mp)) {
        try {
          const mj = JSON.parse(fs.readFileSync(mp, "utf8"));
          if (mj[key]?.message) { name = String(mj[key].message); break; }
        } catch {}
      }
    }
    if (/^__MSG_/.test(name)) name = path.basename(norm);
  }
  return {
    name,
    version: String(raw.version || "1.0.0"),
    description: String(raw.description || "").replace(/^__MSG_.*__$/, ""),
    manifestVersion: Number(raw.manifest_version) || 3,
    path: norm
  };
}

function listRegisteredExtensions(repo) {
  const raw = repo.getSettings().extensions;
  let arr = [];
  if (Array.isArray(raw)) arr = raw;
  else if (typeof raw === "string" && raw.trim()) {
    try { arr = JSON.parse(raw); } catch { arr = []; }
  }
  return arr
    .filter((x) => x && x.id && x.path)
    .map((x) => ({ ...x, exists: fs.existsSync(path.join(x.path, "manifest.json")) }));
}

function saveRegisteredExtensions(repo, list) {
  repo.setSettings({ extensions: JSON.stringify(list) });
  return list;
}

function addExtensionDir(repo, dirPath) {
  const info = readManifestInfo(dirPath);
  const list = listRegisteredExtensions(repo);
  const existing = list.find((x) => path.resolve(x.path).toLowerCase() === info.path.toLowerCase());
  if (existing) {
    existing.name = info.name;
    existing.version = info.version;
    existing.description = info.description;
    existing.manifestVersion = info.manifestVersion;
    saveRegisteredExtensions(repo, list);
    return { item: existing, list: listRegisteredExtensions(repo) };
  }
  const item = {
    id: "ext-" + crypto.randomBytes(4).toString("hex"),
    ...info,
    addedAt: new Date().toISOString()
  };
  list.push(item);
  saveRegisteredExtensions(repo, list);
  return { item, list: listRegisteredExtensions(repo) };
}

function removeExtension(repo, extId) {
  const list = listRegisteredExtensions(repo).filter((x) => x.id !== extId);
  saveRegisteredExtensions(repo, list);
  return listRegisteredExtensions(repo);
}

function resolveExtensionPathsForEnv(repo, fp) {
  const mounted = Array.isArray(fp?.extensions) ? fp.extensions : [];
  if (!mounted.length) return [];
  const reg = listRegisteredExtensions(repo);
  const byId = new Map(reg.map((x) => [x.id, x]));
  const dirs = [];
  const seen = new Set();
  for (const item of mounted) {
    const s = String(item || "").trim();
    if (!s) continue;
    const rec = byId.get(s);
    const p = rec ? rec.path : s;
    if (p && fs.existsSync(path.join(p, "manifest.json"))) {
      const norm = path.resolve(p);
      if (!seen.has(norm.toLowerCase())) {
        seen.add(norm.toLowerCase());
        dirs.push(norm);
      }
    }
  }
  return dirs;
}

function bulkUpdateEnvExtensions(repo, ids, extIds, mode = "add") {
  const targetIds = Array.isArray(ids) ? ids : [];
  const modList = Array.isArray(extIds) ? extIds.map(String).filter(Boolean) : [];
  let updated = 0;
  for (const id of targetIds) {
    const env = repo.getEnv(id);
    if (!env) continue;
    const fp = { ...(env.fingerprint || {}) };
    const cur = new Set(Array.isArray(fp.extensions) ? fp.extensions.map(String) : []);
    if (mode === "set") {
      fp.extensions = [...new Set(modList)];
    } else if (mode === "remove") {
      for (const x of modList) cur.delete(x);
      fp.extensions = [...cur];
    } else {
      for (const x of modList) cur.add(x);
      fp.extensions = [...cur];
    }
    repo.updateEnv(id, { fingerprint: fp });
    updated += 1;
  }
  return { ok: true, updated };
}

function listAvailableKernels({ resourcesPath, execPath, kernelVersionInfo, isFuryKernel, isFingerprintKernel }) {
  const out = [];
  const seen = new Set();
  const add = (exe, labelPrefix) => {
    if (!exe) return;
    const norm = path.resolve(exe);
    if (seen.has(norm.toLowerCase()) || !fs.existsSync(norm)) return;
    seen.add(norm.toLowerCase());
    const kv = kernelVersionInfo(norm);
    const kind = isFuryKernel(norm) ? "fury" : isFingerprintKernel(norm) ? "fingerprint-chromium" : "pure-hardware";
    out.push({
      exe: norm,
      major: kv.major,
      full: kv.full,
      kind,
      label: `${labelPrefix} (${kv.full})`
    });
  };
  const roots = [
    path.join(resourcesPath || "", "kernel"),
    path.join(path.dirname(execPath || ""), "resources", "kernel")
  ].filter(Boolean);
  for (const r of roots) {
    if (!fs.existsSync(r)) continue;
    for (const d of fs.readdirSync(r, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      const base = path.join(r, d.name);
      const cands = [path.join(base, "Fury", "chrome.exe"), path.join(base, "chrome.exe")];
      let hit = cands.find((c) => fs.existsSync(c));
      if (!hit) {
        try {
          for (const sub of fs.readdirSync(base, { withFileTypes: true })) {
            if (sub.isDirectory()) {
              const nested = path.join(base, sub.name, "chrome.exe");
              if (fs.existsSync(nested)) { hit = nested; break; }
            }
          }
        } catch {}
      }
      if (hit) {
        add(hit, isFuryKernel(hit) ? "Fury 158（推荐·C++ 1000套画像）" : `fingerprint-chromium ${d.name}`);
      }
    }
  }
  const tigerRoot = path.join(process.env.APPDATA || "", "@tigerai", "client", "tigerai_cwd", "kernel", "chrome");
  for (const v of ["151", "150", "149"]) {
    add(path.join(tigerRoot, v, "TigerBrowser.exe"), `TigerBrowser ${v}（真机硬件模式）`);
  }
  out.sort((a, b) => Number(b.major) - Number(a.major));
  return out;
}

function normalizePlatformForCollision(env) {
  const p = String(env.platform || "").toLowerCase();
  const urls = Array.isArray(env.startUrls) ? env.startUrls.join(" ") : String(env.startUrls || "");
  const name = String(env.name || "");
  if (p === "tiktok" || /tiktok\.com/i.test(urls) || /^tk[-_ ]?\d/i.test(name)) return "tiktok";
  if (p === "instagram" || /instagram\.com/i.test(urls) || /ins/i.test(name)) return "instagram";
  if (p === "facebook" || /facebook\.com/i.test(urls) || /^fb[-_ ]/i.test(name)) return "facebook";
  if (p === "x" || p === "twitter" || /(x|twitter)\.com/i.test(urls) || /^x[-_ ]/i.test(name)) return "x";
  if (p === "whatsapp" || /whatsapp/i.test(name)) return "whatsapp";
  if (p === "google" || /google|gmail|youtube/i.test(urls)) return "google";
  return p && p !== "win32" ? p : "general";
}

function computeIpCollisions(repo, isRunningFn) {
  const envs = repo.listEnvs({});
  const proxies = repo.listProxies();
  const proxyById = new Map(proxies.map((p) => [p.id, p]));
  const groups = new Map();

  for (const env of envs) {
    const proxy = env.proxyId ? proxyById.get(env.proxyId) : null;
    const ip = String(proxy?.lastIp || env.fingerprint?.expectedExitIp || "").trim();
    if (!ip) continue;
    const plat = normalizePlatformForCollision(env);
    const key = `${plat}::${ip}`;
    if (!groups.has(key)) groups.set(key, { ip, platform: plat, envs: [] });
    groups.get(key).envs.push({
      id: env.id,
      shortId: env.shortId,
      name: env.name,
      running: Boolean(isRunningFn && isRunningFn(env.id))
    });
  }

  const collisions = [];
  const byEnvId = {};
  for (const g of groups.values()) {
    if (g.envs.length < 2) continue;
    collisions.push({ ip: g.ip, platform: g.platform, count: g.envs.length, envs: g.envs });
    for (const item of g.envs) {
      byEnvId[item.id] = {
        ip: g.ip,
        platform: g.platform,
        count: g.envs.length,
        peers: g.envs.filter((x) => x.id !== item.id).map((x) => x.name)
      };
    }
  }
  collisions.sort((a, b) => b.count - a.count);
  return { totalCollisions: collisions.length, affectedEnvs: Object.keys(byEnvId).length, collisions, byEnvId };
}

async function exportCookiesForEnvs(repo, ids, getRuntimeFn, parseCookiesFn) {
  const targetIds = Array.isArray(ids) && ids.length ? ids : repo.listEnvs({}).map((e) => e.id);
  const items = [];
  for (const rawId of targetIds) {
    const env = repo.getEnv(rawId) || repo.listEnvs({}).find((e) => e.shortId === rawId || e.name === rawId);
    if (!env) continue;
    const rt = getRuntimeFn ? getRuntimeFn(env.id) : null;
    let cookies = [];
    let source = "saved";
    if (rt?.cdpPort) {
      try {
        const live = await withPageCdp(rt.cdpPort, {}, async (cdp) => {
          const r = await cdp.send("Network.getAllCookies", {}, 10000);
          return r?.cookies || [];
        });
        cookies = live;
        source = "live-cdp";
      } catch {
        cookies = parseCookiesFn ? parseCookiesFn(env.cookie || "", "") : [];
      }
    } else if (env.cookie) {
      try {
        const parsed = JSON.parse(env.cookie);
        if (Array.isArray(parsed)) cookies = parsed;
        else cookies = parseCookiesFn ? parseCookiesFn(env.cookie, "") : [];
      } catch {
        cookies = parseCookiesFn ? parseCookiesFn(env.cookie, "") : [];
      }
    }
    items.push({
      envId: env.id,
      shortId: env.shortId,
      name: env.name,
      platform: env.platform || "",
      source,
      count: cookies.length,
      cookies
    });
  }
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    totalEnvs: items.length,
    totalCookies: items.reduce((acc, x) => acc + x.count, 0),
    items
  };
}

async function importCookiesPayload(repo, payload, targetIds, getRuntimeFn) {
  const allEnvs = repo.listEnvs({});
  const findTarget = (key) => {
    const k = String(key || "").trim();
    if (!k) return null;
    return allEnvs.find((e) => e.id === k || e.shortId === k || e.name === k) || null;
  };

  const jobs = [];
  if (payload && Array.isArray(payload.items)) {
    // Batch multi-env bundle: match each entry by envId / shortId / name
    for (const item of payload.items) {
      const env = findTarget(item.envId) || findTarget(item.shortId) || findTarget(item.name);
      if (env && Array.isArray(item.cookies)) {
        jobs.push({ env, cookies: item.cookies });
      }
    }
  } else if (Array.isArray(payload)) {
    // Flat cookie array: apply to every selected targetId
    const tList = Array.isArray(targetIds) ? targetIds : [];
    for (const tid of tList) {
      const env = findTarget(tid);
      if (env) jobs.push({ env, cookies: payload });
    }
  } else {
    throw new Error("无法识别的 Cookie JSON 格式（支持批量导出包 { items: [...] } 或标准 Cookie 数组 [...]）");
  }

  let updated = 0;
  let liveInjected = 0;
  for (const job of jobs) {
    repo.updateEnv(job.env.id, { cookie: JSON.stringify(job.cookies) });
    updated += 1;
    const rt = getRuntimeFn ? getRuntimeFn(job.env.id) : null;
    if (rt?.cdpPort && job.cookies.length) {
      try {
        await withPageCdp(rt.cdpPort, {}, async (cdp) => {
          const mapped = job.cookies
            .filter((c) => c && c.name && c.domain)
            .map((c) => {
              const o = {
                name: String(c.name),
                value: String(c.value ?? ""),
                domain: String(c.domain),
                path: String(c.path || "/"),
                secure: Boolean(c.secure),
                httpOnly: Boolean(c.httpOnly)
              };
              if (c.sameSite && ["Strict", "Lax", "None"].includes(c.sameSite)) o.sameSite = c.sameSite;
              if (typeof c.expires === "number" && c.expires > 0) o.expires = c.expires;
              else if (typeof c.expirationDate === "number" && c.expirationDate > 0) o.expires = c.expirationDate;
              return o;
            });
          if (mapped.length) await cdp.send("Network.setCookies", { cookies: mapped }, 12000);
        });
        liveInjected += 1;
      } catch {}
    }
  }
  return { ok: true, updated, liveInjected };
}

function buildMcpConfigSnippet(resourcesPath, apiPort, apiToken) {
  const mcpPath = path.join(resourcesPath || "", "bin", "matrixdesk-mcp.mjs");
  return {
    mcpScriptPath: mcpPath,
    configJson: JSON.stringify({
      mcpServers: {
        matrixdesk: {
          command: "node",
          args: [mcpPath],
          env: {
            MATRIXDESK_API_URL: `http://127.0.0.1:${apiPort || 42223}`,
            MATRIXDESK_API_TOKEN: apiToken || "<your-token>"
          }
        }
      }
    }, null, 2)
  };
}

function formatStamp(d = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function backupDatabase(db, dbPath, backupDir, maxKeep = 30, reason = "auto") {
  fs.mkdirSync(backupDir, { recursive: true });
  const tag = String(reason || "auto").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 16) || "auto";
  const filename = `matrixdesk-${formatStamp()}-${tag}.db`;
  const target = path.join(backupDir, filename);
  let method = "vacuum-into";
  try {
    // SQLite online consistent snapshot (works safely under WAL mode)
    const escaped = target.replace(/'/g, "''");
    db.exec(`VACUUM INTO '${escaped}'`);
  } catch {
    method = "checkpoint-copy";
    try { db.exec("PRAGMA wal_checkpoint(TRUNCATE)"); } catch {}
    fs.copyFileSync(dbPath, target);
  }
  const sizeBytes = fs.existsSync(target) ? fs.statSync(target).size : 0;
  // Prune old backups beyond maxKeep
  const all = listDatabaseBackups(backupDir);
  let pruned = 0;
  if (all.length > maxKeep) {
    for (const old of all.slice(maxKeep)) {
      try {
        fs.unlinkSync(old.path);
        pruned += 1;
      } catch {}
    }
  }
  return {
    ok: true,
    file: filename,
    path: target,
    sizeBytes,
    method,
    pruned,
    totalBackups: Math.min(all.length, maxKeep),
    createdAt: new Date().toISOString()
  };
}

function listDatabaseBackups(backupDir) {
  if (!backupDir || !fs.existsSync(backupDir)) return [];
  const out = [];
  for (const name of fs.readdirSync(backupDir)) {
    if (!/^matrixdesk-.*\.db$/i.test(name)) continue;
    const full = path.join(backupDir, name);
    try {
      const st = fs.statSync(full);
      if (!st.isFile()) continue;
      out.push({
        file: name,
        path: full,
        sizeBytes: st.size,
        sizeMb: +(st.size / 1024 / 1024).toFixed(2),
        mtimeMs: st.mtimeMs,
        createdAt: st.mtime.toISOString()
      });
    } catch {}
  }
  out.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return out;
}

function freeGbForPath(targetPath) {
  try {
    const st = fs.statfsSync(targetPath);
    return +((Number(st.bavail) * Number(st.bsize)) / 1024 / 1024 / 1024).toFixed(1);
  } catch {
    return null;
  }
}

function getHostResources(runningCount = 0, dataRoot = "", lowMemoryMode = true) {
  const totalBytes = os.totalmem();
  const freeBytes = os.freemem();
  const totalRamGb = +(totalBytes / 1024 / 1024 / 1024).toFixed(1);
  const freeRamGb = +(freeBytes / 1024 / 1024 / 1024).toFixed(1);
  const usedRamPct = totalBytes > 0 ? Math.round(((totalBytes - freeBytes) / totalBytes) * 100) : 0;
  const cpus = os.cpus().length || 4;
  // With renderer-process-limit + Memory Saver enabled, each Fury 158 window averages ~450-550MB instead of ~900MB
  const perWindowGb = lowMemoryMode ? 0.55 : 0.9;
  const reserveGb = totalRamGb <= 16 ? 3.5 : 4.5;
  const maxByRam = Math.max(2, Math.floor((totalRamGb - reserveGb) / perWindowGb));
  const maxByCpu = Math.max(3, Math.floor(cpus * 1.5));
  const recommendedMaxWindows = Math.min(maxByRam, maxByCpu);
  const headRoomMore = Math.max(0, Math.floor((freeRamGb - 1.2) / perWindowGb));
  const dataDriveFreeGb = dataRoot ? freeGbForPath(dataRoot) : null;
  const cDriveFreeGb = process.platform === "win32" ? freeGbForPath("C:\\") : null;
  let ramLevel = "ok";
  if (freeRamGb < 1.2 || usedRamPct >= 93) ramLevel = "critical";
  else if (freeRamGb < 2.2 || usedRamPct >= 86) ramLevel = "warn";
  return {
    cpus,
    totalRamGb,
    freeRamGb,
    usedRamPct,
    runningCount: Number(runningCount) || 0,
    recommendedMaxWindows,
    canOpenMoreApprox: headRoomMore,
    lowMemoryMode: Boolean(lowMemoryMode),
    ramLevel,
    dataDriveFreeGb,
    cDriveFreeGb,
    cDriveLow: typeof cDriveFreeGb === "number" && cDriveFreeGb < 20
  };
}

function repairLegacyEnvSecurity(repo) {
  const envs = repo.listEnvs({});
  let updated = 0;
  let tzFixed = 0;
  let scanPortFixed = 0;
  for (const env of envs) {
    const fp = { ...(env.fingerprint || {}) };
    let dirty = false;
    if (fp.timezoneByIp !== true) {
      fp.timezoneByIp = true;
      tzFixed += 1;
      dirty = true;
    }
    if (fp.geoByIp !== true) {
      fp.geoByIp = true;
      dirty = true;
    }
    if (fp.scanPort !== "on") {
      fp.scanPort = "on";
      scanPortFixed += 1;
      dirty = true;
    }
    if (dirty) {
      // Strictly preserves fp.seed / fp.furyPersonaId / fp.furyCatalog so logged-in hardware NEVER mutates
      repo.updateEnv(env.id, { fingerprint: fp });
      updated += 1;
    }
  }
  return { ok: true, total: envs.length, updated, tzFixed, scanPortFixed };
}

function setEnvsLocked(repo, ids, locked) {
  const list = Array.isArray(ids) ? ids : [ids];
  const val = Boolean(locked);
  let updated = 0;
  for (const id of list) {
    const env = repo.getEnv(id);
    if (!env) continue;
    const fp = { ...(env.fingerprint || {}), locked: val };
    repo.updateEnv(env.id, { fingerprint: fp });
    updated += 1;
  }
  return { ok: true, updated, locked: val };
}

module.exports = {
  listRegisteredExtensions,
  addExtensionDir,
  removeExtension,
  resolveExtensionPathsForEnv,
  bulkUpdateEnvExtensions,
  listAvailableKernels,
  computeIpCollisions,
  exportCookiesForEnvs,
  importCookiesPayload,
  buildMcpConfigSnippet,
  backupDatabase,
  listDatabaseBackups,
  getHostResources,
  repairLegacyEnvSecurity,
  setEnvsLocked
};
