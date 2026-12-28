"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFile, execFileSync } = require("node:child_process");
const { withPageCdp } = require("./fury-ai-engine.js");

let cachedDownloadsDir = null;
let cachedYtDlp = null;
let cachedFfmpeg = null;

function resolveUserDownloadsDir(fallbackDir = "") {
  if (cachedDownloadsDir && fs.existsSync(cachedDownloadsDir)) return cachedDownloadsDir;
  const candidates = [];
  if (process.platform === "win32") {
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
  }
  candidates.push(
    path.join(os.homedir(), "Downloads"),
    fallbackDir
  );
  for (const c of candidates) {
    if (!c) continue;
    try {
      const root = path.parse(c).root;
      if (root && !fs.existsSync(root)) continue;
      fs.mkdirSync(c, { recursive: true });
      cachedDownloadsDir = c;
      return c;
    } catch {}
  }
  const fb = fallbackDir || path.join(os.tmpdir(), "MatrixDesk_Downloads");
  fs.mkdirSync(fb, { recursive: true });
  return fb;
}

function healProfileDownloadPrefs(prefs, downloadsDir) {
  const dir = downloadsDir || resolveUserDownloadsDir();
  const next = prefs && typeof prefs === "object" ? prefs : {};
  const isDeadPath = (p) => {
    if (!p || typeof p !== "string") return true;
    try {
      return !fs.existsSync(p);
    } catch {
      return true;
    }
  };
  next.download = { ...(next.download || {}) };
  if (isDeadPath(next.download.default_directory)) {
    next.download.default_directory = dir;
  }
  if (typeof next.download.prompt_for_download !== "boolean") {
    next.download.prompt_for_download = false;
  }
  next.savefile = { ...(next.savefile || {}) };
  if (isDeadPath(next.savefile.default_directory)) {
    next.savefile.default_directory = dir;
  }
  if (next.selectfile && isDeadPath(next.selectfile.last_directory)) {
    next.selectfile.last_directory = dir;
  }
  next.profile = { ...(next.profile || {}) };
  next.profile.default_content_setting_values = {
    ...(next.profile.default_content_setting_values || {}),
    automatic_downloads: 1
  };
  return next;
}

