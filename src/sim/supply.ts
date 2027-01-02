/**
 * HẬU CẦN: hàng vào bản đồ qua CỬA (Tổng Hành Dinh, cảng, sân bay), chạy theo ĐOẠN (ray, đường, biển) tới TRẠM, rồi xe tải chở tới sư đoàn.
 * Mọi chuyến đều là một đoàn thật chạy trên bản đồ: bị phục kích, bị ném bom, đứng chờ vì ray đứt. Người chơi không điều chuyến nào; hậu cần tự lo.
 */
import { JUSTICE_FILL } from "../content/abilities";
import { AIRDROP, BOUNTY, BRIDGE, CARGO_LEFT, CONVOY_HIT, type ConvoyKind, DEPOT_TRIP, DIV_TRIP, EAT, HELI_REACH, HQ_STOCK, MISSILE_STOCK, OUTSIDE, RAIL_FIX, RAIL_HIT, REFILL, RIDE_SLOW, RIDES, START, STOCK_MAX, TRUCK_REACH } from "../content/economy";
import { SIGHT } from "../content/recon";
import { REP, TYRANT_SUPPLY } from "../content/rules";
import { type Struct, working } from "./bases";
import { hurtMan, hurtVehicle } from "./combat";
import { shield } from "./effects";
import { clamp, datan2, dist, len, type P2, segDist } from "./fmath";
import type { Pt } from "./mapdef";
import type { Battalion, Division, Nation, Side } from "./types";
import { SUPPLY_KEYS } from "./types";
import type { World } from "./world";

export type Cargo = [number, number, number, number];
export const CARGO_NAME = ["Dầu", "Đạn", "Tên lửa", "Lương"] as const;
/** Một đường gấp khúc có đo chiều dài. */
export class Way {
  readonly cum: number[] = [0];
  readonly len: number;
  constructor(readonly pts: Pt[]) {
    for (let i = 1; i < pts.length; i++) this.cum.push(this.cum[i - 1] + len(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.len = this.cum[this.cum.length - 1];
  }
  at(s: number): { x: number; z: number; a: number } {
    const { pts, cum } = this;
    let i = 1;
    while (i < pts.length - 1 && cum[i] < s) i++;
    const p = pts[i - 1];
    const q = pts[i] ?? p;
    const L = cum[i] - cum[i - 1] || 1;
    const u = clamp((s - cum[i - 1]) / L, 0, 1);
    return { x: p[0] + (q[0] - p[0]) * u, z: p[1] + (q[1] - p[1]) * u, a: datan2(q[0] - p[0], q[1] - p[1]) };
  }
  /** Chỗ gần (x, z) nhất: cách bao xa, ở quãng nào. */
  near(x: number, z: number): { d: number; s: number } {
    let d = 1e9;
    let s = 0;
    for (let i = 1; i < this.pts.length; i++) {
      const [ax, az] = this.pts[i - 1];
      const [bx, bz] = this.pts[i];
      const e = segDist(x, z, ax, az, bx, bz);
      if (e < d) {
        d = e;
        const L = this.cum[i] - this.cum[i - 1] || 1;
        s = this.cum[i - 1] + clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L), 0, 1) * L;
      }
    }
    return { d, s };
  }
}

export interface Link {
  i: number;
  a: number;
  b: number;
  by: "rail" | "road" | "sea";
  way: Way;
  /** đứt tới lúc nào, ở quãng nào */
  cutUntil: number;
  cutS: number;
  /** mất hẳn vì nhiệt hạch */
  gone: boolean;
  /** cầu mà đoạn này đi qua, ở quãng nào */
  bridges: { b: number; s: number }[];
  /** mìn trinh sát đặt: phe đặt */
  mine: { side: Side; s: number } | null;
  /** chuyến cuối chạy lúc nào, để đo mức bận */
  runs: number[];
}
export interface Convoy {
  id: number;
  side: Side;
  nation: Nation;
  kind: ConvoyKind;
  way: Way;
  s: number;
  ps: number;
  x: number;
  z: number;
  a: number;
  hp: number;
  hp0: number;
  load: Cargo;
  cars: number;
  men: number;
  link: number;
  back: boolean;
  /** tới công trình nào, hoặc sư đoàn nào */
  toStruct: number;
  toDiv: number;
  wait: number;
  dead: boolean;
  seen: [number, number];
}

const DOORS = new Set(["hq", "port", "airbase"]);
const NODES = new Set(["hq", "port", "airbase", "station", "depot"]);

export class Supply {
  readonly links: Link[] = [];
  convoys: Convoy[] = [];
  /** mức tổng của mỗi phe và đang tăng hay giảm: -1, 0, 1 */
  readonly total: [Cargo, Cargo] = [[0, 0, 0, 0], [0, 0, 0, 0]];
  readonly trend: [Cargo, Cargo] = [[0, 0, 0, 0], [0, 0, 0, 0]];
  private past: [Cargo, Cargo] = [[0, 0, 0, 0], [0, 0, 0, 0]];
  private nid = 0;
  private readonly aidAt: Record<number, number> = {};
  private readonly rank: Int16Array;

