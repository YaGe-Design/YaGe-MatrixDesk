"use strict";

const fs = require("node:fs");
const path = require("node:path");

/**
 * MatrixDesk AI-Native Semantic Browser Engine (Pure Lazy-Attach Native CDP).
 *
 * Key advantages over traditional RPA / Playwright-always-on commercial browsers:
 * 1. Zero persistent CDP/Playwright bindings: connects on demand via raw WebSocket
 *    only while an action/workflow runs, and detaches immediately on completion.
 * 2. Zero brittle CSS selectors: uses live semantic accessibility snapshots
 *    (ARIA role, accessible name, text, bounding box) to resolve interactive refs
 *    ([e1], [e2], ...) or natural-language targets ("Post", "Like", "Caption").
 * 3. Humanized input synthesis: cubic Bezier mouse trajectories, realistic keystroke
 *    cadence (45-135ms + jitter), smooth multi-step wheel scrolling, natural read dwell.
 * 4. Works BOTH offline (adaptive semantic workflows: warmup / batch publish / scrape)
 *    AND with any OpenAI-compatible LLM endpoint for free-form natural-language goals.
 */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// Ephemeral in-memory ref cache per envId (never injected into page window!)
const refCache = new Map();

class RawCdp {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.handlers = [];
    this.ready = new Promise((res, rej) => {
      this.ws.onopen = res;
      this.ws.onerror = rej;
    });
    this.ws.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.id && this.pending.has(msg.id)) {
        const { res, rej } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
        else res(msg.result);
      } else {
        for (const fn of this.handlers) {
          try { fn(msg); } catch {}
        }
      }
    };
  }
  on(fn) { this.handlers.push(fn); }
  async send(method, params = {}, timeoutMs = 15000) {
    await this.ready;
    const id = ++this.id;
    return new Promise((res, rej) => {
      const t = setTimeout(() => {
        this.pending.delete(id);
        rej(new Error("CDP timeout: " + method));
      }, timeoutMs);
      this.pending.set(id, {
        res: (v) => { clearTimeout(t); res(v); },
        rej: (e) => { clearTimeout(t); rej(e); }
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression, timeoutMs = 15000) {
    const r = await this.send("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true
    }, timeoutMs);
    if (r?.exceptionDetails) {
      throw new Error(r.exceptionDetails.text || r.exceptionDetails.exception?.description || "Runtime.evaluate error");
    }
    return r?.result?.value;
  }
  close() {
    try { this.ws.close(); } catch {}
  }
}

function isHelperUrl(u) {
  const s = String(u || "");
  return !s || s === "about:blank" || s.startsWith("chrome://") || s.startsWith("devtools://") || s.startsWith("chrome-extension://") || /^http:\/\/127\.0\.0\.1:\d+\/[0-9a-f]{6,}\.html$/i.test(s);
}

async function pickActivePage(cdpPort, preferredUrlMatch) {
  const res = await fetch(`http://127.0.0.1:${cdpPort}/json/list`, { signal: AbortSignal.timeout(4000) });
  if (!res.ok) throw new Error("无法连接浏览器调试端口 " + cdpPort);
  const targets = (await res.json()).filter((t) => t.type === "page" && t.webSocketDebuggerUrl);
  if (!targets.length) throw new Error("浏览器中没有可用标签页");
  if (preferredUrlMatch) {
    const re = new RegExp(preferredUrlMatch, "i");
    const hit = targets.find((t) => re.test(t.url || ""));
    if (hit) return hit;
  }
  const real = targets.find((t) => !isHelperUrl(t.url));
  return real || targets[0];
}

async function withPageCdp(cdpPort, opts, fn) {
  const target = await pickActivePage(cdpPort, opts?.urlMatch);
  const cdp = new RawCdp(target.webSocketDebuggerUrl);
  await cdp.ready;
  try {
    return await fn(cdp, target);
  } finally {
    cdp.close();
  }
}

// ============================================================================
// 1. Semantic Accessibility Snapshot (LLM-friendly numbered refs: e1, e2, ...)
// ============================================================================
const SNAPSHOT_SCRIPT = `((maxEls) => {
  const isVis = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const st = getComputedStyle(el);
    if (st.visibility === 'hidden' || st.display === 'none' || Number(st.opacity) === 0) return false;
    return true;
  };
  const labelOf = (el) => {
    const aria = el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('placeholder') || el.getAttribute('alt') || '';
    if (aria.trim()) return aria.trim().slice(0, 90);
    const txt = (el.innerText || el.textContent || el.value || '').replace(/\\s+/g, ' ').trim();
    if (txt) return txt.slice(0, 90);
    const innerAria = el.querySelector?.('[aria-label],[alt],[title]');
    if (innerAria) {
      const v = innerAria.getAttribute('aria-label') || innerAria.getAttribute('alt') || innerAria.getAttribute('title') || '';
      if (v.trim()) return v.trim().slice(0, 90);
    }
    const e2e = el.getAttribute('data-e2e') || el.getAttribute('name') || '';
    return e2e.trim().slice(0, 90);
  };
  const roleOf = (el) => {
    const r = el.getAttribute('role');
    if (r) return r;
    const tag = el.tagName.toLowerCase();
    if (tag === 'a') return 'link';
    if (tag === 'button') return 'button';
    if (tag === 'textarea') return 'textbox';
    if (tag === 'select') return 'combobox';
    if (tag === 'input') {
      const t = (el.getAttribute('type') || 'text').toLowerCase();
      if (t === 'file') return 'file_input';
      if (t === 'checkbox') return 'checkbox';
      if (t === 'radio') return 'radio';
      if (t === 'submit' || t === 'button') return 'button';
      return 'textbox';
    }
    if (el.isContentEditable) return 'textbox';
    return tag;
  };
  const sel = 'a[href],button,input,textarea,select,[role="button"],[role="link"],[role="textbox"],[role="combobox"],[role="tab"],[role="menuitem"],[contenteditable="true"]';
  const nodes = Array.from(document.querySelectorAll(sel));
  const out = [];
  const seen = new Set();
  for (const el of nodes) {
    const tag = el.tagName.toLowerCase();
    const isFile = tag === 'input' && (el.getAttribute('type') || '').toLowerCase() === 'file';
    if (!isFile && !isVis(el)) continue;
    const r = el.getBoundingClientRect();
    if (!isFile && (r.bottom < -50 || r.top > window.innerHeight + 400)) continue;
    const role = roleOf(el);
    const name = labelOf(el);
    if (!isFile && !name && role !== 'textbox' && role !== 'combobox') continue;
    const key = role + '|' + name + '|' + Math.round(r.left / 8) + '|' + Math.round(r.top / 8);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      ref: 'e' + (out.length + 1),
      role,
      name,
      tag,
      type: el.getAttribute('type') || '',
      e2e: el.getAttribute('data-e2e') || '',
      disabled: Boolean(el.disabled || el.getAttribute('aria-disabled') === 'true'),
      inView: r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= window.innerWidth,
      x: Math.round(r.left + r.width / 2),
      y: Math.round(r.top + r.height / 2),
      w: Math.round(r.width),
      h: Math.round(r.height)
    });
    if (out.length >= maxEls) break;
  }
  const bodyText = (document.body?.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 1800);
  return {
    url: location.href,
    title: document.title,
    viewport: { w: window.innerWidth, h: window.innerHeight, scrollY: Math.round(window.scrollY) },
    elementCount: out.length,
    elements: out,
    textSummary: bodyText
  };
})`;

async function getSemanticSnapshot(cdpPort, envId, opts = {}) {
  const maxElements = Math.max(10, Math.min(Number(opts.maxElements) || 60, 150));
  const waitReadyMs = Math.max(0, Math.min(Number(opts.waitReadyMs ?? 6000), 15000));
  return withPageCdp(cdpPort, opts, async (cdp) => {
    const deadline = Date.now() + waitReadyMs;
    let snap = await cdp.eval(`(${SNAPSHOT_SCRIPT})(${maxElements})`);
    // Auto-wait briefly if SPA is still hydrating over residential proxy
    while (!snap?.elements?.length && Date.now() < deadline) {
      await sleep(1000);
      snap = await cdp.eval(`(${SNAPSHOT_SCRIPT})(${maxElements})`);
    }
    const byRef = new Map();
    for (const el of (snap.elements || [])) byRef.set(el.ref, el);
    refCache.set(String(envId), { at: Date.now(), url: snap.url, byRef, elements: snap.elements || [] });
    return snap;
  });
}

// ============================================================================
// 2. Humanized Input Primitives (Bezier Mouse, Cadence Typing, Smooth Wheel)
// ============================================================================
async function humanMove(cdp, fromX, fromY, toX, toY) {
  const steps = randInt(10, 20);
  const cx1 = fromX + (toX - fromX) * rand(0.2, 0.45) + rand(-35, 35);
  const cy1 = fromY + (toY - fromY) * rand(0.15, 0.45) + rand(-35, 35);
  const cx2 = fromX + (toX - fromX) * rand(0.55, 0.85) + rand(-25, 25);
  const cy2 = fromY + (toY - fromY) * rand(0.55, 0.85) + rand(-25, 25);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const x = mt * mt * mt * fromX + 3 * mt * mt * t * cx1 + 3 * mt * t * t * cx2 + t * t * t * toX;
    const y = mt * mt * mt * fromY + 3 * mt * mt * t * cy1 + 3 * mt * t * t * cy2 + t * t * t * toY;
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: Math.round(x), y: Math.round(y) });
    await sleep(randInt(7, 18));
  }
}

