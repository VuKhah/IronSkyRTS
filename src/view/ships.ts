/** TRÊN BIỂN: thân tàu, tháp pháo, bệ phòng không, vệt sóng, cột nước, ngư lôi, tàu chìm. Chỉ đọc trạng thái của lõi. */
import * as THREE from "three";
import { SHIP_K } from "../content/ships";
import { SHIP_KEY } from "../sim/flak";
import type { Ship } from "../sim/naval";
import { WATER_Y } from "../sim/terrain";
import { DOT } from "./marks";
import { ENV } from "./material";
import type { BattleScene } from "./scene";
import type { View } from "./troops";
import { Wakes } from "./wake";

/** chỗ các bệ phòng không trên boong [phải, mũi, 1 = bệ kép]; thứ tự khớp với pkY nướng kèm mô hình */
const twin = (L: [number, number, number][]): [number, number, number][] => L.flatMap(([x, z, k]) => (x ? [[x, z, k], [-x, z, k]] : [[x, z, k]]) as [number, number, number][]);
const MOUNTS: Record<string, [number, number, number][]> = {
  kt: twin([[2.9, 1.2, 0], [0, -12.2, 0]]),
  ph: twin([[2.45, -1.3, 0], [2.05, -12.3, 0]]),
  tl: twin([[1.55, -7, 0]]),
  tg: twin([[3.35, -1.4, 0], [2.6, -11.5, 0], [3.1, -19.1, 0], [5.6, -1, 1], [5.4, -4.1, 1], [5.4, -9, 1], [2.75, -5.6, 1], [2.75, -7.9, 1], [4.05, 5.2, 1]]),
  pkh: twin([[1.02, 2.3, 0], [1.75, -11.7, 0], [3.6, -9, 0], [2.55, 12.6, 1], [1.75, 16.7, 1], [0.85, 18.9, 1], [0, 21.8, 1], [1.75, -5.9, 1], [1.6, -19.2, 1], [1.5, -21.7, 1], [3.6, -12, 1], [3.6, -18.8, 1]])
};
const TUBES: Record<string, [number, number][]> = { kt: [[0, -3.6], [0, -7.6]], ph: [[0, -4.7]] };
interface Rig {
  cat: number;
  phu?: number;
  thapY: number[];
  thapC: number[];
  nongX: number[][];
  nongC: number[];
  nongDai: number;
  ongY: number;
  ongC: number;
  pkY: number[];
  rada: number[][];
  khoi: number[];
  trucY?: number;
  trucZ?: number;
}
interface Memo {
  /** mỗi tháp giật lùi bao nhiêu, ngẩng bao nhiêu */
  kick: number[];
  up: number[];
  lit: number;
}
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const rnd = Math.random;
const h = (): number => rnd() - 0.5;

export class ShipView {
  private readonly H = new THREE.Matrix4();
  private readonly B = new THREE.Matrix4();
  private readonly X = new THREE.Matrix4();
  private readonly T = new THREE.Matrix4();
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private readonly memo = new Map<number, Memo>();
  private readonly shots = new Set<number>();
  private readonly wakes: Wakes;

  constructor(private readonly s: BattleScene) {
    s.extra.push((v, dt, al) => this.draw(v, dt, al));
    this.wakes = new Wakes(s.A);
    s.scene.add(this.wakes.mesh);
  }
  seen(q: Ship): boolean {
    const { s } = this;
    return s.reveal || q.side === s.me || q.sunkAt >= 0 || s.w.t - q.seen[s.me] < 2.5;
  }
  private inside(v: View, x: number, z: number, m = 40): boolean {
    return x > v.x0 - m && x < v.x1 + m && z > v.z0 - m && z < v.z1 + m;
  }
  private note(q: Ship): Memo {
    let o = this.memo.get(q.id);
    if (!o) this.memo.set(q.id, (o = { kick: q.tur.map(() => 0), up: q.tur.map(() => 0.1), lit: 1 }));
    return o;
  }
  draw(v: View, dt: number, al: number): void {
    const N = this.s.w.navy;
    if (!N) return;
    this.events(v);
    if (!this.s.showUnits) return;
    for (const q of N.ships) {
      if (q.gone || !this.seen(q)) continue;
      const x = q.px + (q.x - q.px) * al;
      const z = q.pz + (q.z - q.pz) * al;
      if (this.inside(v, x, z)) this.ship(q, x, z, q.pa + wrap(q.a - q.pa) * al, dt, al);
    }
    this.torps(v, al);
    this.rounds(v);
    this.wakes.update(dt);
  }

