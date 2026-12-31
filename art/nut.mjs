// Nướng ảnh nút bấm vào src/assets/nut/. Cần npm run dev đang chạy (cổng 5173).
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/assets/nut");
const tmp = mkdtempSync(path.join(tmpdir(), "nut-"));
const port = 9500 + Math.floor(Math.random() * 300);
const p = spawn(process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${tmp}`, "--ignore-gpu-blocklist", "--use-angle=d3d11", "about:blank"], { stdio: "ignore" });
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
const js = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.result?.value;
await send("Runtime.enable");
await send("Page.navigate", { url: process.argv[2] ?? "http://localhost:5173/art/nut.html" });
let ok = false;
for (let i = 0; i < 300 && !ok; i++) {
  await sleep(200);
  ok = await js("window.xong===true");
}
if (ok) {
  mkdirSync(out, { recursive: true });
  let sum = 0;
  const L = await js("Object.keys(RA)");
  for (const k of L) {
    const b = Buffer.from((await js(`RA[${JSON.stringify(k)}]`)).split(",")[1], "base64");
    sum += b.length;
    writeFileSync(path.join(out, k + ".webp"), b);
  }
  console.log(`${L.length} ảnh, ${(sum / 1024).toFixed(0)} KB`);
} else console.log("CHƯA XONG sau 60 giây");
ws.close();
p.kill();
await sleep(500);
rmSync(tmp, { recursive: true, force: true });
