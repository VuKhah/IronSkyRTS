/** NHÓM QUÂN: hệ số của cả nhóm chỉ tới đúng quân mang nhãn, và Trận Địa chỉ hưởng khi đứng yên. */
import { expect, it } from "vitest";
import { ARMOR_POINT, GROUP_FX } from "../content/effects";
import { UNITS } from "../content/units";
import { shield, weigh } from "./effects";
import type { MapDef } from "./mapdef";
import { addDivision } from "./spawn";
import { World } from "./world";

const BAI: MapDef = {
  id: "nhom", name: "Bãi nhóm", w: 480, h: 480, seed: 5, forests: [], towns: [], roads: [],
  provinces: [{ id: "a", name: "A", x: 90, z: 160, kind: "base", owner: 0 }, { id: "b", name: "B", x: 390, z: 160, kind: "base", owner: 1 }]
};

it("quân Trận Địa đứng yên đỡ thêm một giáp, chạy thì mất; quân khác không có", () => {
  const w = new World({ map: BAI, seed: 1 });
  addDivision(w, { side: 0, template: "mixed", name: "A", general: "Pincer", x: 90, z: 160, prov: 0 });
  for (const b of w.bns) {
    for (const u of b.units) (u.path = null), (u.v = 0);
    weigh(w, b);
    const still = b.guard;
    b.units[0].v = 5;
    weigh(w, b);
    const hold = UNITS[b.kind].tags.some((t) => t === "Trận Địa");
    expect(b.guard - still, b.kind).toBeCloseTo(hold ? ARMOR_POINT : 0, 6);
  }
  expect(w.bns.filter((b) => UNITS[b.kind].tags.some((t) => t === "Trận Địa")).map((b) => b.kind).sort()).toEqual(["aa", "arty", "rocket"]);
});

it("sửa hệ số một nhóm thì tàu, máy bay, công trình mang nhãn đó đổi theo, thứ khác thì không", () => {
  expect(shield(["Công trình", "Phòng không"], true)).toBe(1);
  GROUP_FX["Phòng không"] = { tag: "nhóm quân", name: "Thử", guard: -2 * ARMOR_POINT };
  try {
    expect(shield(["Hải quân", "Phòng không"])).toBeCloseTo(1 - 2 * ARMOR_POINT, 6);
    expect(shield(["Hải quân"])).toBe(1);
    expect(shield(["Lục quân", "Trận Địa"])).toBe(1);
    expect(shield(["Lục quân", "Trận Địa"], true)).toBeCloseTo(1 - ARMOR_POINT, 6);
  } finally {
    delete GROUP_FX["Phòng không"];
  }
});
