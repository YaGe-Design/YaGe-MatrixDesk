"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { build1000Catalog } = require("./fury-gpu-catalog.js");
const { buildMac1000Catalog, buildLinux1000Catalog } = require("./macos-persona-catalog.js");
const { IS_MAC, IS_LINUX } = require("./platform-compat.js");

const PROBED_FONTS = [
  "Bahnschrift", "Calibri", "Cambria", "Candara", "Consolas", "Constantia",
  "Corbel", "Ebrima", "Gadugi", "Leelawadee UI", "Malgun Gothic",
  "Microsoft JhengHei", "Microsoft YaHei", "MS Gothic", "MV Boli",
  "Nirmala UI", "Segoe UI", "Segoe UI Emoji", "Segoe UI Variable",
  "Sitka", "Sylfaen", "Tahoma", "Yu Gothic",
  "Al Bayan", "American Typewriter", "Apple Chancery", "Apple Color Emoji",
  "AppleGothic", "Avenir", "Avenir Next", "Baskerville", "Big Caslon",
  "Chalkboard", "Chalkduster", "Cochin", "Copperplate", "Didot",
  "Futura", "Geneva", "Gill Sans", "Helvetica Neue", "Herculanum",
  "Hoefler Text", "Lucida Grande", "Marker Felt", "Menlo", "Monaco",
  "Optima", "Papyrus", "Phosphate", "Rockwell", "SF Pro", "Skia",
  "Snell Roundhand", "Zapfino",
  "Arial", "Arial Black", "Comic Sans MS", "Courier New", "Georgia",
  "Impact", "Times New Roman", "Trebuchet MS", "Verdana", "Webdings",
  "Wingdings", "Roboto", "Open Sans", "Inter"
];

const MAC_ONLY_FONTS = [
  "Helvetica", "Times", "Courier", "PingFang SC", "PingFang TC", "PingFang HK",
  "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Hiragino Mincho ProN",
  "Hiragino Sans GB", "Apple SD Gothic Neo", "Apple Symbols", "Heiti SC",
  "Heiti TC", "STHeiti", "Songti SC", "Songti TC", "Kaiti SC", "Thonburi",
  "Kohinoor Devanagari", "Kohinoor Bangla", "Kailasa", "Noteworthy",
  "Savoye LET", "Luminari", "Trattatello", "SignPainter", "Bradley Hand",
  "Charter", "Iowan Old Style", "Palatino", "Seravek", "Superclarendon",
  "SF Mono", "SF Pro Text", "SF Pro Display", "New York", "Galvji",
  "Academy Engraved LET", "Party LET", "Krungthep", "Sathu", "Silom"
];

// 中文 Windows / Office / WPS 宿主机特有字体（原生英文美区 Windows 10/11 绝不预装）
// 非中文界面环境启动时自动注入 fontsHidden，彻底杜绝 Canvas/CSS 字体探测暴露中文宿主机
const CN_HOST_ONLY_FONTS = [
  "SimSun", "NSimSun", "SimSun-ExtB", "SimSun-ExtG", "SimHei",
  "FangSong", "fangsong", "FangSong_GB2312", "SimFang",
  "KaiTi", "KaiTi_GB2312", "DengXian", "DengXian Light",
  "Microsoft YaHei UI", "Microsoft JhengHei UI",
  "MingLiU", "PMingLiU", "MingLiU-ExtB", "PMingLiU-ExtB", "MingLiU_HKSCS", "MingLiU_HKSCS-ExtB", "DFKai-SB",
  "STSong", "STKaiti", "STFangsong", "STXihei", "STZhongsong", "STXingkai",
  "STHupo", "STLiti", "STCaiyun", "STXinwei",
  "YouYuan", "LiSu", "FZShuTi", "FZYaoTi", "FZXiaoBiaoSong-B05S",
  "Noto Sans SC", "Noto Serif SC", "Noto Sans CJK SC", "Noto Serif CJK SC",
  "Source Han Sans CN", "Source Han Serif CN",
  "Alibaba PuHuiTi", "HarmonyOS Sans SC", "MiSans", "OPPO Sans", "汉仪中黑 197",
  "宋体", "新宋体", "黑体", "仿宋", "楷体", "等线", "幼圆", "隶书",
  "华文宋体", "华文楷体", "华文仿宋", "华文细黑", "华文中宋", "华文行楷",
  "华文琥珀", "华文隶书", "华文彩云", "华文新魏", "方正舒体", "方正姚体"
];

