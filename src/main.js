var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/main/index.ts
var import_electron5 = require("electron");
var import_node_fs8 = __toESM(require("node:fs"));
var import_node_path8 = __toESM(require("node:path"));

// src/main/paths.ts
var import_electron = require("electron");
var import_node_fs = __toESM(require("node:fs"));
var import_node_path = __toESM(require("node:path"));
var import_node_os_compat = require("node:os");
var platformCompat = require("./platform-compat.js");
function readExternalConfig() {
  for (const cfgFile of platformCompat.resolvePortableConfigCandidates(process.execPath)) {
    try {
      if (cfgFile && import_node_fs.default.existsSync(cfgFile)) {
        return JSON.parse(import_node_fs.default.readFileSync(cfgFile, "utf8")) || {};
      }
    } catch {
    }
  }
  return {};
}
function pickDataRoot() {
  const envRoot = String(process.env.MATRIXDESK_DATA || "").trim();
  if (envRoot) {
    import_node_fs.default.mkdirSync(envRoot, { recursive: true });
    return envRoot;
  }
  const cfg = readExternalConfig();
  const portable = platformCompat.resolvePortableDataDir(process.execPath, cfg);
  if (portable) return portable;
  const fallback = import_node_path.default.join(import_electron.app.getPath("userData"), "data");
  import_node_fs.default.mkdirSync(fallback, { recursive: true });
  return fallback;
}
var paths = {
  dataRoot: "",
  get db() {
    return import_node_path.default.join(paths.dataRoot, "matrixdesk.db");
  },
  get profiles() {
    return import_node_path.default.join(paths.dataRoot, "profiles");
  },
  get logs() {
    return import_node_path.default.join(paths.dataRoot, "logs");
  },
  get downloads() {
    return import_node_path.default.join(paths.dataRoot, "downloads");
  }
};
function initPaths() {
  paths.dataRoot = pickDataRoot();
  for (const d of [paths.profiles, paths.logs, paths.downloads]) import_node_fs.default.mkdirSync(d, { recursive: true });
}

// src/main/db.ts
var import_node_sqlite = require("node:sqlite");

// src/main/logger.ts
var import_node_fs2 = __toESM(require("node:fs"));
var import_node_path2 = __toESM(require("node:path"));
function file() {
  const d = /* @__PURE__ */ new Date();
  const p = (n) => String(n).padStart(2, "0");
  return import_node_path2.default.join(paths.logs, `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.log`);
}
var log = {
  write(level, scope, msg) {
    try {
      const ts = (/* @__PURE__ */ new Date()).toISOString();
      import_node_fs2.default.appendFileSync(file(), `[${ts}] [${level}] [${scope}] ${msg}
`);
    } catch {
    }
  },
  info(scope, msg) {
    this.write("info", scope, msg);
  },
  warn(scope, msg) {
    this.write("warn", scope, msg);
  },
  error(scope, msg) {
    this.write("error", scope, msg);
  }
};

