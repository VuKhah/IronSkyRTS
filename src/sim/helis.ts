/** TRỰC THĂNG CỦA SƯ ĐOÀN: bay sát đất, nấp sau đồi hay rìa rừng, nhô lên bắn vào sườn xe tăng rồi lặn xuống, đổi chỗ. Hai chiếc thay nhau nhô. */
import { HELI } from "../content/planes";
import { UNITS } from "../content/units";
import { AIR_PRIZE, SMALL_VS_HELI, SMOKE } from "../content/weapons";
import type { Air } from "./air";
import { shield } from "./effects";
import { clamp, datan2, dcos, dist, dsin, len, type P2, wrap } from "./fmath";
import type { Flyer, Threat } from "./flak";
import { tell } from "./general";
import type { Pt } from "./mapdef";
import type { Division, Intel, Side, Unit } from "./types";
import { DT, type World } from "./world";

type HeliState = "park" | "go" | "lurk" | "pop" | "duck" | "back" | "refit" | "fall" | "gone";
const S = HELI;

export class Heli implements Flyer {
  y: number;
  py: number;
  b = 0;
  n = 0;
  pb = 0;
  pn = 0;
  vx = 0;
  vz = 0;
  state: HeliState = "park";
  shots: number = S.shots;
  flares: number = S.flares;
  until = 0;
  delay = 0;
  tgt = -1;
  at: P2 | null = null;
  path: Pt[] = [];
  pi = 0;
  t = 0;
  aim = 0;
  second = 0;
  hits = 0;
  misses = 0;
  next = 0;
  lowT = 0;
  idle = 0;
  swerve = 0;
  hitAt = -9;
  fallV = 0;
  readonly kind = "heli";
  readonly prize = AIR_PRIZE.heli;
  constructor(
    readonly host: Helis,
    readonly u: Unit,
    readonly d: Division
  ) {
    this.y = this.py = host.w.map.ground(u.x, u.z);
  }
  get side(): Side {
    return this.u.side;
  }
  get x(): number {
    return this.u.x;
  }
  get z(): number {
    return this.u.z;
  }
  get a(): number {
    return this.u.a;
  }
  get v(): number {
    return len(this.vx, this.vz);
  }
  get live(): boolean {
    return this.u.hp > 0 && this.u.alt > 1.5;
  }
  hurt(dmg: number): void {
    this.host.hurt(this, dmg);
  }
}

export class Helis {
  readonly list: Heli[] = [];
  private readonly rest = new Map<number, number>();
  private readonly told = new Map<number, number>();
  constructor(
    readonly w: World,
    private readonly air: Air
  ) {}