async function humanClickPoint(cdp, x, y) {
  const startX = Math.max(20, x + rand(-180, 180));
  const startY = Math.max(20, y + rand(-140, 140));
  const tx = Math.round(x + rand(-2, 2));
  const ty = Math.round(y + rand(-2, 2));
  await humanMove(cdp, startX, startY, tx, ty);
  await sleep(randInt(40, 110));
  await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: tx, y: ty, button: "left", clickCount: 1 });
  await sleep(randInt(45, 115));
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: tx, y: ty, button: "left", clickCount: 1 });
}

async function humanType(cdp, text) {
  const s = String(text || "");
  for (const ch of s) {
    if (ch === "\n") {
      await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
      await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
      await sleep(randInt(90, 220));
    } else {
      await cdp.send("Input.insertText", { text: ch });
      await sleep(ch === " " ? randInt(70, 165) : randInt(38, 120));
    }
  }
}

async function humanWheel(cdp, deltaY = 600) {
  const total = Number(deltaY) || 600;
  const chunks = randInt(4, 8);
  const per = total / chunks;
  const px = randInt(380, 820);
  const py = randInt(260, 560);
  try {
    for (let i = 0; i < chunks; i++) {
      await cdp.send("Input.dispatchMouseEvent", {
        type: "mouseWheel",
        x: px,
        y: py,
        deltaX: 0,
        deltaY: Math.round(per * rand(0.8, 1.25))
      }, 6000);
      await sleep(randInt(35, 95));
    }
  } catch {
    // Fallback if heavy SPA main thread / compositor temporarily stalls wheel ack
    await cdp.eval(`window.scrollBy({ top: ${Math.round(total)}, behavior: 'smooth' })`).catch(() => {});
  }
}

