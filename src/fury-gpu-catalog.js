"use strict";

/**
 * Curated 1,000-Persona Authentic Windows Hardware Catalogue for fury-core 158.
 *
 * Design principles (anti-detect first principles):
 * 1. 100% backward-compatible with the original 200 persona IDs (40 base GPUs x v1..v5),
 *    so existing environments bound to any of the first 200 IDs never shift hardware.
 * 2. Expands to 80 authentic Windows desktop & laptop GPUs (42 NVIDIA + 22 AMD + 16 Intel),
 *    each with a REAL Windows DXGI PCI Device ID (0x0000xxxx), authentic ANGLE Direct3D11
 *    renderer string, and exact matching WebGPU vendor + silicon architecture.
 * 3. Adds realistic OS minor builds (Win10 22H2 / Win11 22H2 / 23H2 / 24H2), tier-matched
 *    @1 desktop resolutions (avoiding 1.25x OOPIF iframe crop bugs), realistic WASAPI
 *    audio sample-rate/latency variants, and subtle genuine Windows font-pack variants
 *    (strictly zero Chinese host fonts).
 * 4. Total: 40 original GPUs x (5 legacy-compat + 10 expanded = 15) = 600
 *         + 40 newly added GPUs x 10 = 400
 *         = EXACTLY 1,000 distinct, plausible, reproducible Windows hardware personas.
 */

