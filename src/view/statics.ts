/** VẬT ĐỨNG YÊN: nhà, tường, đá, công trình, cầu, đường ray, hàng rào kẽm gai. Chỉ xếp lại khi máy quay đi xa hoặc có thứ bị phá. */
import * as THREE from "three";
import { STRUCTS } from "../content/structures";
import type { Prop } from "../sim/terrain";
import { RAMP_SLOPE } from "../sim/terrain";
import type { World } from "../sim/world";
import type { Assets } from "./assets";
import { Pool } from "./batch";
import { surface } from "./material";
import type { View } from "./troops";

const PAD = 50;
/** công trình mà phe ta chưa biết ở đâu thì chưa vẽ */
export const knownTo = (s: { seen: [number, number]; side: number }, me: 0 | 1): boolean => s.side === me || s.seen[me] >= 0;

export class Statics {
  readonly pool: Pool;
  dirty = true;
  private last: View = { x0: 1, x1: 0, z0: 1, z1: 0 };
  private lod = -1;
  private readonly M = new THREE.Matrix4();
  private readonly Q = new THREE.Quaternion();
  private readonly P = new THREE.Vector3();
  private readonly S = new THREE.Vector3();
  private readonly Y = new THREE.Vector3(0, 1, 0);
  private readonly rails: { x: number; z: number; a: number }[] = [];