function repairAllProfilesDownloadPrefs(profilesRoot, downloadsDir) {
  const dir = downloadsDir || resolveUserDownloadsDir();
  if (!profilesRoot || !fs.existsSync(profilesRoot)) return { scanned: 0, healed: 0, dir };
  let scanned = 0;
  let healed = 0;
  for (const ent of fs.readdirSync(profilesRoot, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    const prefFile = path.join(profilesRoot, ent.name, "Default", "Preferences");
    if (!fs.existsSync(prefFile)) continue;
    scanned += 1;
    try {
      const raw = fs.readFileSync(prefFile, "utf8");
      const before = JSON.parse(raw);
      const oldDl = before?.download?.default_directory;
      const oldSf = before?.savefile?.default_directory;
      const oldSl = before?.selectfile?.last_directory;
      const oldAuto = before?.profile?.default_content_setting_values?.automatic_downloads;
      const after = healProfileDownloadPrefs(before, dir);
      const changed =
        after.download.default_directory !== oldDl ||
        after.savefile.default_directory !== oldSf ||
        (after.selectfile && after.selectfile.last_directory !== oldSl) ||
        after.profile.default_content_setting_values.automatic_downloads !== oldAuto;
      if (changed) {
        fs.writeFileSync(prefFile, JSON.stringify(after), "utf8");
        healed += 1;
      }
    } catch {}
  }
  return { scanned, healed, dir };
}

function findExecutable(names, extraPaths = []) {
  for (const p of extraPaths) {
    if (p && fs.existsSync(p)) return p;
  }
  for (const n of names) {
    try {
      const out = execFileSync("where.exe", [n], { encoding: "utf8", timeout: 3000, windowsHide: true }).trim();
      const first = out.split(/\r?\n/).map((s) => s.trim()).find((s) => s && fs.existsSync(s));
      if (first) return first;
    } catch {}
  }
  return "";
}

function findYtDlp() {
  if (cachedYtDlp && fs.existsSync(cachedYtDlp)) return cachedYtDlp;
  const resBin = process.resourcesPath ? path.join(process.resourcesPath, "bin", "yt-dlp.exe") : "";
  const localTool = path.join(process.cwd(), "tools", "yt-dlp.exe");
  cachedYtDlp = findExecutable(["yt-dlp.exe", "yt-dlp"], [
    resBin,
    localTool
  ]);
  return cachedYtDlp;
}

function findFfmpeg() {
  if (cachedFfmpeg && fs.existsSync(cachedFfmpeg)) return cachedFfmpeg;
  const resBin = process.resourcesPath ? path.join(process.resourcesPath, "bin", "ffmpeg.exe") : "";
  const localTool = path.join(process.cwd(), "tools", "ffmpeg.exe");
  cachedFfmpeg = findExecutable(["ffmpeg.exe", "ffmpeg"], [
    resBin,
    localTool
  ]);
  return cachedFfmpeg;
}

function detectPlatformFolder(url) {
  const s = String(url || "").toLowerCase();
  if (/tiktok\.com/.test(s)) return "tiktok";
  if (/instagram\.com|cdninstagram\.com|fbcdn\.net/.test(s)) return "instagram";
  if (/facebook\.com|fb\.watch/.test(s)) return "facebook";
  if (/x\.com|twitter\.com|twimg\.com/.test(s)) return "x";
  if (/youtube\.com|youtu\.be/.test(s)) return "youtube";
  if (/pinterest\.com|pinimg\.com/.test(s)) return "pinterest";
  if (/xiaohongshu\.com|xhscdn\.com/.test(s)) return "xiaohongshu";
  return "general";
}

function buildProxyUrl(proxy) {
  if (!proxy || !proxy.host || !proxy.port) return "";
  const scheme = proxy.type === "socks5" ? "socks5" : proxy.type === "https" ? "https" : "http";
  const auth = proxy.username ? `${encodeURIComponent(proxy.username)}:${encodeURIComponent(proxy.password || "")}@` : "";
  return `${scheme}://${auth}${proxy.host}:${proxy.port}`;
}

async function exportCookiesToNetscapeFile(cdpPort) {
  if (!cdpPort) return "";
  try {
    const cookies = await withPageCdp(cdpPort, {}, async (cdp) => {
      const r = await cdp.send("Network.getAllCookies", {}, 10000);
      return Array.isArray(r?.cookies) ? r.cookies : [];
    });
    if (!cookies.length) return "";
    const lines = ["# Netscape HTTP Cookie File"];
    for (const c of cookies) {
      if (!c.domain || !c.name) continue;
      const dom = String(c.domain);
      const includeSub = dom.startsWith(".") ? "TRUE" : "FALSE";
      const secure = c.secure ? "TRUE" : "FALSE";
      const exp = typeof c.expires === "number" && c.expires > 0 ? Math.floor(c.expires) : Math.floor(Date.now() / 1000) + 86400 * 30;
      const val = String(c.value ?? "").replace(/[\r\n\t]/g, "");
      lines.push([dom, includeSub, c.path || "/", secure, String(exp), c.name, val].join("\t"));
    }
    const tmpFile = path.join(os.tmpdir(), `md-ytdlp-ck-${process.pid}-${Date.now()}.txt`);
    fs.writeFileSync(tmpFile, lines.join("\n") + "\n", "utf8");
    return tmpFile;
  } catch {
    return "";
  }
}

function runYtDlp({ ytDlpExe, ffmpegExe, url, outDir, proxyUrl, cookiesFile }) {
  fs.mkdirSync(outDir, { recursive: true });
  const args = [
    "--no-playlist",
    "--no-warnings",
    "--restrict-filenames",
    "--windows-filenames",
    "-f", "bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/bv*+ba/b",
    "--merge-output-format", "mp4",
    "--print", "after_move:MD_SAVED_FILE=%(filepath)s",
    "-o", path.join(outDir, "%(uploader,channel,extractor)s_%(id)s.%(ext)s")
  ];
  if (ffmpegExe) args.push("--ffmpeg-location", path.dirname(ffmpegExe));
  if (proxyUrl) args.push("--proxy", proxyUrl);
  if (cookiesFile && fs.existsSync(cookiesFile)) args.push("--cookies", cookiesFile);
  args.push(url);

  return new Promise((resolve) => {
    execFile(ytDlpExe, args, { timeout: 180000, maxBuffer: 8 * 1024 * 1024, windowsHide: true }, (err, stdout, stderr) => {
      const combined = `${stdout || ""}\n${stderr || ""}`;
      const saved = [];
      for (const line of String(stdout || "").split(/\r?\n/)) {
        const m = line.match(/^MD_SAVED_FILE=(.+)$/);
        if (m && m[1] && fs.existsSync(m[1].trim())) {
          saved.push(m[1].trim());
        }
      }
      if (!err && saved.length) {
        resolve({ ok: true, files: saved, log: combined.slice(-600) });
      } else {
        resolve({ ok: false, files: saved, error: (stderr || err?.message || "yt-dlp failed").trim().slice(0, 600) });
      }
    });
  });
}

const SCAN_MEDIA_SCRIPT = `(() => {
  const upgradeImg = (u) => {
    if (!u || typeof u !== 'string') return '';
    if (u.startsWith('data:') || u.startsWith('blob:')) return '';
    try {
      const p = new URL(u, location.href);
      if (p.hostname.includes('pbs.twimg.com') && p.pathname.includes('/media/')) {
        p.searchParams.set('name', 'orig');
        return p.href;
      }
      if (p.hostname.includes('pinimg.com') && /\\/(236x|474x|564x|736x)\\//.test(p.pathname)) {
        p.pathname = p.pathname.replace(/\\/(236x|474x|564x|736x)\\//, '/originals/');
        return p.href;
      }
      return p.href;
    } catch { return ''; }
  };
  const pickBestSrcset = (el) => {
    const ss = el.getAttribute('srcset') || '';
    if (!ss) return el.currentSrc || el.src || '';
    let bestUrl = el.currentSrc || el.src || '';
    let bestW = 0;
    for (const part of ss.split(',')) {
      const tokens = part.trim().split(/\\s+/);
      if (!tokens[0]) continue;
      const w = parseInt(tokens[1] || '0', 10) || 0;
      if (w >= bestW) { bestW = w; bestUrl = tokens[0]; }
    }
    return bestUrl;
  };
  const seenImg = new Set();
  const images = [];
  for (const img of Array.from(document.querySelectorAll('img'))) {
    const r = img.getBoundingClientRect();
    const nw = img.naturalWidth || Math.round(r.width) || 0;
    const nh = img.naturalHeight || Math.round(r.height) || 0;
    if (nw < 240 && nh < 240) continue;
    const alt = (img.alt || '').toLowerCase();
    if (/profile picture|avatar|头像/.test(alt) && nw < 400) continue;
    const raw = pickBestSrcset(img);
    const url = upgradeImg(raw);
    if (!url || seenImg.has(url)) continue;
    seenImg.add(url);
    images.push({ url, w: nw, h: nh, alt: (img.alt || '').slice(0, 60) });
  }
  const ogImg = document.querySelector('meta[property="og:image"]')?.content;
  if (ogImg) {
    const u = upgradeImg(ogImg);
    if (u && !seenImg.has(u)) { seenImg.add(u); images.push({ url: u, w: 0, h: 0, alt: 'og:image' }); }
  }
  const videos = [];
  const seenVid = new Set();
  for (const v of Array.from(document.querySelectorAll('video'))) {
    const src = v.currentSrc || v.src || v.querySelector('source')?.src || '';
    if (src && !seenVid.has(src)) {
      seenVid.add(src);
      videos.push({ url: src, isBlob: src.startsWith('blob:'), w: v.videoWidth || 0, h: v.videoHeight || 0 });
    }
  }
  return { url: location.href, title: document.title, images: images.slice(0, 30), videos: videos.slice(0, 10) };
})()`;

async function scanTabMedia(cdpPort, opts = {}) {
  return withPageCdp(cdpPort, opts, async (cdp) => {
    return cdp.eval(SCAN_MEDIA_SCRIPT, 12000);
  });
}

function extFromMimeOrUrl(mime, url) {
  const m = String(mime || "").toLowerCase();
  if (m.includes("png")) return ".png";
  if (m.includes("webp")) return ".webp";
  if (m.includes("gif")) return ".gif";
  if (m.includes("mp4")) return ".mp4";
  if (m.includes("jpeg") || m.includes("jpg")) return ".jpg";
  const u = String(url || "").split("?")[0].toLowerCase();
  const hit = u.match(/\.(jpg|jpeg|png|webp|gif|mp4|mov)$/);
  return hit ? "." + hit[1] : ".jpg";
}

function extFromMagicBytes(buf, mime, url) {
  if (buf && buf.length >= 12) {
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return ".jpg";
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return ".png";
    if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return ".gif";
    if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return ".webp";
    if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
      const brand = buf.subarray(8, 12).toString("ascii");
      if (/avif|avis/i.test(brand)) return ".avif";
      return ".mp4";
    }
  }
  return extFromMimeOrUrl(mime, url);
}

