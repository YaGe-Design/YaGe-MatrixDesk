#!/usr/bin/env node
"use strict";

/**
 * MatrixDesk Native MCP Server (JSON-RPC 2.0 over stdio, zero external deps).
 *
 * Connects Antigravity / Claude / Cursor / OpenClaw directly to MatrixDesk's
 * local HTTP API (default auto-discovered from matrixdesk.db or env vars):
 *   MATRIXDESK_API_URL   (default: http://127.0.0.1:<port from settings>)
 *   MATRIXDESK_API_TOKEN (default: auto-read from matrixdesk.db settings.apiToken)
 */

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const __mcpDir = path.dirname(fileURLToPath(import.meta.url));

function discoverDbPath() {
  const explicit = String(process.env.MATRIXDESK_DB || "").trim();
  if (explicit && fs.existsSync(explicit)) return explicit;
  const candidates = [
    process.env.MATRIXDESK_DATA ? path.join(process.env.MATRIXDESK_DATA, "matrixdesk.db") : "",
    path.resolve(__mcpDir, "../../../Data/matrixdesk.db"),
    path.resolve(__mcpDir, "../../data/matrixdesk.db"),
    path.resolve(__mcpDir, "../Data/matrixdesk.db"),
    process.env.APPDATA ? path.join(process.env.APPDATA, "MatrixDesk", "data", "matrixdesk.db") : ""
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return "";
}

function resolveApiCreds() {
  let apiUrl = String(process.env.MATRIXDESK_API_URL || "").trim().replace(/\/+$/, "");
  let token = String(process.env.MATRIXDESK_API_TOKEN || "").trim();
  const dbPath = discoverDbPath();

  if ((!apiUrl || !token) && dbPath) {
    const tmp = path.join(os.tmpdir(), `md-mcp-ro-${process.pid}-${Date.now()}.db`);
    try {
      fs.copyFileSync(dbPath, tmp);
      for (const suf of ["-wal", "-shm"]) {
        if (fs.existsSync(dbPath + suf)) {
          try { fs.copyFileSync(dbPath + suf, tmp + suf); } catch {}
        }
      }
      const db = new DatabaseSync(tmp, { readOnly: true });
      if (!apiUrl) {
        const pr = db.prepare("SELECT value FROM settings WHERE key='apiPort'").get();
        const port = pr ? Number(JSON.parse(pr.value)) : 42222;
        apiUrl = `http://127.0.0.1:${port || 42222}`;
      }
      if (!token) {
        const tr = db.prepare("SELECT value FROM settings WHERE key='apiToken'").get();
        if (tr) token = String(JSON.parse(tr.value) || "");
      }
      db.close();
    } catch {
    } finally {
      for (const suf of ["", "-wal", "-shm"]) {
        try { fs.unlinkSync(tmp + suf); } catch {}
      }
    }
  }
  return { apiUrl: apiUrl || "http://127.0.0.1:42222", token };
}

async function apiFetch(route, method = "GET", body = null, timeoutMs = 120000) {
  const { apiUrl, token } = resolveApiCreds();
  const headers = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (body !== null) headers["Content-Type"] = "application/json";
  const r = await fetch(`${apiUrl}${route}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeoutMs)
  });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch { json = { raw: text }; }
  if (!r.ok) {
    throw new Error(json?.message || `HTTP ${r.status}: ${text.slice(0, 200)}`);
  }
  return json;
}

const TOOLS = [
  {
    name: "matrixdesk_list_envs",
    description: "列出 MatrixDesk 中所有浏览器环境（ID、短 ID、名称、平台、运行状态、是否有 Cookie、同 IP 冲突预警）。",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "matrixdesk_start_env",
    description: "启动指定 MatrixDesk 浏览器环境（自动走 fury-core 158 C++ 独立指纹与代理防泄漏门禁）。",
    inputSchema: {
      type: "object",
      properties: { env_id: { type: "string", description: "环境 ID、shortId 或名称（如 TK-01）" } },
      required: ["env_id"]
    }
  },
  {
    name: "matrixdesk_stop_env",
    description: "优雅关闭指定 MatrixDesk 浏览器环境（确保 Cookie 正常落盘）。",
    inputSchema: {
      type: "object",
      properties: { env_id: { type: "string", description: "环境 ID、shortId 或名称" } },
      required: ["env_id"]
    }
  },
  {
    name: "matrixdesk_snapshot",
    description: "零 Playwright 懒挂载获取当前活动标签页的语义可访问性快照（返回 [e1]/[e2] 编号交互元素与页面摘要，无需 CSS 选择器）。",
    inputSchema: {
      type: "object",
      properties: {
        env_id: { type: "string", description: "运行中的环境 ID、shortId 或名称" },
        max_elements: { type: "integer", description: "最多返回交互元素数（默认 60）" }
      },
      required: ["env_id"]
    }
  },
  {
    name: "matrixdesk_human_act",
    description: "在指定环境执行拟人化语义操作（贝塞尔鼠标轨迹点击、拟人节律打字、平滑滚轮、文件上传、页面提取等），操作完毕自动断开 CDP。",
    inputSchema: {
      type: "object",
      properties: {
        env_id: { type: "string" },
        type: { type: "string", enum: ["click", "type", "scroll", "navigate", "wait", "press", "upload", "extract"] },
        ref: { type: "string", description: "来自 snapshot 的元素编号，如 e1" },
        target: { type: "string", description: "语义目标文本或无障碍名称（可替代 ref）" },
        role: { type: "string", description: "可选 ARIA 角色过滤（button / textbox / link）" },
        text: { type: "string", description: "type 时要输入的文本" },
        clear: { type: "boolean", description: "type 前是否清空原内容" },
        submit: { type: "boolean", description: "type 后是否按回车" },
        url: { type: "string", description: "navigate 目标网址" },
        deltaY: { type: "number", description: "scroll 滚动像素" },
        key: { type: "string", description: "press 按键名（Enter / Escape / ArrowDown 等）" },
        file: { type: "string", description: "upload 本地文件绝对路径" }
      },
      required: ["env_id", "type"]
    }
  },
  {
    name: "matrixdesk_screenshot",
    description: "截取指定运行中环境当前活动标签页的 PNG 截图。",
    inputSchema: {
      type: "object",
      properties: { env_id: { type: "string" } },
      required: ["env_id"]
    }
  },
  {
    name: "matrixdesk_run_workflow",
    description: "执行内置 AI 原生自适应工作流：ai_warmup（自适应养号）、ai_batch_publish（TikTok 视频上传与发布）、ai_scrape_engage（竞品采集与评论互动）、ai_goal（自然语言 AI 目标）。",
    inputSchema: {
      type: "object",
      properties: {
        env_id: { type: "string" },
        workflow: { type: "string", enum: ["ai_warmup", "ai_batch_publish", "ai_scrape_engage", "ai_goal"] },
        params: { type: "object", description: "工作流参数（如 rounds/likeProb、videoPath/caption、url/comment、goal）" }
      },
      required: ["env_id", "workflow"]
    }
  },
  {
    name: "matrixdesk_check_ip_collisions",
    description: "扫描全库所有环境的代理出口 IP，检出同平台共用同一出口 IP 的高风险账号碰撞清单。",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "matrixdesk_list_personas",
    description: "列出 MatrixDesk 内置的 1000 套真实 Windows 硬件指纹画像（GPU / OS / 分辨率 / 核心数 / 内存），可按关键字过滤。",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string", description: "可选过滤关键词，如 rtx4070 / iris / rx7600" } }
    }
  },
  {
    name: "matrixdesk_export_cookies",
    description: "导出指定一个或多个环境的实时 Cookies（运行中通过懒挂载 CDP 读取，空闲读取库内存档）。",
    inputSchema: {
      type: "object",
      properties: { env_ids: { type: "array", items: { type: "string" } } },
      required: ["env_ids"]
    }
  }
];

async function handleToolCall(name, args = {}) {
  if (name === "matrixdesk_list_envs") {
    return await apiFetch("/api/v1/env/list");
  }
  if (name === "matrixdesk_start_env") {
    return await apiFetch("/api/v1/browser/start", "POST", { env_id: args.env_id });
  }
  if (name === "matrixdesk_stop_env") {
    return await apiFetch("/api/v1/browser/stop", "POST", { env_id: args.env_id });
  }
  if (name === "matrixdesk_snapshot") {
    return await apiFetch("/api/v1/ai/snapshot", "POST", { env_id: args.env_id, maxElements: args.max_elements || 60 });
  }
  if (name === "matrixdesk_human_act") {
    const { env_id, ...action } = args;
    return await apiFetch("/api/v1/ai/act", "POST", { env_id, action });
  }
  if (name === "matrixdesk_screenshot") {
    return await apiFetch("/api/v1/ai/screenshot", "POST", { env_id: args.env_id });
  }
  if (name === "matrixdesk_run_workflow") {
    return await apiFetch("/api/v1/ai/workflow", "POST", { env_id: args.env_id, workflow: args.workflow, params: args.params || {} }, 300000);
  }
  if (name === "matrixdesk_check_ip_collisions") {
    return await apiFetch("/api/v1/proxy/collisions");
  }
  if (name === "matrixdesk_list_personas") {
    const q = args.query ? `?q=${encodeURIComponent(args.query)}` : "";
    return await apiFetch("/api/v1/personas" + q);
  }
  if (name === "matrixdesk_export_cookies") {
    return await apiFetch("/api/v1/cookies/export", "POST", { env_ids: args.env_ids || [] });
  }
  throw new Error("Unknown tool: " + name);
}

function sendMsg(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try { req = JSON.parse(trimmed); } catch { return; }
  const id = req.id;
  const method = req.method;

  if (method === "notifications/initialized") return;

  try {
    if (method === "initialize") {
      sendMsg({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "matrixdesk-mcp", version: "1.0.0" }
        }
      });
      return;
    }
    if (method === "tools/list") {
      sendMsg({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
      return;
    }
    if (method === "tools/call") {
      const { name, arguments: toolArgs } = req.params || {};
      const out = await handleToolCall(name, toolArgs || {});
      if (name === "matrixdesk_screenshot" && out?.data?.dataBase64) {
        sendMsg({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "image", data: out.data.dataBase64, mimeType: "image/png" }]
          }
        });
      } else {
        sendMsg({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(out, null, 2) }]
          }
        });
      }
      return;
    }
    if (id !== undefined) {
      sendMsg({ jsonrpc: "2.0", id, error: { code: -32601, message: "Method not found: " + method } });
    }
  } catch (e) {
    if (id !== undefined) {
      sendMsg({
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{ type: "text", text: "Error: " + (e?.message || String(e)) }]
        }
      });
    }
  }
});