  constructor(private readonly w: World) {
    this.rank = new Int16Array(256);
    for (const l of w.map.def.links ?? []) {
      const a = w.structs.findIndex((s) => s.sid === l.a);
      const b = w.structs.findIndex((s) => s.sid === l.b);
      if (a < 0 || b < 0) continue;
      this.addLink(a, b, l.by, l.pts);
    }
    const old = w.blast;
    w.blast = (x, z, R, men, cars, by, bomb) => {
      old?.(x, z, R, men, cars, by, bomb);
      this.blast(x, z, R, cars, bomb);
    };
    w.sides[0].cars = w.sides[1].cars = START.cars;
    w.sides[0].men = w.sides[1].men = START.men;
  }

  addLink(a: number, b: number, by: Link["by"], given?: Pt[]): Link | null {
    const { w } = this;
    const A = w.structs[a];
    const B = w.structs[b];
    let pts = given;
    if (!pts && by === "rail") pts = this.alongRail(A, B) ?? undefined;
    if (!pts) {
      const r = w.route(by === "sea" ? 2 : 0, A.side < 0 ? 0 : (A.side as Side), this.gate(A, by), this.gate(B, by).x, this.gate(B, by).z);
      if (!r) return null;
      const g = this.gate(A, by);
      pts = [[g.x, g.z], ...r.pts];
    }
    const way = new Way(pts);
    const bridges: Link["bridges"] = [];
    if (by !== "sea")
      for (const c of w.map.bridges) {
        const n = way.near(c.x, c.z);
        if (n.d < 6) bridges.push({ b: c.i, s: n.s });
      }
    const L: Link = { i: this.links.length, a, b, by, way, cutUntil: -1, cutS: 0, gone: false, bridges, mine: null, runs: [] };
    this.links.push(L);
    return L;
  }
  /** Cổng của công trình: xe đậu trước cửa, tàu đậu ở mặt nước gần nhất. */
  gate(s: Struct, by: "rail" | "road" | "sea" = "road"): P2 {
    return this.w.map.snap(by === "sea" ? 2 : 0, s.x, s.z + (by === "sea" ? 0 : 11), 60);
  }
  private alongRail(A: P2, B: P2): Pt[] | null {
    let best: Pt[] | null = null;
    let bd = 60;
    for (const p of this.w.map.def.rails ?? []) {
      const way = new Way(p);
      const a = way.near(A.x, A.z);
      const b = way.near(B.x, B.z);
      if (a.d + b.d >= bd || Math.abs(a.s - b.s) < 4) continue;
      bd = a.d + b.d;
      const [lo, hi] = a.s < b.s ? [a.s, b.s] : [b.s, a.s];
      const s0 = way.at(lo);
      const s1 = way.at(hi);
      const mid = p.filter((_, i) => way.cum[i] > lo + 1 && way.cum[i] < hi - 1);
      best = [[s0.x, s0.z], ...mid, [s1.x, s1.z]];
      if (a.s > b.s) best.reverse();
    }
    return best;
  }

  // ---------- mạng ----------
  linkOk(l: Link): boolean {
    return !l.gone && this.w.t > l.cutUntil && l.bridges.every((c) => this.w.map.bridges[c.b].ok);
  }
  /** Vì sao đoạn này không chạy được; rỗng là đang chạy. */
  linkWhy(l: Link, side: Side): string {
    const { w } = this;
    const A = w.structs[l.a];
    const B = w.structs[l.b];
    if (l.gone) return "Mất hẳn";
    if (A.side !== side || B.side !== side) return "Một đầu không phải của ta";
    if (l.bridges.some((c) => !w.map.bridges[c.b].ok)) return "Cầu sập";
    if (w.t <= l.cutUntil) return l.by === "rail" ? "Ray đứt" : "Đường tắc";
    if (!working(w, A) || !working(w, B)) return `${(working(w, A) ? B : A).name} ngừng hoạt động`;
    if (l.by === "rail" && !this.hasStation(l, side)) return "Không có ga";
    return "";
  }
  private hasStation(l: Link, side: Side): boolean {
    const { w } = this;
    const seen = new Set<number>([l.a, l.b]);
    const Q = [l.a, l.b];
    while (Q.length) {
      const s = w.structs[Q.pop()!];
      if (s.side === side && working(w, s) && (s.kind === "station" || s.kind === "hq")) return true;
      for (const m of this.links) if (m.by === "rail" && this.linkOk(m)) for (const [p, q] of [[m.a, m.b], [m.b, m.a]]) if (p === s.i && !seen.has(q)) (seen.add(q), Q.push(q));
    }
    return false;
  }
  private rankNodes(side: Side): void {
    const { w, rank } = this;
    rank.fill(99);
    const Q: number[] = [];
    for (const s of w.structs) if (s.side === side && DOORS.has(s.kind) && working(w, s)) (rank[s.i] = 0), Q.push(s.i);
    for (let h = 0; h < Q.length; h++)
      for (const l of this.links) {
        if (this.linkWhy(l, side)) continue;
        const to = l.a === Q[h] ? l.b : l.b === Q[h] ? l.a : -1;
        if (to >= 0 && rank[to] > rank[Q[h]] + 1) {
          rank[to] = rank[Q[h]] + 1;
          Q.push(to);
        }
      }
  }
  nodes(side: Side): Struct[] {
    return this.w.structs.filter((s) => s.side === side && NODES.has(s.kind) && working(this.w, s));
  }