function isLikelyHtmlError(buf) {
  if (!buf || buf.length < 16) return true;
  const head = buf.subarray(0, 128).toString("utf8").trimStart().toLowerCase();
  return head.startsWith("<!doctype") || head.startsWith("<html") || head.startsWith("<?xml");
}

function downloadSingleImageViaCurl({ imageUrl, proxyUrl, referer, cookiesFile }) {
  return new Promise((resolve) => {
    const tmpOut = path.join(os.tmpdir(), `md-img-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}.bin`);
    const args = [
      "-sS", "-L",
      "--max-time", "30",
      "--connect-timeout", "12",
      "-f",
      "-A", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36",
      "-w", "%{content_type}",
      "-o", tmpOut
    ];
    if (proxyUrl) {
      const curlProxy = proxyUrl.replace(/^socks5:\/\//i, "socks5h://");
      args.push("--proxy", curlProxy);
    }
    if (referer) args.push("-e", referer);
    if (cookiesFile && fs.existsSync(cookiesFile)) args.push("-b", cookiesFile);
    args.push(imageUrl);

    const curlExe = fs.existsSync("C:\\Windows\\System32\\curl.exe") ? "C:\\Windows\\System32\\curl.exe" : "curl";
    execFile(curlExe, args, { timeout: 35000, maxBuffer: 2 * 1024 * 1024, windowsHide: true }, (err, stdout, stderr) => {
      try {
        if (err || !fs.existsSync(tmpOut)) {
          try { if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut); } catch {}
          return resolve({ ok: false, reason: (stderr || err?.message || "curl failed").trim().slice(0, 180) });
        }
        const buf = fs.readFileSync(tmpOut);
        try { fs.unlinkSync(tmpOut); } catch {}
        if (buf.length < 1024 || isLikelyHtmlError(buf)) {
          return resolve({ ok: false, reason: "invalid or non-image response" });
        }
        resolve({ ok: true, buf, mime: String(stdout || "").trim() });
      } catch (e) {
        try { if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut); } catch {}
        resolve({ ok: false, reason: e?.message || "read error" });
      }
    });
  });
}

