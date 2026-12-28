"use strict";

const MENU_SAVE_IMG = "md_save_hd_image";
const MENU_SAVE_ALL_IMGS = "md_save_all_hd_images";
const MENU_SAVE_VIDEO = "md_save_video_ytdlp";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_SAVE_IMG,
      title: "MatrixDesk · 保存高清原图（穿透遮罩）",
      contexts: ["all"]
    });
    chrome.contextMenus.create({
      id: MENU_SAVE_ALL_IMGS,
      title: "MatrixDesk · 批量保存本页全部高清图",
      contexts: ["all"]
    });
    chrome.contextMenus.create({
      id: MENU_SAVE_VIDEO,
      title: "MatrixDesk · 无水印下载当前页视频",
      contexts: ["all"]
    });
  });
});

async function readLocalConfig() {
  try {
    const r = await fetch(chrome.runtime.getURL("config.json"));
    if (r.ok) return await r.json();
  } catch {}
  return { apiUrl: "http://127.0.0.1:42223", token: "" };
}

function flashBadge(text, color) {
  chrome.action.setBadgeBackgroundColor({ color });
  chrome.action.setBadgeText({ text });
  setTimeout(() => chrome.action.setBadgeText({ text: "" }), 4000);
}

// Injected ON-DEMAND only when user explicitly clicks menu/button (ZERO passive footprint!)
function extractImagesInPage(allMode, hintSrc) {
  const upgrade = (u) => {
    if (!u || typeof u !== "string" || u.startsWith("data:") || u.startsWith("blob:")) return "";
    try {
      const p = new URL(u, location.href);
      if (p.hostname.includes("pbs.twimg.com") && p.pathname.includes("/media/")) {
        p.searchParams.set("name", "orig");
        return p.href;
      }
      if (p.hostname.includes("pinimg.com") && /\/(236x|474x|564x|736x)\//.test(p.pathname)) {
        p.pathname = p.pathname.replace(/\/(236x|474x|564x|736x)\//, "/originals/");
        return p.href;
      }
      return p.href;
    } catch { return ""; }
  };
  const bestSrc = (el) => {
    const ss = el.getAttribute("srcset") || "";
    if (!ss) return el.currentSrc || el.src || "";
    let best = el.currentSrc || el.src || "";
    let maxW = 0;
    for (const part of ss.split(",")) {
      const tok = part.trim().split(/\s+/);
      if (!tok[0]) continue;
      const w = parseInt(tok[1] || "0", 10) || 0;
      if (w >= maxW) { maxW = w; best = tok[0]; }
    }
    return best;
  };
  const seen = new Set();
  const list = [];
  if (hintSrc) {
    const u = upgrade(hintSrc);
    if (u) { seen.add(u); list.push({ url: u, area: 99999999 }); }
  }
  const vh = window.innerHeight || 900;
  for (const img of Array.from(document.querySelectorAll("img"))) {
    const r = img.getBoundingClientRect();
    const nw = img.naturalWidth || Math.round(r.width) || 0;
    const nh = img.naturalHeight || Math.round(r.height) || 0;
    if (nw < 240 && nh < 240) continue;
    const alt = (img.alt || "").toLowerCase();
    if (/profile picture|avatar|头像/.test(alt) && nw < 400) continue;
    const u = upgrade(bestSrc(img));
    if (!u || seen.has(u)) continue;
    seen.add(u);
    const inView = r.bottom > 0 && r.top < vh && r.width > 80 && r.height > 80;
    list.push({ url: u, area: nw * nh + (inView ? 5000000 : 0) });
  }
  list.sort((a, b) => b.area - a.area);
  return allMode ? list.slice(0, 15).map((x) => x.url) : list.slice(0, 1).map((x) => x.url);
}

function guessFilename(url, idx) {
  const stamp = new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
  let ext = ".jpg";
  try {
    const p = new URL(url);
    const fmt = p.searchParams.get("format");
    if (fmt && /^(jpg|jpeg|png|webp|gif)$/i.test(fmt)) ext = "." + fmt.toLowerCase();
    else {
      const m = p.pathname.toLowerCase().match(/\.(jpg|jpeg|png|webp|gif|mp4)$/);
      if (m) ext = "." + m[1];
    }
  } catch {}
  return `MatrixDesk_Media/img_${stamp}_${String(idx).padStart(2, "0")}${ext}`;
}

async function saveImagesFromTab(tabId, allMode, hintSrc) {
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    func: extractImagesInPage,
    args: [Boolean(allMode), hintSrc || ""]
  });
  const urls = results?.[0]?.result || [];
  if (!urls.length) {
    flashBadge("0", "#dc2626");
    return { ok: false, message: "当前页面未检测到高清图片（请滚动让图片加载出来）" };
  }
  let okCount = 0;
  for (let i = 0; i < urls.length; i++) {
    try {
      await chrome.downloads.download({
        url: urls[i],
        filename: guessFilename(urls[i], i + 1),
        conflictAction: "uniquify",
        saveAs: false
      });
      okCount += 1;
    } catch {}
  }
  flashBadge(String(okCount), okCount ? "#16a34a" : "#dc2626");
  return { ok: okCount > 0, count: okCount, message: okCount ? `已保存 ${okCount} 张高清原图到 Downloads/MatrixDesk_Media` : "下载触发失败" };
}