async function resolveElementInPage(cdp, envId, action) {
  // 1. Direct ref from latest semantic snapshot
  if (action.ref) {
    const cached = refCache.get(String(envId));
    const item = cached?.byRef?.get(String(action.ref));
    if (item) return item;
  }
  // 2. Semantic target matching (role / accessible name / visible text / data-e2e)
  const target = String(action.target || action.text || "").trim();
  const roleFilter = String(action.role || "").trim().toLowerCase();
  const snap = await cdp.eval(`(${SNAPSHOT_SCRIPT})(100)`);
  const byRef = new Map();
  for (const el of (snap.elements || [])) byRef.set(el.ref, el);
  refCache.set(String(envId), { at: Date.now(), url: snap.url, byRef, elements: snap.elements || [] });
  if (action.ref && byRef.has(String(action.ref))) return byRef.get(String(action.ref));
  if (!target && roleFilter) {
    return (snap.elements || []).find((e) => !e.disabled && e.role.toLowerCase() === roleFilter) || null;
  }
  const needle = target.toLowerCase();
  const candidates = (snap.elements || []).filter((e) => {
    if (e.disabled) return false;
    if (roleFilter && e.role.toLowerCase() !== roleFilter) return false;
    const nm = (e.name || "").toLowerCase();
    const e2e = (e.e2e || "").toLowerCase();
    return nm === needle || nm.includes(needle) || (e2e && e2e.includes(needle));
  });
  candidates.sort((a, b) => {
    const ae = (a.name || "").toLowerCase() === needle ? 0 : 1;
    const be = (b.name || "").toLowerCase() === needle ? 0 : 1;
    return ae - be || (a.inView ? 0 : 1) - (b.inView ? 0 : 1);
  });
  return candidates[0] || null;
}

