// Nướng hình: node art/bake.mjs [nhanh]   ("nhanh": chỉ nướng mô hình khối, bỏ lính và cây)
// Đóng gói art/page.js, mở bằng Chrome không giao diện, lấy kết quả ghi vào src/assets/.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import esbuild from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, "../src/assets");
const tmp = mkdtempSync(path.join(tmpdir(), "nuong-"));
const chrome = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
await esbuild.build({ entryPoints: [path.join(here, "page.js")], bundle: true, format: "esm", outfile: path.join(tmp, "page.js"), target: "es2022", logLevel: "error", loader: { ".glb": "base64", ".webp": "dataurl" } });
writeFileSync(path.join(tmp, "index.html"), '<!doctype html><meta charset="utf-8"><script type="module" src="page.js"></script>');
const port = 9500 + Math.floor(Math.random() * 300);
const p = spawn(chrome, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(tmp, "ho-so")}`, "--allow-file-access-from-files", "--ignore-gpu-blocklist", "--use-angle=d3d11", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let t;
for (let i = 0; i < 60 && !t; i++) {
  await sleep(200);
  try {
    t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((a) => a.type === "page");
  } catch {}
}
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let n = 0;
const wait = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id) wait.get(m.id)?.(m);
  else if (m.method === "Runtime.exceptionThrown") console.log("LỖI", m.params.exceptionDetails.exception?.description);
};
const send = (method, params = {}) => new Promise((r) => (wait.set(++n, r), ws.send(JSON.stringify({ id: n, method, params }))));
const js = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) console.log("LỖI", r.result.exceptionDetails.exception?.description);
  return r.result?.result?.value;
};
await send("Runtime.enable");
await send("Page.enable");
await send("Page.navigate", { url: "file:///" + path.join(tmp, "index.html").replaceAll("\\", "/") });
for (let i = 0; i < 100 && !(await js("window.san===true")); i++) await sleep(100);
console.log(await js(`nuong(${JSON.stringify(process.argv[2] ?? "")})`));
for (const k of (await js("Object.keys(RA)")) ?? []) {
  let b = Buffer.from(await js(`layFile(${JSON.stringify(k)})`), "base64");
  const f = k.endsWith(".bin") ? k + ".gz" : k;
  if (f !== k) b = gzipSync(b, { level: 9 });
  writeFileSync(path.join(out, f), b);
  console.log(f, (b.length / 1024).toFixed(0) + " KB");
}
ws.close();
p.kill();
await sleep(500);
rmSync(tmp, { recursive: true, force: true });
