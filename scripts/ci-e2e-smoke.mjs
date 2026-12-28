#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";

/**
 * Cross-platform real-boot E2E smoke test executed on real GitHub Actions runners
 * (macos-14 Apple Silicon, ubuntu-latest x64 under xvfb-run, windows-latest x64).
 *
 * Usage:
 *   node scripts/ci-e2e-smoke.mjs --exe <path-to-electron-exe> --ext <path-to-media-ext-dir>
 */

function parseArg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 && idx + 1 < process.argv.length ? process.argv[idx + 1] : "";
}

const appExe = path.resolve(parseArg("--exe"));
const extSrc = path.resolve(parseArg("--ext"));
assert.ok(appExe && fs.existsSync(appExe), `App binary not found: ${appExe}`);
assert.ok(extSrc && fs.existsSync(path.join(extSrc, "manifest.json")), `Extension not found: ${extSrc}`);

const testData = fs.mkdtempSync(path.join(os.tmpdir(), "yage-matrixdesk-e2e-"));
const extDst = path.join(testData, "extensions", "matrixdesk-media-saver");
fs.mkdirSync(extDst, { recursive: true });
for (const fn of ["manifest.json", "background.js", "popup.html", "popup.js"]) {
  fs.copyFileSync(path.join(extSrc, fn), path.join(extDst, fn));
}

const env = { ...process.env, MATRIXDESK_DATA: testData };
delete env.ELECTRON_RUN_AS_NODE;
if (process.platform === "linux") {
  env.MATRIXDESK_LINUX_NO_SANDBOX = "1";
}

const launchArgs = process.platform === "linux" ? ["--no-sandbox", "--disable-gpu"] : [];
console.log(`[E2E] Launching (${process.platform}/${process.arch}): ${appExe} ${launchArgs.join(" ")}`);
const child = spawn(appExe, launchArgs, { env, stdio: ["ignore", "pipe", "pipe"] });
child.stdout?.on("data", (d) => process.stdout.write(`[app:out] ${d}`));
child.stderr?.on("data", (d) => process.stderr.write(`[app:err] ${d}`));

let exited = false;
child.once("exit", (code, sig) => {
  exited = true;
  console.log(`[E2E] App process exited code=${code} sig=${sig}`);
});

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function killApp() {
  try {
    if (process.platform === "win32") {
      execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      child.kill("SIGTERM");
    }
  } catch {}
}

const dbPath = path.join(testData, "matrixdesk.db");