  // ---------- chuyến ----------
  spawn(o: { side: Side; nation?: Nation; kind: ConvoyKind; way: Way; load?: Cargo; cars?: number; men?: number; link?: number; back?: boolean; toStruct?: number; toDiv?: number; wait?: number }): Convoy {
    const R = RIDES[o.kind];
    const p = o.way.at(0);
    const c: Convoy = { id: ++this.nid, side: o.side, nation: o.nation ?? o.side, kind: o.kind, way: o.way, s: 0, ps: 0, x: p.x, z: p.z, a: p.a, hp: R.hp, hp0: R.hp, load: o.load ?? [0, 0, 0, 0], cars: o.cars ?? 0, men: o.men ?? 0, link: o.link ?? -1, back: !!o.back, toStruct: o.toStruct ?? -1, toDiv: o.toDiv ?? -1, wait: o.wait ?? 0, dead: false, seen: [-1, -1] };
    this.convoys.push(c);
    return c;
  }
  private take(s: Struct, want: Cargo, cap: number): Cargo {
    const load: Cargo = [0, 0, 0, 0];
    let sum = 0;
    for (const k of [0, 1, 2, 3]) sum += Math.min(want[k], s.stock[k]);
    const f = sum > cap * 4 ? (cap * 4) / sum : 1;
    for (const k of [0, 1, 2, 3]) {
      load[k] = Math.min(want[k], s.stock[k]) * f;
      s.stock[k] -= load[k];
    }
    return load;
  }

  tick(): void {
    this.move();
    const T = this.w.tick;
    if (T % 10 === 5) {
      this.eat();
      this.bridges();
      this.ambush();
    }
    if (T % 40 === 11) this.dispatch(0);
    if (T % 40 === 31) this.dispatch(1);
    if (T % 100 === 61) this.sum();
  }

  private move(): void {
    const { w } = this;
    for (const c of this.convoys) {
      c.ps = c.s;
      if (c.dead) continue;
      if (c.wait > 0) {
        c.wait -= 0.1;
        continue;
      }
      const R = RIDES[c.kind];
      let v = R.speed;
      const l = c.link >= 0 ? this.links[c.link] : null;
      if (l && (c.kind === "train" || c.kind === "truck" || c.kind === "ship")) {
        const S = l.way.len;
        const here = c.back ? S - c.s : c.s;
        const dir = c.back ? -1 : 1;
        const ahead = (s: number, r: number): boolean => (s - here) * dir > -2 && (s - here) * dir < r;
        if (w.t < l.cutUntil && ahead(l.cutS, 26)) v = 0;
        for (const b of l.bridges) {
          if (w.map.bridges[b.b].ok) continue;
          if (Math.abs(b.s - here) < w.map.bridges[b.b].half) this.kill(c, "Cầu sập khi đoàn đang ở trên");
          else if (ahead(b.s, w.map.bridges[b.b].half + 22)) v = 0;
        }
        if (l.mine && c.kind === "train" && l.mine.side !== c.side && Math.abs(l.mine.s - here) < RAIL_HIT.mine) {
          const m = l.way.at(l.mine.s);
          l.mine = null;
          l.cutUntil = w.t + RAIL_FIX;
          l.cutS = here;
          w.ev.push({ k: "boom", x: m.x, z: m.z, n: 3, kind: "bomb" });
          this.kill(c, "Đoàn tàu trúng mìn");
        }
      }
      if (c.dead) continue;
      if (c.kind === "truck" && w.sky.wave !== "none") v *= w.sky.wave === "blizzard" ? RIDE_SLOW.truckBlizzard : w.sky.wave === "heat" ? 1 : RIDE_SLOW.truck;
      if (c.kind === "heli" && w.sky.wave !== "none" && w.sky.wave !== "heat") v *= RIDE_SLOW.heli;
      c.s = Math.min(c.way.len, c.s + v * 0.1);
      const p = c.way.at(c.s);
      c.x = p.x;
      c.z = p.z;
      c.a = p.a;
      if (c.s >= c.way.len - 0.01) this.arrive(c);
    }
    if (w.tick % 20 === 0) this.convoys = this.convoys.filter((c) => !c.dead);
  }