async function executeHumanAction(cdpPort, envId, action = {}) {
  const kind = String(action.type || action.action || "").toLowerCase();
  if (!kind) throw new Error("缺少 action.type");
  return withPageCdp(cdpPort, action, async (cdp) => {
    if (kind === "navigate" || kind === "open") {
      if (!action.url) throw new Error("navigate 需要 url");
      await cdp.send("Page.enable");
      await cdp.send("Page.navigate", { url: String(action.url) }, 20000);
      await sleep(Number(action.waitMs) || 3500);
      return { ok: true, action: kind, url: await cdp.eval("location.href") };
    }
    if (kind === "wait") {
      const ms = Math.max(100, Math.min(Number(action.ms) || 1500, 60000));
      await sleep(ms);
      return { ok: true, action: kind, waitedMs: ms };
    }
    if (kind === "scroll") {
      await humanWheel(cdp, Number(action.deltaY ?? action.y) || 650);
      return { ok: true, action: kind };
    }
    if (kind === "press") {
      const key = String(action.key || "Enter");
      const keyMap = { Enter: 13, Escape: 27, Tab: 9, Backspace: 8, ArrowDown: 40, ArrowUp: 38, Space: 32 };
      const vk = keyMap[key] || 0;
      await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key, code: key === "Space" ? "Space" : key, windowsVirtualKeyCode: vk });
      await sleep(randInt(30, 70));
      await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key, code: key === "Space" ? "Space" : key, windowsVirtualKeyCode: vk });
      return { ok: true, action: kind, key };
    }
    if (kind === "screenshot") {
      const shot = await cdp.send("Page.captureScreenshot", { format: "png" }, 15000);
      return { ok: true, action: kind, mimeType: "image/png", dataBase64: shot.data };
    }
    if (kind === "click") {
      let x = Number(action.x);
      let y = Number(action.y);
      let matched = null;
      if (!(Number.isFinite(x) && Number.isFinite(y) && x > 0 && y > 0)) {
        matched = await resolveElementInPage(cdp, envId, action);
        if (!matched) throw new Error(`未找到可点击目标：${action.ref || action.target || action.role}`);
        x = matched.x;
        y = matched.y;
      }
      await humanClickPoint(cdp, x, y);
      await sleep(Number(action.afterMs) || randInt(300, 700));
      return { ok: true, action: kind, x, y, matched: matched ? { ref: matched.ref, role: matched.role, name: matched.name } : null };
    }
    if (kind === "type") {
      const text = String(action.text || "");
      let matched = null;
      if (action.ref || action.target || action.role) {
        matched = await resolveElementInPage(cdp, envId, { ...action, role: action.role || "textbox" });
        if (!matched) throw new Error(`未找到输入框：${action.ref || action.target}`);
        await humanClickPoint(cdp, matched.x, matched.y);
        await sleep(randInt(180, 360));
      }
      if (action.clear) {
        await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", modifiers: 2, key: "a", code: "KeyA", windowsVirtualKeyCode: 65 });
        await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", modifiers: 2, key: "a", code: "KeyA", windowsVirtualKeyCode: 65 });
        await sleep(120);
        await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
        await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
        await sleep(180);
      }
      await humanType(cdp, text);
      if (action.submit) {
        await sleep(randInt(200, 450));
        await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
        await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
      }
      return { ok: true, action: kind, length: text.length, matched: matched ? { ref: matched.ref, name: matched.name } : null };
    }
    if (kind === "upload") {
      const files = Array.isArray(action.files) ? action.files : (action.file ? [action.file] : []);
      if (!files.length) throw new Error("upload 需要 file 或 files 路径");
      for (const f of files) {
        if (!fs.existsSync(f)) throw new Error("待上传文件不存在: " + f);
      }
      await cdp.send("DOM.enable");
      const doc = await cdp.send("DOM.getDocument", { depth: -1, pierce: true });
      const sel = String(action.selector || 'input[type="file"]');
      const q = await cdp.send("DOM.querySelector", { nodeId: doc.root.nodeId, selector: sel });
      if (!q?.nodeId) throw new Error("页面未找到文件上传控件: " + sel);
      await cdp.send("DOM.setFileInputFiles", { nodeId: q.nodeId, files });
      return { ok: true, action: kind, files };
    }
    if (kind === "extract") {
      const data = await cdp.eval(`(() => {
        const links = Array.from(document.querySelectorAll('a[href]'))
          .map(a => ({ text: (a.innerText || a.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim().slice(0, 120), href: a.href }))
          .filter(x => x.href && !x.href.startsWith('javascript:'))
          .slice(0, 80);
        const videos = links.filter(x => /\\/video\\/|\\/reel\\/|\\/reels\\/|\\/status\\//i.test(x.href)).slice(0, 30);
        const headings = Array.from(document.querySelectorAll('h1,h2,h3')).map(h => (h.innerText || '').trim()).filter(Boolean).slice(0, 20);
        return {
          url: location.href,
          title: document.title,
          extractedAt: new Date().toISOString(),
          headings,
          videoLinks: videos,
          textSample: (document.body?.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 3000)
        };
      })()`);
      return { ok: true, action: kind, data };
    }
    throw new Error("不支持的语义动作: " + kind);
  });
}

