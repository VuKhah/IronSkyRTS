import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { datan2, dcos, dexp, dsin, len } from "./fmath";
import type { MapDef } from "./mapdef";
import { PathFinder } from "./path";
import { Terrain } from "./terrain";

const MAP: MapDef = {
  id: "thu", name: "Thử", w: 480, h: 320, seed: 3,
  rivers: [{ pts: [[240, 0], [236, 160], [246, 320]], w: 16, big: true }],
  bridges: [{ id: "cau", name: "Cầu", x: 237, z: 160 }],
  mountains: [[90, 60, 90, 200, 14, 12]],
  roads: [[[20, 160], [60, 230], [130, 230], [200, 162], [237, 160], [300, 160], [460, 150]]],
  towns: [{ x: 380, z: 150, r: 26, n: 12 }],
  provinces: [{ id: "a", name: "Tây", x: 160, z: 100, kind: "wild", owner: 0 }, { id: "b", name: "Đông", x: 380, z: 150, kind: "city", owner: 1 }]
};

describe("toán tất định", () => {
  it("khớp Math với sai số nhỏ", () => {
    for (let a = -7; a < 7; a += 0.37) {
      expect(Math.abs(dsin(a) - Math.sin(a))).toBeLessThan(1e-6);
      expect(Math.abs(dcos(a) - Math.cos(a))).toBeLessThan(1e-6);
      expect(Math.abs(dexp(a) - Math.exp(a)) / Math.exp(a)).toBeLessThan(1e-3);
      expect(Math.abs(datan2(Math.sin(a), Math.cos(a)) - Math.atan2(Math.sin(a), Math.cos(a)))).toBeLessThan(1e-6);
    }
  });
  it("lõi không dùng hàm lệch theo máy", () => {
    const bad = /Math\.(random|sin|cos|tan|atan2?|hypot|exp|log|pow)\b|Date\.now|performance\.now|\bwindow\b|\bdocument\b/;
    for (const f of readdirSync("src/sim").filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))) {
      const code = readFileSync(`src/sim/${f}`, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
      expect(bad.test(code), f).toBe(false);
    }
  });
});

describe("địa hình và tìm đường", () => {
  const t = new Terrain(MAP);
  const p = new PathFinder(t);
  it("dựng hai lần ra y hệt nhau", () => expect(new Terrain(MAP).hash()).toBe(t.hash()));
  it("sông lớn chia tỉnh", () => {
    expect(t.provAt(200, 60)).toBe(0);
    expect(t.provAt(280, 60)).toBe(1);
  });
  it("xe né núi, lính leo qua được", () => {
    expect(t.open(0, 90, 130)).toBe(false);
    expect(t.open(1, 90, 130)).toBe(true);
    const r = p.find(0, { x: 40, z: 130 }, 160, 130)!;
    expect(r).not.toBeNull();
    let far = 0;
    for (const q of r.pts) far = Math.max(far, Math.abs(q[1] - 130));
    expect(far).toBeGreaterThan(40);
  });
  it("qua sông gần cầu rẻ hơn hẳn, cầu gãy thì đắt lên", () => {
    const a = p.find(0, { x: 200, z: 150 }, 290, 150)!.cost;
    t.setBridge(t.bridges[0], false);
    const b = p.find(0, { x: 200, z: 150 }, 290, 150)!.cost;
    t.setBridge(t.bridges[0], true);
    expect(b).toBeGreaterThan(a * 1.8);
  });
  it("đường trả về không đâm qua nhà, núi", () => {
    for (const [x, z, X, Z] of [[20, 40, 440, 280], [450, 20, 30, 300], [380, 100, 384, 210]]) {
      const r = p.find(0, { x, z }, X, Z)!;
      let c = { x, z };
      for (const q of r.pts) {
        const n = Math.ceil(len(q[0] - c.x, q[1] - c.z) / 2);
        for (let i = 1; i < n; i++) expect(t.block[0][t.cell(c.x + ((q[0] - c.x) * i) / n, c.z + ((q[1] - c.z) * i) / n)]).toBe(0);
        c = { x: q[0], z: q[1] };
      }
    }
  });
  it("đồi chắn tầm nhìn, hố bom hạ đất và lính nấp được", () => {
    expect(t.clear(60, 130, 2, 120, 130, 2)).toBe(false);
    const y = t.ground(330, 60);
    const n = t.covers.length;
    expect(t.crater(330, 60, 4.5, 1.25, true)).toBe(true);
    expect(t.ground(330, 60)).toBeLessThan(y - 0.6);
    expect(t.covers.length).toBe(n + 4);
  });
});
