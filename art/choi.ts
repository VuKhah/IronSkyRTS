// Trang thử một trận có giao diện, chưa qua sảnh: /art/choi.html?t=60 (giây chạy trước). Chỉ dùng khi làm việc.
import "../src/ui/style.css";
import "../src/ui/fonts.css";
import { Battle } from "../src/app/battle";
import { CANG_SA } from "../src/content/maps/cang-sa";
import { Game } from "../src/sim/game";
import { addDivision } from "../src/sim/spawn";
import { loadAssets } from "../src/view/assets";
const q = new URLSearchParams(location.search);
const small = q.get("nho") === "1";
const A = await loadAssets(small);
const game = new Game({
  map: CANG_SA, seed: +(q.get("seed") ?? 5), seasons: [(q.get("mua") ?? "hot") as "hot"], start: +(q.get("gio") ?? 6),
  rules: { raise: true, build: true, recon: true, points: true }, diplomacy: false,
  sides: [
    { money: 700, generals: ["Sledgehammer", "Bulwark", "Pincer", "Thunderclap", "Old Fox", "Canopy"] },
    { money: 500, generals: ["Grinder", "Old Fox", "Alley Cat", "Kestrel"], brain: { name: "B", temper: "bold", level: 1, economy: true } }
  ],
  build(w, s) {
    addDivision(w, { side: 0, template: "mixed", name: "Sư đoàn 1", general: "Sledgehammer", x: 110, z: 290, prov: 0 });
    addDivision(w, { side: 0, template: "infantry", name: "Sư đoàn 2", general: "Bulwark", x: 196, z: 340, prov: 1 });
    addDivision(w, { side: 1, template: "mixed", name: "Sư đoàn 101", general: "Grinder", x: 470, z: 236, prov: 6 });
    addDivision(w, { side: 1, template: "infantry", name: "Sư đoàn 102", general: "Old Fox", x: 330, z: 150, prov: 3 });
    w.air.addWing({ side: 0, name: "Không đoàn 1", general: "Thunderclap", base: "bay", falcon: 4, valk: 3 });
    w.air.addWing({ side: 1, name: "Không đoàn 101", general: "Kestrel", falcon: 4, valk: 3 });
    for (const a of ["repair", "surge", "emp"] as const) w.abilities.allowed.add(a);
    s.goal("ben", "Phá ba bến tàu ở Cảng Sa", { n: 0, of: 3, until: 660, x: 540, z: 236 });
    s.goal("nhanh", "Xong trước phút 8", { main: false, until: 480 });
    s.goal("quan", "Không sư đoàn nào dưới nửa quân", { main: false });
    s.at(3, () => s.say("Lam", "Hai đường vào cảng. Đường ven biển ngắn, nhưng nằm dưới pháo bờ. Đường Đồi Sương dài gấp rưỡi, có rừng che."));
    s.at(12, () => s.say("Warhound", "Ai đang ngồi ghế của Hoài đấy? Bước ra cho tôi xem mặt nào."));
  }
});
const T = +(q.get("t") ?? 0) * 10;
for (let i = 0; i < T; i++) {
  game.step();
  game.w.ev.length = 0;
}
const b = new Battle({ game, assets: A, set: { sound: 0, music: 0, quality: "high", bubbles: true, shake: true }, small, ears: null, look: q.get("x") ? { x: +q.get("x")!, z: +q.get("z")!, span: +(q.get("span") ?? 340) } : undefined, onMenu: () => console.log("menu"), onOver: () => console.log("over") });
document.body.append(b.root);
b.start();
Object.assign(window, { b, w: game.w, game, xong: true });
