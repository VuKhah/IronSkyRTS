/** Hai sư đoàn cùng đánh một nơi: sư đoàn không có tăng dừng ngoài tầm địch, chờ sư đoàn có tăng vượt lên rồi mới theo vào. */
import { describe, expect, it } from "vitest";
import { addDivision } from "./spawn";
import { orderAttack, orderHold } from "./general";
import type { MapDef } from "./mapdef";
import type { Division } from "./types";
import { World } from "./world";

const FIELD: MapDef = {
  id: "join", name: "Bãi thử", w: 1000, h: 320, seed: 5, forests: [], towns: [{ x: 500, z: 160, r: 24, n: 14 }], roads: [[[20, 160], [980, 160]]],
  provinces: [
    { id: "a", name: "Đồi Tây", x: 60, z: 160, kind: "base", owner: 0 },
    { id: "m", name: "Phố Giữa", x: 500, z: 160, kind: "city", owner: 1 },
    { id: "b", name: "Đồi Đông", x: 940, z: 160, kind: "base", owner: 1 }
  ]
};
/** Phe 1 là cảnh soi gương của phe 0. foot, tank: cách phố bao xa. */
function scene(side: 0 | 1, foot: number, tank: number): { w: World; inf: Division; arm: Division } {
  const def = { ...FIELD, provinces: FIELD.provinces!.map((p) => (p.id === "m" ? { ...p, owner: (1 - side) as 0 | 1 } : p)) };
  const w = new World({ map: def, seed: 3 });
  const f = side ? 1 : -1;
  const add = (template: string, name: string, r: number, z: number): Division => addDivision(w, { side, template, name, general: "Duty Officer", x: 500 + f * r, z, prov: -1 });
  const inf = add("infantry", "Bộ", foot, 130);
  const arm = add("armor", "Thép", tank, 190);
  addDivision(w, { side: (1 - side) as 0 | 1, template: "infantry", name: "Thủ", general: "Bulwark", x: 500, z: 160, prov: 1, size: 0.5 });
  sec(w, 2);
  return { w, inf, arm };
}
function sec(w: World, n = 1): void {
  for (let i = 0; i < n * 10; i++) {
    w.step();
    w.ev.length = 0;
  }
}
const gap = (w: World, d: Division, kind: string): number => {
  const U = d.all.filter((b) => b.kind === kind).flatMap((b) => w.alive(b));
  return U.reduce((s, u) => s + Math.sqrt((u.x - 500) ** 2 + (u.z - 160) ** 2), 0) / (U.length || 1);
};
/** Lúc bộ binh vào cách phố 130 m thì tăng cách phố bao xa; không vào thì null. */
function entry(w: World, inf: Division, arm: Division, max: number): { t: number; tank: number } | null {
  for (let t = 0; t < max && !inf.dead; t++) {
    sec(w);
    if (gap(w, inf, "inf") < 130) return { t, tank: gap(w, arm, "tank") };
  }
  return null;
}

describe("hai sư đoàn cùng đánh một nơi", () => {
  for (const side of [0, 1] as const)
    it(`phe ${side}: bộ binh ở gần hơn vẫn chờ tăng vượt lên rồi mới vào`, () => {
      const { w, inf, arm } = scene(side, 300, 400);
      orderAttack(w, inf, 1);
      orderAttack(w, arm, 1);
      const e = entry(w, inf, arm, 200);
      expect(e, "bộ binh phải vào trận").not.toBeNull();
      expect(e!.tank).toBeLessThan(130);
    }, 60000);

  it("bộ binh đã đứng sát phố lúc nhận lệnh cũng chờ", () => {
    const { w, inf, arm } = scene(0, 133, 330);
    orderAttack(w, inf, 1);
    orderAttack(w, arm, 1);
    sec(w, 6);
    expect(inf.plan!.k).toBe("join");
  }, 60000);

  it("đánh một mình thì không chờ ai", () => {
    const { w, inf } = scene(0, 300, 400);
    orderAttack(w, inf, 1);
    const seen = new Set<string>();
    for (let t = 0; t < 60; t++) {
      sec(w);
      seen.add(inf.plan!.k);
    }
    expect(seen.has("join")).toBe(false);
  }, 60000);

  it("sư đoàn tăng đổi lệnh thì bộ binh đi tiếp ngay", () => {
    const { w, inf, arm } = scene(0, 200, 430);
    orderAttack(w, inf, 1);
    orderAttack(w, arm, 1);
    for (let t = 0; t < 40 && inf.plan!.k !== "join"; t++) sec(w);
    expect(inf.plan!.k).toBe("join");
    orderHold(w, arm, 0);
    sec(w, 3);
    expect(inf.plan!.k).not.toBe("join");
  }, 60000);

  it("sư đoàn tăng kẹt mãi thì bộ binh chờ có hạn", () => {
    const { w, inf, arm } = scene(0, 200, 430);
    orderAttack(w, inf, 1);
    orderAttack(w, arm, 1);
    const at = arm.all.flatMap((b) => b.units.map((u) => ({ u, x: u.x, z: u.z })));
    let joined = 0;
    for (let t = 0; t < 150; t++) {
      sec(w);
      for (const q of at) Object.assign(q.u, { x: q.x, z: q.z, v: 0 });
      if (inf.plan?.k === "join") joined++;
    }
    expect(joined).toBeGreaterThan(20);
    expect(inf.plan!.k).not.toBe("join");
  }, 60000);
});