// ============================================================================
// 3. Built-in AI-Native Adaptive Workflows
// ============================================================================

async function runAdaptiveWarmup(cdpPort, envId, params = {}) {
  const platformUrl = String(params.url || "https://www.tiktok.com/");
  const rounds = Math.max(1, Math.min(Number(params.rounds) || 8, 60));
  const likeProb = Math.max(0, Math.min(Number(params.likeProb ?? 0.2), 1));
  const dwellMinMs = Math.max(1500, Number(params.dwellMinMs) || 3500);
  const dwellMaxMs = Math.max(dwellMinMs + 1000, Number(params.dwellMaxMs) || 9500);

  let liked = 0;
  let scrolled = 0;
  await withPageCdp(cdpPort, {}, async (cdp) => {
    await cdp.send("Page.enable");
    const curUrl = await cdp.eval("location.href").catch(() => "");
    if (!curUrl || isHelperUrl(curUrl) || (params.navigateFirst && !curUrl.includes(new URL(platformUrl).hostname))) {
      await cdp.send("Page.navigate", { url: platformUrl }, 20000);
      await sleep(randInt(4000, 6500));
    }
    for (let i = 0; i < rounds; i++) {
      // Natural watch/read dwell
      await sleep(randInt(dwellMinMs, dwellMaxMs));
      // Probabilistic semantic like (ARIA-based across TikTok / IG / FB / X — zero brittle CSS class!)
      if (Math.random() < likeProb) {
        const likePos = await cdp.eval(`(() => {
          const btns = Array.from(document.querySelectorAll('button,[role="button"]'));
          for (const b of btns) {
            const r = b.getBoundingClientRect();
            if (r.width < 12 || r.height < 12 || r.top < 40 || r.bottom > window.innerHeight - 20) continue;
            const aria = (b.getAttribute('aria-label') || b.getAttribute('data-e2e') || '').toLowerCase();
            const pressed = b.getAttribute('aria-pressed') === 'true';
            if (!pressed && (/^like\\b|like video|like-icon|赞|点赞/.test(aria) || aria.includes('browse-like'))) {
              return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
            }
          }
          return null;
        })()`).catch(() => null);
        if (likePos) {
          await humanClickPoint(cdp, likePos.x, likePos.y);
          liked++;
          await sleep(randInt(600, 1400));
        }
      }
      // Natural feed advance (wheel scroll or ArrowDown on TikTok)
      const isTk = /tiktok\.com/i.test(await cdp.eval("location.href").catch(() => ""));
      if (isTk && Math.random() < 0.65) {
        await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowDown", code: "ArrowDown", windowsVirtualKeyCode: 40 });
        await sleep(randInt(40, 80));
        await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowDown", code: "ArrowDown", windowsVirtualKeyCode: 40 });
      } else {
        await humanWheel(cdp, randInt(480, 920));
      }
      scrolled++;
    }
  });
  return { ok: true, workflow: "ai_warmup", rounds: scrolled, liked };
}