  // ---------- một con tàu ----------
  private ship(q: Ship, x: number, z: number, a: number, dt: number, al: number): void {
    const { s } = this;
    const { actors: P, fx, A } = s;
    const M = A.models[q.H.model];
    const R = M.rig as unknown as Rig | undefined;
    const o = this.note(q);
    const t = ENV.uTime.value;
    const dead = q.sunkAt >= 0 ? s.w.t + al * 0.1 - q.sunkAt : -1;
    const burn = dead >= 0 ? 0.85 : Math.max(0, 0.65 - q.hp / q.hp0) * 1.1;
    const light = 14 / Math.max(10, q.H.L);
    let y = WATER_Y + Math.sin(t * 0.8 + q.id * 1.7) * 0.12 * light;
    let pitch = Math.sin(t * 0.62 + q.id) * 0.012 * light;
    // nghiêng khi bẻ lái và khi ngập nước
    let roll = q.plist + (q.list - q.plist) * al + Math.sin(t * 0.7 + q.id * 2) * 0.018 * light - q.rud * q.v * 0.007;
    if (q.H.dives) y -= q.deep * 1.35;
    let crack = 0;
    if (dead >= 0) {
      const k = Math.min(1, dead / 26);
      y -= k * k * (q.H.L * 0.34 + 4);
      if (q.sink === "roll") roll += Math.min(1.35, dead * 0.07) * (roll < 0 ? -1 : 1);
      else if (q.sink === "") pitch += k * 0.3;
      else crack = Math.min(0.5, dead * 0.032);
    }
    this.H.makeTranslation(x, y, z).multiply(this.T.makeRotationY(a));
    if (pitch) this.H.multiply(this.T.makeRotationX(pitch));
    if (roll) this.H.multiply(this.T.makeRotationZ(roll));
    this.H.multiply(this.T.makeScale(SHIP_K, SHIP_K, SHIP_K));
    const lit = dead >= 0 || q.under ? 0 : 1;
    const seed = (q.id * 0.37) % 1;
    const put = (part: string, m: THREE.Matrix4): void => P.put(q.H.model, part, m, q.nation, burn, seed, lit);
    if (!R || !M.parts.truoc) {
      for (const k in M.parts) {
        if (k === "rada") {
          const p = M.parts.rada.pivot;
          this.X.copy(this.H).multiply(this.T.makeTranslation(p.x, p.y, p.z));
          put(k, this.X);
        } else put(k, this.H);
      }
    } else this.armed(q, R, o, put, crack, dead, t, dt);
    this.water(q, x, z, a, dt, dead);
    if (dead < 0) s.marks.add(x, y + 9, z, q.nation, DOT.ship);
    // khói ống khói, cháy
    const c = Math.sin(a);
    const d = Math.cos(a);
    if (R?.khoi && dead < 0 && rnd() < dt * (1.5 + q.v * 0.35) * fx.density) fx.puff({ x: x + c * R.khoi[2] * SHIP_K, y: y + R.khoi[1] * SHIP_K, z: z + d * R.khoi[2] * SHIP_K, vx: fx.wind - c * q.v * 0.3, vy: 1.6, vz: -d * q.v * 0.3, ma: 0.4, r0: 0.4, r1: 2, dai: 2.6, c: [0.2, 0.2, 0.2], a: 0.3 });
    if (dead < 0 && (q.fire > 0.05 || q.hp < q.hp0 * 0.4)) fx.burn(x - c * 2, y + 2.6, z - d * 2, dt, 0.8 + Math.min(1, q.fire));
    if (dead >= 0 && dead < 20) {
      fx.burn(x + c * h() * q.H.L, WATER_Y + 1.6, z + d * h() * q.H.L, dt * 2, 1.5 - dead * 0.05);
      if (rnd() < dt * 10) fx.puff({ x: x + c * h() * q.H.L * 1.6, y: WATER_Y + 0.2, z: z + d * h() * q.H.L * 1.6, vy: 1.4, r0: 0.5, r1: 2.2, dai: 1.6, c: [0.6, 0.64, 0.66], a: 0.5 });
    }
  }
  private armed(q: Ship, R: Rig, o: Memo, put: (part: string, m: THREE.Matrix4) => void, crack: number, dead: number, t: number, dt: number): void {
    const { X, B, T } = this;
    const M = this.s.A.models[q.H.model];
    // gãy đôi: hai nửa gập quanh chỗ gãy, mũi và lái chổng lên
    const half = (front: boolean): THREE.Matrix4 => {
      const m = front ? this.F : this.S;
      m.copy(this.H);
      if (crack) m.multiply(T.makeTranslation(0, 0, R.cat)).multiply(T.makeRotationX(front ? -crack : crack)).multiply(T.makeTranslation(0, 0, -R.cat));
      return m;
    };
    const F = half(true);
    const S = half(false);
    const on = (z: number): THREE.Matrix4 => (z > R.cat ? F : S);
    put("truoc", F);
    put("sau", S);
    if (M.parts.cot) put("cot", on(-8));
    if (M.parts.canh) put("canh", on(-8));
    if (dead > 12) return;
    q.tur.forEach((g, i) => {
      const G = q.H.guns[i];
      const small = i >= (R.phu ?? 9);
      const c = R.thapC[i];
      o.kick[i] *= Math.exp(-dt * 3.6);
      const far = q.target >= 0 || q.zone || q.land ? 0.2 : 0.06;
      o.up[i] += ((g.dead ? -0.1 : far) - o.up[i]) * Math.min(1, dt * 1.5);
      X.copy(on(G.z)).multiply(T.makeTranslation(G.x, R.thapY[i], G.z)).multiply(T.makeRotationY(g.a));
      if (c !== 1) X.multiply(T.makeScale(c, c, c));
      put(small ? "thap2" : "thap", X);
      R.nongX[i].forEach((nx, j) => {
        const n = R.nongC[i];
        B.copy(X).multiply(T.makeTranslation(nx, R.trucY ?? 0.95, (R.trucZ ?? 1.5) - o.kick[i] * 1.2)).multiply(T.makeRotationX(-(g.dead ? -0.12 - j * 0.05 : o.up[i])));
        if (n !== 1) B.multiply(T.makeScale(n, n, n));
        put(small ? "nong2" : "nong", B);
      });
    });
    for (const [tx, tz] of TUBES[q.H.model] ?? []) {
      X.copy(on(tz)).multiply(T.makeTranslation(tx, R.ongY, tz));
      if (R.ongC !== 1) X.multiply(T.makeScale(R.ongC, R.ongC, R.ongC));
      put("ong", X);
    }
    const flak = this.s.w.air.flak;
    MOUNTS[q.H.model]?.forEach(([mx, mz, k], i) => {
      const ta = q.H.mounts ? wrap(flak.turn(SHIP_KEY + q.id * 8 + (i % q.H.mounts)) - q.a) : 0;
      X.copy(on(mz)).multiply(T.makeTranslation(mx, R.pkY[i], mz)).multiply(T.makeRotationY(ta));
      put(k && M.parts.pk2 ? "pk2" : "pk", X);
      const gun = k && M.parts.pkSung2 ? "pkSung2" : "pkSung";
      if (M.parts[gun]) put(gun, X.multiply(T.makeTranslation(0, 1.05, 0)).multiply(T.makeRotationX(-0.4)));
    });
    R.rada.forEach(([rx, ry, rz, c, w], i) => {
      X.copy(on(rz)).multiply(T.makeTranslation(rx, ry, rz)).multiply(T.makeRotationY(dead >= 0 ? 0.4 : (w ?? (i ? -1.3 : 2.1)) * t + q.id)).multiply(T.makeScale(c, c, c));
      put("rada", X);
    });
  }
  private readonly F = new THREE.Matrix4();
  private readonly S = new THREE.Matrix4();
  /** Sóng mũi và vệt trắng sau lái: nhìn vệt là biết tàu đang chạy hay đang bẻ lái. */
  private water(q: Ship, x: number, z: number, a: number, dt: number, dead: number): void {
    const { fx } = this.s;
    if (dead >= 0 || Math.abs(q.v) < 0.6) return;
    const k = Math.min(1.2, Math.abs(q.v) / 8);
    const c = Math.sin(a);
    const d = Math.cos(a);
    const { L, B } = q.H;
    const faint = q.H.dives ? 1 - q.deep * 0.6 : 1;
    this.wakes.put(q.id, x - c * L * 0.8, z - d * L * 0.8, a, { w0: B * 0.55, w1: B * 1.7, life: 13, a: 0.95 * k * faint });
    if (faint < 0.6) return;
    for (let i = 0; i < 2; i++) {
      if (rnd() > dt * 9 * fx.density * k) continue;
      const m = i ? 1 : -1;
      fx.puff({ x: x + c * L * 0.88 + d * m * B * 0.3, y: WATER_Y + 0.15, z: z + d * L * 0.88 - c * m * B * 0.3, vx: d * m * 2.4 * k, vz: -c * m * 2.4 * k, vy: 0.3, ma: 0.8, r0: 0.22, r1: 0.85, dai: 1.3, c: [0.5, 0.55, 0.57], a: 0.26 });
    }
  }

