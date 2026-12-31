/** MẶT BIỂN: từ mỗi điểm nước tới bờ gần nhất bao xa, đường cho tàu (thân dài nên phải chừa chỗ hai bên), chỗ khuất sau đảo. */
import { clamp, dcos, dist, dsin, len, type P2 } from "./fmath";
import type { Pt } from "./mapdef";
import { Heap } from "./path";
import { CELL, COARSE, type Terrain } from "./terrain";

const STEP = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [-1, 1, 1.4142], [1, -1, 1.4142], [-1, -1, 1.4142]] as const;

export class Sea {
  /** khoảng cách tới bờ, tính bằng đơn vị bản đồ; 0 là đất hoặc nước quá nông */
  readonly d: Float32Array;
  private readonly heap = new Heap();
  private readonly g: Float32Array;
  private readonly from: Int32Array;
  private readonly mark: Int32Array;
  private run = 0;

  constructor(private readonly t: Terrain) {
    const { nx, nz } = t;
    const D = (this.d = new Float32Array(nx * nz));
    const bl = t.block[2];
    // rìa bản đồ không phải là bờ: biển còn đi tiếp ra ngoài
    for (let k = 0; k < D.length; k++) {
      const i = k % nx;
      const j = Math.floor(k / nx);
      const edge = i < 2 || j < 2 || i >= nx - 2 || j >= nz - 2;
      D[k] = edge ? (t.water[k] >= 3 ? 1e6 : 0) : bl[k] ? 0 : 1e6;
    }
    const relax = (k: number, i: number, j: number, di: number, dj: number, w: number): void => {
      const a = i + di;
      const b = j + dj;
      if (a < 0 || b < 0 || a >= nx || b >= nz) return;
      const v = D[b * nx + a] + w;
      if (v < D[k]) D[k] = v;
    };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      relax(k, i, j, -1, 0, CELL);
      relax(k, i, j, 0, -1, CELL);
      relax(k, i, j, -1, -1, CELL * 1.4142);
      relax(k, i, j, 1, -1, CELL * 1.4142);
    }
    for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {
      const k = j * nx + i;
      relax(k, i, j, 1, 0, CELL);
      relax(k, i, j, 0, 1, CELL);
      relax(k, i, j, 1, 1, CELL * 1.4142);
      relax(k, i, j, -1, 1, CELL * 1.4142);
    }
    const n = t.cx * t.cz;
    this.g = new Float32Array(n);
    this.from = new Int32Array(n);
    this.mark = new Int32Array(n);
  }
  at(x: number, z: number): number {
    return this.d[this.t.cell(x, z)];
  }
  /** Tàu cần chừng `m` hai bên thì đứng được ở đây không. */
  ok(x: number, z: number, m = 8): boolean {
    return x > 12 && z > 12 && x < this.t.w - 12 && z < this.t.h - 12 && this.at(x, z) > m;
  }
  /** Chỗ nước đủ rộng gần (x, z) nhất. */
  snap(x: number, z: number, m = 8, reach = 160): P2 | null {
    if (this.ok(x, z, m)) return { x, z };
    for (let r = 6; r <= reach; r += 6) {
      let best: P2 | null = null;
      let bd = -1;
      const n = Math.max(8, Math.round(r / 3));
      for (let i = 0; i < n; i++) {
        const a = (i * 6.2831853) / n;
        const q = { x: x + dsin(a) * r, z: z + dcos(a) * r };
        if (!this.ok(q.x, q.z, m)) continue;
        const d = this.at(q.x, q.z);
        if (d > bd) {
          bd = d;
          best = q;
        }
      }
      if (best) return best;
    }
    return null;
  }
  /** Đường thẳng này có chạm bờ không (chừa mỗi bên m). */
  free(a: P2, b: P2, m = 6): boolean {
    const L = dist(a, b);
    const n = Math.max(1, Math.ceil(L / 4));
    for (let i = 0; i <= n; i++) if (this.at(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n) <= m) return false;
    return true;
  }
  /** Đường đi cho tàu: tránh sát bờ, tránh thêm những chỗ `dread` cho là nguy hiểm. */
  path(a: P2, b: P2, m = 9, dread?: (x: number, z: number) => number): Pt[] | null {
    const { t } = this;
    const A = this.snap(a.x, a.z, Math.min(m, 4));
    const B = this.snap(b.x, b.z, m) ?? this.snap(b.x, b.z, 4);
    if (!A || !B) return null;
    if (!dread && dist(A, B) < 260 && this.free(A, B, m + 4)) return [[B.x, B.z]];
    const id = ++this.run * 2;
    const { g, from, mark, heap } = this;
    const { cx, cz } = t;
    const C = (c: number): P2 => ({ x: ((c % cx) + 0.5) * COARSE, z: (Math.floor(c / cx) + 0.5) * COARSE });
    const s = t.coarse(A.x, A.z);
    const e = t.coarse(B.x, B.z);
    const E = C(e);
    heap.n = 0;
    g[s] = 0;
    from[s] = -1;
    mark[s] = id;
    heap.push(0, s);
    let found = false;
    while (heap.n) {
      const c = heap.pop();
      if (mark[c] === id + 1) continue;
      mark[c] = id + 1;
      if (c === e) {
        found = true;
        break;
      }
      const i = c % cx;
      const j = Math.floor(c / cx);
      for (const [di, dj, w] of STEP) {
        const x = i + di;
        const z = j + dj;
        if (x < 1 || z < 1 || x >= cx - 1 || z >= cz - 1) continue;
        const k = z * cx + x;
        if (mark[k] === id + 1) continue;
        const p = C(k);
        const d = this.at(p.x, p.z);
        if (d <= m * 0.7 && k !== e) continue;
        const v = g[c] + w * COARSE * (1 + (d < 34 ? ((34 - d) / 34) * 1.6 : 0) + (dread ? dread(p.x, p.z) : 0));
        if (mark[k] !== id || v < g[k]) {
          g[k] = v;
          from[k] = c;
          mark[k] = id;
          heap.push(v + len(p.x - E.x, p.z - E.z), k);
        }
      }
    }
    if (!found) return null;
    const P: P2[] = [];
    for (let c = e; c >= 0; c = from[c]) P.push(C(c));
    P.push(A);
    P.reverse();
    P[P.length - 1] = B;
    // căng dây: bỏ điểm giữa khi đi thẳng vẫn thoáng
    const out: Pt[] = [];
    let i = 0;
    while (i < P.length - 1) {
      let j = Math.min(P.length - 1, i + 22);
      for (; j > i + 1; j--) {
        if (!this.free(P[i], P[j], m)) continue;
        if (!dread) break;
        const mid = { x: (P[i].x + P[j].x) / 2, z: (P[i].z + P[j].z) / 2 };
        if (dread(mid.x, mid.z) < 0.4) break;
      }
      out.push([P[j].x, P[j].z]);
      i = j;
    }
    return out;
  }
  /** Rìa bản đồ gần nhất có nước, để tàu đi ra khỏi trận. */
  exit(a: P2): P2 {
    const { w, h } = this.t;
    let best: P2 = a;
    let m = 1e9;
    for (let k = 0; k < 64; k++) {
      const u = (k % 16) / 15;
      const s = Math.floor(k / 16);
      const q = s === 0 ? { x: 16, z: 16 + u * (h - 32) } : s === 1 ? { x: w - 16, z: 16 + u * (h - 32) } : s === 2 ? { x: 16 + u * (w - 32), z: 16 } : { x: 16 + u * (w - 32), z: h - 16 };
      if (this.at(q.x, q.z) < 10) continue;
      const d = dist(a, q);
      if (d < m) {
        m = d;
        best = q;
      }
    }
    return { x: clamp(best.x, 14, w - 14), z: clamp(best.z, 14, h - 14) };
  }
}