  /** Hàng còn lại: mất hàng nhanh gấp năm lần mất máu, nhưng còn ít nhất một phần tư. */
  static left(c: Convoy): number {
    return c.kind === "plane" || c.kind === "container" ? Math.max(CARGO_LEFT.keep, 1 - CARGO_LEFT.spill * (1 - c.hp / c.hp0)) : Math.max(CARGO_LEFT.keep, c.hp / c.hp0);
  }
  private arrive(c: Convoy): void {
    const { w } = this;
    const r = Supply.left(c);
    if (c.toStruct >= 0) {
      const s = w.structs[c.toStruct];
      if (s.side === c.side && s.hp > 0) for (const k of [0, 1, 2, 3]) s.stock[k] = Math.min(STOCK_MAX, s.stock[k] + c.load[k] * r);
      c.dead = true;
      if (c.kind === "plane" || c.kind === "container") w.sides[c.side].missiles = Math.min(MISSILE_STOCK.max, w.sides[c.side].missiles + MISSILE_STOCK.trip * r);
      return;
    }
    const d = w.divs[c.toDiv];
    if (!d || d.dead) {
      c.dead = true;
      return;
    }
    if (c.kind !== "drop" && dist(d.c, c) > DIV_TRIP.near) {
      // sư đoàn đã đi chỗ khác: đuổi theo
      const p = c.kind === "heli" ? null : w.route(0, c.side, c, d.c.x, d.c.z);
      c.way = new Way([[c.x, c.z], ...(p?.pts ?? ([[d.c.x, d.c.z]] as Pt[]))]);
      c.s = c.ps = 0;
      if (++c.wait > 0 && c.way.len > 500) c.dead = true;
      c.wait = 0;
      return;
    }
    SUPPLY_KEYS.forEach((k, i) => (d.sup[k] = Math.min(d.supMax, d.sup[k] + c.load[i] * r)));
    if (c.cars || c.men) this.refill(d, Math.round(c.cars * r), Math.round(c.men * r), c);
    if (c.kind === "drop") {
      for (let i = 0; i < 7; i++) w.ev.push({ k: "crate", x: c.x + w.rand(-30, 30), z: c.z + w.rand(-12, 12), side: c.side });
      w.news(c.side, "drop", `${d.name} đã nhận hàng thả dù.`, 4, d.c.x, d.c.z, d.id);
    }
    c.dead = true;
  }

  /** Quân bù: xe và lính thật, xuống ở chỗ đoàn xe đỗ rồi tự chạy về tiểu đoàn đang mỏng nhất. */
  refill(d: Division, cars: number, men: number, at: P2): void {
    const { w } = this;
    const fill = (ok: (b: Battalion) => boolean): boolean => {
      let best: Battalion | null = null;
      let bs = 0.999;
      for (const b of d.all) {
        if (!ok(b) || b.kind === "heli" || b.kind === "hq") continue;
        const n = b.units.filter((u) => u.hp > 0).length / b.full;
        if (n < bs) {
          bs = n;
          best = b;
        }
      }
      if (!best) return false;
      const b = best;
      b.units = b.units.filter((u) => u.hp > 0);
      let i = 0;
      while (b.units.some((u) => u.i === i)) i++;
      const u = w.addUnit(b, i, clamp(at.x + w.rand(-7, 7), 6, w.map.w - 6), clamp(at.z + w.rand(-7, 7), 6, w.map.h - 6));
      u.ghost = w.t + 3;
      return true;
    };
    for (let n = 0; n < cars; n++) if (!fill((b) => b.kind !== "inf")) w.sides[d.side].cars++;
    for (let n = 0; n < men; n++) if (!fill((b) => b.kind === "inf")) w.sides[d.side].men++;
    if (cars || men) w.ev.push({ k: "refill", id: d.id, side: d.side, x: at.x, z: at.z, n: cars, r: men });
  }
  /** Tư lệnh ký xin tăng viện: một đoàn xe lớn đi ngay, không chờ lượt. */
  rush(d: Division): void {
    const { w } = this;
    const S = w.sides[d.side];
    const s = d.feeder >= 0 ? w.structs[d.feeder] : null;
    if (!s) return;
    const m = this.missing(d);
    let cars = Math.min(REFILL.rush.cars, m.cars, Math.floor(S.cars));
    let men = Math.min(REFILL.rush.men, m.men, Math.floor(S.men));
    while (cars * REFILL.car + men * REFILL.man > S.money && (cars || men)) cars ? cars-- : (men = Math.max(0, men - 4));
    if (!cars && !men) return;
    S.money -= cars * REFILL.car + men * REFILL.man;
    S.spent += cars * REFILL.car + men * REFILL.man;
    S.cars -= cars;
    S.men -= men;
    const g = this.gate(s);
    const r = w.route(0, d.side, g, d.c.x, d.c.z, 1);
    this.spawn({ side: d.side, nation: d.nation, kind: "truck", way: new Way([[g.x, g.z], ...(r?.pts ?? ([[d.c.x, d.c.z]] as Pt[]))]), load: [DIV_TRIP.rush, DIV_TRIP.rush, DIV_TRIP.rush, DIV_TRIP.rush], cars, men, toDiv: d.id });
  }
  missing(d: Division): { cars: number; men: number } {
    let cars = 0;
    let men = 0;
    for (const b of d.all) {
      if (b.kind === "heli" || b.kind === "hq") continue;
      const n = b.full - b.units.filter((u) => u.hp > 0).length;
      if (n <= 0) continue;
      if (b.kind === "inf") men += n;
      else cars += n;
    }
    return { cars, men };
  }

