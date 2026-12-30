/**
 * TÌM ĐƯỜNG HAI TẦNG. Bản đồ 12 x 8 km có 240 nghìn ô mịn, tìm thẳng trên đó thì mỗi lần mất cả chục mili giây.
 * Nên: đường dài tìm trên lưới thô (15 nghìn ô), rồi nắn lại; chỉ đoạn nào đi thẳng không được mới tìm trên lưới mịn.
 * K là mức ngại bị nhìn thấy: K lớn thì đường né những chỗ địch đang canh (bản đồ nguy hiểm).
 */
import { len, type P2 } from "./fmath";
import type { Pt } from "./mapdef";
import { CELL, COARSE, type Layer, type Terrain } from "./terrain";

export interface Path {
  pts: Pt[];
  cost: number;
}

export class Heap {
  private k = new Float64Array(4096);
  private v = new Int32Array(4096);
  n = 0;
  push(key: number, val: number): void {
    if (this.n === this.k.length) {
      const k = new Float64Array(this.n * 2);
      const v = new Int32Array(this.n * 2);
      k.set(this.k);
      v.set(this.v);
      this.k = k;
      this.v = v;
    }
    const { k, v } = this;
    let i = this.n++;
    while (i) {
      const p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p];
      v[i] = v[p];
      i = p;
    }
    k[i] = key;
    v[i] = val;
  }
  pop(): number {
    const { k, v } = this;
    const r = v[0];
    const n = --this.n;
    if (n) {
      const key = k[n];
      const val = v[n];
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && k[c + 1] < k[c]) c++;
        if (key <= k[c]) break;
        k[i] = k[c];
        v[i] = v[c];
        i = c;
      }
      k[i] = key;
      v[i] = val;
    }
    return r;
  }
}

const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [-1, 1, 1.4142], [1, -1, 1.4142], [-1, -1, 1.4142]] as const;

export class PathFinder {
  private readonly cc: Float32Array[];
  private readonly rep: Int32Array[];
  private readonly heap = new Heap();
  private readonly gF: Float32Array;
  private readonly pF: Int32Array;
  private readonly mF: Int32Array;
  private readonly gC: Float32Array;
  private readonly pC: Int32Array;
  private readonly mC: Int32Array;
  private run = 0;

  constructor(private readonly t: Terrain) {
    const n = t.cx * t.cz;
    const m = t.nx * t.nz;
    this.cc = [0, 1, 2].map(() => new Float32Array(n));
    this.rep = [0, 1, 2].map(() => new Int32Array(n));
    this.gF = new Float32Array(m);
    this.pF = new Int32Array(m);
    this.mF = new Int32Array(m);
    this.gC = new Float32Array(n);
    this.pC = new Int32Array(n);
    this.mC = new Int32Array(n);
    for (let c = 0; c < n; c++) this.survey(c);
  }

  /** Tính lại một ô thô: đi được không, tốn bao nhiêu, điểm đại diện ở đâu (ưu tiên mặt đường). */
  private survey(c: number): void {
    const t = this.t;
    const S = COARSE / CELL;
    const ci = c % t.cx;
    const cj = Math.floor(c / t.cx);
    for (const l of [0, 1, 2] as const) {
      const bl = t.block[l];
      const co = t.cost[l];
      let sum = 0;
      let n = 0;
      let best = -1;
      let bv = 1e9;
      let low = 1e9;
      for (let b = 0; b < S; b++)
        for (let a = 0; a < S; a++) {
          const i = ci * S + a;
          const j = cj * S + b;
          if (i >= t.nx || j >= t.nz) continue;
          const k = j * t.nx + i;
          if (bl[k]) continue;
          n++;
          sum += co[k];
          low = Math.min(low, co[k]);
          const off = Math.abs(a - (S - 1) / 2) + Math.abs(b - (S - 1) / 2);
          const v = co[k] * 4 + off;
          if (v < bv) {
            bv = v;
            best = k;
          }
        }
      this.cc[l][c] = n < 5 ? 0 : low < 0.7 || (l === 1 && low < 0.95) ? low * 1.06 : sum / n;
      this.rep[l][c] = best;
    }
  }

  refresh(): void {
    const d = this.t.dirty;
    if (!d.length) return;
    for (const c of new Set(d)) this.survey(c);
    d.length = 0;
  }