const GREASEY_CHARS = [" ", "(", ":", "-", ".", "/", ")", ";", "=", "?", "_"];
const GREASED_VERSIONS = ["8", "99", "24"];
const BRAND_ORDERS = [
  [0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]
];

const US_WINDOWS_VOICES = [
  "Microsoft David - English (United States)",
  "Microsoft Mark - English (United States)",
  "Microsoft Zira - English (United States)",
  "Google Bahasa Indonesia",
  "Google Deutsch",
  "Google Nederlands",
  "Google UK English Female",
  "Google UK English Male",
  "Google US English",
  "Google español de Estados Unidos",
  "Google español",
  "Google français",
  "Google italiano",
  "Google polski",
  "Google português do Brasil",
  "Google русский",
  "Google हिन्दी",
  "Google 國語（臺灣）",
  "Google 日本語",
  "Google 한국의",
  "Google\u00a0普通话（中国大陆）",
  "Google\u00a0粤語（香港）"
];

let cachedHasEnUsTts = null;
function hasHostEnUsTts() {
  if (cachedHasEnUsTts !== null) return cachedHasEnUsTts;
  try {
    cachedHasEnUsTts = fs.existsSync("C:\\Windows\\Speech_OneCore\\Engines\\TTS\\en-US");
  } catch {
    cachedHasEnUsTts = false;
  }
  return cachedHasEnUsTts;
}

let cachedBaseTemplates = null;
let cachedCatalog200 = null;

function loadBaseTemplates() {
  if (cachedBaseTemplates) return cachedBaseTemplates;
  const dirs = [
    path.join(__dirname, "fury-personas"),
    path.join(process.resourcesPath || "", "kernel", "fury-personas")
  ];
  const map = {};
  for (const dir of dirs) {
    try {
      if (!dir || !fs.existsSync(dir)) continue;
      const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
      for (const f of files) {
        try {
          const parsed = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
          if (parsed && parsed.id && parsed.os && parsed.gpu) {
            map[parsed.id] = parsed;
          }
        } catch {
        }
      }
      if (Object.keys(map).length > 0) break;
    } catch {
    }
  }
  cachedBaseTemplates = map;
  return map;
}

function loadPersonas() {
  if (cachedCatalog200) return cachedCatalog200;
  const baseMap = loadBaseTemplates();
  if (IS_MAC) {
    const macTemplates = new Map(Object.entries(baseMap));
    const macExpanded = buildMac1000Catalog(macTemplates);
    cachedCatalog200 = macExpanded.length ? macExpanded : Object.values(baseMap);
    return cachedCatalog200;
  }
  if (IS_LINUX) {
    cachedCatalog200 = buildLinux1000Catalog();
    return cachedCatalog200;
  }
  const winBase = {};
  for (const [k, v] of Object.entries(baseMap)) {
    if (String(v?.os?.name || "").toLowerCase() !== "macos") winBase[k] = v;
  }
  const expanded = build1000Catalog(winBase);
  cachedCatalog200 = expanded.length ? expanded : Object.values(winBase);
  return cachedCatalog200;
}