  /** Mỗi giây: sư đoàn ăn dự trữ. Đứng 1 đơn vị mỗi phút, tấn công 2. Dầu theo xe, lương theo lính. */
  private eat(): void {
    const { w } = this;
    const N = REFILL.every * 10;
    for (const s of [0, 1] as const) {
      const S = w.sides[s];
      if (w.tick % N === 5) S.cars = Math.min(REFILL.maxCars, S.cars + REFILL.cars * (S.scale.refill ?? 1));
      if (w.tick % N === Math.floor(N / 20) * 10 + 5) S.men = Math.min(REFILL.maxMen, S.men + REFILL.men * (S.scale.refill ?? 1));
    }
    for (const d of w.divs) {
      if (d.dead || d.away) continue;
      const S = w.sides[d.side];
      let cars = 0;
      let men = 0;
      for (const b of d.all) for (const u of b.units) if (u.hp > 0) u.vehicle ? cars++ : men++;
      const attack = d.order.k === "attack" && d.plan !== null && !d.plan.hold;
      const hot = w.t - d.lastHitAt < EAT.hot;
      const cold = w.sky.winter ? (w.sky.season === "bitter" ? EAT.bitter : EAT.winter) : 1;
      const heat = w.sky.wave === "heat" ? EAT.heat : 1;
      const base = 1 / 60;
      const u = d.sup;
      const free = S.scale.supply ?? 1;
      u.fuel -= base * (attack ? EAT.fuel.attack : EAT.fuel.hold) * (EAT.fuel.few + cars / EAT.fuel.per) * cold * (S.energy ? EAT.fuel.energy : 1) * free;
      u.food -= base * EAT.food.rate * (EAT.food.few + men / EAT.food.per) * cold * heat * free;
      u.ammo -= base * (hot ? EAT.ammo.fight : attack ? EAT.ammo.attack : EAT.ammo.hold) * free;
      u.missile -= base * (hot ? EAT.missile.fight : EAT.missile.hold) * free;
      if (S.justiceUntil > w.t) for (const k of SUPPLY_KEYS) u[k] += JUSTICE_FILL;
      for (const k of SUPPLY_KEYS) {
        const was = u[k];
        u[k] = clamp(u[k], 0, d.supMax);
        if (was > 0 && u[k] <= 0) w.news(d.side, "empty", `${d.name} hết ${CARGO_NAME[SUPPLY_KEYS.indexOf(k)].toLowerCase()}!`, 7, d.c.x, d.c.z, d.id);
      }
      d.feeder = this.feederOf(d);
    }
  }
  /** Trạm nào đang nuôi sư đoàn này; -1 là bị cắt tuyến. */
  private feederOf(d: Division): number {
    const { w } = this;
    let best = -1;
    let m = HELI_REACH;
    for (const s of w.structs) {
      if (s.side !== d.side || !NODES.has(s.kind) || !working(w, s) || s.stock[0] + s.stock[1] + s.stock[3] < 1) continue;
      const q = dist(s, d.c);
      if (q < m) {
        m = q;
        best = s.i;
      }
    }
    if (best >= 0 && m > TRUCK_REACH && w.sides[d.side].helis <= 0) return -1;
    return best;
  }