  /** Tổng chi phí nếu đi thẳng; Infinity nếu vướng. */
  straight(l: Layer, x1: number, z1: number, x2: number, z2: number, K = 0, danger?: Float32Array): number {
    const t = this.t;
    const L = len(x2 - x1, z2 - z1);
    const n = Math.max(1, Math.ceil(L / 1.6));
    const bl = t.block[l];
    const co = t.cost[l];
    let v = 0;
    for (let k = 0; k <= n; k++) {
      const x = x1 + ((x2 - x1) * k) / n;
      const z = z1 + ((z2 - z1) * k) / n;
      const o = t.cell(x, z);
      if (bl[o]) return Infinity;
      v += co[o] + (K && danger ? K * danger[t.coarse(x, z)] : 0);
    }
    return (v / (n + 1)) * L;
  }

  private fine(l: Layer, a: number, b: number, K: number, danger: Float32Array | undefined, margin: number): Path | null {
    const t = this.t;
    const { nx, nz } = t;
    const ax = a % nx;
    const az = Math.floor(a / nx);
    const bx = b % nx;
    const bz = Math.floor(b / nx);
    const i0 = Math.max(0, Math.min(ax, bx) - margin);
    const i1 = Math.min(nx - 1, Math.max(ax, bx) + margin);
    const j0 = Math.max(0, Math.min(az, bz) - margin);
    const j1 = Math.min(nz - 1, Math.max(az, bz) + margin);
    const { gF: g, pF: par, mF: mark, heap } = this;
    const id = ++this.run * 2;
    const bl = t.block[l];
    const co = t.cost[l];
    const est = (i: number, j: number): number => {
      const x = Math.abs(i - bx);
      const z = Math.abs(j - bz);
      return (x > z ? x + 0.414 * z : z + 0.414 * x) * CELL * 0.62;
    };
    heap.n = 0;
    g[a] = 0;
    par[a] = -1;
    mark[a] = id;
    heap.push(est(ax, az), a);
    while (heap.n) {
      const c = heap.pop();
      if (mark[c] === id + 1) continue;
      mark[c] = id + 1;
      if (c === b) break;
      const x = c % nx;
      const z = Math.floor(c / nx);
      for (const [dx, dz, m] of DIRS) {
        const X = x + dx;
        const Z = z + dz;
        if (X < i0 || Z < j0 || X > i1 || Z > j1) continue;
        const k = Z * nx + X;
        if (bl[k] || mark[k] === id + 1 || (dx && dz && (bl[z * nx + X] || bl[Z * nx + x]))) continue;
        const v = g[c] + m * CELL * (co[k] + (K && danger ? K * danger[Math.floor(Z / 4) * t.cx + Math.floor(X / 4)] : 0));
        if (mark[k] !== id || v < g[k]) {
          g[k] = v;
          par[k] = c;
          mark[k] = id;
          heap.push(v + est(X, Z), k);
        }
      }
    }
    if (mark[b] !== id + 1) return null;
    const cells: number[] = [];
    for (let c = b; c >= 0; c = par[c]) cells.push(c);
    cells.reverse();
    const P = cells.map((c) => [((c % nx) + 0.5) * CELL, (Math.floor(c / nx) + 0.5) * CELL, g[c]] as const);
    const pts: Pt[] = [];
    let i = 0;
    while (i < P.length - 1) {
      let j = Math.min(P.length - 1, i + 14);
      for (; j > i + 1; j--) if (this.straight(l, P[i][0], P[i][1], P[j][0], P[j][1], K, danger) <= (P[j][2] - P[i][2]) * 1.03 + 0.6) break;
      pts.push([P[j][0], P[j][1]]);
      i = j;
    }
    return { pts, cost: g[b] };
  }