async function downloadImagesRobust({ mediaUrls, outDir, proxyUrl, referer, cdpPort, urlMatch }) {
  fs.mkdirSync(outDir, { recursive: true });
  const saved = [];
  const failed = [];
  const stamp = new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
  let cookiesFile = "";
  try {
    if (cdpPort) {
      cookiesFile = await exportCookiesToNetscapeFile(cdpPort);
    }
    const cdpFallbackList = [];
    let idx = 0;
    for (const rawUrl of mediaUrls.slice(0, 20)) {
      idx += 1;
      const cr = await downloadSingleImageViaCurl({ imageUrl: rawUrl, proxyUrl, referer, cookiesFile });
      if (cr.ok && cr.buf) {
        const ext = extFromMagicBytes(cr.buf, cr.mime, rawUrl);
        const file = path.join(outDir, `media_${stamp}_${String(idx).padStart(2, "0")}${ext}`);
        fs.writeFileSync(file, cr.buf);
        saved.push({ file, bytes: cr.buf.length, url: rawUrl });
      } else {
        cdpFallbackList.push({ idx, url: rawUrl, curlReason: cr.reason });
      }
    }
    if (cdpFallbackList.length && cdpPort) {
      try {
        const fb = await fetchMediaViaBrowserCdp(cdpPort, cdpFallbackList.map((x) => x.url), outDir, urlMatch);
        saved.push(...fb.saved);
        failed.push(...fb.failed);
      } catch (e) {
        for (const item of cdpFallbackList) failed.push({ url: item.url, reason: item.curlReason || e?.message || "download failed" });
      }
    } else {
      for (const item of cdpFallbackList) failed.push({ url: item.url, reason: item.curlReason || "download failed" });
    }
  } finally {
    if (cookiesFile) {
      try { fs.unlinkSync(cookiesFile); } catch {}
    }
  }
  return { saved, failed };
}