async function downloadVideoViaMatrixDesk(tabUrl, mode = "video") {
  flashBadge("...", "#2563eb");
  const cfg = await readLocalConfig();
  if (!cfg.token) {
    flashBadge("ERR", "#dc2626");
    return { ok: false, message: "未读取到本地 MatrixDesk 密钥，请先重启一次矩阵工作台" };
  }
  try {
    const r = await fetch(`${cfg.apiUrl}/api/v1/media/download`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${cfg.token}`
      },
      body: JSON.stringify({ url: tabUrl, mode })
    });
    const j = await r.json();
    if (r.ok && j?.code === 200 && j?.data?.ok) {
      flashBadge("OK", "#16a34a");
      return { ok: true, data: j.data, message: `下载完成 (${j.data.count} 个文件) -> ${j.data.dir}` };
    }
    flashBadge("ERR", "#dc2626");
    return { ok: false, message: j?.message || "视频解析下载失败" };
  } catch (e) {
    flashBadge("ERR", "#dc2626");
    return { ok: false, message: "无法连接本地 MatrixDesk：" + (e?.message || e) };
  }
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab?.id) return;
  if (info.menuItemId === MENU_SAVE_IMG) {
    await saveImagesFromTab(tab.id, false, info.srcUrl || "");
  } else if (info.menuItemId === MENU_SAVE_ALL_IMGS) {
    await saveImagesFromTab(tab.id, true, info.srcUrl || "");
  } else if (info.menuItemId === MENU_SAVE_VIDEO) {
    await downloadVideoViaMatrixDesk(info.linkUrl || tab.url, "auto");
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return sendResponse({ ok: false, message: "未找到当前标签页" });
    if (msg?.action === "save_video") {
      return sendResponse(await downloadVideoViaMatrixDesk(tab.url, "auto"));
    }
    if (msg?.action === "save_images") {
      return sendResponse(await saveImagesFromTab(tab.id, true, ""));
    }
    if (msg?.action === "open_dir") {
      const cfg = await readLocalConfig();
      try {
        await fetch(`${cfg.apiUrl}/api/v1/media/open-dir`, {
          method: "POST",
          headers: { "Authorization": `Bearer ${cfg.token}` }
        });
        return sendResponse({ ok: true, message: "已打开下载文件夹" });
      } catch (e) {
        return sendResponse({ ok: false, message: e?.message || "打开失败" });
      }
    }
    sendResponse({ ok: false, message: "未知操作" });
  })();
  return true;
});
