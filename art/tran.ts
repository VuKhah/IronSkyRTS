// Trang thử cảnh trận khi chưa có giao diện: /art/tran.html?x=500&z=236&span=340&t=60 (hai bên đều do máy điều)
import * as THREE from "three";
import { loadAssets } from "../src/view/assets";
import { BattleScene } from "../src/view/scene";
import { SkyView } from "../src/view/sky";
import { Game } from "../src/sim/game";
import { CANG_SA } from "../src/content/maps/cang-sa";
import { addDivision } from "../src/sim/spawn";
const q = new URLSearchParams(location.search);
const A = await loadAssets(false);
const r = new THREE.WebGLRenderer({ antialias: true, stencil: true, powerPreference: "high-performance", preserveDrawingBuffer: true });
r.setSize(innerWidth, innerHeight);
document.body.append(r.domElement);
const may = q.get("may") !== "0";
const game = new Game({
  map: CANG_SA, seed: +(q.get("seed") ?? 5), seasons: [(q.get("mua") ?? "hot") as "hot"], start: +(q.get("gio") ?? 6),
  fronts: q.get("song") ? [{ wave: q.get("song") as "rain", from: 0, to: 9999 }] : undefined,
  sides: [
    { money: 500, generals: ["Sledgehammer", "Bulwark", "Pincer", "Thunderclap"], brain: may ? { name: "A", temper: "steady", level: 1, economy: true } : undefined },
    { money: 500, generals: ["Grinder", "Old Fox", "Alley Cat", "Kestrel"], brain: may ? { name: "B", temper: "bold", level: 1, economy: true } : undefined }
  ],
  build(w) {
    addDivision(w, { side: 0, template: "mixed", name: "Sư đoàn 1", general: "Sledgehammer", x: 110, z: 290, prov: 0 });
    addDivision(w, { side: 0, template: "infantry", name: "Sư đoàn 2", general: "Bulwark", x: 196, z: 340, prov: 1 });
    addDivision(w, { side: 1, template: "mixed", name: "Sư đoàn 101", general: "Grinder", x: 470, z: 236, prov: 6 });
    addDivision(w, { side: 1, template: "infantry", name: "Sư đoàn 102", general: "Old Fox", x: 330, z: 150, prov: 3 });
    w.air.addWing({ side: 0, name: "KĐ1", general: "Thunderclap", base: "bay", falcon: 4, valk: 3 });
    w.air.addWing({ side: 1, name: "KĐ101", general: "Kestrel", falcon: 4, valk: 3 });
  }
});
const w = game.w;
const s = new BattleScene(r, A, w, { small: false, shadow: true });
const sky = new SkyView(s);
s.reveal = q.get("lo") !== "0";
s.resize(innerWidth, innerHeight);
const T = +(q.get("t") ?? 0) * 10;
for (let i = 0; i < T; i++) {
  game.step();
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
Object.assign(window, { w, s, sky, game, xong: false });
function loop(now: number): void {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= 0.1) {
    game.step();
    acc -= 0.1;
  }
  s.render(dt, acc / 0.1);
  w.ev.length = 0;
  if (++n === 50) (window as unknown as { xong: boolean }).xong = true;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