async function fetchMediaViaBrowserCdp(cdpPort, mediaUrls, outDir, urlMatch) {
  fs.mkdirSync(outDir, { recursive: true });
  const saved = [];
  const failed = [];
  await withPageCdp(cdpPort, { urlMatch }, async (cdp) => {
    let idx = 0;
    for (const rawUrl of mediaUrls.slice(0, 20)) {
      idx += 1;
      try {
        const res = await cdp.eval(`(async (u) => {
          try {
            const r = await fetch(u, { credentials: 'include' });
            if (!r.ok) return { ok: false, status: r.status };
            const ct = r.headers.get('content-type') || '';
            const buf = await r.arrayBuffer();
            if (buf.byteLength < 1024) return { ok: false, status: 'too-small' };
            const bytes = new Uint8Array(buf);
            let bin = '';
            const chunk = 0x8000;
            for (let i = 0; i < bytes.length; i += chunk) {
              bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
            }
            return { ok: true, mime: ct, b64: btoa(bin), bytes: buf.byteLength };
          } catch (e) {
            return { ok: false, err: String(e && e.message || e) };
          }
        })(${JSON.stringify(rawUrl)})`, 25000);
        if (res?.ok && res.b64) {
          const ext = extFromMimeOrUrl(res.mime, rawUrl);
          const stamp = new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
          const file = path.join(outDir, `media_${stamp}_${String(idx).padStart(2, "0")}${ext}`);
          fs.writeFileSync(file, Buffer.from(res.b64, "base64"));
          saved.push({ file, bytes: res.bytes, url: rawUrl });
        } else {
          failed.push({ url: rawUrl, reason: res?.err || res?.status || "fetch failed" });
        }
      } catch (e) {
        failed.push({ url: rawUrl, reason: e?.message || "cdp fetch error" });
      }
    }
  });
  return { saved, failed };
}

async function listActiveBrowserTabs(repo, getRuntime) {
  const envs = repo.listEnvs({});
  const out = [];
  for (const env of envs) {
    const rt = getRuntime(env.id);
    if (!rt?.cdpPort) continue;
    try {
      const r = await fetch(`http://127.0.0.1:${rt.cdpPort}/json/list`, { signal: AbortSignal.timeout(1200) });
      if (!r.ok) continue;
      const pages = (await r.json()).filter((t) => t.type === "page" && t.url && !/^about:|chrome:|devtools:|http:\/\/127\.0\.0\.1:\d+\/[0-9a-f]{6,}\.html$/i.test(t.url));
      for (const p of pages) {
        out.push({
          envId: env.id,
          envName: env.name,
          platform: env.platform || "",
          title: (p.title || "").slice(0, 60),
          url: p.url
        });
      }
    } catch {}
  }
  return out;
}

async function findMatchingRunningEnv(url, repo, getRuntime) {
  const tabs = await listActiveBrowserTabs(repo, getRuntime);
  const clean = String(url || "").trim();
  const exact = tabs.find((t) => t.url === clean);
  if (exact) return repo.getEnv(exact.envId);
  try {
    const host = new URL(clean).hostname.replace(/^www\./, "");
    const byHost = tabs.find((t) => {
      try { return new URL(t.url).hostname.replace(/^www\./, "").includes(host); } catch { return false; }
    });
    if (byHost) return repo.getEnv(byHost.envId);
  } catch {}
  return tabs[0] ? repo.getEnv(tabs[0].envId) : null;
}