  find(l: Layer, from: P2, tx: number, tz: number, K = 0, danger?: Float32Array): Path | null {
    const t = this.t;
    this.refresh();
    const a = t.nearestOpen(l, from.x, from.z);
    const b = t.nearestOpen(l, tx, tz, 30);
    if (a < 0 || b < 0) return null;
    const end: Pt = t.open(l, tx, tz) ? [tx, tz] : [((b % t.nx) + 0.5) * CELL, (Math.floor(b / t.nx) + 0.5) * CELL];
    const close = (p: Path): Path => {
      if (p.pts.length) p.pts[p.pts.length - 1] = end;
      else p.pts.push(end);
      return p;
    };
    if (len(tx - from.x, tz - from.z) < 64) {
      const p = this.fine(l, a, b, K, danger, 22);
      if (p) return close(p);
    }
    // --- đường dài trên lưới thô ---
    const { cx, cz } = t;
    const S = COARSE / CELL;
    const toC = (k: number): number => Math.floor(Math.floor(k / t.nx) / S) * cx + Math.floor((k % t.nx) / S);
    const A = toC(a);
    const B = toC(b);
    const cc = this.cc[l];
    const { gC: g, pC: par, mC: mark, heap } = this;
    const id = ++this.run * 2;
    const bx = B % cx;
    const bz = Math.floor(B / cx);
    const least = l === 0 ? 0.6 : l === 1 ? 0.85 : 0.95;
    const est = (i: number, j: number): number => {
      const x = Math.abs(i - bx);
      const z = Math.abs(j - bz);
      return (x > z ? x + 0.414 * z : z + 0.414 * x) * COARSE * least;
    };
    const price = (c: number): number => (cc[c] || (c === A || c === B ? 3 : 0)) + (K && danger ? K * danger[c] : 0);
    const shut = (c: number): boolean => !cc[c] && c !== A && c !== B;
    heap.n = 0;
    g[A] = 0;
    par[A] = -1;
    mark[A] = id;
    heap.push(est(A % cx, Math.floor(A / cx)), A);
    while (heap.n) {
      const c = heap.pop();
      if (mark[c] === id + 1) continue;
      mark[c] = id + 1;
      if (c === B) break;
      const x = c % cx;
      const z = Math.floor(c / cx);
      for (const [dx, dz, m] of DIRS) {
        const X = x + dx;
        const Z = z + dz;
        if (X < 0 || Z < 0 || X >= cx || Z >= cz) continue;
        const k = Z * cx + X;
        if (mark[k] === id + 1 || shut(k) || (dx && dz && (shut(z * cx + X) || shut(Z * cx + x)))) continue;
        const v = g[c] + m * COARSE * (price(k) + price(c)) * 0.5;
        if (mark[k] !== id || v < g[k]) {
          g[k] = v;
          par[k] = c;
          mark[k] = id;
          heap.push(v + est(X, Z), k);
        }
      }
    }
    if (mark[B] !== id + 1) return null;
    const cells: number[] = [];
    for (let c = B; c >= 0; c = par[c]) cells.push(c);
    cells.reverse();
    const cost = g[B];
    const P = cells.map((c) => {
      const r = this.rep[l][c];
      return r < 0 ? ([((c % cx) + 0.5) * COARSE, (Math.floor(c / cx) + 0.5) * COARSE, g[c]] as const) : ([((r % t.nx) + 0.5) * CELL, (Math.floor(r / t.nx) + 0.5) * CELL, g[c]] as const);
    }) as [number, number, number][];
    P[0] = [((a % t.nx) + 0.5) * CELL, (Math.floor(a / t.nx) + 0.5) * CELL, 0];
    if (P.length === 1) P.push([end[0], end[1], cost]);
    P[P.length - 1] = [((b % t.nx) + 0.5) * CELL, (Math.floor(b / t.nx) + 0.5) * CELL, cost];
    const pts: Pt[] = [];
    let i = 0;
    while (i < P.length - 1) {
      let j = Math.min(P.length - 1, i + 9);
      let ok = false;
      for (; j > i; j--) {
        const v = this.straight(l, P[i][0], P[i][1], P[j][0], P[j][1], K, danger);
        if (v <= (P[j][2] - P[i][2]) * 1.08 + 3) {
          ok = true;
          break;
        }
        if (j === i + 1 && v < Infinity) {
          ok = true;
          break;
        }
      }
      if (ok) {
        pts.push([P[j][0], P[j][1]]);
        i = j;
        continue;
      }
      // hai ô thô kề nhau mà đi thẳng không được (vướng nhà, mép núi): tìm kỹ trên lưới mịn, chặng dài hơn một chút cho mượt
      j = Math.min(P.length - 1, i + 3);
      const f = this.fine(l, t.cell(P[i][0], P[i][1]), t.cell(P[j][0], P[j][1]), K, danger, 26);
      if (!f) return null;
      pts.push(...f.pts);
      i = j;
    }
    return close({ pts, cost });
  }
}