  private dispatch(side: Side): void {
    const { w } = this;
    const S = w.sides[side];
    this.rankNodes(side);
    const aid = (S.scale.aid ?? 1) * (S.rep < 0 ? 0 : S.rep < REP.tyrant ? TYRANT_SUPPLY : 1);
    for (const s of w.structs) {
      if (s.side !== side || !DOORS.has(s.kind) || !working(w, s)) continue;
      if (s.kind === "hq") for (const k of [0, 1, 2, 3]) s.stock[k] = Math.min(STOCK_MAX, s.stock[k] + (k === 3 && w.sky.winter ? HQ_STOCK.foodWinter : HQ_STOCK.add) * aid);
      else this.outside(s, side, aid);
    }
    // giữa các trạm
    let flying = 0;
    for (const c of this.convoys) if (!c.dead && c.kind === "heli" && c.side === side) flying++;
    for (const l of this.links) {
      const A = w.structs[l.a];
      const B = w.structs[l.b];
      if (A.side !== side || B.side !== side || !working(w, A) || !working(w, B)) continue;
      const ra = this.rank[l.a];
      const rb = this.rank[l.b];
      const why = this.linkWhy(l, side);
      let from = ra < rb ? A : B;
      let to = from === A ? B : A;
      if (ra === rb || why) {
        // không rõ đầu nào là nguồn: chảy từ chỗ đầy sang chỗ vơi
        const sa = A.stock[0] + A.stock[1] + A.stock[3];
        const sb = B.stock[0] + B.stock[1] + B.stock[3];
        if (Math.abs(sa - sb) < DEPOT_TRIP.level) continue;
        from = sa > sb ? A : B;
        to = from === A ? B : A;
      }
      const room = (k: number): number => Math.max(0, STOCK_MAX - to.stock[k]);
      if (room(0) + room(1) + room(2) + room(3) < DEPOT_TRIP.room || from.stock[0] + from.stock[1] + from.stock[3] < DEPOT_TRIP.have) continue;
      const back = from === B;
      if (why) {
        // đoạn đứt thì hậu cần tự nối tạm bằng trực thăng, nếu trong tầm
        if (l.by === "sea" || flying >= S.helis || dist(A, B) > HELI_REACH || w.sky.wave === "blizzard") continue;
        flying++;
        this.spawn({ side, nation: from.nation, kind: "heli", way: new Way([[from.x, from.z], [to.x, to.z]]), load: this.take(from, [room(0), room(1), room(2), room(3)], RIDES.heli.cap), toStruct: to.i });
        continue;
      }
      const kind: ConvoyKind = l.by === "rail" ? "train" : l.by === "sea" ? "ship" : "truck";
      if (this.convoys.some((c) => !c.dead && c.link === l.i && c.back === back && c.s < DEPOT_TRIP.space)) continue;
      const load = this.take(from, [room(0), room(1), room(2), room(3)], RIDES[kind].cap);
      l.runs.push(w.t);
      if (l.runs.length > 6) l.runs.shift();
      this.spawn({ side, nation: from.nation, kind, way: back ? new Way([...l.way.pts].reverse()) : l.way, load, link: l.i, back, toStruct: to.i, wait: 1 });
    }
    // tới từng sư đoàn
    for (const d of w.divs) {
      if (d.side !== side || d.dead || d.away) continue;
      let coming = 0;
      for (const c of this.convoys) if (!c.dead && c.toDiv === d.id) coming++;
      if (coming >= DIV_TRIP.max || d.feeder < 0) continue;
      const s = w.structs[d.feeder];
      const need: Cargo = [0, 0, 0, 0];
      let low = d.supMax;
      SUPPLY_KEYS.forEach((k, i) => {
        need[i] = Math.max(0, d.supMax - d.sup[k]);
        low = Math.min(low, d.sup[k]);
      });
      const calm = w.t - d.lastHitAt > DIV_TRIP.calm;
      const miss = this.missing(d);
      const cars = calm ? Math.min(REFILL.trip.cars, miss.cars, Math.floor(S.cars)) : 0;
      const men = calm ? Math.min(REFILL.trip.men, miss.men, Math.floor(S.men)) : 0;
      if (low > d.supMax - (coming ? DIV_TRIP.lowNext : DIV_TRIP.low) && !cars && men < DIV_TRIP.men) continue;
      const far = dist(s, d.c) > TRUCK_REACH;
      if (far && (flying >= S.helis || w.sky.wave === "blizzard")) continue;
      const g = this.gate(s);
      const r = far ? null : w.route(0, side, g, d.c.x, d.c.z, 1);
      if (!far && !r) continue;
      let pay = 0;
      if (cars || men) {
        pay = cars * REFILL.car + men * REFILL.man;
        if (S.money < pay) pay = -1;
      }
      const with0 = pay >= 0;
      if (with0) {
        S.money -= pay;
        S.spent += pay;
        S.cars -= cars;
        S.men -= men;
      }
      if (far) flying++;
      this.spawn({ side, nation: d.nation, kind: far ? "heli" : "truck", way: new Way([[g.x, g.z], ...(r?.pts ?? ([[d.c.x, d.c.z]] as Pt[]))]), load: this.take(s, need, DIV_TRIP.load), cars: with0 ? cars : 0, men: with0 ? men : 0, toDiv: d.id });
    }
  }
  /** Đoàn từ ngoài bản đồ: chỉ hiện trong 12 giây cuối, tới cảng hoặc sân bay, một phút một chuyến. */
  private outside(s: Struct, side: Side, aid: number): void {
    const { w } = this;
    const at = this.aidAt[s.i] ?? (this.aidAt[s.i] = OUTSIDE.first + (s.i % 5) * OUTSIDE.step);
    if (w.t < at || aid <= 0) return;
    this.aidAt[s.i] = w.t + OUTSIDE.every;
    if (w.t < (w.provs[s.prov]?.foughtAt ?? -99) + OUTSIDE.calm) return;
    const n = OUTSIDE.load * aid;
    const load: Cargo = [n, n, n * OUTSIDE.missile, w.sky.winter ? n * OUTSIDE.foodWinter : n];
    if (s.kind === "airbase") {
      if (w.sky.wave === "blizzard") return;
      const x = side ? w.map.w + 20 : -20;
      const way = new Way([[x, clamp(s.z + (s.z > w.map.h / 2 ? 60 : -60), 0, w.map.h)], [s.x, s.z]]);
      this.spawn({ side, nation: s.nation, kind: "plane", way, load, toStruct: s.i });
      return;
    }
    const way = this.seaLane(s);
    if (way) this.spawn({ side, nation: s.nation, kind: "container", way, load, toStruct: s.i });
  }
  private readonly lanes = new Map<number, Way | null>();
  /** Luồng từ rìa biển vào cảng. */
  seaLane(s: Struct): Way | null {
    if (this.lanes.has(s.i)) return this.lanes.get(s.i)!;
    const { w } = this;
    const g = this.gate(s, "sea");
    let best: P2 | null = null;
    let m = 1e9;
    const { map } = w;
    const tryAt = (x: number, z: number): void => {
      if (map.water[map.cell(x, z)] !== 3) return;
      const d = dist({ x, z }, g);
      if (d < m) {
        m = d;
        best = { x, z };
      }
    };
    for (let x = 8; x < map.w; x += 16) (tryAt(x, 6), tryAt(x, map.h - 6));
    for (let z = 8; z < map.h; z += 16) (tryAt(6, z), tryAt(map.w - 6, z));
    let way: Way | null = null;
    if (best && map.water[map.cell(g.x, g.z)] === 3) {
      const b = best as P2;
      const r = w.route(2, 0, b, g.x, g.z);
      if (r) {
        const full = new Way([[b.x, b.z], ...r.pts]);
        // chỉ hiện 12 giây cuối
        const from = Math.max(0, full.len - RIDES.container.speed * OUTSIDE.show);
        const p = full.at(from);
        way = new Way([[p.x, p.z], ...full.pts.filter((_, i) => full.cum[i] > from + 1)]);
      }
    }
    this.lanes.set(s.i, way);
    return way;
  }