// src/main/db.ts
var db;
var SCHEMA = `
CREATE TABLE IF NOT EXISTS groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS proxies (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'http',
  host TEXT NOT NULL,
  port INTEGER NOT NULL,
  username TEXT,
  password TEXT,
  last_ip TEXT,
  last_country TEXT,
  last_check_at TEXT,
  last_result TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS envs (
  id TEXT PRIMARY KEY,
  seq INTEGER NOT NULL,
  short_id TEXT NOT NULL,
  name TEXT NOT NULL,
  group_id TEXT,
  platform TEXT,
  account TEXT,
  account_id TEXT,
  note TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '[]',
  proxy_id TEXT,
  fingerprint TEXT NOT NULL DEFAULT '{}',
  cookie TEXT,
  start_urls TEXT DEFAULT '[]',
  browser TEXT DEFAULT 'chrome',
  os TEXT DEFAULT 'windows',
  user_agent TEXT,
  status TEXT DEFAULT 'idle',
  last_open_at TEXT,
  created_at TEXT NOT NULL,
  deleted_at TEXT,
  deleted_by TEXT
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,
  level TEXT NOT NULL,
  scope TEXT NOT NULL,
  env_id TEXT,
  type TEXT NOT NULL,
  message TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  platform TEXT NOT NULL,
  username TEXT NOT NULL DEFAULT '',
  account_id TEXT NOT NULL DEFAULT '',
  env_id TEXT,
  status TEXT NOT NULL DEFAULT 'normal',
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS apps (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '\u5E38\u7528\u5DE5\u5177',
  url TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT '',
  builtin INTEGER NOT NULL DEFAULT 0,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS env_apps (
  env_id TEXT NOT NULL,
  app_id TEXT NOT NULL,
  installed_at TEXT NOT NULL,
  PRIMARY KEY (env_id, app_id)
);
CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT '\u6210\u5458',
  status TEXT NOT NULL DEFAULT 'normal',
  note TEXT NOT NULL DEFAULT '',
  joined_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS automations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  env_ids TEXT NOT NULL DEFAULT '[]',
  steps TEXT NOT NULL DEFAULT '[]',
  repeat TEXT NOT NULL DEFAULT 'none',
  enabled INTEGER NOT NULL DEFAULT 1,
  last_run_at TEXT,
  last_result TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS run_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,
  scope TEXT NOT NULL,
  target TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ok',
  message TEXT NOT NULL DEFAULT '',
  cost_ms INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS tags (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT 'blue',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_envs_deleted ON envs(deleted_at);
CREATE INDEX IF NOT EXISTS idx_events_ts ON events(ts);
CREATE INDEX IF NOT EXISTS idx_runlogs_ts ON run_logs(ts);
`;
function ensureColumns(table, cols) {
  try {
    const rows = db.prepare(`PRAGMA table_info(${table})`).all();
    const have = new Set(rows.map((r) => String(r.name)));
    for (const [name, def] of Object.entries(cols)) {
      if (!have.has(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${def}`);
    }
  } catch (e) {
    log.warn("db", `ensureColumns ${table} failed: ${e?.message}`);
  }
}
var AUDIT_TRIGGERS = `
CREATE TRIGGER IF NOT EXISTS trg_envs_hard_delete AFTER DELETE ON envs
BEGIN
  INSERT INTO events (ts, level, scope, env_id, type, message)
  VALUES (strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'warn', 'env', OLD.id, 'hard-delete',
    '\u786C\u5220\u9664\u73AF\u5883\u300C' || OLD.name || '\u300D(' || OLD.short_id || ')');
END;

CREATE TRIGGER IF NOT EXISTS trg_envs_proxy_bind AFTER UPDATE OF proxy_id ON envs
WHEN OLD.proxy_id IS NOT NEW.proxy_id
BEGIN
  INSERT INTO events (ts, level, scope, env_id, type, message)
  VALUES (strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'warn', 'proxy', NEW.id, 'bind',
    '\u73AF\u5883\u300C' || NEW.name || '\u300D(' || NEW.short_id || ') \u4EE3\u7406\u7ED1\u5B9A ' ||
    ifnull(OLD.proxy_id,'(\u65E0)') || ' -> ' || ifnull(NEW.proxy_id,'(\u65E0)'));
END;

CREATE TRIGGER IF NOT EXISTS trg_proxies_update AFTER UPDATE OF label, type, host, port ON proxies
WHEN OLD.label IS NOT NEW.label OR OLD.type IS NOT NEW.type OR OLD.host IS NOT NEW.host OR OLD.port IS NOT NEW.port
BEGIN
  INSERT INTO events (ts, level, scope, env_id, type, message)
  VALUES (strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'warn', 'proxy', NULL, 'update',
    '\u4FEE\u6539\u4EE3\u7406\u300C' || OLD.label || '\u300D' || OLD.type || '://' || OLD.host || ':' || OLD.port ||
    ' -> ' || NEW.type || '://' || NEW.host || ':' || NEW.port);
END;

CREATE TRIGGER IF NOT EXISTS trg_proxies_delete AFTER DELETE ON proxies
BEGIN
  INSERT INTO events (ts, level, scope, env_id, type, message)
  VALUES (strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'warn', 'proxy', NULL, 'delete',
    '\u5220\u9664\u4EE3\u7406\u300C' || OLD.label || '\u300D' || OLD.type || '://' || OLD.host || ':' || OLD.port);
END;
`;
function initDb() {
  db = new import_node_sqlite.DatabaseSync(paths.db);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);
  db.exec(AUDIT_TRIGGERS);
  ensureColumns("proxies", {
    last_city: "TEXT NOT NULL DEFAULT ''",
    last_timezone: "TEXT NOT NULL DEFAULT ''",
    last_latency: "INTEGER NOT NULL DEFAULT 0",
    last_message: "TEXT NOT NULL DEFAULT ''"
  });
  log.info("db", `ready at ${paths.db}`);
}
function nowIso() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
function addEvent(level, scope, type, message, envId) {
  try {
    db.prepare("INSERT INTO events (ts, level, scope, env_id, type, message) VALUES (?,?,?,?,?,?)").run(
      nowIso(),
      level,
      scope,
      envId ?? null,
      type,
      message
    );
  } catch {
  }
}

// src/main/repo.ts
var import_node_crypto = __toESM(require("node:crypto"));

// src/main/fingerprint.ts
var BROWSERS = [{ label: "Google Chrome", value: "chrome" }];
var OS_LIST = [
  { label: "Windows", value: "windows", enabled: true },
  { label: "Android", value: "android", enabled: true },
  { label: "Linux", value: "linux", enabled: true },
  { label: "macOS", value: "macos", enabled: true },
  { label: "iOS", value: "ios", enabled: true }
];
var PLATFORMS = [
  { label: "TikTok", value: "tiktok", url: "https://www.tiktok.com" },
  { label: "X (Twitter)", value: "x", url: "https://x.com" },
  { label: "Facebook", value: "facebook", url: "https://www.facebook.com" },
  { label: "Instagram", value: "instagram", url: "https://www.instagram.com" },
  { label: "YouTube", value: "youtube", url: "https://www.youtube.com" },
  { label: "Google", value: "google", url: "https://www.google.com" },
  { label: "Telegram", value: "telegram", url: "https://web.telegram.org" },
  { label: "WhatsApp", value: "whatsapp", url: "https://web.whatsapp.com" }
];
var RESOLUTIONS = [
  { label: "1920x1080", value: "1920x1080", sw: 1920, sh: 1080 },
  { label: "1536x864", value: "1536x864", sw: 1536, sh: 864 },
  { label: "1440x900", value: "1440x900", sw: 1440, sh: 900 },
  { label: "1680x1050", value: "1680x1050", sw: 1680, sh: 1050 },
  { label: "2560x1440", value: "2560x1440", sw: 2560, sh: 1440 },
  { label: "1366x768", value: "1366x768", sw: 1366, sh: 768 }
];
var WEBGL_RENDERERS = [
  { label: "ANGLE (Intel, Intel(R) HD Graphics 4600 Direct3D11 vs_5_0 ps_5_0, D3D11)", value: "intel-hd4600", vendor: "intel", renderer: "ANGLE (Intel, Intel(R) HD Graphics 4600 Direct3D11 vs_5_0 ps_5_0, D3D11)" },
  { label: "ANGLE (Intel, Intel(R) UHD Graphics 630 Direct3D11 vs_5_0 ps_5_0, D3D11)", value: "intel-uhd630", vendor: "intel", renderer: "ANGLE (Intel, Intel(R) UHD Graphics 630 Direct3D11 vs_5_0 ps_5_0, D3D11)" },
  { label: "ANGLE (AMD, AMD Radeon RX 580 2048SP Direct3D11 vs_5_0 ps_5_0, D3D11)", value: "amd-rx580", vendor: "amd", renderer: "ANGLE (AMD, AMD Radeon RX 580 2048SP Direct3D11 vs_5_0 ps_5_0, D3D11)" },
  { label: "ANGLE (AMD, Radeon RX 560 Series Direct3D11 vs_5_0 ps_5_0, D3D11)", value: "amd-rx560", vendor: "amd", renderer: "ANGLE (AMD, Radeon RX 560 Series Direct3D11 vs_5_0 ps_5_0, D3D11)" },
  { label: "ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 Direct3D11 vs_5_0 ps_5_0, D3D11)", value: "nvidia-gtx1650", vendor: "nvidia", renderer: "ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 Direct3D11 vs_5_0 ps_5_0, D3D11)" },
  { label: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)", value: "nvidia-rtx3060", vendor: "nvidia", renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)" },
  { label: "ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)", value: "apple-m1", vendor: "apple", renderer: "ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)" },
  { label: "ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)", value: "ms-basic", vendor: "microsoft", renderer: "ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)" }
];
var UA_PRESETS = [
  { label: "Windows \xB7 Chrome 150", value: "win150", ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36", platform: "Win32", os: "windows" },
  { label: "Windows \xB7 Chrome 151", value: "win151", ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36", platform: "Win32", os: "windows" },
  { label: "macOS \xB7 Chrome 150", value: "mac150", ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36", platform: "MacIntel", os: "macos" }
];
var TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Sao_Paulo",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Paris",
  "Asia/Shanghai",
  "Asia/Tokyo",
  "Asia/Singapore",
  "Asia/Bangkok",
  "Australia/Sydney"
];
var CPU_CHOICES = [2, 4, 6, 8, 10, 12, 16, 20, 24, 32];
var MEMORY_CHOICES = [2, 4, 6, 8, 12, 16, 32];
function generateFingerprint(seed) {
  const ua = UA_PRESETS[Math.floor(Math.random() * 2)];
  const vendorKeys = ["intel", "amd", "nvidia"];
  const vendorKey = vendorKeys[Math.floor(Math.random() * vendorKeys.length)];
  const pool = WEBGL_RENDERERS.filter((r) => r.vendor === vendorKey);
  const renderer = pool[Math.floor(Math.random() * pool.length)] || WEBGL_RENDERERS[0];
  const tz = TIMEZONES[Math.floor(Math.random() * TIMEZONES.length)];
  const res = RESOLUTIONS[Math.floor(Math.random() * RESOLUTIONS.length)];
  return {
    // 注意：不在这里生成随机 seed。种子的权威来源是环境 id（launcher 注入时传 env.id），
    // 随机种子会让"同一环境"变成"每次都是新设备"。需要显式指定时由 resampleFingerprint() 写入 fp.seed。
    timezoneByIp: true,
    timezone: tz,
    webrtc: "disabled",
    geo: "ask",
    geoByIp: true,
    latitude: 40.7128,
    longitude: -74.006,
    accuracy: 1e3,
    langByIp: true,
    languages: ["en-US", "en"],
    uiLangByLang: true,
    uiLang: "en-US",
    dpr: 1,
    resolutionMode: "preset",
    resolution: `${res.sw}_${res.sh}`,
    screenWidth: res.sw,
    screenHeight: res.sh,
    font: "default",
    canvas: "noise",
    webglImage: "noise",
    webglMeta: "custom",
    webglVendor: vendorKey,
    webglVendorName: renderer.vendor,
    webglRenderer: renderer.renderer,
    webgpu: "match",
    audio: "noise",
    media: "noise",
    mediaByHost: true,
    mediaAudioIn: 1,
    mediaAudioOut: 1,
    mediaVideoIn: 1,
    rects: "noise",
    speech: "noise",
    cpuMode: "custom",
    cpu: CPU_CHOICES[Math.floor(Math.random() * 4)],
    memoryMode: "custom",
    memory: MEMORY_CHOICES[Math.floor(Math.random() * MEMORY_CHOICES.length)],
    deviceNameMode: "custom",
    deviceName: "DESKTOP-" + Math.random().toString(36).slice(2, 9).toUpperCase(),
    macMode: "custom",
    mac: Array.from({ length: 6 }, () => Math.floor(Math.random() * 255).toString(16).padStart(2, "0")).join("-"),
    dnt: "default",
    scanPort: "on",
    hardwareAccel: "default",
    launchArgs: "",
    userAgent: ua.ua,
    platform: ua.platform,
    os: ua.os,
    ...seed || {}
  };
}
function resampleFingerprint(src) {
  const orig = src && typeof src === "object" ? src : {};
  let fresh = generateFingerprint();
  for (let i = 0; i < 40; i++) {
    const sameVendor = orig.webglVendor !== void 0 && fresh.webglVendor === orig.webglVendor;
    const sameCpu = orig.cpu !== void 0 && fresh.cpu === orig.cpu;
    const sameMem = orig.memory !== void 0 && fresh.memory === orig.memory;
    const sameRenderer = orig.webglRenderer !== void 0 && fresh.webglRenderer === orig.webglRenderer;
    if (!sameVendor && !sameCpu && !sameMem && !sameRenderer) break;
    fresh = generateFingerprint();
  }
  const next = { ...orig };
  next.seed = fresh.seed || ("fp-" + import_node_crypto.default.randomBytes(6).toString("hex"));
  // 用户主动「随机指纹」= 明确接受换一台机器，此时切换到 mem8 策略与 1000 套真实硬件画像池
  next.seedPolicy = "mem8";
  next.furyCatalog = "v2";
  delete next.furyPersonaId;
  next.webglVendor = fresh.webglVendor;
  next.webglVendorName = fresh.webglVendorName;
  next.webglRenderer = fresh.webglRenderer;
  next.cpu = fresh.cpu;
  next.memory = fresh.memory;
  next.deviceName = fresh.deviceName;
  next.mac = fresh.mac;
  for (const k of ["canvas", "webglImage", "audio", "rects", "speech", "webgpu"]) {
    if (next[k] === void 0 || next[k] === null) next[k] = fresh[k];
  }
  for (const k of ["resolutionMode", "resolution", "screenWidth", "screenHeight", "timezone", "languages", "uiLang"]) {
    if (next[k] === void 0 || next[k] === null) next[k] = fresh[k];
  }
  return next;
}
function buildInitScript(fp) {
  const languages = Array.isArray(fp.languages) && fp.languages.length ? fp.languages : fp.language ? [fp.language] : ["en-US", "en"];
  const cpu = fp.cpuMode === "real" ? 0 : Number(fp.cpu) || 8;
  const memory = fp.memoryMode === "real" ? 0 : Number(fp.memory) || 8;
  const cfg = {
    // 环境种子：每个环境唯一，所有噪声序列都由它派生。缺省时退回设备名/显卡名（老数据）。
    seed: fp.seed || fp.envId || "",
    platform: fp.platform || "Win32",
    languages,
    hardwareConcurrency: cpu,
    deviceMemory: memory,
    webglVendor: fp.webglVendorName || "Google Inc. (Intel)",
    webglRenderer: fp.webglRenderer || "ANGLE (Intel, Intel(R) HD Graphics 4600 Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webglMeta: fp.webglMeta !== "real",
    webglImageNoise: fp.webglImage !== "real",
    canvasNoise: fp.canvas !== "real",
    audioNoise: fp.audio !== "real",
    rectsNoise: fp.rects !== "real",
    speechNoise: fp.speech !== "real",
    mediaNoise: fp.media !== "real",
    mediaByHost: fp.mediaByHost !== false,
    mediaAudioIn: Number(fp.mediaAudioIn ?? 1),
    mediaAudioOut: Number(fp.mediaAudioOut ?? 1),
    mediaVideoIn: Number(fp.mediaVideoIn ?? 1),
    webgpu: fp.webgpu || "match",
    font: fp.font === "custom",
    screenWidth: Number(fp.screenWidth) || 1920,
    screenHeight: Number(fp.screenHeight) || 1080,
    dpr: Number(fp.dpr) > 0 ? Number(fp.dpr) : 1,
    dnt: fp.dnt === "on" || fp.dnt === true ? "1" : fp.dnt === "off" || fp.dnt === false ? "0" : null,
    deviceName: fp.deviceNameMode === "real" ? null : fp.deviceName || null,
    mac: fp.macMode === "real" ? null : fp.mac || null,
    os: fp.os || "windows"
  };
  return `
(() => {
  const CFG = ${JSON.stringify(cfg)};
  const defProto = (proto, prop, getter) => {
    try {
      if (!proto) return;
      Object.defineProperty(proto, prop, { get: getter, configurable: true, enumerable: true });
    } catch (e) {}
  };
  const def = (obj, prop, value) => {
    try {
      const proto = obj === navigator ? Navigator.prototype : obj === screen ? Screen.prototype : obj;
      Object.defineProperty(proto, prop, { get: () => value, configurable: true, enumerable: true });
    } catch (e) {}
  };
  const seedOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 };
  // \u79CD\u5B50\u6765\u81EA\u73AF\u5883\u81EA\u8EAB\uFF08fp.seed\uFF0C\u7531\u521B\u5EFA\u65F6\u751F\u6210 / \u8FC1\u79FB\u65F6\u5199\u5165\uFF09\uFF0C\u6BCF\u4E2A\u9762\u5404\u81EA\u4E00\u6761\u5E8F\u5217\uFF1A
  // \u540C\u4E00\u73AF\u5883\u5185\u7A33\u5B9A\uFF0C\u4E0D\u540C\u73AF\u5883\u5FC5\u987B\u4E0D\u540C\u3002\u539F\u6765\u7528 deviceName || webglRenderer \u5F53\u79CD\u5B50\uFF0C
  // \u4E94\u4E2A\u73AF\u5883\u7684 deviceName \u4E3A\u7A7A\u3001webglRenderer \u53C8\u662F\u540C\u4E00\u4E32\uFF0C\u5BFC\u81F4\u566A\u58F0\u5E8F\u5217\u5B8C\u5168\u4E00\u6837\u3002
  const seedBase = String(CFG.seed || CFG.deviceName || CFG.webglRenderer || 'md');
  const mkRnd = (tag) => { let s = seedOf(tag + '|' + seedBase); return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } };
  const rndWebgl = mkRnd('webgl');
  const rndAudio = mkRnd('audio');
  const rndRects = mkRnd('rects');
  const rndSpeech = mkRnd('speech');
  // \u6309\u4E0B\u6807\u786E\u5B9A\u7684\u566A\u58F0\u7B26\u53F7\uFF1A\u540C\u4E00\u4E2A\u753B\u5E03 / \u540C\u4E00\u6BB5\u7F13\u51B2\u591A\u6B21\u8BFB\u53D6\u7ED3\u679C\u5FC5\u987B\u4E00\u81F4\u3002
  // \u539F\u6765\u6BCF\u6B21\u8C03\u7528\u90FD\u6447\u9AB0\u5B50\uFF0C\u540C\u4E00\u4E2A canvas \u4E24\u6B21 toDataURL \u4F1A\u4E0D\u540C \u2014\u2014 \u771F\u673A\u7EDD\u4E0D\u4F1A\u8FD9\u6837\uFF0C\u672C\u8EAB\u5C31\u662F\u7834\u7EFD\u3002
  const seedNum = seedOf(seedBase);
  const signAt = (i, salt) => { let h = (((i + 1) ^ seedNum) + (salt + 1) * 2654435761) | 0; h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return (h & 1) ? 1 : -1 };

  // \u57FA\u7840 navigator
  // navigator.webdriver \u4E0D\u505A\u8986\u76D6\uFF1A\u542F\u52A8\u53C2\u6570 --disable-blink-features=AutomationControlled \u5DF2\u8BA9\u5185\u6838\u539F\u751F\u8FD4\u56DE false\u3002
  // \u4E4B\u524D\u8986\u76D6\u6210 undefined\uFF0C\u65E2\u4E0D\u662F\u771F\u673A\u7684 false\uFF0C\u53C8\u5728 navigator \u5B9E\u4F8B\u4E0A\u591A\u51FA\u4E00\u4E2A\u81EA\u6709\u5C5E\u6027\uFF08\u53EF\u88AB Object.getOwnPropertyNames \u679A\u4E3E\uFF09\uFF0C
  // \u6BD4\u4E0D\u8986\u76D6\u66F4\u5BB9\u6613\u88AB\u6293\u3002\u8BA9\u5185\u6838\u539F\u751F\u503C\u751F\u6548\u5373\u53EF\u3002
  def(navigator, 'platform', CFG.platform);
  if (CFG.hardwareConcurrency > 0) def(navigator, 'hardwareConcurrency', CFG.hardwareConcurrency);
  if (CFG.deviceMemory > 0) def(navigator, 'deviceMemory', CFG.deviceMemory);
  def(navigator, 'languages', CFG.languages);
  def(navigator, 'language', CFG.languages[0]);
  if (CFG.dnt !== null) {
    def(navigator, 'doNotTrack', CFG.dnt === '1' ? '1' : null);
  }
  if (!window.chrome) { window.chrome = { runtime: {} }; }

  // Worker \u9884\u7F6E\uFF1AChromium \u7684 addInitScript \u4E0D\u8FDB Worker\u3002
  // \u7ED3\u679C\u5C31\u662F\u4E3B\u7EBF\u7A0B\u62A5 8 \u6838 8G\u3001Worker \u91CC\u62A5\u771F\u673A 16G \u2014\u2014 \u540C\u4E00\u4E2A\u9875\u9762\u81EA\u76F8\u77DB\u76FE\uFF0C\u6BD4\u4E0D\u4F2A\u88C5\u66F4\u9192\u76EE\u3002
  // \u505A\u6CD5\uFF1A\u5305\u88C5 Worker \u6784\u9020\u51FD\u6570\uFF0C\u628A blob \u811A\u672C\u6539\u6210\u300C\u5148\u8DD1\u540C\u4E00\u5957 navigator \u8986\u76D6\uFF0C\u518D importScripts \u539F\u811A\u672C\u300D\u3002
  if (typeof window.Worker === 'function') {
    const RealWorker = window.Worker;
    const workerCfg = JSON.stringify({
      hc: CFG.hardwareConcurrency,
      dm: CFG.deviceMemory,
      lang: CFG.languages,
      platform: CFG.platform
    });
    const workerPrelude =
      '(function(){' +
      'var C=' + workerCfg + ';' +
      'var def=function(o,p,v){try{Object.defineProperty(o,p,{get:function(){return v},configurable:true})}catch(e){}};' +
      "if(C.hc>0)def(navigator,'hardwareConcurrency',C.hc);" +
      "if(C.dm>0)def(navigator,'deviceMemory',C.dm);" +
      "def(navigator,'languages',C.lang);" +
      "def(navigator,'language',C.lang[0]);" +
      "def(navigator,'platform',C.platform);" +
      '})();' + String.fromCharCode(10);
    const WrappedWorker = function (url, opts) {
      try {
        if (typeof url === 'string' && url.indexOf('blob:') === 0 && (!opts || !opts.type || opts.type === 'classic')) {
          const wrapper = new Blob([workerPrelude + 'importScripts(' + JSON.stringify(url) + ');'], { type: 'text/javascript' });
          return new RealWorker(URL.createObjectURL(wrapper), opts);
        }
      } catch (e) {}
      return new RealWorker(url, opts);
    };
    WrappedWorker.prototype = RealWorker.prototype;
    try {
      Object.defineProperty(WrappedWorker, 'name', { value: 'Worker', configurable: true });
      Object.defineProperty(WrappedWorker, 'toString', { value: function () { return RealWorker.toString(); }, configurable: true });
    } catch (e) {}
    try {
      Object.defineProperty(window, 'Worker', { value: WrappedWorker, configurable: true, writable: true });
    } catch (e) {}
  }

  // WebGL \u5143\u6570\u636E\uFF1A\u53EA\u6709\u771F\u7684\u62FF\u5230 WEBGL_debug_renderer_info \u6269\u5C55\u540E\uFF0C37445/37446 \u624D\u8FD4\u56DE\u663E\u5361\u4E32\u3002
  // \u8001\u5B9E\u73B0\u65E0\u6761\u4EF6\u8FD4\u56DE\u5B57\u7B26\u4E32 \u2014\u2014 \u771F Chrome \u5728\u6CA1\u6709\u6269\u5C55\u65F6\u5BF9\u8FD9\u4E24\u4E2A\u679A\u4E3E\u8FD4\u56DE null\uFF0C\u662F\u4E00\u4E2A\u4E00\u773C\u53EF\u9A8C\u7684\u7834\u7EFD\u3002
  if (CFG.webglMeta) {
    const granted = new WeakSet();
    const patchGL = (proto) => {
      if (!proto) return;
      const origGet = proto.getParameter;
      const origExt = proto.getExtension;
      proto.getExtension = function (name) {
        const r = origExt.apply(this, arguments);
        try {
          if (r && String(name || '').toLowerCase() === 'webgl_debug_renderer_info') granted.add(this);
        } catch (e) {}
        return r;
      };
      proto.getParameter = function (p) {
        if (p === 37445 || p === 37446) {
          if (!granted.has(this)) return null;
          return p === 37445 ? CFG.webglVendor : CFG.webglRenderer;
        }
        return origGet.call(this, p);
      };
    };
    patchGL(window.WebGLRenderingContext && WebGLRenderingContext.prototype);
    patchGL(window.WebGL2RenderingContext && WebGL2RenderingContext.prototype);
  }

  // WebGL \u56FE\u50CF\u566A\u97F3\uFF1AreadPixels \u7ED3\u679C\u52A0\u6270\u52A8
  if (CFG.webglImageNoise) {
    const patchRead = (proto) => {
      if (!proto || !proto.readPixels) return;
      const orig = proto.readPixels;
      proto.readPixels = function () {
        const r = orig.apply(this, arguments);
        try {
          const buf = arguments[6];
          if (buf && buf.length) { for (let i = 0; i < buf.length; i += 257) buf[i] = (buf[i] + signAt(i, 7)) & 255 }
        } catch (e) {}
        return r;
      };
    };
    patchRead(window.WebGLRenderingContext && WebGLRenderingContext.prototype);
    patchRead(window.WebGL2RenderingContext && WebGL2RenderingContext.prototype);
  }

  // Canvas \u566A\u97F3\uFF1A\u6309\u4E0B\u6807\u786E\u5B9A\u6027\u6270\u52A8\uFF0C\u4E0D\u6539\u539F\u753B\u5E03\u5185\u5BB9
  if (CFG.canvasNoise) {
    const origGet = CanvasRenderingContext2D.prototype.getImageData;
    const perturb = (data) => {
      try { for (let i = 0; i < data.length; i += 617) data[i] = (data[i] + signAt(i, 3)) & 255; } catch (e) {}
      return data;
    };
    CanvasRenderingContext2D.prototype.getImageData = function () {
      const img = origGet.apply(this, arguments);
      try { perturb(img.data); } catch (e) {}
      return img;
    };
    // \u7F16\u7801\u524D\u5148\u590D\u5236\u5230\u79BB\u5C4F\u753B\u5E03\u518D\u6270\u52A8\uFF0C\u907F\u514D\u50CF\u8001\u5B9E\u73B0\u90A3\u6837\u76F4\u63A5\u6539\u5199\u539F\u753B\u5E03
    const encode = (self, args, pick) => {
      try {
        if (!self.width || !self.height) return pick(self, args);
        const copy = document.createElement('canvas');
        copy.width = self.width; copy.height = self.height;
        const cx = copy.getContext('2d');
        if (!cx) return pick(self, args);
        cx.drawImage(self, 0, 0);
        const img = origGet.call(cx, 0, 0, copy.width, copy.height);
        perturb(img.data);
        cx.putImageData(img, 0, 0);
        return pick(copy, args);
      } catch (e) { return pick(self, args); }
    };
    const origUrl = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = function () {
      return encode(this, arguments, (c, a) => origUrl.apply(c, a));
    };
    const origBlob = HTMLCanvasElement.prototype.toBlob;
    if (origBlob) {
      HTMLCanvasElement.prototype.toBlob = function () {
        const args = Array.prototype.slice.call(arguments);
        return encode(this, args, (c) => origBlob.apply(c, args));
      };
    }
  }

  // AudioContext \u566A\u97F3
  // \u4E3B\u6D41\u97F3\u9891\u6307\u7EB9\u8D70 OfflineAudioContext.startRendering() \u2192 AudioBuffer.getChannelData() \u6C42\u548C\uFF0C
  // \u5168\u7A0B\u4E0D\u7ECF\u8FC7 AnalyserNode\u3002\u8001\u5B9E\u73B0\u53EA\u5305\u4E86 AnalyserNode\uFF0C\u5B9E\u6D4B\u6CE8\u5165\u524D\u540E\u6570\u503C\u4E00\u6A21\u4E00\u6837\uFF0C\u7B49\u4E8E\u6CA1\u505A\u3002
  if (CFG.audioNoise && window.AudioBuffer && AudioBuffer.prototype.getChannelData) {
    const origData = AudioBuffer.prototype.getChannelData;
    AudioBuffer.prototype.getChannelData = function (ch) {
      const src = origData.call(this, ch);
      try {
        if (!src || !src.length) return src;
        const out = src.slice(); // \u8FD4\u56DE\u526F\u672C\uFF1A\u4E0D\u6C61\u67D3\u5E95\u5C42\u7F13\u51B2\uFF0C\u591A\u6B21\u8BFB\u53D6\u7ED3\u679C\u4E00\u81F4
        // \u6CE8\u610F\uFF1A\u4E0D\u80FD\u53EA\u52A0\u76F4\u6D41\u504F\u7F6E\u2014\u2014\u6307\u7EB9\u7B97\u6CD5\u662F sum(|d[i]|)\uFF0C\u6B63\u8D1F\u6837\u672C\u4E0A\u7684\u504F\u7F6E\u4E92\u76F8\u62B5\u6D88\uFF0C
        // \u5B9E\u6D4B \xB14e-3 \u7684\u76F4\u6D41\u53EA\u9020\u6210 1.6e-6 \u7684\u76F8\u5BF9\u5DEE\uFF0C\u7B49\u4E8E\u6CA1\u505A\u3002
        // \u6539\u6210\u6309\u73AF\u5883\u7F29\u653E\u5E45\u5EA6\uFF1Asum \u540C\u6BD4\u653E\u5927\uFF0C\u76F8\u5BF9\u5DEE\u7B49\u4E8E\u589E\u76CA\u5DEE\uFF0C\u53EF\u6D4B\u4E14\u7A33\u5B9A\u3002
        // \u589E\u76CA\u843D\u5728 1\xB11%\uFF0C\u4E0E\u771F\u5B9E\u673A\u578B\u95F4\u7684\u7535\u5E73\u5DEE\u5F02\u540C\u91CF\u7EA7\u3002
        const gain = 1 + (((seedNum >>> 0) % 1000000) / 1000000 - 0.5) * 0.02;
        for (let i = 0; i < out.length; i += 97) out[i] += signAt(i, 11) * 1e-4;
        for (let i = 0; i < out.length; i++) out[i] *= gain;
        return out;
      } catch (e) { return src; }
    };
  }
  if (CFG.audioNoise && window.AnalyserNode) {
    const orig = AnalyserNode.prototype.getFloatFrequencyData;
    AnalyserNode.prototype.getFloatFrequencyData = function (arr) {
      orig.call(this, arr);
      for (let i = 0; i < arr.length; i += 97) arr[i] += rndAudio() * 1e-6;
    };
    const origByte = AnalyserNode.prototype.getByteFrequencyData;
    if (origByte) {
      AnalyserNode.prototype.getByteFrequencyData = function (arr) {
        origByte.call(this, arr);
        for (let i = 0; i < arr.length; i += 97) arr[i] = Math.max(0, Math.min(255, arr[i] + (rndAudio() < 0.5 ? 1 : -1)));
      };
    }
  }

  // ClientRects \u566A\u97F3
  if (CFG.rectsNoise && window.Element) {
    const orig = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      const r = orig.call(this);
      if (r.width === 0 || r.height === 0) return r;
      const d = () => (rndRects() - 0.5) * 0.0004;
      try { return new DOMRect(r.x + d(), r.y + d(), r.width + d(), r.height + d()); } catch (e) { return r; }
    };
  }

  // SpeechVoices
  if (CFG.speechNoise && window.speechSynthesis) {
    const orig = speechSynthesis.getVoices.bind(speechSynthesis);
    speechSynthesis.getVoices = function () {
      const list = orig();
      if (!list || !list.length) return list;
      const arr = Array.prototype.slice.call(list);
      // \u7A33\u5B9A\u6253\u4E71\uFF1A\u4FDD\u8BC1\u540C\u4E00\u73AF\u5883\u6BCF\u6B21\u987A\u5E8F\u4E00\u81F4
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rndSpeech() * (i + 1));
        const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      return arr;
    };
  }

  // \u5A92\u4F53\u8BBE\u5907\uFF1A\u4F2A\u9020\u6570\u91CF\u4E0E\u540D\u79F0
  if (CFG.mediaNoise && navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
    const orig = navigator.mediaDevices.enumerateDevices.bind(navigator.mediaDevices);
    navigator.mediaDevices.enumerateDevices = async function () {
      const real = await orig().catch(() => []);
      if (CFG.mediaByHost) return real;
      const mk = (kind, n, label) => Array.from({ length: n }, (_, i) => ({
        deviceId: 'default-' + kind + '-' + i,
        groupId: 'grp-' + kind,
        kind,
        label: label + ' ' + (i + 1)
      }));
      const out = [
        ...mk('audioinput', CFG.mediaAudioIn, 'Microphone'),
        ...mk('audiooutput', CFG.mediaAudioOut, 'Speakers'),
        ...mk('videoinput', CFG.mediaVideoIn, 'Camera')
      ];
      return out.length ? out : real;
    };
    if (navigator.mediaDevices.getUserMedia) {
      const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = function (c) {
        if (CFG.mediaVideoIn === 0 && c && c.video) return Promise.reject(new DOMException('Requested device not found', 'NotFoundError'));
        if (CFG.mediaAudioIn === 0 && c && c.audio) return Promise.reject(new DOMException('Requested device not found', 'NotFoundError'));
        return gum(c);
      };
    }
  }

  // WebGPU：伪装 WebGL 且未显式放行 WebGPU 时禁用 navigator.gpu，避免双显卡打架
  if (CFG.webgpu === 'off' || (CFG.webglMeta && CFG.webgpu === 'match')) {
    defProto(Navigator.prototype, 'gpu', () => undefined);
  }

  // \u5B57\u4F53\u63A2\u6D4B\uFF1A\u975E\u4E2D\u6587\u73AF\u5883\u4E00\u5F8B\u9690\u85CF\u4E2D\u6587\u7CFB\u7EDF\u5B57\u4F53\u3002
  if (document.fonts) {
    const cjkFonts = ['Microsoft YaHei', 'Microsoft JhengHei', 'SimSun', 'NSimSun', 'SimHei', 'KaiTi', 'FangSong', 'DengXian', 'PMingLiU', 'MingLiU', 'MS Gothic', 'Meiryo', 'Yu Gothic', 'Malgun Gothic'];
    const langs = Array.isArray(CFG.languages) ? CFG.languages : ['en-US'];
    const cjkEnv = langs.some(l => /^(zh|ja|ko)/i.test(String(l || '')));
    const origCheck = document.fonts.check.bind(document.fonts);
    document.fonts.check = function (font, text) {
      const name = String(font || '').replace(/["']/g, '');
      if (!cjkEnv && cjkFonts.some(f => name.indexOf(f) >= 0)) return false;
      return origCheck(font, text);
    };
  }

  // \u2014\u2014 \u53CD\u68C0\u6D4B\u52A0\u56FA 2\uFF1A\u5B57\u4F53\u5BBD\u5EA6\u522B\u9732\u9985 \u2014\u2014
  try {
    const cjkRe = /(Microsoft YaHei|Microsoft JhengHei|SimSun|NSimSun|SimHei|KaiTi|FangSong|DengXian|PMingLiU|MingLiU|MS Gothic|Meiryo|Yu Gothic|Malgun Gothic)/i;
    const langs2 = Array.isArray(CFG.languages) ? CFG.languages : ['en-US'];
    const cjkEnv = langs2.some(l => /^(zh|ja|ko)/i.test(String(l || '')));
    const proto = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
    if (!cjkEnv && proto && proto.measureText) {
      const origMeasure = proto.measureText;
      proto.measureText = function (text) {
        try {
          if (cjkRe.test(String(this.font || ''))) {
            const keep = this.font;
            this.font = String(keep).replace(cjkRe, 'Arial');
            const r = origMeasure.call(this, text);
            this.font = keep;
            return r;
          }
        } catch (e) {}
        return origMeasure.call(this, text);
      };
    }
  } catch (e) {}

  // \u2014\u2014 \u53CD\u68C0\u6D4B\u52A0\u56FA 1\uFF1A\u8865\u4E01\u51FD\u6570\u4F2A\u88C5\u6210\u539F\u751F\uFF08\u653E\u5728\u6240\u6709\u8865\u4E01\u4E4B\u540E\u7EDF\u4E00\u767B\u8BB0\uFF09 \u2014\u2014
  try {
    const nativeMask = new Map();
    const mark = (obj, key, name) => {
      try {
        if (obj && typeof obj[key] === 'function') nativeMask.set(obj[key], name || key);
      } catch (e) {}
    };
    const C2 = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
    const HC = window.HTMLCanvasElement && HTMLCanvasElement.prototype;
    const G1 = window.WebGLRenderingContext && WebGLRenderingContext.prototype;
    const G2 = window.WebGL2RenderingContext && WebGL2RenderingContext.prototype;
    ['getImageData', 'measureText'].forEach(k => mark(C2, k));
    ['toDataURL', 'toBlob'].forEach(k => mark(HC, k));
    ['getParameter', 'getExtension', 'readPixels'].forEach(k => { mark(G1, k); mark(G2, k); });
    mark(window.AudioBuffer && AudioBuffer.prototype, 'getChannelData');
    mark(window.AnalyserNode && AnalyserNode.prototype, 'getFloatFrequencyData');
    mark(window.AnalyserNode && AnalyserNode.prototype, 'getByteFrequencyData');
    mark(window.Element && Element.prototype, 'getBoundingClientRect');
    mark(window.speechSynthesis, 'getVoices');
    mark(navigator.mediaDevices, 'enumerateDevices');
    mark(navigator.mediaDevices, 'getUserMedia');
    mark(document.fonts, 'check');
    if (typeof window.Worker === 'function') nativeMask.set(window.Worker, 'Worker');
    const origTS = Function.prototype.toString;
    const fakeTS = function () {
      try { if (nativeMask.has(this)) return 'function ' + nativeMask.get(this) + '() { [native code] }'; } catch (e) {}
      return origTS.call(this);
    };
    nativeMask.set(fakeTS, 'toString');
    Object.defineProperty(fakeTS, 'name', { value: 'toString', configurable: true });
    Function.prototype.toString = fakeTS;
  } catch (e) {}

  // \u5C4F\u5E55\uFF1A\u5B9A\u4E49\u5728 Screen.prototype \u4E0A\uFF0C\u4E14\u4FDD\u8BC1 screen \u4E0D\u5C0F\u4E8E\u5F53\u524D\u7A97\u53E3\u5916\u5C3A\u5BF8\uFF08\u907F\u514D\u7A97\u53E3\u6BD4\u5C4F\u5E55\u5927\u7684\u7269\u7406\u77DB\u76FE\uFF09
  try {
    const sw = () => Math.max(CFG.screenWidth, window.outerWidth || 0);
    const sh = () => Math.max(CFG.screenHeight, window.outerHeight || 0);
    defProto(Screen.prototype, 'width', sw);
    defProto(Screen.prototype, 'height', sh);
    defProto(Screen.prototype, 'availWidth', sw);
    defProto(Screen.prototype, 'availHeight', () => Math.max(sh() - 40, window.outerHeight || 0));
    defProto(Screen.prototype, 'colorDepth', () => 24);
    defProto(Screen.prototype, 'pixelDepth', () => 24);
  } catch (e) {}
})();
`;
}

// src/main/repo.ts
var SHORT_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789";
function shortId(len = 7) {
  let s = "";
  for (let i = 0; i < len; i++) {
    if (i === 0) s += SHORT_ALPHABET[Math.floor(Math.random() * 26)];
    else s += SHORT_ALPHABET[Math.floor(Math.random() * SHORT_ALPHABET.length)];
  }
  return s;
}
function mapEnv(r) {
  let tags = [];
  try {
    tags = JSON.parse(r.tags || "[]");
  } catch {
    tags = [];
  }
  let fingerprint = {};
  try {
    fingerprint = JSON.parse(r.fingerprint || "{}");
  } catch {
    fingerprint = {};
  }
  return {
    id: r.id,
    seq: Number(r.seq),
    shortId: r.short_id,
    name: r.name,
    groupId: r.group_id,
    groupName: r.group_name || (r.group_id ? "" : "\u672A\u5206\u7EC4"),
    platform: r.platform,
    account: r.account,
    accountId: r.account_id,
    note: r.note,
    tags,
    proxyId: r.proxy_id,
    proxyLabel: r.proxy_label,
    proxyHost: r.proxy_host,
    proxyPort: r.proxy_port,
    // 出口 IP 实测值，来自 proxies.last_ip。未测过时原样是 null，
    // 不许用 host 兜底——界面上要能区分“还没测过”和“测出来就是这个值”。
    proxyLastIp: r.proxy_last_ip ?? null,
    fingerprint,
    cookie: r.cookie,
    startUrls: (() => {
      try {
        return JSON.parse(r.start_urls || "[]");
      } catch {
        return [];
      }
    })(),
    browser: r.browser,
    os: r.os,
    userAgent: r.user_agent || fingerprint.userAgent,
    status: r.status,
    running: false,
    lastStartedAt: r.last_open_at,
    createdAt: r.created_at,
    deletedAt: r.deleted_at
  };
}
var ENV_SELECT = `
SELECT e.*, g.name AS group_name, p.label AS proxy_label, p.host AS proxy_host, p.port AS proxy_port, p.last_ip AS proxy_last_ip
FROM envs e
LEFT JOIN groups g ON g.id = e.group_id
LEFT JOIN proxies p ON p.id = e.proxy_id
`;
var repo = {
  listGroups() {
    return db.prepare("SELECT * FROM groups ORDER BY sort ASC, created_at ASC").all().map((g) => ({
      id: g.id,
      name: g.name,
      note: g.note,
      createdAt: g.created_at,
      count: db.prepare("SELECT COUNT(*) AS c FROM envs WHERE group_id = ? AND deleted_at IS NULL").get(g.id).c
    }));
  },
  createGroup(name, note = "") {
    const id = import_node_crypto.default.randomUUID();
    db.prepare("INSERT INTO groups (id, name, note, created_at, sort) VALUES (?,?,?,?,?)").run(id, name, note, nowIso(), Date.now());
    return { id, name, note, createdAt: nowIso(), count: 0 };
  },
  renameGroup(id, name) {
    db.prepare("UPDATE groups SET name = ? WHERE id = ?").run(name, id);
  },
  removeGroup(id) {
    db.prepare("UPDATE envs SET group_id = NULL WHERE group_id = ?").run(id);
    db.prepare("DELETE FROM groups WHERE id = ?").run(id);
  },
  listEnvs(opts = {}) {
    let sql = ENV_SELECT + " WHERE " + (opts.deleted ? "e.deleted_at IS NOT NULL" : "e.deleted_at IS NULL");
    const args = [];
    if (opts.groupId && opts.groupId !== "all") {
      sql += " AND e.group_id = ?";
      args.push(opts.groupId);
    }
    if (opts.keyword) {
      sql += " AND (e.name LIKE ? OR e.short_id LIKE ? OR e.account LIKE ?)";
      const k = `%${opts.keyword}%`;
      args.push(k, k, k);
    }
    sql += " ORDER BY e.seq DESC";
    return db.prepare(sql).all(...args).map(mapEnv);
  },
  getEnv(id) {
    const row = db.prepare(ENV_SELECT + " WHERE e.id = ?").get(id);
    return row ? mapEnv(row) : null;
  },
  createEnvs(input) {
    const count = Math.max(1, Math.min(50, Number(input.count) || 1));
    const existing = db.prepare("SELECT MAX(seq) AS m FROM envs").get();
    let seq = Number(existing?.m || 0);
    const out = [];
    const baseName = (input.name || "\u672A\u547D\u540D\u73AF\u5883").trim();
    // 扫描全库已有环境的硬件画像/种子/MAC/主机名，确保每次新建与增加环境都 100% 与之前所有环境不同
    const usedPersonaCounts = /* @__PURE__ */ new Map();
    const usedSeeds = /* @__PURE__ */ new Set();
    const usedMacs = /* @__PURE__ */ new Set();
    const usedDevices = /* @__PURE__ */ new Set();
    let catalog200 = [];
    try {
      const { loadPersonas, deriveFuryCoreConfig } = require("./fury-personas.js");
      catalog200 = loadPersonas() || [];
      const activeRows = db.prepare("SELECT id, name, fingerprint FROM envs WHERE deleted_at IS NULL").all();
      for (const row of activeRows) {
        let efp = {};
        try { efp = JSON.parse(row.fingerprint || "{}"); } catch {}
        if (efp.seed) usedSeeds.add(String(efp.seed));
        if (efp.mac) usedMacs.add(String(efp.mac).toUpperCase());
        if (efp.deviceName) usedDevices.add(String(efp.deviceName).toUpperCase());
        let pid = String(efp.furyPersonaId || "").trim();
        if (!pid) {
          try {
            const derived = deriveFuryCoreConfig({ id: row.id, name: row.name }, efp, { forceDeviceScaleFactor: 1 });
            pid = derived?.meta?.personaId || "";
          } catch {}
        }
        if (pid) usedPersonaCounts.set(pid, (usedPersonaCounts.get(pid) || 0) + 1);
      }
    } catch {}
    const pickLeastUsedPersona = () => {
      if (!catalog200.length) return null;
      let minUse = Infinity;
      for (const p of catalog200) {
        const c = usedPersonaCounts.get(p.id) || 0;
        if (c < minUse) minUse = c;
      }
      const candidates = catalog200.filter((p) => (usedPersonaCounts.get(p.id) || 0) === minUse);
      const picked = candidates[import_node_crypto.default.randomInt(candidates.length)];
      if (picked) usedPersonaCounts.set(picked.id, (usedPersonaCounts.get(picked.id) || 0) + 1);
      return picked || null;
    };
    const nextUniqueSeed = () => {
      for (let t = 0; t < 32; t++) {
        const cand = "seed-" + import_node_crypto.default.randomBytes(6).toString("hex");
        if (!usedSeeds.has(cand)) {
          usedSeeds.add(cand);
          return cand;
        }
      }
      const fallback = "seed-" + import_node_crypto.default.randomUUID().replace(/-/g, "").slice(0, 12);
      usedSeeds.add(fallback);
      return fallback;
    };
    const nextUniqueMac = () => {
      const ouis = ["D8-BB-C1", "B4-2E-99", "04-D4-C4", "A8-A1-59", "70-85-C2", "3C-7C-3F", "F4-B5-20", "8C-EC-4B", "50-EB-F6", "E0-D5-5E"];
      for (let t = 0; t < 32; t++) {
        const oui = ouis[import_node_crypto.default.randomInt(ouis.length)];
        const b = import_node_crypto.default.randomBytes(3);
        const mac = `${oui}-${b[0].toString(16).padStart(2, "0")}-${b[1].toString(16).padStart(2, "0")}-${b[2].toString(16).padStart(2, "0")}`.toUpperCase();
        if (!usedMacs.has(mac)) {
          usedMacs.add(mac);
          return mac;
        }
      }
      return "D8-BB-C1-" + import_node_crypto.default.randomBytes(3).toString("hex").toUpperCase().match(/../g).join("-");
    };
    const nextUniqueDevice = () => {
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      const prefix = platformCompat.IS_MAC ? "MacBook-" : platformCompat.IS_LINUX ? "ubuntu-" : "DESKTOP-";
      for (let t = 0; t < 32; t++) {
        let suffix = "";
        for (let j = 0; j < 7; j++) suffix += chars[import_node_crypto.default.randomInt(chars.length)];
        const dev = `${prefix}${suffix}`;
        if (!usedDevices.has(dev)) {
          usedDevices.add(dev);
          return dev;
        }
      }
      return prefix + import_node_crypto.default.randomBytes(4).toString("hex").toUpperCase().slice(0, 7);
    };
    for (let i = 0; i < count; i++) {
      seq += 1;
      const id = import_node_crypto.default.randomUUID();
      const sid = shortId(7);
      const name = count > 1 ? `${baseName} ${i + 1}` : baseName;
      const fp = { ...input.fingerprint || {} };
      for (const k of ["ua", "userAgent", "browser", "os"]) delete fp[k];
      // 新建环境默认启用 mem8 种子策略与 1000 套真实硬件画像池；老环境不写此字段以保持既有硬件指纹不变
      fp.seedPolicy = "mem8";
      fp.furyCatalog = "v2";
      // 无论单建还是批量新建，确保每个新环境的 seed、1000 套硬件画像、MAC 与设备名都与之前全部环境不重样
      if (count > 1 || !fp.seed || usedSeeds.has(String(fp.seed))) {
        fp.seed = nextUniqueSeed();
      } else {
        usedSeeds.add(String(fp.seed));
      }
      const explicitPinned = count === 1 && fp.furyPersonaId && catalog200.some((p) => p.id === fp.furyPersonaId) && (usedPersonaCounts.get(fp.furyPersonaId) || 0) === 0;
      if (!explicitPinned) {
        const picked = pickLeastUsedPersona();
        if (picked) {
          fp.furyPersonaId = picked.id;
          const pCores = picked.cpu?.cores || 8;
          fp.cpu = pCores;
          fp.hardwareConcurrency = pCores;
          fp.memory = pCores <= 4 ? 4 : 8;
          fp.deviceMemory = fp.memory;
          fp.screenWidth = picked.screen?.width || 1920;
          fp.screenHeight = picked.screen?.height || 1080;
          fp.dpr = platformCompat.IS_MAC ? (picked.screen?.device_pixel_ratio || 2) : 1;
          fp.webglVendorName = picked.gpu?.webgl_vendor || fp.webglVendorName || "";
          fp.webglRenderer = picked.gpu?.webgl_renderer || fp.webglRenderer || "";
        } else {
          delete fp.furyPersonaId;
        }
      } else {
        usedPersonaCounts.set(fp.furyPersonaId, (usedPersonaCounts.get(fp.furyPersonaId) || 0) + 1);
      }
      if (count > 1 || !fp.mac || String(fp.mac).toUpperCase() === "BF-BE-CF-3F-ED-8B" || usedMacs.has(String(fp.mac).toUpperCase())) {
        fp.mac = nextUniqueMac();
      } else {
        usedMacs.add(String(fp.mac).toUpperCase());
      }
      if (count > 1 || !fp.deviceName || String(fp.deviceName).toUpperCase() === "DESKTOP-RRFX7M" || usedDevices.has(String(fp.deviceName).toUpperCase())) {
        fp.deviceName = nextUniqueDevice();
      } else {
        usedDevices.add(String(fp.deviceName).toUpperCase());
      }
      db.prepare(
        `INSERT INTO envs (id, seq, short_id, name, group_id, platform, account, account_id, note, tags, proxy_id, fingerprint, cookie, browser, os, user_agent, status, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
      ).run(
        id,
        seq,
        sid,
        name,
        input.groupId || null,
        input.platform || null,
        input.account || null,
        input.accountId || null,
        input.note || "",
        JSON.stringify(input.tags || []),
        input.proxyId || null,
        JSON.stringify({ ...fp, userAgent: input.userAgent || fp.userAgent || null }),
        input.cookie || null,
        input.browser || "chrome",
        input.os || platformCompat.defaultHostOsTag(),
        input.userAgent || null,
        "idle",
        nowIso()
      );
      out.push(repo.getEnv(id));
    }
    addEvent("info", "env", "create", `created ${count} environment(s)`, out[0]?.id);
    return out;
  },
  updateEnv(id, patch) {
    const cur = db.prepare("SELECT * FROM envs WHERE id = ?").get(id);
    if (!cur) throw new Error("\u73AF\u5883\u4E0D\u5B58\u5728");
    const curFp = JSON.parse(cur.fingerprint || "{}");
    const incomingFp = patch.fingerprint || null;
    if (curFp.locked === true && incomingFp && incomingFp.locked !== false) {
      const seedChanged = incomingFp.seed !== void 0 && String(incomingFp.seed || "") !== String(curFp.seed || "");
      const personaChanged = incomingFp.furyPersonaId !== void 0 && String(incomingFp.furyPersonaId || "") !== String(curFp.furyPersonaId || "");
      if (seedChanged || personaChanged) {
        throw new Error("\u8BE5\u5E97\u94FA\u73AF\u5883\u5DF2\u9501\u5B9A\u6307\u7EB9\u9632\u8BEF\u89E6\uFF0C\u7981\u6B62\u4FEE\u6539\u786C\u4EF6\u753B\u50CF\u6216\u91CD\u968F\u6307\u7EB9\uFF1B\u8BF7\u5148\u5728\u5217\u8868/\u7F16\u8F91\u9875\u89E3\u9501\u3002");
      }
    }
    const fp = { ...curFp, ...incomingFp || {} };
    const next = {
      name: patch.name ?? cur.name,
      group_id: patch.groupId ?? cur.group_id,
      platform: patch.platform ?? cur.platform,
      account: patch.account ?? cur.account,
      account_id: patch.accountId ?? cur.account_id,
      note: patch.note ?? cur.note,
      tags: patch.tags ? JSON.stringify(patch.tags) : cur.tags,
      proxy_id: patch.proxyId ?? cur.proxy_id,
      cookie: patch.cookie ?? cur.cookie,
      browser: patch.browser ?? cur.browser,
      os: patch.os ?? cur.os,
      user_agent: patch.userAgent ?? cur.user_agent,
      fingerprint: JSON.stringify(fp)
    };
    db.prepare(
      `UPDATE envs SET name=?, group_id=?, platform=?, account=?, account_id=?, note=?, tags=?, proxy_id=?, cookie=?, browser=?, os=?, user_agent=?, fingerprint=? WHERE id=?`
    ).run(
      next.name,
      next.group_id,
      next.platform,
      next.account,
      next.account_id,
      next.note,
      next.tags,
      next.proxy_id,
      next.cookie,
      next.browser,
      next.os,
      next.user_agent,
      next.fingerprint,
      id
    );
    addEvent("info", "env", "update", `updated ${next.name}`, id);
    return repo.getEnv(id);
  },
  deleteEnv(id) {
    if (!id) throw new Error("\u53C2\u6570\u9519\u8BEF\uFF1A\u7F3A\u5C11\u73AF\u5883 ID");
    const cur = db.prepare("SELECT fingerprint, name FROM envs WHERE id = ?").get(id);
    if (cur) {
      const curFp = JSON.parse(cur.fingerprint || "{}");
      if (curFp.locked === true) {
        throw new Error(`\u5E97\u94FA\u73AF\u5883\u300C${cur.name}\u300D\u5DF2\u9501\u5B9A\u9632\u8BEF\u5220\uFF0C\u8BF7\u5148\u89E3\u9501\u540E\u518D\u5220\u9664\u3002`);
      }
    }
    db.prepare("UPDATE envs SET deleted_at = ?, deleted_by = ? WHERE id = ?").run(nowIso(), "\u6211", id);
    addEvent("info", "env", "delete", "moved to recycle", id);
  },
  restoreEnv(id) {
    if (!id) throw new Error("\u53C2\u6570\u9519\u8BEF\uFF1A\u7F3A\u5C11\u73AF\u5883 ID");
    db.prepare("UPDATE envs SET deleted_at = NULL, deleted_by = NULL WHERE id = ?").run(id);
    addEvent("info", "env", "restore", "restored", id);
  },
  destroyEnv(id) {
    if (!id) throw new Error("\u53C2\u6570\u9519\u8BEF\uFF1A\u7F3A\u5C11\u73AF\u5883 ID");
    const cur = db.prepare("SELECT fingerprint, name FROM envs WHERE id = ?").get(id);
    if (cur) {
      const curFp = JSON.parse(cur.fingerprint || "{}");
      if (curFp.locked === true) {
        throw new Error(`\u5E97\u94FA\u73AF\u5883\u300C${cur.name}\u300D\u5DF2\u9501\u5B9A\u9632\u8BEF\u5220\uFF0C\u8BF7\u5148\u89E3\u9501\u540E\u518D\u5F7B\u5E95\u5220\u9664\u3002`);
      }
    }
    db.prepare("DELETE FROM envs WHERE id = ?").run(id);
    addEvent("info", "env", "destroy", "destroyed", id);
  },
  duplicateEnv(id) {
    const e = repo.getEnv(id);
    if (!e) throw new Error("\u73AF\u5883\u4E0D\u5B58\u5728");
    const fp = resampleFingerprint(e.fingerprint);
    delete fp.furyPersonaId;
    delete fp.seed;
    delete fp.mac;
    delete fp.deviceName;
    const noteLines = [e.note || ""];
    noteLines.push("\uFF08\u7531\u300C" + e.name + "\u300D\u590D\u5236\u800C\u6765\uFF1Acookie \u672A\u590D\u5236\uFF0C\u9700\u4EBA\u5DE5\u5BFC\u5165\u767B\u5F55\u6001\uFF1B\u4EE3\u7406\u672A\u7ED1\u5B9A\uFF0C\u9700\u91CD\u65B0\u9009\u62E9\uFF09");
    return repo.createEnvs({
      name: `${e.name} - \u526F\u672C`,
      groupId: e.groupId,
      tags: e.tags,
      note: noteLines.filter(Boolean).join("\n").slice(0, 2e3),
      platform: e.platform,
      account: e.account ? `${e.account} (\u526F\u672C)` : e.account,
      accountId: e.accountId,
      proxyId: null,
      browser: e.browser,
      os: e.os,
      userAgent: e.userAgent,
      fingerprint: fp
      // 注意：这里故意不传 cookie，createEnvs 会写 NULL
    })[0];
  },
  markStarted(id) {
    db.prepare("UPDATE envs SET last_open_at = ?, status = ? WHERE id = ?").run(nowIso(), "running", id);
  },
  markStopped(id) {
    db.prepare("UPDATE envs SET status = ? WHERE id = ?").run("idle", id);
  },
  listProxies() {
    return db.prepare("SELECT * FROM proxies ORDER BY created_at DESC").all().map((p) => ({
      id: p.id,
      label: p.label,
      type: p.type,
      host: p.host,
      port: p.port,
      username: p.username,
      password: p.password,
      lastIp: p.last_ip,
      lastCountry: p.last_country,
      lastCity: p.last_city || "",
      lastTimezone: p.last_timezone || "",
      lastLatency: p.last_latency || 0,
      lastMessage: p.last_message || "",
      lastCheckAt: p.last_check_at,
      lastResult: p.last_result,
      createdAt: p.created_at
    }));
  },
  saveProxy(input) {
    const id = input.id || import_node_crypto.default.randomUUID();
    if (input.id) {
      db.prepare("UPDATE proxies SET label=?, type=?, host=?, port=?, username=?, password=? WHERE id=?").run(
        input.label,
        input.type,
        input.host,
        Number(input.port),
        input.username || null,
        input.password || null,
        id
      );
    } else {
      db.prepare("INSERT INTO proxies (id,label,type,host,port,username,password,created_at) VALUES (?,?,?,?,?,?,?,?)").run(
        id,
        input.label || `${input.host}:${input.port}`,
        input.type || "http",
        input.host,
        Number(input.port),
        input.username || null,
        input.password || null,
        nowIso()
      );
    }
    return repo.listProxies().find((p) => p.id === id);
  },
  setProxyCheck(id, result) {
    db.prepare(
      "UPDATE proxies SET last_check_at=?, last_result=?, last_ip=?, last_country=?, last_city=?, last_timezone=?, last_latency=?, last_message=? WHERE id=?"
    ).run(
      nowIso(),
      result.ok ? "ok" : "fail",
      result.ip || null,
      result.country || null,
      result.city || "",
      result.timezone || "",
      Number(result.latency) || 0,
      result.message || "",
      id
    );
  },
  removeProxy(id) {
    db.prepare("UPDATE envs SET proxy_id = NULL WHERE proxy_id = ?").run(id);
    db.prepare("DELETE FROM proxies WHERE id = ?").run(id);
  },
  getSettings() {
    const rows = db.prepare("SELECT * FROM settings").all();
    const out = {};
    for (const r of rows) {
      try {
        out[r.key] = JSON.parse(r.value);
      } catch {
        out[r.key] = r.value;
      }
    }
    return out;
  },
  setSettings(patch) {
    const stmt = db.prepare("INSERT INTO settings (key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value");
    for (const [k, v] of Object.entries(patch)) stmt.run(k, JSON.stringify(v));
    return repo.getSettings();
  },
  listAccounts() {
    return db.prepare(
      `SELECT a.*, e.name AS env_name, e.short_id AS env_short
         FROM accounts a LEFT JOIN envs e ON e.id = a.env_id
         ORDER BY a.created_at DESC`
    ).all().map((r) => ({
      id: r.id,
      platform: r.platform,
      username: r.username,
      accountId: r.account_id,
      envId: r.env_id,
      envName: r.env_name || "",
      envShort: r.env_short || "",
      status: r.status,
      note: r.note,
      createdAt: r.created_at
    }));
  },
  saveAccount(input) {
    const id = input.id || import_node_crypto.default.randomUUID();
    if (input.id) {
      db.prepare("UPDATE accounts SET platform=?, username=?, account_id=?, env_id=?, status=?, note=? WHERE id=?").run(
        input.platform || "other",
        input.username || "",
        input.accountId || "",
        input.envId || null,
        input.status || "normal",
        input.note || "",
        id
      );
    } else {
      db.prepare(
        "INSERT INTO accounts (id,platform,username,account_id,env_id,status,note,created_at) VALUES (?,?,?,?,?,?,?,?)"
      ).run(
        id,
        input.platform || "other",
        input.username || "",
        input.accountId || "",
        input.envId || null,
        input.status || "normal",
        input.note || "",
        nowIso()
      );
    }
    addEvent("info", "account", input.id ? "update" : "create", input.username || id);
    return repo.listAccounts();
  },
  removeAccount(id) {
    db.prepare("DELETE FROM accounts WHERE id = ?").run(id);
  },
  listApps() {
    return db.prepare("SELECT * FROM apps ORDER BY sort ASC, created_at ASC").all().map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category,
      url: r.url,
      description: r.description,
      icon: r.icon,
      builtin: !!r.builtin,
      sort: r.sort,
      createdAt: r.created_at,
      installed: db.prepare("SELECT COUNT(*) AS c FROM env_apps WHERE app_id = ?").get(r.id).c
    }));
  },
  saveApp(input) {
    const id = input.id || import_node_crypto.default.randomUUID();
    if (input.id) {
      db.prepare("UPDATE apps SET name=?, category=?, url=?, description=?, icon=? WHERE id=?").run(
        input.name || "\u672A\u547D\u540D\u5E94\u7528",
        input.category || "\u5E38\u7528\u5DE5\u5177",
        input.url || "",
        input.description || "",
        input.icon || "",
        id
      );
    } else {
      db.prepare("INSERT INTO apps (id,name,category,url,description,icon,builtin,sort,created_at) VALUES (?,?,?,?,?,?,?,?,?)").run(
        id,
        input.name || "\u672A\u547D\u540D\u5E94\u7528",
        input.category || "\u5E38\u7528\u5DE5\u5177",
        input.url || "",
        input.description || "",
        input.icon || "",
        0,
        Date.now(),
        nowIso()
      );
    }
    return repo.listApps();
  },
  removeApp(id) {
    db.prepare("DELETE FROM env_apps WHERE app_id = ?").run(id);
    db.prepare("DELETE FROM apps WHERE id = ?").run(id);
  },
  appsByEnv(envId) {
    return db.prepare("SELECT app_id, installed_at FROM env_apps WHERE env_id = ?").all(envId).map((r) => ({ appId: r.app_id, installedAt: r.installed_at }));
  },
  installApp(envId, appId) {
    db.prepare("INSERT OR REPLACE INTO env_apps (env_id, app_id, installed_at) VALUES (?,?,?)").run(envId, appId, nowIso());
    addEvent("info", "app", "install", `install ${appId} -> ${envId}`, envId);
    return true;
  },
  uninstallApp(envId, appId) {
    db.prepare("DELETE FROM env_apps WHERE env_id = ? AND app_id = ?").run(envId, appId);
    return true;
  },
  listMembers() {
    return db.prepare("SELECT * FROM members ORDER BY joined_at ASC").all().map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      role: r.role,
      status: r.status,
      note: r.note,
      joinedAt: r.joined_at
    }));
  },
  saveMember(input) {
    const id = input.id || import_node_crypto.default.randomUUID();
    if (input.id) {
      db.prepare("UPDATE members SET name=?, email=?, role=?, status=?, note=? WHERE id=?").run(
        input.name || "",
        input.email || "",
        input.role || "\u6210\u5458",
        input.status || "normal",
        input.note || "",
        id
      );
    } else {
      db.prepare("INSERT INTO members (id,name,email,role,status,note,joined_at) VALUES (?,?,?,?,?,?,?)").run(
        id,
        input.name || "\u65B0\u6210\u5458",
        input.email || "",
        input.role || "\u6210\u5458",
        input.status || "normal",
        input.note || "",
        nowIso()
      );
    }
    addEvent("info", "team", input.id ? "update" : "invite", input.name || "");
    return repo.listMembers();
  },
  removeMember(id) {
    db.prepare("DELETE FROM members WHERE id = ?").run(id);
  },
  listAutomations() {
    return db.prepare("SELECT * FROM automations ORDER BY created_at DESC").all().map((r) => ({
      id: r.id,
      name: r.name,
      envIds: (() => {
        try {
          return JSON.parse(r.env_ids || "[]");
        } catch {
          return [];
        }
      })(),
      steps: (() => {
        try {
          return JSON.parse(r.steps || "[]");
        } catch {
          return [];
        }
      })(),
      repeat: r.repeat,
      enabled: !!r.enabled,
      lastRunAt: r.last_run_at,
      lastResult: r.last_result,
      createdAt: r.created_at
    }));
  },
  saveAutomation(input) {
    const id = input.id || import_node_crypto.default.randomUUID();
    const envIds = JSON.stringify(input.envIds || []);
    const steps = JSON.stringify(input.steps || []);
    if (input.id) {
      db.prepare("UPDATE automations SET name=?, env_ids=?, steps=?, repeat=?, enabled=? WHERE id=?").run(
        input.name || "\u672A\u547D\u540D\u4EFB\u52A1",
        envIds,
        steps,
        input.repeat || "none",
        input.enabled === false ? 0 : 1,
        id
      );
    } else {
      db.prepare("INSERT INTO automations (id,name,env_ids,steps,repeat,enabled,created_at) VALUES (?,?,?,?,?,?,?)").run(
        id,
        input.name || "\u672A\u547D\u540D\u4EFB\u52A1",
        envIds,
        steps,
        input.repeat || "none",
        input.enabled === false ? 0 : 1,
        nowIso()
      );
    }
    return repo.listAutomations();
  },
  removeAutomation(id) {
    db.prepare("DELETE FROM automations WHERE id = ?").run(id);
  },
  markAutomationRun(id, result) {
    db.prepare("UPDATE automations SET last_run_at=?, last_result=? WHERE id=?").run(nowIso(), result, id);
  },
  listRunLogs(limit = 300) {
    return db.prepare("SELECT * FROM run_logs ORDER BY id DESC LIMIT ?").all(limit).map((r) => ({
      id: r.id,
      ts: r.ts,
      scope: r.scope,
      target: r.target,
      status: r.status,
      message: r.message,
      costMs: r.cost_ms
    }));
  },
  addRunLog(scope, target, status, message, costMs = 0) {
    db.prepare("INSERT INTO run_logs (ts,scope,target,status,message,cost_ms) VALUES (?,?,?,?,?,?)").run(
      nowIso(),
      scope,
      target,
      status,
      message,
      Math.round(costMs)
    );
  },
  clearRunLogs() {
    db.prepare("DELETE FROM run_logs").run();
  },
  listTags() {
    return db.prepare("SELECT * FROM tags ORDER BY created_at ASC").all().map((r) => ({
      id: r.id,
      name: r.name,
      color: r.color,
      count: db.prepare("SELECT COUNT(*) AS c FROM envs WHERE tags LIKE ? AND deleted_at IS NULL").get(`%${r.name}%`).c
    }));
  },
  saveTag(input) {
    const id = input.id || import_node_crypto.default.randomUUID();
    if (input.id) {
      db.prepare("UPDATE tags SET name=?, color=? WHERE id=?").run(input.name, input.color || "blue", id);
    } else {
      db.prepare("INSERT INTO tags (id,name,color,created_at) VALUES (?,?,?,?)").run(id, input.name, input.color || "blue", nowIso());
    }
    return repo.listTags();
  },
  removeTag(id) {
    db.prepare("DELETE FROM tags WHERE id = ?").run(id);
  },
  exportEnvs(ids) {
    const all = repo.listEnvs({});
    const pick = ids?.length ? all.filter((e) => ids.includes(e.id)) : all;
    return pick.map((e) => ({
      name: e.name,
      group: e.groupName,
      platform: e.platform,
      account: e.account,
      accountId: e.accountId,
      note: e.note,
      tags: e.tags,
      browser: e.browser,
      os: e.os,
      userAgent: e.userAgent,
      fingerprint: e.fingerprint,
      startUrls: e.startUrls
    }));
  },
  importEnvs(list) {
    let n = 0;
    for (const item of list || []) {
      if (!item || !item.name) continue;
      repo.createEnvs({
        name: item.name,
        platform: item.platform,
        account: item.account,
        accountId: item.accountId,
        note: item.note,
        tags: item.tags,
        browser: item.browser,
        os: item.os,
        userAgent: item.userAgent,
        fingerprint: item.fingerprint
      });
      n += 1;
    }
    return n;
  },
  bulkTags(ids, tags, mode = "add") {
    for (const id of ids) {
      const row = db.prepare("SELECT tags FROM envs WHERE id = ?").get(id);
      if (!row) continue;
      let cur = [];
      try {
        cur = JSON.parse(row.tags || "[]");
      } catch {
        cur = [];
      }
      const next = mode === "set" ? tags : Array.from(/* @__PURE__ */ new Set([...cur, ...tags]));
      db.prepare("UPDATE envs SET tags = ? WHERE id = ?").run(JSON.stringify(next), id);
    }
    return true;
  },
  bulkGroup(ids, groupId) {
    for (const id of ids) db.prepare("UPDATE envs SET group_id = ? WHERE id = ?").run(groupId, id);
    return true;
  },
  bulkProxy(ids, proxyId) {
    for (const id of ids) db.prepare("UPDATE envs SET proxy_id = ? WHERE id = ?").run(proxyId, id);
    return true;
  },
  counts() {
    const env = db.prepare("SELECT COUNT(*) AS c FROM envs WHERE deleted_at IS NULL").get().c;
    const proxies = db.prepare("SELECT COUNT(*) AS c FROM proxies").get().c;
    const members = db.prepare("SELECT COUNT(*) AS c FROM members").get().c;
    const accounts = db.prepare("SELECT COUNT(*) AS c FROM accounts").get().c;
    const running2 = db.prepare("SELECT COUNT(*) AS c FROM envs WHERE status = 'running' AND deleted_at IS NULL").get().c;
    return { envUsed: env, envTotal: 10, users: members + 1, userTotal: 10, proxies, accounts, running: running2, expire: "\u6C38\u4E45" };
  }
};
function seedCatalog() {
  const appCount = db.prepare("SELECT COUNT(*) AS c FROM apps").get().c;
  if (appCount === 0) {
    const presets = [
      ["TikTok \u521B\u4F5C\u8005\u4E2D\u5FC3", "\u793E\u5A92", "https://www.tiktok.com/@me", "TikTok \u8D26\u53F7\u6570\u636E\u4E0E\u4F5C\u54C1\u7BA1\u7406", "tiktok"],
      ["Facebook \u5546\u52A1\u5957\u4EF6", "\u793E\u5A92", "https://business.facebook.com/", "\u4E3B\u9875\u3001\u5E7F\u544A\u4E0E\u6D88\u606F\u7EDF\u4E00\u5165\u53E3", "facebook"],
      ["Instagram \u4E13\u4E1A\u4E2D\u5FC3", "\u793E\u5A92", "https://business.instagram.com/", "IG \u8D26\u53F7\u8FD0\u8425\u4E0E\u6570\u636E", "instagram"],
      ["X \u521B\u4F5C\u8005\u5DE5\u4F5C\u5BA4", "\u793E\u5A92", "https://studio.x.com/", "\u63A8\u6587\u5206\u6790\u4E0E\u521B\u4F5C\u5DE5\u5177", "x"],
      ["YouTube \u5DE5\u4F5C\u5BA4", "\u793E\u5A92", "https://studio.youtube.com/", "\u9891\u9053\u89C6\u9891\u7BA1\u7406\u4E0E\u6570\u636E", "youtube"],
      ["Amazon \u5356\u5BB6\u540E\u53F0", "\u7535\u5546", "https://sellercentral.amazon.com/", "Listing\u3001\u8BA2\u5355\u4E0E\u5E7F\u544A", "amazon"],
      ["Shopee \u5356\u5BB6\u4E2D\u5FC3", "\u7535\u5546", "https://seller.shopee.com/", "\u4E1C\u5357\u4E9A\u5E97\u94FA\u8FD0\u8425\u540E\u53F0", "shopee"],
      ["TikTok Shop \u5356\u5BB6\u4E2D\u5FC3", "\u7535\u5546", "https://seller.tiktok.com/", "TikTok \u5E97\u94FA\u8BA2\u5355\u4E0E\u5546\u54C1", "tiktokshop"],
      ["Google Ads", "\u6295\u653E", "https://ads.google.com/", "\u641C\u7D22\u4E0E\u5C55\u793A\u5E7F\u544A\u6295\u653E", "google"],
      ["Meta \u5E7F\u544A\u7BA1\u7406", "\u6295\u653E", "https://adsmanager.facebook.com/", "FB/IG \u5E7F\u544A\u6295\u653E\u540E\u53F0", "meta"],
      ["Google Analytics", "\u5206\u6790", "https://analytics.google.com/", "\u7AD9\u70B9\u6D41\u91CF\u4E0E\u8F6C\u5316\u5206\u6790", "ga"],
      ["SimilarWeb", "\u5206\u6790", "https://www.similarweb.com/", "\u7ADE\u54C1\u6D41\u91CF\u7ED3\u6784\u5206\u6790", "similarweb"],
      ["Canva \u8BBE\u8BA1", "\u521B\u4F5C", "https://www.canva.com/", "\u7D20\u6750\u4E0E\u56FE\u7247\u6279\u91CF\u5236\u4F5C", "canva"],
      ["\u526A\u6620\u4E13\u4E1A\u7248\u7F51\u9875\u7248", "\u521B\u4F5C", "https://www.capcut.com/", "\u77ED\u89C6\u9891\u526A\u8F91\u4E0E\u6A21\u677F", "capcut"],
      ["Google \u7FFB\u8BD1", "\u5E38\u7528\u5DE5\u5177", "https://translate.google.com/", "\u591A\u8BED\u8A00\u7FFB\u8BD1", "translate"],
      ["\u90AE\u7BB1 - Gmail", "\u5E38\u7528\u5DE5\u5177", "https://mail.google.com/", "Gmail \u6536\u53D1\u4E0E\u7B5B\u9009", "gmail"]
    ];
    const ins = db.prepare(
      "INSERT INTO apps (id,name,category,url,description,icon,builtin,sort,created_at) VALUES (?,?,?,?,?,?,?,?,?)"
    );
    let i = 0;
    for (const [name, category, url, description, icon] of presets) {
      ins.run(import_node_crypto.default.randomUUID(), name, category, url, description, icon, 1, i++, nowIso());
    }
  }
  const tagCount = db.prepare("SELECT COUNT(*) AS c FROM tags").get().c;
  if (tagCount === 0) {
    const ins = db.prepare("INSERT INTO tags (id,name,color,created_at) VALUES (?,?,?,?)");
    for (const [n, c] of [
      ["\u4E3B\u53F7", "red"],
      ["\u5C0F\u53F7", "orange"],
      ["\u5907\u7528", "gray"],
      ["\u5DF2\u517B\u53F7", "green"]
    ]) {
      ins.run(import_node_crypto.default.randomUUID(), n, c, nowIso());
    }
  }
  const memberCount = db.prepare("SELECT COUNT(*) AS c FROM members").get().c;
  if (memberCount === 0) {
    db.prepare("INSERT INTO members (id,name,email,role,status,note,joined_at) VALUES (?,?,?,?,?,?,?)").run(
      import_node_crypto.default.randomUUID(),
      "\u6211\uFF08\u672C\u673A\u7BA1\u7406\u5458\uFF09",
      "local@matrixdesk",
      "\u7BA1\u7406\u5458",
      "normal",
      "\u672C\u5730\u9ED8\u8BA4\u8D26\u53F7",
      nowIso()
    );
  }
}
function seedIfEmpty() {
  const gCount = db.prepare("SELECT COUNT(*) AS c FROM groups").get().c;
  if (gCount === 0) {
    db.prepare("INSERT INTO groups (id, name, note, created_at, sort) VALUES (?,?,?,?,?)").run(
      import_node_crypto.default.randomUUID(),
      "\u672A\u5206\u7EC4",
      "\u7CFB\u7EDF\u9ED8\u8BA4\u751F\u6210",
      nowIso(),
      0
    );
  }
}

