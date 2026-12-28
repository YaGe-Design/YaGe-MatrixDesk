#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const srcDir = path.resolve(__dirname, "../src");
const { build1000Catalog } = require(path.join(srcDir, "fury-gpu-catalog.js"));
const { buildMac1000Catalog, buildLinux1000Catalog } = require(path.join(srcDir, "macos-persona-catalog.js"));
const { deriveFuryCoreConfig } = require(path.join(srcDir, "fury-personas.js"));

const tplDir = path.join(srcDir, "fury-personas");
const winTpls = {};
const macTpls = new Map();
for (const f of fs.readdirSync(tplDir).filter((x) => x.endsWith(".json")).sort()) {
  const j = JSON.parse(fs.readFileSync(path.join(tplDir, f), "utf8"));
  if (String(j.os?.name || "").toLowerCase() === "macos") macTpls.set(j.id, j);
  else winTpls[j.id] = j;
}

const winPool = build1000Catalog(winTpls);
assert.equal(winPool.length, 1000, "Windows pool must have exactly 1000 personas");
assert.equal(new Set(winPool.map((p) => p.id)).size, 1000, "Windows persona IDs must be 100% unique");
for (const p of winPool) {
  assert.equal(p.os.platform, "Win32", `Win persona ${p.id} platform must be Win32`);
  assert.equal(p.os.ch_platform, "Windows", `Win persona ${p.id} ch_platform must be Windows`);
  assert.ok(p.memory_gb <= 8, `Win persona ${p.id} memory_gb must be <= 8`);
  assert.ok(p.gpu.webgl_renderer.includes("Direct3D11"), `Win persona ${p.id} must use D3D11 renderer`);
}

const macPool = buildMac1000Catalog(macTpls);
assert.equal(macPool.length, 1000, "macOS pool must have exactly 1000 personas");
assert.equal(new Set(macPool.map((p) => p.id)).size, 1000, "macOS persona IDs must be 100% unique");
let macDpr1 = 0, macDpr2 = 0;
for (const p of macPool) {
  assert.equal(p.os.platform, "MacIntel", `macOS ${p.id} navigator.platform MUST be MacIntel`);
  assert.equal(p.os.ch_platform, "macOS", `macOS ${p.id} ch_platform must be macOS`);
  assert.equal(p.os.ch_architecture, "arm", `macOS ${p.id} ch_architecture must be arm`);
  assert.ok(p.os.user_agent_template.includes("Macintosh; Intel Mac OS X 10_15_7"), `macOS ${p.id} UA frozen to 10_15_7`);
  assert.equal(p.gpu.webgl_vendor, "Google Inc. (Apple)", `macOS ${p.id} webgl_vendor mismatch`);
  assert.ok(p.gpu.webgl_renderer.startsWith("ANGLE (Apple, ANGLE Metal Renderer: Apple M"), `macOS ${p.id} Metal renderer mismatch`);
  assert.equal(p.gpu.webgpu.vendor, "apple", `macOS ${p.id} webgpu vendor must be apple`);
  assert.equal(p.screen.height - p.screen.avail_height, 25, `macOS ${p.id} availHeight delta must be 25pt menu bar`);
  assert.equal(p.chrome_metrics.scrollbar_width, 0, `macOS ${p.id} scrollbar_width must be 0`);
  assert.ok(p.memory_gb <= 8, `macOS ${p.id} deviceMemory must be <= 8`);
  assert.ok(!p.fonts.some((f) => /Segoe UI|Microsoft YaHei|SimSun/i.test(f)), `macOS ${p.id} must not leak Windows fonts`);
  if (p.screen.device_pixel_ratio === 1) macDpr1++;
  else if (p.screen.device_pixel_ratio === 2) macDpr2++;
  else throw new Error(`macOS ${p.id} unexpected fractional DPR ${p.screen.device_pixel_ratio}`);
}
assert.ok(macDpr1 > 50 && macDpr2 > 500, `macOS pool must cover both @1 (${macDpr1}) and @2 (${macDpr2})`);

const lnxPool = buildLinux1000Catalog();
assert.equal(lnxPool.length, 1000, "Linux pool must have exactly 1000 personas");
assert.equal(new Set(lnxPool.map((p) => p.id)).size, 1000, "Linux persona IDs must be 100% unique");
for (const p of lnxPool) {
  assert.equal(p.os.platform, "Linux x86_64", `Linux ${p.id} platform must be Linux x86_64`);
  assert.equal(p.os.ch_platform, "Linux", `Linux ${p.id} ch_platform must be Linux`);
  assert.ok(p.memory_gb <= 8, `Linux ${p.id} deviceMemory must be <= 8`);
}

const expectedHostPlat = process.platform === "darwin" ? "MacIntel" : process.platform === "linux" ? "Linux x86_64" : "Win32";
const hostCfg = deriveFuryCoreConfig({ id: "test-host-1" }, { furyCatalog: "v2", seed: "seed-host-1" }, { chromeFullVersion: "158.0.8127.89", forceDeviceScaleFactor: 1 });
assert.equal(hostCfg.config.navigator.platform, expectedHostPlat);
assert.equal(hostCfg.config.screen.devicePixelRatio, 1);

const winPinned = deriveFuryCoreConfig({ id: "test-win-1" }, { furyPersonaId: "windows-11-rtx4060-1920x1080", seed: "seed-win-1" }, { chromeFullVersion: "158.0.8127.89", forceDeviceScaleFactor: 1 });
assert.equal(winPinned.config.navigator.platform, "Win32");

const macCfg = deriveFuryCoreConfig({ id: "test-mac-1" }, { furyPersonaId: "macos-15-m-series-1728x1117", seed: "seed-mac-1" }, { chromeFullVersion: "158.0.8127.89" });
assert.equal(macCfg.config.navigator.platform, "MacIntel");
assert.equal(macCfg.config.clientHints.platform, "macOS");
assert.equal(macCfg.config.screen.scrollbarWidth, 0);
assert.equal(macCfg.config.screen.height - macCfg.config.screen.availHeight, 25);
assert.ok(!macCfg.config.fontsHidden.includes("Helvetica Neue"), "macOS config must NOT hide Helvetica Neue");
assert.ok(macCfg.config.fontsHidden.includes("Segoe UI"), "macOS config MUST hide Segoe UI");

console.log(`[FINGERPRINT LINT PASS] Windows=1000 | macOS=1000 (@1:${macDpr1}, @2:${macDpr2}) | Linux=1000 | All anti-detect consistency rules passed!`);
