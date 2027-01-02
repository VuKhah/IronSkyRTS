/** ĐỔ BỘ VÀ NHẢY DÙ. Quân lên tàu thật, tàu bị đánh chìm thì mất quân trên đó; nhảy dù thì máy bay chở bị bắn bao nhiêu hụt quân bấy nhiêu. */
import { CARRY } from "../content/ships";
import { UNITS } from "../content/units";
import { clamp, dcos, dist, dsin, headingTo, type P2 } from "./fmath";
import { orderAttack, orderHold, tell } from "./general";
import type { Navy, Ship } from "./naval";
import { type DivisionSetup, addDivision } from "./spawn";
import { type Convoy, Supply, Way } from "./supply";
import type { Division, Side, Unit } from "./types";
import type { World } from "./world";

/** Đang ở trên tàu, trên máy bay: không có mặt trên bàn. */
export const ABOARD = 1000000;

interface Trip {
  d: Division;
  stage: "load" | "wait" | "sail";
  at: number;
  /** chỗ quân xuống, và chỗ tàu ghé */
  beach: P2;
  sea: P2;
  ships: number[];
  on: Map<number, Unit[]>;
  lost: number;
}
interface Jump {
  d: Division;
  at: P2;
  planes: { c: Convoy; men: Unit[] }[];
  falling: Unit[];
  then: (() => void) | null;
}

function stow(w: World, d: Division): Unit[] {
  const L: Unit[] = [];
  d.away = true;
  for (const b of d.all) {
    b.mounted = false;
    b.task.path = null;
    for (const u of b.units) {
      if (u.hp <= 0) continue;
      if (u.act.k === "down") u.act = { k: "idle", t: 0 };
      if (u.cover?.by === u.id) u.cover.by = -1;
      u.cover = null;
      u.path = null;
      u.target = -1;
      u.siege = -1;
      u.ride = ABOARD;
      w.known[0].delete(u.id);
      w.known[1].delete(u.id);
      L.push(u);
    }
  }
  return L;
}
function put(w: World, u: Unit, x: number, z: number, a: number): void {
  const p = w.map.snap(u.vehicle ? 0 : 1, x, z, 40);
  u.x = u.px = p.x;
  u.z = u.pz = p.z;
  u.a = u.pa = u.ta = u.pta = a;
  u.v = 0;
  u.ride = -1;
}
function lose(w: World, u: Unit): void {
  u.hp = 0;
  u.gone = true;
  u.ride = ABOARD;
  u.act = { k: "dead", t: 0 };
  w.lost[u.side] += UNITS[u.kind].worth;
}

export class Landing {
  readonly trips: Trip[] = [];
  constructor(
    private readonly w: World,
    private readonly n: Navy
  ) {}