// src/main/ipc.ts
var import_electron4 = require("electron");
var import_node_fs7 = __toESM(require("node:fs"));
var import_node_path7 = __toESM(require("node:path"));
var import_node_crypto3 = __toESM(require("node:crypto"));

// src/main/ipGeo.ts
var import_node_net2 = __toESM(require("node:net"));
var import_node_tls = __toESM(require("node:tls"));

// src/main/tunnel.ts
var import_node_net = __toESM(require("node:net"));
function openTunnel(cfg, host, port2) {
  return cfg.type === "socks5" ? socksTunnel(cfg, host, port2) : httpTunnel(cfg, host, port2);
}
function httpTunnel(cfg, host, port2) {
  return new Promise((resolve, reject) => {
    const sock = import_node_net.default.connect({ host: cfg.host, port: cfg.port });
    const timer = setTimeout(() => {
      sock.destroy();
      reject(new Error("proxy connect timeout"));
    }, 2e4);
    sock.once("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    sock.once("connect", () => {
      const auth = cfg.username && cfg.password ? "Proxy-Authorization: Basic " + Buffer.from(`${cfg.username}:${cfg.password}`).toString("base64") + "\r\n" : "";
      sock.write(`CONNECT ${host}:${port2} HTTP/1.1\r
Host: ${host}:${port2}\r
${auth}Proxy-Connection: keep-alive\r
\r
`);
      let buf = Buffer.alloc(0);
      const onData = (chunk) => {
        buf = Buffer.concat([buf, chunk]);
        const idx = buf.indexOf("\r\n\r\n");
        if (idx < 0) {
          if (buf.length > 64 * 1024) {
            sock.destroy();
            clearTimeout(timer);
            reject(new Error("proxy response too large"));
          }
          return;
        }
        sock.removeListener("data", onData);
        clearTimeout(timer);
        const head = buf.subarray(0, idx).toString("latin1");
        if (!/^HTTP\/1\.[01] 200/i.test(head)) return reject(new Error("proxy refused: " + head.split("\r\n")[0]));
        const rest = buf.subarray(idx + 4);
        sock.pause();
        if (rest.length) sock.unshift(rest);
        resolve(sock);
      };
      sock.on("data", onData);
    });
  });
}
function socksTunnel(cfg, host, port2) {
  return new Promise((resolve, reject) => {
    const sock = import_node_net.default.connect({ host: cfg.host, port: cfg.port });
    let buf = Buffer.alloc(0);
    let stage = "greet";
    let settled = false;
    const fail = (msg) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      sock.removeListener("data", onData);
      sock.destroy();
      reject(new Error("socks: " + msg));
    };
    const timer = setTimeout(() => fail("handshake timeout"), 2e4);
    sock.once("error", (e) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(e);
    });
    function sendConnect() {
      const hb = Buffer.from(host);
      const portBuf = Buffer.alloc(2);
      portBuf.writeUInt16BE(port2);
      sock.write(Buffer.concat([Buffer.from([5, 1, 0, 3, hb.length]), hb, portBuf]));
    }
    function pump() {
      if (settled) return;
      if (stage === "greet") {
        if (buf.length < 2) return;
        const method = buf[1];
        buf = buf.subarray(2);
        if (method === 255) return fail("no acceptable auth method");
        if (method === 2) {
          const u = Buffer.from(cfg.username || "");
          const p = Buffer.from(cfg.password || "");
          sock.write(Buffer.concat([Buffer.from([1, u.length]), u, Buffer.from([p.length]), p]));
          stage = "auth";
        } else {
          sendConnect();
          stage = "connect";
        }
        return pump();
      }
      if (stage === "auth") {
        if (buf.length < 2) return;
        const status = buf[1];
        buf = buf.subarray(2);
        if (status !== 0) return fail("auth failed code=" + status);
        sendConnect();
        stage = "connect";
        return pump();
      }
      if (stage === "connect") {
        if (buf.length < 4) return;
        const rep = buf[1];
        const atyp = buf[3];
        let total = 0;
        if (atyp === 1) total = 4 + 4 + 2;
        else if (atyp === 3) {
          if (buf.length < 5) return;
          total = 4 + 1 + buf[4] + 2;
        } else if (atyp === 4) total = 4 + 16 + 2;
        else return fail("bad atyp " + atyp);
        if (buf.length < total) return;
        const leftover = buf.subarray(total);
        buf = Buffer.alloc(0);
        if (rep !== 0) return fail("connect failed code=" + rep);
        settled = true;
        stage = "done";
        clearTimeout(timer);
        sock.removeListener("data", onData);
        sock.pause();
        if (leftover.length) sock.unshift(leftover);
        resolve(sock);
      }
    }
    const onData = (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      pump();
    };
    sock.once("connect", () => {
      if (sock.destroyed || settled) return;
      const methods = cfg.username && cfg.password ? [0, 2] : [0];
      sock.write(Buffer.from([5, methods.length, ...methods]));
    });
    sock.on("data", onData);
  });
}

// src/main/ipGeo.ts
function cleanCoord(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  return n;
}
function cleanLatLon(lat, lon) {
  const la = cleanCoord(lat);
  const lo = cleanCoord(lon);
  if (la === null || lo === null) return { latitude: null, longitude: null };
  if (la === 0 && lo === 0) return { latitude: null, longitude: null };
  if (la < -90 || la > 90 || lo < -180 || lo > 180) return { latitude: null, longitude: null };
  return { latitude: la, longitude: lo };
}
var cache = /* @__PURE__ */ new Map();
var TTL = 10 * 60 * 1e3;
function keyOf(proxy) {
  if (!proxy?.host) return "direct";
  return `${proxy.type}://${proxy.host}:${proxy.port}`;
}
function decodeChunked(s) {
  let out = "";
  let i = 0;
  while (i < s.length) {
    const nl = s.indexOf("\r\n", i);
    if (nl < 0) break;
    const size = parseInt(s.slice(i, nl).trim(), 16);
    if (!Number.isFinite(size) || size <= 0) break;
    const start = nl + 2;
    out += s.slice(start, start + size);
    i = start + size + 2;
  }
  return out;
}
function httpsGet(proxy, host, path9, timeout = 12e3, redirects = 0) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("ip lookup timeout")), timeout);
    let settled = false;
    const fail = (e) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(e instanceof Error ? e : new Error(String(e)));
    };
    const run = (sock) => {
      const sec = import_node_tls.default.connect({ socket: sock, servername: host, rejectUnauthorized: false });
      sec.once("secureConnect", () => {
        sec.write(
          `GET ${path9} HTTP/1.1\r
Host: ${host}\r
Accept: application/json\r
User-Agent: MatrixDesk/1.0\r
Connection: close\r
\r
`
        );
      });
      let raw = "";
      sec.on("data", (d) => raw += d.toString("utf8"));
      sec.on("end", () => {
        if (settled) return;
        const headEnd = raw.indexOf("\r\n\r\n");
        const head = headEnd >= 0 ? raw.slice(0, headEnd) : raw;
        const body = headEnd >= 0 ? raw.slice(headEnd + 4) : "";
        const status = Number((head.match(/^HTTP\/1\.[01]\s+(\d{3})/) || [])[1] || 0);
        if (status >= 300 && status < 400) {
          const loc = (head.match(/^location:\s*(\S+)/im) || [])[1] || "";
          if (!loc) return fail(new Error(`redirect ${status} without location`));
          if (redirects >= 3) return fail(new Error(`too many redirects (${redirects})`));
          let url;
          try {
            url = new URL(loc, `https://${host}${path9}`);
          } catch {
            return fail(new Error(`bad redirect location: ${loc}`));
          }
          if (url.protocol !== "https:") return fail(new Error(`refuse non-https redirect: ${url.href}`));
          settled = true;
          clearTimeout(timer);
          sec.destroy();
          httpsGet(proxy, url.hostname, url.pathname + url.search, timeout, redirects + 1).then(resolve, reject);
          return;
        }
        settled = true;
        clearTimeout(timer);
        if (!body) return reject(new Error(`empty ip response (status ${status})`));
        const chunked = /^transfer-encoding:\s*chunked/im.test(head);
        resolve(chunked ? decodeChunked(body) : body);
      });
      sec.once("error", fail);
    };
    if (proxy?.host) {
      openTunnel(proxy, host, 443).then(run).catch(fail);
    } else {
      const sock = import_node_net2.default.connect({ host, port: 443 });
      sock.once("connect", () => run(sock));
      sock.once("error", fail);
    }
  });
}
async function fromIpwho(proxy) {
  const body = await httpsGet(proxy, "ipwho.is", "/");
  const d = JSON.parse(body);
  if (!d || d.success === false) return null;
  return {
    ip: d.ip,
    country: d.country || "",
    countryCode: (d.country_code || "").toUpperCase(),
    region: d.region || "",
    city: d.city || "",
    timezone: d.timezone?.id || "",
    ...cleanLatLon(d.latitude, d.longitude),
    isp: d.connection?.isp || "",
    source: "ipwho.is"
  };
}
async function fromIpinfo(proxy) {
  const body = await httpsGet(proxy, "ipinfo.io", "/json");
  const d = JSON.parse(body);
  if (!d?.ip) return null;
  const [lat, lon] = String(d.loc || ",").split(",").map(Number);
  return {
    ip: d.ip,
    country: d.country || "",
    countryCode: (d.country || "").toUpperCase(),
    region: d.region || "",
    city: d.city || "",
    timezone: d.timezone || "",
    ...cleanLatLon(lat, lon),
    isp: d.org || "",
    source: "ipinfo.io"
  };
}
async function fromIpapiCo(proxy) {
  const body = await httpsGet(proxy, "ipapi.co", "/json/");
  const d = JSON.parse(body);
  if (!d || d.error || !d.ip) return null;
  return {
    ip: d.ip,
    country: d.country_name || "",
    countryCode: String(d.country_code || "").toUpperCase(),
    region: d.region || "",
    city: d.city || "",
    timezone: d.timezone || "",
    ...cleanLatLon(d.latitude, d.longitude),
    isp: d.org || "",
    source: "ipapi.co"
  };
}
async function fromFreeIpapi(proxy) {
  const body = await httpsGet(proxy, "freeipapi.com", "/api/json");
  const d = JSON.parse(body);
  if (!d || !d.ipAddress) return null;
  const tzList = Array.isArray(d.timeZones) ? d.timeZones.filter((x) => typeof x === "string") : [];
  const tz = d.timeZone || (tzList.length === 1 ? tzList[0] : "");
  return {
    ip: d.ipAddress,
    country: d.countryName || "",
    countryCode: String(d.countryCode || "").toUpperCase(),
    region: d.regionName || "",
    city: d.cityName || "",
    timezone: tz,
    ...cleanLatLon(d.latitude, d.longitude),
    isp: "",
    source: "freeipapi.com"
  };
}
async function fromIpify(proxy) {
  const body = (await httpsGet(proxy, "api.ipify.org", "/?format=json")).trim();
  let ip = "";
  try {
    const d = JSON.parse(body);
    ip = String(d?.ip || "");
  } catch {
    ip = body.split(/\s+/)[0] || "";
  }
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return null;
  return {
    ip,
    country: "",
    countryCode: "",
    region: "",
    city: "",
    timezone: "",
    // 只给 IP，没有地理信息 —— 坐标必须留空，不能写 0,0
    latitude: null,
    longitude: null,
    isp: "",
    source: "api.ipify.org"
  };
}
async function lookupGeo(proxy, opts = {}) {
  const k = keyOf(proxy);
  const hit = cache.get(k);
  if (!opts.force && hit && Date.now() - hit.at < TTL) return hit.geo;
  const providers = [fromIpwho, fromIpinfo, fromIpapiCo, fromFreeIpapi, fromIpify];
  for (const p of providers) {
    try {
      const geo = await p(proxy);
      if (geo?.ip) {
        cache.set(k, { at: Date.now(), geo });
        return geo;
      }
    } catch (e) {
      log.warn("ipgeo", `${p.name} failed: ${e?.message}`);
    }
  }
  cache.set(k, { at: Date.now(), geo: null });
  return null;
}
var LANG_BY_COUNTRY = {
  US: ["en-US", "en"],
  GB: ["en-GB", "en"],
  CA: ["en-CA", "en", "fr-CA"],
  AU: ["en-AU", "en"],
  NZ: ["en-NZ", "en"],
  IE: ["en-IE", "en"],
  DE: ["de-DE", "de", "en"],
  FR: ["fr-FR", "fr", "en"],
  ES: ["es-ES", "es", "en"],
  IT: ["it-IT", "it", "en"],
  NL: ["nl-NL", "nl", "en"],
  BR: ["pt-BR", "pt", "en"],
  PT: ["pt-PT", "pt", "en"],
  MX: ["es-MX", "es", "en"],
  AR: ["es-AR", "es", "en"],
  JP: ["ja-JP", "ja", "en"],
  KR: ["ko-KR", "ko", "en"],
  TW: ["zh-TW", "zh", "en"],
  HK: ["zh-HK", "zh", "en"],
  SG: ["en-SG", "en", "zh"],
  MY: ["ms-MY", "en", "zh"],
  TH: ["th-TH", "th", "en"],
  VN: ["vi-VN", "vi", "en"],
  ID: ["id-ID", "id", "en"],
  PH: ["en-PH", "en", "tl"],
  IN: ["en-IN", "en", "hi"],
  AE: ["ar-AE", "ar", "en"],
  SA: ["ar-SA", "ar", "en"],
  TR: ["tr-TR", "tr", "en"],
  RU: ["ru-RU", "ru", "en"],
  PL: ["pl-PL", "pl", "en"],
  SE: ["sv-SE", "sv", "en"],
  NO: ["nb-NO", "nb", "en"],
  DK: ["da-DK", "da", "en"],
  FI: ["fi-FI", "fi", "en"],
  CH: ["de-CH", "de", "fr", "en"],
  AT: ["de-AT", "de", "en"],
  BE: ["nl-BE", "nl", "fr", "en"],
  ZA: ["en-ZA", "en"],
  NG: ["en-NG", "en"],
  EG: ["ar-EG", "ar", "en"],
  IL: ["he-IL", "he", "en"],
  CN: ["zh-CN", "zh"],
  HK_CN: ["zh-HK", "zh", "en"]
};
function languagesForCountry(code) {
  return LANG_BY_COUNTRY[code?.toUpperCase()] || ["en-US", "en"];
}

// src/main/sshProxy.ts
var import_node_net3 = __toESM(require("node:net"));
var import_node_path3 = __toESM(require("node:path"));
var import_node_fs3 = __toESM(require("node:fs"));
function LOG(...args) {
  try {
    const logDir = paths?.logs || import_node_path3.default.dirname(process.execPath);
    import_node_fs3.default.mkdirSync(logDir, { recursive: true });
    import_node_fs3.default.appendFileSync(import_node_path3.default.join(logDir, "sshproxy.log"), (/* @__PURE__ */ new Date()).toISOString() + " " + args.map(String).join(" ") + "\n");
  } catch {
  }
}
var ClientCtor = null;
function loadSsh2() {
  if (ClientCtor) return ClientCtor;
  const cands = [
    import_node_path3.default.join(process.resourcesPath || "", "app.asar.unpacked", "node_modules", "ssh2"),
    "ssh2"
  ];
  let lastErr = null;
  for (const c of cands) {
    try {
      ClientCtor = require(c).Client;
      return ClientCtor;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error("ssh2 not found");
}
var cache2 = /* @__PURE__ */ new Map();
var POOL = 3;
function socksServer(conns) {
  let rr = 0;
  return new Promise((resolve, reject) => {
    const server2 = import_node_net3.default.createServer((sock) => {
      try {
        sock.setNoDelay(true);
      } catch {
      }
      let phase = "greet";
      let buf = Buffer.alloc(0);
      sock.on("data", (d) => {
        buf = Buffer.concat([buf, d]);
        if (phase === "greet") {
          if (buf.length < 2 || buf.length < 2 + buf[1]) return;
          sock.write(Buffer.from([5, 0]));
          buf = Buffer.alloc(0);
          phase = "req";
          return;
        }
        if (phase !== "req") return;
        if (buf.length < 5) return;
        const atyp = buf[3];
        let host = "";
        let off = 4;
        if (atyp === 1) {
          if (buf.length < 10) return;
          host = Array.from(buf.slice(4, 8)).join(".");
          off = 8;
        } else if (atyp === 3) {
          const len = buf[4];
          if (buf.length < 7 + len) return;
          host = buf.slice(5, 5 + len).toString();
          off = 5 + len;
        } else {
          try {
            sock.end(Buffer.from([5, 8, 0, 1, 0, 0, 0, 0, 0, 0]));
          } catch {
          }
          return;
        }
        const port2 = buf.readUInt16BE(off);
        phase = "stream";
        const start = rr++ % conns.length;
        const tryOnce = (attempt) => {
          const conn = conns[(start + attempt) % conns.length];
          conn.forwardOut("127.0.0.1", 0, host, port2, (err, stream) => {
            if (err) {
              if (attempt < 2) {
                tryOnce(attempt + 1);
                return;
              }
              LOG("forwardOut err", String(err && err.message), host);
              try {
                sock.end(Buffer.from([5, 5, 0, 1, 0, 0, 0, 0, 0, 0]));
              } catch {
              }
              return;
            }
            try {
              sock.write(Buffer.from([5, 0, 0, 1, 0, 0, 0, 0, 0, 0]));
            } catch {
              return;
            }
            const rest = buf.slice(off + 2);
            if (rest.length) {
              try {
                stream.write(rest);
              } catch {
              }
            }
            sock.pipe(stream);
            stream.pipe(sock);
            sock.on("error", () => {
              try {
                stream.destroy();
              } catch {
              }
            });
            stream.on("error", () => {
              try {
                sock.destroy();
              } catch {
              }
            });
          });
        };
        tryOnce(0);
        buf = Buffer.alloc(0);
      });
      sock.on("error", () => {
      });
    });
    server2.once("error", reject);
    server2.listen(0, "127.0.0.1", () => resolve(server2.address().port));
  });
}
function connectOne(Client, proxy) {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    const timer = setTimeout(() => reject(new Error("SSH connect timeout")), 2e4);
    conn.on("ready", () => {
      clearTimeout(timer);
      resolve(conn);
    });
    conn.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    conn.connect({
      host: proxy.host,
      port: Number(proxy.port) || 22,
      username: proxy.username || "root",
      password: proxy.password || void 0,
      readyTimeout: 2e4,
      keepaliveInterval: 2e4
    });
  });
}
async function ensureSshProxy(proxy) {
  const key = `${proxy.host}:${proxy.port}:${proxy.username || ""}`;
  const hit = cache2.get(key);
  if (hit) return { host: "127.0.0.1", port: hit.port };
  const Client = loadSsh2();
  const conns = [];
  for (let i = 0; i < POOL; i++) conns.push(await connectOne(Client, proxy));
  const port2 = await socksServer(conns);
  cache2.set(key, { port: port2, conns });
  conns[0].on("close", () => cache2.delete(key));
  LOG("ssh pool ready", key, "local port", String(port2));
  return { host: "127.0.0.1", port: port2 };
}

