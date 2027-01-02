/** XE TÊN LỬA QUỸ ĐẠO: Tư lệnh chỉ chỗ, xe dựng bệ, phóng, lộ chỗ rồi chạy; chỉ tên lửa phòng không gần mục tiêu chặn được. */
import { describe, expect, it } from "vitest";
import { dist } from "./fmath";
import { Game } from "./game";
import type { MapDef, StructDef } from "./mapdef";
import { ORBITAL } from "../content/strategic";
import type { Order } from "./orders";

const bai = (more: StructDef[] = []): MapDef => ({
  id: "bai-phong", name: "Bãi phóng", w: 900, h: 400, seed: 5, forests: [[110, 260, 30]], towns: [], roads: [[[20, 200], [450, 200], [880, 200]]],
  provinces: [
    { id: "a", name: "A", x: 90, z: 200, kind: "base", owner: 0 },
    { id: "b", name: "B", x: 800, z: 200, kind: "base", owner: 1 }
  ],
  structs: [
    { id: "tac", kind: "arsenal", x: 90, z: 150, side: 0 },
    { id: "kho", kind: "depot", x: 800, z: 200, side: 1 },
    ...more
  ]
});
const start = (more: StructDef[] = [], missiles = 4, seed = 1): Game =>
  new Game({ map: bai(more), seed, seasons: ["mild"], sides: [{ money: 1000, missiles }, { money: 0 }], rules: { points: false, hq: false, income: false }, build: () => {} });
const run = (g: Game, sec: number, each?: () => void): void => {
  for (let i = 0; i < sec * 10; i++) {
    g.step();
    each?.();
  }
};
const fire = (g: Game, o: Partial<Order> = {}): void => g.submit(0, { k: "orbital", id: g.w.orbital.list[0].id, act: "fire", x: 800, z: 200, struct: 1, ...o } as Order);

describe("Xe Tên lửa Quỹ đạo", () => {
  it("màn cho sẵn tên lửa và Nhà Tác Đạn thì có sẵn một xe; mua thêm tối đa hai", () => {
    const g = start();
    expect(g.w.orbital.list.length).toBe(1);
    g.submit(0, { k: "launcher" });
    run(g, ORBITAL.time + 2);
    expect(g.w.orbital.list.length).toBe(2);
    expect(g.w.orbital.whyNotBuy(0)).not.toBe("");
  });

  it("dựng bệ, phóng, rơi đúng giờ, phá kho; rồi tự rời chỗ vừa phóng", () => {
    const g = start();
    const { w } = g;
    const L = w.orbital.list[0];
    const at = { x: L.x, z: L.z };
    w.structs[1].seen[0] = 0;
    w.recon.glance(0, w.structs[1], 50);
    fire(g);
    run(g, ORBITAL.raise + ORBITAL.fly - 2);
    expect(w.structs[1].hp).toBe(w.structs[1].hp0);
    expect(w.sides[0].missiles).toBe(3);
    run(g, 4);
    expect(w.structs[1].hp).toBeLessThan(w.structs[1].hp0 * 0.25);
    run(g, 30);
    expect(dist(L, at)).toBeGreaterThan(25);
    expect(w.orbital.why(0, L.id, { x: 800, z: 200 })).toContain("Nạp");
  });

  it("phóng thì địch biết chỗ xe đứng, nhưng không biết chỗ sẽ rơi", () => {
    const g = start();
    const { w } = g;
    const L = w.orbital.list[0];
    fire(g);
    let told: { x?: number; z?: number; text?: string } | null = null;
    run(g, ORBITAL.raise + 1, () => {
      for (const e of w.ev) if (e.k === "news" && e.side === 1 && e.kind === "orbital") told = e;
      w.ev.length = 0;
    });
    expect(told).not.toBeNull();
    expect(dist({ x: told!.x!, z: told!.z! }, L)).toBeLessThan(20);
    expect(L.seenAt).toBeGreaterThan(0);
  });

  it("quá gần, hoặc hết tên lửa, thì không bắn và nói lý do", () => {
    const g = start();
    const L = g.w.orbital.list[0];
    expect(g.w.orbital.why(0, L.id, { x: L.x + 60, z: L.z })).toContain("gần");
    g.w.sides[0].missiles = 0;
    expect(g.w.orbital.why(0, L.id, { x: 800, z: 200 })).not.toBe("");
    fire(g);
    run(g, 20);
    expect(g.w.structs[1].hp).toBe(g.w.structs[1].hp0);
  });

  it("tên lửa phòng không cạnh mục tiêu chặn được; đặt ở giữa đường thì không", () => {
    const shot = (x: number, n: number, seed: number): boolean => {
      const L: StructDef[] = [{ id: "rd", kind: "radar", x: x + 14, z: 240, side: 1 }];
      for (let i = 0; i < n; i++) L.push({ id: `s${i}`, kind: "sam", x: x + i * 14 - 20, z: 160, side: 1 });
      const g = start(L, 4, seed);
      fire(g);
      run(g, ORBITAL.raise + ORBITAL.fly + 3);
      return g.w.structs[1].hp < g.w.structs[1].hp0 * 0.6;
    };
    let near = 0;
    let mid = 0;
    for (let s = 1; s <= 6; s++) {
      if (shot(800, 4, s)) near++;
      if (shot(450, 4, s)) mid++;
    }
    expect(mid).toBe(6);
    expect(near).toBeLessThan(3);
  }, 60000);

  it("bảo dời trong lúc thu bệ thì thu xong mới chạy tới đúng chỗ đó", () => {
    const g = start();
    const L = g.w.orbital.list[0];
    fire(g);
    run(g, ORBITAL.raise + 2);
    expect(L.state).toBe("fold");
    g.submit(0, { k: "orbital", id: 0, act: "move", x: 200, z: 300 });
    run(g, 45);
    expect(dist(L, { x: 200, z: 300 })).toBeLessThan(15);
  });

  it("bị bom trúng thì mất; cùng lệnh thì cùng mã băm", () => {
    const go = (): Game => {
      const g = start();
      fire(g);
      run(g, 40);
      return g;
    };
    const a = go();
    expect(a.w.hashState()).toBe(go().w.hashState());
    const L = a.w.orbital.list[0];
    a.w.blast!(L.x, L.z, 9, 170, 200, null, 1);
    expect(L.dead).toBe(true);
  });
});
