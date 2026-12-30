import { describe, expect, it } from "vitest";
import { addDivision } from "./spawn";
import { fighters, orderAttack, orderHold } from "./general";
import type { MapDef } from "./mapdef";
import { World } from "./world";

const FIELD: MapDef = {
  id: "field",
  name: "Bãi thử",
  w: 480,
  h: 320,
  seed: 5,
  forests: [[150, 90, 26], [330, 230, 26], [240, 60, 18], [240, 270, 18]],
  towns: [{ x: 240, z: 160, r: 24, n: 16 }],
  roads: [[[20, 160], [240, 160], [460, 160]]],
  provinces: [
    { id: "a", name: "Đồi Tây", x: 90, z: 160, kind: "base", owner: 0 },
    { id: "m", name: "Phố Giữa", x: 240, z: 160, kind: "city", owner: 1 },
    { id: "b", name: "Đồi Đông", x: 390, z: 160, kind: "base", owner: 1 }
  ]
};
function setup(seed: number, a = "Pincer", b = "Bulwark"): World {
  const w = new World({ map: FIELD, seed });
  addDivision(w, { side: 0, template: "mixed", name: "SĐ1", general: a, x: 90, z: 160, prov: 0 });
  addDivision(w, { side: 1, template: "mixed", name: "SĐ101", general: b, x: 240, z: 160, prov: 1 });
  return w;
}
const run = (w: World, sec: number, each?: () => void): void => {
  for (let i = 0; i < sec * 10; i++) {
    w.step();
    w.ev.length = 0;
    each?.();
  }
};

describe("trận hai sư đoàn", () => {
  it("cùng hạt giống ra cùng trận", () => {
    const hash = [0, 1].map(() => {
      const w = setup(3);
      run(w, 5);
      orderAttack(w, w.divs[0], 1);
      run(w, 90);
      return w.hashState();
    });
    expect(hash[0]).toBe(hash[1]);
  });
  it("đánh nhau thật: hai bên đều mất quân, không ai ra khỏi bản đồ, tướng đi hết các bước", () => {
    const w = setup(7);
    run(w, 20);
    orderAttack(w, w.divs[0], 1);
    const phases = new Set<string>();
    run(w, 260, () => {
      phases.add(w.divs[0].plan!.k + ":" + w.divs[0].plan!.phase);
      if (w.tick % 50 === 0)
        for (const u of w.units) {
          expect(u.x > 2 && u.z > 2 && u.x < 478 && u.z < 318, `${u.kind} ${u.id} ở ${u.x},${u.z}`).toBe(true);
          expect(Number.isFinite(u.x + u.z + u.hp + u.a)).toBe(true);
        }
    });
    expect(w.lost[0]).toBeGreaterThan(2);
    expect(w.lost[1]).toBeGreaterThan(2);
    expect(phases.size).toBeGreaterThan(3);
  });
  it("đứng giữ thì công binh tự đào hào", () => {
    const w = setup(11);
    orderHold(w, w.divs[1], 1);
    run(w, 80);
    expect(w.works.some((C) => C.side === 1 && C.kind === "trench" && C.p >= 1)).toBe(true);
    expect(fighters(w, w.divs[1]).some((u) => u.cover?.work !== undefined)).toBe(true);
  });
});
