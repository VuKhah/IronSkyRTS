/**
 * ĐỊA HÌNH: dựng từ MapDef, dùng chung cho luật và phần vẽ.
 * Hai lớp lưới: ô MỊN 2 đơn vị (20 m) cho chỗ nấp, va chạm, đường đi gần; ô THÔ 8 đơn vị cho đường dài, sương mù, bản đồ nguy hiểm.
 * Đất bị phá là phá thật: hố bom hạ độ cao, rừng bị san, nhà sập.
 */
import { BRIDGE } from "../content/economy";
import { GROUND_COST, PROP_HP, WOODS_SEE } from "../content/terrain";
import { clamp, dexp, len, noise, Rng, segDist } from "./fmath";
import { type BridgeDef, type MapDef, type Pt, STRIP_HALF, type StructKind, stripOf } from "./mapdef";

export const CELL = 2;
export const COARSE = 8;
export const WATER_Y = -0.5;
/** nước: 0 khô, 1 suối, 2 sông lớn, 3 biển */
export type Water = 0 | 1 | 2 | 3;
/** lớp đường đi: xe, lính, tàu */
export type Layer = 0 | 1 | 2;

export type PropKind = "house" | "wall" | "bags" | "rock" | "hay" | "fence" | "struct";
export interface Prop {
  id: number;
  kind: PropKind;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  h0: number;
  hp: number;
  hp0: number;
  /** đã sập */
  down: boolean;
  /** kiểu dáng, chỉ để vẽ */
  look: number;
  town: number;
  struct?: number;
}
export interface Tree {
  x: number;
  z: number;
  k: number;
  c: number;
  lone: boolean;
  down?: boolean;
}
export interface Bridge extends BridgeDef {
  i: number;
  /** hướng dọc cầu */
  hx: number;
  hz: number;
  half: number;
  wide: number;
  y: number;
  ramp: [number, number];
  hp: number;
  hp0: number;
  ok: boolean;
  /** giây còn phải sửa */
  fix: number;
}
/** Chỗ nấp của một người lính: đứng ở (x, z), nhô ra ở (px, pz), che khỏi hướng (nx, nz). */
export interface Cover {
  id: number;
  x: number;
  z: number;
  px: number;
  pz: number;
  nx: number;
  nz: number;
  low: boolean;
  prop: Prop | null;
  lean: number;
  tree?: boolean;
  hole?: boolean;
  /** công sự nào đã đào ra chỗ này */
  work?: number;
  by: number;
  dead?: boolean;
}

export const RAMP_SLOPE = 0.17;

export class Terrain {
  readonly w: number;
  readonly h: number;
  readonly nx: number;
  readonly nz: number;
  readonly cx: number;
  readonly cz: number;
  readonly height: Float32Array;
  readonly origin: Float32Array;
  readonly forest: Uint8Array;
  readonly water: Uint8Array;
  readonly swamp: Uint8Array;
  readonly road: Uint8Array;
  readonly town: Uint8Array;
  readonly block: [Uint8Array, Uint8Array, Uint8Array];
  readonly cost: [Float32Array, Float32Array, Float32Array];
  /** chiều cao vật chắn tầm nhìn, lưới 1 đơn vị */
  readonly obst: Float32Array;
  readonly prov: Uint8Array;
  readonly props: Prop[] = [];
  readonly trees: Tree[] = [];
  readonly bridges: Bridge[] = [];
  readonly covers: Cover[] = [];
  private readonly coverAt: Cover[][];
  /** ô thô đã đổi, bộ tìm đường đọc rồi xóa */
  readonly dirty: number[] = [];
  readonly holes: { x: number; z: number }[] = [];

  constructor(readonly def: MapDef) {
    this.w = def.w;
    this.h = def.h;
    this.nx = def.w / CELL;
    this.nz = def.h / CELL;
    this.cx = Math.ceil(def.w / COARSE);
    this.cz = Math.ceil(def.h / COARSE);
    const n = this.nx * this.nz;
    this.height = new Float32Array((this.nx + 1) * (this.nz + 1));
    this.forest = new Uint8Array(n);
    this.water = new Uint8Array(n);
    this.swamp = new Uint8Array(n);
    this.road = new Uint8Array(n);
    this.town = new Uint8Array(n);
    this.block = [new Uint8Array(n), new Uint8Array(n), new Uint8Array(n)];
    this.cost = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
    this.obst = new Float32Array(def.w * def.h);
    this.prov = new Uint8Array(this.cx * this.cz).fill(255);
    this.coverAt = Array.from({ length: this.cx * this.cz }, () => []);
    this.shape();
    this.level();
    this.layRoads();
    this.origin = this.height.slice();
    this.raiseBridges();
    this.build();
    this.plant();
    this.price(0, 0, this.nx - 1, this.nz - 1);
    this.findCovers();
    this.divide();
    this.dirty.length = 0;
  }

