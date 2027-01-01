import { describe, expect, it } from "vitest";
import { addDivision } from "./spawn";
import { orderAttack } from "./general";
import { runSoldier } from "./infantry";
import type { MapDef } from "./mapdef";
import type { Unit } from "./types";
import { clearLanes, separate, steer } from "./vehicles";
import { World } from "./world";

const FIELD: MapDef = {
  id: "field", name: "Bãi thử", w: 480, h: 320, seed: 5, forests: [], towns: [], roads: [],
  provinces: [
    { id: "a", name: "Tây", x: 90, z: 160, kind: "base", owner: 0 },
    { id: "b", name: "Đông", x: 390, z: 160, kind: "base", owner: 1 }
  ]
};
/** Lính có nằm trong thân xe không (thân 3 x 5,2). */
const inside = (c: Unit, s: Unit): boolean => {
  const f = [Math.sin(c.a), Math.cos(c.a)];
  const x = s.x - c.x;
  const z = s.z - c.z;
  return Math.abs(x * f[0] + z * f[1]) < 2.4 && Math.abs(x * f[1] - z * f[0]) < 1.3;
};
function scene(side: 0 | 1): { w: World; car: Unit; man: Unit; run: (sec: number, each?: () => void) => void } {
  const w = new World({ map: FIELD, seed: 3 });
  addDivision(w, { side: 0, template: "mixed", name: "SĐ1", general: "Pincer", x: 90, z: 160, prov: 0 });
  addDivision(w, { side: 1, template: "mixed", name: "SĐ2", general: "Bulwark", x: 390, z: 160, prov: 1 });
  const car = w.units.find((u) => u.side === 0 && u.kind === "tank")!;
  const man = w.units.find((u) => u.side === side && u.kind === "inf" && u.role === "rifle")!;
  // chỉ còn hai nhân vật trên bãi trống
  w.units.forEach((u) => u !== car && u !== man && ((u.x = 20), (u.z = 20), (u.hp = 0)));
  Object.assign(car, { x: 200, z: 160, a: Math.PI / 2, v: 7, ride: -1 });
  Object.assign(man, { x: 214, z: 160.3, a: Math.PI / 2, ride: -1, sup: 0, alt: 0, cover: null, act: { k: "idle", t: 0 } });
  man.bn.foes = [];
  const run = (sec: number, each?: () => void): void => {
    for (let i = 0; i < sec * 10; i++) {
      w.t = ++w.tick / 10;
      (w as unknown as { rehash(): void }).rehash();
      clearLanes(w);
      steer(w, car, 460, 160, 7);
      if (man.hp > 0) runSoldier(w, man);
      separate(w);
      each?.();
    }
  };
  return { w, car, man, run };
}

describe("xe và bộ binh", () => {
  it("lính đứng trước mũi xe phe mình thì bước sang bên, xe không xuyên qua, không ai chết", () => {
    const { car, man, run } = scene(0);
    let hit = 0;
    run(5, () => (hit += +inside(car, man)));
    expect(man.hp).toBeGreaterThan(0);
    expect(hit).toBe(0);
    expect(car.x).toBeGreaterThan(man.x + 5);
    expect(Math.abs(man.x - 214)).toBeLessThan(2.5);
  });
  it("xe chạy sau lưng không đẩy lính đi nhanh hơn sức chân", () => {
    const { car, man, run } = scene(0);
    man.act = { k: "move", t: 0, path: [[440, 160.3]], i: 0, speed: 4.4 };
    let hit = 0;
    let far = 0;
    let x = man.x;
    run(6, () => {
      hit += +inside(car, man);
      far = Math.max(far, man.x - x);
      x = man.x;
    });
    expect(far).toBeLessThan(0.5);
    expect(hit).toBe(0);
    expect(car.x).toBeGreaterThan(man.x);
  });
  it("lính địch bị ghìm không kịp tránh thì bị cán; tỉnh táo thì né được", () => {
    const a = scene(1);
    a.run(5, () => (a.man.sup = 1));
    expect(a.man.hp).toBe(0);
    const b = scene(1);
    b.run(5);
    expect(b.man.hp).toBeGreaterThan(0);
  });
  it("người bị thương nằm giữa đường: xe ta vòng tránh, xe địch cán qua", () => {
    const a = scene(0);
    Object.assign(a.man, { act: { k: "down", t: 0 }, hp: 1, bleed: 60 });
    let hit = 0;
    a.run(5, () => (hit += +inside(a.car, a.man)));
    expect(a.man.hp).toBeGreaterThan(0);
    expect(hit).toBe(0);
    expect(a.car.x).toBeGreaterThan(220);
    const b = scene(1);
    Object.assign(b.man, { act: { k: "down", t: 0 }, hp: 1, bleed: 60 });
    b.run(5);
    expect(b.man.hp).toBe(0);
  });
  it("cả trận: không xe nào chồng lên lính đang đứng, không ai bị đẩy vọt đi", () => {
    // gộp ba trận: một trận riêng lẻ dao động quá nhiều quanh ngưỡng
    let over = 0;
    let fast = 0;
    let all = 0;
    for (const seed of [7, 8, 9]) {
      const w = new World({ map: FIELD, seed });
      addDivision(w, { side: 0, template: "mixed", name: "SĐ1", general: "Pincer", x: 120, z: 160, prov: 0 });
      addDivision(w, { side: 1, template: "mixed", name: "SĐ2", general: "Bulwark", x: 390, z: 160, prov: 1 });
      orderAttack(w, w.divs[0], 1);
      for (let i = 0; i < 1500; i++) {
        w.step();
        w.ev.length = 0;
        const M = w.units.filter((u) => u.kind === "inf" && u.up && u.ride === -1 && !(u.cover && u.cover.hole));
        const C = w.units.filter((u) => u.vehicle && u.hp > 0 && u.alt < 1);
        for (const m of M) {
          all++;
          const st = Math.sqrt((m.x - m.px) ** 2 + (m.z - m.pz) ** 2);
          if (st > 0.95 && st < 6) fast++;
          for (const c of C) if (Math.abs(c.v) > 1.5 && Math.abs(c.x - m.x) < 4 && Math.abs(c.z - m.z) < 4 && inside(c, m)) over++;
        }
      }
    }
    expect(over / all).toBeLessThan(0.0002);
    expect(fast / all).toBeLessThan(0.0005);
  });
});