  trip(d: Division): Trip | undefined {
    return this.trips.find((t) => t.d === d);
  }
  can(d: Division): boolean {
    if (d.dead || d.parent >= 0) return false;
    const t = this.trip(d);
    if (t) return t.stage === "wait";
    return !d.away && !!this.n.port(d.side, d.c) && dist(this.n.port(d.side, d.c)!, d.c) < CARRY.port;
  }
  /** Bờ này ghé được không: đất trống, sát nước đủ sâu. */
  private shore(x: number, z: number): P2 | null {
    if (!this.w.map.open(0, x, z)) return null;
    for (let r = 8; r <= 46; r += 4)
      for (let k = 0; k < 20; k++) {
        const q = { x: x + dsin(k * 0.31416) * r, z: z + dcos(k * 0.31416) * r };
        if (this.n.sea.ok(q.x, q.z, 5)) return q;
      }
    return null;
  }
  whyNot(side: Side, id: number, x: number, z: number): string {
    const { w, n } = this;
    const d = w.divs[id];
    if (!d || d.side !== side || d.dead) return "Không phải quân của ta.";
    if (!this.can(d)) return `${d.name} phải ở gần cảng của ta mới lên tàu được.`;
    const q = this.shore(x, z);
    if (!q) return "Chỗ này tàu không ghé được: cần đất trống sát nước.";
    const P = w.provs[w.map.provAt(x, z)];
    if (P && P.owner >= 0 && P.owner !== side && w.peace.has(P.nation)) return "Đó là bờ nước đang đứng ngoài.";
    if (n.foes(side, 6).some((c) => dist(c, q) < CARRY.foe && !n.ships[c.id].H.meek)) return "Tàu chiến địch đang ở ngay đó. Đuổi chúng đi đã.";
    return "";
  }
  start(side: Side, id: number, x: number, z: number): string {
    const { w, n } = this;
    const no = this.whyNot(side, id, x, z);
    if (no) return no;
    const d = w.divs[id];
    const sea = this.shore(x, z)!;
    const old = this.trip(d);
    if (old) {
      if (!n.sea.path(n.ships[old.ships[0]], sea, 6)) return "Không có đường biển tới đó.";
      Object.assign(old, { stage: "sail", beach: { x, z }, sea, at: w.t });
      tell(w, d, "Rõ. Vào bờ!", 6);
      return "";
    }
    const p = n.port(side, d.c)!;
    const from = n.sea.snap(p.x, p.z, 9, 140);
    if (!from || !n.sea.path(from, sea, 6)) return "Không có đường biển tới đó.";
    this.trips.push({ d, stage: "load", at: w.t + CARRY.load, beach: { x, z }, sea, ships: [], on: new Map(), lost: 0 });
    d.plan = null;
    d.proposal = null;
    d.away = true;
    tell(w, d, "Lên tàu! Nhanh lên!", 6);
    return "";
  }
  /** Kịch bản: sư đoàn đã ở sẵn trên tàu, chờ ngoài khơi. */
  embark(d: Division, at: P2): Trip {
    const t: Trip = { d, stage: "wait", at: this.w.t, beach: at, sea: at, ships: [], on: new Map(), lost: 0 };
    this.trips.push(t);
    this.board(t, at);
    return t;
  }
  private board(t: Trip, at: P2): void {
    const { w, n } = this;
    const U = stow(w, t.d);
    const k = clamp(Math.ceil(U.length / CARRY.perShip), CARRY.minShips, CARRY.maxShips);
    for (let i = 0; i < k; i++) {
      const q = n.sea.snap(at.x + (i - 1) * 32, at.z + (i % 2) * 26, 9, 160) ?? at;
      const s = n.addShip({ side: t.d.side, nation: t.d.nation, kind: "transport", x: q.x, z: q.z, a: headingTo(q, t.sea) });
      t.ships.push(s.id);
      t.on.set(s.id, []);
    }
    // cả tiểu đoàn đi chung một tàu
    t.d.all.forEach((b, i) => t.on.get(t.ships[i % k])!.push(...b.units.filter((u) => U.includes(u))));
  }
  sunk(s: Ship): void {
    const { w } = this;
    for (const t of this.trips) {
      const L = t.on.get(s.id);
      if (!L) continue;
      t.on.delete(s.id);
      const other = t.ships.find((i) => i !== s.id && this.n.ships[i].hp > 0);
      let dead = 0;
      for (const u of L) {
        if (u.ride !== ABOARD) continue;
        // một phần được tàu bên cạnh vớt lên
        if (other !== undefined && !u.vehicle && w.rng.next() < CARRY.saved) t.on.get(other)!.push(u);
        else {
          lose(w, u);
          dead++;
        }
      }
      t.lost += dead;
      if (dead) w.news(t.d.side, "drown", `${t.d.name} mất ${dead} quân và xe theo tàu ${s.name}.`, 7, s.x, s.z, t.d.id);
    }
  }
  tick(): void {
    const { w, n } = this;
    if (this.falls.length) this.fall();
    if (w.tick % 5 !== 0 || !this.trips.length) return;
    for (const t of this.trips) {
      const { d } = t;
      if (t.stage === "load") {
        if (w.t < t.at) continue;
        const p = n.port(d.side, d.c) ?? d.c;
        this.board(t, p);
        t.stage = "sail";
        w.ev.push({ k: "embark", id: d.id, side: d.side, x: p.x, z: p.z });
        continue;
      }
      const S = t.ships.map((i) => n.ships[i]).filter((s) => s.hp > 0);
      if (S.length) {
        d.c = { x: S[0].x, z: S[0].z };
        for (const s of S) for (const u of t.on.get(s.id) ?? []) if (u.ride === ABOARD) {
          u.x = u.px = s.x;
          u.z = u.pz = s.z;
        }
      }
      if (t.stage === "wait") continue;
      let left = 0;
      S.forEach((s, i) => {
        const L = t.on.get(s.id) ?? [];
        if (!L.length) return this.home(s);
        left += L.length;
        const a = headingTo(t.sea, t.beach) + 1.5708;
        const g = n.sea.snap(t.sea.x + dsin(a) * (i - (S.length - 1) / 2) * 24, t.sea.z + dcos(a) * (i - (S.length - 1) / 2) * 24, 5) ?? t.sea;
        if (dist(s, g) > 24 && !(dist(s, g) < 46 && Math.abs(s.v) < 1.5)) return n.steer(s, g.x, g.z);
        n.halt(s);
        for (let k = 0; k < 2 && L.length; k++) {
          const u = L.shift()!;
          put(w, u, t.beach.x + w.rand(-15, 15), t.beach.z + w.rand(-15, 15), headingTo(s, t.beach));
          w.ev.push({ k: "ashore", id: u.id, side: d.side, x: u.x, z: u.z });
        }
      });
      if (left) continue;
      const alive = d.all.some((b) => b.units.some((u) => u.hp > 0));
      d.away = false;
      if (alive) {
        this.arrived(d, t.beach);
        w.news(d.side, "landed", `${d.name} đã lên bờ.`, 6, t.beach.x, t.beach.z, d.id);
        w.news((1 - d.side) as Side, "landed", "Địch vừa đổ bộ!", 7, t.beach.x, t.beach.z);
      } else d.dead = true;
      t.at = -1;
    }
    for (let i = this.trips.length - 1; i >= 0; i--) if (this.trips[i].at === -1 && this.trips[i].stage === "sail") {
      for (const k of this.trips[i].ships) this.empty.push(k);
      this.trips.splice(i, 1);
    }
    for (const k of this.empty) if (n.ships[k].hp > 0) this.home(n.ships[k]);
  }
  private readonly empty: number[] = [];
  /** Tàu không còn ai: quay về, tới nơi thì ra khỏi trận. */
  private home(s: Ship): void {
    const { n } = this;
    const p = n.port(s.side, s);
    const q = p ?? n.sea.exit(s);
    if (dist(s, q) < 80) n.remove(s);
    else n.steer(s, q.x, q.z);
  }
  private arrived(d: Division, at: P2): void {
    const { w } = this;
    d.landedAt = w.t;
    const lead = d.hq.hp > 0 && d.hq.ride < 0 ? d.hq : at;
    d.c = { x: lead.x, z: lead.z };
    for (const b of d.all) b.c = { x: at.x, z: at.z };
    const p = w.map.provAt(at.x, at.z);
    if (w.provs[p]?.owner === d.side) orderHold(w, d, p);
    else orderHold(w, d, -1, { at });
  }

