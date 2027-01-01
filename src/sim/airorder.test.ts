/** TƯ LỆNH CHỈ ĐỊNH KHÔNG KÍCH: số máy bay, đường bay tự vẽ, gọi về. */
import { describe, expect, it } from "vitest";
import { Game } from "./game";
import type { MapDef } from "./mapdef";
import type { Ev } from "./types";

const BAI: MapDef = {
  id: "khong", name: "Bãi không kích", w: 480, h: 320, seed: 5,
  rivers: [], bridges: [], forests: [], towns: [], roads: [], rails: [],
  provinces: [
    { id: "tay", name: "Trại Tây", x: 70, z: 160, kind: "base", owner: 0 },
    { id: "dong", name: "Trại Đông", x: 400, z: 160, kind: "base", owner: 1 }
  ],
  structs: [
    { id: "hq0", kind: "hq", x: 60, z: 90, side: 0 },
    { id: "bay0", kind: "airbase", x: 90, z: 200, side: 0 },
    { id: "hq1", kind: "hq", x: 420, z: 220, side: 1 },
    { id: "kho1", kind: "depot", x: 360, z: 120, side: 1 }
  ],
  links: []
};
const van = (): Game =>
  new Game({
    map: BAI, seed: 3, seasons: ["mild"],
    sides: [{ money: 900, generals: ["Thunderclap"] }, { money: 900, generals: ["Old Fox"] }],
    build(w) {
      w.air.addWing({ side: 0, name: "KĐ1", general: "Thunderclap", base: "bay0", falcon: 2, valk: 4 });
      w.structs[3].seen[0] = 0;
    }
  });
const chay = (g: Game, sec: number, each?: () => void): Ev[] => {
  const L: Ev[] = [];
  for (let i = 0; i < sec * 10; i++) {
    g.step();
    each?.();
    L.push(...g.w.ev);
    g.w.ev.length = 0;
  }
  return L;
};
const KHO = { k: "strike", wing: 0, x: 360, z: 120, struct: 3, force: true } as const;

describe("Tư lệnh chỉ định không kích", () => {
  it("cử đúng số máy bay đã chọn, phần còn lại ở nhà", () => {
    const g = van();
    g.submit(0, { ...KHO, n: 2 });
    chay(g, 1);
    const K = g.w.air.wings[0];
    expect(K.strike?.bombers.length).toBe(2);
    expect(g.w.air.ready(K, "valk").length).toBe(2);
  });
  it("không nói số thì cử hết; số quá tay hay số hỏng thì vẫn bay được", () => {
    for (const [n, out] of [[undefined, 4], [99, 4], [0, 1], [NaN, 4]] as const) {
      const g = van();
      g.submit(0, { ...KHO, n });
      chay(g, 1);
      expect(g.w.air.wings[0].strike?.bombers.length).toBe(out);
    }
  });
  it("bay qua đúng các điểm đã vẽ rồi mới vào ném", () => {
    const g = van();
    const path: [number, number][] = [[150, 60], [250, 40], [330, 45]];
    g.submit(0, { ...KHO, n: 2, path });
    const gan = path.map(() => 1e9);
    let bom = false;
    chay(g, 70, () => {
      const K = g.w.air.wings[0];
      const m = K.planes.find((p) => p.kind === "valk" && p.state === "fly");
      if (m && !bom) path.forEach((p, i) => (gan[i] = Math.min(gan[i], Math.hypot(p[0] - m.x, p[1] - m.z))));
      bom ||= g.w.air.bombs.length > 0;
    });
    expect(bom).toBe(true);
    for (const d of gan.slice(0, 2)) expect(d).toBeLessThan(35);
  });
  it("đường vẽ dài, ra ngoài rìa: không tự hủy, không hỏng số", () => {
    const g = van();
    g.submit(0, { ...KHO, n: 2, path: [[20, 20], [460, 20], [460, 300], [20, 300], [20, 20], [460, 20], [900, -500], [NaN, 3], [250, 300], [200, 40]] });
    let bom = false;
    chay(g, 170, () => {
      bom ||= g.w.air.bombs.length > 0;
      for (const p of g.w.air.planes) if (!Number.isFinite(p.x + p.y + p.z)) throw new Error("số hỏng");
    });
    expect(bom).toBe(true);
  });
  it("gọi về ở bất cứ lúc nào: không ai ném nữa, cả đội về sân, tướng không tự bay lại ngay", () => {
    for (const at of [1, 4, 6, 9, 13]) {
      const g = van();
      g.submit(0, { ...KHO });
      chay(g, at);
      if (g.w.air.wings[0].strike!.dropped) continue;
      g.submit(0, { k: "recall", wing: 0 });
      let bom = 0;
      chay(g, 60, () => (bom += g.w.air.bombs.length));
      const K = g.w.air.wings[0];
      expect(bom).toBe(0);
      expect(K.strike).toBeNull();
      expect(K.planes.every((m) => m.state === "park" || m.state === "refit")).toBe(true);
    }
  });
  it("gọi về thì thôi canh trời; không ai đang bay thì nói rõ", () => {
    const g = van();
    g.submit(0, { k: "cap", wing: 0, x: 200, z: 160 });
    chay(g, 20);
    expect(g.w.air.wings[0].planes.some((m) => m.live)).toBe(true);
    g.submit(0, { k: "recall", wing: 0 });
    chay(g, 45);
    const K = g.w.air.wings[0];
    expect(K.cap).toBeNull();
    expect(K.planes.some((m) => m.live)).toBe(false);
    g.submit(0, { k: "recall", wing: 0 });
    expect(chay(g, 1).some((e) => e.k === "refuse")).toBe(true);
  });
  it("lưu ván có đường vẽ và gọi về: chạy lại ra cùng thế giới", () => {
    const g = van();
    g.submit(0, { ...KHO, n: 3, path: [[150, 60], [250, 40]] });
    chay(g, 12);
    g.submit(0, { k: "recall", wing: 0 });
    chay(g, 30);
    const b = van();
    for (const _ of b.replay(JSON.parse(JSON.stringify(g.log)), g.w.tick)) void _;
    expect(b.w.hashState()).toBe(g.w.hashState());
    expect(b.w.air.planes.map((p) => p.x)).toEqual(g.w.air.planes.map((p) => p.x));
  });
});
