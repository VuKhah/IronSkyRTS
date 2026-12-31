import { describe, expect, it } from "vitest";
import type { HullId } from "../content/ships";
import { dist } from "./fmath";
import { Game, type GameSetup } from "./game";
import { BIEN_THU } from "./bien-thu";
import { addDivision } from "./spawn";
import type { World } from "./world";

const FULL: HullId[] = ["battleship", "gunship", "frigate", "missile", "aaship"];
const seaSetup = (seed: number, build: (w: World) => void): GameSetup => ({ map: BIEN_THU, seed, seasons: ["mild"], fronts: [], sea: true, sides: [{ money: 500 }, { money: 500 }], rules: { points: false, hq: false, ports: false }, build });
const duel = (seed: number): Game =>
  new Game(
    seaSetup(seed, (w) => {
      w.navy!.addFleet({ side: 0, name: "Hạm đội 1", general: "Broadside", ships: FULL, x: 200, z: 320, act: "attack" });
      w.navy!.addFleet({ side: 1, name: "Hạm đội 2", general: "Fathom", ships: FULL, x: 760, z: 320, act: "attack" });
      w.navy!.order(0, { f: 0, act: "attack", x: 640, z: 330 });
      w.navy!.order(1, { f: 1, act: "attack", x: 330, z: 330 });
    })
  );
const run = (g: Game, sec: number, each?: () => void): void => {
  for (let i = 0; i < sec * 10; i++) {
    g.step();
    each?.();
    g.w.ev.length = 0;
  }
};

describe("hải quân", () => {
  it("hai hạm đội tìm nhau, đánh nhau, không tàu nào leo lên bờ, và tất định", () => {
    const g = duel(1);
    const { w } = g;
    const n = w.navy!;
    let dry = 0;
    const kinds = new Set<string>();
    run(g, 200, () => {
      for (const e of w.ev) kinds.add(e.k);
      for (const s of n.ships) if (s.hp > 0 && n.sea.at(s.x, s.z) <= 0) dry++;
    });
    expect(dry).toBe(0);
    expect(n.ships.some((s) => s.hp < s.hp0 * 0.7)).toBe(true);
    for (const k of ["navalgun", "plume", "shiphit", "chaff"]) expect(kinds.has(k), k).toBe(true);
    const q = duel(1);
    run(q, 200);
    expect(q.w.hashState()).toBe(w.hashState());
  });
  it("tàu lách được phần lớn ngư lôi phóng từ xa", () => {
    let hit = 0;
    let all = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const g = new Game(
        seaSetup(seed, (w) => {
          const n = w.navy!;
          n.addFleet({ side: 0, name: "A", general: "Broadside", ships: ["frigate"], x: 240, z: 330, act: "guard" });
          n.addFleet({ side: 1, name: "B", general: "Fathom", ships: ["sub"], x: 250, z: 175, a: 0 });
        })
      );
      const n = g.w.navy!;
      run(g, 1);
      n.note(1, n.ships[0]);
      n.ships[1].a = 0;
      n.ships[0].lures = 0;
      if (!n.torpedo(n.ships[1], 0, 0, 0)) continue;
      n.ships[1].torps = 0;
      n.ships[1].own = { act: "stop", x: 0, z: 0, ship: -1, until: 1e9 };
      run(g, 22, () => {
        for (const e of g.w.ev) if (e.k === "torpboom" && e.kind === "ship" && e.side === 1) hit++;
      });
      all += 3;
    }
    expect(all).toBeGreaterThan(9);
    expect(hit / all).toBeLessThan(0.45);
  });
  it("tàu ngầm nằm im thì không ai nghe, phóng xong thì lộ", () => {
    const g = new Game(
      seaSetup(2, (w) => {
        w.navy!.addFleet({ side: 0, name: "A", general: "Fathom", ships: ["sub"], x: 300, z: 330 });
        w.navy!.addFleet({ side: 1, name: "B", general: "Broadside", ships: ["frigate"], x: 400, z: 330 });
      })
    );
    const n = g.w.navy!;
    n.ships[0].own = { act: "stop", x: 0, z: 0, ship: -1, until: 1e9 };
    run(g, 5);
    expect(n.known[1].has(0)).toBe(false);
    n.ships[0].loud = g.w.t + 5;
    run(g, 1);
    expect(n.known[1].has(0)).toBe(true);
  });
  it("đứng yên trong vịnh giăng lưới; chỉ vùng nước nghi vấn thì bắn vào đúng đó", () => {
    const g = new Game(seaSetup(3, (w) => void w.navy!.addFleet({ side: 0, name: "A", general: "Broadside", ships: ["aaship", "missile", "gunship"], x: 240, z: 330 })));
    const n = g.w.navy!;
    g.submit(0, { k: "fleet", f: 0, act: "netAir", x: 200, z: 120 });
    run(g, 90);
    expect(n.ships.every((s) => Math.abs(s.v) < 1 && dist(s, { x: 200, z: 120 }) < 90)).toBe(true);
    g.submit(0, { k: "fleet", f: 0, act: "fire", x: 330, z: 110 });
    let near = 0;
    run(g, 40, () => {
      for (const e of g.w.ev) if (e.k === "plume" && dist({ x: e.x!, z: e.z! }, { x: 330, z: 110 }) < 45) near++;
    });
    expect(near).toBeGreaterThan(8);
  });
  it("sư đoàn lên tàu ở cảng, sang bờ kia, lên cạn đủ quân", () => {
    const g = new Game(seaSetup(4, (w) => void addDivision(w, { side: 0, template: "mixed", name: "SĐ1", general: "Beachhead", x: 66, z: 330 })));
    const { w } = g;
    const d = w.divs[0];
    const n0 = d.all.reduce((s, b) => s + b.units.length, 0);
    run(g, 2);
    expect(w.navy!.whyNotLand(0, 0, 480, 100)).not.toBe("");
    g.submit(0, { k: "land", d: 0, x: 856, z: 130 });
    run(g, 20);
    expect(d.away).toBe(true);
    run(g, 190);
    expect(d.away).toBe(false);
    expect(d.all.reduce((s, b) => s + b.units.filter((u) => u.hp > 0 && u.ride < 1e5).length, 0)).toBe(n0);
    expect(d.c.x).toBeGreaterThan(780);
  });
  it("lính dù nhảy xuống đúng vùng và nhận được lệnh", () => {
    const g = new Game(seaSetup(5, () => {}));
    const { w } = g;
    const d = w.navy!.landing.jump({ side: 1, name: "Dù 1", general: "Duty Officer", x: 60, z: 180, from: { x: 950, z: 200 } });
    run(g, 60);
    expect(d.away).toBe(false);
    expect(d.all.flatMap((b) => b.units).filter((u) => u.hp > 0 && u.alt === 0 && dist(u, { x: 60, z: 180 }) < 90).length).toBeGreaterThan(10);
  });
});
