/** TẦNG CHIẾN LƯỢC: chiếm đất, sổ lệnh, cầu, ray, tạm dừng, thắng thua. Mỗi kiểm thử là một chỗ dễ làm hỏng ván của người chơi. */
import { describe, expect, it } from "vitest";
import { Game, type GameSetup } from "./game";
import { assess, goalOf, orderHold } from "./general";
import type { MapDef } from "./mapdef";
import { addDivision } from "./spawn";
import type { Side } from "./types";
import type { World } from "./world";

const BAI: MapDef = {
  id: "bai", name: "Bãi thử", w: 480, h: 320, seed: 5,
  rivers: [{ pts: [[240, 0], [236, 160], [240, 320]], w: 16, big: true }],
  bridges: [{ id: "cau", name: "Cầu Giữa", x: 237, z: 160, rail: true }],
  forests: [[120, 70, 24], [360, 250, 24]],
  towns: [{ x: 300, z: 160, r: 20, n: 10 }],
  roads: [[[20, 166], [237, 160], [460, 154]]],
  rails: [[[60, 150], [237, 160], [420, 170]]],
  provinces: [
    { id: "tay", name: "Trại Tây", x: 70, z: 160, kind: "base", owner: 0 },
    { id: "dong", name: "Đồng Trống", x: 150, z: 240, kind: "wild", owner: -1 },
    { id: "pho", name: "Phố Bên Sông", x: 300, z: 160, kind: "city", owner: 1 },
    { id: "do", name: "Trại Đông", x: 410, z: 160, kind: "base", owner: 1 }
  ],
  structs: [
    { id: "hq0", kind: "hq", x: 60, z: 120, side: 0 },
    { id: "ga0", kind: "station", x: 100, z: 136, side: 0 },
    { id: "hq1", kind: "hq", x: 420, z: 200, side: 1 },
    { id: "ga1", kind: "station", x: 380, z: 184, side: 1 }
  ],
  links: [{ a: "hq0", b: "ga0", by: "road" }, { a: "hq1", b: "ga1", by: "road" }]
};
const van = (o: Partial<GameSetup> = {}, seed = 3): Game =>
  new Game({
    map: BAI, seed, seasons: ["mild"],
    sides: [{ money: 900, generals: ["Pincer", "Bulwark", "Thunderclap"] }, { money: 900, generals: ["Grinder", "Old Fox"] }],
    build(w) {
      addDivision(w, { side: 0, template: "mixed", name: "SĐ1", general: "Pincer", x: 80, z: 170, prov: 0 });
      addDivision(w, { side: 0, template: "infantry", name: "SĐ2", general: "Bulwark", x: 120, z: 230, prov: 0 });
      addDivision(w, { side: 1, template: "infantry", name: "SĐ101", general: "Old Fox", x: 390, z: 160, prov: 3 });
      w.air.addWing({ side: 0, name: "KĐ1", general: "Thunderclap", falcon: 2, valk: 2 });
    },
    ...o
  });
const chay = (g: Game, sec: number, each?: (w: World) => void): void => {
  for (let i = 0; i < sec * 10; i++) {
    g.step();
    each?.(g.w);
    g.w.ev.length = 0;
  }
};
const lanh = (w: World): void => {
  for (const u of w.units) if (!Number.isFinite(u.x + u.z + u.hp + u.a)) throw new Error(`số hỏng ở ${u.kind} ${u.id}, giây ${w.t}`);
};