  /** Thả dù cho sư đoàn bị cắt tuyến: 5 giây bay vào, nhận 0,6 tới 1,0 của hai đơn vị. */
  airdrop(d: Division): boolean {
    const { w } = this;
    const from = w.structs.find((s) => s.side === d.side && s.kind === "airbase" && working(w, s)) ?? w.structs.find((s) => s.side === d.side && s.kind === "hq");
    if (!from || w.sky.wave === "blizzard") return false;
    const L = dist(from, d.c) || 1;
    const k = Math.min(1, (RIDES.drop.speed * AIRDROP.show) / L);
    const x = d.c.x + (from.x - d.c.x) * k;
    const z = d.c.z + (from.z - d.c.z) * k;
    const v = AIRDROP.load * w.rand(AIRDROP.min, AIRDROP.max);
    this.spawn({ side: d.side, nation: d.nation, kind: "drop", way: new Way([[x, z], [d.c.x, d.c.z]]), load: [v, v, v, v], toDiv: d.id });
    return true;
  }

  // ---------- bị đánh ----------
  hurt(c: Convoy, dmg: number, by: Side | -1): void {
    if (c.dead || dmg <= 0) return;
    c.hp -= dmg * shield(RIDES[c.kind].tags);
    if (c.hp > 0) return;
    if (c.kind === "container" || c.kind === "plane") {
      // quá lớn để chìm hẳn, chỉ mất hàng
      c.hp = c.hp0 * CARGO_LEFT.hulk;
      return;
    }
    this.kill(c, "");
    if (by >= 0) this.w.sides[by as Side].money += BOUNTY.convoy;
  }
  private kill(c: Convoy, why: string): void {
    const { w } = this;
    if (c.dead) return;
    c.dead = true;
    w.ev.push({ k: "convoydown", id: c.id, x: c.x, z: c.z, side: c.side, kind: c.kind });
    const P = w.provs[w.map.provAt(c.x, c.z)];
    w.news(c.side, "convoy", `${why || `${RIDES[c.kind].name} bị phá`}${P ? ` ở ${P.name}` : ""}.`, c.kind === "train" ? 6 : 4, c.x, c.z);
  }
  /** Quân địch ở sát đường thì bắn đoàn xe. */
  private ambush(): void {
    const { w } = this;
    for (const c of this.convoys) {
      if (c.dead || c.kind === "plane" || c.kind === "drop" || c.kind === "container") continue;
      const foe = (1 - c.side) as Side;
      if (w.peace.has(c.nation)) continue;
      let n = 0;
      const H = CONVOY_HIT;
      for (const u of w.near(foe, c.x, c.z, H.range)) {
        if (u.kind === "arty" || u.kind === "rocket" || u.bn.task.holdFire || w.peace.has(u.nation) || w.t < u.bn.routed) continue;
        c.seen[foe] = w.t;
        if (n++ > 5) break;
        if (!w.sees(u.x, u.z, u.vehicle ? 2.3 : 1.6, c.x, c.z, c.kind === "heli" ? 12 : 2, 12)) continue;
        const dmg = u.kind === "tank" ? H.tank : u.kind === "ifv" ? H.ifv : u.kind === "aa" && c.kind === "heli" ? H.aaHeli : H.other;
        w.ev.push({ k: u.kind === "inf" ? "mg" : "siege", id: u.id, x: c.x, z: c.z, side: foe, kind: u.kind === "tank" ? "gun" : "auto" });
        this.hurt(c, dmg * (c.kind === "train" ? H.train : 1), foe);
        if (c.dead) break;
      }
      if (c.seen[foe] < 0) for (const s of w.structs) if (s.side === foe && s.hp > 0 && dist(s, c) < SIGHT.convoy * w.sightK) c.seen[foe] = w.t;
    }
  }
  private blast(x: number, z: number, R: number, cars: number, bomb: number): void {
    const { w } = this;
    if (R < 2.4 || !cars) return;
    for (const c of this.convoys) if (!c.dead && c.kind !== "plane" && c.kind !== "drop" && c.kind !== "heli" && len(c.x - x, c.z - z) < R + CONVOY_HIT.near) this.hurt(c, cars * (bomb === 1 ? CONVOY_HIT.bomb : CONVOY_HIT.shell), -1);
    if (R < RAIL_HIT.min && !bomb) return;
    for (const l of this.links) {
      if (l.by !== "rail" || l.gone) continue;
      const n = l.way.near(x, z);
      if (n.d > R * RAIL_HIT.part + RAIL_HIT.add) continue;
      if (w.t > l.cutUntil) this.tellCut(l, x, z);
      l.cutUntil = w.t + RAIL_FIX;
      l.cutS = n.s;
    }
    for (const b of w.map.bridges) {
      if (!b.ok) continue;
      const u = Math.abs((x - b.x) * b.hx + (z - b.z) * b.hz);
      const v = Math.abs(-(x - b.x) * b.hz + (z - b.z) * b.hx);
      if (u > b.half + R * BRIDGE.along || v > b.wide / 2 + R * BRIDGE.across) continue;
      this.hurtBridge(b.i, bomb === 1 ? BRIDGE.bomb : bomb === 2 ? BRIDGE.rocket : BRIDGE.shell);
    }
  }
  private tellCut(l: Link, x: number, z: number): void {
    const { w } = this;
    w.ev.push({ k: "cut", id: l.i, x, z });
    const s = w.structs[l.a].side;
    if (s >= 0) w.news(s as Side, "cut", `Đường ray đứt gần ${w.provs[w.map.provAt(x, z)]?.name ?? "tuyến chính"}. Hậu cần đang sửa.`, 5, x, z);
  }
  hurtBridge(i: number, dmg: number): void {
    const { w } = this;
    const b = w.map.bridges[i];
    if (!b.ok) return;
    const half = b.hp > b.hp0 * 0.6;
    b.hp -= dmg;
    b.fix = 0;
    if (b.hp > 0) {
      if (half && b.hp <= b.hp0 * 0.6) w.news(null, "bridge", `${b.name} hư nặng. Trúng thêm một loạt nữa là sập.`, 6, b.x, b.z);
      return;
    }
    // ai đang ở giữa cầu thì rơi theo: xe mất hẳn, lính ướt sũng nhưng phần lớn sống
    const on = w.units.filter((u) => {
      if (u.hp <= 0 || u.gone || u.alt > 1) return false;
      const q = w.map.onBridge(u.x, u.z);
      return !!q && q.b === b && Math.abs(q.l) < b.half;
    });
    w.map.setBridge(b, false);
    for (const u of on) u.vehicle ? hurtVehicle(w, u, 9999, null, "top") : hurtMan(w, u, BRIDGE.fall, null);
    b.fix = 0;
    w.ev.push({ k: "bridge", id: i, x: b.x, z: b.z, ok: false, text: b.name });
    w.news(null, "bridge", `${b.name} sập!`, 7, b.x, b.z);
  }
  /** Đội sửa cầu của hậu cần tự tới; chỉ đếm khi không còn địch ở gần. */
  private bridges(): void {
    const { w } = this;
    for (const b of w.map.bridges) {
      if (b.ok) {
        if (b.hp < b.hp0 && ++b.fix > BRIDGE.healAfter && w.rules.fixBridges) b.hp = Math.min(b.hp0, b.hp + b.hp0 * BRIDGE.heal);
        continue;
      }
      if (!w.rules.fixBridges) continue;
      const near = [w.near(0, b.x, b.z, BRIDGE.foe).length > 0, w.near(1, b.x, b.z, BRIDGE.foe).length > 0];
      const own = w.provs[w.map.provAt(b.x, b.z)]?.owner ?? -1;
      if (own < 0 ? near[0] && near[1] : near[1 - own]) continue;
      // vừa dồn thợ sửa gấp nơi khác thì ở đây không có ai
      if (own >= 0 && w.t < w.abilities.slowUntil[own as Side] && !w.abilities.zones.some((q) => q.id === "repair" && len(q.x - b.x, q.z - b.z) < q.r + 10)) continue;
      if (++b.fix < BRIDGE.rebuild) continue;
      w.map.setBridge(b, true);
      w.ev.push({ k: "bridge", id: b.i, x: b.x, z: b.z, ok: true, text: b.name });
      w.news(null, "bridge", `${b.name} đã sửa xong.`, 5, b.x, b.z);
    }
  }
  private sum(): void {
    const { w } = this;
    for (const s of [0, 1] as const) {
      const now: Cargo = [0, 0, 0, 0];
      for (const q of w.structs) if (q.side === s && NODES.has(q.kind) && q.hp > 0) for (const k of [0, 1, 2, 3]) now[k] += q.stock[k];
      for (const k of [0, 1, 2, 3]) {
        this.trend[s][k] = now[k] - this.past[s][k] > 1.2 ? 1 : now[k] - this.past[s][k] < -1.2 ? -1 : 0;
        this.total[s][k] = now[k];
      }
      this.past[s] = now;
    }
  }
}