async function runAdaptiveTikTokPublish(cdpPort, envId, params = {}) {
  const videoPath = String(params.videoPath || params.file || "").trim();
  if (!videoPath || !fs.existsSync(videoPath)) {
    throw new Error("未找到待发布视频文件：" + (videoPath || "(空)"));
  }
  const caption = String(params.caption || "").trim();
  const dryRun = Boolean(params.dryRun);

  return withPageCdp(cdpPort, { urlMatch: "tiktok\\.com" }, async (cdp) => {
    await cdp.send("Page.enable");
    await cdp.send("DOM.enable");
    await cdp.send("Network.enable");

    let postApiResp = null;
    const postReqIds = new Set();
    cdp.on((m) => {
      if (m.method === "Network.responseReceived" && /\/tiktok\/web\/project\/post\/v1\//i.test(m.params?.response?.url || "")) {
        postReqIds.add(m.params.requestId);
        postApiResp = { status: m.params.response.status, body: null };
      } else if (m.method === "Network.loadingFinished" && postReqIds.has(m.params?.requestId)) {
        cdp.send("Network.getResponseBody", { requestId: m.params.requestId }, 5000)
          .then((b) => { if (postApiResp) postApiResp.body = String(b?.body || "").slice(0, 600); })
          .catch(() => {});
      }
    });

    await cdp.send("Page.navigate", { url: "https://www.tiktok.com/tiktokstudio/upload?from=webapp" }, 25000);
    let fileNodeId = 0;
    for (let i = 0; i < 30; i++) {
      await sleep(1000);
      const doc = await cdp.send("DOM.getDocument", { depth: -1, pierce: true });
      const q = await cdp.send("DOM.querySelector", { nodeId: doc.root.nodeId, selector: 'input[type="file"]' }).catch(() => null);
      if (q?.nodeId) { fileNodeId = q.nodeId; break; }
    }
    if (!fileNodeId) throw new Error("未在 TikTok Studio 找到视频上传控件（请确认账号已登录）");
    await cdp.send("DOM.setFileInputFiles", { nodeId: fileNodeId, files: [videoPath] });

    // Wait for upload completion
    let uploaded = false;
    for (let i = 0; i < 60; i++) {
      await sleep(1500);
      const st = await cdp.eval(`(() => {
        const txt = (document.body?.innerText || '').replace(/\\s+/g, ' ');
        const b = document.querySelector('button[data-e2e="post_video_button"]') || Array.from(document.querySelectorAll('button')).find(x => /^Post$/i.test((x.innerText || '').trim()));
        return { uploaded: /Uploaded|100%/i.test(txt), ready: Boolean(b && !b.disabled && b.getAttribute('aria-disabled') !== 'true') };
      })()`);
      if (st?.uploaded && st?.ready) { uploaded = true; break; }
    }
    if (!uploaded) throw new Error("视频上传等待超时（90s 内未完成）");
    await sleep(3000);

    // Fill caption via semantic contenteditable detection
    if (caption) {
      const capPt = await cdp.eval(`(() => {
        const el = document.querySelector('[contenteditable="true"].public-DraftEditor-content,[contenteditable="true"][role="combobox"],[contenteditable="true"]');
        if (!el) return null;
        el.scrollIntoView({ block: 'center' });
        el.focus();
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.left + Math.min(35, r.width / 2)), y: Math.round(r.top + Math.min(18, r.height / 2)) };
      })()`);
      if (capPt) {
        await humanClickPoint(cdp, capPt.x, capPt.y);
        await sleep(250);
        await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", modifiers: 2, key: "a", code: "KeyA", windowsVirtualKeyCode: 65 });
        await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", modifiers: 2, key: "a", code: "KeyA", windowsVirtualKeyCode: 65 });
        await sleep(150);
        await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
        await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
        await sleep(250);
        await humanType(cdp, caption);
        // Close hashtag dropdown if open by pressing Escape
        await sleep(400);
        await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        await sleep(600);
      }
    }

    if (dryRun) {
      return { ok: true, workflow: "ai_batch_publish", dryRun: true, uploaded: true, videoPath };
    }

    const postPt = await cdp.eval(`(() => {
      const b = document.querySelector('button[data-e2e="post_video_button"]') || Array.from(document.querySelectorAll('button')).find(x => /^Post$/i.test((x.innerText || '').trim()));
      if (!b) return null;
      b.scrollIntoView({ block: 'center' });
      const r = b.getBoundingClientRect();
      return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
    })()`);
    if (!postPt) throw new Error("未找到 Post 发布按钮");
    await humanClickPoint(cdp, postPt.x, postPt.y);

    // Handle optional "Continue to post / Post now" dialog and wait for /content redirect
    let redirected = false;
    for (let i = 0; i < 20; i++) {
      await sleep(1500);
      const st = await cdp.eval(`(() => {
        const u = location.href;
        const cb = Array.from(document.querySelectorAll('button')).find(b => /^(Post now|Continue to post|Confirm|Post anyway)$/i.test((b.innerText || '').trim()));
        const r = cb ? cb.getBoundingClientRect() : null;
        return { url: u, confirm: r && r.width > 0 ? { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) } : null };
      })()`);
      if (st?.confirm) {
        await humanClickPoint(cdp, st.confirm.x, st.confirm.y);
      }
      if (/\/tiktokstudio\/content/i.test(st?.url || "")) {
        redirected = true;
        break;
      }
    }
    await sleep(5000);
    return { ok: redirected || Boolean(postApiResp?.status === 200), workflow: "ai_batch_publish", redirected, postApiResp };
  });
}

