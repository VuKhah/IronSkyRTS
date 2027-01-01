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
/** Khoảng cách từ máy bay tới nét vẽ. */
const lech = (m: { x: number; z: number }, L: readonly (readonly [number, number])[]): number => {
  let d = 1e9;
  for (let i = 1; i < L.length; i++) {
    const [ax, az] = L[i - 1];
    const ux = L[i][0] - ax;
    const uz = L[i][1] - az;
    const k = Math.max(0, Math.min(1, ((m.x - ax) * ux + (m.z - az) * uz) / (ux * ux + uz * uz || 1)));
    d = Math.min(d, Math.hypot(m.x - ax - ux * k, m.z - az - uz * k));
  }
  return d;
};
const KHO = { k: "strike", wing: 0, x: 360, z: 120, struct: 3, hand: true } as const;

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
  it("chiếc nào cũng bay đúng nét đã hiện trên bàn", () => {
    const DUONG: [number, number][][] = [
      [[150, 60], [250, 40], [330, 45]],
      [[120, 260], [200, 90], [260, 280], [330, 260]],
      Array.from({ length: 40 }, (_, i): [number, number] => [110 + i * 5, 190 + Math.sin(i / 5) * 70]),
      []
    ];
    for (const path of DUONG) {
      const g = van();
      g.submit(0, { ...KHO, n: 3, path });
      chay(g, 0.2);
      const D = g.w.air.wings[0].strikes[0];
      const L = D.hand!.line;
      // nét hiện ra đi qua mọi điểm đã vẽ thưa, chỉ bỏ phần sát mục tiêu
      if (path.length === 3) for (const q of path.slice(0, 2)) expect(lech({ x: q[0], z: q[1] }, L)).toBeLessThan(10);
      let gan = 1e9;
      let xa = 0;
      let bom = false;
      chay(g, 80, () => {
        for (const m of g.w.air.planes) if (m.kind === "valk" && m.state === "fly" && m.job?.k === "bomb" && m.leg < D.hand!.ip) {
            // ba nhịp đầu là lúc rời đường băng, mỗi chiếc nhấc bánh ở một chỗ
            const d = lech(m, L);
            expect(d).toBeLessThan(14);
            if (m.leg > 2) xa = Math.max(xa, d);
          }
        bom ||= g.w.air.bombs.length > 0;
        for (const b of g.w.air.bombs) gan = Math.min(gan, Math.hypot(b.x - 360, b.z - 120));
        // không chiếc nào phải vòng lại ném lượt hai
        for (const m of g.w.air.planes) expect(m.round).toBe(false);
      });
      expect(bom).toBe(true);
      expect(gan).toBeLessThan(10);
      expect(xa).toBeLessThan(6);
    }
  });
  it("chỉ đích danh từng chiếc: đúng những chiếc đó bay, và mở thêm đợt khi đợt trước còn trên trời", () => {
    const g = van();
    const V = g.w.air.wings[0].planes.filter((m) => m.kind === "valk").map((m) => m.id);
    g.submit(0, { ...KHO, team: [V[2]] });
    chay(g, 3);
    g.submit(0, { ...KHO, team: [V[0], V[3]] });
    chay(g, 1);
    const K = g.w.air.wings[0];
    expect(K.strikes.map((D) => D.bombers)).toEqual([[V[2]], [V[0], V[3]]]);
    expect(K.strikes.every((D) => !D.team.some((id) => !V.includes(id)))).toBe(true);
    let bom = 0;
    chay(g, 90, () => (bom = Math.max(bom, g.w.air.bombs.length)));
    expect(bom).toBeGreaterThan(0);
    expect(K.strikes.length).toBe(0);
  });
  it("tướng chỉ báo, không cản: chỗ chưa ai soi, chỗ trống, chỗ có quân ta đều ném", () => {
    for (const q of [{ x: 300, z: 60 }, { x: 250, z: 250 }, { x: 360, z: 120 }]) {
      const g = van();
      g.w.mindful[0] = true;
      const P = g.w.air.planHand(g.w.air.wings[0], { ...q, name: "chỗ đó" }, {});
      expect(P.bombers.length).toBe(4);
      expect(P.hand!.warn.length).toBeGreaterThan(0);
      g.submit(0, { k: "strike", wing: 0, ...q, hand: true });
      let gan = 1e9;
      const L = chay(g, 80, () => { for (const b of g.w.air.bombs) gan = Math.min(gan, Math.hypot(b.x - q.x, b.z - q.z)); });
      expect(L.some((e) => e.k === "refuse")).toBe(false);
      expect(gan).toBeLessThan(40);
    }
  });
  it("chỉ từ chối khi không bay nổi", () => {
    const g = van();
    g.submit(0, { ...KHO });
    chay(g, 1);
    g.submit(0, { ...KHO });
    expect(chay(g, 1).some((e) => e.k === "refuse")).toBe(true);
  });
  it("một chiếc đi trinh sát theo đường vẽ: tới nơi, soi được chỗ đó, rồi tự về", () => {
    for (const kind of ["falcon", "valk"] as const) {
      const g = van();
      const m = g.w.air.wings[0].planes.find((p) => p.kind === kind)!;
      g.submit(0, { k: "look", wing: 0, x: 400, z: 60, team: [m.id], path: [[150, 60], [250, 40]] });
      chay(g, 0.2);
      const J = m.job;
      if (J?.k !== "scout") throw new Error("không đi trinh sát");
      const line = J.line;
      let xa = 0;
      chay(g, 90, () => { if (m.state === "fly" && m.job?.k === "scout" && !m.job.until && m.leg > 2) xa = Math.max(xa, lech(m, line)); });
      expect(xa).toBeLessThan(6);
      expect(g.w.recon.looked(0, { x: 400, z: 60 })).toBeGreaterThan(0);
      expect(["park", "refit"]).toContain(m.state);
      expect(g.w.air.planes.filter((p) => p.state !== "park" && p.state !== "refit").length).toBe(0);
    }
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
