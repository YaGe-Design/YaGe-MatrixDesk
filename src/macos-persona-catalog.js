"use strict";

/**
 * Authentic 1,000-persona catalogs for macOS Apple Silicon (Metal / Fury Core 158)
 * and Linux x86_64 (fingerprint-chromium 158).
 *
 * macOS personas inherit exact WebGL params, WebGL1/2 Metal extensions, WebGPU
 * Dawn/Metal limits & features, CoreAudio latencies, and authentic macOS system fonts
 * from real-Mac upstream captures (`macos-15-m-series-1728x1117.json` &
 * `macos-26-apple-m5-1512x982.json`).
 */

const MAC_OS_SPECS = [
  { key: "mac14-7", osVersion: "14.7", chPlatformVersion: "14.7.2" },
  { key: "mac15-2", osVersion: "15.2", chPlatformVersion: "15.2.0" },
  { key: "mac15-3", osVersion: "15.3", chPlatformVersion: "15.3.1" },
  { key: "mac15-4", osVersion: "15.4", chPlatformVersion: "15.4.1" },
  { key: "mac15-5", osVersion: "15.5", chPlatformVersion: "15.5.0" },
  { key: "mac26-2", osVersion: "26.2", chPlatformVersion: "26.2.0" }
];

// Authentic Apple Silicon SKU matrix: exact physical core counts (no SMT),
// authentic screen CSS dimensions + integer DPR (1x external or 2x Retina).
// iMac 24" uses scaled 1792x1008@2 / 2048x1152@2 to prevent reCAPTCHA/Turnstile cropping.
const MAC_CHIP_PROFILES = [
  { key: "m1-air",      chip: "Apple M1",      arch: "common-3", tier: "entry", family: "MacBook Air 13\"",  cores: [8],      screens: ["1440x900@2", "1280x800@2", "1680x1050@2"], count: 80 },
  { key: "m1-mini",     chip: "Apple M1",      arch: "common-3", tier: "entry", family: "Mac mini",          cores: [8],      screens: ["1920x1080@1", "2560x1440@1", "1920x1080@2"], count: 40 },
  { key: "m1-imac",     chip: "Apple M1",      arch: "common-3", tier: "mid",   family: "iMac 24\"",         cores: [8],      screens: ["1792x1008@2", "2048x1152@2"], count: 35 },
  { key: "m1pro-14",    chip: "Apple M1 Pro",  arch: "common-3", tier: "mid",   family: "MacBook Pro 14\"",  cores: [8, 10],  screens: ["1512x982@2", "1352x878@2", "1800x1169@2"], count: 55 },
  { key: "m1max-16",    chip: "Apple M1 Max",  arch: "common-3", tier: "high",  family: "MacBook Pro 16\"",  cores: [10],     screens: ["1728x1117@2", "1496x967@2", "2056x1329@2"], count: 50 },
  { key: "m2-air13",    chip: "Apple M2",      arch: "common-3", tier: "entry", family: "MacBook Air 13\"",  cores: [8],      screens: ["1470x956@2", "1280x832@2", "1710x1112@2"], count: 75 },
  { key: "m2-air15",    chip: "Apple M2",      arch: "common-3", tier: "mid",   family: "MacBook Air 15\"",  cores: [8],      screens: ["1710x1107@2", "1440x932@2"], count: 50 },
  { key: "m2-mini",     chip: "Apple M2",      arch: "common-3", tier: "mid",   family: "Mac mini",          cores: [8],      screens: ["2560x1440@1", "1920x1080@1", "1920x1080@2"], count: 40 },
  { key: "m2pro-14",    chip: "Apple M2 Pro",  arch: "common-3", tier: "mid",   family: "MacBook Pro 14\"",  cores: [10, 12], screens: ["1512x982@2", "1800x1169@2", "1352x878@2"], count: 60 },
  { key: "m2max-16",    chip: "Apple M2 Max",  arch: "common-3", tier: "high",  family: "MacBook Pro 16\"",  cores: [12],     screens: ["1728x1117@2", "1496x967@2", "2056x1329@2"], count: 55 },
  { key: "m3-air13",    chip: "Apple M3",      arch: "metal-3",  tier: "mid",   family: "MacBook Air 13\"",  cores: [8],      screens: ["1470x956@2", "1710x1112@2", "1280x832@2"], count: 70 },
  { key: "m3-air15",    chip: "Apple M3",      arch: "metal-3",  tier: "mid",   family: "MacBook Air 15\"",  cores: [8],      screens: ["1710x1107@2", "1440x932@2"], count: 45 },
  { key: "m3-imac",     chip: "Apple M3",      arch: "metal-3",  tier: "mid",   family: "iMac 24\"",         cores: [8],      screens: ["1792x1008@2", "2048x1152@2"], count: 35 },
  { key: "m3pro-14",    chip: "Apple M3 Pro",  arch: "metal-3",  tier: "high",  family: "MacBook Pro 14\"",  cores: [11, 12], screens: ["1512x982@2", "1800x1169@2", "1352x878@2"], count: 65 },
  { key: "m3max-16",    chip: "Apple M3 Max",  arch: "metal-3",  tier: "high",  family: "MacBook Pro 16\"",  cores: [14, 16], screens: ["1728x1117@2", "1496x967@2", "2056x1329@2"], count: 55 },
  { key: "m4-air",      chip: "Apple M4",      arch: "metal-3",  tier: "mid",   family: "MacBook Air",       cores: [10],     screens: ["1470x956@2", "1710x1107@2"], count: 40 },
  { key: "m4-mini",     chip: "Apple M4",      arch: "metal-3",  tier: "mid",   family: "Mac mini",          cores: [10],     screens: ["2560x1440@1", "1920x1080@1", "1920x1080@2"], count: 45 },
  { key: "m4pro-14",    chip: "Apple M4 Pro",  arch: "metal-3",  tier: "high",  family: "MacBook Pro 14\"",  cores: [12, 14], screens: ["1512x982@2", "1800x1169@2"], count: 45 },
  { key: "m4max-16",    chip: "Apple M4 Max",  arch: "metal-3",  tier: "high",  family: "MacBook Pro 16\"",  cores: [14, 16], screens: ["1728x1117@2", "2056x1329@2"], count: 35 },
  { key: "m5-pro14",    chip: "Apple M5",      arch: "metal-3",  tier: "high",  family: "MacBook Pro 14\"",  cores: [10],     screens: ["1512x982@2", "1728x1117@2"], count: 25 }
];