async function runAdaptiveScrapeEngage(cdpPort, envId, params = {}, exportDir) {
  const url = String(params.url || "").trim();
  const commentText = String(params.comment || "").trim();
  const res = await withPageCdp(cdpPort, {}, async (cdp) => {
    if (url) {
      await cdp.send("Page.enable");
      await cdp.send("Page.navigate", { url }, 20000);
      await sleep(4500);
    }
    await humanWheel(cdp, 500);
    await sleep(1500);
    const extracted = await cdp.eval(`(() => {
      const links = Array.from(document.querySelectorAll('a[href]'))
        .map(a => ({ text: (a.innerText || a.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim().slice(0, 140), href: a.href }))
        .filter(x => /\\/video\\/|\\/reel\\/|\\/reels\\/|\\/status\\/|\\/p\\//i.test(x.href))
        .slice(0, 40);
      const seen = new Set();
      const uniq = links.filter(x => { if (seen.has(x.href)) return false; seen.add(x.href); return true; });
      const stats = (document.body?.innerText || '').match(/\\b\\d+(?:\\.\\d+)?[KMB]?\\s+(?:Followers|Following|Likes|Views|posts|followers|following)\\b/gi) || [];
      return {
        url: location.href,
        title: document.title,
        capturedAt: new Date().toISOString(),
        stats: [...new Set(stats)].slice(0, 12),
        itemCount: uniq.length,
        items: uniq,
        summary: (document.body?.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 2000)
      };
    })()`);

    let commented = false;
    if (commentText) {
      const box = await resolveElementInPage(cdp, envId, { role: "textbox", target: "comment" });
      if (box) {
        await humanClickPoint(cdp, box.x, box.y);
        await sleep(350);
        await humanType(cdp, commentText);
        await sleep(400);
        await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
        await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
        commented = true;
      }
    }
    return { extracted, commented };
  });

  let savedFile = "";
  if (exportDir) {
    try {
      fs.mkdirSync(exportDir, { recursive: true });
      savedFile = path.join(exportDir, `ai-scrape-${String(envId).slice(0, 8)}-${Date.now()}.json`);
      fs.writeFileSync(savedFile, JSON.stringify(res.extracted, null, 2), "utf8");
    } catch {}
  }
  return { ok: true, workflow: "ai_scrape_engage", itemCount: res.extracted.itemCount, commented: res.commented, savedFile, data: res.extracted };
}

