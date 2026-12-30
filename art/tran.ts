// Trang thử cảnh trận khi chưa có giao diện: /art/tran.html?map=cang-sa&x=500&z=236&span=340&t=60
import * as THREE from "three";
import { loadAssets } from "../src/view/assets";
import { BattleScene } from "../src/view/scene";
import { World } from "../src/sim/world";
import { CANG_SA } from "../src/content/maps/cang-sa";
import { addDivision } from "../src/sim/spawn";
import { orderAttack } from "../src/sim/general";
const q = new URLSearchParams(location.search);
const A = await loadAssets(false);
const r = new THREE.WebGLRenderer({ antialias: true, stencil: true, powerPreference: "high-performance", preserveDrawingBuffer: true });
r.setSize(innerWidth, innerHeight);
document.body.append(r.domElement);
const w = new World({ map: CANG_SA, seed: 1 });
addDivision(w, { side: 0, template: "mixed", name: "Sư đoàn 1", general: "Sledgehammer", x: 330, z: 285 });
addDivision(w, { side: 0, template: "infantry", name: "Sư đoàn 2", general: "Bulwark", x: 196, z: 330 });
addDivision(w, { side: 1, template: "infantry", name: "Sư đoàn đỏ", general: "Grinder", x: 470, z: 240 });
orderAttack(w, w.divs[0], 6);
w.sky.light = +(q.get("sang") ?? 1);
if (q.get("mua")) w.sky.season = q.get("mua") as "cold";
if (q.get("song")) w.sky.wave = q.get("song") as "rain";
const T = +(q.get("t") ?? 0) * 10;
const s = new BattleScene(r, A, w, { small: false, shadow: true });
s.reveal = q.get("lo") !== "0";
s.resize(innerWidth, innerHeight);
for (let i = 0; i < T; i++) {
  w.step();
  if (i < T - 60) {
    s.events({ x0: -1e4, x1: -9999, z0: 0, z1: 0 });
    w.ev.length = 0;
  }
}
s.camera.jump(+(q.get("x") ?? 400), +(q.get("z") ?? 250), +(q.get("span") ?? 340));
s.camera.setAngle(q.get("goc") === "b" ? 1 : 0);
s.camera.snap();
let acc = 0;
let last = performance.now();
let n = 0;
const g = window as unknown as { xong: boolean; w: World; s: BattleScene; nhip: number };
g.w = w;
g.s = s;
function loop(now: number): void {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= 0.1) {
    w.step();
    acc -= 0.1;
  }
  s.render(dt, acc / 0.1);
  w.ev.length = 0;
  if (++n === 50) g.xong = true;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