function parseScreenSpec(spec) {
  const [wh, dprStr] = String(spec).split("@");
  const [w, h] = wh.split("x").map(Number);
  const dpr = Number(dprStr) || 2;
  return {
    width: w || 1512,
    height: h || 982,
    avail_width: w || 1512,
    avail_height: (h || 982) - 25,
    color_depth: 24,
    device_pixel_ratio: dpr
  };
}

function buildMac1000Catalog(baseTemplates) {
  const tpl15 = baseTemplates.get("macos-15-m-series-1728x1117")
    || baseTemplates.get("macos-26-apple-m5-1512x982")
    || Array.from(baseTemplates.values())[0];
  const tpl26 = baseTemplates.get("macos-26-apple-m5-1512x982") || tpl15;
  if (!tpl15) return [];

  const catalog = [];
  let globalIdx = 0;

  for (const sku of MAC_CHIP_PROFILES) {
    for (let i = 0; i < sku.count; i++) {
      globalIdx += 1;
      const osSpec = MAC_OS_SPECS[(globalIdx + i) % MAC_OS_SPECS.length];
      const tpl = (osSpec.key.startsWith("mac26") && sku.arch === "metal-3") ? tpl26 : tpl15;
      const cores = sku.cores[i % sku.cores.length];
      const scrSpec = sku.screens[i % sku.screens.length];
      const screen = parseScreenSpec(scrSpec);
      const id = `mac-${String(globalIdx).padStart(4, "0")}-${sku.key}-${osSpec.key}`;
      const renderer = `ANGLE (Apple, ANGLE Metal Renderer: ${sku.chip}, Unspecified Version)`;

      const baseWebgpu = tpl.gpu?.webgpu || {};
      const baseWebglExts = (Array.isArray(tpl.gpu?.webgl_extensions) && tpl.gpu.webgl_extensions.length)
        ? tpl.gpu.webgl_extensions
        : (tpl.gpu?.webgl1_extensions || []);
      catalog.push({
        id,
        label: `macOS ${osSpec.osVersion} · ${sku.chip} (${sku.family}) · ${cores}核 · ${screen.width}×${screen.height}@${screen.device_pixel_ratio}`,
        vendor: "apple",
        tier: sku.tier,
        os: {
          name: "macOS",
          version: osSpec.osVersion,
          arch: "arm64",
          user_agent_template: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/{CHROME_MAJOR}.0.0.0 Safari/537.36",
          platform: "MacIntel",
          ch_platform: "macOS",
          ch_platform_version: osSpec.chPlatformVersion,
          ch_architecture: "arm",
          ch_bitness: "64"
        },
        gpu: {
          webgl_vendor: "Google Inc. (Apple)",
          webgl_renderer: renderer,
          webgl_params: { ...(tpl.gpu?.webgl_params || {}) },
          webgl_extensions: [...baseWebglExts],
          webgl1_extensions: [...(tpl.gpu?.webgl1_extensions || [])],
          webgl2_extensions: [...(tpl.gpu?.webgl2_extensions || [])],
          webgpu: {
            vendor: "apple",
            architecture: sku.arch,
            device: "",
            description: "",
            limits: { ...(baseWebgpu.limits || {}) },
            features: [...(baseWebgpu.features || [])]
          }
        },
        screen,
        chrome_metrics: {
          outer_minus_inner_height: 87,
          outer_minus_inner_width: 0,
          scrollbar_width: 0
        },
        cpu: { cores },
        memory_gb: 8,
        max_touch_points: 0,
        fonts: [...(tpl.fonts || [])],
        audio: {
          sample_rate: 48000,
          base_latency: 0.005333333333333333,
          output_latency: 0.0
        }
      });
    }
  }
  return catalog;
}