async function runLlmGoalLoop(cdpPort, envId, params = {}, aiSettings = {}) {
  const goal = String(params.goal || "").trim();
  if (!goal) throw new Error("ai_goal 需要填写自然语言目标（goal）");
  const apiUrl = String(params.apiUrl || aiSettings.aiApiUrl || "").trim().replace(/\/+$/, "");
  const apiKey = String(params.apiKey || aiSettings.aiApiKey || "").trim();
  const model = String(params.model || aiSettings.aiModel || "gpt-4o-mini").trim();
  if (!apiUrl || !apiKey) {
    throw new Error("未配置 OpenAI 兼容 AI 模型地址与 API Key（请先在「自动化 → AI 模型配置」填写，或使用内置免 Key 的语义养号/发布/采集工作流）");
  }
  const maxSteps = Math.max(1, Math.min(Number(params.maxSteps) || 8, 20));
  const history = [];
  for (let step = 1; step <= maxSteps; step++) {
    const snap = await getSemanticSnapshot(cdpPort, envId, { maxElements: 50 });
    const prompt = [
      `Goal: ${goal}`,
      `Step: ${step}/${maxSteps}`,
      `Current URL: ${snap.url}`,
      `Title: ${snap.title}`,
      `Interactive Elements:\n` + snap.elements.map((e) => `[${e.ref}] ${e.role} "${e.name}"${e.disabled ? " (disabled)" : ""}`).join("\n"),
      `Page Text: ${snap.textSummary.slice(0, 900)}`,
      `Previous Steps: ${JSON.stringify(history.slice(-4))}`,
      `Return ONLY valid JSON with one next action: {"type":"click|type|scroll|navigate|wait|press|done","ref":"e1","text":"...","url":"...","deltaY":600,"key":"Enter","reason":"..."}`
    ].join("\n\n");

    const endpoint = /\/chat\/completions$/i.test(apiUrl) ? apiUrl : `${apiUrl}/chat/completions`;
    const r = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          { role: "system", content: "You are a precise browser automation planner. Output strictly valid JSON only." },
          { role: "user", content: prompt }
        ]
      }),
      signal: AbortSignal.timeout(30000)
    });
    if (!r.ok) throw new Error(`AI 模型接口返回 HTTP ${r.status}`);
    const j = await r.json();
    const raw = String(j?.choices?.[0]?.message?.content || "").trim();
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("AI 返回非 JSON 内容: " + raw.slice(0, 120));
    const act = JSON.parse(jsonMatch[0]);
    history.push({ step, act });
    if (String(act.type).toLowerCase() === "done") {
      return { ok: true, workflow: "ai_goal", steps: step, reason: act.reason || "已完成", history };
    }
    await executeHumanAction(cdpPort, envId, act);
    await sleep(randInt(800, 1600));
  }
  return { ok: true, workflow: "ai_goal", steps: maxSteps, reason: "达到最大步数", history };
}

async function runAiWorkflow(cdpPort, envId, workflow, params = {}, ctx = {}) {
  const name = String(workflow || "").toLowerCase();
  if (name === "ai_warmup" || name === "warmup") {
    return runAdaptiveWarmup(cdpPort, envId, params);
  }
  if (name === "ai_batch_publish" || name === "ai_publish" || name === "publish") {
    return runAdaptiveTikTokPublish(cdpPort, envId, params);
  }
  if (name === "ai_scrape_engage" || name === "ai_scrape" || name === "scrape") {
    return runAdaptiveScrapeEngage(cdpPort, envId, params, ctx.exportDir);
  }
  if (name === "ai_goal" || name === "goal") {
    return runLlmGoalLoop(cdpPort, envId, params, ctx.aiSettings);
  }
  throw new Error("未知 AI 工作流: " + workflow);
}

module.exports = {
  getSemanticSnapshot,
  executeHumanAction,
  runAiWorkflow,
  withPageCdp
};
