import { describe, expect, it } from "vitest";
import { Game } from "../sim/game";
import { scoreOf } from "../sim/provinces";
import { freeSetup } from "./free";
import { FREE_MAPS } from "./maps/tu-do";

const make = (map: number, seed = 1): Game => new Game(freeSetup({ map, season: "mild", pack: "mech", generals: ["Sledgehammer", "Thunderclap"], foe: 0, level: 0, seed }));

describe("Trận tự do", () => {
  it.each(FREE_MAPS.map((m, i) => [m.map.name, i] as const))("%s: hai phe được chia đều", (_, i) => {
    const { w } = make(i);
    expect(scoreOf(w, 0)).toBe(scoreOf(w, 1));
    for (const a of w.provs) expect(w.provs.some((b) => Math.abs(b.x + a.x - w.map.w) < 1 && Math.abs(b.z + a.z - w.map.h) < 1 && b.kind === a.kind && (a.owner < 0 ? b.owner < 0 : a === b || b.owner === 1 - a.owner))).toBe(true);
    // vùng và công trình phải nằm trên đất khô
    for (const s of [...w.provs, ...w.structs.filter((q) => q.kind !== "port")]) expect(w.map.water[w.map.cell(s.x, s.z)], `${s.name} ở dưới nước`).toBeLessThan(2);
    expect(w.divs.filter((d) => d.side === 0).length).toBe(w.divs.filter((d) => d.side === 1).length);
  });
  it("chạy hai phút, không số nào hỏng, lưu rồi mở lại vẫn đúng", () => {
    const g = make(2);
    g.submit(0, { k: "attack", d: 0, prov: 6 });
    for (let i = 0; i < 1200; i++) {
      g.step();
      g.w.ev.length = 0;
    }
    for (const u of g.w.units) expect(Number.isFinite(u.x + u.z + u.hp)).toBe(true);
    const b = make(2);
    for (const _ of b.replay(JSON.parse(JSON.stringify(g.log)), g.w.tick)) void _;
    expect(b.w.hashState()).toBe(g.w.hashState());
  }, 60000);
});