  constructor(
    private readonly A: Assets,
    private readonly w: World
  ) {
    this.pool = new Pool(A, surface(A), null, true);
    // cắt đường ray thành đoạn 4 đơn vị, bỏ đoạn trên cầu (cầu có sẵn ray)
    for (const p of w.map.def.rails ?? []) {
      let rest = 2;
      for (let i = 1; i < p.length; i++) {
        const dx = p[i][0] - p[i - 1][0];
        const dz = p[i][1] - p[i - 1][1];
        const L = Math.sqrt(dx * dx + dz * dz);
        const a = Math.atan2(dx, dz);
        let d = rest;
        for (; d < L; d += 3.96) {
          const x = p[i - 1][0] + (dx * d) / L;
          const z = p[i - 1][1] + (dz * d) / L;
          const b = w.map.onBridge(x, z);
          if (!b || !b.b.rail) this.rails.push({ x, z, a });
        }
        rest = d - L;
      }
    }
  }
  private at(x: number, y: number, z: number, a: number, sx = 1, sy = 1, sz = 1): THREE.Matrix4 {
    return this.M.compose(this.P.set(x, y, z), this.Q.setFromAxisAngle(this.Y, a), this.S.set(sx, sy, sz));
  }
  private prop(p: Prop): void {
    const { pool, w, A } = this;
    const y = w.map.ground(p.x, p.z);
    const sd = (p.id * 0.618) % 1;
    if (p.kind === "house") {
      const tall = p.h0 > 7;
      if (p.down) {
        const m = tall ? "do2" : p.look % 2 ? "do1" : "do0";
        const s = A.models[m].size!;
        const turn = p.look % 2 === 1;
        pool.put(m, "than", this.at(p.x, y, p.z, turn ? Math.PI / 2 : 0, (turn ? p.d : p.w) / s[0], 1, (turn ? p.w : p.d) / s[1]), 3, 0.5, sd, 0);
        return;
      }
      const m = tall ? "nha" + (6 + (p.id % 3)) : "nha" + (p.look % 6);
      const s = A.models[m].size!;
      const q = (p.look + p.id) % 4;
      const turn = q % 2 === 1;
      pool.put(m, "than", this.at(p.x, y - 0.1, p.z, (q * Math.PI) / 2, (turn ? p.d : p.w) / s[0], p.h0 / s[2], (turn ? p.w : p.d) / s[1]), 3, p.hp < 100 ? 0.42 : 0, sd, 1);
      return;
    }
    if (p.down || p.kind === "struct") return;
    if (p.kind === "rock") pool.put(p.id % 2 ? "da0" : "da1", "than", this.at(p.x, y - 0.1, p.z, p.id * 1.7, p.w / 2.7, p.w / 2.7, p.w / 2.7), 3, 0, sd);
    else if (p.kind === "hay") pool.put("rom", "than", this.at(p.x, y - 0.1, p.z, p.id * 1.3), 3, 0, sd);
    else {
      const long = Math.max(p.w, p.d);
      const m = p.kind === "wall" ? "tuongda" : p.kind === "fence" ? "rao" : "baocat";
      pool.put(m, "than", this.at(p.x, y, p.z, p.d > p.w ? Math.PI / 2 : 0, long / (p.kind === "fence" ? 6.4 : 5), 1.1, 1.1), 3, 0, sd);
    }
  }
  update(v: View, lod: number, me: 0 | 1): void {
    const L = this.last;
    if (!this.dirty && lod === this.lod && v.x0 >= L.x0 && v.x1 <= L.x1 && v.z0 >= L.z0 && v.z1 <= L.z1) return;
    this.dirty = false;
    this.lod = lod;
    const b = { x0: v.x0 - PAD, x1: v.x1 + PAD, z0: v.z0 - PAD, z1: v.z1 + PAD };
    this.last = b;
    const inside = (x: number, z: number, r = 12): boolean => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r;
    const { pool, w } = this;
    pool.begin();
    for (const p of w.map.props) if (inside(p.x, p.z)) this.prop(p);
    for (const s of w.structs) {
      if (!inside(s.x, s.z, 20) || !knownTo(s, me)) continue;
      const kind = s.kind;
      const m = "ct_" + kind;
      const P = this.A.models[m].parts;
      const y = w.map.ground(s.x, s.z);
      const dead = s.hp <= 0;
      const burn = dead ? 1 : Math.max(0, 0.62 - s.hp / s.hp0) * 0.95;
      const side = s.side < 0 ? 3 : s.nation;
      const sy = dead ? 0.42 : s.built < 1 ? 0.12 + 0.88 * s.built : 1;
      const lit = s.ok && !dead ? 1 : 0;
      this.at(s.x, y, s.z, s.rot, 1, sy, 1);
      if (P.than) pool.put(m, "than", this.M, side, burn, (s.i * 0.37) % 1, lit);
      if (kind === "mine" && P.gat) pool.put(m, "gat", this.M.multiply(this.T.makeTranslation(P.gat.pivot.x, P.gat.pivot.y, P.gat.pivot.z)), side, burn, 0.2, 0);
    }
    for (const c of w.map.bridges) {
      if (!inside(c.x, c.z, 40)) continue;
      const a = Math.atan2(-c.hz, c.hx);
      const m = c.rail ? "cauray" : "cauxe";
      const end0 = c.half + c.ramp[0];
      const end1 = c.half + c.ramp[1];
      for (let l = -end0 + 3; l < end1 + 2.9; l += 6) {
        if (!c.ok && Math.abs(l) < c.half * 0.55) continue;
        const drop = Math.max(0, Math.abs(l) - c.half);
        const y = c.y - drop * RAMP_SLOPE;
        this.at(c.x + c.hx * l, y, c.z + c.hz * l, a, 1.02, 1, c.wide / (c.rail ? 5 : 3.6));
        if (drop > 0) this.M.multiply(this.T.makeRotationZ(l > 0 ? -Math.atan(RAMP_SLOPE) : Math.atan(RAMP_SLOPE)));
        pool.put(m, "than", this.M, 3, c.ok ? 0 : 0.5, 0.4);
      }
      for (let l = -c.half + 3; l < c.half; l += 9) if (c.ok || Math.abs(l) > c.half * 0.4) pool.put("tru", "than", this.at(c.x + c.hx * l, c.y - 0.5, c.z + c.hz * l, a, 1, 1, c.rail ? 1.25 : 1), 3, 0, 0.3);
    }
    for (const r of this.rails) if (inside(r.x, r.z, 4)) pool.put("ray", "than", this.at(r.x, w.map.ground(r.x, r.z) - 0.02, r.z, r.a), 3, 0, (r.x * 0.13) % 1);
    for (const k of w.works) {
      if (k.gone || k.p <= 0.3 || !inside(k.x, k.z)) continue;
      const a = Math.atan2(-k.tz, k.tx);
      const n = Math.max(1, Math.round(k.long / 6));
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n - 0.5) * k.long;
        const off = k.kind === "wire" ? 0 : k.kind === "berm" ? 0 : 1.9;
        const x = k.x + k.tx * u + k.hx * off;
        const z = k.z + k.tz * u + k.hz * off;
        if (k.kind === "wire") pool.put("gaidai", "than", this.at(x, w.map.ground(x, z), z, a), 3, 0, 0.1);
        else if (k.kind === "trench" && k.p > 0.75) pool.put("baocat", "than", this.at(x, w.map.ground(x, z) - 0.15, z, a, 1.15, 0.8, 1), 3, 0, (i * 0.3) % 1);
      }
    }
    pool.end(lod);
  }
  private readonly T = new THREE.Matrix4();
  dispose(): void {
    this.pool.dispose();
  }
}
void STRUCTS;