  // ---------- dựng ----------
  private riverDist(pts: Pt[], x: number, z: number): number {
    let m = 1e9;
    for (let i = 1; i < pts.length; i++) m = Math.min(m, segDist(x, z, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]));
    return m;
  }

  /** Dương là ở ngoài biển, càng lớn càng xa bờ. */
  private seaDepth(x: number, z: number): number {
    const { sea, islands, seed } = this.def;
    if (!sea) return -1e9;
    let d = -1e9;
    for (const poly of sea) {
      let inside = false;
      let m = 1e9;
      // cạnh nằm ở mép bản đồ thì coi như biển còn kéo dài ra ngoài
      const out = (p: Pt): Pt => [p[0] <= 0 ? -90 : p[0] >= this.w ? this.w + 90 : p[0], p[1] <= 0 ? -90 : p[1] >= this.h ? this.h + 90 : p[1]];
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [ax, az] = out(poly[i]);
        const [bx, bz] = out(poly[j]);
        m = Math.min(m, segDist(x, z, ax, az, bx, bz));
        if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
      }
      d = Math.max(d, inside ? m : -m);
    }
    const wob = noise(x / 34, z / 34, seed + 5) * 11 + noise(x / 13, z / 13, seed + 6) * 3.5;
    d += wob;
    if (islands) for (const [a, b, r] of islands) d = Math.min(d, len(x - a, z - b) - r + wob * 0.8);
    return d;
  }

  private shape(): void {
    const { def, w, h, nx, nz, height } = this;
    const s = def.seed;
    const rng = new Rng(s * 131 + 7);
    const ridges = [...(def.ridges ?? [])];
    for (let i = 0; i < (def.wildRidge ?? 0); i++) {
      const x = rng.range(30, w - 30);
      const z = rng.range(30, h - 30);
      const l = rng.range(12, 34);
      const a = rng.range(-1, 1);
      const b = rng.next() < 0.5 ? -1 : 1;
      const k = Math.sqrt(1 - a * a) * b;
      if (def.provinces.some((p) => len(p.x - x, p.z - z) < 34)) continue;
      ridges.push([x - a * l, z - k * l, x + a * l, z + k * l, rng.range(2.4, 5), rng.range(6, 11)]);
    }
    const raw = (x: number, z: number): [number, number, number] => {
      let y = 0.7 + noise(x / 92, z / 92, s) * 1.5 + noise(x / 37, z / 37, s + 1) * 0.7 + noise(x / 14, z / 14, s + 2) * 0.22;
      for (const [a, b, c, d, hh, ww] of ridges) {
        const q = segDist(x, z, a, b, c, d) / ww;
        if (q < 3) y += hh * dexp(-1.1 * q * q);
      }
      let rock = 0;
      for (const [a, b, c, d, hh, ww] of def.mountains ?? []) {
        const q = segDist(x, z, a, b, c, d) / (ww * (1 + noise(x / 22, z / 22, s + 9) * 0.35));
        if (q < 2.6) {
          y += hh * dexp(-1.4 * q * q) * (1 + noise(x / 9, z / 9, s + 3) * 0.28);
          if (q < 0.95) rock = 1;
        }
      }
      for (const p of def.provinces) {
        // chỗ có phố hay công trình thì san phẳng bớt
        const q = len(p.x - x, p.z - z) / 30;
        if (q < 1.6) y += (0.8 - y) * dexp(-2.2 * q * q) * 0.8;
      }
      let wet = 0;
      for (const r of def.rivers ?? []) {
        const e = this.riverDist(r.pts, x + noise(x / 26, z / 26, s + 11) * 5, z + noise(x / 26, z / 26, s + 12) * 5) - r.w / 2;
        if (e > 14) continue;
        if (r.big) {
          y = e < 0 ? Math.max(-2.4, -0.7 + e * 0.5) : y * Math.min(1, e / 12) + 0.12 * Math.min(1, e / 3);
          if (e < 0) wet = 2;
        } else {
          y = y * clamp((e + 2) / 9, 0, 1) - 1.5 * dexp(-Math.max(0, e + 1.4) * Math.max(0, e + 1.4) * 0.35);
          if (e < 0.6 && wet < 1) wet = 1;
        }
      }
      const sd = this.seaDepth(x, z);
      if (sd > 0) {
        y = Math.max(-4, -0.62 - sd * 0.17);
        wet = 3;
        rock = 0;
      } else if (sd > -20) y = 0.02 + y * clamp(-sd / 20, 0, 1);
      return [y, wet, rock];
    };
    const at = (x: number, z: number): [number, number, number] => {
      const a = raw(x, z);
      if (!def.sym) return a;
      const b = raw(w - x, h - z);
      return [(a[0] + b[0]) / 2, Math.max(a[1], b[1]), Math.max(a[2], b[2])];
    };
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const [y, wet, rock] = at(i * CELL, j * CELL);
        height[j * (nx + 1) + i] = y;
        if (i < nx && j < nz) {
          const k = j * nx + i;
          this.water[k] = wet;
          if (rock) this.block[0][k] = 2;
        }
      }
    for (const [a, b, r] of this.both(def.swamps ?? []))
      this.disc(a, b, r * 1.2, (k, d) => {
        if (d < r * (1 + noise(k * 0.13, r, s) * 0.15) && !this.water[k]) this.swamp[k] = 1;
      });
  }

  /** San nền: sân bay và công trình đứng trên đất phẳng, thoải dần ra ngoài. */
  private level(): void {
    const { def, height, nx, nz } = this;
    const flat = (x: number, z: number, hw: number, hd: number, soft: number): void => {
      if (this.water[this.cell(x, z)]) return;
      const y0 = Math.max(0.7, this.ground(x, z));
      for (let j = Math.max(0, Math.floor((z - hd - soft) / CELL)); j <= Math.min(nz, Math.ceil((z + hd + soft) / CELL)); j++)
        for (let i = Math.max(0, Math.floor((x - hw - soft) / CELL)); i <= Math.min(nx, Math.ceil((x + hw + soft) / CELL)); i++) {
          const k = j * (nx + 1) + i;
          if (height[k] < 0.25) continue;
          const d = Math.max(Math.abs(i * CELL - x) - hw, Math.abs(j * CELL - z) - hd, 0) / soft;
          if (d >= 1) continue;
          const u = 1 - d * d * (3 - 2 * d);
          height[k] += (y0 - height[k]) * u;
        }
    };
    for (const s of def.structs ?? []) {
      if (s.kind === "crane") continue;
      if (s.kind === "airbase") {
        const R = stripOf(this.h, s);
        flat(s.x, s.z + 13 * R.down, STRIP_HALF, 21, 12);
      } else flat(s.x, s.z, 9, 8, 9);
    }
  }
  /** Dải sân bay (đường băng, bãi đỗ): không nhà, không cây. */
  private onStrip(x: number, z: number, m = 0): boolean {
    for (const s of this.def.structs ?? []) {
      if (s.kind !== "airbase") continue;
      const R = stripOf(this.h, s);
      if (Math.abs(x - s.x) < STRIP_HALF + 4 + m && Math.abs(z - (s.z + 15 * R.down)) < 16 + m) return true;
    }
    return false;
  }

  /** Bản đồ đối xứng thì mỗi thứ có thêm một bản quay 180 độ. */
  private both<T extends [number, number, ...number[]]>(list: T[]): T[] {
    if (!this.def.sym) return list;
    return list.flatMap((a) => (Math.abs(a[0] * 2 - this.w) < 1 && Math.abs(a[1] * 2 - this.h) < 1 ? [a] : [a, [this.w - a[0], this.h - a[1], ...a.slice(2)] as T]));
  }

  private disc(x: number, z: number, r: number, f: (k: number, d: number) => void): void {
    for (let j = Math.max(0, Math.floor((z - r) / CELL)); j <= Math.min(this.nz - 1, Math.floor((z + r) / CELL)); j++)
      for (let i = Math.max(0, Math.floor((x - r) / CELL)); i <= Math.min(this.nx - 1, Math.floor((x + r) / CELL)); i++) f(j * this.nx + i, len((i + 0.5) * CELL - x, (j + 0.5) * CELL - z));
  }

  private layRoads(): void {
    const put = (lines: Pt[][], v: number, r: number): void => {
      for (const p of lines)
        for (let i = 1; i < p.length; i++) {
          const [ax, az] = p[i - 1];
          const [bx, bz] = p[i];
          const n = Math.ceil(len(bx - ax, bz - az));
          for (let k = 0; k <= n; k++) {
            const x = ax + ((bx - ax) * k) / n;
            const z = az + ((bz - az) * k) / n;
            if (x < 0 || z < 0 || x >= this.w || z >= this.h) continue;
            this.disc(x, z, r, (c, d) => {
              if (d < r && this.road[c] !== 1) this.road[c] = v;
            });
          }
        }
    };
    put(this.def.roads ?? [], 1, 2.2);
    put(this.def.rails ?? [], 2, 1.8);
  }

  private raiseBridges(): void {
    for (const b of this.def.bridges ?? []) {
      const river = (this.def.rivers ?? []).filter((r) => r.big).reduce<{ d: number; r: { pts: Pt[]; w: number } | null }>((m, r) => {
        const d = this.riverDist(r.pts, b.x, b.z);
        return d < m.d ? { d, r } : m;
      }, { d: 1e9, r: null }).r;
      let fx = 0;
      let fz = 1;
      if (river) {
        let m = 1e9;
        for (let i = 1; i < river.pts.length; i++) {
          const [ax, az] = river.pts[i - 1];
          const [bx, bz] = river.pts[i];
          const d = segDist(b.x, b.z, ax, az, bx, bz);
          if (d < m) {
            m = d;
            const l = len(bx - ax, bz - az) || 1;
            fx = (bx - ax) / l;
            fz = (bz - az) / l;
          }
        }
      }
      const o: Bridge = { ...b, i: this.bridges.length, hx: -fz, hz: fx, half: (river?.w ?? 16) / 2 + 3, wide: b.rail ? 5.4 : 4, y: 0, ramp: [0, 0], hp: b.hp ?? BRIDGE.hp, hp0: b.hp ?? BRIDGE.hp, ok: true, fix: 0 };
      if (o.hx < 0) {
        o.hx = -o.hx;
        o.hz = -o.hz;
      }
      const q = (l: number, n = 0): number => this.ground(o.x + o.hx * l - o.hz * n, o.z + o.hz * l + o.hx * n);
      o.y = Math.max(0.5, q(-o.half), q(o.half)) + 0.35;
      for (const s of [0, 1] as const) {
        let d = 0.5;
        while (d < 11 && o.y - RAMP_SLOPE * d > q((s ? 1 : -1) * (o.half + d))) d += 0.25;
        o.ramp[s] = d;
      }
      this.bridges.push(o);
    }
  }

  private addProp(kind: PropKind, x: number, z: number, w: number, d: number, h: number, town = -1, look = 0, hp: number = kind === "house" ? PROP_HP.house : kind === "rock" ? 1e9 : PROP_HP.wall): Prop {
    const p: Prop = { id: this.props.length, kind, x, z, w, d, h, h0: h, hp, hp0: hp, down: false, look, town };
    this.props.push(p);
    this.stamp(p);
    return p;
  }

  private build(): void {
    const { def } = this;
    const rng = new Rng(def.seed * 77 + 3);
    const towns = (def.towns ?? []).flatMap((t) => (def.sym && (Math.abs(t.x * 2 - this.w) > 1 || Math.abs(t.z * 2 - this.h) > 1) ? [{ ...t, m: false }, { ...t, m: true }] : [{ ...t, m: false }]));
    const free = (x: number, z: number, r: number): boolean => {
      for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, r], [r, -r], [-r, -r]]) {
        const k = this.cell(x + a, z + b);
        if (this.water[k] || this.road[k] || this.block[0][k]) return false;
      }
      return !this.props.some((p) => Math.abs(p.x - x) < p.w / 2 + r + 0.6 && Math.abs(p.z - z) < p.d / 2 + r + 0.6) && !this.onStrip(x, z, r) && !(def.structs ?? []).some((s) => len(s.x - x, s.z - z) < 13);
    };
    towns.forEach((t, ti) => {
      const start = this.props.length;
      if (t.m) {
        const src = this.props.filter((p) => p.town === ti - 1);
        for (const p of src) this.addProp(p.kind, this.w - p.x, this.h - p.z, p.w, p.d, p.h, ti, p.look);
      } else {
        for (let g = 0; g < t.n * 7 && this.props.length - start < t.n; g++) {
          const a = rng.range(-1, 1);
          const b = rng.range(-1, 1);
          const q = a * a + b * b;
          if (q > 1) continue;
          const x = Math.round((t.x + a * t.r) / 3) * 3;
          const z = Math.round((t.z + b * t.r) / 3) * 3;
          const w = rng.range(5.6, 8.2);
          const d = rng.range(5.6, 8.2);
          if (len(x - t.x, z - t.z) < 9 || !free(x, z, Math.max(w, d) / 2)) continue;
          this.addProp("house", x, z, w, d, t.big && q < 0.3 ? rng.range(7.5, 11) : rng.range(4.6, 5.8), ti, rng.int(6));
        }
        for (let g = 0; g < t.n; g++) {
          const x = t.x + rng.range(-1, 1) * (t.r + 4);
          const z = t.z + rng.range(-1, 1) * (t.r + 4);
          if (!free(x, z, 2.4)) continue;
          const turn = rng.next() < 0.5;
          const kind = rng.next() < 0.62 ? "wall" : rng.next() < 0.5 ? "fence" : "bags";
          const [a, b, hh] = kind === "wall" ? [0.9, 5, 1.15] : kind === "fence" ? [0.5, 6.4, 0.9] : [1.2, 5, 1.1];
          this.addProp(kind, x, z, turn ? b : a, turn ? a : b, hh, ti, rng.int(4));
        }
      }
      this.disc(t.x, t.z, t.r + 3, (k, d) => {
        if (d < t.r + 3 && !this.water[k]) this.town[k] = ti + 1;
      });
    });
    // đá tảng và đống rơm rải ngoài đồng: chỗ nấp cho lính ở bãi trống
    const n = Math.round((this.w * this.h) / 9000);
    for (let g = 0; g < n; g++) {
      const x = rng.range(8, def.sym ? this.w / 2 : this.w - 8);
      const z = rng.range(8, this.h - 8);
      if (!free(x, z, 3)) continue;
      const rock = rng.next() < 0.55;
      const r = rock ? rng.range(2.2, 3.1) : 2.2;
      this.addProp(rock ? "rock" : "hay", x, z, r, r, rock ? 1.7 : 1.6, -1, rng.int(4));
      if (def.sym) this.addProp(rock ? "rock" : "hay", this.w - x, this.h - z, r, r, rock ? 1.7 : 1.6, -1, 0);
    }
  }

  private plant(): void {
    const { def } = this;
    const rng = new Rng(def.seed * 53 + 11);
    const discs: [number, number, number][] = [...(def.forests ?? [])];
    for (let i = 0; i < (def.wildForest ?? 0); i++) {
      const x = rng.range(12, def.sym ? this.w / 2 : this.w - 12);
      const z = rng.range(12, this.h - 12);
      const r = rng.range(9, 20);
      if (def.provinces.some((p) => len(p.x - x, p.z - z) < r + 16) || (def.structs ?? []).some((p) => len(p.x - x, p.z - z) < r + 12)) continue;
      discs.push([x, z, r]);
      if (rng.next() < 0.6) discs.push([x + rng.range(-1, 1) * r * 1.3, z + rng.range(-1, 1) * r * 1.3, r * 0.75]);
    }
    for (const [x, z, r] of this.both(discs))
      this.disc(x, z, r * 1.3, (k, d) => {
        const e = r * (1 + noise((k % this.nx) * 0.21, Math.floor(k / this.nx) * 0.21, def.seed + 21) * 0.24);
        if (d < e && !this.water[k] && !this.road[k] && !this.town[k] && this.block[0][k] !== 2) this.forest[k] = 1;
      });
    // đất quanh công trình phải trống
    for (const s of def.structs ?? []) {
      this.disc(s.x, s.z, 13, (k, d) => (d < 13 ? (this.forest[k] = 0) : 0));
      if (s.kind === "airbase") this.disc(s.x, s.z, 80, (k) => (this.onStrip((k % this.nx) * CELL, Math.floor(k / this.nx) * CELL) ? (this.forest[k] = 0) : 0));
    }
    for (const p of this.props) this.disc(p.x, p.z, p.w / 2 + 2, (k) => (this.forest[k] = 0));
    for (let j = 0; j < this.nz; j++)
      for (let i = 0; i < this.nx; i++) {
        const k = j * this.nx + i;
        if (def.sym && j * this.nx + i > (this.nx * this.nz) / 2) break;
        const inWood = this.forest[k] === 1;
        const c = rng.next();
        if (inWood ? c > 0.42 : c > 0.0035 || this.water[k] || this.road[k] || this.town[k] || this.block[0][k] || this.swamp[k]) continue;
        const x = (i + rng.range(0.15, 0.85)) * CELL;
        const z = (j + rng.range(0.15, 0.85)) * CELL;
        if (!inWood && (this.onStrip(x, z, 2) || (def.structs ?? []).some((q) => len(q.x - x, q.z - z) < 12))) continue;
        if (!inWood && this.props.some((p) => Math.abs(p.x - x) < p.w / 2 + 2 && Math.abs(p.z - z) < p.d / 2 + 2)) continue;
        const t: Tree = { x, z, k: rng.next(), c: rng.next(), lone: !inWood };
        this.trees.push(t);
        if (def.sym) this.trees.push({ ...t, x: this.w - x, z: this.h - z });
      }
  }

  // ---------- lưới ----------
  cell(x: number, z: number): number {
    return clamp(Math.floor(z / CELL), 0, this.nz - 1) * this.nx + clamp(Math.floor(x / CELL), 0, this.nx - 1);
  }
  coarse(x: number, z: number): number {
    return clamp(Math.floor(z / COARSE), 0, this.cz - 1) * this.cx + clamp(Math.floor(x / COARSE), 0, this.cx - 1);
  }
  inside(x: number, z: number, m = 3): boolean {
    return x > m && z > m && x < this.w - m && z < this.h - m;
  }
  open(l: Layer, x: number, z: number): boolean {
    return this.inside(x, z) && !this.block[l][this.cell(x, z)];
  }
  inForest(x: number, z: number): boolean {
    return this.forest[this.cell(x, z)] === 1;
  }

  /** Ô trống gần nhất; -1 nếu quanh đó bít hết. */
  nearestOpen(l: Layer, x: number, z: number, reach = 12): number {
    const I = clamp(Math.floor(x / CELL), 0, this.nx - 1);
    const J = clamp(Math.floor(z / CELL), 0, this.nz - 1);
    const bl = this.block[l];
    for (let r = 0; r < reach; r++) {
      let best = -1;
      let bd = 1e9;
      for (let j = J - r; j <= J + r; j++)
        for (let i = I - r; i <= I + r; i++) {
          if (Math.max(Math.abs(i - I), Math.abs(j - J)) !== r || i < 1 || j < 1 || i >= this.nx - 1 || j >= this.nz - 1) continue;
          const k = j * this.nx + i;
          if (bl[k]) continue;
          const dx = (i + 0.5) * CELL - x;
          const dz = (j + 0.5) * CELL - z;
          const d = dx * dx + dz * dz;
          if (d < bd) {
            bd = d;
            best = k;
          }
        }
      if (best >= 0) return best;
    }
    return -1;
  }
  /** Điểm đứng được gần nhất với (x, z). */
  snap(l: Layer, x: number, z: number, reach = 30): { x: number; z: number } {
    x = clamp(x, 6, this.w - 6);
    z = clamp(z, 6, this.h - 6);
    if (this.open(l, x, z)) return { x, z };
    const k = this.nearestOpen(l, x, z, reach);
    return k < 0 ? { x, z } : { x: ((k % this.nx) + 0.5) * CELL, z: (Math.floor(k / this.nx) + 0.5) * CELL };
  }

  /** Độ cao mặt đất, không tính cầu và mặt nước. */
  ground(x: number, z: number): number {
    const a = clamp(x / CELL, 0, this.nx - 0.001);
    const b = clamp(z / CELL, 0, this.nz - 0.001);
    const i = Math.floor(a);
    const j = Math.floor(b);
    const u = a - i;
    const v = b - j;
    const k = j * (this.nx + 1) + i;
    const H = this.height;
    return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + this.nx + 1] * (1 - u) + H[k + this.nx + 2] * u) * v;
  }

  onBridge(x: number, z: number, extra = 0): { b: Bridge; l: number; n: number } | null {
    for (const b of this.bridges) {
      const dx = x - b.x;
      const dz = z - b.z;
      if (dx > 40 || dx < -40 || dz > 40 || dz < -40) continue;
      const l = dx * b.hx + dz * b.hz;
      const n = dz * b.hx - dx * b.hz;
      if (Math.abs(n) < b.wide + extra && Math.abs(l) < b.half + b.ramp[l > 0 ? 1 : 0] + extra) return { b, l, n };
    }
    return null;
  }

  /** Độ cao chỗ đứng: trên cầu thì là mặt cầu, trên sông thì là mặt nước (quân đi phà). */
  y(x: number, z: number): number {
    const g = this.ground(x, z);
    if (g > 2.2) return g;
    if (this.bridges.length) {
      const q = this.onBridge(x, z);
      if (q && q.b.ok) return Math.max(g, q.b.y - Math.max(0, Math.abs(q.l) - q.b.half) * RAMP_SLOPE);
    }
    return this.water[this.cell(x, z)] >= 2 && g < WATER_Y ? WATER_Y : g;
  }

  private stamp(p: Prop): void {
    for (let z = Math.floor(p.z - p.d / 2 - 0.3); z <= p.z + p.d / 2 + 0.3; z++)
      for (let x = Math.floor(p.x - p.w / 2 - 0.3); x <= p.x + p.w / 2 + 0.3; x++)
        if (x >= 0 && z >= 0 && x < this.w && z < this.h && Math.abs(x + 0.5 - p.x) < p.w / 2 + 0.35 && Math.abs(z + 0.5 - p.z) < p.d / 2 + 0.35) this.obst[z * this.w + x] = p.h;
  }

  /** Công trình của luật (kho, radar...) cũng là vật chắn. */
  addStruct(x: number, z: number, w: number, d: number, h: number, struct: number, kind: StructKind): Prop {
    const p = this.addProp("struct", x, z, w, d, h, -1, 0, 1e9);
    p.struct = struct;
    if (kind !== "crane") this.price(Math.floor((x - w) / CELL) - 1, Math.floor((z - d) / CELL) - 1, Math.floor((x + w) / CELL) + 1, Math.floor((z + d) / CELL) + 1);
    this.coversOf(p);
    return p;
  }

  /** Sông gần cầu còn tốt thì công binh có sẵn bến phà, qua nhanh hơn hẳn. */
  nearBridge(x: number, z: number): boolean {
    for (const b of this.bridges) if (b.ok && (b.x - x) * (b.x - x) + (b.z - z) * (b.z - z) < GROUND_COST.river.reach * GROUND_COST.river.reach) return true;
    return false;
  }

  /** Tính lại ô nào cấm, ô nào tốn bao nhiêu, trong một vùng. */
  price(i0: number, j0: number, i1: number, j1: number): void {
    const { nx, nz } = this;
    i0 = Math.max(0, i0);
    j0 = Math.max(0, j0);
    i1 = Math.min(nx - 1, i1);
    j1 = Math.min(nz - 1, j1);
    const [bv, bi, bs] = this.block;
    const [cv, ci, cs] = this.cost;
    const { car: C, man: M, river: R } = GROUND_COST;
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const k = j * nx + i;
        const x = (i + 0.5) * CELL;
        const z = (j + 0.5) * CELL;
        const wet = this.water[k];
        const rock = bv[k] === 2;
        const edge = x < 4 || z < 4 || x > this.w - 4 || z > this.h - 4;
        const slope = Math.abs(this.ground(x + 1.5, z) - this.ground(x - 1.5, z)) + Math.abs(this.ground(x, z + 1.5) - this.ground(x, z - 1.5));
        const f = this.forest[k];
        const sw = this.swamp[k];
        let v = 1 + (f ? C.woods : 0) + (wet === 1 ? C.ford : 0) + (sw ? C.swamp : 0) + slope * C.slope;
        let s = 1 + (f ? M.woods : 0) + (wet === 1 ? M.ford : 0) + (sw ? M.swamp : 0) + slope * M.slope;
        if (this.road[k] === 1 && wet < 2) {
          v = C.road;
          s = M.road;
        } else if (this.road[k] === 2 && wet < 2) v = Math.min(v, C.track);
        if (wet === 2) {
          const c = this.nearBridge(x, z) ? R.near : R.open;
          v = s = c;
          const q = this.onBridge(x, z);
          if (q && q.b.ok) v = s = R.bridge;
        }
        if (rock) s = M.rock;
        cv[k] = v;
        ci[k] = s;
        const sea = wet === 3;
        bv[k] = rock ? 2 : edge || sea ? 1 : 0;
        bi[k] = edge || sea ? 1 : 0;
        const deep = this.ground(x, z);
        bs[k] = !sea || deep > -1.15 || edge ? 1 : 0;
        cs[k] = deep > -2 ? 3.2 : deep > -2.8 ? 1.5 : 1;
      }
    const x0 = i0 * CELL;
    const x1 = (i1 + 1) * CELL;
    const z0 = j0 * CELL;
    const z1 = (j1 + 1) * CELL;
    for (const p of this.props) {
      if (p.x + p.w < x0 - 3 || p.x - p.w > x1 + 3 || p.z + p.d < z0 - 3 || p.z - p.d > z1 + 3) continue;
      const hard = p.kind === "house" || p.kind === "rock" || p.kind === "struct";
      const m = hard ? 1.7 : 1.2;
      for (let j = Math.max(j0, Math.floor((p.z - p.d / 2 - m) / CELL)); j <= Math.min(j1, Math.floor((p.z + p.d / 2 + m) / CELL)); j++)
        for (let i = Math.max(i0, Math.floor((p.x - p.w / 2 - m) / CELL)); i <= Math.min(i1, Math.floor((p.x + p.w / 2 + m) / CELL)); i++) {
          const a = Math.abs((i + 0.5) * CELL - p.x) - p.w / 2;
          const b = Math.abs((j + 0.5) * CELL - p.z) - p.d / 2;
          const k = j * nx + i;
          if (hard) {
            if (a < 1.7 && b < 1.7 && !bv[k]) bv[k] = 1;
            if (a < 0.35 && b < 0.35) bi[k] = 1;
          } else if (!p.down && a < 1.2 && b < 1.2) cv[k] += C.clutter;
        }
    }
    for (let j = Math.floor((j0 * CELL) / COARSE); j <= Math.min(this.cz - 1, Math.floor((j1 * CELL) / COARSE)); j++)
      for (let i = Math.floor((i0 * CELL) / COARSE); i <= Math.min(this.cx - 1, Math.floor((i1 * CELL) / COARSE)); i++) this.dirty.push(j * this.cx + i);
  }

  // ---------- chỗ nấp ----------
  addCover(c: Omit<Cover, "id" | "by">): Cover | null {
    if (c.x < 3 || c.z < 3 || c.x > this.w - 3 || c.z > this.h - 3 || this.block[1][this.cell(c.x, c.z)]) return null;
    const o = c as Cover;
    o.id = this.covers.length;
    o.by = -1;
    this.covers.push(o);
    this.coverAt[this.coarse(c.x, c.z)].push(o);
    return o;
  }
  private coversOf(p: Prop): void {
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const L = nx ? p.d : p.w;
      const half = nx ? p.w / 2 : p.d / 2;
      const x = p.x - nx * (half + 0.65);
      const z = p.z - nz * (half + 0.65);
      const tx = nx ? 0 : 1;
      const tz = nx ? 1 : 0;
      const low = p.h < 1.8;
      if (L < 1.4) continue;
      if (low) {
        const n = Math.max(1, Math.floor(L / 1.7));
        for (let i = 0; i < n; i++) {
          const o = (i - (n - 1) / 2) * 1.7;
          this.addCover({ x: x + tx * o, z: z + tz * o, px: x + tx * o, pz: z + tz * o, nx, nz, low, prop: p, lean: 0 });
        }
      } else
        for (const s of [1, -1]) {
          const o = s * (L / 2 - 0.35);
          this.addCover({ x: x + tx * o, z: z + tz * o, px: x + tx * (o + s * 1.1), pz: z + tz * (o + s * 1.1), nx, nz, low, prop: p, lean: tx * s * -nz + tz * s * nx > 0 ? 1 : -1 });
        }
    }
  }
  private findCovers(): void {
    for (const p of this.props) this.coversOf(p);
    this.trees.forEach((t, i) => {
      if (t.lone || i % 4 > 1) return;
      for (const nx of [1, -1]) this.addCover({ x: t.x - nx * 0.85, z: t.z, px: t.x - nx * 0.85, pz: t.z + 0.5, nx, nz: 0, low: false, prop: null, lean: 1, tree: true });
    });
  }
  coversNear(x: number, z: number, r: number): Cover[] {
    const out: Cover[] = [];
    for (let j = Math.max(0, Math.floor((z - r) / COARSE)); j <= Math.min(this.cz - 1, Math.floor((z + r) / COARSE)); j++)
      for (let i = Math.max(0, Math.floor((x - r) / COARSE)); i <= Math.min(this.cx - 1, Math.floor((x + r) / COARSE)); i++)
        for (const c of this.coverAt[j * this.cx + i]) if (!c.dead && (c.x - x) * (c.x - x) + (c.z - z) * (c.z - z) < r * r) out.push(c);
    return out;
  }

  // ---------- tầm nhìn ----------
  /** Hai điểm có nhìn thấy nhau không: tia đi trên mặt đất nhấp nhô, vướng nhà, tường, rừng sâu. h là độ cao mắt so với đất. */
  clear(x1: number, z1: number, h1: number, x2: number, z2: number, h2: number, woods: number = WOODS_SEE): boolean {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const L = Math.sqrt(dx * dx + dz * dz);
    if (L < 2) return true;
    const n = Math.ceil(L / 1.3);
    const a = this.y(x1, z1) + h1;
    const b = this.y(x2, z2) + h2;
    let f = 0;
    for (let i = 1; i < n; i++) {
      const u = i / n;
      const x = x1 + dx * u;
      const z = z1 + dz * u;
      const y = a + (b - a) * u;
      const g = this.ground(x, z);
      if (g > y) return false;
      const v = this.obst[Math.floor(z) * this.w + Math.floor(x)];
      if (v && g + v > y && u * L > 0.7 && (1 - u) * L > 0.7) return false;
      if (this.forest[this.cell(x, z)] && y - g < 7 && (f += L / n) > woods) return false;
    }
    return true;
  }

  // ---------- phá ----------
  /** Hố bom: đất lõm thật, miệng méo, hố chồng hố thì đào thêm ít dần. Trả về true nếu tạo ra hố lính nấp được. */
  crater(x: number, z: number, r: number, deep: number, big: boolean): boolean {
    if (!this.inside(x, z, 5)) return false;
    const c = this.cell(x, z);
    if (this.water[c] >= 2 || this.block[0][c] === 2) return false;
    const n = this.nx + 1;
    const H = this.height;
    const O = this.origin;
    const i0 = Math.max(0, Math.floor((x - r * 1.5) / CELL));
    const i1 = Math.min(this.nx, Math.floor((x + r * 1.5) / CELL + 1));
    const j0 = Math.max(0, Math.floor((z - r * 1.5) / CELL));
    const j1 = Math.min(this.nz, Math.floor((z + r * 1.5) / CELL + 1));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const u = (len(i * CELL - x, j * CELL - z) / r) * (1 + (((i * 7 + j * 13 + Math.floor(x) * 3) % 5) - 2) * 0.075);
        if (u >= 1.5) continue;
        const k = j * n + i;
        const old = clamp((O[k] - H[k]) / 1.5, 0, 1);
        const rim = (u - 1.1) / 0.22;
        H[k] = clamp(H[k] + (u < 1 ? -deep * (1 - u * u) * (1 - old * 0.8) : 0) + deep * 0.3 * dexp(-rim * rim), O[k] - 1.5, O[k] + 0.7);
      }
    if (!big) return false;
    this.clearForest(x, z, r * 1.6);
    this.disc(x, z, r, (k, d) => {
      if (d < r) this.cost[0][k] += GROUND_COST.car.crater;
    });
    if (this.holes.some((o) => len(o.x - x, o.z - z) < r * 1.15)) return false;
    this.holes.push({ x, z });
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const px = x + nx * r * 0.6;
      const pz = z + nz * r * 0.6;
      this.addCover({ x: px, z: pz, px, pz, nx, nz, low: true, prop: null, lean: 0, hole: true });
    }
    return true;
  }
  /** San rừng: hết chỗ ẩn, xe đi dễ hơn. Trả về số ô đã mất. */
  clearForest(x: number, z: number, r: number): number {
    let n = 0;
    this.disc(x, z, r, (k, d) => {
      if (d < r && this.forest[k]) {
        this.forest[k] = 0;
        this.cost[0][k] = Math.max(1, this.cost[0][k] - GROUND_COST.car.cleared);
        n++;
      }
    });
    if (n) {
      for (const c of this.coversNear(x, z, r)) if (c.tree) c.dead = true;
      this.dirty.push(this.coarse(x, z));
    }
    return n;
  }
  /** Nhà, tường sập. */
  fall(p: Prop): void {
    p.down = true;
    p.h = p.kind === "house" ? 1.4 : 0.3;
    this.stamp(p);
    for (const c of this.coversNear(p.x, p.z, Math.max(p.w, p.d) + 2))
      if (c.prop === p) {
        if (p.kind === "house") {
          c.low = true;
          c.px = c.x;
          c.pz = c.z;
        } else c.dead = true;
      }
  }
  setBridge(b: Bridge, ok: boolean): void {
    b.ok = ok;
    b.hp = ok ? b.hp0 : 0;
    const r = 64;
    this.price(Math.floor((b.x - r) / CELL), Math.floor((b.z - r) / CELL), Math.floor((b.x + r) / CELL), Math.floor((b.z + r) / CELL));
  }

  /** Chia tỉnh: mỗi ô đất thuộc điểm chiếm gần nhất tính theo quãng đường, qua sông lớn thì rất đắt nên sông tự thành ranh giới. */
  private divide(): void {
    const { cx, cz, prov } = this;
    const n = cx * cz;
    const g = new Float64Array(n).fill(1e9);
    const wade = new Uint8Array(n);
    const land = new Uint8Array(n);
    for (let j = 0; j < cz; j++)
      for (let i = 0; i < cx; i++) {
        let dry = 0;
        let big = 0;
        for (let b = 0; b < 4; b++)
          for (let a = 0; a < 4; a++) {
            const wt = this.water[Math.min(this.nz - 1, j * 4 + b) * this.nx + Math.min(this.nx - 1, i * 4 + a)];
            if (wt === 2) big++;
            if (wt !== 3) dry++;
          }
        land[j * cx + i] = dry > 5 ? 1 : 0;
        wade[j * cx + i] = big > 5 ? 1 : 0;
      }
    const heap: [number, number][] = [];
    const push = (v: [number, number]): void => {
      heap.push(v);
      let i = heap.length - 1;
      while (i) {
        const p = (i - 1) >> 1;
        if (heap[p][0] <= heap[i][0]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    };
    const pop = (): [number, number] => {
      const r = heap[0];
      const e = heap.pop()!;
      if (heap.length) {
        heap[0] = e;
        let i = 0;
        for (;;) {
          let c = 2 * i + 1;
          if (c >= heap.length) break;
          if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
          if (heap[i][0] <= heap[c][0]) break;
          [heap[i], heap[c]] = [heap[c], heap[i]];
          i = c;
        }
      }
      return r;
    };
    this.def.provinces.forEach((p, i) => {
      const k = this.coarse(p.x, p.z);
      g[k] = 0;
      prov[k] = i;
      push([0, k]);
    });
    while (heap.length) {
      const [d, k] = pop();
      if (d > g[k]) continue;
      const x = k % cx;
      const z = Math.floor(k / cx);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + a;
        const Z = z + b;
        if (X < 0 || Z < 0 || X >= cx || Z >= cz) continue;
        const q = Z * cx + X;
        if (!land[q]) continue;
        const v = d + (wade[q] ? 26 : 1) + noise(X * 0.4, Z * 0.4, this.def.seed + 31) * 0.3;
        if (v < g[q] - 1e-9) {
          g[q] = v;
          prov[q] = prov[k];
          push([v, q]);
        }
      }
    }
  }
  provAt(x: number, z: number): number {
    return this.prov[this.coarse(x, z)];
  }

  hash(): number {
    let h = 2166136261;
    for (let i = 0; i < this.height.length; i += 7) h = Math.imul(h ^ Math.floor(this.height[i] * 1000), 16777619);
    for (let i = 0; i < this.forest.length; i += 3) h = Math.imul(h ^ (this.forest[i] + this.water[i] * 2 + this.block[0][i] * 8), 16777619);
    for (const p of this.props) h = Math.imul(h ^ Math.floor(p.x * 10 + p.h), 16777619);
    return h >>> 0;
  }
}