  // ---------- nhảy dù ----------
  private readonly falls: Jump[] = [];
  /** Lập một đơn vị dù và cho nhảy xuống (x, z). from: rìa trời máy bay tới. then: việc làm sau khi chạm đất. */
  jump(o: Omit<DivisionSetup, "template"> & { template?: string; from: P2; attack?: number; then?: (d: Division) => void }): Division {
    const { w } = this;
    const q = w.map.snap(1, o.x, o.z, 60);
    const d = addDivision(w, { ...o, x: q.x, z: q.z, template: o.template ?? "para" });
    const U = stow(w, d);
    const n = Math.max(CARRY.minPlanes, Math.ceil(U.length / CARRY.perPlane));
    const a = headingTo(o.from, q);
    const J: Jump = { d, at: q, planes: [], falling: [], then: () => (o.attack !== undefined ? orderAttack(w, d, o.attack) : undefined, o.then?.(d)) };
    for (let i = 0; i < n; i++) {
      const s = (i - (n - 1) / 2) * 18;
      const far = 260;
      const A = { x: o.from.x + dcos(a) * s, z: o.from.z - dsin(a) * s };
      const B = { x: q.x + dcos(a) * s + dsin(a) * far, z: q.z - dsin(a) * s + dcos(a) * far };
      const c = w.supply.spawn({ side: d.side, nation: d.nation, kind: "plane", way: new Way([[A.x, A.z], [B.x, B.z]]), wait: 0.1 + i * 0.9 });
      J.planes.push({ c, men: U.filter((_, k) => k % n === i) });
    }
    this.falls.push(J);
    return d;
  }
  private fall(): void {
    const { w } = this;
    for (const J of this.falls) {
      for (const p of J.planes) {
        if (!p.men.length) continue;
        const near = dist(p.c, J.at);
        if (near > 30 && !p.c.dead) continue;
        const r = p.c.dead ? 0 : Supply.left(p.c);
        const L = p.men;
        p.men = [];
        L.forEach((u, i) => {
          if (w.rng.next() > r) return lose(w, u);
          const k = i / L.length - 0.5;
          put(w, u, J.at.x + dsin(p.c.a) * k * CARRY.spread + (p.c.x - J.at.x) * 0.5 + w.rand(-CARRY.wild, CARRY.wild), J.at.z + dcos(p.c.a) * k * CARRY.spread + (p.c.z - J.at.z) * 0.5 + w.rand(-CARRY.wild, CARRY.wild), p.c.a);
          u.alt = 24 + i * 0.5 + w.rand(0, 2);
          J.falling.push(u);
        });
      }
      for (const u of J.falling) u.alt = Math.max(0, u.alt - CARRY.sink);
      J.falling = J.falling.filter((u) => u.alt > 0 && u.hp > 0);
      if (J.falling.length || J.planes.some((p) => p.men.length)) continue;
      J.d.away = false;
      if (J.d.all.some((b) => b.units.some((u) => u.hp > 0))) {
        this.arrived(J.d, J.at);
        w.news(J.d.side, "landed", `${J.d.name} đã chạm đất.`, 6, J.at.x, J.at.z, J.d.id);
        J.then?.();
      } else J.d.dead = true;
      J.then = null;
      J.planes = [];
    }
    for (let i = this.falls.length - 1; i >= 0; i--) if (!this.falls[i].planes.length) this.falls.splice(i, 1);
  }
}