  // ---------- ngư lôi ----------
  private torps(v: View, al: number): void {
    const { s } = this;
    for (const t of s.w.navy!.torps) {
      if (t.t < 0 || !(s.reveal || t.side === s.me || t.heard)) continue;
      const x = t.px + (t.x - t.px) * al;
      const z = t.pz + (t.z - t.pz) * al;
      if (!this.inside(v, x, z)) continue;
      this.H.makeTranslation(x, WATER_Y - 0.12, z).multiply(this.T.makeRotationY(t.a));
      s.actors.putAll("ngulo", this.H, t.side, 0, 0.3, 0);
      // vệt bọt: thứ duy nhất người chơi nhìn thấy từ xa, nên phải dài và rõ
      this.wakes.put(100000 + t.id, x - Math.sin(t.a) * 1.6, z - Math.cos(t.a) * 1.6, t.a, { w0: 0.35, w1: 0.95, life: 6.5, a: 1.5 });
    }
  }
  /** Đạn pháo hạm: vệt cong từ nòng tới chỗ rơi. */
  private rounds(v: View): void {
    const { s } = this;
    for (const p of s.w.navy!.shells) {
      if (this.shots.has(p.id)) continue;
      this.shots.add(p.id);
      if (!this.inside(v, p.x, p.z, 90) && !this.inside(v, p.x0, p.z0, 90)) continue;
      this.a.set(p.x0, p.y0, p.z0);
      this.b.set(p.x, Math.max(WATER_Y, s.w.map.y(p.x, p.z)), p.z);
      const d = this.a.distanceTo(this.b);
      s.fx.tracers.push({ a: this.a.clone(), b: this.b.clone(), t: 0, T: Math.max(0.1, p.fly - p.t), arc: d * 0.11, len: p.big ? 3 : 2, r: p.big ? 0.26 : 0.14, color: [9, 5, 2], smoke: 0, acc: 0 });
    }
    if (this.shots.size > 900) this.shots.clear();
  }