function listPersonaOptions() {
  return loadPersonas().map((p) => ({
    id: p.id,
    label: p.label || `${p.id} · ${p.gpu?.webgl_renderer || ""}`,
    vendor: p.vendor || "windows",
    tier: p.tier || "mid",
    os: `${p.os?.name || "Windows"} ${p.os?.version || "11"}`,
    gpu: p.gpu?.webgl_renderer || "",
    webgpu: p.gpu?.webgpu ? `${p.gpu.webgpu.vendor}/${p.gpu.webgpu.architecture}` : "",
    screen: `${p.screen?.width || 1920}x${p.screen?.height || 1080}@${p.screen?.device_pixel_ratio || 1}`,
    cores: p.cpu?.cores || 8,
    memGb: p.memory_gb || 8
  }));
}

function splitMix64(z) {
  let v = BigInt.asUintN(64, z + 0x9e3779b97f4a7c15n);
  v = BigInt.asUintN(64, (v ^ (v >> 30n)) * 0xbf58476d1ce4e5b9n);
  v = BigInt.asUintN(64, (v ^ (v >> 27n)) * 0x94d049bb133111ebn);
  return BigInt.asUintN(64, v ^ (v >> 31n));
}

function deriveSeed64(rawSeed) {
  const s = String(rawSeed || "matrixdesk");
  let h = 0xcbf29ce484222325n;
  for (let i = 0; i < s.length; i++) {
    h ^= BigInt(s.charCodeAt(i) & 0xff);
    h = BigInt.asUintN(64, h * 0x100000001b3n);
  }
  return splitMix64(h);
}

function subSeed31(seed64, purpose) {
  let h = seed64;
  const bytes = Buffer.from(String(purpose), "utf8");
  for (let i = 0; i < bytes.length; i++) {
    h = splitMix64(h ^ BigInt(bytes[i]));
  }
  const v = Number(splitMix64(h) & 0x7fffffffn);
  return v > 0 ? v : 1;
}

function chromeBrandList(major, versionStr, full) {
  const seed = Number(major) || 158;
  const greaseBrand = `Not${GREASEY_CHARS[seed % GREASEY_CHARS.length]}A${GREASEY_CHARS[(seed + 1) % GREASEY_CHARS.length]}Brand`;
  const gvBase = GREASED_VERSIONS[seed % GREASED_VERSIONS.length];
  const gv = full ? `${gvBase}.0.0.0` : gvBase;
  const listed = [
    `${greaseBrand}/${gv}`,
    `Chromium/${versionStr}`,
    `Google Chrome/${versionStr}`
  ];
  const order = BRAND_ORDERS[seed % BRAND_ORDERS.length];
  const out = ["", "", ""];
  for (let i = 0; i < 3; i++) {
    out[order[i]] = listed[i];
  }
  return out;
}

const WIN_ONLY_FONTS = [
  "Bahnschrift", "Calibri", "Cambria", "Candara", "Consolas", "Constantia",
  "Corbel", "Ebrima", "Gadugi", "Leelawadee UI", "Malgun Gothic",
  "Microsoft JhengHei", "Microsoft YaHei", "MS Gothic", "MV Boli",
  "Nirmala UI", "Segoe UI", "Segoe UI Emoji", "Segoe UI Variable",
  "Sitka", "Sylfaen", "Yu Gothic"
];

function hiddenFontsForPersona(presentFonts, uiLocale = "en-US", personaOsName = "Windows") {
  const lower = new Set((presentFonts || []).map((f) => String(f).toLowerCase()));
  const isMacPersona = String(personaOsName || "").toLowerCase() === "macos";
  const hideCn = !/^zh\b/i.test(String(uiLocale || "en-US"));
  const all = isMacPersona
    ? (hideCn ? [...WIN_ONLY_FONTS, ...CN_HOST_ONLY_FONTS] : [...WIN_ONLY_FONTS])
    : (hideCn ? [...PROBED_FONTS, ...MAC_ONLY_FONTS, ...CN_HOST_ONLY_FONTS] : [...PROBED_FONTS, ...MAC_ONLY_FONTS]);
  const out = [];
  const seen = new Set();
  for (const f of all) {
    if (!lower.has(f.toLowerCase()) && !seen.has(f)) {
      seen.add(f);
      out.push(f);
    }
  }
  out.sort();
  return out;
}