async function downloadMedia({ url, envId, mode = "auto", repo, getRuntime, outBaseDir, mediaUrls }) {
  const baseDir = path.join(outBaseDir || resolveUserDownloadsDir(), "MatrixDesk_Media");
  fs.mkdirSync(baseDir, { recursive: true });

  let env = envId ? repo.getEnv(envId) : null;
  if (!env && url) {
    env = await findMatchingRunningEnv(url, repo, getRuntime);
  }
  const rt = env ? getRuntime(env.id) : null;
  const proxy = env?.proxyId ? repo.listProxies().find((p) => p.id === env.proxyId) : null;
  let proxyUrl = buildProxyUrl(proxy);
  if (!proxyUrl) {
    proxyUrl = String(process.env.HTTPS_PROXY || process.env.HTTP_PROXY || process.env.ALL_PROXY || "").trim();
  }

  // Mode: direct images list OR grab images from active browser tab
  if (mode === "images" || (Array.isArray(mediaUrls) && mediaUrls.length)) {
    let targets = Array.isArray(mediaUrls) && mediaUrls.length ? mediaUrls : [];
    let pageReferer = url || "";
    if (!targets.length) {
      if (!rt?.cdpPort) {
        throw new Error("抓取网页高清原图需要对应环境浏览器处于运行状态（且未开启无 CDP 模式）");
      }
      let hostFilter;
      try { hostFilter = url ? new URL(url).hostname : undefined; } catch {}
      const scanned = await scanTabMedia(rt.cdpPort, { urlMatch: hostFilter });
      targets = (scanned.images || []).map((x) => x.url);
      if (scanned.url) pageReferer = scanned.url;
    }
    if (!targets.length) throw new Error("当前页面未检测到可下载的高清图片（请确保图片已加载出来）");
    const imgDir = path.join(baseDir, "images");
    let hostMatch;
    try { hostMatch = pageReferer ? new URL(pageReferer).hostname : undefined; } catch {}
    const r = await downloadImagesRobust({
      mediaUrls: targets,
      outDir: imgDir,
      proxyUrl,
      referer: pageReferer,
      cdpPort: rt?.cdpPort || 0,
      urlMatch: hostMatch
    });
    if (!r.saved.length) throw new Error("图片下载失败：" + (r.failed[0]?.reason || "未知原因"));
    return {
      ok: true,
      kind: "images",
      dir: imgDir,
      count: r.saved.length,
      files: r.saved.map((x) => x.file),
      envName: env?.name || ""
    };
  }

  const targetUrl = String(url || "").trim();
  if (!targetUrl) throw new Error("请提供要下载的视频或图片页面链接");

  // Direct image URL?
  if (/\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(targetUrl) || /pbs\.twimg\.com\/media\//i.test(targetUrl)) {
    const imgDir = path.join(baseDir, "images");
    const r = await downloadImagesRobust({
      mediaUrls: [targetUrl],
      outDir: imgDir,
      proxyUrl,
      referer: targetUrl,
      cdpPort: rt?.cdpPort || 0
    });
    if (r.saved.length) {
      return { ok: true, kind: "images", dir: imgDir, count: r.saved.length, files: r.saved.map((x) => x.file), envName: env?.name || "" };
    }
  }

  const ytDlpExe = findYtDlp();
  if (!ytDlpExe) {
    throw new Error("未找到 yt-dlp.exe（请将其放入 App/resources/bin/yt-dlp.exe 或加入系统 PATH）");
  }
  const ffmpegExe = findFfmpeg();
  const platDir = path.join(baseDir, detectPlatformFolder(targetUrl));
  let cookiesFile = "";
  try {
    if (rt?.cdpPort) {
      cookiesFile = await exportCookiesToNetscapeFile(rt.cdpPort);
    }
    const yr = await runYtDlp({ ytDlpExe, ffmpegExe, url: targetUrl, outDir: platDir, proxyUrl, cookiesFile });
    if (yr.ok && yr.files.length) {
      return {
        ok: true,
        kind: "video",
        dir: platDir,
        count: yr.files.length,
        files: yr.files,
        envName: env?.name || ""
      };
    }
    // Auto fallback to page HD images if yt-dlp says there is no video (e.g. IG photo/carousel or X photo post)
    if (mode === "auto" && rt?.cdpPort && /no video|unsupported url|no formats/i.test(yr.error || "")) {
      const scanned = await scanTabMedia(rt.cdpPort);
      const imgs = (scanned.images || []).map((x) => x.url);
      if (imgs.length) {
        const imgDir = path.join(baseDir, "images");
        const r = await downloadImagesRobust({
          mediaUrls: imgs,
          outDir: imgDir,
          proxyUrl,
          referer: scanned.url || targetUrl,
          cdpPort: rt.cdpPort
        });
        if (r.saved.length) {
          return {
            ok: true,
            kind: "images",
            dir: imgDir,
            count: r.saved.length,
            files: r.saved.map((x) => x.file),
            envName: env?.name || "",
            note: "该帖子为图文/图片帖，已自动切换抓取全部高清原图"
          };
        }
      }
    }
    throw new Error("下载失败：" + (yr.error || "该链接暂无法解析"));
  } finally {
    if (cookiesFile) {
      try { fs.unlinkSync(cookiesFile); } catch {}
    }
  }
}

function syncMediaExtensionConfig(extDir, apiUrl, token) {
  try {
    if (!extDir || !fs.existsSync(extDir)) return false;
    fs.writeFileSync(
      path.join(extDir, "config.json"),
      JSON.stringify({ apiUrl, token, updatedAt: new Date().toISOString() }, null, 2),
      "utf8"
    );
    return true;
  } catch {
    return false;
  }
}

module.exports = {
  resolveUserDownloadsDir,
  healProfileDownloadPrefs,
  repairAllProfilesDownloadPrefs,
  findYtDlp,
  findFfmpeg,
  scanTabMedia,
  listActiveBrowserTabs,
  downloadMedia,
  syncMediaExtensionConfig
};