const LINUX_GPU_PROFILES = [
  { key: "mesa-intel-uhd",  vendor: "intel",  labelGpu: "Intel UHD Graphics (Mesa)",    webglVendor: "Google Inc. (Intel)",  renderer: "ANGLE (Intel, Mesa Intel(R) UHD Graphics, OpenGL 4.6)", cores: [4, 8] },
  { key: "mesa-intel-iris", vendor: "intel",  labelGpu: "Intel Iris Xe (Mesa)",         webglVendor: "Google Inc. (Intel)",  renderer: "ANGLE (Intel, Mesa Intel(R) Iris(R) Xe Graphics, OpenGL 4.6)", cores: [8, 12] },
  { key: "mesa-amd-rx6600", vendor: "amd",    labelGpu: "AMD Radeon RX 6600 (Mesa)",    webglVendor: "Google Inc. (AMD)",    renderer: "ANGLE (AMD, AMD Radeon RX 6600 (radeonsi, navi23), OpenGL 4.6)", cores: [8, 12, 16] },
  { key: "mesa-amd-rx7600", vendor: "amd",    labelGpu: "AMD Radeon RX 7600 (Mesa)",    webglVendor: "Google Inc. (AMD)",    renderer: "ANGLE (AMD, AMD Radeon RX 7600 (radeonsi, navi33), OpenGL 4.6)", cores: [8, 12, 16] },
  { key: "nv-rtx3060-lnx",  vendor: "nvidia", labelGpu: "NVIDIA RTX 3060 (Linux)",      webglVendor: "Google Inc. (NVIDIA)", renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060/PCIe/SSE2, OpenGL 4.5)", cores: [8, 12, 16] },
  { key: "nv-rtx4060-lnx",  vendor: "nvidia", labelGpu: "NVIDIA RTX 4060 (Linux)",      webglVendor: "Google Inc. (NVIDIA)", renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4060/PCIe/SSE2, OpenGL 4.5)", cores: [8, 12, 16] },
  { key: "nv-rtx4070-lnx",  vendor: "nvidia", labelGpu: "NVIDIA RTX 4070 (Linux)",      webglVendor: "Google Inc. (NVIDIA)", renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4070/PCIe/SSE2, OpenGL 4.5)", cores: [12, 16, 24] },
  { key: "mesa-amd-780m",   vendor: "amd",    labelGpu: "AMD Radeon 780M (Mesa)",       webglVendor: "Google Inc. (AMD)",    renderer: "ANGLE (AMD, AMD Radeon 780M Graphics (radeonsi, phoenix), OpenGL 4.6)", cores: [8, 16] },
  { key: "nv-gtx1660-lnx",  vendor: "nvidia", labelGpu: "NVIDIA GTX 1660 (Linux)",      webglVendor: "Google Inc. (NVIDIA)", renderer: "ANGLE (NVIDIA, NVIDIA GeForce GTX 1660/PCIe/SSE2, OpenGL 4.5)", cores: [4, 8, 12] },
  { key: "mesa-intel-arc",  vendor: "intel",  labelGpu: "Intel Arc Graphics (Mesa)",    webglVendor: "Google Inc. (Intel)",  renderer: "ANGLE (Intel, Mesa Intel(R) Arc(tm) Graphics, OpenGL 4.6)", cores: [12, 16] }
];