  // ---------- sự kiện ----------
  private events(v: View): void {
    const { s } = this;
    const { fx, w, camera } = s;
    const N = w.navy!;
    for (const e of w.ev) {
      const x = e.x ?? 0;
      const z = e.z ?? 0;
      if (!this.inside(v, x, z)) continue;
      switch (e.k) {
        case "navalgun": {
          const q = N.ships[e.id!];
          const k = e.r ?? 1;
          if (q) this.note(q).kick[e.n ?? 0] = 1;
          const d = Math.hypot(e.tx! - x, e.tz! - z) || 1;
          const dx = (e.tx! - x) / d;
          const dz = (e.tz! - z) / d;
          const y = WATER_Y + (q ? ((s.A.models[q.H.model].rig as unknown as Rig)?.thapY?.[e.n ?? 0] ?? 3) + 1.4 : 4) * SHIP_K;
          fx.gun(x, y, z, dx, dz, 0.75 * k);
          if (k >= 2) {
            fx.ring(x + dx * 4, z + dz * 4, 9, 0.5, [0.6, 0.64, 0.66]);
            camera.shake = Math.min(1, camera.shake + 0.08);
          }
          break;
        }
        case "plume":
          fx.splash(x, z, e.n === 3 ? 1.7 : e.n === 2 ? 1.35 : 0.85);
          break;
        case "shiphit": {
          const k = e.n === 3 ? 1.9 : e.n === 2 ? 1.3 : 0.7;
          if (e.kind === "torp") {
            fx.splash(x, z, 2.4);
            camera.shake = Math.min(1.2, camera.shake + 0.35);
          }
          fx.boom(x, z, k, false, WATER_Y + 1.6);
          break;
        }
        case "torpboom":
          if (e.kind !== "ship") fx.splash(x, z, 1.6);
          break;
        case "torpfire":
          fx.splash(x, z, 0.5);
          break;
        case "sink":
          for (let i = 0; i < (e.kind === "blow" ? 6 : 3) * (e.n ?? 1); i++) {
            const o = 4 + (e.n ?? 1) * 6;
            setTimeout(() => fx.boom(x + h() * o, z + h() * o, e.kind === "blow" ? 2.6 : 1.5, false, WATER_Y + 2), i * 240);
          }
          camera.shake = Math.min(1.4, camera.shake + 0.6);
          break;
        case "wetfire":
          fx.trace(this.a.set(x, 12, z), this.b.set(x + h() * 5, WATER_Y, z + h() * 5), 90, { len: 2, r: 0.06, color: [10, 7, 3] });
          fx.splash(x, z, 0.35);
          break;
        case "chaff":
          for (let i = 0; i < 16; i++) fx.puff({ x, y: 5, z, vx: h() * 22, vy: 4 + rnd() * 8, vz: h() * 22, g: 4, ma: 1.6, r0: 0.3, r1: 1.5, dai: 2.6, c: [0.72, 0.72, 0.7], a: 0.7, n: 0.7, ng: 0.3 });
          break;
        case "lure":
          for (let i = 0; i < 8; i++) fx.puff({ x: x + h() * 2, y: WATER_Y + 0.2, z: z + h() * 2, vy: 0.8, r0: 0.4, r1: 1.8, dai: 3, c: [0.62, 0.7, 0.72], a: 0.55 });
          break;
        default:
      }
    }
  }
}