// ======================== ORIGINAL 40 GPUs (Indices 0..39 — preserve exact v1..v5 IDs!) ========================
const GPU_PROFILES = [
  // ======================== NVIDIA (22 original real GPUs) ========================
  {
    key: "rtx4090", vendor: "nvidia", template: "nvidia-ada",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4090 (0x00002684) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ada", tier: "high",
    cpuPool: [16, 20, 24], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["2560x1440@1", "3440x1440@1", "1920x1080@1", "2560x1440@1.25", "1920x1080@1.25"]
  },
  {
    key: "rtx4080s", vendor: "nvidia", template: "nvidia-ada",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4080 SUPER (0x00002702) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ada", tier: "high",
    cpuPool: [12, 16, 20], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["2560x1440@1", "3440x1440@1", "1920x1080@1", "2560x1440@1.25", "1920x1080@1.25"]
  },
  {
    key: "rtx4080", vendor: "nvidia", template: "nvidia-ada",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4080 (0x00002704) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ada", tier: "high",
    cpuPool: [12, 16, 20], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["2560x1440@1", "3440x1440@1", "1920x1080@1", "2560x1440@1.25", "1920x1080@1.25"]
  },
  {
    key: "rtx4070ti", vendor: "nvidia", template: "nvidia-ada",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Ti (0x00002782) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ada", tier: "high",
    cpuPool: [12, 16, 20], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["2560x1440@1", "1920x1080@1", "3440x1440@1", "2560x1440@1.25", "1920x1080@1.25"]
  },
  {
    key: "rtx4070s", vendor: "nvidia", template: "nvidia-ada",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 SUPER (0x00002783) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ada", tier: "high",
    cpuPool: [12, 16], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["2560x1440@1", "1920x1080@1", "3440x1440@1", "2560x1440@1.25", "1920x1080@1.25"]
  },
  {
    key: "rtx4070", vendor: "nvidia", template: "nvidia-ada",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 (0x00002786) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ada", tier: "high",
    cpuPool: [8, 12, 16], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["2560x1440@1", "1920x1080@1", "3440x1440@1", "2560x1440@1.25", "1920x1080@1.25"]
  },
  {
    key: "rtx4060ti", vendor: "nvidia", template: "nvidia-ada",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Ti (0x00002803) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ada", tier: "mid",
    cpuPool: [8, 12, 16], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["1920x1080@1", "2560x1440@1", "1920x1080@1.25", "1600x900@1", "2560x1440@1.25"]
  },
  {
    key: "rtx4060", vendor: "nvidia", template: "nvidia-ada",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 (0x00002882) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ada", tier: "mid",
    cpuPool: [8, 12, 16], osPool: ["win11-23h2", "win11-24h2", "win10"],
    screens: ["1920x1080@1", "2560x1440@1", "1920x1080@1.25", "1536x864@1.25", "1600x900@1"]
  },
  {
    key: "rtx4060-laptop", vendor: "nvidia", template: "nvidia-ada",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU (0x000028E0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ada", tier: "mid",
    cpuPool: [12, 16, 20], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["1536x864@1.25", "1920x1080@1", "1920x1080@1.25", "2560x1440@1.25", "1440x900@1"]
  },
  {
    key: "rtx4050-laptop", vendor: "nvidia", template: "nvidia-ada",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4050 Laptop GPU (0x000028A1) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ada", tier: "mid",
    cpuPool: [8, 12, 16], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["1536x864@1.25", "1920x1080@1", "1920x1080@1.25", "1600x900@1", "1440x900@1"]
  },
  {
    key: "rtx3080", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3080 (0x00002206) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ampere", tier: "high",
    cpuPool: [12, 16], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["2560x1440@1", "3440x1440@1", "1920x1080@1", "2560x1440@1.25", "1920x1080@1.25"]
  },
  {
    key: "rtx3070ti", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Ti (0x00002482) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ampere", tier: "high",
    cpuPool: [8, 12, 16], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["2560x1440@1", "1920x1080@1", "3440x1440@1", "1920x1080@1.25", "2560x1440@1.25"]
  },
  {
    key: "rtx3070", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 (0x00002484) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ampere", tier: "mid",
    cpuPool: [8, 12, 16], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["2560x1440@1", "1920x1080@1", "1920x1080@1.25", "3440x1440@1", "1600x900@1"]
  },
  {
    key: "rtx3060ti", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Ti (0x00002489) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ampere", tier: "mid",
    cpuPool: [8, 12, 16], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["1920x1080@1", "2560x1440@1", "3440x1440@1", "1920x1080@1.25", "1600x900@1"]
  },
  {
    key: "rtx3060", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ampere", tier: "mid",
    cpuPool: [8, 12, 16], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["1920x1080@1", "2560x1440@1", "1920x1080@1.25", "1600x900@1", "1440x900@1"]
  },
  {
    key: "rtx3060-laptop", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU (0x00002560) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ampere", tier: "mid",
    cpuPool: [12, 16], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["1536x864@1.25", "1920x1080@1", "1920x1080@1.25", "2560x1440@1.25", "1440x900@1"]
  },
  {
    key: "rtx3050", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 (0x00002507) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ampere", tier: "entry",
    cpuPool: [6, 8, 12], osPool: ["win11-23h2", "win10", "win11-24h2"],
    screens: ["1920x1080@1", "1536x864@1.25", "1600x900@1", "1920x1080@1.25", "1440x900@1"]
  },
  {
    key: "rtx2060s", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 2060 SUPER (0x00001F06) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "turing", tier: "mid",
    cpuPool: [6, 8, 12], osPool: ["win10", "win11-23h2"],
    screens: ["1920x1080@1", "2560x1440@1", "1600x900@1", "1440x900@1", "1920x1080@1.25"]
  },
  {
    key: "rtx2060", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 2060 (0x00001F08) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "turing", tier: "mid",
    cpuPool: [6, 8, 12], osPool: ["win10", "win11-23h2"],
    screens: ["1920x1080@1", "1536x864@1.25", "1600x900@1", "2560x1440@1", "1440x900@1"]
  },
  {
    key: "gtx1660s", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce GTX 1660 SUPER (0x000021C4) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "turing", tier: "entry",
    cpuPool: [6, 8, 12], osPool: ["win10", "win11-23h2"],
    screens: ["1920x1080@1", "1600x900@1", "1440x900@1", "1920x1080@1.25", "1536x864@1.25"]
  },
  {
    key: "gtx1660ti", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce GTX 1660 Ti (0x00002182) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "turing", tier: "entry",
    cpuPool: [6, 8, 12], osPool: ["win10", "win11-23h2"],
    screens: ["1920x1080@1", "1536x864@1.25", "1600x900@1", "1440x900@1", "1920x1080@1.25"]
  },
  {
    key: "gtx1650", vendor: "nvidia", template: "nvidia-maxwell",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 (0x00001F82) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "turing", tier: "entry",
    cpuPool: [4, 6, 8], osPool: ["win10", "win11-23h2"],
    screens: ["1920x1080@1", "1536x864@1.25", "1600x900@1", "1440x900@1", "1366x768@1"]
  },

  // ======================== AMD (10 original real GPUs) ========================
  {
    key: "rx7900xt", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 7900 XT (0x0000744C) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-3", tier: "high",
    cpuPool: [12, 16, 24], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["2560x1440@1", "3440x1440@1", "1920x1080@1", "2560x1440@1.25", "1920x1080@1.25"]
  },
  {
    key: "rx7800xt", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 7800 XT (0x0000747E) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-3", tier: "high",
    cpuPool: [12, 16], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["2560x1440@1", "1920x1080@1", "3440x1440@1", "2560x1440@1.25", "1920x1080@1.25"]
  },
  {
    key: "rx7600", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 7600 (0x00007480) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-3", tier: "mid",
    cpuPool: [8, 12, 16], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["1920x1080@1", "2560x1440@1", "1920x1080@1.25", "1600x900@1", "1440x900@1"]
  },
  {
    key: "rx6800xt", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 6800 XT (0x000073BF) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-2", tier: "high",
    cpuPool: [12, 16], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["2560x1440@1", "3440x1440@1", "1920x1080@1", "2560x1440@1.25", "1920x1080@1.25"]
  },
  {
    key: "rx6700xt", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 6700 XT (0x000073DF) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-2", tier: "mid",
    cpuPool: [8, 12, 16], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["2560x1440@1", "1920x1080@1", "1920x1080@1.25", "1600x900@1", "2560x1440@1.25"]
  },
  {
    key: "rx6650xt", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 6650 XT (0x000073EF) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-2", tier: "mid",
    cpuPool: [8, 12], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["1920x1080@1", "2560x1440@1", "1600x900@1", "1920x1080@1.25", "1440x900@1"]
  },
  {
    key: "rx6600", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 6600 (0x000073FF) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-2", tier: "mid",
    cpuPool: [6, 8, 12], osPool: ["win11-23h2", "win10", "win11-24h2"],
    screens: ["1920x1080@1", "2560x1440@1", "1600x900@1", "1440x900@1", "1920x1080@1.25"]
  },
  {
    key: "rx5700xt", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 5700 XT (0x0000731F) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-1", tier: "mid",
    cpuPool: [8, 12], osPool: ["win10", "win11-23h2"],
    screens: ["1920x1080@1", "2560x1440@1", "1600x900@1", "1440x900@1", "1920x1080@1.25"]
  },
  {
    key: "rx580", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 580 2048SP (0x00006FDF) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "gcn-4", tier: "entry",
    cpuPool: [6, 8, 12], osPool: ["win10", "win11-23h2"],
    screens: ["1920x1080@1", "2560x1440@1", "1600x900@1", "1440x900@1", "1366x768@1"]
  },
  {
    key: "radeon-780m", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon 780M Graphics (0x000015BF) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-3", tier: "mid",
    cpuPool: [12, 16], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["1536x864@1.25", "1920x1080@1", "1920x1080@1.25", "2560x1440@1.25", "1440x900@1"]
  },

  // ======================== INTEL (8 original real GPUs) ========================
  {
    key: "arc-a770", vendor: "intel", template: "intel-uhd",
    webglVendor: "Google Inc. (Intel)",
    renderer: "ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics (0x000056A0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "intel", webgpuArch: "xe-hpg", tier: "mid",
    cpuPool: [12, 16], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["2560x1440@1", "1920x1080@1", "1920x1080@1.25", "2560x1440@1.25", "1600x900@1"]
  },
  {
    key: "arc-a750", vendor: "intel", template: "intel-uhd",
    webglVendor: "Google Inc. (Intel)",
    renderer: "ANGLE (Intel, Intel(R) Arc(TM) A750 Graphics (0x000056A1) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "intel", webgpuArch: "xe-hpg", tier: "mid",
    cpuPool: [8, 12, 16], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["1920x1080@1", "2560x1440@1", "1920x1080@1.25", "1600x900@1", "1440x900@1"]
  },
  {
    key: "iris-xe-11g", vendor: "intel", template: "intel-uhd",
    webglVendor: "Google Inc. (Intel)",
    renderer: "ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "intel", webgpuArch: "gen-12lp", tier: "office",
    cpuPool: [8, 12], osPool: ["win11-23h2", "win10", "win11-24h2"],
    screens: ["1536x864@1.25", "1920x1080@1", "1920x1080@1.25", "1440x900@1", "1366x768@1"]
  },
  {
    key: "iris-xe-12g", vendor: "intel", template: "intel-uhd",
    webglVendor: "Google Inc. (Intel)",
    renderer: "ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x000046A6) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "intel", webgpuArch: "gen-12lp", tier: "office",
    cpuPool: [12, 16], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["1536x864@1.25", "1920x1080@1", "1920x1080@1.25", "1600x900@1", "1440x900@1"]
  },
  {
    key: "uhd-770", vendor: "intel", template: "intel-uhd",
    webglVendor: "Google Inc. (Intel)",
    renderer: "ANGLE (Intel, Intel(R) UHD Graphics 770 (0x00004680) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "intel", webgpuArch: "gen-12lp", tier: "office",
    cpuPool: [12, 16, 20], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["1920x1080@1", "2560x1440@1", "1600x900@1", "1920x1080@1.25", "1440x900@1"]
  },
  {
    key: "uhd-730", vendor: "intel", template: "intel-uhd",
    webglVendor: "Google Inc. (Intel)",
    renderer: "ANGLE (Intel, Intel(R) UHD Graphics 730 (0x00004692) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "intel", webgpuArch: "gen-12lp", tier: "office",
    cpuPool: [8, 12], osPool: ["win11-23h2", "win10"],
    screens: ["1920x1080@1", "1600x900@1", "1536x864@1.25", "1440x900@1", "1366x768@1"]
  },
  {
    key: "uhd-11g", vendor: "intel", template: "intel-uhd",
    webglVendor: "Google Inc. (Intel)",
    renderer: "ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "intel", webgpuArch: "gen-12lp", tier: "office",
    cpuPool: [8, 12, 16], osPool: ["win10", "win11-23h2"],
    screens: ["1536x864@1.25", "1920x1080@1", "1600x900@1", "1440x900@1", "1366x768@1"]
  },
  {
    key: "uhd-630", vendor: "intel", template: "intel-uhd",
    webglVendor: "Google Inc. (Intel)",
    renderer: "ANGLE (Intel, Intel(R) UHD Graphics 630 (0x00003E92) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "intel", webgpuArch: "gen-9", tier: "office",
    cpuPool: [4, 6, 8], osPool: ["win10", "win11-23h2"],
    screens: ["1920x1080@1", "1600x900@1", "1440x900@1", "1536x864@1.25", "1366x768@1"]
  }
];

// ======================== EXPANDED 40 REAL GPUs (Indices 40..79 -> total 80 real GPUs!) ========================
const EXTRA_GPU_PROFILES = [
  // NVIDIA +20 real GPUs (RTX 50 / 40 / 30 / 20 / GTX 16 & 10 series desktop + laptop)
  {
    key: "rtx5090", vendor: "nvidia", template: "nvidia-ada",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 5090 (0x00002B85) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "blackwell", tier: "high",
    cpuPool: [16, 20, 24], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["2560x1440@1", "3440x1440@1", "3840x2160@1", "1920x1080@1", "2560x1080@1"]
  },
  {
    key: "rtx5080", vendor: "nvidia", template: "nvidia-ada",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 5080 (0x00002C02) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "blackwell", tier: "high",
    cpuPool: [12, 16, 20, 24], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["2560x1440@1", "3440x1440@1", "3840x2160@1", "1920x1080@1", "2560x1080@1"]
  },
  {
    key: "rtx5070ti", vendor: "nvidia", template: "nvidia-ada",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 5070 Ti (0x00002C05) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "blackwell", tier: "high",
    cpuPool: [12, 16, 20], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["2560x1440@1", "3440x1440@1", "1920x1080@1", "2560x1080@1", "1920x1200@1"]
  },
  {
    key: "rtx5070", vendor: "nvidia", template: "nvidia-ada",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 5070 (0x00002F04) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "blackwell", tier: "high",
    cpuPool: [8, 12, 16, 20], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["2560x1440@1", "1920x1080@1", "3440x1440@1", "2560x1080@1", "1920x1200@1"]
  },
  {
    key: "rtx4070tis", vendor: "nvidia", template: "nvidia-ada",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Ti SUPER (0x00002705) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ada", tier: "high",
    cpuPool: [12, 16, 20], osPool: ["win11-24h2", "win11-23h2", "win11-22h2"],
    screens: ["2560x1440@1", "3440x1440@1", "1920x1080@1", "3840x2160@1", "2560x1080@1"]
  },
  {
    key: "rtx4080-laptop", vendor: "nvidia", template: "nvidia-ada",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4080 Laptop GPU (0x000027E0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ada", tier: "high",
    cpuPool: [16, 20, 24], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["2560x1440@1", "1920x1200@1", "1920x1080@1", "1680x1050@1", "1600x900@1"]
  },
  {
    key: "rtx4070-laptop", vendor: "nvidia", template: "nvidia-ada",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002820) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ada", tier: "high",
    cpuPool: [12, 16, 20], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["2560x1440@1", "1920x1200@1", "1920x1080@1", "1680x1050@1", "1600x900@1"]
  },
  {
    key: "rtx3090", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3090 (0x00002204) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ampere", tier: "high",
    cpuPool: [12, 16, 20, 24], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["2560x1440@1", "3440x1440@1", "3840x2160@1", "1920x1080@1", "2560x1080@1"]
  },
  {
    key: "rtx3080ti", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3080 Ti (0x00002208) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ampere", tier: "high",
    cpuPool: [12, 16, 20], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["2560x1440@1", "3440x1440@1", "1920x1080@1", "3840x2160@1", "2560x1080@1"]
  },
  {
    key: "rtx3080-laptop", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3080 Laptop GPU (0x0000249C) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ampere", tier: "high",
    cpuPool: [12, 16], osPool: ["win11-23h2", "win11-22h2", "win10"],
    screens: ["2560x1440@1", "1920x1080@1", "1920x1200@1", "1680x1050@1", "1600x900@1"]
  },
  {
    key: "rtx3070-laptop", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Laptop GPU (0x0000249D) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ampere", tier: "mid",
    cpuPool: [8, 12, 16], osPool: ["win11-23h2", "win11-22h2", "win10"],
    screens: ["1920x1080@1", "2560x1440@1", "1920x1200@1", "1600x900@1", "1440x900@1"]
  },
  {
    key: "rtx3050ti-laptop", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Ti Laptop GPU (0x000025A0) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ampere", tier: "entry",
    cpuPool: [8, 12, 16], osPool: ["win11-23h2", "win11-22h2", "win10"],
    screens: ["1920x1080@1", "1920x1200@1", "1600x900@1", "1440x900@1", "1680x1050@1"]
  },
  {
    key: "rtx3050-laptop", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Laptop GPU (0x000025A2) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "ampere", tier: "entry",
    cpuPool: [8, 12], osPool: ["win11-23h2", "win11-22h2", "win10"],
    screens: ["1920x1080@1", "1600x900@1", "1440x900@1", "1920x1200@1", "1366x768@1"]
  },
  {
    key: "rtx2080s", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 2080 SUPER (0x00001E81) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "turing", tier: "high",
    cpuPool: [8, 12, 16], osPool: ["win10", "win11-23h2", "win11-22h2"],
    screens: ["2560x1440@1", "1920x1080@1", "3440x1440@1", "2560x1080@1", "1680x1050@1"]
  },
  {
    key: "rtx2070s", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 2070 SUPER (0x00001E84) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "turing", tier: "mid",
    cpuPool: [8, 12, 16], osPool: ["win10", "win11-23h2", "win11-22h2"],
    screens: ["2560x1440@1", "1920x1080@1", "2560x1080@1", "1600x900@1", "1680x1050@1"]
  },
  {
    key: "rtx2070", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 2070 (0x00001F02) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "turing", tier: "mid",
    cpuPool: [6, 8, 12], osPool: ["win10", "win11-23h2", "win11-22h2"],
    screens: ["1920x1080@1", "2560x1440@1", "1600x900@1", "1680x1050@1", "1440x900@1"]
  },
  {
    key: "gtx1660", vendor: "nvidia", template: "nvidia-ampere",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce GTX 1660 (0x00002184) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "turing", tier: "entry",
    cpuPool: [6, 8, 12], osPool: ["win10", "win11-22h2", "win11-23h2"],
    screens: ["1920x1080@1", "1600x900@1", "1680x1050@1", "1440x900@1", "1366x768@1"]
  },
  {
    key: "gtx1650s", vendor: "nvidia", template: "nvidia-maxwell",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 SUPER (0x00002187) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "turing", tier: "entry",
    cpuPool: [4, 6, 8], osPool: ["win10", "win11-22h2", "win11-23h2"],
    screens: ["1920x1080@1", "1600x900@1", "1440x900@1", "1680x1050@1", "1366x768@1"]
  },
  {
    key: "gtx1080ti", vendor: "nvidia", template: "nvidia-maxwell",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce GTX 1080 Ti (0x00001B06) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "pascal", tier: "mid",
    cpuPool: [8, 12, 16], osPool: ["win10", "win11-22h2"],
    screens: ["2560x1440@1", "1920x1080@1", "3440x1440@1", "1680x1050@1", "1600x900@1"]
  },
  {
    key: "gtx1060", vendor: "nvidia", template: "nvidia-maxwell",
    webglVendor: "Google Inc. (NVIDIA)",
    renderer: "ANGLE (NVIDIA, NVIDIA GeForce GTX 1060 6GB (0x00001C03) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "nvidia", webgpuArch: "pascal", tier: "entry",
    cpuPool: [4, 6, 8], osPool: ["win10", "win11-22h2"],
    screens: ["1920x1080@1", "1600x900@1", "1680x1050@1", "1440x900@1", "1366x768@1"]
  },

  // AMD +12 real GPUs
  {
    key: "rx7900xtx", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 7900 XTX (0x0000744C) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-3", tier: "high",
    cpuPool: [12, 16, 24], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["2560x1440@1", "3440x1440@1", "3840x2160@1", "1920x1080@1", "2560x1080@1"]
  },
  {
    key: "rx7900gre", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 7900 GRE (0x0000744C) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-3", tier: "high",
    cpuPool: [12, 16], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["2560x1440@1", "3440x1440@1", "1920x1080@1", "2560x1080@1", "1920x1200@1"]
  },
  {
    key: "rx7700xt", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 7700 XT (0x0000747E) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-3", tier: "mid",
    cpuPool: [8, 12, 16], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["2560x1440@1", "1920x1080@1", "2560x1080@1", "1920x1200@1", "1600x900@1"]
  },
  {
    key: "rx7600xt", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 7600 XT (0x00007480) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-3", tier: "mid",
    cpuPool: [8, 12, 16], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["1920x1080@1", "2560x1440@1", "1920x1200@1", "1600x900@1", "1680x1050@1"]
  },
  {
    key: "rx6950xt", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 6950 XT (0x000073A5) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-2", tier: "high",
    cpuPool: [12, 16, 24], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["2560x1440@1", "3440x1440@1", "1920x1080@1", "3840x2160@1", "2560x1080@1"]
  },
  {
    key: "rx6900xt", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 6900 XT (0x000073BF) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-2", tier: "high",
    cpuPool: [12, 16], osPool: ["win11-23h2", "win11-22h2", "win10"],
    screens: ["2560x1440@1", "3440x1440@1", "1920x1080@1", "2560x1080@1", "1920x1200@1"]
  },
  {
    key: "rx6750xt", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 6750 XT (0x000073DF) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-2", tier: "mid",
    cpuPool: [8, 12, 16], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["2560x1440@1", "1920x1080@1", "2560x1080@1", "1680x1050@1", "1600x900@1"]
  },
  {
    key: "rx6600xt", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 6600 XT (0x000073FF) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-2", tier: "mid",
    cpuPool: [6, 8, 12], osPool: ["win11-23h2", "win11-22h2", "win10"],
    screens: ["1920x1080@1", "2560x1440@1", "1680x1050@1", "1600x900@1", "1440x900@1"]
  },
  {
    key: "rx6500xt", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 6500 XT (0x0000743F) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-2", tier: "entry",
    cpuPool: [6, 8, 12], osPool: ["win11-23h2", "win10", "win11-22h2"],
    screens: ["1920x1080@1", "1600x900@1", "1440x900@1", "1680x1050@1", "1366x768@1"]
  },
  {
    key: "rx5600xt", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 5600 XT (0x0000731F) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-1", tier: "mid",
    cpuPool: [6, 8, 12], osPool: ["win10", "win11-22h2", "win11-23h2"],
    screens: ["1920x1080@1", "2560x1440@1", "1600x900@1", "1680x1050@1", "1440x900@1"]
  },
  {
    key: "rx570", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon RX 570 Series (0x000067DF) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "gcn-4", tier: "entry",
    cpuPool: [4, 6, 8], osPool: ["win10", "win11-22h2"],
    screens: ["1920x1080@1", "1600x900@1", "1680x1050@1", "1440x900@1", "1366x768@1"]
  },
  {
    key: "radeon-680m", vendor: "amd", template: "amd-rx",
    webglVendor: "Google Inc. (AMD)",
    renderer: "ANGLE (AMD, AMD Radeon 680M Graphics (0x00001681) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "amd", webgpuArch: "rdna-2", tier: "office",
    cpuPool: [8, 12, 16], osPool: ["win11-24h2", "win11-23h2", "win11-22h2"],
    screens: ["1920x1080@1", "1920x1200@1", "1600x900@1", "1440x900@1", "1680x1050@1"]
  },

  // INTEL +8 real GPUs
  {
    key: "arc-b580", vendor: "intel", template: "intel-uhd",
    webglVendor: "Google Inc. (Intel)",
    renderer: "ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics (0x0000E20B) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "intel", webgpuArch: "xe-2", tier: "mid",
    cpuPool: [8, 12, 16], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["2560x1440@1", "1920x1080@1", "2560x1080@1", "1920x1200@1", "1600x900@1"]
  },
  {
    key: "arc-a580", vendor: "intel", template: "intel-uhd",
    webglVendor: "Google Inc. (Intel)",
    renderer: "ANGLE (Intel, Intel(R) Arc(TM) A580 Graphics (0x000056A2) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "intel", webgpuArch: "xe-hpg", tier: "mid",
    cpuPool: [8, 12, 16], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["1920x1080@1", "2560x1440@1", "1600x900@1", "1680x1050@1", "1440x900@1"]
  },
  {
    key: "arc-a380", vendor: "intel", template: "intel-uhd",
    webglVendor: "Google Inc. (Intel)",
    renderer: "ANGLE (Intel, Intel(R) Arc(TM) A380 Graphics (0x000056A5) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "intel", webgpuArch: "xe-hpg", tier: "entry",
    cpuPool: [6, 8, 12], osPool: ["win11-24h2", "win11-23h2", "win10"],
    screens: ["1920x1080@1", "1600x900@1", "1680x1050@1", "1440x900@1", "1366x768@1"]
  },
  {
    key: "arc-igpu-mtl", vendor: "intel", template: "intel-uhd",
    webglVendor: "Google Inc. (Intel)",
    renderer: "ANGLE (Intel, Intel(R) Arc(TM) Graphics (0x00007D55) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "intel", webgpuArch: "xe-lpg", tier: "office",
    cpuPool: [12, 16, 20], osPool: ["win11-24h2", "win11-23h2"],
    screens: ["1920x1200@1", "1920x1080@1", "2560x1440@1", "1600x900@1", "1440x900@1"]
  },
  {
    key: "uhd-750", vendor: "intel", template: "intel-uhd",
    webglVendor: "Google Inc. (Intel)",
    renderer: "ANGLE (Intel, Intel(R) UHD Graphics 750 (0x00004C8A) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "intel", webgpuArch: "gen-12lp", tier: "office",
    cpuPool: [8, 12, 16], osPool: ["win11-23h2", "win11-22h2", "win10"],
    screens: ["1920x1080@1", "1600x900@1", "1680x1050@1", "1440x900@1", "1366x768@1"]
  },
  {
    key: "uhd-710", vendor: "intel", template: "intel-uhd",
    webglVendor: "Google Inc. (Intel)",
    renderer: "ANGLE (Intel, Intel(R) UHD Graphics 710 (0x00004693) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "intel", webgpuArch: "gen-12lp", tier: "office",
    cpuPool: [4, 6, 8], osPool: ["win11-23h2", "win11-22h2", "win10"],
    screens: ["1920x1080@1", "1600x900@1", "1440x900@1", "1680x1050@1", "1366x768@1"]
  },
  {
    key: "uhd-620", vendor: "intel", template: "intel-uhd",
    webglVendor: "Google Inc. (Intel)",
    renderer: "ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "intel", webgpuArch: "gen-9", tier: "office",
    cpuPool: [4, 8], osPool: ["win10", "win11-22h2"],
    screens: ["1920x1080@1", "1600x900@1", "1440x900@1", "1366x768@1", "1680x1050@1"]
  },
  {
    key: "iris-plus-10g", vendor: "intel", template: "intel-uhd",
    webglVendor: "Google Inc. (Intel)",
    renderer: "ANGLE (Intel, Intel(R) Iris(R) Plus Graphics (0x00008A52) Direct3D11 vs_5_0 ps_5_0, D3D11)",
    webgpuVendor: "intel", webgpuArch: "gen-11", tier: "office",
    cpuPool: [4, 8], osPool: ["win10", "win11-22h2", "win11-23h2"],
    screens: ["1920x1080@1", "1920x1200@1", "1600x900@1", "1440x900@1", "1366x768@1"]
  }
];

const OS_SPECS = {
  "win10": {
    osVersion: "10",
    chPlatformVersion: "10.0.0",
    taskbar: 40,
    outerMinusInnerH: 87,
    outerMinusInnerW: 0,
    label: "Win10"
  },
  "win11-22h2": {
    osVersion: "11",
    chPlatformVersion: "14.0.0",
    taskbar: 48,
    outerMinusInnerH: 99,
    outerMinusInnerW: 0,
    label: "Win11 22H2"
  },
  "win11-23h2": {
    osVersion: "11",
    chPlatformVersion: "15.0.0",
    taskbar: 48,
    outerMinusInnerH: 105,
    outerMinusInnerW: 0,
    label: "Win11 23H2"
  },
  "win11-24h2": {
    osVersion: "11",
    chPlatformVersion: "19.0.0",
    taskbar: 48,
    outerMinusInnerH: 95,
    outerMinusInnerW: 16,
    label: "Win11 24H2"
  }
};

// Realistic @1 desktop screen pools by GPU tier for the expanded 800 personas (never 1.25x!)
const EXPANDED_SCREENS_BY_TIER = {
  high:   ["2560x1440@1", "3440x1440@1", "1920x1080@1", "3840x2160@1", "2560x1080@1", "1920x1200@1", "2560x1440@1", "1920x1080@1", "3440x1440@1", "1680x1050@1"],
  mid:    ["1920x1080@1", "2560x1440@1", "1920x1200@1", "2560x1080@1", "1680x1050@1", "1600x900@1",  "1440x900@1",  "1920x1080@1", "2560x1440@1", "1920x1080@1"],
  entry:  ["1920x1080@1", "1600x900@1",  "1680x1050@1", "1440x900@1",  "1366x768@1",  "1920x1200@1", "1920x1080@1", "1600x900@1",  "1440x900@1",  "1680x1050@1"],
  office: ["1920x1080@1", "1920x1200@1", "1600x900@1",  "1680x1050@1", "1440x900@1",  "1366x768@1",  "2560x1440@1", "1920x1080@1", "1600x900@1",  "1440x900@1"]
};

// Realistic Windows WASAPI audio variants
const AUDIO_VARIANTS = [
  { sample_rate: 48000, base_latency: 0.01, output_latency: 0.02 },
  { sample_rate: 48000, base_latency: 0.0106667, output_latency: 0.0213333 },
  { sample_rate: 44100, base_latency: 0.0101587, output_latency: 0.0203175 },
  { sample_rate: 48000, base_latency: 0.0053333, output_latency: 0.016 },
  { sample_rate: 44100, base_latency: 0.01161, output_latency: 0.02322 }
];

// Subtle authentic US-Windows optional font subsets (zero Chinese host fonts)
const EXTRA_FONT_PACKS = [
  [],
  ["Calibri", "Cambria", "Candara", "Consolas"],
  ["Bahnschrift", "Segoe UI Variable", "Cascadia Mono"],
  ["Georgia", "Trebuchet MS", "Verdana", "Tahoma"],
  ["Corbel", "Constantia", "Franklin Gothic Medium"]
];

function parseScreenSpec(str, taskbar) {
  const m = String(str).match(/^(\d+)x(\d+)@([\d.]+)$/);
  const width = m ? Number(m[1]) : 1920;
  const height = m ? Number(m[2]) : 1080;
  const dpr = m ? Number(m[3]) : 1.0;
  return {
    width,
    height,
    avail_width: width,
    avail_height: height - taskbar,
    color_depth: 24,
    device_pixel_ratio: dpr
  };
}

function shortGpuLabel(renderer) {
  const m = String(renderer).match(/ANGLE \([^,]+,\s*([^(]+)\s*\(0x/i);
  return m ? m[1].trim() : renderer;
}

function buildPersonaEntry({ id, g, tpl, gpuShort, osSpec, screen, cores, audio, extraFonts }) {
  const memGb = cores <= 4 ? 4 : 8;
  const webgpuBase = tpl.gpu?.webgpu || null;
  const baseFonts = Array.isArray(tpl.fonts) ? tpl.fonts : [];
  const mergedFonts = extraFonts && extraFonts.length
    ? Array.from(new Set([...baseFonts, ...extraFonts]))
    : [...baseFonts];
  return {
    id,
    label: `${gpuShort} · ${osSpec.label} · ${screen.width}×${screen.height}@${screen.device_pixel_ratio} · ${cores}核/${memGb}G`,
    vendor: g.vendor,
    tier: g.tier,
    os: {
      name: "Windows",
      version: osSpec.osVersion,
      arch: "x86_64",
      user_agent_template: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/{CHROME_MAJOR}.0.0.0 Safari/537.36",
      platform: "Win32",
      ch_platform: "Windows",
      ch_platform_version: osSpec.chPlatformVersion,
      ch_architecture: "x86",
      ch_bitness: "64"
    },
    gpu: {
      webgl_vendor: g.webglVendor,
      webgl_renderer: g.renderer,
      webgl_params: { ...(tpl.gpu?.webgl_params || {}) },
      webgl_extensions: [...(tpl.gpu?.webgl_extensions || [])],
      webgl1_extensions: [...(tpl.gpu?.webgl1_extensions || [])],
      webgl2_extensions: [...(tpl.gpu?.webgl2_extensions || [])],
      webgpu: webgpuBase ? {
        vendor: g.webgpuVendor,
        architecture: g.webgpuArch,
        device: "",
        description: "",
        limits: { ...(webgpuBase.limits || {}) },
        features: [...(webgpuBase.features || [])]
      } : null
    },
    screen,
    chrome_metrics: {
      outer_minus_inner_height: osSpec.outerMinusInnerH,
      outer_minus_inner_width: osSpec.outerMinusInnerW,
      scrollbar_width: 15
    },
    cpu: { cores },
    memory_gb: memGb,
    max_touch_points: 0,
    fonts: mergedFonts,
    audio: audio || {
      sample_rate: tpl.audio?.sample_rate || 48000,
      base_latency: tpl.audio?.base_latency || 0.01,
      output_latency: tpl.audio?.output_latency || 0.02
    }
  };
}

/**
 * Build exactly 1,000 authentic Windows hardware personas:
 * - Part A (200): 40 original GPUs x v1..v5 (100% identical IDs to legacy 200-catalog)
 * - Part B (400): 40 original GPUs x v6..v15 (10 new @1 OS/screen/CPU/audio/font variants each)
 * - Part C (400): 40 newly added GPUs x v1..v10 (10 new @1 OS/screen/CPU/audio/font variants each)
 */
function build1000Catalog(baseTemplates) {
  const byTemplate = {
    "nvidia-ada": baseTemplates["windows-11-rtx4060-1920x1080"],
    "nvidia-ampere": baseTemplates["windows-19-rtx-3060-1920x1080"] || baseTemplates["windows-11-rtx4060-1920x1080"],
    "nvidia-maxwell": baseTemplates["windows-10-gtx-950-1920x1080"] || baseTemplates["windows-11-rtx4060-1920x1080"],
    "amd-rx": baseTemplates["windows-19-radeon-rx-2560x1440"] || baseTemplates["windows-11-rtx4060-1920x1080"],
    "intel-uhd": baseTemplates["windows-10-uhd-graphics-1536x864"] || baseTemplates["windows-11-rtx4060-1920x1080"]
  };

  const catalog = [];
  const usedIds = new Set();

  // Part A: Original 40 GPUs x v1..v5 = 200 personas (EXACT backward-compatible IDs!)
  for (let gIdx = 0; gIdx < GPU_PROFILES.length; gIdx++) {
    const g = GPU_PROFILES[gIdx];
    const tpl = byTemplate[g.template] || Object.values(baseTemplates)[0];
    if (!tpl) continue;
    const gpuShort = shortGpuLabel(g.renderer);
    for (let v = 0; v < 5; v++) {
      const osKey = g.osPool[(gIdx + v) % g.osPool.length];
      const osSpec = OS_SPECS[osKey];
      const scrKey = g.screens[v % g.screens.length];
      const screen = parseScreenSpec(scrKey, osSpec.taskbar);
      const cores = g.cpuPool[(gIdx + v) % g.cpuPool.length];
      const id = `win${osSpec.osVersion}-${g.key}-${screen.width}x${screen.height}-v${v + 1}`;
      usedIds.add(id);
      catalog.push(buildPersonaEntry({ id, g, tpl, gpuShort, osSpec, screen, cores }));
    }
  }

  // Part B: Original 40 GPUs x v6..v15 = 400 expanded @1 personas
  const extOsFallback = ["win11-24h2", "win11-23h2", "win11-22h2", "win10"];
  for (let gIdx = 0; gIdx < GPU_PROFILES.length; gIdx++) {
    const g = GPU_PROFILES[gIdx];
    const tpl = byTemplate[g.template] || Object.values(baseTemplates)[0];
    if (!tpl) continue;
    const gpuShort = shortGpuLabel(g.renderer);
    const tierScreens = EXPANDED_SCREENS_BY_TIER[g.tier] || EXPANDED_SCREENS_BY_TIER.mid;
    const osPoolExt = Array.from(new Set([...g.osPool, ...(g.osPool.includes("win11-23h2") ? ["win11-22h2"] : [])]));
    for (let k = 0; k < 10; k++) {
      const vNum = 6 + k;
      const osKey = osPoolExt[(gIdx * 3 + k) % osPoolExt.length] || extOsFallback[k % extOsFallback.length];
      const osSpec = OS_SPECS[osKey];
      const scrKey = tierScreens[(gIdx + k) % tierScreens.length];
      const screen = parseScreenSpec(scrKey, osSpec.taskbar);
      const cores = g.cpuPool[(gIdx + k * 2 + 1) % g.cpuPool.length];
      const audio = AUDIO_VARIANTS[(gIdx + k) % AUDIO_VARIANTS.length];
      const extraFonts = EXTRA_FONT_PACKS[(gIdx + k) % EXTRA_FONT_PACKS.length];
      const id = `win${osSpec.osVersion}-${g.key}-${screen.width}x${screen.height}-v${vNum}`;
      if (!usedIds.has(id)) {
        usedIds.add(id);
        catalog.push(buildPersonaEntry({ id, g, tpl, gpuShort, osSpec, screen, cores, audio, extraFonts }));
      }
    }
  }

  // Part C: 40 newly added authentic GPUs x v1..v10 = 400 expanded @1 personas
  for (let eIdx = 0; eIdx < EXTRA_GPU_PROFILES.length; eIdx++) {
    const g = EXTRA_GPU_PROFILES[eIdx];
    const tpl = byTemplate[g.template] || Object.values(baseTemplates)[0];
    if (!tpl) continue;
    const gpuShort = shortGpuLabel(g.renderer);
    const tierScreens = EXPANDED_SCREENS_BY_TIER[g.tier] || EXPANDED_SCREENS_BY_TIER.mid;
    for (let k = 0; k < 10; k++) {
      const vNum = k + 1;
      const osKey = g.osPool[(eIdx + k) % g.osPool.length];
      const osSpec = OS_SPECS[osKey];
      const scrKey = k < g.screens.length ? g.screens[k] : tierScreens[(eIdx + k) % tierScreens.length];
      const screen = parseScreenSpec(scrKey, osSpec.taskbar);
      const cores = g.cpuPool[(eIdx + k) % g.cpuPool.length];
      const audio = AUDIO_VARIANTS[(eIdx * 2 + k) % AUDIO_VARIANTS.length];
      const extraFonts = EXTRA_FONT_PACKS[(eIdx + k) % EXTRA_FONT_PACKS.length];
      const id = `win${osSpec.osVersion}-${g.key}-${screen.width}x${screen.height}-v${vNum}`;
      if (!usedIds.has(id)) {
        usedIds.add(id);
        catalog.push(buildPersonaEntry({ id, g, tpl, gpuShort, osSpec, screen, cores, audio, extraFonts }));
      }
    }
  }

  return catalog;
}

const ALL_GPU_PROFILES = [...GPU_PROFILES, ...EXTRA_GPU_PROFILES];

module.exports = {
  GPU_PROFILES: ALL_GPU_PROFILES,
  ORIGINAL_GPU_PROFILES: GPU_PROFILES,
  EXTRA_GPU_PROFILES,
  build1000Catalog,
  // Backward-compatible alias
  build200Catalog: build1000Catalog
};