const LINUX_SCREENS = ["1920x1080@1", "2560x1440@1", "1600x900@1", "1366x768@1", "1920x1200@1"];

function buildLinux1000Catalog() {
  const catalog = [];
  let idx = 0;
  for (let i = 0; i < 1000; i++) {
    idx += 1;
    const gpu = LINUX_GPU_PROFILES[i % LINUX_GPU_PROFILES.length];
    const cores = gpu.cores[Math.floor(i / LINUX_GPU_PROFILES.length) % gpu.cores.length];
    const scrSpec = LINUX_SCREENS[Math.floor(i / 25) % LINUX_SCREENS.length];
    const [wh] = scrSpec.split("@");
    const [w, h] = wh.split("x").map(Number);
    catalog.push({
      id: `lnx-${String(idx).padStart(4, "0")}-${gpu.key}-${cores}c`,
      label: `Linux x64 · ${gpu.labelGpu} · ${cores}核 · ${w}×${h}@1`,
      vendor: gpu.vendor,
      tier: cores >= 12 ? "high" : "mid",
      os: {
        name: "Linux",
        version: "6.8",
        arch: "x64",
        user_agent_template: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/{CHROME_MAJOR}.0.0.0 Safari/537.36",
        platform: "Linux x86_64",
        ch_platform: "Linux",
        ch_platform_version: "6.8.0",
        ch_architecture: "x86",
        ch_bitness: "64"
      },
      gpu: {
        webgl_vendor: gpu.webglVendor,
        webgl_renderer: gpu.renderer,
        webgl_params: {},
        webgl_extensions: []
      },
      screen: { width: w, height: h, avail_width: w, avail_height: h - 36, color_depth: 24, device_pixel_ratio: 1 },
      chrome_metrics: { outer_minus_inner_height: 88, outer_minus_inner_width: 0, scrollbar_width: 15 },
      cpu: { cores },
      memory_gb: cores <= 4 ? 4 : 8,
      max_touch_points: 0,
      fonts: ["DejaVu Sans", "Liberation Sans", "Noto Sans", "Ubuntu"],
      audio: { sample_rate: 48000, base_latency: 0.01, output_latency: 0.02 }
    });
  }
  return catalog;
}

module.exports = {
  MAC_CHIP_PROFILES,
  buildMac1000Catalog,
  buildLinux1000Catalog
};