describe("tầng chiến lược", () => {
  it("chiếm đất trống bằng một lệnh, đứng đủ thời gian thì thành của ta", () => {
    const g = van();
    g.submit(0, { k: "attack", d: 1, prov: 1 });
    let at = -1;
    chay(g, 100, (w) => {
      if (at < 0 && w.provs[1].owner === 0) at = w.t;
    });
    expect(at).toBeGreaterThan(20);
    expect(g.w.divs[1].order.k).toBe("hold");
  });

  it("lưu ván là sổ lệnh: chạy lại ra đúng cùng một thế giới", () => {
    const o: Partial<GameSetup> = { sides: [{ money: 900, generals: ["Pincer", "Bulwark", "Thunderclap", "Sledgehammer"] }, { money: 900, generals: ["Grinder", "Old Fox"], brain: { name: "Máy", temper: "bold", level: 1, economy: true } }] };
    const g = van(o);
    const L: [number, Parameters<Game["submit"]>[1]][] = [
      [2, { k: "attack", d: 0, prov: 2 }], [5, { k: "attack", d: 1, prov: 1 }], [9, { k: "scan", x: 300, z: 160 }], [12, { k: "build", kind: "radar", x: 90, z: 210 }],
      [20, { k: "raise", template: "infantry", general: "Sledgehammer" }], [31, { k: "strike", wing: 0, x: 300, z: 160 }], [40, { k: "retreat", d: 0, prov: 0 }], [41.3, { k: "ability", id: "repair", x: 90, z: 210 }], [70, { k: "hold", d: 0, prov: 0, stand: true }]
    ];
    for (let i = 0; i < 1100; i++) {
      while (L.length && L[0][0] <= g.w.t) g.submit(0, L.shift()![1]);
      g.step();
      g.w.ev.length = 0;
    }
    expect(g.log.length).toBe(9);
    const b = van(o);
    for (const _ of b.replay(JSON.parse(JSON.stringify(g.log)), g.w.tick)) void _;
    expect(b.w.tick).toBe(g.w.tick);
    expect(b.w.hashState()).toBe(g.w.hashState());
  });

  it("ra lệnh cho sư đoàn đã tan thì bị từ chối bằng lời, không hỏng ván", () => {
    const g = van();
    chay(g, 2);
    const d = g.w.divs[0];
    for (const b of d.all) for (const u of b.units) u.hp = 0;
    chay(g, 6);
    const noi: string[] = [];
    for (const o of [{ k: "attack", d: 0, prov: 2 }, { k: "hold", d: 0, prov: 0 }, { k: "retreat", d: 0, prov: 0 }, { k: "split", d: 0, bns: [0] }, { k: "merge", d: 0 }, { k: "attack", d: 77, prov: 2 }, { k: "sign", id: 9999 }] as const) g.submit(0, o as never);
    for (let i = 0; i < 30; i++) {
      g.step();
      for (const e of g.w.ev) if (e.k === "refuse") noi.push(e.text ?? "");
      g.w.ev.length = 0;
    }
    expect(d.dead).toBe(true);
    expect(noi.length).toBe(7);
    expect(noi.every((s) => s.length > 4)).toBe(true);
    lanh(g.w);
  });

  it("cầu sập khi xe đang ở trên: xe trên cầu mất, xe khác không kẹt lại chỗ cầu gãy", () => {
    const g = van();
    g.submit(0, { k: "attack", d: 0, prov: 2 });
    const b = g.w.map.bridges[0];
    const tren = (): number => g.w.units.filter((u) => u.side === 0 && u.vehicle && u.hp > 0 && Math.abs(g.w.map.onBridge(u.x, u.z)?.l ?? 99) < b.half).length;
    let n = 0;
    for (let i = 0; i < 1800 && !n; i++) {
      chay(g, 0.1);
      n = tren();
    }
    expect(n).toBeGreaterThan(0);
    const live = g.w.units.filter((u) => u.side === 0 && u.vehicle && u.hp > 0).length;
    g.w.supply.hurtBridge(0, 999);
    expect(b.ok).toBe(false);
    expect(g.w.units.filter((u) => u.side === 0 && u.vehicle && u.hp > 0).length).toBe(live - n);
    chay(g, 25);
    lanh(g.w);
    expect(b.ok || b.fix > 0 || g.w.near(0, b.x, b.z, 45).length > 0).toBe(true);
  });

  it("ray đứt thì tàu dừng, hậu cần tự nối lại; cầu gãy không còn địch ở gần thì tự sửa", () => {
    const g = van();
    chay(g, 1);
    const w = g.w;
    w.supply.hurtBridge(0, 999);
    expect(w.map.bridges[0].ok).toBe(false);
    for (const d of w.divs) orderHold(w, d, d.side ? 3 : 0);
    chay(g, 40);
    expect(w.map.bridges[0].ok).toBe(true);
  });

  it("tạm dừng rồi ra lệnh: lệnh chờ sẵn, chạy tiếp thì có hiệu lực đúng một lần", () => {
    const g = van();
    chay(g, 1);
    g.submit(0, { k: "attack", d: 0, prov: 2 });
    expect(g.waiting).toBe(1);
    expect(g.w.divs[0].order.k).toBe("hold");
    g.step();
    expect(g.waiting).toBe(0);
    expect(g.w.divs[0].order).toMatchObject({ k: "attack", prov: 2 });
    expect(g.log).toHaveLength(1);
  });

  it("thắng và thua cùng một giây thì tính là thắng, bất kể luật nào viết trước", () => {
    for (const first of [true, false]) {
      const g = van({
        build(w, s) {
          addDivision(w, { side: 0, template: "infantry", name: "SĐ1", general: "Pincer", x: 80, z: 170, prov: 0 });
          const L = [(): void => s.at(3, () => s.lose("mất")), (): void => s.at(3, () => s.win("được"))];
          for (const f of first ? L : L.reverse()) f();
        }
      });
      chay(g, 6);
      expect(g.w.script!.outcome).toMatchObject({ win: true, why: "được" });
      expect(g.w.over?.winner).toBe(0);
    }
  });

  it("tờ trình: ký rồi thì thành lệnh, ký lần hai hay ký tờ đã cũ thì được báo lại", () => {
    const g = van();
    const w = g.w;
    let tim = null as { id: number } | null;
    for (let i = 0; i < 3000 && !tim; i++) {
      chay(g, 0.1);
      tim = w.staff.list(0)[0]?.p ?? null;
    }
    expect(tim).not.toBeNull();
    g.submit(0, { k: "sign", id: tim!.id });
    g.submit(0, { k: "sign", id: tim!.id });
    g.step();
    expect(w.ev.filter((e) => e.k === "signed").length).toBe(1);
    expect(w.ev.filter((e) => e.k === "refuse").length).toBe(1);
  });

  it("soi gương: hai bên đứng đối xứng thì tướng hai bên nghĩ giống nhau", () => {
    const map: MapDef = { ...BAI, sym: true, rivers: undefined, bridges: undefined, rails: undefined, links: undefined, structs: undefined, roads: undefined, towns: [{ x: 240, z: 160, r: 20, n: 10 }], forests: [[120, 70, 24]],
      provinces: [{ id: "a", name: "A", x: 80, z: 160, kind: "base", owner: 0 }, { id: "g", name: "G", x: 240, z: 160, kind: "city", owner: -1 }, { id: "b", name: "B", x: 400, z: 160, kind: "base", owner: 1 }] };
    for (const who of ["Pincer", "Sledgehammer", "Grinder", "Old Fox", "Bulwark"]) {
      const g = van({ map, build(w) {
        for (const s of [0, 1] as const) addDivision(w, { side: s, template: "mixed", name: "SĐ", general: who, x: s ? 400 : 80, z: 160, prov: s ? 2 : 0 });
      } });
      const w = g.w;
      const R = ([0, 1] as Side[]).map((s) => {
        const d = w.divs[s];
        d.order = { ...d.order, k: "attack", prov: 1, x: 240, z: 160 };
        return assess(w, d, goalOf(w, d)).list.map((q) => [q.k, Math.round(q.score)]);
      });
      expect(R[0]).toEqual(R[1]);
    }
  });
});
