#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(__dirname, "../src");
const outAsar = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.resolve(__dirname, "../dist/app.asar");

console.log("[MatrixDesk] Packing ASAR:", srcDir, "->", outAsar);
execFileSync(
  process.platform === "win32" ? "npx.cmd" : "npx",
  [
    "@electron/asar",
    "pack",
    srcDir,
    outAsar,
    "--unpack",
    "{**/node_modules/playwright-core/**/*,**/node_modules/ssh2/**/*,**/node_modules/asn1/**/*}"
  ],
  { stdio: "inherit" }
);
console.log("[MatrixDesk] Done:", outAsar);