function hiddenFontsForWindows(presentFonts, uiLocale = "en-US") {
  return hiddenFontsForPersona(presentFonts, uiLocale, "Windows");
}

function jsHeapLimit(memoryGb) {
  if (memoryGb <= 2) return 1073741824;
  if (memoryGb <= 4) return 2197815296;
  return 4294705152;
}

// 老环境（升级 1000 套画像池之前已在 fury-core 158 上登录过的账号）沿用原 6 套模板的确定性推导，
// 保证 GPU / CPU / 屏幕三件套零突变；仅新建、重摇指纹（fp.furyCatalog === "v2"）或手动指定画像的环境使用 1000 套池
const LEGACY_SCREENS = [
  { width: 1920, height: 1080, dpr: 1.0 },
  { width: 2560, height: 1440, dpr: 1.0 },
  { width: 1536, height: 864, dpr: 1.25 },
  { width: 1600, height: 900, dpr: 1.0 },
  { width: 1440, height: 900, dpr: 1.0 },
  { width: 1920, height: 1080, dpr: 1.25 }
];

function resolveHardware(fp, seed64) {
  const baseTemplates = loadBaseTemplates();
  const baseList = Object.values(baseTemplates).filter((t) => {
    const isMacTpl = String(t?.os?.name || "").toLowerCase() === "macos";
    return IS_MAC ? isMacTpl : !isMacTpl;
  });
  const catalog = loadPersonas();
  let persona = null;
  let mode = "v2";
  if (fp.furyPersonaId) {
    persona = catalog.find((p) => p.id === fp.furyPersonaId) || baseTemplates[fp.furyPersonaId] || null;
    if (persona) mode = "pinned";
  }
  if (!persona && fp.furyCatalog !== "v2" && baseList.length) {
    mode = "legacy";
    persona = baseList[subSeed31(seed64, "persona") % baseList.length];
  }
  if (!persona) {
    mode = "v2";
    persona = catalog[subSeed31(seed64, "persona200") % catalog.length];
  }
  const cfgCpu = Number(fp.cpu);
  let cores;
  let scr;
  if (mode === "legacy") {
    const pool = [4, 6, 8, 12, 16];
    cores = (fp.cpuMode !== "real" && pool.includes(cfgCpu)) ? cfgCpu : pool[subSeed31(seed64, "cpu") % pool.length];
    scr = LEGACY_SCREENS[subSeed31(seed64, "screen") % LEGACY_SCREENS.length];
  } else {
    const pool = [4, 6, 8, 12, 16, 20, 24];
    cores = (fp.cpuMode === "custom" && pool.includes(cfgCpu)) ? cfgCpu : (persona.cpu?.cores || 8);
    scr = {
      width: persona.screen?.width || 1920,
      height: persona.screen?.height || 1080,
      dpr: persona.screen?.device_pixel_ratio || 1.0
    };
  }
  return { persona, mode, cores, scr };
}