// src/main/proxy.ts
var import_node_tls2 = __toESM(require("node:tls"));
var TARGET_HOST = "ipinfo.io";
var TARGET_PORT = 443;
var TARGET_PATH = "/json";
function withTimeout(p, ms, label) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(label)), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      }
    );
  });
}
function httpsThrough(sock) {
  return new Promise((resolve, reject) => {
    const sec = import_node_tls2.default.connect({ socket: sock, servername: TARGET_HOST, rejectUnauthorized: false });
    const timer = setTimeout(() => {
      sec.destroy();
      reject(new Error("tls-timeout"));
    }, 15e3);
    sec.once("secureConnect", () => {
      sec.write(
        `GET ${TARGET_PATH} HTTP/1.1\r
Host: ${TARGET_HOST}\r
Accept: application/json\r
User-Agent: MatrixDesk-ProxyCheck/1.1\r
Connection: close\r
\r
`
      );
    });
    let raw = "";
    sec.on("data", (d) => raw += d.toString("utf8"));
    sec.on("end", () => {
      clearTimeout(timer);
      const body = raw.split("\r\n\r\n").slice(1).join("\r\n\r\n");
      if (!body) return reject(new Error("empty-body"));
      resolve(body);
    });
    sec.once("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
  });
}
function classify(e, stage) {
  const m = String(e?.message || e || "");
  if (/auth failed|no acceptable auth/i.test(m)) return "\u4EE3\u7406\u8D26\u53F7\u6216\u5BC6\u7801\u9519\u8BEF";
  if (/refused|code=5/i.test(m)) return "\u4EE3\u7406\u62D2\u7EDD\u8FDE\u63A5\uFF08\u8D26\u53F7\u65E0\u6743\u9650\u6216\u51FA\u53E3\u88AB\u5C01\uFF09";
  if (/ECONNREFUSED/i.test(m)) return "\u65E0\u6CD5\u8FDE\u63A5\u4EE3\u7406\u7AEF\u53E3\uFF08\u5730\u5740\u6216\u7AEF\u53E3\u9519\u8BEF\uFF09";
  if (/ENOTFOUND|EAI_AGAIN/i.test(m)) return "\u4EE3\u7406\u57DF\u540D\u89E3\u6790\u5931\u8D25";
  if (/timeout|ETIMEDOUT/i.test(m)) {
    if (stage === "connect") return "\u8FDE\u63A5\u4EE3\u7406\u8D85\u65F6\uFF08\u7F51\u7EDC\u4E0D\u901A\u6216\u88AB\u5899\uFF09";
    if (stage === "tls") return "\u63E1\u624B\u6210\u529F\u4F46\u4EE3\u7406\u4E0D\u8F6C\u53D1\u6570\u636E\uFF08\u4EE3\u7406\u5DF2\u8FC7\u671F\u6216\u9700\u5BA2\u6237\u7AEF\u4F1A\u8BDD\uFF09";
    return "\u8BF7\u6C42\u8D85\u65F6";
  }
  if (/empty-body|tls-timeout|socket hang up|ECONNRESET|EPIPE/i.test(m)) {
    return "\u63E1\u624B\u6210\u529F\u4F46\u4EE3\u7406\u4E0D\u8F6C\u53D1\u6570\u636E\uFF08\u50F5\u5C38\u4EE3\u7406\uFF1A\u5DF2\u8FC7\u671F\u3001\u6D41\u91CF\u8017\u5C3D\u6216\u7ED1\u5B9A\u5BA2\u6237\u7AEF\uFF09";
  }
  if (/certificate|self.signed|SSL/i.test(m)) return "\u4EE3\u7406\u8BC1\u4E66\u5F02\u5E38\uFF08\u53EF\u80FD\u88AB\u4E2D\u95F4\u4EBA\u52AB\u6301\uFF09";
  return m.slice(0, 80) || "\u68C0\u6D4B\u5931\u8D25";
}
async function checkProxy(cfg) {
  if (String(cfg.type) === "ssh") {
    try {
      const local = await ensureSshProxy(cfg);
      cfg = { ...cfg, type: "socks5", host: local.host, port: local.port, username: "", password: "" };
    } catch (e) {
      return { ok: false, stage: "connect", message: "SSH \u8FDE\u63A5\u5931\u8D25\uFF1A" + String(e?.message || e) };
    }
  }
  const t0 = Date.now();
  if (!cfg?.host || !cfg?.port) return { ok: false, message: "\u4EE3\u7406\u5730\u5740\u6216\u7AEF\u53E3\u4E3A\u7A7A" };
  let sock;
  try {
    sock = await withTimeout(openTunnel(cfg, TARGET_HOST, TARGET_PORT), 15e3, "connect-timeout");
  } catch (e) {
    return { ok: false, stage: "connect", latency: Date.now() - t0, message: classify(e, "connect") };
  }
  const connectMs = Date.now() - t0;
  try {
    const body = await httpsThrough(sock);
    sock.destroy();
    const d = JSON.parse(body);
    if (!d?.ip) return { ok: false, stage: "http", latency: Date.now() - t0, message: "\u4EE3\u7406\u8FD4\u56DE\u6570\u636E\u5F02\u5E38\uFF0C\u65E0\u6CD5\u8BFB\u53D6\u51FA\u53E3 IP" };
    return {
      ok: true,
      ip: d.ip,
      country: d.country || "",
      region: d.region || "",
      city: d.city || "",
      timezone: d.timezone || "",
      isp: d.org || "",
      latency: Date.now() - t0,
      stage: "done",
      message: `\u53EF\u7528 \xB7 \u63E1\u624B ${connectMs}ms`
    };
  } catch (e) {
    sock.destroy();
    return { ok: false, stage: "tls", latency: Date.now() - t0, message: classify(e, "tls") };
  }
}
async function checkDirect() {
  const t0 = Date.now();
  try {
    const res = await fetch(`https://${TARGET_HOST}${TARGET_PATH}`, { signal: AbortSignal.timeout(15e3) });
    const data = await res.json();
    return {
      ok: true,
      ip: data.ip,
      country: data.country || "",
      region: data.region || "",
      city: data.city || "",
      timezone: data.timezone || "",
      isp: data.org || "",
      latency: Date.now() - t0,
      stage: "done",
      message: "\u76F4\u8FDE\u53EF\u7528"
    };
  } catch (e) {
    return { ok: false, stage: "connect", latency: Date.now() - t0, message: e?.name === "TimeoutError" ? "\u76F4\u8FDE\u8D85\u65F6" : e?.message || "\u76F4\u8FDE\u5931\u8D25" };
  }
}

// src/main/launcher.ts
var import_node_path5 = __toESM(require("node:path"));
var import_node_fs5 = __toESM(require("node:fs"));
var import_node_net6 = __toESM(require("node:net"));
var import_node_os = __toESM(require("node:os"));
var import_node_child_process2 = require("node:child_process");
var import_electron2 = require("electron");

// src/main/relay.ts
var import_node_net4 = __toESM(require("node:net"));
function startRelay(up, preferredPort = 0) {
  const server2 = import_node_net4.default.createServer((client) => {
    let buf = Buffer.alloc(0);
    const onData = (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      const idx = buf.indexOf("\r\n\r\n");
      if (idx < 0) {
        if (buf.length > 128 * 1024) client.destroy();
        return;
      }
      client.removeListener("data", onData);
      const head = buf.subarray(0, idx).toString("latin1");
      const rest = buf.subarray(idx + 4);
      const lines = head.split("\r\n");
      const [method, target] = lines[0].split(" ");
      if (method === "CONNECT") {
        const [host, portStr] = target.split(":");
        openTunnel(up, host, Number(portStr) || 443).then((sock) => {
          client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
          if (rest.length) sock.write(rest);
          sock.pipe(client);
          client.pipe(sock);
          sock.on("error", () => client.destroy());
          client.on("error", () => sock.destroy());
        }).catch((e) => {
          log.warn("relay", `CONNECT ${target} failed: ${e?.message}`);
          client.end("HTTP/1.1 502 Bad Gateway\r\n\r\n");
        });
      } else {
        try {
          const u = new URL(target);
          const port2 = Number(u.port) || (u.protocol === "https:" ? 443 : 80);
          openTunnel(up, u.hostname, port2).then((sock) => {
            const headers = lines.slice(1).filter((l) => !/^proxy-connection:/i.test(l));
            sock.write(`${method} ${u.pathname}${u.search} HTTP/1.1\r
` + headers.join("\r\n") + "\r\n\r\n");
            if (rest.length) sock.write(rest);
            sock.pipe(client);
            client.pipe(sock);
            sock.on("error", () => client.destroy());
            client.on("error", () => sock.destroy());
          }).catch((e) => {
            log.warn("relay", `HTTP ${target} failed: ${e?.message}`);
            client.end("HTTP/1.1 502 Bad Gateway\r\n\r\n");
          });
        } catch {
          client.end("HTTP/1.1 400 Bad Request\r\n\r\n");
        }
      }
    };
    client.on("data", onData);
    client.on("error", () => {
    });
  });
  return new Promise((resolve, reject) => {
    server2.once("error", reject);
    server2.listen(preferredPort, "127.0.0.1", () => {
      const port2 = server2.address().port;
      log.info("relay", `listening 127.0.0.1:${port2} -> ${up.type}://${up.host}:${up.port}`);
      resolve({ port: port2, close: () => server2.close() });
    });
  });
}

// src/main/startPage.ts
var import_node_fs4 = __toESM(require("node:fs"));
var import_node_http = __toESM(require("node:http"));
var import_node_path4 = __toESM(require("node:path"));
function writeStartPage(info) {
  const dir = startDir();
  const file2 = import_node_path4.default.join(dir, `${info.envId}.html`);
  const data = JSON.stringify(info).replace(/</g, "\\u003c");
  import_node_fs4.default.writeFileSync(file2, html(data), "utf8");
  return file2;
}
function startDir() {
  const dir = import_node_path4.default.join(paths.dataRoot, "start");
  import_node_fs4.default.mkdirSync(dir, { recursive: true });
  return dir;
}
var server = null;
var port = 0;
function ensureStartServer() {
  if (server && port) return Promise.resolve(port);
  return new Promise((resolve) => {
    const srv = import_node_http.default.createServer((req, res) => {
      const name = decodeURIComponent((req.url || "/").split("?")[0]).replace(/^\/+/, "");
      if (!name || name.includes("..")) {
        res.writeHead(400);
        return res.end("bad request");
      }
      const file2 = import_node_path4.default.join(startDir(), name);
      if (!import_node_fs4.default.existsSync(file2)) {
        res.writeHead(404);
        return res.end("not found");
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      import_node_fs4.default.createReadStream(file2).pipe(res);
    });
    srv.on("error", () => resolve(0));
    srv.listen(0, "127.0.0.1", () => {
      server = srv;
      port = srv.address().port;
      resolve(port);
    });
  });
}
function startPageUrl(envId) {
  return port ? `http://127.0.0.1:${port}/${envId}.html` : "";
}
function html(dataJson) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>\u73AF\u5883\u81EA\u68C0</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, "Segoe UI", "Microsoft YaHei", Arial, sans-serif; background: #eef1f7; color: #1d2129; }
  .hero { position: relative; overflow: hidden; background: linear-gradient(120deg, #1b3bd8 0%, #2f57f0 45%, #3a6bff 100%); color: #fff; padding: 46px 40px 54px; }
  .hero .wm { position: absolute; right: 60px; top: -30px; opacity: .16; }
  .ipbar { display: flex; align-items: center; gap: 18px; }
  .pin { width: 54px; height: 54px; border-radius: 50%; background: rgba(255,255,255,.16); display: flex; align-items: center; justify-content: center; }
  .ip { font-size: 40px; font-weight: 700; letter-spacing: .5px; line-height: 1.1; }
  .ip.detecting { font-size: 26px; font-weight: 500; opacity: .9; }
  .copy { width: 34px; height: 34px; border: 0; border-radius: 8px; background: rgba(255,255,255,.18); color: #fff; cursor: pointer; }
  .copy:hover { background: rgba(255,255,255,.3); }
  .loc { margin-top: 12px; padding-left: 72px; font-size: 15px; opacity: .92; letter-spacing: .3px; }
  .wrap { max-width: 1000px; margin: -26px auto 40px; padding: 0 24px; }
  .card { background: #fff; border-radius: 14px; padding: 8px 28px 18px; box-shadow: 0 4px 18px rgba(31,56,132,.08); margin-bottom: 20px; }
  .card h3 { font-size: 17px; margin: 20px 0 6px; font-weight: 600; display: flex; align-items: center; gap: 8px; }
  .card h3::before { content: ""; width: 3px; height: 16px; border-radius: 2px; background: #2f57f0; }
  .row { display: flex; padding: 16px 20px; border-radius: 10px; font-size: 15px; }
  .row:nth-child(odd) { background: #f6f8fc; }
  .row .k { width: 200px; color: #86909c; flex: none; }
  .row .v { flex: 1; word-break: break-all; color: #1d2129; }
  .row .v.mono { font-family: Consolas, Menlo, monospace; font-size: 13px; }
  .badge { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; padding: 3px 10px; border-radius: 20px; background: #e8f3ff; color: #2f57f0; margin-left: 10px; }
  .badge.err { background: #ffece8; color: #d4380d; }
  .tips { text-align: center; color: #86909c; font-size: 13px; padding-bottom: 8px; }
  .search { display: flex; gap: 10px; margin: 14px 0 8px; }
  .search input { flex: 1; height: 42px; padding: 0 14px; border: 1px solid #d6dceb; border-radius: 10px; font-size: 15px; outline: none; }
  .search input:focus { border-color: #2f57f0; box-shadow: 0 0 0 3px rgba(47,87,240,.12); }
  .search button { height: 42px; padding: 0 22px; border: 0; border-radius: 10px; background: #2f57f0; color: #fff; font-size: 15px; cursor: pointer; }
  .search button:hover { background: #1b3bd8; }
  .search-tip { font-size: 12px; color: #86909c; padding: 0 2px 4px; }
  .spin { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,.4); border-top-color: #fff; border-radius: 50%; animation: sp .8s linear infinite; display: inline-block; vertical-align: -1px; margin-right: 8px; }
  @keyframes sp { to { transform: rotate(360deg); } }
</style>
</head>
<body>
<div class="hero">
  <div class="wm">
    <svg width="300" height="300" viewBox="0 0 100 100" fill="none" stroke="#fff" stroke-width="1.4">
      <path d="M10 60c0-30 16-48 40-48s40 18 40 48"/><path d="M18 66c0-24 13-38 32-38s32 14 32 38"/>
      <path d="M26 72c0-18 10-28 24-28s24 10 24 28"/><path d="M34 78c0-12 7-19 16-19s16 7 16 19"/>
      <path d="M42 84c0-7 3-11 8-11s8 4 8 11"/><circle cx="50" cy="92" r="2.4" fill="#fff" stroke="none"/>
    </svg>
  </div>
  <div class="ipbar">
    <div class="pin">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8"><path d="M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/></svg>
    </div>
    <div class="ip detecting" id="ip"><span class="spin"></span>\u6B63\u5728\u68C0\u6D4B IP\u2026</div>
    <button class="copy" id="copy" title="\u590D\u5236 IP">\u29C9</button>
  </div>
  <div class="loc" id="loc">\u6B63\u5728\u901A\u8FC7\u5F53\u524D\u4EE3\u7406\u51FA\u53E3\u68C0\u6D4B\uFF0C\u8BF7\u7A0D\u5019</div>
</div>

<div class="wrap">
  <div class="card">
    <h3>\u641C\u7D22</h3>
    <form class="search" action="https://duckduckgo.com/" method="get" target="_blank" rel="noopener noreferrer">
      <input name="q" type="search" placeholder="\u8F93\u5165\u5173\u952E\u8BCD\uFF0C\u56DE\u8F66\u641C\u7D22\u2026" autocomplete="off" />
      <button type="submit">\u641C\u7D22</button>
    </form>
    <div class="search-tip">\u5FEB\u6377\u641C\u7D22\u5165\u53E3\uFF08\u9ED8\u8BA4 DuckDuckGo\uFF09\uFF0C\u5F53\u524D\u7A97\u53E3\u5DF2\u6309\u73AF\u5883\u4EE3\u7406\u4E0E C++ \u5185\u6838\u7EA7\u6307\u7EB9\u9694\u79BB\u8FD0\u884C\uFF08\u5E73\u65F6\u96F6\u6302\u8F7D\uFF09\u3002</div>
  </div>
  <div class="card">
    <h3>\u8D26\u53F7\u4FE1\u606F</h3>
    <div id="account"></div>
  </div>
  <div class="card">
    <h3>\u6307\u7EB9\u4FE1\u606F</h3>
    <div id="finger"></div>
  </div>
  <div class="tips">\u6B64\u9875\u4E3A\u73AF\u5883\u542F\u52A8\u81EA\u68C0\u9875\uFF0C\u6D4F\u89C8\u5668\u6307\u7EB9\u4E0E\u7F51\u7EDC\u51FA\u53E3\u5DF2\u6309\u73AF\u5883\u914D\u7F6E\u751F\u6548</div>
</div>

<script>
const INFO = ${dataJson};
const rows = (el, list) => {
  el.innerHTML = list.map(([k, v, mono]) => '<div class="row"><div class="k">' + k + '</div><div class="v' + (mono ? ' mono' : '') + '">' + (v == null || v === '' ? '-' : v) + '</div></div>').join('')
}
rows(document.getElementById('account'), [
  ['\u540D\u79F0', INFO.name],
  ['\u542F\u52A8\u65F6\u95F4', INFO.startedAt],
  ['\u5206\u7EC4', INFO.group],
  ['\u5E8F\u53F7/\u73AF\u5883ID', INFO.seq + ' / ' + INFO.envId],
  ['\u7528\u6237\u8D26\u53F7', INFO.account],
  ['IP\u67E5\u8BE2\u6E20\u9053', INFO.ipChannel]
])
rows(document.getElementById('finger'), [
  ['\u5185\u6838\u7248\u672C', INFO.coreVersion],
  ['\u64CD\u4F5C\u7CFB\u7EDF', INFO.platform],
  ['User Agent', INFO.userAgent, true],
  ['\u65F6\u533A', INFO.timezone],
  ['\u8BED\u8A00', INFO.language],
  ['\u5206\u8FA8\u7387', INFO.resolution],
  ['WebRTC / WebGPU', INFO.webrtc],
  ['\u4EE3\u7406\u51FA\u53E3', INFO.proxy, true],
  ['\u8FD0\u884C\u65F6\u5B9E\u6D4B', '<span id="rt-probe">\u68C0\u6D4B\u4E2D\u2026</span>', true]
])
;(function runSelfProbe() {
  const el = document.getElementById('rt-probe');
  if (!el) return;
  const update = () => {
    const voices = (window.speechSynthesis && speechSynthesis.getVoices ? speechSynthesis.getVoices() : []) || [];
    const hasEn = voices.some(v => /^en[-_]/i.test(v.lang || ''));
    const voiceBadge = voices.length
      ? (hasEn ? '<span class="badge">TTS \u5DF2\u542B en-US</span>' : '<span class="badge err">TTS \u4EC5\u4E2D\u6587\uFF08\u5EFA\u8BAE\u88C5 en-US \u8BED\u97F3\u5305\uFF09</span>')
      : '';
    const mem = navigator.deviceMemory != null ? navigator.deviceMemory + 'GB' : '-';
    el.innerHTML = 'mem=' + mem + ' | cpu=' + navigator.hardwareConcurrency + ' | screen=' + screen.width + 'x' + screen.height + ' @' + window.devicePixelRatio + 'x | WebGPU adapter=' + (window.__mdGpuState || '\u68C0\u6D4B\u4E2D') + ' ' + voiceBadge;
  };
  update();
  try {
    if (navigator.gpu && navigator.gpu.requestAdapter) {
      navigator.gpu.requestAdapter().then(a => { window.__mdGpuState = a ? '\u53EF\u7528(\u6CE8\u610F\u771F\u5B9E\u663E\u5361)' : 'null(\u5DF2\u5C4F\u853D)'; update(); }).catch(() => { window.__mdGpuState = 'null(\u5DF2\u5C4F\u853D)'; update(); });
    } else {
      window.__mdGpuState = 'n/a';
    }
  } catch (e) { window.__mdGpuState = 'n/a'; }
  if (window.speechSynthesis && 'onvoiceschanged' in speechSynthesis) {
    speechSynthesis.onvoiceschanged = update;
  }
  setTimeout(update, 600);
})();

const ipEl = document.getElementById('ip')
const locEl = document.getElementById('loc')
let currentIp = ''

function renderIp(ip, place, extra) {
  currentIp = ip
  ipEl.className = 'ip'
  ipEl.textContent = ip
  locEl.textContent = [place, extra].filter(Boolean).join(' / ')
}

async function fromIpinfo() {
  const r = await fetch('https://ipinfo.io/json?token=', { cache: 'no-store' })
  if (!r.ok) throw new Error('ipinfo ' + r.status)
  const j = await r.json()
  if (!j.ip) throw new Error('no ip')
  return { ip: j.ip, place: [j.country, j.region, j.city].filter(Boolean).join(' / '), extra: j.org || j.timezone || '' }
}
async function fromIpwho() {
  const r = await fetch('https://ipwho.is/', { cache: 'no-store' })
  const j = await r.json()
  if (!j || !j.ip || j.success === false) throw new Error('ipwho')
  return { ip: j.ip, place: [j.country, j.region, j.city].filter(Boolean).join(' / '), extra: j.connection?.isp || j.timezone?.id || '' }
}
async function fromIpApi() {
  const r = await fetch('http://ip-api.com/json/?fields=status,country,regionName,city,isp,query', { cache: 'no-store' })
  const j = await r.json()
  if (j.status !== 'success') throw new Error('ip-api')
  return { ip: j.query, place: [j.country, j.regionName, j.city].filter(Boolean).join(' / '), extra: j.isp || '' }
}

async function detect() {
  ipEl.className = 'ip detecting'
  ipEl.innerHTML = '<span class="spin"></span>\u6B63\u5728\u68C0\u6D4B IP\u2026'
  locEl.textContent = '\u6B63\u5728\u901A\u8FC7\u5F53\u524D\u4EE3\u7406\u51FA\u53E3\u68C0\u6D4B\uFF0C\u8BF7\u7A0D\u5019'
  for (const fn of [fromIpinfo, fromIpwho, fromIpApi]) {
    try {
      const r = await fn()
      renderIp(r.ip, r.place, r.extra)
      return
    } catch (e) { /* \u6362\u4E0B\u4E00\u4E2A\u6E20\u9053 */ }
  }
  ipEl.className = 'ip detecting'
  ipEl.textContent = 'IP \u68C0\u6D4B\u5931\u8D25'
  locEl.textContent = '\u8BF7\u68C0\u67E5\u4EE3\u7406\u662F\u5426\u53EF\u7528\uFF0C\u6216\u5237\u65B0\u672C\u9875\u91CD\u8BD5\uFF08' + (INFO.proxy || '\u76F4\u8FDE') + '\uFF09'
}
document.getElementById('copy').onclick = () => {
  if (!currentIp) return
  navigator.clipboard?.writeText(currentIp)
  const b = document.getElementById('copy')
  b.textContent = '\u2713'
  setTimeout(() => (b.textContent = '\u29C9'), 1200)
}
detect()
setTimeout(detect, 20000)
</script>
</body>
</html>`;
}

// src/main/tunnelPorts.ts
var import_node_net5 = __toESM(require("node:net"));
var import_promises = __toESM(require("node:dns/promises"));
var import_node_child_process = require("node:child_process");
var TUNNEL_LOCAL_HOST = "127.0.0.1";
var TUNNEL_PROXY_TYPE = "socks5";
function isLoopbackLiteral(host) {
  const raw = String(host ?? "").trim().toLowerCase();
  if (!raw) return false;
  const h = raw.replace(/^\[/, "").replace(/\]$/, "");
  if (h === "localhost" || h.endsWith(".localhost")) return true;
  const kind = import_node_net5.default.isIP(h);
  if (kind === 4) return h.startsWith("127.");
  if (kind === 6) return h === "::1" || h === "0:0:0:0:0:0:0:1";
  return false;
}
async function isLoopbackHost(host) {
  if (isLoopbackLiteral(host)) return true;
  const raw = String(host ?? "").trim();
  if (!raw || import_node_net5.default.isIP(raw) !== 0) return false;
  try {
    const addrs = await import_promises.default.lookup(raw, { all: true });
    return addrs.some((a) => isLoopbackLiteral(a.address));
  } catch {
    return false;
  }
}
function findTunnelPorts() {
  const out = /* @__PURE__ */ new Map();
  if (!platformCompat.IS_WIN) return out;
  const script = [
    `Get-CimInstance Win32_Process -Filter "Name='TigerBrowser.exe'" | ForEach-Object {`,
    "  $e = [regex]::Match($_.CommandLine, 'user_data\\\\chrome\\\\([A-Za-z0-9]+)');",
    "  $p = [regex]::Match($_.CommandLine, '--proxy-server=socks5://127\\.0\\.0\\.1:(\\d+)');",
    "  if ($p.Success -and $e.Success) { Write-Output ($e.Groups[1].Value + ' ' + $p.Groups[1].Value) }",
    "}"
  ].join(" ");
  try {
    const encoded = Buffer.from(script, "utf16le").toString("base64");
    const buf = (0, import_node_child_process.execFileSync)("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", encoded], {
      timeout: 8e3,
      windowsHide: true,
      encoding: "utf8"
    });
    for (const line of String(buf).split(/\r?\n/)) {
      const m = line.trim().match(/^([A-Za-z0-9]+)\s+(\d+)$/);
      if (m) out.set(m[1], Number(m[2]));
    }
  } catch (e) {
    log.warn("browser", `tunnel lookup failed: ${e?.message || e}`);
  }
  return out;
}
function portAlive(host, port2, timeoutMs = 800) {
  return new Promise((resolve) => {
    if (!port2) return resolve(false);
    const sock = import_node_net5.default.connect({ host, port: port2 });
    let settled = false;
    const done = (ok) => {
      if (settled) return;
      settled = true;
      sock.destroy();
      resolve(ok);
    };
    sock.setTimeout(timeoutMs);
    sock.once("connect", () => done(true));
    sock.once("timeout", () => done(false));
    sock.once("error", () => done(false));
  });
}
async function guardTunnelProxy(env, proxy, allowExternal = false) {
  const configured = Number(proxy?.port) || 0;
  const externallyMarked = String(proxy?.kind || "") === "external";
  const isSocks = String(proxy?.type || "http") === TUNNEL_PROXY_TYPE;
  const loop = await isLoopbackHost(proxy?.host);
  if (externallyMarked || !isSocks || !loop) return { ok: true, port: configured, source: "fixed" };
  const shortId2 = String(env?.shortId || "");
  const live = findTunnelPorts().get(shortId2);
  if (live) {
    if (live !== configured) {
      log.info("browser", `tunnel for ${shortId2}: configured ${configured} -> live ${live}`);
    }
    return { ok: true, port: live, source: "live" };
  }
  if (allowExternal) {
    log.info("browser", `tunnel missing for ${shortId2}, allowExternalProxy=true -> treating 127.0.0.1:${configured} as external`);
    return { ok: true, port: configured, source: "external" };
  }
  const alive = await portAlive(TUNNEL_LOCAL_HOST, configured);
  log.error("browser", `tunnel missing for ${shortId2} (configured 127.0.0.1:${configured}, listening=${alive})`);
  return {
    ok: false,
    message: `\u300C${env?.name || env?.id || "\u8BE5\u73AF\u5883"}\u300D\u7684 TigerTools \u96A7\u9053\u6CA1\u6709\u5F00\u542F\uFF1A\u627E\u4E0D\u5230 short_id ${shortId2 || "(\u7A7A)"} \u7684\u73B0\u5F79 socks5 \u53E3` + (alive ? `\uFF08\u914D\u7F6E\u91CC\u7684 127.0.0.1:${configured} \u867D\u6709\u4EBA\u76D1\u542C\uFF0C\u4F46\u90A3\u662F\u522B\u7684\u53F7\u7684\u96A7\u9053\uFF0C\u4E0D\u80FD\u501F\u7528\uFF09` : `\uFF08\u914D\u7F6E\u91CC\u7684 127.0.0.1:${configured} \u4E5F\u4E0D\u901A\uFF09`) + `\u3002\u8BF7\u5148\u5728\u96A7\u9053\u5DE5\u5177\u91CC\u6253\u5F00\u8FD9\u4E2A\u73AF\u5883\u8BA9\u96A7\u9053\u8D77\u6765\uFF0C\u518D\u56DE\u5230\u8FD9\u91CC\u542F\u52A8\u3002\u4E0D\u8981\u6539\u7ED1\u5230\u522B\u7684\u4EE3\u7406\u2014\u2014\u90A3\u7B49\u4E8E\u7ED9\u8FD9\u4E2A\u8D26\u53F7\u6362\u4E00\u6B21\u51FA\u53E3 IP\u3002`
  };
}

// src/main/launcher.ts
var import_node_url = require("node:url");
var running = /* @__PURE__ */ new Map();
function probeTcp(host, port2, timeoutMs = 1500) {
  return new Promise((resolve) => {
    const sock = require("node:net").connect({ host, port: port2 });
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      try {
        sock.destroy();
      } catch {
      }
      resolve(ok);
    };
    sock.setTimeout(timeoutMs, () => finish(false));
    sock.once("connect", () => finish(true));
    sock.once("error", () => finish(false));
  });
}
async function pickFreePort() {
  const net7 = await import("node:net");
  return new Promise((resolve, reject) => {
    const srv = net7.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port2 = addr && typeof addr === "object" ? addr.port : 0;
      srv.close(() => resolve(port2));
    });
  });
}
function kernelVersionInfo(exe) {
  const fullPath = String(exe || "");
  if (platformCompat.IS_MAC) {
    const macVer = platformCompat.readMacAppBundleVersion(fullPath);
    if (macVer) return { major: macVer.split(".")[0], full: macVer };
  }
  const pathVer = fullPath.match(/(\d{2,3}\.\d+\.\d+\.\d+)/);
  if (pathVer) return { major: pathVer[1].split(".")[0], full: pathVer[1] };
  const dir = import_node_path5.default.dirname(fullPath);
  let major = "";
  const m = String(dir).match(/[\\/](\d{2,3})[\\/]?$/);
  if (m) major = m[1];
  try {
    const entries = import_node_fs5.default.readdirSync(dir);
    for (const n of entries) {
      const vm = n.match(/^(\d{2,3}\.\d+\.\d+\.\d+)(?:\.manifest)?$/i);
      if (vm) return { major: vm[1].split(".")[0], full: vm[1] };
    }
  } catch {
  }
  const dirMaj = fullPath.match(/(?:fury-core|fingerprint-chromium|ungoogled-chromium)[-_](\d{2,3})/i);
  if (dirMaj) major = dirMaj[1];
  return { major: major || "158", full: (major || "158") + ".0.0.0" };
}
function loadKernelConfig() {
  const defaults = {
    customKernelExe: "",
    envKernelOverrides: {},
    platformKernelOverrides: {},
    blockedMajors: [150],
    preferredMajors: [158, 157, 156, 151, 149, 148],
    enforceDeviceMemory8Seed: true,
    defaultDprMode: "1"
  };
  const candidates = [
    ...platformCompat.getKernelRoots(process.resourcesPath, process.execPath).map((r) => import_node_path5.default.join(r, "kernel-config.json")),
    import_node_path5.default.join(__dirname, "kernel-config.json")
  ];
  for (const f of candidates) {
    try {
      if (f && import_node_fs5.default.existsSync(f)) {
        const parsed = JSON.parse(import_node_fs5.default.readFileSync(f, "utf8"));
        if (parsed && typeof parsed === "object") return { ...defaults, ...parsed };
      }
    } catch {
    }
  }
  return defaults;
}
function findFuryLauncherExe() {
  return platformCompat.findFuryLauncherBinary(process.resourcesPath, process.execPath, __dirname);
}
function isFuryKernel(exe) {
  return platformCompat.isFuryKernelPath(exe);
}
function resolveKernelOverride(cfg, ctx) {
  const fp = ctx?.fp || {};
  if (fp.kernelExe && import_node_fs5.default.existsSync(fp.kernelExe)) {
    return fp.kernelExe;
  }
  const envMap = cfg.envKernelOverrides && typeof cfg.envKernelOverrides === "object" ? cfg.envKernelOverrides : {};
  const envKeys = [ctx?.env?.id, ctx?.env?.shortId, ctx?.env?.name].filter(Boolean).map(String);
  for (const k of envKeys) {
    if (envMap[k] && import_node_fs5.default.existsSync(envMap[k])) {
      return envMap[k];
    }
  }
  const platMap = cfg.platformKernelOverrides && typeof cfg.platformKernelOverrides === "object" ? cfg.platformKernelOverrides : {};
  const platKeys = [];
  if (ctx?.isTikTok) platKeys.push("tiktok");
  if (ctx?.platformKey) platKeys.push(String(ctx.platformKey).toLowerCase());
  if (ctx?.env?.platform) platKeys.push(String(ctx.env.platform).toLowerCase());
  for (const k of platKeys) {
    if (platMap[k] && import_node_fs5.default.existsSync(platMap[k])) {
      return platMap[k];
    }
  }
  if (cfg.customKernelExe && import_node_fs5.default.existsSync(cfg.customKernelExe)) {
    return cfg.customKernelExe;
  }
  return "";
}
function findFingerprintChromiumExe(ctx) {
  const cfg = loadKernelConfig();
  const overridden = resolveKernelOverride(cfg, ctx);
  if (overridden) return overridden;
  const roots = platformCompat.getKernelRoots(process.resourcesPath, process.execPath);
  const blocked = new Set((cfg.blockedMajors || [150]).map(Number));
  const preferred = (cfg.preferredMajors || [158, 157, 156, 151, 149, 148]).map(Number);
  const hasFuryLauncher = Boolean(findFuryLauncherExe());
  const found = [];
  for (const norm of roots) {
    try {
      if (!import_node_fs5.default.existsSync(norm)) continue;
      const dirs = import_node_fs5.default.readdirSync(norm, { withFileTypes: true })
        .filter((d) => d.isDirectory() && /^(fury-core|fingerprint-chromium|ungoogled-chromium)/i.test(d.name))
        .map((d) => d.name);
      for (const name of dirs) {
        const isFuryDir = /^fury-core/i.test(name);
        if (isFuryDir && !hasFuryLauncher) {
          log.warn("browser", `skipping ${name}: fury-launcher not found under resources/bin`);
          continue;
        }
        const base = import_node_path5.default.join(norm, name);
        const exe = platformCompat.findKernelExecutableInDir(base);
        if (!exe) continue;
        const ver = kernelVersionInfo(exe);
        const maj = Number(ver.major) || 0;
        if (blocked.has(maj)) {
          log.warn("browser", `skipping blocked kernel major=${maj} (${exe})`);
          continue;
        }
        found.push({ exe, major: maj, full: ver.full, isFury: isFuryDir });
      }
    } catch {
    }
  }
  if (!found.length) return "";
  found.sort((a, b) => {
    const pa = preferred.indexOf(a.major);
    const pb = preferred.indexOf(b.major);
    if (pa !== -1 || pb !== -1) {
      if (pa === -1) return 1;
      if (pb === -1) return -1;
      if (pa !== pb) return pa - pb;
    }
    return b.major - a.major || (b.isFury ? 1 : 0) - (a.isFury ? 1 : 0) || b.full.localeCompare(a.full);
  });
  return found[0].exe;
}
function isFingerprintKernel(exe) {
  return platformCompat.isFingerprintKernelPath(exe);
}
function deriveFingerprintSeed32(env, fp) {
  const raw = String(fp?.seed || env?.id || env?.shortId || env?.name || "matrixdesk");
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const cfg = loadKernelConfig();
  // 仅对显式 seedPolicy="mem8" 的环境（新建或用户主动换指纹）锁定 3 的倍数；
  // 已登录的老环境保持原始种子，避免 GPU/Canvas/Audio/CPU 整套硬件指纹突变触发风控
  if (cfg.enforceDeviceMemory8Seed !== false && fp?.seedPolicy === "mem8") {
    // 实测 fingerprint-chromium 148 的 C++ 逻辑按 seed % 3 映射 deviceMemory=[8,16,32]；
    // 锁定 3 的倍数可在不改 JS、不编译内核的前提下 100% 在 C++ 层原生返回合规值 8GB（7.1 亿+ 独立种子空间）
    const k = ((h >>> 0) % 714966667) + 33334;
    return k * 3;
  }
  return ((h >>> 0) % 2147383645) + 100001;
}
function deriveMainstreamCpu(seed32, fp) {
  const pool = [4, 6, 8, 12, 16];
  const configured = Number(fp?.cpu);
  if (fp?.cpuMode !== "real" && pool.includes(configured)) return configured;
  const base = fp?.seedPolicy === "mem8" ? Math.floor((Number(seed32) || 0) / 3) : Number(seed32) || 0;
  return pool[Math.abs(base) % pool.length];
}
function deriveDesktopWindowSize(seed32, fp) {
  const wCfg = Number(fp?.screenWidth);
  const hCfg = Number(fp?.screenHeight);
  if (fp?.resolutionMode === "custom" && wCfg >= 960 && hCfg >= 640) {
    return { w: Math.min(wCfg, 1920), h: Math.min(hCfg, 1080) };
  }
  // 老环境保持此前固定的 1440x900 窗口，避免窗口尺寸突变
  if (fp?.seedPolicy !== "mem8") return { w: 1440, h: 900 };
  const presets = [
    { w: 1366, h: 820 },
    { w: 1408, h: 860 },
    { w: 1440, h: 900 },
    { w: 1504, h: 880 },
    { w: 1536, h: 900 },
    { w: 1600, h: 920 }
  ];
  const idx = Math.abs(Math.floor((Number(seed32) || 0) / 3)) % presets.length;
  return presets[idx];
}
function migrateDowngradedProfile(userDataDir, curMajor, envName) {
  try {
    const markerFile = import_node_path5.default.join(userDataDir, ".md-kernel-major");
    const defDir = import_node_path5.default.join(userDataDir, "Default");
    const swDir = import_node_path5.default.join(defDir, "Service Worker");
    let prevMajor = 0;
    if (import_node_fs5.default.existsSync(markerFile)) {
      prevMajor = Number(String(import_node_fs5.default.readFileSync(markerFile, "utf8")).trim()) || 0;
    }
    const hasEdgeTraces = import_node_fs5.default.existsSync(import_node_path5.default.join(defDir, "EdgeSessions"))
      || import_node_fs5.default.existsSync(import_node_path5.default.join(defDir, "EdgeWallet"));
    const cur = Number(curMajor) || 148;
    const isDowngrade = (prevMajor > cur) || (prevMajor === 0 && hasEdgeTraces);
    if (isDowngrade && import_node_fs5.default.existsSync(swDir)) {
      import_node_fs5.default.rmSync(swDir, { recursive: true, force: true });
      log.warn("browser", `downgrade-guard: cleared legacy Service Worker for ${envName} (prev=${prevMajor || "edge-legacy"} -> ${cur}) without touching Cookies`);
    }
    import_node_fs5.default.mkdirSync(userDataDir, { recursive: true });
    import_node_fs5.default.writeFileSync(markerFile, String(cur), "utf8");
  } catch (e) {
    log.warn("browser", `downgrade-guard check failed ${envName}: ${e?.message || e}`);
  }
}
function normalizeUA(ua, major) {
  if (!ua || !major) return ua;
  return ua.replace(/Chrome\/[\d.]+/, "Chrome/" + major + ".0.0.0");
}
function uaMetadata(major, full) {
  if (platformCompat.IS_MAC) {
    return {
      brands: [
        { brand: "Not=A?Brand", version: "8" },
        { brand: "Chromium", version: major },
        { brand: "Google Chrome", version: major }
      ],
      fullVersion: full,
      platform: "macOS",
      platformVersion: "15.2.0",
      architecture: process.arch === "arm64" ? "arm" : "x86",
      model: "",
      mobile: false,
      bitness: "64",
      wow64: false
    };
  }
  if (platformCompat.IS_LINUX) {
    return {
      brands: [
        { brand: "Not=A?Brand", version: "8" },
        { brand: "Chromium", version: major },
        { brand: "Google Chrome", version: major }
      ],
      fullVersion: full,
      platform: "Linux",
      platformVersion: "6.8.0",
      architecture: process.arch === "arm64" ? "arm" : "x86",
      model: "",
      mobile: false,
      bitness: "64",
      wow64: false
    };
  }
  let win11 = false;
  try {
    win11 = Number(String(import_node_os.default.release()).split(".")[2] || 0) >= 22e3;
  } catch {
    win11 = false;
  }
  return {
    brands: [
      { brand: "Not=A?Brand", version: "8" },
      { brand: "Chromium", version: major },
      { brand: "Google Chrome", version: major }
    ],
    fullVersion: full,
    platform: "Windows",
    platformVersion: win11 ? "15.0.0" : "10.0.0",
    architecture: "x86",
    model: "",
    mobile: false,
    bitness: "64",
    wow64: false
  };
}
var starting = /* @__PURE__ */ new Map();
function isStarting(id) {
  return starting.has(id);
}
function getRuntime(id) {
  return running.get(id);
}
function getPage(id) {
  return running.get(id)?.page;
}
function listRunning() {
  return Array.from(running.keys());
}
function playwrightPath() {
  const candidates = [
    import_node_path5.default.join(process.resourcesPath, "app.asar.unpacked", "node_modules", "playwright-core"),
    import_node_path5.default.join(process.resourcesPath, "app", "node_modules", "playwright-core"),
    import_node_path5.default.join(process.cwd(), "node_modules", "playwright-core")
  ];
  for (const c of candidates) {
    if (import_node_fs5.default.existsSync(c)) return c;
  }
  return "playwright-core";
}
function chromiumExe(ctx) {
  const envChrome = String(process.env.MATRIXDESK_CHROME || "").trim();
  let safeEnvChrome = "";
  if (envChrome) {
    if (/msedge\.exe$/i.test(envChrome)) {
      log.warn("browser", `ignoring MATRIXDESK_CHROME pointing to Edge (${envChrome}); falling back to Fury/Chromium`);
    } else {
      safeEnvChrome = envChrome;
    }
  }
  const fpKernelExe = findFingerprintChromiumExe(ctx);
  const candidates = [
    safeEnvChrome,
    // 首选开源 C++ 内核级指纹浏览器（自动发现 resources/kernel 下最新可用版本，零 JS 注入）
    fpKernelExe,
    ...platformCompat.listSystemBrowserFallbacks(process.resourcesPath, process.execPath)
  ].filter(Boolean);
  for (const c of candidates) {
    try {
      if (c && platformCompat.isExecutableFile(c)) return c;
    } catch {
    }
  }
  return void 0;
}
function broadcast(payload) {
  for (const w of import_electron2.BrowserWindow.getAllWindows()) {
    try {
      w.webContents.send("md:event", payload);
    } catch {
    }
  }
}
function readDevToolsPort(userDataDir) {
  try {
    const file2 = import_node_path5.default.join(userDataDir, "DevToolsActivePort");
    if (!import_node_fs5.default.existsSync(file2)) return null;
    const port2 = Number(String(import_node_fs5.default.readFileSync(file2, "utf8")).split(/\r?\n/)[0].trim());
    return Number.isInteger(port2) && port2 > 0 && port2 <= 65535 ? port2 : null;
  } catch {
    return null;
  }
}
function probePort(port2, timeoutMs = 500) {
  return new Promise((resolve) => {
    const sock = import_node_net6.default.connect({ host: "127.0.0.1", port: port2 });
    let settled = false;
    let timer;
    const done = (v) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        sock.destroy();
      } catch {
      }
      resolve(v);
    };
    timer = setTimeout(() => done(false), timeoutMs);
    sock.once("connect", () => done(true));
    sock.once("error", () => done(false));
  });
}
function gracefulCloseProfileProcesses(userDataDir) {
  if (!platformCompat.IS_WIN) {
    return platformCompat.closeProfileProcessesPosix(userDataDir, false);
  }
  try {
    const target = userDataDir.replace(/'/g, "''");
    const script = [
      "$ErrorActionPreference='SilentlyContinue'",
      `$targets = Get-CimInstance Win32_Process | Where-Object { $_.Name -match '^(TigerBrowser|chrome|chromium|msedge)\\.exe$' -and $_.CommandLine -like '*${target}*' }`,
      "foreach ($t in $targets) { try { $p = Get-Process -Id $t.ProcessId -ErrorAction Stop; if ($p.MainWindowHandle -ne 0) { $p.CloseMainWindow() | Out-Null; Write-Output $t.ProcessId } } catch {} }"
    ].join("; ");
    const out = (0, import_node_child_process2.execFileSync)("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], {
      encoding: "utf8",
      timeout: 8e3,
      windowsHide: true
    });
    return String(out || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean).length;
  } catch (e) {
    log.warn("browser", `graceful close profile processes failed ${userDataDir}: ${e?.message || e}`);
    return 0;
  }
}
function killProfileProcesses(userDataDir) {
  if (!platformCompat.IS_WIN) {
    return platformCompat.closeProfileProcessesPosix(userDataDir, true);
  }
  try {
    const target = userDataDir.replace(/'/g, "''");
    const script = [
      "$ErrorActionPreference='SilentlyContinue'",
      `$targets = Get-CimInstance Win32_Process | Where-Object { $_.Name -match '^(TigerBrowser|chrome|chromium|msedge|fury-launcher)\\.exe$' -and $_.CommandLine -like '*${target}*' }`,
      "foreach ($t in $targets) { try { Stop-Process -Id $t.ProcessId -Force -ErrorAction Stop; Write-Output $t.ProcessId } catch {} }"
    ].join("; ");
    const out = (0, import_node_child_process2.execFileSync)("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], {
      encoding: "utf8",
      timeout: 15e3,
      windowsHide: true
    });
    return String(out || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean).length;
  } catch (e) {
    log.warn("browser", `kill profile processes failed ${userDataDir}: ${e?.message || e}`);
    return 0;
  }
}
async function waitCdpVersion(port2, isExited, timeoutMs = 25e3) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (isExited && isExited()) throw new Error("\u6D4F\u89C8\u5668\u8FDB\u7A0B\u63D0\u524D\u9000\u51FA");
    try {
      const res = await fetch(`http://127.0.0.1:${port2}/json/version`, { signal: AbortSignal.timeout(1500) });
      if (res.ok) {
        const j = await res.json();
        if (j && j.webSocketDebuggerUrl) return j;
      }
    } catch {
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`CDP \u7AEF\u53E3 ${port2} \u5C31\u7EEA\u8D85\u65F6`);
}
function openNativeCdp(wsUrl, timeoutMs = 15e3) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let seqId = 0;
    const pending = /* @__PURE__ */ new Map();
    const eventListeners = [];
    const closeListeners = [];
    let opened = false;
    let closed = false;
    const connTimer = setTimeout(() => {
      if (!opened) {
        try {
          ws.close();
        } catch {
        }
        reject(new Error("CDP WebSocket connect timeout"));
      }
    }, timeoutMs);
    const send = (method, params = {}, sessionId, cmdTimeoutMs = 15e3) => new Promise((res, rej) => {
      if (closed || ws.readyState !== 1) return rej(new Error("CDP socket closed"));
      const id = ++seqId;
      const timer = setTimeout(() => {
        pending.delete(id);
        rej(new Error(`CDP timeout: ${method}`));
      }, cmdTimeoutMs);
      pending.set(id, { res, rej, timer });
      try {
        ws.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }));
      } catch (e) {
        clearTimeout(timer);
        pending.delete(id);
        rej(e);
      }
    });
    const close = () => {
      if (closed) return;
      closed = true;
      try {
        ws.close();
      } catch {
      }
    };
    const onEvent = (fn) => eventListeners.push(fn);
    const onClose = (fn) => closeListeners.push(fn);
    ws.onopen = () => {
      opened = true;
      clearTimeout(connTimer);
      resolve({ ws, send, onEvent, onClose, close });
    };
    ws.onerror = (e) => {
      if (!opened) {
        clearTimeout(connTimer);
        reject(new Error("CDP WebSocket error: " + (e?.message || "connect failed")));
      }
    };
    ws.onmessage = (e) => {
      let m = null;
      try {
        m = JSON.parse(typeof e.data === "string" ? e.data : String(e.data));
      } catch {
        return;
      }
      if (m.id && pending.has(m.id)) {
        const entry = pending.get(m.id);
        clearTimeout(entry.timer);
        pending.delete(m.id);
        if (m.error) entry.rej(new Error(m.error.message || JSON.stringify(m.error)));
        else entry.res(m.result || {});
      } else {
        for (const fn of eventListeners) {
          try {
            fn(m);
          } catch {
          }
        }
      }
    };
    ws.onclose = () => {
      closed = true;
      clearTimeout(connTimer);
      for (const [, entry] of pending) {
        clearTimeout(entry.timer);
        entry.rej(new Error("CDP socket closed"));
      }
      pending.clear();
      for (const fn of closeListeners) {
        try {
          fn();
        } catch {
        }
      }
    };
  });
}
async function closeBrowserOverCdp(port2, timeoutMs = 3e3) {
  try {
    const res = await fetch(`http://127.0.0.1:${port2}/json/version`, { signal: AbortSignal.timeout(1500) });
    if (!res.ok) return false;
    const ver = await res.json();
    if (!ver?.webSocketDebuggerUrl) return false;
    const cdp = await openNativeCdp(ver.webSocketDebuggerUrl, timeoutMs);
    await cdp.send("Browser.close", {}, void 0, timeoutMs).catch(() => {
    });
    cdp.close();
    return true;
  } catch {
    return false;
  }
}
async function adoptOrphan(env, port2) {
  const userDataDir = import_node_path5.default.join(paths.profiles, env.id);
  const res = await fetch(`http://127.0.0.1:${port2}/json/version`, { signal: AbortSignal.timeout(2500) });
  if (!res.ok) return false;
  const ver = await res.json();
  if (!ver?.webSocketDebuggerUrl) return false;
  const cdp = await openNativeCdp(ver.webSocketDebuggerUrl, 4e3);
  let closed = false;
  const markClosed = () => {
    if (closed) return;
    closed = true;
    running.delete(env.id);
    onEnvClosedForSync(env.id);
    try {
      repo.markStopped(env.id);
    } catch (e) {
      log.warn("browser", `markStopped on close failed ${env.name}: ${e?.message || e}`);
    }
    log.info("browser", `closed ${env.name}`);
    broadcast({ type: "env:stopped", envId: env.id });
  };
  const close = async () => {
    try {
      await cdp.send("Browser.close", {}, void 0, 3e3).catch(() => {
      });
    } catch {
    }
    cdp.close();
    await new Promise((r) => setTimeout(r, 800));
    if (await probePort(port2, 400)) killProfileProcesses(userDataDir);
    markClosed();
  };
  cdp.onClose(markClosed);
  running.set(env.id, { mode: "native", cdp, cdpPort: port2, userDataDir, close, startedAt: Date.now(), ctx: null, page: null });
  repo.markStarted(env.id);
  log.warn("browser", `orphan adopted env=${env.name} (${env.id}) port=${port2}`);
  broadcast({ type: "env:started", envId: env.id });
  return true;
}
function reconcileRunningStatus() {
  const rows = db.prepare("SELECT id, seq, status FROM envs WHERE deleted_at IS NULL").all();
  const upd = db.prepare("UPDATE envs SET status = ? WHERE id = ?");
  let fixed = 0;
  const details = [];
  for (const r of rows) {
    const desired = running.has(r.id) ? "running" : "idle";
    if (String(r.status) !== desired) {
      upd.run(desired, r.id);
      fixed++;
      details.push(`seq${r.seq}:${r.status}->${desired}`);
    }
  }
  if (fixed) log.warn("browser", `status reconcile fixed=${fixed} ${details.join(", ")}`);
  return { checked: rows.length, fixed, details };
}
async function reconcileOrphanBrowsers() {
  const result = { scanned: 0, alive: 0, closed: 0, failed: 0 };
  let dirs = [];
  try {
    if (!import_node_fs5.default.existsSync(paths.profiles)) return result;
    dirs = import_node_fs5.default.readdirSync(paths.profiles, { withFileTypes: true }).filter((d) => d.isDirectory());
  } catch (e) {
    log.warn("browser", "orphan scan failed: " + (e?.message || e));
    return result;
  }
  await Promise.all(
    dirs.map(async (d) => {
      const id = d.name;
      result.scanned++;
      try {
        const pDir = import_node_path5.default.join(paths.profiles, id);
        const port2 = readDevToolsPort(pDir);
        if (!port2) return;
        if (!await probePort(port2)) return;
        result.alive++;
        log.warn("browser", `orphan browser alive env=${id} port=${port2}`);
        const ok = await closeBrowserOverCdp(port2, 3e3);
        if (!ok) killProfileProcesses(pDir);
        result.closed++;
        log.info("browser", `orphan browser closed env=${id} port=${port2}`);
      } catch (e) {
        result.failed++;
        log.warn("browser", `orphan browser close failed env=${id}: ${e?.message || e}`);
      }
    })
  );
  if (result.alive) {
    log.warn("browser", `orphan scan scanned=${result.scanned} alive=${result.alive} closed=${result.closed} failed=${result.failed}`);
  }
  return result;
}
function parseCookies(raw, domain) {
  const text = (raw || "").trim();
  if (!text) return [];
  const out = [];
  try {
    if (text.startsWith("[") || text.startsWith("{")) {
      const json = JSON.parse(text);
      const arr = Array.isArray(json) ? json : json.cookies || [];
      for (const c of arr) {
        if (!c?.name) continue;
        out.push({
          name: String(c.name),
          value: String(c.value ?? ""),
          domain: c.domain || domain,
          path: c.path || "/",
          secure: !!c.secure,
          httpOnly: !!c.httpOnly,
          sameSite: c.sameSite || "Lax",
          expires: c.expirationDate ? Math.floor(Number(c.expirationDate)) : -1
        });
      }
      return out;
    }
  } catch {
  }
  if (text.includes("	")) {
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim() || line.startsWith("#")) continue;
      const f = line.split("	");
      if (f.length >= 7) {
        out.push({ name: f[5], value: f[6], domain: f[0], path: f[2], secure: f[3] === "TRUE", expires: Number(f[4]) || -1 });
      }
    }
    return out;
  }
  for (const part of text.split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i <= 0) continue;
    out.push({ name: part.slice(0, i).trim(), value: part.slice(i + 1).trim(), domain, path: "/", secure: true, expires: -1 });
  }
  return out;
}
function buildTitlePrefixScript(prefix) {
  return `(() => {
  const PREFIX = ${JSON.stringify(prefix)};
  const SEP = ' \\u00B7 ';
  const apply = (value) => {
    const s = String(value == null ? '' : value);
    if (!s) return PREFIX;
    if (s === PREFIX) return s;
    if (s.startsWith(PREFIX + SEP)) return s;
    return PREFIX + SEP + s;
  };
  const D = Document.prototype;
  const desc = Object.getOwnPropertyDescriptor(D, 'title');
  const nativeGet = desc && desc.get;
  const nativeSet = desc && desc.set;
  const write = (v) => { try { if (nativeSet) nativeSet.call(document, v); else document.title = v } catch (e) {} };
  if (nativeSet) {
    try {
      Object.defineProperty(D, 'title', {
        configurable: true,
        enumerable: desc.enumerable,
        get: nativeGet,
        set: (v) => { write(apply(v)) }
      });
    } catch (e) {}
  }
  const current = () => { try { return nativeGet ? nativeGet.call(document) : document.title } catch (e) { return '' } };
  const sync = () => {
    try {
      const cur = current();
      const want = apply(cur);
      if (want !== cur) write(want);
    } catch (e) {}
  };
  const start = () => {
    sync();
    try {
      const t = document.querySelector('title');
      if (t) new MutationObserver(sync).observe(t, { childList: true, characterData: true, subtree: true });
      const head = document.head || document.documentElement;
      if (head) new MutationObserver(sync).observe(head, { childList: true, subtree: true });
    } catch (e) {}
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();`;
}
async function startEnv(env, proxy, opts) {
  const id = String(env?.id || "");
  if (!id) return { ok: false, message: "\u73AF\u5883\u4E0D\u5B58\u5728" };
  if (running.has(id)) return { ok: true, message: "\u5DF2\u5728\u8FD0\u884C" };
  if (starting.has(id)) return { ok: true, message: "\u6B63\u5728\u542F\u52A8\uFF0C\u8BF7\u7A0D\u5019" };
  const p = startEnvInner(env, proxy, opts);
  starting.set(id, p);
  try {
    return await p;
  } finally {
    starting.delete(id);
  }
}
async function startEnvInner(env, proxy, opts) {
  if (running.has(env.id)) return { ok: true, message: "\u5DF2\u5728\u8FD0\u884C" };
  const userDataDir = import_node_path5.default.join(paths.profiles, env.id);
  import_node_fs5.default.mkdirSync(userDataDir, { recursive: true });
  if (proxy && proxy.id) {
    let limit = 0;
    try {
      const v = Number(repo.getSettings().proxyShareLimit);
      if (Number.isFinite(v) && v >= 0) limit = v;
    } catch (e) {
    }
    const users = [];
    for (const rid of Array.from(running.keys())) {
      if (rid === env.id) continue;
      const other = repo.getEnv(rid);
      if (other && other.proxyId === proxy.id) users.push(other.name || rid);
    }
    if (limit > 0 && users.length >= limit) {
      return {
        ok: false,
        message: "\u8FD9\u6761\u4EE3\u7406\u5DF2\u540C\u65F6\u6302\u7740 " + users.length + " \u4E2A\u73AF\u5883\uFF08" + users.join("\u3001") + "\uFF09\uFF0C\u8FBE\u5230\u4E0A\u9650 " + limit + "\u3002\u4E00\u6761\u51FA\u53E3 IP \u6302\u592A\u591A\u53F7\u4F1A\u88AB\u5E73\u53F0\u5173\u8054\uFF0C\u5DF2\u4E2D\u6B62\u542F\u52A8\u3002\u8981\u653E\u5BBD\uFF0C\u628A settings.proxyShareLimit \u8C03\u5927\uFF1B\u8981\u7A33\u59A5\uFF0C\u8BF7\u7ED9\u8FD9\u4E2A\u73AF\u5883\u6362\u4E00\u6761\u4EE3\u7406\u3002"
      };
    }
  }
  const pendingPort = readDevToolsPort(userDataDir);
  if (pendingPort) {
    if (await probePort(pendingPort)) {
      try {
        if (await adoptOrphan(env, pendingPort)) return { ok: true, message: "\u5DF2\u5728\u8FD0\u884C\uFF08\u5B64\u513F\u6D4F\u89C8\u5668\u5DF2\u7EB3\u7BA1\uFF09" };
      } catch (e) {
        log.warn("browser", `orphan adopt failed env=${env.name}: ${e?.message || e}`);
      }
    }
    const killed = killProfileProcesses(userDataDir);
    if (killed) log.warn("browser", `orphan processes killed env=${env.name} count=${killed}`);
    try {
      import_node_fs5.default.rmSync(import_node_path5.default.join(userDataDir, "DevToolsActivePort"), { force: true });
    } catch {
    }
  }
  const fp = env.fingerprint || {};
  const platform = PLATFORMS.find((p) => p.value === env.platform);
  const startUrls = (Array.isArray(env.startUrls) ? env.startUrls : []).map((u) => String(u ?? "").trim()).filter((u) => u.length > 0);
  const startUrl = startUrls[0] || platform?.url || "https://www.google.com";
  let relay = null;
  let proxyCfg = null;
  let directProxy = null;
  let guardSource = null;
  let relayMode = opts.relayMode === "always" || opts.relayMode === "off" || opts.relayMode === "auto" ? opts.relayMode : String(process.env.MATRIXDESK_RELAY_MODE || "auto");
  if (relayMode !== "always" && relayMode !== "off") relayMode = "auto";
  if (proxy?.host) {
    let sshLocal = null;
    if ((proxy.type || "") === "ssh") {
      try {
        const origin = String(proxy.host) + ":" + String(proxy.port);
        const local = await ensureSshProxy(proxy);
        log.info("browser", "ssh proxy " + origin + " -> " + local.host + ":" + local.port);
        sshLocal = { host: local.host, port: local.port };
      } catch (e) {
        return { ok: false, message: "SSH \u4EE3\u7406\u8FDE\u4E0D\u4E0A\uFF1A" + String(e?.message || e) };
      }
    }
    const isLocalProxy = /^(127\.0\.0\.1|localhost)$/i.test(String(proxy.host));
    if (sshLocal || isLocalProxy) {
      const src = sshLocal || { host: String(proxy.host), port: proxy.port };
      proxyCfg = { type: "socks5", host: src.host, port: src.port, username: "", password: "" };
      guardSource = "ssh";
    } else {
      const guard = await guardTunnelProxy(env, proxy, opts.allowExternalProxy === true);
      if (!guard.ok) return { ok: false, message: guard.message };
      guardSource = guard.source;
      proxyCfg = {
        type: proxy.type || "http",
        host: proxy.host,
        port: guard.port,
        username: proxy.username,
        password: proxy.password
      };
    }
    const needsAuth = Boolean(proxyCfg.username || proxyCfg.password);
    if (relayMode === "off" && needsAuth) {
      return {
        ok: false,
        message: "relayMode=off\uFF0C\u4F46\u8BE5\u4EE3\u7406\u5E26\u8D26\u53F7\u5BC6\u7801\uFF0CChromium \u65E0\u6CD5\u76F4\u8FDE\u8BA4\u8BC1\u4EE3\u7406\u3002\u8BF7\u628A relayMode \u6539\u6210 auto \u6216 always\u3002"
      };
    }
    const useRelay = relayMode === "always" || relayMode === "auto" && needsAuth;
    if (useRelay) {
      try {
        const r = await startRelay(proxyCfg);
        relay = r;
        log.info("browser", `relay 127.0.0.1:${r.port} -> ${proxyCfg.type}://${proxyCfg.host}:${proxyCfg.port}`);
      } catch (e) {
        log.error("browser", "proxy relay failed: " + (e?.message || e));
        return {
          ok: false,
          message: "\u672C\u673A\u4EE3\u7406\u4E2D\u7EE7\u5EFA\u7ACB\u5931\u8D25\uFF0C\u5DF2\u62D2\u7EDD\u542F\u52A8\uFF1A" + String(e?.message || e) + "\u3002\u7ED1\u5B9A\u4E86\u4EE3\u7406\u5374\u76F4\u8FDE\uFF0C\u7B49\u4E8E\u628A\u672C\u673A\u771F\u5B9E IP \u66B4\u9732\u7ED9\u76EE\u6807\u7AD9\u70B9\uFF0C\u6240\u4EE5\u8FD9\u91CC\u4E0D\u964D\u7EA7\u542F\u52A8\u3002\u8BF7\u68C0\u67E5\u4EE3\u7406\u662F\u5426\u53EF\u7528\u540E\u91CD\u8BD5\u3002"
        };
      }
    } else {
      const scheme = proxyCfg.type === "socks5" ? "socks5" : proxyCfg.type === "https" ? "https" : "http";
      directProxy = `${scheme}://${proxyCfg.host}:${proxyCfg.port}`;
      log.info("browser", `direct proxy ${directProxy}\uFF08\u4E0A\u6E38\u65E0\u8BA4\u8BC1\uFF0C\u8DF3\u8FC7\u672C\u5730\u4E2D\u7EE7\uFF09`);
    }
  }
  let geo = null;
  const followIpTz = fp.timezoneByIp !== false;
  const wantGeoByIp = Boolean(followIpTz || fp.geoByIp !== false);
  if (proxyCfg) {
    const geoStartedAt = Date.now();
    geo = await lookupGeo(proxyCfg, { force: true }).catch(() => null);
    if (geo) {
      const expected = String(opts.expectedExitIp ?? process.env.MATRIXDESK_EXPECTED_EXIT_IP ?? "").trim();
      if (guardSource === "external" && !expected) {
        relay?.close();
        log.error("browser", "external proxy without expectedExitIp");
        return {
          ok: false,
          message: "\u8BE5\u73AF\u5883\u8DF3\u8FC7\u96A7\u9053\u6821\u9A8C\u3001\u8D70\u5916\u90E8\u4EE3\u7406\uFF0C\u4F46\u6CA1\u6709\u914D\u7F6E\u671F\u671B\u51FA\u53E3 IP\uFF08settings.expectedExitIp\uFF09\u3002\u8FD9\u7B49\u4E8E\u6CA1\u6709\u4EFB\u4F55\u4FDD\u62A4\uFF0C\u5DF2\u4E2D\u6B62\u542F\u52A8\u3002\u8BF7\u5148\u586B\u4E0A\u671F\u671B\u51FA\u53E3 IP \u518D\u542F\u52A8\u3002"
        };
      }
      const match = expected ? geo.ip === expected : true;
      log.info("browser", `exit ip ${geo.ip} ${geo.countryCode}/${geo.city} tz=${geo.timezone} via=${geo.source} (expected ${expected || "-"} [${opts.expectedExitIpSource}], match=${expected ? match : "n/a"})`);
      if (!match) {
        relay?.close();
        return {
          ok: false,
          message: `\u51FA\u53E3 IP \u4E0D\u7B26\uFF1A\u5B9E\u6D4B ${geo.ip}\uFF0C\u671F\u671B ${expected}\u3002\u7CFB\u7EDF\u4EE3\u7406\u53EF\u80FD\u88AB\u6539\u52A8\uFF0C\u5DF2\u4E2D\u6B62\u542F\u52A8\u3002\u8BF7\u786E\u8BA4\u7CFB\u7EDF\u4EE3\u7406\u8BBE\u7F6E\uFF0C\u6216\u5230\u300C\u4EE3\u7406\u7BA1\u7406\u300D\u70B9\u68C0\u6D4B\u540E\u518D\u542F\u52A8\u3002`
        };
      }
      try {
        if (proxy?.id) {
          repo.setProxyCheck(proxy.id, {
            ok: true,
            ip: geo.ip,
            country: geo.countryCode,
            city: geo.city,
            timezone: geo.timezone,
            latency: Date.now() - geoStartedAt
          });
        }
      } catch (e) {
        log.warn("browser", "proxy check write-back failed: " + (e?.message || e));
      }
      // 同平台同出口 IP 撞车启动防护（默认 running：拦截同平台同时在线撞 IP；strict：历史撞 IP 一律拦截）
      const ipGuardMode = String(repo.getSettings().blockIpCollision || "running").toLowerCase();
      if (geo.ip && ipGuardMode !== "off" && !opts.ignoreIpCollision) {
        const platKey = String(env.platform || "general").toLowerCase();
        for (const [rid, rt] of running.entries()) {
          if (rid === env.id) continue;
          if (rt?.exitIp && rt.exitIp === geo.ip) {
            const other = repo.getEnv(rid);
            if (other && String(other.platform || "general").toLowerCase() === platKey) {
              relay?.close();
              log.error("browser", `live ip collision blocked: ${env.name} vs running ${other.name} (${platKey}@${geo.ip})`);
              return {
                ok: false,
                message: `\u540C\u5E73\u53F0\u540C\u51FA\u53E3 IP \u5B9E\u65F6\u649E\u8F66\u62E6\u622A\uFF1A\u300C${other.name}\u300D\u5F53\u524D\u6B63\u5728\u4F7F\u7528 ${geo.ip} \u8FD0\u884C\uFF01\u4E3A\u9632\u6B62\u591A\u5E97\u94FA/\u8D26\u53F7\u5173\u8054\u5C01\u53F7\uFF0C\u5DF2\u7981\u6B62\u540C\u65F6\u542F\u52A8\u3002\u8BF7\u4E3A\u5176\u4E2D\u4E00\u4E2A\u73AF\u5883\u6362\u72EC\u4EAB\u9759\u6001\u4F4F\u5B85 IP\uFF0C\u6216\u5148\u5173\u95ED\u300C${other.name}\u300D\u3002`
              };
            }
          }
        }
        if (ipGuardMode === "strict") {
          const { computeIpCollisions } = require("./matrix-ops.js");
          const col = computeIpCollisions(repo, isRunning);
          const hit = col.byEnvId[env.id];
          if (hit && hit.count > 1) {
            relay?.close();
            log.error("browser", `strict ip collision blocked: ${env.name} (${hit.platform}@${hit.ip}) with ${hit.peers.join(",")}`);
            return {
              ok: false,
              message: `\u5F00\u5E97\u4E25\u683C\u9632\u649E\u62E6\u622A\uFF1A\u540C\u5E73\u53F0\u73AF\u5883\uFF08${hit.peers.slice(0, 5).join("\u3001")}\uFF09\u4E0E\u672C\u73AF\u5883\u5171\u7528\u51FA\u53E3 IP ${hit.ip}\u3002\u8BF7\u5148\u66F4\u6362\u72EC\u4EAB IP\uFF0C\u6216\u5728\u73AF\u5883\u5217\u8868\u300C\u649E\u8F66\u4F53\u68C0\u300D\u5F39\u7A97\u5207\u56DE\u300C\u4EC5\u62E6\u622A\u540C\u65F6\u5728\u7EBF\u300D\u6A21\u5F0F\u3002`
            };
          }
        }
      }
    } else {
      log.error("browser", `exit ip observation failed for ${proxyCfg.type}://${proxyCfg.host}:${proxyCfg.port}`);
      relay?.close();
      return {
        ok: false,
        message: `\u65E0\u6CD5\u786E\u8BA4\u51FA\u53E3 IP\uFF08${proxyCfg.host}:${proxyCfg.port}\uFF09\uFF1Aipwho / ipinfo / ipapi.co / freeipapi \u56DB\u4E2A\u89C2\u6D4B\u6E90\u672C\u6B21\u5168\u90E8\u5931\u8D25\u3002\u8FD9\u53EF\u80FD\u662F\u4EE3\u7406\u4E0D\u53EF\u7528\uFF0C\u4E5F\u53EF\u80FD\u662F\u89C2\u6D4B\u6E90\u88AB\u9650\u6D41\u6216\u7F51\u7EDC\u6296\u52A8\u2014\u2014\u4E24\u8005\u5728\u8FD9\u91CC\u5206\u4E0D\u5F00\uFF0C\u6240\u4EE5\u4E0D\u5141\u8BB8\u76F2\u76EE\u542F\u52A8\u3002\u8BF7\u5148\u5728\u300C\u4EE3\u7406\u7BA1\u7406\u300D\u70B9\u4E00\u6B21\u68C0\u6D4B\uFF1A\u68C0\u6D4B\u901A\u8FC7\u8BF4\u660E\u662F\u89C2\u6D4B\u6E90\u7684\u95EE\u9898\uFF0C\u7A0D\u540E\u91CD\u8BD5\u5373\u53EF\uFF1B\u68C0\u6D4B\u4E5F\u5931\u8D25\u518D\u6362\u4EE3\u7406\u3002`
      };
    }
  }
  let effectiveTz = "";
  if (followIpTz) {
    effectiveTz = String(geo?.timezone || fp.timezone || "");
    if (!effectiveTz) {
      relay?.close();
      log.error("browser", "timezone unresolved: timezoneByIp active but no geo and no fp.timezone");
      return {
        ok: false,
        message: "\u65F6\u533A\u65E0\u6CD5\u786E\u5B9A\uFF1A\u8BE5\u73AF\u5883\u8981\u6C42\u65F6\u533A\u8DDF\u968F\u51FA\u53E3 IP\uFF0C\u4F46\u672C\u6B21\u65E2\u6CA1\u6709\u53D6\u5230\u4EE3\u7406\u51FA\u53E3\u7684\u5730\u7406\u4FE1\u606F\uFF0C\u4E5F\u6CA1\u6709\u914D\u7F6E\u56FA\u5B9A\u65F6\u533A\u3002\u4E3A\u907F\u514D\u7F8E\u533A\u8D26\u53F7\u5E26\u7740\u672C\u673A\u65F6\u533A\u4E0A\u7F51\uFF0C\u5DF2\u4E2D\u6B62\u542F\u52A8\u3002\u8BF7\u5148\u786E\u8BA4\u4EE3\u7406\u53EF\u7528\uFF0C\u6216\u5728\u6307\u7EB9\u914D\u7F6E\u91CC\u586B\u4E00\u4E2A\u56FA\u5B9A\u65F6\u533A\u3002"
      };
    }
  } else {
    effectiveTz = String(fp.timezone || geo?.timezone || "");
  }
  // 本机低内存防 OOM 闪退丢 Cookie 保护
  {
    const freeGb = require("node:os").freemem() / 1024 / 1024 / 1024;
    if (freeGb < 0.85 && running.size > 0 && !opts.ignoreMemoryGuard) {
      relay?.close();
      log.error("browser", `low ram launch blocked: free=${freeGb.toFixed(2)}GB running=${running.size}`);
      return {
        ok: false,
        message: `\u672C\u673A\u7A7A\u95F2\u5185\u5B58\u4EC5\u5269 ${freeGb.toFixed(2)} GB\uFF08\u5DF2\u540C\u65F6\u6253\u5F00 ${running.size} \u4E2A\u7A97\u53E3\uFF09\uFF0C\u7EE7\u7EED\u591A\u5F00\u6781\u6613\u89E6\u53D1\u5185\u5B58\u6EA2\u51FA\u5BFC\u81F4\u5DF2\u5F00\u5E97\u94FA\u95EA\u9000\u4E22 Cookie\uFF01\u8BF7\u5148\u5173\u95ED\u95F2\u7F6E\u7A97\u53E3\u6216\u6E05\u7406\u540E\u53F0\u7A0B\u5E8F\u540E\u518D\u542F\u52A8\u3002`
      };
    }
  }
  const langList = (() => {
    if (Array.isArray(fp.languages) && fp.languages.length) return fp.languages.map(String);
    if (wantGeoByIp && geo?.countryCode) return languagesForCountry(geo.countryCode);
    return ["en-US", "en"];
  })();
  const primaryLang = langList[0] || "en-US";
  const isMobile = String(fp.deviceMode || "") === "mobile";
  const isTikTok = String(env.platform || "").toLowerCase() === "tiktok"
    || startUrls.some((u) => /(^|\.)tiktok\.com\b/i.test(u))
    || /(^|\.)tiktok\.com\b/i.test(startUrl);
  const exePath = chromiumExe({ env, fp, isTikTok, platformKey: platform?.key || env.platform });
  if (!exePath) {
    relay?.close();
    log.error("browser", "no usable Fury/Fingerprint/TigerBrowser/Chrome executable found");
    return {
      ok: false,
      message: "\u672A\u627E\u5230\u53EF\u7528\u7684\u6D4F\u89C8\u5668\u5185\u6838\uFF08\u5DF2\u7981\u6B62\u56DE\u9000\u5230 Edge\uFF09\u3002\u8BF7\u786E\u8BA4 resources/kernel \u4E0B\u7684\u5185\u6838\u662F\u5426\u5B8C\u6574\u3002"
    };
  }
  const kernel = kernelVersionInfo(exePath);
  const furyLauncherExe = isFuryKernel(exePath) ? findFuryLauncherExe() : "";
  const furyKernel = Boolean(isFuryKernel(exePath) && furyLauncherExe);
  const fpKernel = !furyKernel && isFingerprintKernel(exePath);
  const nativeFpKernel = furyKernel || fpKernel;
  const fpSeed32 = fpKernel ? deriveFingerprintSeed32(env, fp) : 0;
  const hwCores = fpKernel ? deriveMainstreamCpu(fpSeed32, fp) : 0;
  // 使用 fury-core 158 或 fingerprint-chromium 时，全部硬件/Canvas/WebGL/Audio/时区/语言均在 C++ 内核层生成，彻底零 JS 注入
  const pureMode = nativeFpKernel || isTikTok || fp.pureHardware === true;
  const uaRaw = String(fp.userAgent || env.userAgent || "");
  const uaFinal = uaRaw ? normalizeUA(uaRaw, kernel.major) : "";
  const dpr = Number(fp.dpr) > 0 ? Number(fp.dpr) : 1;
  const allowDirect = String(repo.getSettings().allowDirect ?? "").toLowerCase() === "true";
  if (!proxy?.host && !allowDirect) {
    relay?.close();
    return {
      ok: false,
      message: "\u8FD9\u4E2A\u73AF\u5883\u6CA1\u6709\u7ED1\u5B9A\u4EE3\u7406\u3002\u542F\u52A8\u4F1A\u7528\u672C\u673A\u771F\u5B9E IP \u4E0A\u7F51\uFF0C\u5E73\u53F0\u4F1A\u76F4\u63A5\u770B\u5230\u4F60\u7684\u6240\u5728\u5730\u3002\u8BF7\u5148\u5728\u300C\u4EE3\u7406\u7BA1\u7406\u300D\u7ED9\u5B83\u7ED1\u4E00\u6761\u4EE3\u7406\uFF1B\u786E\u5B9E\u8981\u76F4\u8FDE\uFF0C\u628A settings.allowDirect \u8BBE\u6210 true\u3002"
    };
  }
  const webrtcMode = String(fp.webrtc || "");
  const needWebrtcGuard = webrtcMode !== "real" && webrtcMode !== "local";
  const kCfg = loadKernelConfig();
  let effectiveDpr = "host";
  // Windows 桌面端仅允许整数 1 倍缩放（避免小数缩放造成 availWidth > screen.width 异常）。
  // fury-core 与 fingerprint-chromium 统一处理：dprMode=1 时 Chromium 实际 device-scale-factor
  // 与 fury-core C++ 内核的 screen.devicePixelRatio 必须双端同时锁 1x，
  // 否则在 125%/150% 系统缩放或 @1.25 画像下，跨进程 OOPIF iframe（如 Google reCAPTCHA bframe）
  // 会出现 1.0 vs 1.25 错位，导致验证码图片右侧与底部 VERIFY 按钮被裁切且点击坐标偏移。
  const dprPref = String(fp.dprMode || repo.getSettings().dprMode || (platformCompat.IS_MAC ? "persona" : kCfg.defaultDprMode || "1")).trim().toLowerCase();
  const forceDprOne = !isMobile && dprPref === "1";
  const enforcedScaleFactor = forceDprOne ? 1 : (!pureMode && dpr > 0 && Number.isInteger(dpr) ? dpr : 0);
  let furyBundle = null;
  if (furyKernel) {
    const { deriveFuryCoreConfig } = require("./fury-personas.js");
    furyBundle = deriveFuryCoreConfig(env, fp, {
      chromeFullVersion: kernel.full,
      timezone: effectiveTz || "America/Los_Angeles",
      languages: langList,
      uiLocale: primaryLang,
      needWebrtcGuard,
      forceDeviceScaleFactor: enforcedScaleFactor,
      geo: (fp.geo === "allow" || fp.geoByIp || wantGeoByIp) && geo ? { latitude: geo.latitude, longitude: geo.longitude } : null
    });
  }
  const deskWin = furyKernel
    ? { w: furyBundle.meta.winW, h: furyBundle.meta.winH }
    : fpKernel ? deriveDesktopWindowSize(fpSeed32, fp) : { w: 1440, h: 900 };
  const winW = isMobile ? Math.max(360, Number(fp.screenWidth) || 390) : nativeFpKernel ? deskWin.w : pureMode ? 1440 : Math.min(Number(fp.screenWidth) || 1440, 1920);
  const winH = isMobile ? Math.max(640, Number(fp.screenHeight) || 844) : nativeFpKernel ? deskWin.h : pureMode ? 900 : Math.max(600, Math.min((Number(fp.screenHeight) || 1020) - 120, 960));
  const disabledFeatures = ["Translate", "MediaRouter"];
  if (furyKernel) {
    disabledFeatures.push("DeviceBoundSessions");
    // macOS Chromium 158 默认开启 KeychainKeyProviderUserDataDirProtection 会导致非默认 user-data-dir 重启清空 Cookie，必须关闭
    if (platformCompat.IS_MAC) {
      disabledFeatures.push("KeychainKeyProviderUserDataDirProtection");
    }
  }
  if (fpKernel) {
    // 禁用 WebGPU 服务，避免 WebGL 伪装成 AMD/Intel/RTX 时 WebGPU 透传本机真实显卡架构
    disabledFeatures.push("WebGPUService");
  }
  // 绝不禁用 PrivateNetworkAccessRespectPreflightResults，始终保持 Chrome 原生内网端口扫描防线生效
  // 高版本内核回退到低版本时自动清理旧 Service Worker，防止 0x80000003 闪退（绝不碰 Cookies）
  migrateDowngradedProfile(userDataDir, kernel.major, env.name || env.id);
  const lowMemoryMode = String(repo.getSettings().lowMemoryMode ?? "true").toLowerCase() !== "false";
  const enableFeatures = [];
  if (furyKernel) enableFeatures.push("BoundSessionCredentialsKillSwitch");
  if (isMobile) enableFeatures.push("TouchpadOverscrollHistoryNavigation");
  const args = [
    `--user-data-dir=${userDataDir}`,
    "--no-first-run",
    "--no-default-browser-check",
    ...(furyKernel
      ? (platformCompat.IS_WIN ? ["--disable-field-trial-config", "--do-not-de-elevate"] : ["--disable-field-trial-config", "--use-mock-keychain"])
      : ["--disable-blink-features=AutomationControlled"]),
    ...(platformCompat.IS_LINUX && process.env.MATRIXDESK_LINUX_NO_SANDBOX === "1" ? ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"] : []),
    ...(enableFeatures.length ? [`--enable-features=${enableFeatures.join(",")}`] : []),
    `--disable-features=${disabledFeatures.join(",")}`,
    // 关掉 QUIC：UDP 的 HTTP/3 可能绕过代理直连
    "--disable-quic",
    // 零指纹副作用的单机省内存与磁盘 I/O 限流（防多店铺爆内存/机械盘卡顿）
    "--disk-cache-size=104857600",
    "--media-cache-size=52428800",
    "--disable-component-update",
    "--disable-domain-reliability",
    "--no-pings",
    ...(lowMemoryMode ? ["--renderer-process-limit=4"] : []),
    `--lang=${primaryLang}`,
    `--window-size=${winW},${winH}`,
    // MOBILE_MODE 移动模式：触屏事件
    ...isMobile ? ["--touch-events=enabled"] : []
  ];
  const furyMatchedDpr = furyKernel && platformCompat.IS_MAC && !forceDprOne ? Number(furyBundle?.config?.screen?.devicePixelRatio || 0) : 0;
  if (forceDprOne) {
    args.push("--force-device-scale-factor=1");
    effectiveDpr = "1";
  } else if (furyMatchedDpr > 0 && Number.isInteger(furyMatchedDpr)) {
    args.push(`--force-device-scale-factor=${furyMatchedDpr}`);
    effectiveDpr = String(furyMatchedDpr);
  }
  if (fpKernel) {
    // fingerprint-chromium C++ 原生命令行指纹参数：默认与宿主 TCP/IP 栈同源（Windows->windows, Linux->linux, macOS->macos）
    const rawPlat = String(fp.os || env.os || platformCompat.defaultHostOsTag()).toLowerCase();
    const fpPlatform = rawPlat.includes("mac") ? "macos" : rawPlat.includes("linux") ? "linux" : "windows";
    args.push(`--fingerprint=${fpSeed32}`);
    args.push("--fingerprint-brand=Chrome");
    args.push(`--fingerprint-platform=${fpPlatform}`);
    args.push(`--fingerprint-hardware-concurrency=${hwCores}`);
    args.push(`--accept-lang=${langList.join(",")}`);
    if (effectiveTz) args.push(`--timezone=${effectiveTz}`);
    if (needWebrtcGuard) args.push("--disable-non-proxied-udp");
    if (fp.disableSpoofing) {
      const ds = Array.isArray(fp.disableSpoofing) ? fp.disableSpoofing.join(",") : String(fp.disableSpoofing).trim();
      if (ds) args.push(`--disable-spoofing=${ds}`);
    }
  }
  if (!pureMode && !forceDprOne && dpr > 0 && Number.isInteger(dpr)) {
    args.push(`--force-device-scale-factor=${dpr}`);
  }
  // 桌面 Windows 统一使用内核原生 UA 与 Client Hints，彻底消除主线程与 Worker 冲突
  const needCustomUa = !pureMode && Boolean(uaFinal) && (isMobile || String(fp.os || "windows").toLowerCase() !== "windows");
  if (needCustomUa) args.push(`--user-agent=${uaFinal}`);
  log.info("browser", `exe ${import_node_path5.default.basename(exePath)} mode=${furyKernel ? `fury-158(persona=${furyBundle.meta.personaId},cpu=${furyBundle.meta.cores},mem=${furyBundle.meta.memGb},scr=${furyBundle.meta.screen},cseed=${furyBundle.meta.canvasSeed})` : fpKernel ? `fp-kernel(seed=${fpSeed32},cpu=${hwCores},policy=${fp.seedPolicy || "legacy"},dpr=${effectiveDpr})` : pureMode ? "pure-hardware" : "custom-fp"} ua=${needCustomUa ? uaFinal : "(native)"} kernel=${kernel.full} tz=${effectiveTz || "(host)"} lang=${langList.join(",")}`);
  if (fp.hardwareAccel === "off" || fp.accelerate === "2") args.push("--disable-gpu");
  if (fp.hardwareAccel === "on" || fp.accelerate === "1") {
    args.push("--ignore-gpu-blocklist", "--enable-gpu-rasterization");
  }
  const rawArgs = String(fp.launchArgs || fp.startArgs || "");
  if (rawArgs.trim()) {
    rawArgs.split(/[\r\n]+|\s+/).map((s) => s.trim()).filter((s) => s.startsWith("-") && s.length > 1 && !/^--(enable-automation|no-sandbox)$/i.test(s)).forEach((a) => args.push(a));
  }
  // 真实 Chrome 扩展目录挂载（支持单环境或批量挂载的本地解压插件）
  try {
    const { resolveExtensionPathsForEnv } = require("./matrix-ops.js");
    const extDirs = resolveExtensionPathsForEnv(repo, fp);
    if (extDirs.length) {
      const extList = extDirs.join(",");
      args.push(`--disable-extensions-except=${extList}`);
      args.push(`--load-extension=${extList}`);
      log.info("browser", `mounted ${extDirs.length} extension(s) for ${env.name}: ${extDirs.map((d) => import_node_path5.default.basename(d)).join(", ")}`);
    }
  } catch (e) {
    log.warn("browser", `extension resolve failed: ${e?.message || e}`);
  }
  if (proxy?.host && !relay && !directProxy) {
    log.error("browser", "proxy bound but no --proxy-server would be applied");
    return {
      ok: false,
      message: "\u8BE5\u73AF\u5883\u5DF2\u7ED1\u5B9A\u4EE3\u7406\uFF0C\u4F46\u542F\u52A8\u53C2\u6570\u91CC\u6CA1\u6709\u4EE3\u7406\uFF08\u4E2D\u7EE7\u548C\u76F4\u8FDE\u90FD\u4E0D\u53EF\u7528\uFF09\u3002\u6B64\u65F6\u542F\u52A8\u4F1A\u8BA9\u6D4F\u89C8\u5668\u8D70\u672C\u673A\u771F\u5B9E IP\uFF0C\u5DF2\u4E2D\u6B62\u3002"
    };
  }
  if (relay) {
    args.push(`--proxy-server=http://127.0.0.1:${relay.port}`);
  } else if (directProxy) {
    args.push(`--proxy-server=${directProxy}`);
  }
  if (relay || directProxy) {
    args.push("--proxy-bypass-list=127.0.0.1;localhost;<local>");
    // 强制所有公网域名经代理远端解析，彻底堵死本地中国运营商 DNS 泄露（排除 127.0.0.1 / localhost 及直连代理域名自身）
    const dnsExcludes = ["127.0.0.1", "localhost"];
    if (!relay && directProxy && proxyCfg?.host) {
      const h = String(proxyCfg.host).trim();
      const isIpLit = /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.includes(":");
      if (h && !isIpLit && !dnsExcludes.includes(h)) dnsExcludes.push(h);
    }
    args.push(`--host-resolver-rules=MAP * ~NOTFOUND , ${dnsExcludes.map((h) => `EXCLUDE ${h}`).join(", ")}`);
  }
  // 高敏店铺「无 CDP 纯净模式」：C++ 指纹内核完全免 CDP 启动，零本地调试端口暴露
  const stealthNoCdp = Boolean(fp.stealthNoCdp && nativeFpKernel && !isMobile);
  let cdpPort = null;
  let stealthStartUrls = [];
  if (!stealthNoCdp) {
    cdpPort = await pickFreePort();
    args.push("--remote-debugging-port=" + cdpPort);
    args.push("--remote-debugging-address=127.0.0.1");
    args.push("about:blank");
  } else {
    const startedAt = /* @__PURE__ */ new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const startFile = writeStartPage({
      name: env.name || "\u672A\u547D\u540D\u73AF\u5883",
      startedAt: startedAt.getFullYear() + "-" + pad(startedAt.getMonth() + 1) + "-" + pad(startedAt.getDate()) + " " + pad(startedAt.getHours()) + ":" + pad(startedAt.getMinutes()) + ":" + pad(startedAt.getSeconds()),
      group: env.groupName || "\u672A\u5206\u7EC4",
      seq: String(env.seq || env.index || 1),
      envId: String(env.id).slice(0, 8),
      account: env.account || env.username || "-",
      ipChannel: geo?.source || "IPinfo",
      coreVersion: furyKernel ? `fury-core ${kernel.full}\uFF08\u9AD8\u654F\u5E97\u94FA\u65E0 CDP \u7EAF\u51C0\u6A21\u5F0F \xB7 ${furyBundle.meta.personaId}\uFF09` : `fingerprint-chromium ${kernel.full}\uFF08\u65E0 CDP \u7EAF\u51C0\u6A21\u5F0F\uFF09`,
      userAgent: furyBundle?.config?.navigator?.userAgent || uaFinal || fp.userAgent || "",
      timezone: effectiveTz ? effectiveTz + "\uFF08C++ \u539F\u751F\u9501\u65F6\u533A\uFF09" : "\u8DDF\u968F IP",
      language: langList.join(", "),
      resolution: furyKernel ? `\u5C4F\u5E55 ${furyBundle.meta.screen} \xB7 \u7A97\u53E3 ${winW}x${winH} \xB7 ${furyBundle.meta.cores} \u6838 \xB7 \u65E0 CDP \u7EAF\u51C0` : `\u7A97\u53E3 ${winW}x${winH}`,
      platform: platform?.label || env.platform || "Windows",
      webrtc: (needWebrtcGuard ? "WebRTC \u9632\u6CC4\u6F0F (disable_non_proxied_udp)" : "WebRTC " + (fp.webrtc || "\u8F6C\u53D1")) + " / DNS \u9632\u6CC4\u6F0F / \u65E0 CDP \u7AEF\u53E3",
      proxy: proxy?.host ? String(proxy.type || "http") + "://" + proxy.host + ":" + proxy.port : "\u76F4\u8FDE\uFF08\u672A\u7ED1\u5B9A\u4EE3\u7406\uFF09"
    });
    const startPort = await ensureStartServer();
    const pathOrUrl = startPort ? startPageUrl(String(env.id).slice(0, 8)) : (0, import_node_url.pathToFileURL)(startFile).href;
    stealthStartUrls = [pathOrUrl, startUrl, ...startUrls.slice(1)].filter(Boolean);
    args.push(...stealthStartUrls);
    try { import_node_fs5.default.unlinkSync(import_node_path5.default.join(userDataDir, "cdp.json")); } catch {}
  }
  // 预写 Default/Preferences：WebRTC 防泄漏（强制校验）+ 原生 Accept-Language + Chrome 官方内存节省模式
  {
    const prefFile = import_node_path5.default.join(userDataDir, "Default", "Preferences");
    try {
      import_node_fs5.default.mkdirSync(import_node_path5.default.dirname(prefFile), { recursive: true });
      let prefs = {};
      if (import_node_fs5.default.existsSync(prefFile)) {
        try {
          prefs = JSON.parse(import_node_fs5.default.readFileSync(prefFile, "utf8"));
        } catch {
          prefs = {};
        }
      }
      prefs.intl = {
        ...prefs.intl || {},
        accept_languages: langList.join(","),
        selected_languages: langList.join(",")
      };
      if (lowMemoryMode) {
        prefs.performance_tuning = {
          ...prefs.performance_tuning || {},
          high_efficiency_mode_state: 1
        };
      }
      if (!/^zh\b/i.test(primaryLang)) {
        prefs.webkit = {
          ...prefs.webkit || {},
          webprefs: {
            ...prefs.webkit?.webprefs || {},
            fonts: {
              ...prefs.webkit?.webprefs?.fonts || {},
              fangsong: { Zyyy: "Times New Roman", Hans: "Times New Roman" }
            }
          }
        };
      }
      if (needWebrtcGuard) {
        prefs.webrtc = {
          ...prefs.webrtc || {},
          ip_handling_policy: "disable_non_proxied_udp",
          multiple_routes_enabled: false,
          nonproxied_udp_enabled: false
        };
      }
      // 自动自愈下载/另存为目录（修复换机迁移后残留不存在盘符 E:\ / F:\ 导致下载与另存为失败的问题）
      try {
        const { healProfileDownloadPrefs } = require("./media-downloader.js");
        prefs = healProfileDownloadPrefs(prefs);
      } catch {}
      import_node_fs5.default.writeFileSync(prefFile, JSON.stringify(prefs));
      if (needWebrtcGuard) {
        const back = JSON.parse(import_node_fs5.default.readFileSync(prefFile, "utf8"));
        const ok = back?.webrtc?.ip_handling_policy === "disable_non_proxied_udp" && back?.webrtc?.nonproxied_udp_enabled === false && back?.webrtc?.multiple_routes_enabled === false;
        if (!ok) throw new Error("read-back mismatch");
        log.info("browser", `webrtc prefs ok (${back.webrtc.ip_handling_policy})`);
      }
    } catch (e) {
      if (needWebrtcGuard) {
        relay?.close();
        log.error("browser", "webrtc prefs failed: " + e?.message);
        return {
          ok: false,
          message: "WebRTC \u9632\u6CC4\u6F0F\u914D\u7F6E\u5199\u5165\u5931\u8D25\uFF0C\u5DF2\u4E2D\u6B62\u542F\u52A8\uFF08\u4E0D\u5141\u8BB8\u5728\u672A\u9632\u62A4\u7684\u60C5\u51B5\u4E0B\u4E0A\u7F51\uFF09\uFF1A" + (e?.message || "")
        };
      }
      log.warn("browser", "intl prefs write failed: " + (e?.message || e));
    }
  }
  let child = null;
  let furyChildPid = 0;
  let cdp = null;
  let watchdogTimer = null;
  let childExited = false;
  try {
    const spawnEnv = { ...process.env };
    if (effectiveTz) spawnEnv.TZ = effectiveTz;
    if (furyKernel) {
      child = (0, import_node_child_process2.spawn)(furyLauncherExe, [exePath, "--", ...args], {
        stdio: ["pipe", "pipe", "pipe"],
        env: spawnEnv,
        windowsHide: true
      });
      let launcherOut = "";
      let launcherErr = "";
      child.stdout?.on("data", (chunk) => {
        if (!furyChildPid) {
          launcherOut = (launcherOut + String(chunk || "")).slice(-1024);
          const m = launcherOut.match(/FURY_CHILD_PID=(\d+)/);
          if (m) furyChildPid = Number(m[1]) || 0;
        }
      });
      child.stderr?.on("data", (chunk) => {
        if (launcherErr.length < 4096) {
          launcherErr += String(chunk || "").slice(0, 4096 - launcherErr.length);
        }
      });
      child.once("exit", (code) => {
        childExited = true;
        if (code && launcherErr.trim()) {
          log.warn("browser", `fury-launcher exited code=${code}: ${launcherErr.trim().slice(0, 300)}`);
        }
      });
      child.stdin?.end(Buffer.from(JSON.stringify(furyBundle.config), "utf8"));
    } else {
      child = (0, import_node_child_process2.spawn)(exePath, args, { stdio: "ignore", env: spawnEnv });
      child.once("exit", () => {
        childExited = true;
      });
    }
    let aliveTimer = null;
    if (!stealthNoCdp) {
      const ver = await waitCdpVersion(cdpPort, () => childExited, 25e3);
      cdp = await openNativeCdp(ver.webSocketDebuggerUrl, 15e3);
      try {
        import_node_fs5.default.writeFileSync(import_node_path5.default.join(userDataDir, "cdp.json"), JSON.stringify({ port: cdpPort, at: (/* @__PURE__ */ new Date()).toISOString() }), "utf8");
      } catch (e) {
        log.warn("browser", "cdp.json write failed: " + e?.message);
      }
      log.info("browser", `native spawn pid=${furyChildPid || child.pid}${furyKernel ? ` (launcher=${child.pid})` : ""} cdp=127.0.0.1:${cdpPort} browser=${ver.Browser || kernel.full}`);

      // 轻量页面配置：fury-core 158 / fingerprint-chromium 已在 C++ 层原生完成时区/语言/硬件/Canvas/WebGL/Audio，零 JS 注入且免 CDP 时区覆盖
      const initScript = pureMode ? "" : buildInitScript({ ...fp, languages: langList, seed: fp.seed || String(env.id) });
      const lat = fp.geoByIp || wantGeoByIp ? geo?.latitude : fp.latitude;
      const lon = fp.geoByIp || wantGeoByIp ? geo?.longitude : fp.longitude;
      const latOk = typeof lat === "number" && Number.isFinite(lat) && lat >= -90 && lat <= 90;
      const lonOk = typeof lon === "number" && Number.isFinite(lon) && lon >= -180 && lon <= 180;
      const notNullIsland = !(latOk && lonOk && lat === 0 && lon === 0);
      const needGeoOverride = !furyKernel && (fp.geo === "allow" || fp.geoByIp) && latOk && lonOk && notNullIsland;
      const needPerPageAttach = !nativeFpKernel || isMobile || needGeoOverride;
      const sessionByTarget = /* @__PURE__ */ new Map();
      const configuredSessions = /* @__PURE__ */ new Set();
      const applyLightEmulation = async (sid) => {
        if (!nativeFpKernel) {
          if (effectiveTz) {
            await cdp.send("Emulation.setTimezoneOverride", { timezoneId: effectiveTz }, sid, 8e3).catch(() => {
            });
          }
          await cdp.send("Emulation.setLocaleOverride", { locale: primaryLang }, sid, 8e3).catch(() => {
          });
        }
      };
      const configureSession = async (sid) => {
        await applyLightEmulation(sid);
        if (configuredSessions.has(sid)) return;
        configuredSessions.add(sid);
        if (!nativeFpKernel) {
          await cdp.send("Page.enable", {}, sid, 8e3).catch(() => {
          });
        }
        if (!pureMode && isMobile) {
          const mobilePlatform = String(fp.os || "").toLowerCase() === "ios" ? "iPhone" : "Linux armv8l";
          if (uaFinal) {
            const baseMeta = uaMetadata(kernel.major, kernel.full);
            const meta = {
              ...baseMeta,
              platform: String(fp.os || "").toLowerCase() === "ios" ? "iOS" : "Android",
              mobile: true,
              model: fp.deviceModel || (String(fp.os || "").toLowerCase() === "ios" ? "iPhone" : "Pixel 8")
            };
            await cdp.send("Emulation.setUserAgentOverride", {
              userAgent: uaFinal,
              platform: mobilePlatform,
              acceptLanguage: langList.join(","),
              userAgentMetadata: meta
            }, sid, 8e3).catch(() => {
            });
          }
          const mw = Number(fp.screenWidth) || 390;
          const mh = Number(fp.screenHeight) || 844;
          await cdp.send("Emulation.setDeviceMetricsOverride", { width: mw, height: mh, deviceScaleFactor: Number(fp.dpr) || 3, mobile: true, screenWidth: mw, screenHeight: mh }, sid, 8e3).catch(() => {
          });
          await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 }, sid, 8e3).catch(() => {
          });
        }
        if (needGeoOverride) {
          await cdp.send("Emulation.setGeolocationOverride", { latitude: lat, longitude: lon, accuracy: fp.accuracy || 1e3 }, sid, 8e3).catch(() => {
          });
        }
        if (initScript) {
          await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: initScript }, sid, 8e3).catch(() => {
          });
        }
      };
      const ensureTargetSession = async (targetId) => {
        if (sessionByTarget.has(targetId)) return sessionByTarget.get(targetId);
        const r = await cdp.send("Target.attachToTarget", { targetId, flatten: true }, void 0, 8e3);
        if (r?.sessionId) sessionByTarget.set(targetId, r.sessionId);
        return r?.sessionId;
      };
      if (needPerPageAttach) {
        cdp.onEvent((m) => {
          if (m.method === "Target.attachedToTarget") {
            const { sessionId, targetInfo } = m.params || {};
            if (sessionId && targetInfo?.type === "page") {
              if (targetInfo.targetId) sessionByTarget.set(targetInfo.targetId, sessionId);
              configureSession(sessionId).catch(() => {
              });
            }
          } else if (m.method === "Page.frameNavigated") {
            if (m.sessionId && m.params?.frame && !m.params.frame.parentId) {
              applyLightEmulation(m.sessionId).catch(() => {
              });
            }
          } else if (m.method === "Target.detachedFromTarget") {
            const sid = m.params?.sessionId;
            if (sid) {
              configuredSessions.delete(sid);
              for (const [tid, s] of sessionByTarget) {
                if (s === sid) sessionByTarget.delete(tid);
              }
            }
          }
        });
        await cdp.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }, void 0, 8e3);
      }

      const actualUa = ver["User-Agent"] || (needCustomUa ? uaFinal : fp.userAgent || env.userAgent || "");
      const startedAt = /* @__PURE__ */ new Date();
      const pad = (n) => String(n).padStart(2, "0");
      const startFile = writeStartPage({
        name: env.name || "\u672A\u547D\u540D\u73AF\u5883",
        startedAt: startedAt.getFullYear() + "-" + pad(startedAt.getMonth() + 1) + "-" + pad(startedAt.getDate()) + " " + pad(startedAt.getHours()) + ":" + pad(startedAt.getMinutes()) + ":" + pad(startedAt.getSeconds()),
        group: env.groupName || "\u672A\u5206\u7EC4",
        seq: String(env.seq || env.index || 1),
        envId: String(env.id).slice(0, 8),
        account: env.account || env.username || "-",
        ipChannel: geo?.source || "IPinfo",
        coreVersion: furyKernel ? `fury-core ${kernel.full}\uFF08C++ \u5185\u6838\u7EA7\u6307\u7EB9 \xB7 ${furyBundle.meta.personaId} \xB7 ${furyBundle.meta.memGb}GB \u5408\u89C4\uFF09` : fpKernel ? `fingerprint-chromium ${kernel.full}\uFF08C++ \u5185\u6838\u7EA7\u6307\u7EB9 \xB7 Seed ${fpSeed32}${fp.seedPolicy === "mem8" ? " \xB7 8GB \u5408\u89C4\u9501\u5B9A" : " \xB7 \u8001\u73AF\u5883\u4FDD\u6301\u539F\u786C\u4EF6"}\uFF09` : kernel.full,
        userAgent: actualUa,
        timezone: effectiveTz ? nativeFpKernel ? effectiveTz + "\uFF08C++ \u539F\u751F\u9501\u65F6\u533A\uFF09" : wantGeoByIp ? effectiveTz + "\uFF08\u8DDF\u968F IP\uFF09" : effectiveTz : "\u8DDF\u968F IP",
        language: langList.join(", "),
        resolution: furyKernel ? `\u5C4F\u5E55 ${furyBundle.meta.screen} \xB7 \u7A97\u53E3 ${winW}x${winH} \xB7 ${furyBundle.meta.cores} \u6838 \xB7 \u96F6 JS \u6CE8\u5165` : fpKernel ? `\u7A97\u53E3 ${winW}x${winH} \xB7 DPR ${effectiveDpr === "1" ? "1.0\uFF08\u4E3B\u6D41\u6574\u6570\u500D\uFF09" : "\u8DDF\u968F\u7CFB\u7EDF"} \xB7 ${hwCores} \u6838 \xB7 \u96F6 JS \u6CE8\u5165` : pureMode ? "\u8DDF\u968F\u771F\u673A\uFF08\u7EAF\u51C0\u786C\u4EF6\u6A21\u5F0F\uFF09" : fp.resolution || String(fp.screenWidth || 1440) + "x" + String(fp.screenHeight || 900),
        platform: platform?.label || env.platform || "Windows",
        webrtc: (needWebrtcGuard ? "WebRTC \u9632\u6CC4\u6F0F (disable_non_proxied_udp)" : "WebRTC " + (fp.webrtc || "\u8F6C\u53D1")) + (furyKernel ? " / DNS \u9632\u6CC4\u6F0F / WebGPU \u4E0E\u663E\u5361\u4E00\u81F4\u4F2A\u88C5" : fpKernel ? " / WebGPU \u5DF2\u7981\u7528" : ""),
        proxy: proxy?.host ? String(proxy.type || "http") + "://" + proxy.host + ":" + proxy.port : "\u76F4\u8FDE\uFF08\u672A\u7ED1\u5B9A\u4EE3\u7406\uFF09"
      });
      const startPort = await ensureStartServer();
      const pathOrUrl = startPort ? startPageUrl(String(env.id).slice(0, 8)) : (0, import_node_url.pathToFileURL)(startFile).href;

      // 定位初始空白标签页，先写 Cookie（若有）再锁时区并打开自检页
      let initialPages = [];
      try {
        const lr = await fetch(`http://127.0.0.1:${cdpPort}/json/list`, { signal: AbortSignal.timeout(3e3) });
        if (lr.ok) initialPages = (await lr.json()).filter((t) => t.type === "page");
      } catch {
      }
      let checkTargetId = initialPages[0]?.id;
      if (!checkTargetId) {
        const created = await cdp.send("Target.createTarget", { url: "about:blank" });
        checkTargetId = created.targetId;
      }
      const checkSid = await ensureTargetSession(checkTargetId);
      await configureSession(checkSid);

      const domain = platform ? new URL(platform.url).hostname : "google.com";
      const cookies = parseCookies(env.cookie || "", "." + domain);
      if (cookies.length) {
        try {
          const cdpCookies = cookies.map((c) => {
            const item = {
              name: c.name,
              value: c.value,
              domain: c.domain,
              path: c.path || "/",
              secure: Boolean(c.secure),
              httpOnly: Boolean(c.httpOnly)
            };
            if (c.sameSite && ["Strict", "Lax", "None"].includes(c.sameSite)) item.sameSite = c.sameSite;
            if (typeof c.expires === "number" && c.expires > 0) item.expires = c.expires;
            return item;
          });
          await cdp.send("Network.setCookies", { cookies: cdpCookies }, checkSid, 1e4);
          log.info("browser", `imported ${cookies.length} cookies for ${env.name}`);
        } catch (e) {
          log.warn("browser", "cookie import failed: " + (e?.message || e));
        }
      }
      await cdp.send("Page.navigate", { url: pathOrUrl }, checkSid, 15e3).catch(() => {
      });
      if (!needPerPageAttach && checkSid) {
        await cdp.send("Target.detachFromTarget", { sessionId: checkSid }, void 0, 3e3).catch(() => {
        });
      }

      // 新建主目标标签页：C++ 指纹内核直接原生创建标签（零页面级 CDP 会话挂载）；传统内核先锁时区再导航
      const openTabClean = async (url, bringFront = false) => {
        if (!needPerPageAttach) {
          const created = await cdp.send("Target.createTarget", { url }, void 0, 1e4);
          if (bringFront && created?.targetId) {
            await cdp.send("Target.activateTarget", { targetId: created.targetId }, void 0, 5e3).catch(() => {
            });
          }
          return null;
        }
        const created = await cdp.send("Target.createTarget", { url: "about:blank" }, void 0, 1e4);
        const sid = await ensureTargetSession(created.targetId);
        await configureSession(sid);
        await cdp.send("Page.navigate", { url }, sid, 2e4).catch(() => {
        });
        if (bringFront) {
          await cdp.send("Page.bringToFront", {}, sid, 5e3).catch(() => {
          });
        }
        return sid;
      };
      await openTabClean(startUrl, true);
      for (const extra of startUrls.slice(1)) {
        try {
          await openTabClean(extra, false);
          log.info("browser", `extra tab ${extra}`);
        } catch (e) {
          log.warn("browser", `extra tab failed ${extra}: ${e?.message || e}`);
        }
      }
    } else {
      const waitEnd = Date.now() + 1800;
      while (Date.now() < waitEnd) {
        if (childExited) throw new Error("\u6D4F\u89C8\u5668\u65E0 CDP \u7EAF\u51C0\u6A21\u5F0F\u542F\u52A8\u5931\u8D25\uFF0C\u8FDB\u7A0B\u63D0\u524D\u9000\u51FA");
        if (furyChildPid > 0 && Date.now() > waitEnd - 900) break;
        await new Promise((r) => setTimeout(r, 150));
      }
      log.info("browser", `native spawn (stealth-no-cdp) pid=${furyChildPid || child.pid}${furyKernel ? ` (launcher=${child.pid})` : ""} cdp=DISABLED browser=Chrome/${kernel.full}`);
    }

    let closed = false;
    const markClosed = () => {
      if (closed) return;
      closed = true;
      if (watchdogTimer) {
        clearInterval(watchdogTimer);
        watchdogTimer = null;
      }
      if (aliveTimer) {
        clearInterval(aliveTimer);
        aliveTimer = null;
      }
      relay?.close();
      cdp?.close();
      running.delete(env.id);
      onEnvClosedForSync(env.id);
      try {
        repo.markStopped(env.id);
      } catch (e) {
        log.warn("browser", `markStopped on close failed ${env.name}: ${e?.message || e}`);
      }
      log.info("browser", `closed ${env.name}`);
      broadcast({ type: "env:stopped", envId: env.id });
    };
    const closeBrowser = async () => {
      if (closed) return;
      if (cdp) {
        try {
          await cdp.send("Browser.close", {}, void 0, 3e3).catch(() => {
          });
        } catch {
        }
        cdp.close();
      } else {
        gracefulCloseProfileProcesses(userDataDir);
      }
      const deadline = Date.now() + (stealthNoCdp ? 3500 : 2500);
      while (!childExited && Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 150));
      }
      if (!childExited) {
        try {
          killProfileProcesses(userDataDir);
        } catch {
        }
        try {
          child?.kill();
        } catch {
        }
      }
      markClosed();
    };

    running.set(env.id, {
      mode: stealthNoCdp ? "stealth-nocdp" : "native",
      stealthNoCdp,
      exitIp: geo?.ip || "",
      child,
      cdp,
      cdpPort,
      userDataDir,
      close: closeBrowser,
      startedAt: Date.now(),
      pid: furyChildPid || child.pid,
      ctx: null,
      page: null
    });
    {
      const target = relay ? { host: "127.0.0.1", port: relay.port } : directProxy ? (() => {
        try {
          const u = new URL(directProxy);
          return { host: u.hostname, port: Number(u.port) || (u.protocol === "https:" ? 443 : 80) };
        } catch {
          return null;
        }
      })() : null;
      if (target) {
        let misses = 0;
        watchdogTimer = setInterval(async () => {
          if (closed) return;
          const ok = await probeTcp(target.host, target.port);
          if (ok) {
            misses = 0;
            return;
          }
          misses += 1;
          log.warn("browser", `proxy watchdog miss ${misses}/2 for ${env.name}`);
          if (misses < 2) return;
          clearInterval(watchdogTimer);
          watchdogTimer = null;
          log.error("browser", `proxy lost \u2014 closing ${env.name} to avoid leaking the real IP`);
          await closeBrowser();
        }, 2e4);
      }
    }
    log.info("browser", `started ${env.name} (${env.id})${stealthNoCdp ? " [stealth-no-cdp]" : ""}`);
    broadcast({ type: "env:started", envId: env.id });
    child.once("exit", markClosed);
    if (cdp) {
      cdp.onClose(async () => {
        if (closed) return;
        await new Promise((r) => setTimeout(r, 300));
        if (childExited || !await probePort(cdpPort, 400)) markClosed();
      });
    } else {
      const watchPid = furyChildPid || child.pid;
      aliveTimer = setInterval(() => {
        if (closed) return;
        try {
          process.kill(watchPid, 0);
        } catch {
          markClosed();
        }
      }, 3e3);
      if (typeof aliveTimer.unref === "function") aliveTimer.unref();
    }
    return { ok: true, stealthNoCdp };
  } catch (e) {
    if (watchdogTimer) clearInterval(watchdogTimer);
    relay?.close();
    cdp?.close();
    if (child && !childExited) {
      try {
        killProfileProcesses(userDataDir);
      } catch {
      }
      try {
        child.kill();
      } catch {
      }
    }
    try {
      repo.markStopped(env.id);
    } catch {
    }
    log.error("browser", `start failed ${env.name}: ${e?.message}`);
    return { ok: false, message: e?.message || "\u542F\u52A8\u5931\u8D25" };
  }
}
async function stopEnv(id) {
  const r = running.get(id);
  if (r) {
    try {
      if (typeof r.close === "function") await r.close();
      else if (r.browser) await r.browser.close();
      else if (r.ctx) await r.ctx.close();
    } catch {
    }
    running.delete(id);
    onEnvClosedForSync(id);
    try {
      repo.markStopped(id);
    } catch {
    }
    return { ok: true, message: "\u5DF2\u5173\u95ED" };
  }
  const pending = starting.get(id);
  if (pending) {
    await Promise.race([
      pending.catch(() => void 0),
      new Promise((resolve) => setTimeout(resolve, 12e4))
    ]);
    const after = running.get(id);
    if (after) {
      try {
        if (typeof after.close === "function") await after.close();
        else if (after.browser) await after.browser.close();
        else if (after.ctx) await after.ctx.close();
      } catch {
      }
      running.delete(id);
      try {
        repo.markStopped(id);
      } catch {
      }
      return { ok: true, message: "\u5DF2\u5173\u95ED\uFF08\u542F\u52A8\u4E2D\uFF0C\u5DF2\u4E3A\u4F60\u53D6\u6D88\uFF09" };
    }
    try {
      repo.markStopped(id);
    } catch {
    }
    return { ok: true, message: "\u5DF2\u53D6\u6D88\u542F\u52A8" };
  }
  try {
    repo.markStopped(id);
  } catch {
  }
  return { ok: true, message: "\u672C\u6765\u5C31\u6CA1\u5728\u8FD0\u884C" };
}
function isRunning(id) {
  return running.has(id);
}
async function stopAll() {
  try {
    await syncStop();
  } catch {
  }
  if (starting.size) {
    await Promise.race([
      Promise.all(Array.from(starting.values()).map((p) => p.catch(() => void 0))),
      new Promise((resolve) => setTimeout(resolve, 12e4))
    ]);
  }
  for (const [id, r] of running) {
    try {
      if (typeof r.close === "function") await r.close();
      else if (r.browser) await r.browser.close();
      else if (r.ctx) await r.ctx.close();
    } catch {
    }
    running.delete(id);
    try {
      repo.markStopped(id);
    } catch {
    }
  }
}

// src/main/localapi.ts
var import_node_http2 = __toESM(require("node:http"));
var import_node_crypto2 = __toESM(require("node:crypto"));
var import_electron3 = require("electron");

// src/main/startOptions.ts
function buildStartOptions(env) {
  let s = {};
  try {
    s = repo.getSettings() || {};
  } catch {
    s = {};
  }
  const rawMode = String(s.relayMode ?? "auto");
  const relayMode = rawMode === "always" || rawMode === "off" ? rawMode : "auto";
  const isIp = (v) => typeof v === "string" && /^\d{1,3}(\.\d{1,3}){3}$/.test(v.trim());
  const fp = env && typeof env.fingerprint === "object" && env.fingerprint !== null ? env.fingerprint : {};
  const fpRaw = fp.expectedExitIp;
  const fpExpected = isIp(fpRaw) ? String(fpRaw).trim() : "";
  const settingsRaw = s.expectedExitIp === void 0 || s.expectedExitIp === null ? void 0 : String(s.expectedExitIp).trim();
  const settingsExpected = isIp(settingsRaw) ? settingsRaw : void 0;
  let expectedExitIp = "";
  let expectedExitIpSource = "none";
  if (fpExpected) {
    expectedExitIp = fpExpected;
    expectedExitIpSource = "env";
  } else if (settingsExpected) {
    expectedExitIp = settingsExpected;
    expectedExitIpSource = "settings";
  }
  const allowExternalProxy = String(s.allowExternalProxy ?? "").toLowerCase() === "true";
  return { relayMode, expectedExitIp, expectedExitIpSource, force: true, allowExternalProxy };
}

// src/main/cdpPort.ts
var import_node_fs6 = __toESM(require("node:fs"));
var import_node_path6 = __toESM(require("node:path"));
var PORT_FILE = "DevToolsActivePort";
function profileDirOf(envId) {
  return import_node_path6.default.join(paths.profiles, envId);
}
function cdpPortSetting() {
  try {
    const v = Number(repo.getSettings().cdpPort);
    return Number.isFinite(v) && v > 0 ? v : 0;
  } catch {
    return 0;
  }
}
function cdpPortEnabled() {
  return cdpPortSetting() > 0;
}
function readCdpPortFile(envId) {
  const file2 = import_node_path6.default.join(profileDirOf(envId), PORT_FILE);
  try {
    if (!import_node_fs6.default.existsSync(file2)) return null;
    const text = import_node_fs6.default.readFileSync(file2, "utf8");
    const lines = text.split(/\r?\n/);
    const port2 = Number.parseInt(String(lines[0] || "").trim(), 10);
    if (!Number.isFinite(port2) || port2 <= 0) return null;
    return { port: port2, wsPath: String(lines[1] || "").trim() };
  } catch {
    return null;
  }
}
function readCdpJson(envId) {
  const file2 = import_node_path6.default.join(profileDirOf(envId), "cdp.json");
  try {
    if (!import_node_fs6.default.existsSync(file2)) return null;
    const j = JSON.parse(import_node_fs6.default.readFileSync(file2, "utf8"));
    const port2 = Number(j?.port);
    if (!Number.isFinite(port2) || port2 <= 0) return null;
    return { port: port2, wsPath: String(j?.wsPath || "").trim() };
  } catch {
    return null;
  }
}
async function readCdpEndpoint(envId) {
  const rtPort = getRuntime(envId)?.cdpPort;
  const raw = readCdpPortFile(envId) || readCdpJson(envId) || (rtPort ? { port: rtPort, wsPath: "" } : null);
  if (!raw) return null;
  const alive = await portAlive("127.0.0.1", raw.port, 600);
  if (!alive) return null;
  const wsPath = raw.wsPath || "";
  return {
    envId,
    port: raw.port,
    wsPath,
    wsEndpoint: wsPath ? `ws://127.0.0.1:${raw.port}${wsPath}` : `ws://127.0.0.1:${raw.port}`,
    profileDir: profileDirOf(envId),
    checkedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}

// src/main/localapi.ts
var PORT_CANDIDATES = [42222, 42223, 42224];
var token = "";
var actualPort = 0;
function apiToken() {
  return token;
}
function apiPort() {
  if (actualPort) return actualPort;
  try {
    return Number(repo.getSettings().apiPort) || 0;
  } catch {
    return 0;
  }
}
function send(res, code, data) {
  const body = JSON.stringify(data);
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store"
  });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (c) => {
      raw += c;
      if (raw.length > 1024 * 1024) req.destroy();
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}
function findEnv(idOrName) {
  const list = repo.listEnvs({});
  if (idOrName === void 0 || idOrName === null || idOrName === "") return null;
  const key = String(idOrName);
  return list.find((e) => e.id === key || e.shortId === key || e.name === key) || null;
}
function listenOn(server2, port2) {
  return new Promise((resolve, reject) => {
    const onError = (err) => {
      server2.removeListener("listening", onListening);
      reject(err);
    };
    const onListening = () => {
      server2.removeListener("error", onError);
      resolve(server2.address().port);
    };
    server2.once("error", onError);
    server2.once("listening", onListening);
    server2.listen(port2, "127.0.0.1");
  });
}
async function startLocalApi(preferredPort) {
  const settings = repo.getSettings();
  token = settings.apiToken || import_node_crypto2.default.randomBytes(24).toString("hex");
  if (!settings.apiToken) repo.setSettings({ apiToken: token });
  const server2 = import_node_http2.default.createServer(async (req, res) => {
    const origin = req.headers.origin?.toString();
    const selfOrigin = actualPort ? `http://127.0.0.1:${actualPort}` : "";
    const allowedOrigin = Boolean(origin && ((selfOrigin && origin === selfOrigin) || origin.startsWith("chrome-extension://")));
    if (allowedOrigin) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, accessToken");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    }
    if (req.method === "OPTIONS") {
      if (!origin || allowedOrigin) {
        res.writeHead(204);
        return res.end();
      }
      return send(res, 403, { code: 403, message: "origin not allowed" });
    }
    const url = new URL(req.url || "/", "http://127.0.0.1");
    const given = (req.headers["authorization"]?.toString().replace(/^Bearer\s+/i, "") || req.headers["accesstoken"]?.toString() || "").trim();
    if (url.pathname !== "/api/v1/health" && given !== token) {
      return send(res, 401, { code: 401, message: "invalid token" });
    }
    try {
      if (url.pathname === "/api/v1/health") {
        return send(res, 200, { code: 200, data: { ok: true, version: import_electron3.app.getVersion(), port: actualPort } });
      }
      if (url.pathname === "/api/v1/env/list") {
        const list = repo.listEnvs({}).map((e) => {
          const { cookie, ...rest } = e;
          return { ...rest, hasCookie: Boolean(cookie), running: isRunning(e.id), starting: isStarting(e.id) };
        });
        return send(res, 200, { code: 200, data: { list } });
      }
      if (url.pathname === "/api/v1/browser/start" && req.method === "POST") {
        const body = await readBody(req);
        const env = findEnv(body.env_id ?? body.envId ?? body.name);
        if (!env) return send(res, 404, { code: 404, message: "env not found" });
        const proxy = env.proxyId ? repo.listProxies().find((p) => p.id === env.proxyId) : null;
        const r = await startEnv(env, proxy, buildStartOptions(env));
        if (r.ok) repo.markStarted(env.id);
        return send(res, r.ok ? 200 : 500, {
          code: r.ok ? 200 : 500,
          data: { env_id: env.id, short_id: env.shortId },
          message: r.message || "ok"
        });
      }
      if (url.pathname === "/api/v1/browser/stop" && req.method === "POST") {
        const body = await readBody(req);
        const env = findEnv(body.env_id ?? body.envId ?? body.name);
        if (!env) return send(res, 404, { code: 404, message: "env not found" });
        await stopEnv(env.id);
        repo.markStopped(env.id);
        return send(res, 200, { code: 200, data: { env_id: env.id } });
      }
      if (url.pathname === "/api/v1/proxy/check" && (req.method === "GET" || req.method === "POST")) {
        const body = req.method === "POST" ? await readBody(req) : {};
        const key = url.searchParams.get("env_id") || body.env_id || body.name;
        const env = findEnv(key);
        if (!env) return send(res, 404, { code: 404, message: "env not found" });
        const proxy = env.proxyId ? repo.listProxies().find((p) => p.id === env.proxyId) : null;
        if (!proxy || !proxy.host) return send(res, 400, { code: 400, message: "\u8BE5\u73AF\u5883\u6CA1\u6709\u7ED1\u5B9A\u4EE3\u7406\uFF0C\u542F\u52A8\u540E\u4F1A\u8D70\u672C\u673A\u771F\u5B9E IP" });
        const t0 = Date.now();
        let _p = { type: proxy.type || "http", host: proxy.host, port: proxy.port, username: proxy.username, password: proxy.password };
        if (String(_p.type) === "ssh") {
          const _l = await ensureSshProxy(proxy);
          _p = { type: "socks5", host: _l.host, port: _l.port, username: "", password: "" };
        }
        const geo = await lookupGeo({ type: _p.type, host: _p.host, port: _p.port, username: _p.username, password: _p.password }, { force: true }).catch(() => null);
        if (!geo) return send(res, 502, { code: 502, message: "\u4EE3\u7406\u8FDE\u4E0D\u901A\uFF0C\u62FF\u4E0D\u5230\u51FA\u53E3 IP\uFF08\u5DF2\u62D2\u7EDD\u542F\u52A8\uFF09" });
        const expected = String(env.fingerprint?.expectedExitIp || repo.getSettings().expectedExitIp || "").trim();
        const match = expected ? geo.ip === expected : null;
        try {
          repo.setProxyCheck(proxy.id, { ok: true, ip: geo.ip, country: geo.countryCode, city: geo.city, timezone: geo.timezone, latency: Date.now() - t0 });
        } catch {
        }
        return send(res, 200, { code: 200, data: { env: env.name, proxy: proxy.host + ":" + proxy.port, ip: geo.ip, country: geo.countryCode, city: geo.city, timezone: geo.timezone, latency: Date.now() - t0, expected: expected || null, match } });
      }
      if (url.pathname === "/api/v1/browser/start-batch" && req.method === "POST") {
        const body = await readBody(req);
        const list = Array.isArray(body.env_ids) ? body.env_ids : [];
        if (!list.length) return send(res, 400, { code: 400, message: "env_ids \u4E0D\u80FD\u4E3A\u7A7A" });
        const results = [];
        const concurrency = Math.max(1, Math.min(Number(body.concurrency) || 2, 6));
        for (let i = 0; i < list.length; i += concurrency) {
          const chunk = list.slice(i, i + concurrency);
          const rs = await Promise.all(chunk.map(async (key) => {
            const env = findEnv(key);
            if (!env) return { env: String(key), ok: false, message: "env not found" };
            const proxy = env.proxyId ? repo.listProxies().find((p) => p.id === env.proxyId) : null;
            const r = await startEnv(env, proxy, buildStartOptions(env));
            if (r.ok) repo.markStarted(env.id);
            return { env: env.name, ok: r.ok, message: r.message || "ok" };
          }));
          results.push(...rs);
        }
        return send(res, 200, { code: 200, data: { total: results.length, ok: results.filter((r) => r.ok).length, results } });
      }
      if (url.pathname === "/api/v1/browser/stop-batch" && req.method === "POST") {
        const body = await readBody(req);
        const list = Array.isArray(body.env_ids) ? body.env_ids : [];
        const results = [];
        for (const key of list) {
          const env = findEnv(key);
          if (!env) {
            results.push({ env: String(key), ok: false, message: "env not found" });
            continue;
          }
          try {
            await stopEnv(env.id);
            repo.markStopped(env.id);
            results.push({ env: env.name, ok: true });
          } catch (e) {
            results.push({ env: env.name, ok: false, message: e?.message });
          }
        }
        return send(res, 200, { code: 200, data: { total: results.length, results } });
      }
      if (url.pathname === "/api/v1/browser/status") {
        const id = url.searchParams.get("env_id");
        const env = findEnv(id);
        if (!env) return send(res, 404, { code: 404, message: "env not found" });
        return send(res, 200, { code: 200, data: { env_id: env.id, running: isRunning(env.id) } });
      }
      if (url.pathname === "/api/v1/browser/port") {
        const id = url.searchParams.get("env_id");
        const env = findEnv(id);
        if (!env) return send(res, 404, { code: 404, message: "env not found" });
        const running2 = isRunning(env.id);
        const enabled = cdpPortEnabled();
        if (!enabled) {
          return send(res, 200, {
            code: 200,
            data: {
              env_id: env.id,
              short_id: env.shortId,
              running: running2,
              enabled: false,
              cdp: null,
              setting: "settings.cdpPort",
              message: "\u5916\u90E8\u8C03\u8BD5\u7AEF\u53E3\u672A\u5F00\u542F\uFF1A\u5728\u8BBE\u7F6E\u91CC\u586B\u5199 cdpPort\uFF080 = \u7CFB\u7EDF\u5206\u914D\uFF09\u540E\u91CD\u542F\u8BE5\u73AF\u5883\u3002"
            }
          });
        }
        if (!running2) {
          return send(res, 200, {
            code: 200,
            data: { env_id: env.id, short_id: env.shortId, running: false, enabled: true, cdp: null, configured: cdpPortSetting() }
          });
        }
        const cdp = await readCdpEndpoint(env.id);
        return send(res, 200, {
          code: 200,
          data: {
            env_id: env.id,
            short_id: env.shortId,
            running: true,
            enabled: true,
            configured: cdpPortSetting(),
            cdp,
            message: cdp ? "ok" : "\u73AF\u5883\u5728\u8FD0\u884C\u4F46\u6CA1\u6709 DevToolsActivePort\uFF1A\u672C\u8FDB\u7A0B\u6CA1\u6709\u7ED9\u6D4F\u89C8\u5668\u4F20 --remote-debugging-port\u3002"
          }
        });
      }
      if (url.pathname === "/api/v1/personas") {
        const { listPersonaOptions } = require("./fury-personas.js");
        const q = String(url.searchParams.get("q") || "").trim().toLowerCase();
        let list = listPersonaOptions();
        if (q) list = list.filter((p) => (p.id + " " + p.label + " " + p.gpu + " " + p.vendor).toLowerCase().includes(q));
        return send(res, 200, { code: 200, data: { total: list.length, list } });
      }
      if (url.pathname === "/api/v1/kernels") {
        const { listAvailableKernels } = require("./matrix-ops.js");
        const list = listAvailableKernels({ resourcesPath: process.resourcesPath, execPath: process.execPath, kernelVersionInfo, isFuryKernel, isFingerprintKernel });
        return send(res, 200, { code: 200, data: { list } });
      }
      if (url.pathname === "/api/v1/proxy/collisions") {
        const { computeIpCollisions } = require("./matrix-ops.js");
        return send(res, 200, { code: 200, data: computeIpCollisions(repo, isRunning) });
      }
      if (url.pathname === "/api/v1/extensions") {
        const { listRegisteredExtensions } = require("./matrix-ops.js");
        return send(res, 200, { code: 200, data: { list: listRegisteredExtensions(repo) } });
      }
      if (url.pathname === "/api/v1/extensions/bulk" && req.method === "POST") {
        const { bulkUpdateEnvExtensions } = require("./matrix-ops.js");
        const body = await readBody(req);
        const ids = (Array.isArray(body.env_ids) ? body.env_ids : []).map((k) => findEnv(k)?.id).filter(Boolean);
        const r = bulkUpdateEnvExtensions(repo, ids, body.ext_ids || body.extensions || [], body.mode || "add");
        return send(res, 200, { code: 200, data: r });
      }
      if (url.pathname === "/api/v1/cookies/export" && req.method === "POST") {
        const { exportCookiesForEnvs } = require("./matrix-ops.js");
        const body = await readBody(req);
        const ids = (Array.isArray(body.env_ids) ? body.env_ids : []).map((k) => findEnv(k)?.id || k);
        const data = await exportCookiesForEnvs(repo, ids, getRuntime, parseCookies);
        return send(res, 200, { code: 200, data });
      }
      if (url.pathname === "/api/v1/cookies/import" && req.method === "POST") {
        const { importCookiesPayload } = require("./matrix-ops.js");
        const body = await readBody(req);
        const ids = (Array.isArray(body.env_ids) ? body.env_ids : []).map((k) => findEnv(k)?.id || k);
        const r = await importCookiesPayload(repo, body.payload ?? body.cookies ?? body, ids, getRuntime);
        return send(res, 200, { code: 200, data: r });
      }
      if (url.pathname === "/api/v1/ai/snapshot" && req.method === "POST") {
        const { getSemanticSnapshot } = require("./fury-ai-engine.js");
        const body = await readBody(req);
        const env = findEnv(body.env_id ?? body.envId ?? body.name);
        if (!env) return send(res, 404, { code: 404, message: "env not found" });
        const rt = getRuntime(env.id);
        if (rt?.stealthNoCdp) return send(res, 400, { code: 400, message: "\u8BE5\u73AF\u5883\u5DF2\u5F00\u542F\u300C\u9AD8\u654F\u5E97\u94FA\u65E0 CDP \u7EAF\u51C0\u6A21\u5F0F\u300D\uFF0C\u672A\u5F00\u653E\u8C03\u8BD5\u7AEF\u53E3\uFF1B\u5982\u9700 AI \u81EA\u52A8\u5316\u8BF7\u5148\u5728\u7F16\u8F91\u9875\u5173\u95ED\u7EAF\u51C0\u6A21\u5F0F" });
        if (!rt?.cdpPort) return send(res, 400, { code: 400, message: "\u73AF\u5883\u672A\u8FD0\u884C\uFF0C\u8BF7\u5148\u542F\u52A8\u8BE5\u73AF\u5883" });
        const snap = await getSemanticSnapshot(rt.cdpPort, env.id, { maxElements: body.maxElements, urlMatch: body.urlMatch, waitReadyMs: body.waitReadyMs });
        return send(res, 200, { code: 200, data: snap });
      }
      if (url.pathname === "/api/v1/ai/act" && req.method === "POST") {
        const { executeHumanAction } = require("./fury-ai-engine.js");
        const body = await readBody(req);
        const env = findEnv(body.env_id ?? body.envId ?? body.name);
        if (!env) return send(res, 404, { code: 404, message: "env not found" });
        const rt = getRuntime(env.id);
        if (rt?.stealthNoCdp) return send(res, 400, { code: 400, message: "\u8BE5\u73AF\u5883\u5DF2\u5F00\u542F\u300C\u9AD8\u654F\u5E97\u94FA\u65E0 CDP \u7EAF\u51C0\u6A21\u5F0F\u300D\uFF0C\u672A\u5F00\u653E\u8C03\u8BD5\u7AEF\u53E3" });
        if (!rt?.cdpPort) return send(res, 400, { code: 400, message: "\u73AF\u5883\u672A\u8FD0\u884C\uFF0C\u8BF7\u5148\u542F\u52A8\u8BE5\u73AF\u5883" });
        const r = await executeHumanAction(rt.cdpPort, env.id, body.action || body);
        return send(res, 200, { code: 200, data: r });
      }
      if (url.pathname === "/api/v1/ai/screenshot" && req.method === "POST") {
        const { executeHumanAction } = require("./fury-ai-engine.js");
        const body = await readBody(req);
        const env = findEnv(body.env_id ?? body.envId ?? body.name);
        if (!env) return send(res, 404, { code: 404, message: "env not found" });
        const rt = getRuntime(env.id);
        if (rt?.stealthNoCdp) return send(res, 400, { code: 400, message: "\u8BE5\u73AF\u5883\u5DF2\u5F00\u542F\u300C\u9AD8\u654F\u5E97\u94FA\u65E0 CDP \u7EAF\u51C0\u6A21\u5F0F\u300D\uFF0C\u672A\u5F00\u653E\u8C03\u8BD5\u7AEF\u53E3" });
        if (!rt?.cdpPort) return send(res, 400, { code: 400, message: "\u73AF\u5883\u672A\u8FD0\u884C\uFF0C\u8BF7\u5148\u542F\u52A8\u8BE5\u73AF\u5883" });
        const r = await executeHumanAction(rt.cdpPort, env.id, { type: "screenshot", urlMatch: body.urlMatch });
        return send(res, 200, { code: 200, data: r });
      }
      if (url.pathname === "/api/v1/env/create" && req.method === "POST") {
        const body = await readBody(req);
        const created = repo.createEnvs(body || {});
        broadcast({ type: "env:changed" });
        return send(res, 200, { code: 200, data: created });
      }
      if (url.pathname === "/api/v1/env/update" && req.method === "POST") {
        const body = await readBody(req);
        const env = findEnv(body.env_id ?? body.envId ?? body.id ?? body.name);
        if (!env) return send(res, 404, { code: 404, message: "env not found" });
        const updated = repo.updateEnv(env.id, body.patch || body);
        broadcast({ type: "env:changed" });
        return send(res, 200, { code: 200, data: updated });
      }
      if (url.pathname === "/api/v1/env/delete" && req.method === "POST") {
        const body = await readBody(req);
        const env = findEnv(body.env_id ?? body.envId ?? body.id ?? body.name);
        if (!env) return send(res, 404, { code: 404, message: "env not found" });
        repo.deleteEnv(env.id);
        broadcast({ type: "env:changed" });
        return send(res, 200, { code: 200, data: { ok: true, env_id: env.id } });
      }
      if (url.pathname === "/api/v1/env/destroy" && req.method === "POST") {
        const body = await readBody(req);
        const id = String(body.env_id ?? body.envId ?? body.id ?? "").trim();
        if (!id) return send(res, 400, { code: 400, message: "missing env_id" });
        repo.destroyEnv(id);
        broadcast({ type: "env:changed" });
        return send(res, 200, { code: 200, data: { ok: true, env_id: id } });
      }
      if (url.pathname === "/api/v1/env/lock" && req.method === "POST") {
        const { setEnvsLocked } = require("./matrix-ops.js");
        const body = await readBody(req);
        const ids = (Array.isArray(body.env_ids) ? body.env_ids : [body.env_id ?? body.envId ?? body.name]).map((k) => findEnv(k)?.id || k).filter(Boolean);
        const r = setEnvsLocked(repo, ids, body.locked !== false);
        broadcast({ type: "env:changed" });
        return send(res, 200, { code: 200, data: r });
      }
      if (url.pathname === "/api/v1/system/backup" && req.method === "POST") {
        const { backupDatabase } = require("./matrix-ops.js");
        const body = await readBody(req).catch(() => ({}));
        const bDir = import_node_path5.default.join(paths.dataRoot, "backups");
        const r = backupDatabase(db, paths.db, bDir, 30, body?.reason || "api");
        return send(res, 200, { code: 200, data: r });
      }
      if (url.pathname === "/api/v1/system/backups" && req.method === "GET") {
        const { listDatabaseBackups } = require("./matrix-ops.js");
        const bDir = import_node_path5.default.join(paths.dataRoot, "backups");
        return send(res, 200, { code: 200, data: { dir: bDir, list: listDatabaseBackups(bDir) } });
      }
      if (url.pathname === "/api/v1/system/resources" && req.method === "GET") {
        const { getHostResources } = require("./matrix-ops.js");
        const lowMem = String(repo.getSettings().lowMemoryMode ?? "true").toLowerCase() !== "false";
        return send(res, 200, { code: 200, data: getHostResources(running.size, paths.dataRoot, lowMem) });
      }
      if (url.pathname === "/api/v1/system/repair-security" && req.method === "POST") {
        const { repairLegacyEnvSecurity } = require("./matrix-ops.js");
        const r = repairLegacyEnvSecurity(repo);
        broadcast({ type: "env:changed" });
        return send(res, 200, { code: 200, data: r });
      }
      if (url.pathname === "/api/v1/media/download" && req.method === "POST") {
        const { downloadMedia } = require("./media-downloader.js");
        const body = await readBody(req);
        const env = body.env_id || body.envId || body.name ? findEnv(body.env_id ?? body.envId ?? body.name) : null;
        const r = await downloadMedia({
          url: body.url,
          envId: env?.id || null,
          mode: body.mode || "auto",
          mediaUrls: body.mediaUrls,
          repo,
          getRuntime
        });
        repo.addRunLog("媒体下载", `${r.kind} (${r.count})`, "ok", (r.files || []).map((f) => import_node_path5.default.basename(f)).join(", ").slice(0, 180));
        return send(res, 200, { code: 200, data: r });
      }
      if (url.pathname === "/api/v1/media/scan-tab" && req.method === "POST") {
        const { scanTabMedia } = require("./media-downloader.js");
        const body = await readBody(req);
        const env = findEnv(body.env_id ?? body.envId ?? body.name);
        if (!env) return send(res, 404, { code: 404, message: "env not found" });
        const rt = getRuntime(env.id);
        if (!rt?.cdpPort) return send(res, 400, { code: 400, message: "环境未运行或处于无 CDP 模式" });
        const r = await scanTabMedia(rt.cdpPort, { urlMatch: body.urlMatch });
        return send(res, 200, { code: 200, data: r });
      }
      if (url.pathname === "/api/v1/media/tabs" && req.method === "GET") {
        const { listActiveBrowserTabs } = require("./media-downloader.js");
        const list = await listActiveBrowserTabs(repo, getRuntime);
        return send(res, 200, { code: 200, data: { list } });
      }
      if (url.pathname === "/api/v1/media/open-dir" && req.method === "POST") {
        const { resolveUserDownloadsDir } = require("./media-downloader.js");
        const dir = import_node_path5.default.join(resolveUserDownloadsDir(), "MatrixDesk_Media");
        import_node_fs5.default.mkdirSync(dir, { recursive: true });
        await import_electron3.shell.openPath(dir);
        return send(res, 200, { code: 200, data: { ok: true, dir } });
      }
      if (url.pathname === "/api/v1/ai/workflow" && req.method === "POST") {
        const { runAiWorkflow } = require("./fury-ai-engine.js");
        const body = await readBody(req);
        const env = findEnv(body.env_id ?? body.envId ?? body.name);
        if (!env) return send(res, 404, { code: 404, message: "env not found" });
        if (env.fingerprint?.stealthNoCdp) return send(res, 400, { code: 400, message: "该环境已开启「高敏店铺无 CDP 纯净模式」，无法运行 AI 工作流；如需自动化请先关闭纯净模式" });
        let rt = getRuntime(env.id);
        if (!rt?.cdpPort) {
          const proxy = env.proxyId ? repo.listProxies().find((p) => p.id === env.proxyId) : null;
          const sr = await startEnv(env, proxy, buildStartOptions(env));
          if (!sr.ok) return send(res, 500, { code: 500, message: sr.message || "自动启动环境失败" });
          repo.markStarted(env.id);
          await new Promise((r) => setTimeout(r, 2500));
          rt = getRuntime(env.id);
        }
        const st = repo.getSettings();
        const r = await runAiWorkflow(rt.cdpPort, env.id, body.workflow, body.params || {}, {
          exportDir: import_node_path5.default.join(paths.dataRoot, "exports"),
          aiSettings: { aiApiUrl: st.aiApiUrl, aiApiKey: st.aiApiKey, aiModel: st.aiModel }
        });
        repo.addRunLog("AI 工作流", `${env.name} · ${body.workflow}`, r.ok ? "ok" : "fail", JSON.stringify(r).slice(0, 180));
        return send(res, 200, { code: 200, data: r });
      }
      send(res, 404, { code: 404, message: "not found" });
    } catch (e) {
      log.error("api", e?.message || "error");
      send(res, 500, { code: 500, message: e?.message || "error" });
    }
  });
  const candidates = [];
  if (typeof preferredPort === "number" && preferredPort > 0) candidates.push(preferredPort);
  const saved = Number(settings.apiPort);
  if (saved > 0 && !candidates.includes(saved)) candidates.push(saved);
  for (const p of PORT_CANDIDATES) if (!candidates.includes(p)) candidates.push(p);
  candidates.push(0);
  let lastError = null;
  for (const port2 of candidates) {
    try {
      actualPort = await listenOn(server2, port2);
      break;
    } catch (e) {
      lastError = e;
      log.warn("api", `port ${port2} \u4E0D\u53EF\u7528\uFF1A${e?.code || e?.message || "unknown"}`);
    }
  }
  if (!actualPort) {
    log.error("api", `\u672C\u5730 API \u65E0\u6CD5\u7ED1\u5B9A\u4EFB\u4F55\u7AEF\u53E3\uFF1A${lastError?.message || "unknown"}`);
    return 0;
  }
  try {
    repo.setSettings({ apiPort: actualPort });
  } catch (e) {
    log.warn("api", `\u7AEF\u53E3\u843D\u76D8\u5931\u8D25\uFF1A${e?.message}`);
  }
  log.info("api", `local api listening 127.0.0.1:${actualPort}`);
  return actualPort;
}

// src/main/sync.ts
var state = { enabled: false, leaderId: null, followerIds: [] };
var syncSessions = /* @__PURE__ */ new Map();
function isInternalHelperUrl(url) {
  const u = String(url || "").trim().toLowerCase();
  if (!u) return true;
  if (u === "about:blank" || u.startsWith("chrome://") || u.startsWith("devtools://") || u.startsWith("chrome-extension://")) return true;
  if (u.startsWith("file:///") && /\/start\/[^/]+\.html([?#]|$)/i.test(u.replace(/\\/g, "/"))) return true;
  if (/^http:\/\/127\.0\.0\.1:\d+\/[0-9a-f]{6,32}\.html([?#]|$)/i.test(u)) return true;
  return false;
}
async function pickActivePageTarget(cdpPort) {
  const res = await fetch(`http://127.0.0.1:${cdpPort}/json/list`, { signal: AbortSignal.timeout(4e3) });
  if (!res.ok) throw new Error(`CDP /json/list HTTP ${res.status}`);
  const list = await res.json();
  const pages = (Array.isArray(list) ? list : []).filter((t) => t && t.type === "page" && t.id);
  if (!pages.length) return null;
  return pages.find((t) => !isInternalHelperUrl(t.url)) || pages[0];
}
function mapKey(k) {
  const table = {
    Enter: 13,
    Tab: 9,
    Escape: 27,
    Backspace: 8,
    Delete: 46,
    ArrowLeft: 37,
    ArrowUp: 38,
    ArrowRight: 39,
    ArrowDown: 40,
    Home: 36,
    End: 35,
    PageUp: 33,
    PageDown: 34,
    " ": 32
  };
  if (table[k]) return table[k];
  if (k.length === 1) return k.toUpperCase().charCodeAt(0);
  return 0;
}
function captureScript() {
  return `(() => {
  const w = window;
  if (w.__mdSyncInstalled) { w.__mdSyncSetEnabled(true); return 'already'; }
  w.__mdSyncInstalled = true;
  let enabled = true;
  w.__mdSyncSetEnabled = v => { enabled = !!v };
  let lastMove = 0;
  const send = p => { try { w.__mdSyncSend && w.__mdSyncSend(JSON.stringify(p)); } catch (e) {} };
  const wh = () => ({ w: innerWidth, h: innerHeight });
  const onMm = e => {
    if (!enabled) return;
    const t = Date.now(); if (t - lastMove < 40) return; lastMove = t;
    send({ t: 'mm', x: e.clientX, y: e.clientY, wh: wh() });
  };
  const onMd = e => {
    if (!enabled) return;
    send({ t: 'md', x: e.clientX, y: e.clientY, wh: wh() });
  };
  const onMu = e => {
    if (!enabled) return;
    send({ t: 'mu', x: e.clientX, y: e.clientY, wh: wh() });
  };
  const onKd = e => {
    if (!enabled) return;
    send({ t: 'kd', k: e.key, c: e.code, mod: { ctrl: e.ctrlKey, shift: e.shiftKey, alt: e.altKey, meta: e.metaKey } });
  };
  const onKu = e => {
    if (!enabled) return;
    send({ t: 'ku', k: e.key, c: e.code, mod: { ctrl: e.ctrlKey, shift: e.shiftKey, alt: e.altKey, meta: e.metaKey } });
  };
  const onWh = e => {
    if (!enabled) return;
    send({ t: 'wh', x: e.clientX, y: e.clientY, dx: e.deltaX, dy: e.deltaY, wh: wh() });
  };
  document.addEventListener('mousemove', onMm, true);
  document.addEventListener('mousedown', onMd, true);
  document.addEventListener('mouseup', onMu, true);
  document.addEventListener('keydown', onKd, true);
  document.addEventListener('keyup', onKu, true);
  document.addEventListener('wheel', onWh, { capture: true, passive: true });
  w.__mdSyncCleanup = () => {
    enabled = false;
    try { document.removeEventListener('mousemove', onMm, true); } catch {}
    try { document.removeEventListener('mousedown', onMd, true); } catch {}
    try { document.removeEventListener('mouseup', onMu, true); } catch {}
    try { document.removeEventListener('keydown', onKd, true); } catch {}
    try { document.removeEventListener('keyup', onKu, true); } catch {}
    try { document.removeEventListener('wheel', onWh, { capture: true }); } catch {}
    try { delete w.__mdSyncInstalled; } catch {}
    try { delete w.__mdSyncSetEnabled; } catch {}
    try { delete w.__mdSyncCleanup; } catch {}
    try { delete w.__mdSyncSend; } catch {}
  };
  return 'installed';
})()`;
}
async function refreshFollowerViewport(sess) {
  if (!sess || sess.closed) return null;
  try {
    const m = await sess.cdp.send("Page.getLayoutMetrics", {}, sess.sessionId, 2e3);
    const vp = m?.cssLayoutViewport || m?.cssVisualViewport || m?.layoutViewport;
    if (vp && vp.clientWidth > 0 && vp.clientHeight > 0) {
      sess.viewport = { width: vp.clientWidth, height: vp.clientHeight };
      sess.viewportAt = Date.now();
      return sess.viewport;
    }
  } catch {
  }
  return sess.viewport || null;
}
async function detachSyncSession(sess) {
  if (!sess || sess.closed) return;
  sess.closed = true;
  const { cdp, sessionId, role, docScriptId } = sess;
  try {
    if (role === "leader") {
      if (docScriptId) {
        await cdp.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: docScriptId }, sessionId, 2e3).catch(() => {
        });
      }
      await cdp.send("Runtime.evaluate", { expression: "try{window.__mdSyncCleanup&&window.__mdSyncCleanup()}catch{}" }, sessionId, 2e3).catch(() => {
      });
      await cdp.send("Runtime.removeBinding", { name: "__mdSyncSend" }, sessionId, 2e3).catch(() => {
      });
      await cdp.send("Runtime.evaluate", { expression: "try{delete window.__mdSyncSend}catch{}" }, sessionId, 2e3).catch(() => {
      });
      await cdp.send("Runtime.disable", {}, sessionId, 2e3).catch(() => {
      });
    }
    await cdp.send("Page.disable", {}, sessionId, 2e3).catch(() => {
    });
    await cdp.send("Target.detachFromTarget", { sessionId }, void 0, 2e3).catch(() => {
    });
  } catch {
  }
  try {
    cdp.close();
  } catch {
  }
}
async function attachSyncSession(envId, role) {
  const rt = getRuntime(envId);
  if (!rt?.cdpPort) return null;
  const verRes = await fetch(`http://127.0.0.1:${rt.cdpPort}/json/version`, { signal: AbortSignal.timeout(4e3) });
  if (!verRes.ok) return null;
  const ver = await verRes.json();
  if (!ver?.webSocketDebuggerUrl) return null;
  const target = await pickActivePageTarget(rt.cdpPort);
  if (!target?.id) return null;
  const cdp = await openNativeCdp(ver.webSocketDebuggerUrl, 8e3);
  let sessionId = null;
  try {
    const attached = await cdp.send("Target.attachToTarget", { targetId: target.id, flatten: true }, void 0, 5e3);
    sessionId = attached?.sessionId;
    if (!sessionId) throw new Error("attachToTarget returned empty sessionId");
    const sess = {
      envId,
      role,
      cdp,
      targetId: target.id,
      sessionId,
      docScriptId: null,
      viewport: null,
      viewportAt: 0,
      lastUrl: target.url || "",
      queue: Promise.resolve(),
      lastErrLog: 0,
      closed: false
    };
    cdp.onClose(() => {
      sess.closed = true;
    });
    await cdp.send("Page.enable", {}, sessionId, 5e3);
    if (role === "leader") {
      await cdp.send("Runtime.enable", {}, sessionId, 5e3);
      await cdp.send("Runtime.addBinding", { name: "__mdSyncSend" }, sessionId, 5e3);
      const docRes = await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: captureScript() }, sessionId, 5e3).catch(() => null);
      if (docRes?.identifier) sess.docScriptId = docRes.identifier;
      await cdp.send("Runtime.evaluate", { expression: captureScript(), returnByValue: true }, sessionId, 5e3);
      cdp.onEvent((m) => {
        if (!state.enabled || sess.closed) return;
        if (m.sessionId !== sessionId) return;
        if (m.method === "Runtime.bindingCalled" && m.params?.name === "__mdSyncSend") {
          try {
            const payload = JSON.parse(m.params.payload || "{}");
            onLeaderEvent(envId, payload);
          } catch {
          }
        } else if (m.method === "Page.frameNavigated" && m.params?.frame && !m.params.frame.parentId) {
          const url = String(m.params.frame.url || "");
          if (!url || url.startsWith("about:") || url.startsWith("chrome://")) return;
          if (url === sess.lastUrl) return;
          sess.lastUrl = url;
          for (const fid of state.followerIds) {
            const fsess = syncSessions.get(fid);
            if (!fsess || fsess.closed || fsess.lastUrl === url) continue;
            fsess.lastUrl = url;
            fsess.cdp.send("Page.navigate", { url }, fsess.sessionId, 15e3).catch(() => {
            });
          }
        }
      });
    } else {
      await refreshFollowerViewport(sess);
      cdp.onEvent((m) => {
        if (m.sessionId === sessionId && m.method === "Page.frameResized") {
          sess.viewportAt = 0;
        }
      });
    }
    return sess;
  } catch (e) {
    if (sessionId) {
      await cdp.send("Target.detachFromTarget", { sessionId }, void 0, 2e3).catch(() => {
      });
    }
    cdp.close();
    throw e;
  }
}
async function replay(followerId, payload) {
  const sess = syncSessions.get(followerId);
  if (!sess || sess.closed) return;
  const run = async () => {
    if (sess.closed) return;
    try {
      if (payload.t === "mm" || payload.t === "md" || payload.t === "mu") {
        let x = payload.x;
        let y = payload.y;
        const size = !sess.viewport || Date.now() - sess.viewportAt > 1500 ? await refreshFollowerViewport(sess) : sess.viewport;
        if (size && payload.wh?.w && payload.wh?.h) {
          x = Math.round(payload.x / payload.wh.w * size.width);
          y = Math.round(payload.y / payload.wh.h * size.height);
        }
        const type = payload.t === "mm" ? "mouseMoved" : payload.t === "md" ? "mousePressed" : "mouseReleased";
        await sess.cdp.send("Input.dispatchMouseEvent", {
          type,
          x,
          y,
          button: "left",
          buttons: payload.t === "md" ? 1 : 0,
          clickCount: payload.t === "mm" ? 0 : 1
        }, sess.sessionId, 3e3);
      } else if (payload.t === "kd" || payload.t === "ku") {
        const modifiers = (payload.mod?.alt ? 1 : 0) | (payload.mod?.ctrl ? 2 : 0) | (payload.mod?.meta ? 4 : 0) | (payload.mod?.shift ? 8 : 0);
        await sess.cdp.send("Input.dispatchKeyEvent", {
          type: payload.t === "kd" ? "keyDown" : "keyUp",
          key: payload.k,
          code: payload.c,
          windowsVirtualKeyCode: mapKey(payload.k),
          nativeVirtualKeyCode: mapKey(payload.k),
          modifiers,
          text: payload.t === "kd" && payload.k.length === 1 && !payload.mod?.ctrl ? payload.k : void 0
        }, sess.sessionId, 3e3);
      } else if (payload.t === "wh") {
        let x = payload.x;
        let y = payload.y;
        const size = !sess.viewport || Date.now() - sess.viewportAt > 1500 ? await refreshFollowerViewport(sess) : sess.viewport;
        if (size && payload.wh?.w && payload.wh?.h) {
          x = Math.round(payload.x / payload.wh.w * size.width);
          y = Math.round(payload.y / payload.wh.h * size.height);
        }
        await sess.cdp.send("Input.dispatchMouseEvent", {
          type: "mouseWheel",
          x,
          y,
          deltaX: payload.dx,
          deltaY: payload.dy
        }, sess.sessionId, 3e3);
      }
    } catch (e) {
      const now = Date.now();
      if (now - (sess.lastErrLog || 0) > 5e3) {
        sess.lastErrLog = now;
        log.warn("sync", `replay failed follower=${followerId} type=${payload?.t}: ${e?.message || e}`);
      }
    }
  };
  sess.queue = (sess.queue || Promise.resolve()).then(run, run);
  return sess.queue;
}
async function onLeaderEvent(envId, payload) {
  if (!state.enabled || envId !== state.leaderId) return;
  const followers = state.followerIds.filter((fid) => fid !== envId);
  await Promise.all(followers.map((fid) => replay(fid, payload)));
}
globalThis.__mdSyncHandler = onLeaderEvent;
function onEnvClosedForSync(envId) {
  if (!state.enabled || !envId) return;
  if (envId === state.leaderId) {
    syncStop().catch(() => {
    });
    return;
  }
  if (state.followerIds.includes(envId)) {
    state.followerIds = state.followerIds.filter((id) => id !== envId);
    const sess = syncSessions.get(envId);
    syncSessions.delete(envId);
    if (sess) detachSyncSession(sess).catch(() => {
    });
    if (!state.followerIds.length) {
      syncStop().catch(() => {
      });
    }
  }
}
async function syncStart(leaderId, followerIds) {
  await syncStop();
  const wantedFollowers = (Array.isArray(followerIds) ? followerIds : []).filter((id) => id && id !== leaderId);
  if (!leaderId || !wantedFollowers.length) {
    throw new Error("\u8BF7\u9009\u62E9 1 \u4E2A\u4E3B\u63A7\u73AF\u5883\u548C\u81F3\u5C11 1 \u4E2A\u8DDF\u968F\u73AF\u5883");
  }
  let leaderSess = null;
  try {
    leaderSess = await attachSyncSession(leaderId, "leader");
  } catch (e) {
    log.warn("sync", `attach leader failed ${leaderId}: ${e?.message || e}`);
  }
  if (!leaderSess) {
    throw new Error("\u4E3B\u63A7\u73AF\u5883\u672A\u8FD0\u884C\u6216\u65E0\u53EF\u7528\u6807\u7B7E\u9875");
  }
  syncSessions.set(leaderId, leaderSess);
  const attachedFollowers = [];
  await Promise.all(
    wantedFollowers.map(async (fid) => {
      try {
        const fsess = await attachSyncSession(fid, "follower");
        if (fsess) {
          syncSessions.set(fid, fsess);
          attachedFollowers.push(fid);
        }
      } catch (e) {
        log.warn("sync", `attach follower failed ${fid}: ${e?.message || e}`);
      }
    })
  );
  if (!attachedFollowers.length) {
    await syncStop();
    throw new Error("\u8DDF\u968F\u73AF\u5883\u5747\u672A\u8FD0\u884C\u6216\u63A5\u5165\u5931\u8D25");
  }
  state.enabled = true;
  state.leaderId = leaderId;
  state.followerIds = attachedFollowers;
  log.info("sync", `start (lazy native CDP) leader=${leaderId} followers=${state.followerIds.join(",")}`);
  return { ...state };
}
async function syncStop() {
  const sessions = Array.from(syncSessions.values());
  syncSessions.clear();
  const wasEnabled = state.enabled || sessions.length > 0;
  state.enabled = false;
  state.leaderId = null;
  state.followerIds = [];
  if (sessions.length) {
    await Promise.all(sessions.map((s) => detachSyncSession(s)));
  }
  if (wasEnabled) {
    log.info("sync", `stop (detached ${sessions.length} lazy CDP sessions)`);
  }
  return { ...state };
}
function syncState() {
  return { ...state };
}

// src/main/humanize.ts
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function humanDelay(min = 800, max = 2600, daydreamProb = 0.08) {
  let t = min + Math.random() * (max - min);
  if (Math.random() < daydreamProb) t += 2500 + Math.random() * 6e3;
  return sleep(Math.round(t));
}
function gauss(min, max) {
  const r = (Math.random() + Math.random() + Math.random()) / 3;
  return min + r * (max - min);
}
async function humanMove(page, to) {
  const vp = page.viewportSize() || { width: 1366, height: 900 };
  const x = to?.x ?? gauss(120, vp.width - 120);
  const y = to?.y ?? gauss(120, vp.height - 160);
  const midX = x + (Math.random() - 0.5) * 90;
  const midY = y + (Math.random() - 0.5) * 70;
  await page.mouse.move(Math.round(midX), Math.round(midY), { steps: Math.round(gauss(4, 12)) }).catch(() => {
  });
  await sleep(Math.round(gauss(40, 160)));
  await page.mouse.move(Math.round(x), Math.round(y), { steps: Math.round(gauss(3, 9)) }).catch(() => {
  });
}
async function humanScroll(page, rounds = 8, opts = {}) {
  const backProb = opts.backProb ?? 0.18;
  const [pMin, pMax] = opts.pause || [1500, 4200];
  for (let i = 0; i < rounds; i++) {
    await humanMove(page);
    const dist = Math.round(gauss(320, 900));
    await page.mouse.wheel(0, dist).catch(() => {
    });
    if (Math.random() < backProb) {
      await sleep(Math.round(gauss(600, 1600)));
      await page.mouse.wheel(0, -Math.round(dist * gauss(0.2, 0.5))).catch(() => {
      });
    }
    await humanDelay(pMin, pMax);
  }
}
async function humanType(page, selector, text) {
  const el = await page.$(selector);
  if (!el) throw new Error("\u8F93\u5165\u6846\u4E0D\u5B58\u5728: " + selector);
  await el.click().catch(() => {
  });
  await sleep(Math.round(gauss(150, 600)));
  let typed = "";
  for (const ch of text) {
    if (Math.random() < 0.04 && typed.length > 2) {
      await page.keyboard.press("Backspace").catch(() => {
      });
      typed = typed.slice(0, -1);
      await sleep(Math.round(gauss(120, 380)));
    }
    await page.keyboard.type(ch, { delay: Math.round(gauss(45, 190)) }).catch(() => {
    });
    typed += ch;
    if (Math.random() < 0.06) await sleep(Math.round(gauss(300, 900)));
  }
}
async function maybeLike(page, prob, selectors) {
  if (Math.random() > prob) return false;
  for (const sel of selectors) {
    const items = await page.$$(sel).catch(() => []);
    if (items.length) {
      const pick = items[Math.floor(Math.random() * Math.min(items.length, 3))];
      const box = await pick.boundingBox().catch(() => null);
      if (box) {
        await humanMove(page, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
        await sleep(Math.round(gauss(80, 320)));
        await pick.click({ timeout: 5e3 }).catch(() => {
        });
        return true;
      }
    }
  }
  return false;
}
async function humanRead(page, seconds = 6) {
  const end = Date.now() + seconds * 1e3;
  while (Date.now() < end) {
    await humanMove(page);
    await sleep(Math.round(gauss(700, 1800)));
  }
}

// src/main/automation.ts
function sleep2(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
var DEFAULT_LIKE_SELECTORS = [
  '[data-e2e="like-icon"]',
  '[aria-label*="ike" i]',
  'button[aria-label*="Like" i]',
  'div[role="button"][aria-label*="\u8D5E"]'
];
async function runStep(page, step, notes) {
  switch (step.type) {
    case "open":
      if (!step.url) throw new Error("open \u7F3A\u5C11 url");
      await page.goto(step.url, { waitUntil: "domcontentloaded", timeout: 45e3 });
      if (step.waitFor) await page.waitForSelector(step.waitFor, { timeout: 2e4 }).catch(() => {
      });
      break;
    case "wait":
      await sleep2(Number(step.ms) || 1e3);
      break;
    case "click":
      if (!step.selector) throw new Error("click \u7F3A\u5C11 selector");
      await page.click(step.selector, { timeout: 15e3 });
      break;
    case "input":
      if (!step.selector) throw new Error("input \u7F3A\u5C11 selector");
      await page.fill(step.selector, step.text || "");
      break;
    case "scroll":
      await humanScroll(page, 1, { pause: [200, 400] });
      await page.mouse.wheel(0, Number(step.y) || 600).catch(() => {
      });
      break;
    case "script":
      if (!step.code) throw new Error("script \u7F3A\u5C11 code");
      await page.evaluate(step.code);
      break;
    // ── 养号动作 ──────────────────────────────────────────
    case "feed": {
      const rounds = Number(step.rounds) || 10;
      const likeProb = step.likeProb ?? 0.15;
      const sels = step.likeSelectors?.length ? step.likeSelectors : DEFAULT_LIKE_SELECTORS;
      let likes = 0;
      for (let i = 0; i < rounds; i++) {
        await humanScroll(page, 1);
        if (await maybeLike(page, likeProb, sels)) likes++;
      }
      notes.push(`\u5237 ${rounds} \u6761\uFF0C\u70B9\u8D5E ${likes}`);
      break;
    }
    case "read":
      await humanRead(page, Number(step.seconds) || 6);
      break;
    case "like":
      if (await maybeLike(page, step.likeProb ?? 1, step.likeSelectors?.length ? step.likeSelectors : DEFAULT_LIKE_SELECTORS)) {
        notes.push("\u5DF2\u70B9\u8D5E");
      }
      break;
    case "human_type":
      if (!step.selector) throw new Error("human_type \u7F3A\u5C11 selector");
      await humanType(page, step.selector, step.text || "");
      break;
    case "pause_human":
      await humanDelay(Number(step.ms) || 1200, (Number(step.ms) || 1200) * 2.5);
      break;
    default:
      throw new Error("\u672A\u77E5\u6B65\u9AA4\u7C7B\u578B: " + step.type);
  }
}
async function attachAutomationPage(envId) {
  const existing = getPage(envId);
  if (existing && !existing.isClosed?.()) {
    return { page: existing, detach: async () => {
    } };
  }
  const rt = getRuntime(envId);
  if (!rt?.cdpPort) return null;
  const { chromium } = require(playwrightPath());
  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${rt.cdpPort}`, { timeout: 15e3 });
  let detached = false;
  const detach = async () => {
    if (detached) return;
    detached = true;
    try {
      await browser.close();
    } catch {
    }
  };
  try {
    let preferredUrl = "";
    try {
      const target = await pickActivePageTarget(rt.cdpPort);
      if (target?.url) preferredUrl = target.url;
    } catch {
    }
    const ctx = browser.contexts()[0];
    if (!ctx) {
      await detach();
      return null;
    }
    let pages = ctx.pages().filter((p) => !p.isClosed());
    if (!pages.length) {
      const p = await ctx.newPage();
      pages = [p];
    }
    let page = null;
    if (preferredUrl) {
      page = pages.find((p) => p.url() === preferredUrl) || null;
    }
    if (!page) {
      const contentPages = pages.filter((p) => !isInternalHelperUrl(p.url()));
      page = contentPages.length ? contentPages[contentPages.length - 1] : pages[pages.length - 1];
    }
    log.info("automation", `lazy Playwright CDP attached env=${envId} port=${rt.cdpPort} url=${page.url()}`);
    return { page, detach };
  } catch (e) {
    await detach();
    throw e;
  }
}
async function runAutomation(id) {
  const task = repo.listAutomations().find((x) => x.id === id);
  if (!task) throw new Error("\u4EFB\u52A1\u4E0D\u5B58\u5728");
  const t0 = Date.now();
  const notes = [];
  let done = 0;
  for (const envId of task.envIds) {
    const env = repo.getEnv(envId);
    if (!env) {
      notes.push("\u73AF\u5883\u5DF2\u5220\u9664");
      continue;
    }
    const wasRunning = isRunning(envId);
    const proxy = env.proxyId ? repo.listProxies().find((p) => p.id === env.proxyId) : null;
    const started = await startEnv(env, proxy, buildStartOptions(env));
    if (!started.ok) {
      notes.push(`${env.name}: \u542F\u52A8\u5931\u8D25`);
      repo.addRunLog("\u81EA\u52A8\u5316", env.name, "fail", started.message || "\u542F\u52A8\u5931\u8D25", Date.now() - t0);
      continue;
    }
    repo.markStarted(envId);
    await sleep2(wasRunning ? 300 : 1500);
    const hasLegacySteps = task.steps.some((s) => !String(s.type || "").startsWith("ai_"));
    let conn = null;
    if (hasLegacySteps) {
      try {
        conn = await attachAutomationPage(envId);
      } catch (e) {
        const msg = `\u6309\u9700\u63A5\u5165 CDP \u5931\u8D25: ${e?.message?.slice(0, 80) || e}`;
        notes.push(`${env.name}: ${msg}`);
        repo.addRunLog("\u81EA\u52A8\u5316", env.name, "fail", msg, Date.now() - t0);
        continue;
      }
      if (!conn?.page) {
        notes.push(`${env.name}: \u65E0\u53EF\u7528\u6807\u7B7E\u9875`);
        repo.addRunLog("\u81EA\u52A8\u5316", env.name, "fail", "\u65E0\u53EF\u7528\u6807\u7B7E\u9875", Date.now() - t0);
        continue;
      }
    }
    let envFail = "";
    const stepNotes = [];
    const { runAiWorkflow } = require("./fury-ai-engine.js");
    const stAi = repo.getSettings();
    const rtNow = getRuntime(envId);
    try {
      for (const step of task.steps) {
        try {
          if (String(step.type || "").startsWith("ai_")) {
            if (!rtNow?.cdpPort) throw new Error("\u7F3A\u5C11\u8FD0\u884C\u4E2D\u73AF\u5883 CDP \u7AEF\u53E3");
            const ar = await runAiWorkflow(rtNow.cdpPort, envId, step.type, step, {
              exportDir: import_node_path5.default.join(paths.dataRoot, "exports"),
              aiSettings: { aiApiUrl: stAi.aiApiUrl, aiApiKey: stAi.aiApiKey, aiModel: stAi.aiModel }
            });
            stepNotes.push(step.type === "ai_warmup" ? `AI\u517B\u53F7 ${ar.rounds}\u8F6E/\u8D5E${ar.liked}` : step.type === "ai_publish" ? `AI\u53D1\u5E03 ${ar.ok ? "\u6210\u529F" : "\u5F85\u786E\u8BA4"}` : step.type === "ai_scrape" ? `AI\u91C7\u96C6 ${ar.itemCount}\u6761` : `AI\u76EE\u6807 ${ar.steps || 1}\u6B65`);
          } else {
            await runStep(conn.page, step, stepNotes);
          }
        } catch (e) {
          envFail = `${step.type} \u5931\u8D25: ${e?.message?.slice(0, 80)}`;
          break;
        }
      }
    } finally {
      if (conn) {
        await conn.detach();
        log.info("automation", `lazy Playwright CDP detached env=${env.name} (${envId})`);
      }
    }
    if (envFail) {
      notes.push(`${env.name}: ${envFail}`);
      repo.addRunLog("\u81EA\u52A8\u5316", env.name, "fail", envFail, Date.now() - t0);
    } else {
      done += 1;
      const detail = stepNotes.length ? `${task.steps.length} \u6B65\u5B8C\u6210\uFF08${stepNotes.join("\uFF0C")}\uFF09` : `${task.steps.length} \u6B65\u5B8C\u6210`;
      notes.push(`${env.name}: \u5B8C\u6210`);
      repo.addRunLog("\u81EA\u52A8\u5316", env.name, "ok", detail, Date.now() - t0);
    }
  }
  const result = `\u6210\u529F ${done}/${task.envIds.length}${notes.length ? " \xB7 " + notes.slice(0, 3).join("\uFF1B") : ""}`;
  repo.markAutomationRun(id, result);
  addEvent("info", "automation", "run", result);
  return { ok: done > 0, result, costMs: Date.now() - t0 };
}

// src/main/ipc.ts
var API_TOKEN = import_node_crypto3.default.randomBytes(24).toString("hex");
function broadcast2(payload) {
  for (const w of import_electron4.BrowserWindow.getAllWindows()) {
    try {
      w.webContents.send("md:event", payload);
    } catch {
    }
  }
}
function registerIpc() {
  const handle = (channel, fn) => {
    import_electron4.ipcMain.removeHandler(channel);
    import_electron4.ipcMain.handle(channel, async (_e, ...args) => fn(...args));
  };
  handle("app:info", () => {
    const exe = chromiumExe();
    const kv = exe ? kernelVersionInfo(exe) : null;
    const isFury = isFuryKernel(exe);
    const isFp = isFury || isFingerprintKernel(exe);
    const { listAvailableKernels, buildMcpConfigSnippet } = require("./matrix-ops.js");
    const { listPersonaOptions } = require("./fury-personas.js");
    const mcp = buildMcpConfigSnippet(process.resourcesPath, apiPort(), apiToken());
    return {
      version: import_electron4.app.getVersion(),
      dataRoot: paths.dataRoot,
      apiPort: apiPort(),
      // 上次成功落盘的端口，用于区分"本次实际监听"和"历史记录"
      apiPortSaved: (() => {
        try {
          return Number(repo.getSettings().apiPort) || 0;
        } catch {
          return 0;
        }
      })(),
      apiToken: apiToken(),
      platform: process.platform,
      personaCount: listPersonaOptions().length,
      mcpScriptPath: mcp.mcpScriptPath,
      mcpConfigJson: mcp.configJson,
      kernels: listAvailableKernels({ resourcesPath: process.resourcesPath, execPath: process.execPath, kernelVersionInfo, isFuryKernel, isFingerprintKernel }),
      kernel: {
        exe: exe || "",
        version: kv?.full || "",
        major: kv?.major || "",
        isFuryKernel: isFury,
        isFingerprintKernel: isFp,
        mode: isFury ? "fury-158" : isFp ? "fingerprint-chromium" : "legacy"
      }
    };
  });
  handle("app:openDataDir", () => import_electron4.shell.openPath(paths.dataRoot));
  handle("app:openLogDir", () => import_electron4.shell.openPath(paths.logs));
  handle("app:openBackupDir", () => {
    const bDir = import_node_path7.default.join(paths.dataRoot, "backups");
    import_node_fs7.default.mkdirSync(bDir, { recursive: true });
    return import_electron4.shell.openPath(bDir);
  });
  handle("app:reload", () => true);
  handle("window:minimize", () => {
    const win2 = import_electron4.BrowserWindow.getFocusedWindow() || import_electron4.BrowserWindow.getAllWindows()[0];
    if (!win2) return;
    win2.minimize();
  });
  handle("window:maximize", () => {
    const win2 = import_electron4.BrowserWindow.getFocusedWindow() || import_electron4.BrowserWindow.getAllWindows()[0];
    if (!win2) return;
    if (win2.isMaximized()) win2.unmaximize();
    else win2.maximize();
  });
  handle("window:close", () => import_electron4.app.quit());
  handle("window:setSize", (w, h) => {
    const win2 = import_electron4.BrowserWindow.getFocusedWindow() || import_electron4.BrowserWindow.getAllWindows()[0];
    if (win2) {
      win2.setSize(Math.round(w), Math.round(h));
      win2.center();
    }
    return true;
  });
  handle("env:checkProxy", async (id) => {
    const env = repo.getEnv(id);
    if (!env) return { ok: false, message: "\u73AF\u5883\u4E0D\u5B58\u5728" };
    const proxy = env.proxyId ? repo.listProxies().find((p) => p.id === env.proxyId) : null;
    if (!proxy || !proxy.host) return { ok: false, message: "\u8BE5\u73AF\u5883\u6CA1\u6709\u7ED1\u5B9A\u4EE3\u7406\uFF0C\u542F\u52A8\u4F1A\u8D70\u672C\u673A\u771F\u5B9E IP" };
    const t0 = Date.now();
    let _p = { type: proxy.type || "http", host: proxy.host, port: proxy.port, username: proxy.username, password: proxy.password };
    if (String(_p.type) === "ssh") {
      const _l = await ensureSshProxy(proxy);
      _p = { type: "socks5", host: _l.host, port: _l.port, username: "", password: "" };
    }
    const geo = await lookupGeo({ type: _p.type, host: _p.host, port: _p.port, username: _p.username, password: _p.password }, { force: true }).catch(() => null);
    if (!geo) return { ok: false, message: "\u4EE3\u7406\u8FDE\u4E0D\u901A\uFF0C\u62FF\u4E0D\u5230\u51FA\u53E3 IP" };
    const expected = String(env.fingerprint?.expectedExitIp || repo.getSettings().expectedExitIp || "").trim();
    try {
      repo.setProxyCheck(proxy.id, { ok: true, ip: geo.ip, country: geo.countryCode, city: geo.city, timezone: geo.timezone, latency: Date.now() - t0 });
    } catch {
    }
    return { ok: true, ip: geo.ip, country: geo.countryCode, city: geo.city, timezone: geo.timezone, latency: Date.now() - t0, expected: expected || null, match: expected ? geo.ip === expected : null };
  });
  handle("env:list", (filter) => {
    const list = repo.listEnvs(filter || {});
    const { computeIpCollisions } = require("./matrix-ops.js");
    const col = computeIpCollisions(repo, isRunning);
    return list.map((e) => ({ ...e, running: isRunning(e.id), starting: isStarting(e.id), ipCollision: col.byEnvId[e.id] || null }));
  });
  handle("env:get", (id) => {
    const e = repo.getEnv(id);
    return e ? { ...e, running: isRunning(id), starting: isStarting(id) } : null;
  });
  handle("env:create", (input) => {
    const out = repo.createEnvs(input);
    broadcast2({ type: "env:changed" });
    return out;
  });
  handle("env:update", (id, patch) => {
    const out = repo.updateEnv(id, patch);
    broadcast2({ type: "env:changed" });
    return out;
  });
  handle("env:delete", (id) => {
    repo.deleteEnv(id);
    broadcast2({ type: "env:changed" });
    return true;
  });
  handle("env:restore", (id) => {
    repo.restoreEnv(id);
    broadcast2({ type: "env:changed" });
    return true;
  });
  handle("env:destroy", (id) => {
    repo.destroyEnv(id);
    broadcast2({ type: "env:changed" });
    return true;
  });
  handle("env:duplicate", (id) => {
    const out = repo.duplicateEnv(id);
    broadcast2({ type: "env:changed" });
    return out;
  });
  handle("env:start", async (id) => {
    const env = repo.getEnv(id);
    if (!env) throw new Error("\u73AF\u5883\u4E0D\u5B58\u5728");
    const proxy = env.proxyId ? repo.listProxies().find((p) => p.id === env.proxyId) : null;
    try {
      const g = repo.listGroups().find((x) => x.id === env.groupId);
      if (g) env.groupName = g.name;
    } catch {
    }
    const t0 = Date.now();
    const res = await startEnv(env, proxy, buildStartOptions(env));
    if (res.ok) repo.markStarted(id);
    repo.addRunLog("\u73AF\u5883", env.name || id, res.ok ? "ok" : "fail", res.ok ? "\u6D4F\u89C8\u5668\u5DF2\u542F\u52A8" : res.message || "\u542F\u52A8\u5931\u8D25", Date.now() - t0);
    broadcast2({ type: "env:changed" });
    return res;
  });
  handle("env:stop", async (id) => {
    const env = repo.getEnv(id);
    const t0 = Date.now();
    const res = await stopEnv(id);
    repo.markStopped(id);
    repo.addRunLog("\u73AF\u5883", env?.name || id, "ok", "\u6D4F\u89C8\u5668\u5DF2\u5173\u95ED", Date.now() - t0);
    broadcast2({ type: "env:changed" });
    return res;
  });
  handle("env:stopAll", async () => {
    await stopAll();
    return true;
  });
  handle("group:list", () => repo.listGroups());
  handle("group:create", (name) => repo.createGroup(name));
  handle("group:rename", (id, name) => {
    repo.renameGroup(id, name);
    return true;
  });
  handle("group:remove", (id) => {
    repo.removeGroup(id);
    return true;
  });
  handle("proxy:list", () => repo.listProxies());
  handle("proxy:save", (input) => repo.saveProxy(input));
  handle("proxy:remove", (id) => {
    repo.removeProxy(id);
    return true;
  });
  handle("proxy:check", async (id) => {
    const p = repo.listProxies().find((x) => x.id === id);
    if (!p) throw new Error("\u4EE3\u7406\u4E0D\u5B58\u5728");
    const res = await checkProxy(p);
    repo.setProxyCheck(id, res);
    log.info("proxy", `check ${p.host}:${p.port} -> ${res.ok ? res.ip : res.message}`);
    return res;
  });
  handle("proxy:checkDirect", () => checkDirect());
  handle("proxy:collisions", () => {
    const { computeIpCollisions } = require("./matrix-ops.js");
    return computeIpCollisions(repo, isRunning);
  });
  handle("fingerprint:options", () => {
    const { listPersonaOptions } = require("./fury-personas.js");
    const { listAvailableKernels, listRegisteredExtensions } = require("./matrix-ops.js");
    return {
      browsers: BROWSERS,
      osList: OS_LIST,
      platforms: PLATFORMS,
      resolutions: RESOLUTIONS,
      personas: listPersonaOptions(),
      kernels: listAvailableKernels({ resourcesPath: process.resourcesPath, execPath: process.execPath, kernelVersionInfo, isFuryKernel, isFingerprintKernel }),
      extensions: listRegisteredExtensions(repo)
    };
  });
  handle("fingerprint:generate", (seed) => {
    const base = generateFingerprint(seed);
    try {
      const { loadPersonas, deriveFuryCoreConfig } = require("./fury-personas.js");
      const catalog200 = loadPersonas() || [];
      const activeEnvs = repo.listEnvs({});
      const usedPersonaCounts = /* @__PURE__ */ new Map();
      const usedSeeds = /* @__PURE__ */ new Set();
      const usedMacs = /* @__PURE__ */ new Set();
      const usedDevices = /* @__PURE__ */ new Set();
      for (const e of activeEnvs) {
        const efp = e.fingerprint || {};
        if (efp.seed) usedSeeds.add(String(efp.seed));
        if (efp.mac) usedMacs.add(String(efp.mac).toUpperCase());
        if (efp.deviceName) usedDevices.add(String(efp.deviceName).toUpperCase());
        let pid = String(efp.furyPersonaId || "").trim();
        if (!pid) {
          try { pid = deriveFuryCoreConfig(e, efp, { forceDeviceScaleFactor: 1 })?.meta?.personaId || ""; } catch {}
        }
        if (pid) usedPersonaCounts.set(pid, (usedPersonaCounts.get(pid) || 0) + 1);
      }
      let picked = null;
      if (catalog200.length) {
        let minUse = Infinity;
        for (const p of catalog200) {
          const c = usedPersonaCounts.get(p.id) || 0;
          if (c < minUse) minUse = c;
        }
        const candidates = catalog200.filter((p) => (usedPersonaCounts.get(p.id) || 0) === minUse);
        picked = candidates[import_node_crypto.default.randomInt(candidates.length)] || null;
      }
      let freshSeed = "seed-" + import_node_crypto.default.randomBytes(6).toString("hex");
      while (usedSeeds.has(freshSeed)) freshSeed = "seed-" + import_node_crypto.default.randomBytes(6).toString("hex");
      const ouis = ["D8-BB-C1", "B4-2E-99", "04-D4-C4", "A8-A1-59", "70-85-C2", "3C-7C-3F", "F4-B5-20", "8C-EC-4B", "50-EB-F6", "E0-D5-5E"];
      let freshMac = "";
      for (let t = 0; t < 20; t++) {
        const b = import_node_crypto.default.randomBytes(3);
        const m = `${ouis[import_node_crypto.default.randomInt(ouis.length)]}-${b[0].toString(16).padStart(2, "0")}-${b[1].toString(16).padStart(2, "0")}-${b[2].toString(16).padStart(2, "0")}`.toUpperCase();
        if (!usedMacs.has(m)) { freshMac = m; break; }
      }
      const dChars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let freshDev = "";
      for (let t = 0; t < 20; t++) {
        let sfx = "";
        for (let j = 0; j < 7; j++) sfx += dChars[import_node_crypto.default.randomInt(dChars.length)];
        const d = `DESKTOP-${sfx}`;
        if (!usedDevices.has(d)) { freshDev = d; break; }
      }
      base.seed = freshSeed;
      base.seedPolicy = "mem8";
      base.furyCatalog = "v2";
      base.dpr = 1;
      if (freshMac) base.mac = freshMac;
      if (freshDev) base.deviceName = freshDev;
      if (picked) {
        const pCores = picked.cpu?.cores || 8;
        const pMem = pCores <= 4 ? 4 : 8;
        const pW = picked.screen?.width || 1920;
        const pH = picked.screen?.height || 1080;
        const gpuRend = picked.gpu?.webgl_renderer || "";
        const gpuVendorKey = /nvidia/i.test(gpuRend) ? "nvidia" : /amd|radeon/i.test(gpuRend) ? "amd" : "intel";
        base.furyPersonaId = picked.id;
        base.cpu = pCores;
        base.hardwareConcurrency = pCores;
        base.memory = pMem;
        base.deviceMemory = pMem;
        base.screenWidth = pW;
        base.screenHeight = pH;
        base.resolution = `${pW}_${pH}`;
        base.webglVendor = gpuVendorKey;
        base.webglVendorName = picked.gpu?.webgl_vendor || base.webglVendorName;
        base.webglRenderer = gpuRend || base.webglRenderer;
      }
    } catch {}
    return base;
  });
  handle("settings:get", () => repo.getSettings());
  handle("settings:set", (patch) => repo.setSettings(patch));
  handle("stats:get", () => repo.counts());
  handle("account:list", () => repo.listAccounts());
  handle("account:save", (input) => repo.saveAccount(input));
  handle("account:remove", (id) => {
    repo.removeAccount(id);
    return repo.listAccounts();
  });
  handle("appc:list", () => repo.listApps());
  handle("appc:save", (input) => repo.saveApp(input));
  handle("appc:remove", (id) => {
    repo.removeApp(id);
    return repo.listApps();
  });
  handle("appc:byEnv", (envId) => repo.appsByEnv(envId));
  handle("appc:install", (envId, appId) => repo.installApp(envId, appId));
  handle("appc:uninstall", (envId, appId) => repo.uninstallApp(envId, appId));
  handle("member:list", () => repo.listMembers());
  handle("member:save", (input) => repo.saveMember(input));
  handle("member:remove", (id) => {
    repo.removeMember(id);
    return repo.listMembers();
  });
  handle("auto:list", () => repo.listAutomations());
  handle("auto:save", (input) => repo.saveAutomation(input));
  handle("auto:remove", (id) => {
    repo.removeAutomation(id);
    return repo.listAutomations();
  });
  handle("auto:run", (id) => runAutomation(id));
  handle("runlog:list", (limit) => repo.listRunLogs(limit || 300));
  handle("runlog:clear", () => {
    repo.clearRunLogs();
    return [];
  });
  handle("tag:list", () => repo.listTags());
  handle("tag:save", (input) => repo.saveTag(input));
  handle("tag:remove", (id) => {
    repo.removeTag(id);
    return repo.listTags();
  });
  handle("env:bulkTags", (ids, tags, mode) => repo.bulkTags(ids, tags, mode));
  handle("env:bulkGroup", (ids, groupId) => repo.bulkGroup(ids, groupId));
  handle("env:bulkProxy", (ids, proxyId) => repo.bulkProxy(ids, proxyId));
  handle("ext:list", () => {
    const { listRegisteredExtensions } = require("./matrix-ops.js");
    return listRegisteredExtensions(repo);
  });
  handle("ext:addDir", async () => {
    const { addExtensionDir } = require("./matrix-ops.js");
    const win2 = import_electron4.BrowserWindow.getFocusedWindow() || import_electron4.BrowserWindow.getAllWindows()[0];
    const res = await import_electron4.dialog.showOpenDialog(win2, {
      title: "\u9009\u62E9\u5DF2\u89E3\u538B\u7684 Chrome \u6269\u5C55\u76EE\u5F55\uFF08\u9700\u5305\u542B manifest.json\uFF09",
      properties: ["openDirectory"]
    });
    if (res.canceled || !res.filePaths[0]) return { ok: false, canceled: true };
    const out = addExtensionDir(repo, res.filePaths[0]);
    broadcast2({ type: "env:changed" });
    return { ok: true, ...out };
  });
  handle("ext:remove", (extId) => {
    const { removeExtension } = require("./matrix-ops.js");
    const list = removeExtension(repo, extId);
    broadcast2({ type: "env:changed" });
    return list;
  });
  handle("env:bulkExtensions", (ids, extIds, mode) => {
    const { bulkUpdateEnvExtensions } = require("./matrix-ops.js");
    const r = bulkUpdateEnvExtensions(repo, ids, extIds, mode || "add");
    broadcast2({ type: "env:changed" });
    return r;
  });
  handle("env:setLock", (ids, locked) => {
    const { setEnvsLocked } = require("./matrix-ops.js");
    const r = setEnvsLocked(repo, ids, locked);
    broadcast2({ type: "env:changed" });
    return r;
  });
  handle("system:backupDb", (reason) => {
    const { backupDatabase } = require("./matrix-ops.js");
    const bDir = import_node_path7.default.join(paths.dataRoot, "backups");
    const r = backupDatabase(db, paths.db, bDir, 30, reason || "manual");
    repo.addRunLog("\u7CFB\u7EDF", "\u6570\u636E\u5E93\u5907\u4EFD", "ok", `${r.file} (${(r.sizeBytes / 1024).toFixed(0)} KB)`);
    return r;
  });
  handle("system:listBackups", () => {
    const { listDatabaseBackups } = require("./matrix-ops.js");
    const bDir = import_node_path7.default.join(paths.dataRoot, "backups");
    return { dir: bDir, list: listDatabaseBackups(bDir) };
  });
  handle("system:resources", () => {
    const { getHostResources } = require("./matrix-ops.js");
    const lowMem = String(repo.getSettings().lowMemoryMode ?? "true").toLowerCase() !== "false";
    return getHostResources(running.size, paths.dataRoot, lowMem);
  });
  handle("system:repairSecurity", () => {
    const { repairLegacyEnvSecurity } = require("./matrix-ops.js");
    const r = repairLegacyEnvSecurity(repo);
    broadcast2({ type: "env:changed" });
    repo.addRunLog("\u5B89\u5168", "\u6279\u91CF\u4FEE\u590D\u65F6\u533A/\u7AEF\u53E3\u9632\u62A4", "ok", `\u5DF2\u4FEE\u590D ${r.updated}/${r.total} \u4E2A\u73AF\u5883`);
    return r;
  });
  handle("media:download", async (opts) => {
    const { downloadMedia } = require("./media-downloader.js");
    const r = await downloadMedia({
      url: opts?.url,
      envId: opts?.envId || null,
      mode: opts?.mode || "auto",
      mediaUrls: opts?.mediaUrls,
      repo,
      getRuntime
    });
    repo.addRunLog("媒体下载", `${r.kind} (${r.count})`, "ok", (r.files || []).map((f) => import_node_path7.default.basename(f)).join(", ").slice(0, 180));
    return r;
  });
  handle("media:scanTab", async (envId, opts) => {
    const { scanTabMedia } = require("./media-downloader.js");
    const rt = getRuntime(envId);
    if (!rt?.cdpPort) throw new Error("环境未运行或处于无 CDP 纯净模式");
    return scanTabMedia(rt.cdpPort, opts || {});
  });
  handle("media:activeTabs", async () => {
    const { listActiveBrowserTabs } = require("./media-downloader.js");
    return listActiveBrowserTabs(repo, getRuntime);
  });
  handle("media:openDir", async () => {
    const { resolveUserDownloadsDir } = require("./media-downloader.js");
    const dir = import_node_path7.default.join(resolveUserDownloadsDir(), "MatrixDesk_Media");
    import_node_fs7.default.mkdirSync(dir, { recursive: true });
    await import_electron4.shell.openPath(dir);
    return { ok: true, dir };
  });
  handle("env:exportCookies", async (ids) => {
    const { exportCookiesForEnvs } = require("./matrix-ops.js");
    const data = await exportCookiesForEnvs(repo, ids || [], getRuntime, parseCookies);
    const win2 = import_electron4.BrowserWindow.getFocusedWindow() || import_electron4.BrowserWindow.getAllWindows()[0];
    const res = await import_electron4.dialog.showSaveDialog(win2, {
      title: "\u6279\u91CF\u5BFC\u51FA Cookie",
      defaultPath: `matrixdesk-cookies-${Date.now()}.json`,
      filters: [{ name: "JSON", extensions: ["json"] }]
    });
    if (res.canceled || !res.filePath) return { ok: false, canceled: true };
    import_node_fs7.default.writeFileSync(res.filePath, JSON.stringify(data, null, 2), "utf8");
    repo.addRunLog("Cookie", "\u6279\u91CF\u5BFC\u51FA", "ok", `${data.totalEnvs} \u4E2A\u73AF\u5883 / ${data.totalCookies} \u6761 -> ${import_node_path7.default.basename(res.filePath)}`);
    return { ok: true, totalEnvs: data.totalEnvs, totalCookies: data.totalCookies, file: res.filePath };
  });
  handle("env:importCookies", async (targetIds) => {
    const { importCookiesPayload } = require("./matrix-ops.js");
    const win2 = import_electron4.BrowserWindow.getFocusedWindow() || import_electron4.BrowserWindow.getAllWindows()[0];
    const res = await import_electron4.dialog.showOpenDialog(win2, {
      title: "\u6279\u91CF\u5BFC\u5165 Cookie\uFF08\u652F\u6301\u6279\u91CF\u5305\u6216\u5355\u8D26\u53F7 JSON\uFF09",
      properties: ["openFile"],
      filters: [{ name: "JSON", extensions: ["json"] }]
    });
    if (res.canceled || !res.filePaths[0]) return { ok: false, canceled: true };
    let parsed = null;
    try {
      parsed = JSON.parse(import_node_fs7.default.readFileSync(res.filePaths[0], "utf8"));
    } catch {
      throw new Error("\u6587\u4EF6\u4E0D\u662F\u5408\u6CD5 JSON");
    }
    const out = await importCookiesPayload(repo, parsed, targetIds || [], getRuntime);
    broadcast2({ type: "env:changed" });
    repo.addRunLog("Cookie", "\u6279\u91CF\u5BFC\u5165", "ok", `\u66F4\u65B0 ${out.updated} \u4E2A\u73AF\u5883\uFF08\u5B9E\u65F6\u6CE8\u5165 ${out.liveInjected} \u4E2A\uFF09`);
    return out;
  });
  handle("ai:snapshot", async (envId, opts) => {
    const { getSemanticSnapshot } = require("./fury-ai-engine.js");
    const rt = getRuntime(envId);
    if (rt?.stealthNoCdp) throw new Error("该环境已开启「高敏店铺无 CDP 纯净模式」，未开放调试端口");
    if (!rt?.cdpPort) throw new Error("\u73AF\u5883\u672A\u8FD0\u884C");
    return getSemanticSnapshot(rt.cdpPort, envId, opts || {});
  });
  handle("ai:act", async (envId, action) => {
    const { executeHumanAction } = require("./fury-ai-engine.js");
    const rt = getRuntime(envId);
    if (rt?.stealthNoCdp) throw new Error("该环境已开启「高敏店铺无 CDP 纯净模式」，未开放调试端口");
    if (!rt?.cdpPort) throw new Error("\u73AF\u5883\u672A\u8FD0\u884C");
    return executeHumanAction(rt.cdpPort, envId, action || {});
  });
  handle("ai:screenshot", async (envId) => {
    const { executeHumanAction } = require("./fury-ai-engine.js");
    const rt = getRuntime(envId);
    if (rt?.stealthNoCdp) throw new Error("该环境已开启「高敏店铺无 CDP 纯净模式」，未开放调试端口");
    if (!rt?.cdpPort) throw new Error("\u73AF\u5883\u672A\u8FD0\u884C");
    return executeHumanAction(rt.cdpPort, envId, { type: "screenshot" });
  });
  handle("ai:workflow", async (envId, workflow, params) => {
    const { runAiWorkflow } = require("./fury-ai-engine.js");
    const env = repo.getEnv(envId);
    if (env?.fingerprint?.stealthNoCdp) throw new Error("该环境已开启「高敏店铺无 CDP 纯净模式」，无法运行 AI 工作流");
    if (!env) throw new Error("\u73AF\u5883\u4E0D\u5B58\u5728");
    let rt = getRuntime(envId);
    if (!rt?.cdpPort) {
      const proxy = env.proxyId ? repo.listProxies().find((p) => p.id === env.proxyId) : null;
      const sr = await startEnv(env, proxy, buildStartOptions(env));
      if (!sr.ok) throw new Error(sr.message || "\u542F\u52A8\u73AF\u5883\u5931\u8D25");
      repo.markStarted(envId);
      await new Promise((r) => setTimeout(r, 2500));
      rt = getRuntime(envId);
    }
    const st = repo.getSettings();
    return runAiWorkflow(rt.cdpPort, envId, workflow, params || {}, {
      exportDir: import_node_path7.default.join(paths.dataRoot, "exports"),
      aiSettings: { aiApiUrl: st.aiApiUrl, aiApiKey: st.aiApiKey, aiModel: st.aiModel }
    });
  });
  handle("ai:mcpConfig", () => {
    const { buildMcpConfigSnippet } = require("./matrix-ops.js");
    return buildMcpConfigSnippet(process.resourcesPath, apiPort(), apiToken());
  });
  handle("ai:pickFile", async (title, extensions) => {
    const win2 = import_electron4.BrowserWindow.getFocusedWindow() || import_electron4.BrowserWindow.getAllWindows()[0];
    const res = await import_electron4.dialog.showOpenDialog(win2, {
      title: title || "\u9009\u62E9\u6587\u4EF6",
      properties: ["openFile"],
      filters: Array.isArray(extensions) && extensions.length ? [{ name: "\u6587\u4EF6", extensions }] : undefined
    });
    if (res.canceled || !res.filePaths[0]) return { ok: false, canceled: true };
    return { ok: true, filePath: res.filePaths[0] };
  });
  handle("env:openDataDir", (id) => import_electron4.shell.openPath(import_node_path7.default.join(paths.profiles, id)));
  handle("env:clearCache", async (id) => {
    if (isRunning(id)) throw new Error("\u8BF7\u5148\u5173\u95ED\u8BE5\u73AF\u5883");
    const dir = import_node_path7.default.join(paths.profiles, id);
    const targets = ["Cache", "Code Cache", "GPUCache", "DawnGraphiteCache", "DawnWebGPUCache", "Service Worker"];
    let removed = 0;
    for (const t of targets) {
      const p = import_node_path7.default.join(dir, t);
      if (import_node_fs7.default.existsSync(p)) {
        try {
          import_node_fs7.default.rmSync(p, { recursive: true, force: true });
          removed += 1;
        } catch {
        }
      }
    }
    repo.addRunLog("\u73AF\u5883", id, "ok", `\u6E05\u7406\u7F13\u5B58 ${removed} \u9879`);
    return { removed };
  });
  handle("env:export", async (ids) => {
    const data = repo.exportEnvs(ids || []);
    const win2 = import_electron4.BrowserWindow.getFocusedWindow() || import_electron4.BrowserWindow.getAllWindows()[0];
    const res = await import_electron4.dialog.showSaveDialog(win2, {
      title: "\u5BFC\u51FA\u73AF\u5883\u914D\u7F6E",
      defaultPath: `matrixdesk-envs-${Date.now()}.json`,
      filters: [{ name: "JSON", extensions: ["json"] }]
    });
    if (res.canceled || !res.filePath) return { ok: false, canceled: true };
    import_node_fs7.default.writeFileSync(res.filePath, JSON.stringify({ version: 1, exportedAt: (/* @__PURE__ */ new Date()).toISOString(), envs: data }, null, 2), "utf8");
    repo.addRunLog("\u73AF\u5883", "\u5BFC\u51FA", "ok", `${data.length} \u6761 -> ${import_node_path7.default.basename(res.filePath)}`);
    return { ok: true, count: data.length, file: res.filePath };
  });
  handle("env:import", async () => {
    const win2 = import_electron4.BrowserWindow.getFocusedWindow() || import_electron4.BrowserWindow.getAllWindows()[0];
    const res = await import_electron4.dialog.showOpenDialog(win2, {
      title: "\u5BFC\u5165\u73AF\u5883\u914D\u7F6E",
      properties: ["openFile"],
      filters: [{ name: "JSON", extensions: ["json"] }]
    });
    if (res.canceled || !res.filePaths[0]) return { ok: false, canceled: true };
    let parsed = null;
    try {
      parsed = JSON.parse(import_node_fs7.default.readFileSync(res.filePaths[0], "utf8"));
    } catch {
      throw new Error("\u6587\u4EF6\u4E0D\u662F\u5408\u6CD5 JSON");
    }
    const list = Array.isArray(parsed) ? parsed : parsed.envs || [];
    const n = repo.importEnvs(list);
    broadcast2({ type: "env:changed" });
    repo.addRunLog("\u73AF\u5883", "\u5BFC\u5165", "ok", `${n} \u6761 <- ${import_node_path7.default.basename(res.filePaths[0])}`);
    return { ok: true, count: n };
  });
  handle("sync:start", (leaderId, followerIds) => syncStart(leaderId, followerIds));
  handle("sync:stop", () => syncStop());
  handle("sync:state", () => syncState());
  handle("sync:running", () => listRunning());
  handle("profiles:list", (filter) => handleList(filter));
  handle("profiles:get", (id) => repo.getEnv(id));
  handle("profiles:create", (input) => repo.createEnvs(input));
  handle("profiles:update", (id, patch) => repo.updateEnv(id, patch));
  handle("profiles:archive", (id) => {
    repo.deleteEnv(id);
    return true;
  });
  handle("profiles:start", (id) => startById(id));
  handle("profiles:stop", (id) => stopById(id));
  handle("profiles:duplicate", (id) => repo.duplicateEnv(id));
  handle("groups:list", () => repo.listGroups());
  handle("groups:create", (name) => repo.createGroup(name));
  handle("proxies:list", () => repo.listProxies());
  handle("proxies:check", (id) => checkById(id));
  handle("logs:tail", () => "");
  const handleList = (filter) => repo.listEnvs(filter || {}).map((e) => ({ ...e, running: isRunning(e.id), starting: isStarting(e.id) }));
  async function startById(id) {
    const env = repo.getEnv(id);
    const proxy = env?.proxyId ? repo.listProxies().find((p) => p.id === env.proxyId) : null;
    const res = env ? await startEnv(env, proxy, buildStartOptions(env)) : { ok: false, message: "\u73AF\u5883\u4E0D\u5B58\u5728" };
    if (res.ok) repo.markStarted(id);
    return res;
  }
  async function stopById(id) {
    const res = await stopEnv(id);
    repo.markStopped(id);
    return res;
  }
  async function checkById(id) {
    const p = repo.listProxies().find((x) => x.id === id);
    if (!p) throw new Error("\u4EE3\u7406\u4E0D\u5B58\u5728");
    const res = await checkProxy(p);
    repo.setProxyCheck(id, res);
    return res;
  }
}

// src/main/index.ts
var win = null;
function firstExisting(list) {
  for (const p of list) if (import_node_fs8.default.existsSync(p)) return p;
  return list[0];
}
var rendererHtml = firstExisting([
  import_node_path8.default.join(__dirname, "renderer/index.html"),
  import_node_path8.default.join(__dirname, "../renderer/index.html")
]);
var preloadJs = firstExisting([import_node_path8.default.join(__dirname, "preload/index.js"), import_node_path8.default.join(__dirname, "../preload/index.js")]);
import_electron5.app.setName("MatrixDesk");
if (process.env.MATRIXDESK_DEBUG_PORT) {
  import_electron5.app.commandLine.appendSwitch("remote-debugging-port", process.env.MATRIXDESK_DEBUG_PORT);
}
function createWindow() {
  win = new import_electron5.BrowserWindow({
    width: 1720,
    height: 1e3,
    minWidth: 1280,
    minHeight: 760,
    frame: false,
    backgroundColor: "#ffffff",
    show: false,
    title: "\u7535\u8111\u77E9\u9635\u6307\u7EB9\u5DE5\u4F5C\u53F0",
    webPreferences: {
      preload: preloadJs,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });
  win.setMenuBarVisibility(false);
  win.once("ready-to-show", () => win?.show());
  win.webContents.setWindowOpenHandler(({ url }) => {
    import_electron5.shell.openExternal(url);
    return { action: "deny" };
  });
  if (process.env.MATRIXDESK_DEV_URL) {
    win.loadURL(process.env.MATRIXDESK_DEV_URL);
  } else {
    win.loadFile(rendererHtml);
  }
  win.on("closed", () => {
    win = null;
  });
}
{
  const envRoot = String(process.env.MATRIXDESK_DATA || "").trim();
  const extCfg = readExternalConfig();
  const base = envRoot || platformCompat.resolvePortableDataDir(process.execPath, extCfg);
  if (base) {
    try {
      const uDir = import_node_path8.default.join(base, "app-cache");
      import_node_fs8.default.mkdirSync(uDir, { recursive: true });
      import_electron5.app.setPath("userData", uDir);
    } catch {
    }
  }
}
var gotLock = import_electron5.app.requestSingleInstanceLock();
if (!gotLock) {
  import_electron5.app.quit();
} else {
  import_electron5.app.on("second-instance", () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  const bootLog = (msg) => {
    try {
      import_node_fs8.default.appendFileSync(import_node_path8.default.join(import_node_os_compat.tmpdir(), "matrixdesk-boot.log"), `[${(/* @__PURE__ */ new Date()).toISOString()}] ${msg}
`);
    } catch {
    }
  };
  bootLog("module loaded");
  process.on("uncaughtException", (e) => bootLog("uncaught: " + (e?.stack || e)));
  process.on("unhandledRejection", (e) => bootLog("rejection: " + (e?.stack || e)));
  import_electron5.app.whenReady().then(async () => {
    try {
      bootLog("ready");
      initPaths();
      bootLog("paths ok " + paths.dataRoot);
      initDb();
      bootLog("db ok");
      const stale = db.prepare("SELECT id, seq, name FROM envs WHERE status = 'running' AND deleted_at IS NULL").all();
      if (stale.length) {
        db.prepare("UPDATE envs SET status = 'idle' WHERE status = 'running'").run();
        const list = stale.map((e) => `seq${e.seq}:${e.id}`).join(", ");
        log.info("app", `stale running reset ${stale.length}: ${list}`);
        bootLog(`stale running reset ${stale.length}: ${list}`);
      }
      const orphan = await reconcileOrphanBrowsers();
      log.info("app", `orphan scan scanned=${orphan.scanned} alive=${orphan.alive} closed=${orphan.closed} failed=${orphan.failed}`);
      bootLog(`orphan scan scanned=${orphan.scanned} alive=${orphan.alive} closed=${orphan.closed} failed=${orphan.failed}`);
      seedIfEmpty();
      seedCatalog();
      bootLog("seed ok");
      // 启动自动安全备份数据库（WAL 一致性快照，滚动保留最近 30 份）+ 每 6 小时自动滚动备份
      try {
        const { backupDatabase } = require("./matrix-ops.js");
        const backupDir = import_node_path8.default.join(paths.dataRoot, "backups");
        const bk = backupDatabase(db, paths.db, backupDir, 30, "boot");
        log.info("db", `auto backup ok: ${bk.file} (${bk.sizeBytes} bytes, total=${bk.totalBackups})`);
        const backupTimer = setInterval(() => {
          try {
            const b2 = backupDatabase(db, paths.db, backupDir, 30, "sched");
            log.info("db", `scheduled backup ok: ${b2.file} (${b2.sizeBytes} bytes)`);
          } catch (be) {
            log.warn("db", "scheduled backup failed: " + (be?.message || be));
          }
        }, 6 * 3600 * 1e3);
        if (typeof backupTimer.unref === "function") backupTimer.unref();
      } catch (be) {
        log.warn("db", "boot backup failed: " + (be?.message || be));
      }
      registerIpc();
      bootLog("ipc ok");
      const port2 = await startLocalApi();
      bootLog("api ok " + port2);
      // 自动校准全部离线档案的下载目录（修复旧机 E:/F: 死路径）+ 同步内置零痕迹媒体保存扩展配置
      try {
        const { repairAllProfilesDownloadPrefs, syncMediaExtensionConfig } = require("./media-downloader.js");
        const { addExtensionDir, listRegisteredExtensions } = require("./matrix-ops.js");
        const healed = repairAllProfilesDownloadPrefs(paths.profiles);
        if (healed.healed) log.info("app", `healed download prefs on ${healed.healed}/${healed.scanned} profiles -> ${healed.dir}`);
        const mediaExtDir = import_node_path8.default.join(paths.dataRoot, "extensions", "matrixdesk-media-saver");
        if (import_node_fs8.default.existsSync(import_node_path8.default.join(mediaExtDir, "manifest.json"))) {
          syncMediaExtensionConfig(mediaExtDir, `http://127.0.0.1:${port2}`, apiToken());
          const existing = listRegisteredExtensions(repo);
          if (!existing.some((x) => platformCompat.normPathKey(x.path || x.dir || "") === platformCompat.normPathKey(mediaExtDir))) {
            addExtensionDir(repo, mediaExtDir);
            log.info("app", "auto-registered built-in matrixdesk-media-saver extension");
          }
        }
      } catch (me) {
        log.warn("app", "media init warning: " + (me?.message || me));
      }
      log.info("app", `MatrixDesk ready data=${paths.dataRoot}`);
      createWindow();
      bootLog("window created");
      const statusTimer = setInterval(() => {
        try {
          const r = reconcileRunningStatus();
          if (r.fixed) bootLog(`status reconcile fixed=${r.fixed} ${r.details.join(", ")}`);
        } catch (e) {
          bootLog("status reconcile failed: " + (e?.message || e));
        }
      }, 3e4);
      if (typeof statusTimer.unref === "function") statusTimer.unref();
      import_electron5.app.on("activate", () => {
        if (import_electron5.BrowserWindow.getAllWindows().length === 0) createWindow();
      });
    } catch (e) {
      bootLog("FATAL: " + (e?.stack || e));
    }
  });
  import_electron5.app.on("window-all-closed", async () => {
    await stopAll();
    import_electron5.app.quit();
  });
  import_electron5.app.on("before-quit", async () => {
    await stopAll();
  });
}