  hurt(m: Heli, dmg: number): void {
    const { w } = this;
    const { u } = m;
    if (u.hp <= 0) return;
    dmg *= shield(HELI.tags);
    u.hp -= dmg;
    if (dmg > 1.6) m.hitAt = w.t;
    if (u.hp > 0) return;
    u.hp = 0;
    m.state = "fall";
    m.fallV = 0;
    w.lost[u.side] += UNITS.heli.worth;
    w.ev.push({ k: "planedown", id: u.id, x: u.x, z: u.z, y: m.y, side: u.side, kind: "heli" });
  }
  tick(): void {
    const { w } = this;
    // tiểu đoàn trực thăng mới tới thì nhận vào sổ
    if (w.tick % 10 === 0)
      for (const d of w.divs)
        for (const b of d.heli) for (const u of b.units) if (!this.list.some((m) => m.u === u)) this.list.push(new Heli(this, u, d));
    for (const m of this.list) {
      m.py = m.y;
      m.pb = m.b;
      m.pn = m.n;
    }
    for (const d of w.divs) if (d.heli.length && !d.dead && !d.away && (w.tick + d.id * 3 + 1) % 10 === 0) this.think(d);
    for (const m of this.list) if (m.state !== "gone") this.fly(m);
  }
  private pad(m: Heli): P2 {
    const h = m.d.plan;
    const q = m.d.hq;
    const a = h?.a ?? { x: m.u.side ? -1 : 1, z: 0 };
    return this.w.map.snap(0, clamp(q.x - a.x * 14 + -a.z * (m.u.i ? 9 : -4), 8, this.w.map.w - 8), clamp(q.z - a.z * 14 + a.x * (m.u.i ? 9 : -4), 8, this.w.map.h - 8));
  }
  private threats(side: Side): Threat[] {
    return this.air.flak.live(side);
  }
  /** Chỗ nấp quanh mục tiêu: lúc thấp thì khuất, nhô lên thì thấy; ưu tiên sườn và sau lưng nó. */
  private place(m: Heli, e: Intel, L: Threat[]): { x: number; z: number } | "blocked" | null {
    const { w } = this;
    const near = w.foes(m.side, e.x, e.z, 48, 8).slice(0, 5);
    const mate = this.list.find((o) => o !== m && o.d === m.d && o.u.hp > 0);
    const bv = mate?.at ?? mate;
    let t: { p: number; x: number; z: number } | null = null;
    let blocked = false;
    for (let i = 0; i < 16; i++)
      for (const R of [38, S.range]) {
        const g = (i * 3.14159265) / 8 + 0.1;
        const x = e.x + dsin(g) * R;
        const z = e.z + dcos(g) * R;
        if (!w.map.inside(x, z, 6) || !w.map.open(1, x, z) || w.map.inForest(x, z)) continue;
        const q = { x, z };
        if (L.some((p) => len(p.x - x, p.z - z) < Math.min(p.r, 50))) {
          blocked = true;
          continue;
        }
        if (!w.sees(x, z, 11, e.x, e.z, 1.6, 9)) continue;
        let p = -dist(m, q) * 0.2 + (w.sees(e.x, e.z, 2.2, x, z, 3.4, 9) ? -6 : 26);
        for (const o of near)
          if (o.id !== e.id) {
            const d = dist(o, q);
            if (o.kind === "inf" && d < 34) p -= 9;
            if (d < 28) p -= 12;
          }
        if (dcos(g - e.a) < 0.5) p += 14;
        if (bv && dist(bv, q) < 13) p -= 24;
        if (m.at && dist(m.at, q) < 10) p -= 14;
        p += w.rng.next() * 3;
        if (!t || p > t.p) t = { p, x, z };
      }
    return t ?? (blocked ? "blocked" : null);
  }
  private route(m: Heli, q: P2): void {
    const { w } = this;
    m.at = { x: q.x, z: q.z };
    m.path = dist(m, q) < 60 ? [[q.x, q.z]] : (w.route(1, m.side, m, q.x, q.z, 4)?.pts ?? [[q.x, q.z]]);
    m.pi = 0;
  }
  private back(m: Heli): void {
    m.state = "back";
    m.tgt = -1;
    this.route(m, this.pad(m));
    this.rest.set(m.d.id, Math.max(this.rest.get(m.d.id) ?? 0, this.w.t + S.between));
  }
  private shift(m: Heli, L = this.threats(m.side)): void {
    const e = this.w.known[m.side].get(m.tgt);
    const c = e ? this.place(m, e, L) : null;
    if (!c || c === "blocked") return this.back(m);
    this.route(m, c);
    m.state = "go";
    m.hits = 0;
  }
  private think(d: Division): void {
    const { w } = this;
    const L = this.list.filter((m) => m.d === d && m.u.hp > 0);
    const h = d.plan;
    if (!L.length || !h) return;
    const T = this.threats(d.side);
    const D = w.foes(d.side, d.c.x, d.c.z, 150, 8);
    const targets = D.filter((e) => e.kind !== "inf" && e.kind !== "heli" && !w.map.inForest(e.x, e.z) && D.filter((b) => b.kind === "inf" && dist(b, e) < 13).length < 5);
    const choose = (m: Heli): Intel | null => {
      let b: Intel | null = null;
      let bp = -1e9;
      for (const e of targets) {
        const p = (e.kind === "tank" ? 20 : e.kind === "hq" ? 6 : 14) - dist(e, d.c) * 0.25 - (e.v > 4 ? 4 : 0) + (m.tgt === e.id ? 8 : 0);
        if (p > bp) {
          bp = p;
          b = e;
        }
      }
      return b;
    };
    const up = L.filter((m) => m.state === "go" || m.state === "lurk" || m.state === "pop" || m.state === "duck");
    const ready = L.filter((m) => m.state === "park" && m.u.hp > S.hp * S.ready);
    if (!up.length) {
      // đi theo sư đoàn khi sư đoàn dời chỗ
      for (const m of ready) if (dist(m, this.pad(m)) > 52) (this.route(m, this.pad(m)), (m.state = "back"));
      if (!ready.length || w.t < (this.rest.get(d.id) ?? 20) || (h.k === "ambush" && !h.sprung) || !targets.length || w.sky.wave === "blizzard" || w.sky.wave === "storm") return;
      const want = h.hold ? targets.some((e) => e.kind === "tank" && dist(e, h.P) < 70) : h.i >= 1 || d.foePower > d.power * 0.7;
      if (!want) return;
      let n = 0;
      let blocked = false;
      for (const m of ready) {
        const e = choose(m);
        const c = e ? this.place(m, e, T) : null;
        if (c === "blocked") blocked = true;
        if (!e || !c || c === "blocked") continue;
        this.route(m, c);
        m.state = "go";
        m.tgt = e.id;
        m.delay = n * 1.2;
        n++;
      }
      if (n) tell(w, d, h.hold ? "Trực thăng, ra chặn xe tăng của chúng!" : "Trực thăng, bay thấp, vòng sang sườn chúng!", 6);
      else {
        this.rest.set(d.id, w.t + 7);
        if (blocked && w.t > (this.told.get(d.id) ?? 0)) {
          this.told.set(d.id, w.t + 40);
          tell(w, d, "Phòng không địch còn đó. Trực thăng chờ đã.", 4);
        }
      }
      return;
    }
    for (const m of up) {
      const k = m.tgt >= 0 ? w.known[d.side].get(m.tgt) : undefined;
      if (!k || !w.units[m.tgt].up || w.t - k.t > 11) {
        const e = choose(m);
        if (!e) {
          if (!m.idle) m.idle = w.t;
          if (w.t - m.idle > 4) {
            m.idle = 0;
            this.back(m);
          }
          continue;
        }
        m.idle = 0;
        m.tgt = e.id;
        if (m.state !== "go") this.shift(m, T);
      } else m.idle = 0;
      if (m.at && w.t > m.swerve && T.some((p) => w.t - p.t < 4 && len(p.x - m.at!.x, p.z - m.at!.z) < 48)) {
        m.swerve = w.t + 5;
        this.shift(m, T);
      }
    }
  }
  /** Bay kiểu trực thăng: trôi được mọi hướng, chúi mũi khi tăng tốc. Trả về quãng còn lại. */
  private drift(m: Heli, tx: number, tz: number, h: number, quick = 6, look?: P2 | null, slow = 1): number {
    const { w } = this;
    const { u } = m;
    const dx = tx - u.x;
    const dz = tz - u.z;
    const d = len(dx, dz) || 1;
    const v = Math.min(slow * S.speed * (w.sky.wave === "rain" ? S.rain : 1), d * 1.15);
    const ax = clamp((dx / d) * v - m.vx, -S.acc * DT, S.acc * DT);
    const az = clamp((dz / d) * v - m.vz, -S.acc * DT, S.acc * DT);
    m.vx += ax;
    m.vz += az;
    u.x = clamp(u.x + m.vx * DT, 2, w.map.w - 2);
    u.z = clamp(u.z + m.vz * DT, 2, w.map.h - 2);
    const s = len(m.vx, m.vz);
    let g = -9;
    for (const k of [0, 5, 10]) {
      const x = clamp(u.x + (s > 1 ? (m.vx / s) * k : 0), 1, w.map.w - 1);
      const z = clamp(u.z + (s > 1 ? (m.vz / s) * k : 0), 1, w.map.h - 1);
      g = Math.max(g, w.map.ground(x, z) + (h > 1 ? (w.map.inForest(x, z) ? 4.6 : w.map.town[w.map.cell(x, z)] ? 5 : 0) : 0));
      if (s <= 1) break;
    }
    m.y += clamp((g + h - m.y) * 2, -quick, quick) * DT;
    const to = look ? datan2(look.x - u.x, look.z - u.z) : s > 2.5 ? datan2(m.vx, m.vz) : u.a;
    const q = wrap(to - u.a);
    u.a = wrap(u.a + clamp(q, -S.turn * DT, S.turn * DT));
    const fx = dsin(u.a);
    const fz = dcos(u.a);
    m.n += (-((m.vx * fx + m.vz * fz) / 24) * 0.34 - (ax * fx + az * fz) * 0.12 - m.n) * 0.2;
    m.b += (((m.vx * fz - m.vz * fx) / 24) * 0.4 + ((clamp(q, -1, 1) * s) / 24) * 0.55 - m.b) * 0.2;
    u.alt = Math.max(0, m.y - w.map.ground(u.x, u.z));
    u.v = s;
    return d;
  }
  private fire(m: Heli, e: Unit, s: number): void {
    const { w } = this;
    m.shots--;
    m.u.shotAt = w.t;
    const q = this.air.flak.launch("agm", m.side, m.x + dcos(m.a) * 1.7 * s, m.y - 0.8, m.z - dsin(m.a) * 1.7 * s, dsin(m.a), -0.1, dcos(m.a), -1);
    q.aim = { x: e.x, y: w.map.y(e.x, e.z) + 1.3, z: e.z, unit: e.id };
  }
  private fly(m: Heli): void {
    const { w } = this;
    const { u } = m;
    const t = w.t;
    if (m.state === "fall") {
      m.fallV -= 17 * DT;
      u.a = wrap(u.a + 4.5 * DT);
      u.x = clamp(u.x + m.vx * 0.8 * DT, 2, w.map.w - 2);
      u.z = clamp(u.z + m.vz * 0.8 * DT, 2, w.map.h - 2);
      m.y += m.fallV * DT;
      m.n -= 0.3 * DT;
      const y = w.map.ground(u.x, u.z);
      if (m.y <= y + 0.4) {
        m.y = y;
        u.alt = 0;
        m.state = "gone";
        w.ev.push({ k: "crash", x: u.x, z: u.z, side: u.side, kind: "heli" });
        w.wrecks.push(u);
      }
      return;
    }
    if (u.hp <= 0) {
      m.state = "gone";
      return;
    }
    if (m.state === "park") {
      m.vx = m.vz = 0;
      m.y = w.map.ground(u.x, u.z);
      u.alt = 0;
      u.v = 0;
      m.b *= 0.8;
      m.n *= 0.8;
      return;
    }
    if (m.state === "refit") {
      u.hp = Math.min(S.hp, u.hp + (S.hp / S.fix) * DT);
      if (t > m.until) {
        m.state = "park";
        m.shots = S.shots;
        m.flares = S.flares;
      }
      return;
    }
    if (m.delay > 0) {
      m.delay -= DT;
      return;
    }
    // súng dưới đất bắn lên khi nó ở gần và thấy được
    if (w.tick % 4 === u.id % 4 && u.alt > 1) {
      let n = 0;
      for (const e of w.near((1 - u.side) as Side, u.x, u.z, SMALL_VS_HELI.range)) {
        if (n > 2) break;
        if (!(e.role === "mg" || e.kind === "tank" || e.kind === "hq" || e.kind === "ifv") || e.act.k === "down" || (e.bn.task.holdFire && !e.bn.loud)) continue;
        if (!w.sees(e.x, e.z, 2, u.x, u.z, Math.max(1, u.alt), 10)) continue;
        n++;
        e.shotAt = t;
        this.hurt(m, SMALL_VS_HELI.dmg);
        w.ev.push({ k: "flak", id: e.id, x: e.x, z: e.z, y: w.map.y(e.x, e.z) + 2, tx: u.x, tz: u.z, r: m.y, side: e.side });
      }
      if (u.hp <= 0) return;
    }
    for (const q of this.air.flak.missiles) {
      if (q.fly !== m || q.dodged || q.dead) continue;
      q.dodged = true;
      if (m.flares > 0) {
        m.flares--;
        w.ev.push({ k: "flare2", id: u.id, x: u.x, z: u.z, y: m.y });
        if (w.rng.next() < S.fool) {
          q.fly = null;
          q.aim = { x: u.x, y: m.y + 4, z: u.z };
        }
      }
      m.lowT = t + 2.2;
      if (m.state === "pop") {
        m.state = "duck";
        m.t = t;
      }
    }
    if (m.state !== "back" && (u.hp < S.hp * S.home || m.shots <= 0)) this.back(m);
    const low = t < m.lowT;
    if (m.state === "go" || m.state === "back") {
      let q = m.path[m.pi];
      while (m.pi < m.path.length - 1 && len(q[0] - u.x, q[1] - u.z) < 9) q = m.path[++m.pi];
      const last = m.pi === m.path.length - 1;
      const near = last && len(q[0] - u.x, q[1] - u.z) < (m.state === "back" ? 3 : 9);
      const d = this.drift(m, q[0], q[1], near ? (m.state === "back" ? 0 : 3.2) : low ? 2.2 : 4.6, low ? 10 : 6);
      if (!last || d > 1.6) return;
      if (m.state === "back") {
        if (m.y < w.map.ground(u.x, u.z) + 0.35) {
          const full = m.shots >= S.shots && u.hp >= S.hp * 0.95;
          m.state = full ? "park" : "refit";
          m.until = t + S.refit;
          m.vx = m.vz = 0;
          u.alt = 0;
        }
      } else {
        m.state = "lurk";
        m.t = t;
      }
      return;
    }
    const e = m.tgt >= 0 ? (w.known[u.side].get(m.tgt) ?? null) : null;
    const at = m.at ?? u;
    const v = m.tgt >= 0 ? w.units[m.tgt] : null;
    if (m.state === "lurk") {
      this.drift(m, at.x, at.z, 3.1, 6, e);
      const mate = this.list.find((o) => o !== m && o.d === m.d);
      if (e && t - m.t > 1.1 && t > m.next && mate?.state !== "pop") {
        m.state = "pop";
        m.t = t;
        m.aim = 0;
      }
      return;
    }
    if (m.state === "pop") {
      this.drift(m, at.x, at.z, 11, 8, m.second ? v : e);
      if (m.second) {
        if (t < m.second) return;
        m.second = 0;
        if (m.shots > 0 && v && v.hp > 0) this.fire(m, v, -1);
        m.state = "duck";
        m.t = t;
        return;
      }
      if (!e || !v || t - m.t > 4.5 || (t - m.hitAt < 0.4 && t - m.t > 1.6)) {
        m.state = "duck";
        m.t = t;
        m.misses++;
        return;
      }
      if (u.alt > 9 && w.sees(u.x, u.z, u.alt, v.x, v.z, 1.7, 12)) {
        w.learn(u.side, v);
        m.aim += DT;
        if (m.aim > S.aim && Math.abs(wrap(datan2(v.x - u.x, v.z - u.z) - u.a)) < 0.15) {
          m.next = t + S.rest;
          m.hits++;
          m.misses = 0;
          this.fire(m, v, 1);
          m.second = t + S.gap;
          if (v.kind === "tank" && v.smoke > 0 && t - (this.air.flak.sky[(1 - u.side) as Side].get(m) ?? -9) < 2 && w.rng.next() < SMOKE.vsHeli) {
            w.popSmoke(v, [{ x: u.x, z: u.z }]);
            w.say(v, "Tên lửa trực thăng! Thả khói!", 5);
          }
        }
      }
      return;
    }
    // duck
    this.drift(m, at.x, at.z, 2.8, 10, e);
    if (t - m.t > 1.5) {
      if (m.hits >= 2 || m.misses >= 2 || t - m.hitAt < 3) {
        m.misses = 0;
        this.shift(m);
      } else {
        m.state = "lurk";
        m.t = t;
      }
    }
  }
}