function deriveFuryCoreConfig(env, fp = {}, opts = {}) {
  const personas = loadPersonas();
  if (!personas.length) {
    throw new Error("未找到 fury-personas 硬件画像文件");
  }
  const seedRaw = String(fp.seed || env?.id || env?.shortId || env?.name || "matrixdesk");
  const seed64 = deriveSeed64(seedRaw);
  const hw = resolveHardware(fp, seed64);
  const persona = hw.persona;

  const chromeFull = String(opts.chromeFullVersion || "158.0.8127.89");
  const chromeMajor = Number(String(chromeFull).split(".")[0]) || 158;
  const uaTemplate = persona.os.user_agent_template || "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/{CHROME_MAJOR}.0.0.0 Safari/537.36";
  const ua = uaTemplate.replace("{CHROME_MAJOR}", String(chromeMajor));

  const langs = Array.isArray(opts.languages) && opts.languages.length ? opts.languages : ["en-US", "en"];
  const uiLocale = String(opts.uiLocale || langs[0] || "en-US");
  const timezone = String(opts.timezone || "America/Los_Angeles");

  const cores = hw.cores;

  // Memory: strictly W3C Chrome-compliant <= 8 GB (never 32 GB)
  const memGb = cores <= 4 ? 4 : 8;

  // Screen: use persona's coherent desktop resolution by default, or custom / real monitor
  const useRealScreen = String(fp.screenMode || "").toLowerCase() === "real";
  const isMacPersona = String(persona.os?.name || "").toLowerCase() === "macos";
  const isLinuxPersona = String(persona.os?.name || "").toLowerCase() === "linux";
  const taskbarPx = isMacPersona ? 25 : isLinuxPersona ? 36 : (String(persona.os.ch_platform_version || "").startsWith("10.") ? 40 : 48);
  let scrW = hw.scr.width;
  let scrH = hw.scr.height;
  let scrDpr = hw.scr.dpr;
  if (fp.resolutionMode === "custom" && Number(fp.screenWidth) >= 1024 && Number(fp.screenHeight) >= 640) {
    scrW = Math.round(Number(fp.screenWidth));
    scrH = Math.round(Number(fp.screenHeight));
    scrDpr = Number(fp.dpr) > 0 ? Number(fp.dpr) : (isMacPersona ? 2 : 1.0);
  }
  // 强制与 Chromium 实际 --force-device-scale-factor 对齐，杜绝 1.0 vs 1.25 跨进程 OOPIF iframe（reCAPTCHA 等）20% 裁切与点击偏移
  if (Number(opts.forceDeviceScaleFactor) > 0) {
    scrDpr = Number(opts.forceDeviceScaleFactor);
  }

  const screenCfg = {
    colorDepth: persona.screen?.color_depth || 24,
    chromeHeightDelta: persona.chrome_metrics?.outer_minus_inner_height ?? 87,
    chromeWidthDelta: persona.chrome_metrics?.outer_minus_inner_width ?? 0,
    scrollbarWidth: persona.chrome_metrics?.scrollbar_width ?? (isMacPersona ? 0 : 15)
  };
  if (!useRealScreen) {
    screenCfg.width = scrW;
    screenCfg.height = scrH;
    screenCfg.availWidth = scrW;
    screenCfg.availHeight = scrH - taskbarPx;
    screenCfg.availLeft = 0;
    screenCfg.availTop = 0;
    screenCfg.devicePixelRatio = scrDpr;
  } else {
    screenCfg.size = "real";
  }

  const webglParams = { ...(persona.gpu.webgl_params || {}) };
  webglParams.VENDOR = "WebKit";
  webglParams.RENDERER = "WebKit WebGL";
  webglParams.UNMASKED_VENDOR_WEBGL = persona.gpu.webgl_vendor;
  webglParams.UNMASKED_RENDERER_WEBGL = persona.gpu.webgl_renderer;

  const gpuCfg = {
    webglParams,
    webglExtensions: persona.gpu.webgl_extensions || [],
    noWebgpuAdapter: !persona.gpu.webgpu
  };
  if (Array.isArray(persona.gpu.webgl1_extensions) && persona.gpu.webgl1_extensions.length) {
    gpuCfg.webgl1Extensions = persona.gpu.webgl1_extensions;
  }
  if (Array.isArray(persona.gpu.webgl2_extensions) && persona.gpu.webgl2_extensions.length) {
    gpuCfg.webgl2Extensions = persona.gpu.webgl2_extensions;
  }
  if (persona.gpu.webgpu) {
    gpuCfg.webgpu = {
      vendor: persona.gpu.webgpu.vendor || "",
      architecture: persona.gpu.webgpu.architecture || "",
      device: persona.gpu.webgpu.device || "",
      description: persona.gpu.webgpu.description || "",
      limits: persona.gpu.webgpu.limits || {},
      features: persona.gpu.webgpu.features || []
    };
  }

  const fonts = Array.isArray(persona.fonts) && persona.fonts.length ? persona.fonts : ["Arial", "Segoe UI", "Calibri", "Times New Roman"];

  const config = {
    schema_version: 1,
    navigator: {
      userAgent: ua,
      platform: persona.os.platform || "Win32",
      languages: langs,
      hardwareConcurrency: cores,
      deviceMemory: memGb,
      maxTouchPoints: 0
    },
    clientHints: {
      brands: chromeBrandList(chromeMajor, String(chromeMajor), false),
      fullVersionList: chromeBrandList(chromeMajor, chromeFull, true),
      platform: persona.os.ch_platform || "Windows",
      platformVersion: persona.os.ch_platform_version || "15.0.0",
      architecture: persona.os.ch_architecture || "x86",
      bitness: persona.os.ch_bitness || "64",
      model: "",
      mobile: false,
      wow64: false,
      fullVersion: chromeFull,
      formFactors: ["Desktop"]
    },
    screen: screenCfg,
    gpu: gpuCfg,
    audio: {
      sampleRate: persona.audio?.sample_rate || 48000,
      baseLatency: persona.audio?.base_latency ?? 0.01,
      outputLatency: persona.audio?.output_latency ?? 0.02
    },
    fonts,
    fontsHidden: hiddenFontsForPersona(fonts, uiLocale, persona.os?.name),
    netinfo: {
      effectiveType: "4g",
      downlink: 5.5,
      rtt: 150,
      saveData: false
    },
    locale: {
      timezone,
      locale: uiLocale
    },
    noise: {
      canvasSeed: subSeed31(seed64, "canvas"),
      audioSeed: subSeed31(seed64, "audio"),
      clientRects: "real",
      deviceIdSalt: subSeed31(seed64, "deviceId")
    },
    permissions: {
      notifications: "prompt",
      geolocation: "prompt"
    },
    engine: {
      jsHeapSizeLimit: jsHeapLimit(memGb)
    },
    automation: {
      hideTraces: true
    },
    webrtc: {
      ipHandlingPolicy: opts.needWebrtcGuard === false ? "default" : "disable_non_proxied_udp"
    },
    battery: {
      charging: true,
      level: 1.0,
      chargingTime: 0.0,
      dischargingTime: -1.0
    }
  };

  if (!isMacPersona && !isLinuxPersona && !/^zh\b/i.test(uiLocale) && hasHostEnUsTts()) {
    config.speech = { voices: US_WINDOWS_VOICES };
  }

  if (opts.geo && typeof opts.geo.latitude === "number" && typeof opts.geo.longitude === "number") {
    const { latitude, longitude } = opts.geo;
    if (Number.isFinite(latitude) && Number.isFinite(longitude) && !(latitude === 0 && longitude === 0)) {
      config.geolocation = {
        latitude,
        longitude,
        accuracy: 20000.0
      };
    }
  }

  const availW = useRealScreen ? 1440 : (screenCfg.availWidth || 1920);
  const availH = useRealScreen ? 900 : (screenCfg.availHeight || 1032);
  const winW = Math.min(availW - 60, Math.max(1180, Math.min(1440, Math.round(availW * 0.84))));
  const winH = Math.min(availH - 64, Math.max(hw.mode === "legacy" ? 720 : 660, Math.min(880, Math.round(availH * 0.85))));

  return {
    config,
    meta: {
      catalogMode: hw.mode,
      personaId: persona.id,
      personaLabel: persona.label || persona.id,
      gpuRenderer: persona.gpu.webgl_renderer,
      cores,
      memGb,
      screen: useRealScreen ? "real" : `${scrW}x${scrH}@${scrDpr}`,
      canvasSeed: config.noise.canvasSeed,
      audioSeed: config.noise.audioSeed,
      winW,
      winH
    }
  };
}

module.exports = {
  loadPersonas,
  listPersonaOptions,
  deriveFuryCoreConfig,
  chromeBrandList,
  hiddenFontsForWindows
};