try {
  let apiPort = 0;
  let apiToken = "";
  const deadline = Date.now() + 45000;
  while (Date.now() < deadline) {
    if (exited) throw new Error("Electron app exited prematurely before local API became ready");
    if (fs.existsSync(dbPath)) {
      try {
        const db = new DatabaseSync(dbPath, { readOnly: true });
        const rows = db.prepare("SELECT key, value FROM settings WHERE key IN ('apiPort','apiToken')").all();
        db.close();
        const map = Object.fromEntries(rows.map((r) => [r.key, JSON.parse(r.value)]));
        if (Number(map.apiPort) > 0 && map.apiToken) {
          apiPort = Number(map.apiPort);
          apiToken = String(map.apiToken);
          break;
        }
      } catch {}
    }
    await sleep(800);
  }
  assert.ok(apiPort > 0 && apiToken, "Timed out waiting for matrixdesk.db apiPort/apiToken");
  console.log(`[E2E] Local API ready at http://127.0.0.1:${apiPort}`);

  const api = async (route, method = "GET", body = null) => {
    const r = await fetch(`http://127.0.0.1:${apiPort}${route}`, {
      method,
      headers: {
        Authorization: `Bearer ${apiToken}`,
        ...(body !== null ? { "Content-Type": "application/json" } : {})
      },
      body: body !== null ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(45000)
    });
    const j = await r.json();
    if (!r.ok) throw new Error(`API ${method} ${route} -> HTTP ${r.status}: ${JSON.stringify(j)}`);
    return j;
  };

  // 1. Health check
  const health = await api("/api/v1/health");
  assert.equal(health?.data?.ok, true, "Health endpoint must return ok:true");
  console.log("[E2E] /api/v1/health => OK", health.data);

  // 2. Pristine empty DB check (ZERO user accounts!)
  const envList = await api("/api/v1/env/list");
  const envs = Array.isArray(envList?.data?.list) ? envList.data.list : (Array.isArray(envList?.data) ? envList.data : []);
  assert.equal(envs.length, 0, `Pristine release must start with 0 envs, got ${envs.length}`);
  console.log("[E2E] /api/v1/env/list => 0 envs (100% clean)");

  // 3. Personas check (1000 native OS personas)
  const personas = await api("/api/v1/personas");
  assert.equal(personas?.data?.total, 1000, `Expected 1000 personas, got ${personas?.data?.total}`);
  const sampleP = personas.data.list[0];
  console.log(`[E2E] /api/v1/personas => total=1000, sample=${sampleP.id} (${sampleP.os} | ${sampleP.gpu})`);
  if (process.platform === "darwin") {
    assert.ok(sampleP.os.toLowerCase().includes("macos"), `macOS build must serve macOS personas, got ${sampleP.os}`);
    assert.ok(sampleP.gpu.includes("Apple M"), `macOS persona must use Apple Metal GPU, got ${sampleP.gpu}`);
  } else if (process.platform === "linux") {
    assert.ok(sampleP.os.toLowerCase().includes("linux"), `Linux build must serve Linux personas, got ${sampleP.os}`);
  } else {
    assert.ok(sampleP.os.toLowerCase().includes("windows"), `Windows build must serve Windows personas, got ${sampleP.os}`);
  }

  // 4. Kernel discovery check
  const kernels = await api("/api/v1/kernels");
  const kList = kernels?.data?.list || [];
  assert.ok(kList.length >= 1, `No bundled browser kernel discovered! kernels=${JSON.stringify(kList)}`);
  console.log(`[E2E] /api/v1/kernels => ${kList.map((k) => `${k.kind}:${k.full}`).join(", ")}`);
  if (process.platform === "darwin" || process.platform === "win32") {
    assert.ok(kList.some((k) => k.kind === "fury"), "Expected bundled Fury 158 C++ kernel to be discovered");
  } else if (process.platform === "linux") {
    assert.ok(kList.some((k) => k.kind === "fingerprint-chromium"), "Expected bundled fingerprint-chromium 158 Linux kernel");
  }

  // 5. Media extension auto-sync check (poll up to 5s after API ready)
  const extCfgPath = path.join(extDst, "config.json");
  const cfgDeadline = Date.now() + 5000;
  while (!fs.existsSync(extCfgPath) && Date.now() < cfgDeadline) {
    await sleep(250);
  }
  assert.ok(fs.existsSync(extCfgPath), "media-saver extension config.json was not auto-synced");
  console.log("[E2E] Built-in media-saver extension config auto-synced => OK");

  // 6. Real browser kernel spawn + in-page fingerprint verification!
  {
    const wdb = new DatabaseSync(dbPath);
    wdb.exec("PRAGMA busy_timeout = 5000;");
    wdb.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('allowDirect', '\"true\"')").run();
    wdb.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('cdpPort', '9222')").run();
    wdb.close();
  }
  const created = await api("/api/v1/env/create", "POST", {
    name: "ci-smoke-env",
    count: 1,
    startUrls: ["about:blank"],
    fingerprint: { timezoneByIp: false, timezone: "America/Los_Angeles" }
  });
  const envId = created?.data?.id || created?.data?.[0]?.id || created?.data?.list?.[0]?.id;
  assert.ok(envId, `Failed to create test env: ${JSON.stringify(created)}`);
  console.log(`[E2E] Created ephemeral test env id=${envId}; starting real C++ browser kernel...`);

  const started = await api("/api/v1/browser/start", "POST", { env_id: envId });
  assert.equal(started?.code, 200, `Browser start failed: ${JSON.stringify(started)}`);
  assert.ok(started?.data?.env_id, `Missing env_id in start response: ${JSON.stringify(started)}`);

  const portInfo = await api(`/api/v1/browser/port?env_id=${encodeURIComponent(envId)}`);
  let cdpPort = portInfo?.data?.cdp?.port || 0;
  if (!cdpPort) {
    const cdpJsonPath = path.join(testData, "profiles", envId, "cdp.json");
    if (fs.existsSync(cdpJsonPath)) {
      cdpPort = Number(JSON.parse(fs.readFileSync(cdpJsonPath, "utf8"))?.port) || 0;
    }
  }
  assert.ok(cdpPort > 0, `Expected active CDP port, got ${JSON.stringify(portInfo)}`);
  console.log(`[E2E] Real C++ browser kernel launched! CDP port=${cdpPort}`);

  // Evaluate real in-browser fingerprint properties over CDP!
  const tabsRes = await fetch(`http://127.0.0.1:${cdpPort}/json/list`, { signal: AbortSignal.timeout(8000) });
  const tabs = await tabsRes.json();
  const pageTab = tabs.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
  assert.ok(pageTab, `No active browser page tab found: ${JSON.stringify(tabs)}`);

  const evalFp = await new Promise((resolve, reject) => {
    const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
    const timer = setTimeout(() => { try { ws.close(); } catch {} reject(new Error("CDP eval timeout")); }, 15000);
    ws.addEventListener("open", () => {
      ws.send(JSON.stringify({
        id: 1,
        method: "Runtime.evaluate",
        params: {
          returnByValue: true,
          expression: `(() => {
            const c = document.createElement('canvas');
            const gl = c.getContext('webgl2') || c.getContext('webgl');
            const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
            return {
              ua: navigator.userAgent,
              platform: navigator.platform,
              webdriver: navigator.webdriver,
              cores: navigator.hardwareConcurrency,
              mem: navigator.deviceMemory,
              webglVendor: dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : '',
              webglRenderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : ''
            };
          })()`
        }
      }));
    });
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id === 1) {
        clearTimeout(timer);
        ws.close();
        resolve(msg.result?.result?.value || {});
      }
    });
    ws.addEventListener("error", (err) => { clearTimeout(timer); reject(err); });
  });

  console.log("[E2E] LIVE IN-BROWSER FINGERPRINT:", JSON.stringify(evalFp));
  assert.equal(evalFp.webdriver, false, `navigator.webdriver must be false, got ${evalFp.webdriver}`);
  if (process.platform === "darwin") {
    assert.equal(evalFp.platform, "MacIntel", `macOS Fury must report platform=MacIntel, got ${evalFp.platform}`);
    assert.equal(evalFp.webglVendor, "Google Inc. (Apple)", `macOS Fury must report Google Inc. (Apple), got ${evalFp.webglVendor}`);
    assert.ok(String(evalFp.webglRenderer || "").includes("Apple M"), `macOS Fury must report Apple M* Metal GPU, got ${evalFp.webglRenderer}`);
  } else if (process.platform === "linux") {
    assert.equal(evalFp.platform, "Linux x86_64", `Linux fingerprint-chromium must report Linux x86_64, got ${evalFp.platform}`);
  } else {
    assert.equal(evalFp.platform, "Win32", `Windows Fury must report Win32, got ${evalFp.platform}`);
  }

  await api("/api/v1/browser/stop", "POST", { env_id: envId });
  console.log("[E2E] ALL REAL-BOOT + LIVE C++ BROWSER FINGERPRINT ASSERTIONS PASSED 100%!");
} finally {
  killApp();
  await sleep(1500);
  try { fs.rmSync(testData, { recursive: true, force: true }); } catch {}
}
