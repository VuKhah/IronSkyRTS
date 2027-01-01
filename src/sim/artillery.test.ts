/** PHÁO: bắn theo mắt của cả phe, trong tầm của chính nó; thay nhau tiến khi đang có việc bắn. */
import { describe, expect, it } from "vitest";
import { UNITS } from "../content/units";
import { dist } from "./fmath";
import { orderAttack } from "./general";
import type { MapDef } from "./mapdef";
import { addDivision } from "./spawn";
import { World } from "./world";

const BAI: MapDef = {
  id: "phao", name: "Bãi pháo", w: 480, h: 480, seed: 5,
  forests: [[150, 90, 26]], towns: [{ x: 240, z: 160, r: 24, n: 16 }], roads: [[[20, 160], [240, 160], [460, 160]]],
  provinces: [
    { id: "a", name: "A", x: 90, z: 160, kind: "base", owner: 0 },
    { id: "m", name: "M", x: 240, z: 160, kind: "city", owner: 1 },
    { id: "n", name: "N", x: 90, z: 380, kind: "base", owner: 0 }
  ]
};

describe("pháo", () => {
  it("sư đoàn bạn thấy địch thì pháo của ta cũng bắn, và không bắn quá tầm", () => {
    const w = new World({ map: BAI, seed: 1 });
    addDivision(w, { side: 0, template: "mixed", name: "A", general: "Pincer", x: 90, z: 160, prov: 0 });
    const c = addDivision(w, { side: 0, template: "infantry", name: "C", general: "Bulwark", x: 90, z: 380, prov: 2 });
    addDivision(w, { side: 1, template: "mixed", name: "X", general: "Bulwark", x: 240, z: 160, prov: 1 });
    orderAttack(w, w.divs[0], 1);
    let helped = 0;
    for (let i = 0; i < 1500; i++) {
      w.step();
      for (const e of w.ev) {
        if (e.k !== "arty") continue;
        const u = w.units[e.id!];
        expect(dist(u, { x: e.x!, z: e.z! })).toBeLessThan(UNITS.arty.range + 12);
        if (u.bn.div === c) helped++;
      }
      w.ev.length = 0;
    }
    expect(helped).toBeGreaterThan(5);
  }, 60000);

  it("đang có việc bắn thì không bao giờ cả hai khẩu cùng chạy", () => {
    const w = new World({ map: BAI, seed: 2 });
    const d = addDivision(w, { side: 0, template: "mixed", name: "A", general: "Pincer", x: 90, z: 300, prov: 0 });
    for (let i = 0; i < 100; i++) w.step();
    const b = d.arty[0];
    const from = { ...b.c };
    b.task = { ...b.task, k: "hold", x: b.c.x + 50, z: b.c.z, hx: 1, hz: 0 };
    b.queue.push({ x: 300, z: 300, r: 5, n: 14, kind: "he" });
    let fired = 0;
    for (let i = 0; i < 300; i++) {
      w.step();
      expect(b.units.filter((u) => u.path).length).toBeLessThan(2);
      fired += w.ev.filter((e) => e.k === "arty").length;
      w.ev.length = 0;
    }
    expect(fired).toBeGreaterThan(4);
    expect(dist(b.c, from)).toBeGreaterThan(20);
  }, 60000);
});
