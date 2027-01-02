/** LƯỚI LỬA: ra đa thấy gì, bệ nào ngắm ai, tên lửa bay thế nào. Dùng chung cho xe SkyGuard, tháp, căn cứ, tàu. */
import { RIDE_SKY, RIDES } from "../content/economy";
import { SIGHT } from "../content/recon";
import { AIR_PRIZE, FLAK, FLAK_BURST, FLAK_FALL, FLAK_VS, GUN_TURN, type GunSpec, HIT_FACE, LOW_SKY, MISSILE_TOUCH, type MissileKind, MISSILES, MOVING, RADAR_HEAR, RADAR_OFF, RADAR_REACH, SAM_FIRE, SMOKE, THREAT_R, WARHEAD } from "../content/weapons";
import { working } from "./bases";
import { explode, hurtVehicle } from "./combat";
import { clamp, datan2, dcos, dist, dsin, len, type P2, wrap } from "./fmath";
import type { Convoy } from "./supply";
import type { Side, Unit } from "./types";
import { driveTo } from "./vehicles";
import { DT, type World } from "./world";

/** Bất cứ thứ gì đang ở trên trời mà phòng không bắn được. */
export interface Flyer {
  readonly side: Side;
  readonly kind: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly a: number;
  readonly v: number;
  /** đang bay và còn nguyên */
  readonly live: boolean;
  /** giá trị khi chọn mục tiêu */
  readonly prize: number;
  hurt(dmg: number, by: Side | -1, key: number, kind: string): void;
}

export class Cargo implements Flyer {
  constructor(
    private readonly w: World,
    readonly c: Convoy
  ) {}
  readonly kind = "cargo";
  get side(): Side {
    return this.c.side;
  }
  get x(): number {
    return this.c.x;
  }
  get z(): number {
    return this.c.z;
  }
  get y(): number {
    return this.c.kind === "heli" ? RIDE_SKY.heli.high : RIDE_SKY.plane.high;
  }
  get a(): number {
    return this.c.a;
  }
  get v(): number {
    return this.c.kind === "heli" ? RIDES.heli.speed : RIDE_SKY.plane.v;
  }
  get live(): boolean {
    return !this.c.dead && this.c.wait <= 0;
  }
  readonly prize = AIR_PRIZE.convoy;
  hurt(dmg: number, by: Side | -1): void {
    this.w.supply.hurt(this.c, dmg, by);
  }
}

/** Tên lửa bay là là mặt đất, mặt nước. */
export const skims = (k: string): boolean => k === "cruise" || k === "swarm";
/** Rơi từ trên cao xuống: không phải máy bay, tiêm kích không đuổi. */
export const falls = (k: string): boolean => k === "nuke" || k === "orbital";
export interface GroundAim {
  x: number;
  y: number;
  z: number;
  unit?: number;
  struct?: number;
  ship?: number;
}
export class Missile implements Flyer {
  px: number;
  py: number;
  pz: number;
  t = 0;
  hp: number;
  dead = false;
  fly: Flyer | null = null;
  aim: GroundAim | null = null;
  decoyed = false;
  /** đang vọt lên, ra khỏi tầm nhìn: chưa ai bắn được */
  climb = false;
  jammed = false;
  /** sức nổ với tàu, khi không phải mặc định */
  dmg = 0;
  dodged = false;
  delay = 0;
  told = false;
  turnAt = 0;
  readonly x0: number;
  readonly z0: number;
  constructor(
    readonly id: number,
    readonly kind: MissileKind,
    readonly side: Side,
    public x: number,
    public y: number,
    public z: number,
    public dx: number,
    public dy: number,
    public dz: number,
    /** khóa của bệ bắn, để biết bệ nào vừa lộ */
    readonly from: number
  ) {
    this.px = this.x0 = x;
    this.py = y;
    this.pz = this.z0 = z;
    this.hp = MISSILES[kind].hp;
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    this.dx = dx / l;
    this.dy = dy / l;
    this.dz = dz / l;
  }
  get a(): number {
    return datan2(this.dx, this.dz);
  }
  get v(): number {
    return this.kind === "orbital" ? 0 : MISSILES[this.kind].v;
  }
  get live(): boolean {
    return !this.dead && this.delay <= 0 && !this.climb;
  }
  get prize(): number {
    return this.kind === "nuke" ? AIR_PRIZE.nuke : this.kind === "orbital" ? AIR_PRIZE.orbital : this.kind === "swarm" ? AIR_PRIZE.swarm : AIR_PRIZE.missile;
  }
  hurt(dmg: number): void {
    if ((this.hp -= dmg) <= 0) this.dead = true;
  }
}

/** Khóa: quân bộ = id, công trình = 100000 + i, tàu = 200000 + id. */
export const STRUCT_KEY = 100000;
export const SHIP_KEY = 200000;
export interface Threat {
  key: number;
  x: number;
  z: number;
  /** tầm nguy hiểm */
  r: number;
  t: number;
}
interface Battery {
  tgt: Flyer | null;
  lock: number;
  next: number;
  n: number;
  burst: number;
  /** tắt ra đa tới lúc nào */
  dark: number;
  sprung: number;
  moveAt: number;
  /** nòng đang chỉ về đâu (dùng cho bệ trên tàu) */
  ta: number;
}
export interface Mount {
  key: number;
  side: Side;
  x: number;
  z: number;
  y: number;
  spec: GunSpec;
  ta: number;
  elev: number;
  /** đứng yên mới phóng được tên lửa */
  still: boolean;
  /** có ra đa nào đang dẫn bắn không */
  guided: boolean;
  /** nhịp bắn: chiêu Tăng lực phòng tuyến */
  rate?: number;
}

export class Flak {
  missiles: Missile[] = [];
  /** phe này đang thấy thứ gì trên trời, thấy lúc nào */
  readonly sky: [Map<Flyer, number>, Map<Flyer, number>] = [new Map(), new Map()];
  /** phòng không địch mà phe này đã biết chỗ */
  readonly threats: [Map<number, Threat>, Map<number, Threat>] = [new Map(), new Map()];
  flyers: Flyer[] = [];
  /** ra đa của tàu, do hải quân nạp vào */
  shipRadars: { side: Side; x: number; z: number; r: number }[] = [];
  private readonly bats = new Map<number, Battery>();
  private readonly cargo = new WeakMap<Convoy, Cargo>();
  private mid = 0;

  constructor(private readonly w: World) {}

  bat(key: number): Battery {
    let b = this.bats.get(key);
    if (!b) this.bats.set(key, (b = { tgt: null, lock: 0, next: 0, n: 0, burst: 0, dark: -1, sprung: -1, moveAt: 0, ta: 0 }));
    return b;
  }
  turn(key: number): number {
    return this.bat(key).ta;
  }
  dark(key: number): boolean {
    return this.bat(key).dark > this.w.t;
  }
  /** Mặt đất dưới một điểm, ngoài bản đồ tính là 0. */
  floor(x: number, z: number): number {
    return this.w.map.inside(x, z, 0) ? this.w.map.ground(x, z) : 0;
  }
  gather(planes: readonly Flyer[]): void {
    const { w } = this;
    const L: Flyer[] = planes.filter((p) => p.live);
    for (const c of w.supply.convoys)
      if (!c.dead && (c.kind === "heli" || c.kind === "plane" || c.kind === "drop")) {
        let q = this.cargo.get(c);
        if (!q) this.cargo.set(c, (q = new Cargo(w, c)));
        L.push(q);
      }
    for (const m of this.missiles) if (skims(m.kind) || falls(m.kind)) if (m.live) L.push(m);
    this.flyers = L;
  }

  // ---------- ai thấy ai ----------
  look(): void {
    const { w } = this;
    for (const f of [0, 1] as const) {
      const S = this.sky[f];
      for (const [e, t] of S) if (!e.live || w.t - t > 6) S.delete(e);
      const R: { x: number; z: number; r: number; y: number }[] = this.shipRadars.filter((r) => r.side === f).map((r) => ({ ...r, y: 10 }));
      for (const s of w.structs) {
        if (s.side !== f || !working(w, s) || !s.radarOn || this.dark(STRUCT_KEY + s.i)) continue;
        if (s.kind === "radar") R.push({ x: s.x, z: s.z, r: RADAR_REACH, y: 9 });
        else if (s.kind === "port" || s.kind === "airbase" || s.kind === "hq") R.push({ x: s.x, z: s.z, r: FLAK.base.radar, y: 9 });
      }
      for (const u of w.units) if (u.side === f && u.kind === "aa" && u.up && u.radar) R.push({ x: u.x, z: u.z, r: FLAK.truck.radar, y: 3.4 });
      for (const e of this.flyers) {
        if (e.side === f) continue;
        const h = e.y - this.floor(e.x, e.z);
        const low = h < LOW_SKY;
        const sees = (x: number, z: number, y: number, r: number): boolean => {
          const d = len(x - e.x, z - e.z);
          return d < r && (!low || d < 12 || (w.map.inside(e.x, e.z) && w.map.clear(x, z, y, e.x, e.z, Math.max(0.5, h), 13)));
        };
        let ok = R.some((r) => sees(r.x, r.z, r.y, r.r));
        if (!ok) {
          let n = 0;
          for (const u of w.near(f, e.x, e.z, SIGHT.sky * Math.max(SIGHT.floor, w.sightK))) {
            if (sees(u.x, u.z, 2, SIGHT.sky)) {
              ok = true;
              if (!S.has(e) && !skims(e.kind) && !falls(e.kind)) w.say(u, e.kind === "heli" ? "Trực thăng địch!" : "Máy bay địch!", 4, 9);
              break;
            }
            if (++n > 5) break;
          }
        }
        if (ok) S.set(e, w.t);
      }
      // bản đồ phòng không địch: thấy bằng mắt, hoặc bắt được sóng ra đa của nó
      const T = this.threats[f];
      const mine = this.flyers.filter((p) => p.side === f && !skims(p.kind) && !falls(p.kind));
      const hear = (x: number, z: number): boolean => mine.some((m) => len(m.x - x, m.z - z) < RADAR_HEAR.plane) || R.some((r) => len(r.x - x, r.z - z) < r.r * RADAR_HEAR.radar);
      for (const u of w.units) {
        if (u.side === f || u.kind !== "aa") continue;
        if (u.hp <= 0) {
          T.delete(u.id);
          continue;
        }
        const k = w.known[f].get(u.id);
        if (k && w.t - k.t < 2) T.set(u.id, { key: u.id, x: k.x, z: k.z, r: THREAT_R.truck, t: k.t });
        else if (u.radar && hear(u.x, u.z)) T.set(u.id, { key: u.id, x: u.x, z: u.z, r: THREAT_R.truck, t: w.t });
      }
      for (const s of w.structs) {
        const sam = s.kind === "sam";
        if (!sam && s.kind !== "flak") continue;
        const key = STRUCT_KEY + s.i;
        if (s.side === f || s.side < 0 || s.hp <= 0 || !s.ok) {
          T.delete(key);
          continue;
        }
        if (s.seen[f] >= 0 || (sam && s.radarOn && hear(s.x, s.z))) T.set(key, { key, x: s.x, z: s.z, r: sam ? THREAT_R.sam : THREAT_R.flak, t: w.t });
      }
    }
  }
  /** Mối đe dọa còn đáng tin và đang mở máy. */
  live(f: Side): Threat[] {
    const { w } = this;
    const L: Threat[] = [];
    for (const p of this.threats[f].values()) if (w.t - p.t < (p.key >= SHIP_KEY ? 14 : p.key >= STRUCT_KEY ? 999 : 55) && !this.dark(p.key)) L.push(p);
    return L;
  }
  seen(f: Side, age = 1.6): Flyer[] {
    const L: Flyer[] = [];
    for (const [e, t] of this.sky[f]) if (e.live && this.w.t - t < age) L.push(e);
    return L;
  }

  // ---------- một bệ ngắm và bắn ----------
  engage(g: Mount): Flyer | null {
    const { w } = this;
    const B = this.bat(g.key);
    const S = g.spec;
    if ((w.tick + g.key) % 3 === 0) {
      let m: Flyer | null = null;
      let mp = -1e9;
      const R = Math.max(S.gun, g.guided ? S.sam : 0);
      for (const e of this.seen(g.side, 1.2)) {
        const d = len(e.x - g.x, e.z - g.z);
        if (d > R || (e.kind === "nuke" && e.y > 90) || (e.kind === "orbital" && !(g.guided && S.sam))) continue;
        let p = -d * 0.55 + e.prize;
        if (B.tgt === e) p += 8;
        // chia nhau bắn: bệ khác đã ngắm thì bớt điểm
        for (const o of this.bats.values()) if (o !== B && o.tgt === e) p -= 9;
        if (p > mp) {
          mp = p;
          m = e;
        }
      }
      if (m !== B.tgt) B.lock = 0;
      B.tgt = m;
    }
    const e = B.tgt;
    if (!e || !e.live) {
      B.tgt = null;
      return null;
    }
    const d = len(e.x - g.x, e.z - g.z);
    const tx = e.x + (dsin(e.a) * e.v * d) / 300;
    const tz = e.z + (dcos(e.a) * e.v * d) / 300;
    const q = wrap(datan2(tx - g.x, tz - g.z) - g.ta);
    const up = datan2(e.y - g.y, Math.max(1, d));
    g.ta = B.ta = wrap(g.ta + clamp(q, -GUN_TURN.flak * DT, GUN_TURN.flak * DT));
    g.elev += clamp(up - g.elev, -GUN_TURN.flakRaise * DT, GUN_TURN.flakRaise * DT);
    if (Math.abs(q) > 0.18) return e;
    const h = e.y - this.floor(e.x, e.z);
    if (h < LOW_SKY && w.map.inside(e.x, e.z) && !w.map.clear(g.x, g.z, g.y - this.floor(g.x, g.z), e.x, e.z, Math.max(0.5, h), 13)) return e;
    if (++B.burst > FLAK_BURST.of) B.burst = 0;
    if (S.gun && e.kind !== "orbital" && d < S.gun && B.burst < FLAK_BURST.on) {
      const k = FLAK_VS[e.kind as keyof typeof FLAK_VS] ?? FLAK_VS.other;
      e.hurt(S.dps * (g.rate ?? 1) * DT * clamp(FLAK_FALL.base - d / (S.gun * FLAK_FALL.per), FLAK_FALL.min, 1) * k, g.side, g.key, "gun");
      if (w.tick % 2 === 0) w.ev.push({ k: "flak", id: g.key, x: g.x, z: g.z, y: g.y, tx: e.x + w.rand(-2, 2), tz: e.z + w.rand(-2, 2), r: e.y + w.rand(-2, 2), side: g.side });
    }
    B.lock += DT;
    if (S.sam && g.guided && g.still && d > SAM_FIRE.min && d < S.sam && B.lock > (e.kind === "heli" ? SAM_FIRE.lockHeli : SAM_FIRE.lock) && w.t > B.next) {
      B.n++;
      B.next = w.t + (B.n % S.salvo ? SAM_FIRE.gap : S.rest) / (g.rate ?? 1);
      const c = Math.max(0.5, up);
      const m = this.launch("sam", g.side, g.x, g.y, g.z, dsin(g.ta) * dcos(c), dsin(c), dcos(g.ta) * dcos(c), g.key);
      m.fly = e;
      this.threats[(1 - g.side) as Side].set(g.key, { key: g.key, x: g.x, z: g.z, r: S.sam > THREAT_R.bigOver ? THREAT_R.sam : THREAT_R.truck, t: w.t });
    }
    return e;
  }
  launch(kind: MissileKind, side: Side, x: number, y: number, z: number, dx: number, dy: number, dz: number, from = -1): Missile {
    const m = new Missile(++this.mid, kind, side, x, y, z, dx, dy, dz, from);
    this.missiles.push(m);
    this.w.ev.push({ k: "launch", id: m.id, kind, side, x, z, y });
    return m;
  }

  /** Xe SkyGuard: gọi từ antiair.ts mỗi nhịp. Trả về true khi đang bận ngắm. */
  truck(u: Unit): boolean {
    const { w } = this;
    const B = this.bat(u.id);
    const off = B.dark > w.t;
    const shy = u.bn.div.general === "Old Fox";
    // Old Fox tắt ra đa nằm im, chờ máy bay vào sát mới bật
    if (shy && !off && B.sprung < w.t && this.seen(u.side, 1.2).some((m) => dist(m, u) < RADAR_OFF.foxNear)) {
      B.sprung = w.t + RADAR_OFF.foxOn;
      w.say(u, "Chúng bay vào rồi. Bật ra đa, bắn!", 5);
    }
    if (!off && B.dark > 0) {
      B.dark = -1;
      if (!shy) w.say(u, "Bật lại ra đa!", 2);
    }
    if (w.t - u.bn.div.shelledAt < 0.6 && w.t - u.hitAt < 1 && !off && w.t > B.moveAt) {
      B.moveAt = w.t + RADAR_OFF.moveRest;
      this.shut(u, "Pháo tới! Tắt ra đa, dời trận địa!", RADAR_OFF.shelled);
      return true;
    }
    u.radar = !off && (!shy || B.sprung > w.t);
    if (off || (shy && !u.radar)) return false;
    const g: Mount = { key: u.id, side: u.side, x: u.x, z: u.z, y: w.map.y(u.x, u.z) + 3, spec: FLAK.truck, ta: u.ta, elev: u.elev, still: Math.abs(u.v) < MOVING.sam, guided: true };
    if (!this.engage(g)) return false;
    u.ta = g.ta;
    u.elev = g.elev;
    if (w.tick % 5 === 0) u.shotAt = w.t;
    return true;
  }
  shut(u: Unit, why: string, long: number): void {
    const { w } = this;
    const B = this.bat(u.id);
    u.radar = false;
    B.dark = w.t + long;
    B.tgt = null;
    w.say(u, why, 5, 3);
    const s = w.rng.next() * 6.283;
    for (let k = 0; k < 6; k++) {
      const x = clamp(u.x + dsin(s + k * 1.05) * 17, 6, w.map.w - 6);
      const z = clamp(u.z + dcos(s + k * 1.05) * 17, 6, w.map.h - 6);
      if (w.map.open(0, x, z)) {
        driveTo(w, u, x, z, { K: 1 });
        break;
      }
    }
    if (u.smoke > 0) {
      u.smoke--;
      w.putSmoke(u.x, u.z, SMOKE.aa);
    }
  }
  /** Vùng trời phe này đang che và đang quét, để vẽ lên bàn. Chỉ đọc: gọi bao nhiêu lần trận cũng không đổi. */
  cover(side: Side): { guns: { x: number; z: number; r: number }[]; radars: { x: number; z: number; r: number }[] } {
    const { w } = this;
    const guns: { x: number; z: number; r: number }[] = [];
    const radars = this.shipRadars.filter((r) => r.side === side).map(({ x, z, r }) => ({ x, z, r }));
    const off = (key: number): boolean => (this.bats.get(key)?.dark ?? -1) > w.t;
    for (const u of w.units) {
      if (u.side !== side || u.kind !== "aa" || !u.up || u.ride >= 0 || w.t < u.bn.routed || off(u.id)) continue;
      // đang chạy thì chỉ bắn được pháo, không phóng được tên lửa
      guns.push({ x: u.x, z: u.z, r: u.radar && Math.abs(u.v) < MOVING.sam ? FLAK.truck.sam : FLAK.truck.gun });
      if (u.radar) radars.push({ x: u.x, z: u.z, r: FLAK.truck.radar });
    }
    for (const s of w.structs) {
      if (s.side !== side || !working(w, s) || off(STRUCT_KEY + s.i)) continue;
      const base = s.kind === "port" || s.kind === "airbase" || s.kind === "hq";
      if (s.radarOn && (base || s.kind === "radar")) radars.push({ x: s.x, z: s.z, r: base ? FLAK.base.radar : RADAR_REACH });
      if (base || s.kind === "flak") guns.push({ x: s.x, z: s.z, r: base ? FLAK.base.gun : FLAK.flak.gun });
      else if (s.kind === "sam" && this.anyRadar(side, s.x, s.z)) guns.push({ x: s.x, z: s.z, r: FLAK.sam.sam });
    }
    for (const s of w.navy?.ships ?? []) if (s.side === side && s.hp > 0 && s.H.flak && s.deep < 0.5) guns.push({ x: s.x, z: s.z, r: Math.max(FLAK[s.H.flak].sam, FLAK[s.H.flak].gun) });
    return { guns, radars };
  }
  /** Tháp tên lửa, pháo phòng không, và súng sẵn có của cảng, sân bay, Tổng Hành Dinh. */
  towers(): void {
    const { w } = this;
    for (const s of w.structs) {
      const spec = s.kind === "sam" ? FLAK.sam : s.kind === "flak" ? FLAK.flak : s.kind === "port" || s.kind === "airbase" || s.kind === "hq" ? FLAK.base : null;
      if (!spec || s.side < 0 || !working(w, s) || w.peace.has(s.nation)) continue;
      const key = STRUCT_KEY + s.i;
      if (this.dark(key)) {
        s.target = -1;
        continue;
      }
      const y = w.map.ground(s.x, s.z) + 3;
      // tháp không tự có ra đa: cần một ra đa nào đó của ta đang nhìn thấy mục tiêu, tức là nó phải có trong bức tranh bầu trời
      const g: Mount = { key, side: s.side as Side, x: s.x, z: s.z, y, spec, ta: s.ta, elev: 0, still: true, guided: spec.sam > 0 && this.anyRadar(s.side as Side, s.x, s.z), rate: w.abilities.fire(s.side, s.x, s.z) };
      const e = this.engage(g);
      if (spec !== FLAK.base) s.ta = e ? g.ta : wrap(s.ta + 0.02);
      s.target = e ? 1 : -1;
    }
  }
  private anyRadar(side: Side, x: number, z: number): boolean {
    const { w } = this;
    for (const s of w.structs) {
      if (s.side !== side || !s.radarOn || !working(w, s) || this.dark(STRUCT_KEY + s.i)) continue;
      const r = s.kind === "radar" ? RADAR_REACH : s.kind === "port" || s.kind === "airbase" || s.kind === "hq" ? FLAK.base.radar : 0;
      if (r && len(s.x - x, s.z - z) < r) return true;
    }
    return this.shipRadars.some((r) => r.side === side && len(r.x - x, r.z - z) < r.r);
  }

  // ---------- tên lửa bay: ngoặt có hạn ----------
  fly(): void {
    const { w } = this;
    for (const m of this.missiles) {
      if (m.dead) continue;
      m.px = m.x;
      m.py = m.y;
      m.pz = m.z;
      if (m.delay > 0) {
        m.delay -= DT;
        continue;
      }
      m.t += DT;
      this.step(m);
    }
    if (w.tick % 5 === 0) this.missiles = this.missiles.filter((m) => !m.dead);
  }
  private step(m: Missile): void {
    const { w } = this;
    const S = MISSILES[m.kind];
    let p: { x: number; y: number; z: number } | null = null;
    if (m.fly) {
      const e = m.fly;
      if (!e.live) m.fly = null;
      else {
        p = e;
        const h = e.y - this.floor(e.x, e.z);
        // trực thăng lặn sau đồi thì tên lửa đất đối không mất dấu
        if (m.kind === "sam" && h < 6 && w.map.inside(m.x0, m.z0) && w.map.inside(e.x, e.z) && !w.map.clear(m.x0, m.z0, 3.2, e.x, e.z, Math.max(0.5, h), 10)) {
          m.fly = null;
          m.aim = { x: e.x, y: e.y - 2, z: e.z };
        }
      }
    }
    const G = m.aim;
    if (!m.fly && G) {
      const ship = G.ship !== undefined ? w.navy?.ships[G.ship] : undefined;
      if (ship && ship.hp > 0) {
        G.x = ship.x;
        G.z = ship.z;
        G.y = 1.8;
      }
      if (m.kind === "arm") {
        if (G.unit !== undefined) {
          const u = w.units[G.unit];
          if (u.radar && u.hp > 0) {
            G.x = u.x;
            G.z = u.z;
          }
          if (!m.told && m.t > 0.35 && u.hp > 0) {
            m.told = true;
            if (u.radar) this.shut(u, "Tên lửa chống ra đa! Tắt máy, chạy!", RADAR_OFF.car);
          }
        } else if (G.struct !== undefined && !m.told && m.t > 0.4) {
          m.told = true;
          this.bat(STRUCT_KEY + G.struct).dark = w.t + RADAR_OFF.struct;
        }
      } else if (m.kind === "agm" && G.unit !== undefined) {
        const u = w.units[G.unit];
        if (u.hp <= 0 || (w.tick % 2 === 0 && w.map.inside(m.x, m.z) && !w.sees(m.x, m.z, Math.max(1.2, m.y - this.floor(m.x, m.z)), u.x, u.z, 1.7, 14))) {
          G.unit = undefined;
          G.y = this.floor(u.x, u.z);
          G.x = u.x + w.rand(-WARHEAD.agm.lost, WARHEAD.agm.lost);
          G.z = u.z + w.rand(-WARHEAD.agm.lost, WARHEAD.agm.lost);
        } else {
          G.x = u.x;
          G.z = u.z;
          G.y = w.map.y(u.x, u.z) + 1.3;
        }
      }
      p = G;
    }
    let aimY = p ? p.y : 0;
    if (p && skims(m.kind)) {
      // bay bám đất, tới gần thì bổ xuống
      const d = len(p.x - m.x, p.z - m.z);
      const k = clamp(d / 40, 0, 1);
      const ahead = this.floor(m.x + m.dx * 14, m.z + m.dz * 14);
      aimY = d < 26 ? p.y : m.y + (Math.max(this.floor(m.x, m.z), ahead) + 7.5 - m.y) * 2 * k;
    }
    if (p) {
      let x = p.x - m.x;
      let y = aimY - m.y;
      let z = p.z - m.z;
      if (skims(m.kind) && len(x, z) > 26) y = clamp(y, -9, 9) * (len(x, z) / 40);
      const l = Math.sqrt(x * x + y * y + z * z) || 1;
      x /= l;
      y /= l;
      z /= l;
      const c = clamp(x * m.dx + y * m.dy + z * m.dz, -1, 1);
      const a = S.turn * DT;
      if (c >= dcos(a)) {
        m.dx = x;
        m.dy = y;
        m.dz = z;
      } else {
        let qx = x - m.dx * c;
        let qy = y - m.dy * c;
        let qz = z - m.dz * c;
        const q = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1;
        qx /= q;
        qy /= q;
        qz /= q;
        const C = dcos(a);
        const N = dsin(a);
        m.dx = m.dx * C + qx * N;
        m.dy = m.dy * C + qy * N;
        m.dz = m.dz * C + qz * N;
      }
    }
    if (m.climb && m.t > 3) {
      m.dead = true;
      return;
    }
    const v = S.v * Math.min(1, 0.4 + m.t * (skims(m.kind) ? 0.8 : 3)) * DT;
    if (p) {
      const tx = p.x - m.x;
      const ty = p.y - m.y;
      const tz = p.z - m.z;
      const u = clamp(tx * m.dx + ty * m.dy + tz * m.dz, 0, v);
      const ex = m.x + m.dx * u - p.x;
      const ey = m.y + m.dy * u - p.y;
      const ez = m.z + m.dz * u - p.z;
      if (Math.sqrt(ex * ex + ey * ey + ez * ez) < (skims(m.kind) || falls(m.kind) ? MISSILE_TOUCH.low : m.kind === "arm" ? MISSILE_TOUCH.arm : MISSILE_TOUCH.other)) {
        m.x = p.x;
        m.y = p.y;
        m.z = p.z;
        this.strike(m);
        return;
      }
    }
    m.x += m.dx * v;
    m.y += m.dy * v;
    m.z += m.dz * v;
    if (m.y < this.floor(m.x, m.z) + 0.3) {
      if (skims(m.kind) && p && len(p.x - m.x, p.z - m.z) > 6) {
        m.y = this.floor(m.x, m.z) + 1.5;
        m.dy = Math.max(m.dy, 0.25);
        return;
      }
      this.strike(m, true);
      return;
    }
    if (m.t > S.burn) {
      m.dead = true;
      w.ev.push({ k: "airburst", x: m.x, z: m.z, y: m.y, n: 0 });
    }
  }
  private strike(m: Missile, ground = false): void {
    const { w } = this;
    m.dead = true;
    if (m.fly && !ground) {
      w.ev.push({ k: "airburst", x: m.x, z: m.z, y: m.y, n: 1 });
      m.fly.hurt(MISSILES[m.kind].dmg ?? 0, m.side, m.from, m.kind);
      return;
    }
    if (m.kind === "aam" || m.kind === "sam" || !w.map.inside(m.x, m.z, 0)) {
      w.ev.push({ k: "airburst", x: m.x, z: m.z, y: m.y, n: 0 });
      return;
    }
    if (m.kind === "nuke") {
      w.nukes.explode(m);
      return;
    }
    if (m.kind === "orbital") {
      w.orbital.explode(m);
      return;
    }
    if (m.aim?.ship !== undefined && skims(m.kind)) {
      w.navy?.hitBy(m.aim.ship, m.dmg || WARHEAD.stray.ship, m.side);
      return;
    }
    if (skims(m.kind) && w.navy && w.navy.sea.at(m.x, m.z) > 0) {
      w.ev.push({ k: "plume", x: m.x, z: m.z, n: 2 });
      return;
    }
    if (m.kind === "swarm") {
      w.ev.push({ k: "boom", x: m.x, z: m.z, n: 1 });
      explode(w, m.x, m.z, WARHEAD.swarm.r, WARHEAD.swarm.men, null, WARHEAD.swarm.cars);
      return;
    }
    if (m.kind === "cruise") {
      w.ev.push({ k: "boom", x: m.x, z: m.z, n: 3, kind: "bomb" });
      explode(w, m.x, m.z, WARHEAD.cruise.r, WARHEAD.cruise.men, null, WARHEAD.cruise.cars, 1);
      w.map.crater(m.x, m.z, WARHEAD.cruise.hole, WARHEAD.cruise.deep, true);
      w.ev.push({ k: "crater", x: m.x, z: m.z, r: WARHEAD.cruise.hole, ok: true });
      return;
    }
    if (m.kind === "agm" && m.aim?.unit !== undefined) {
      const u = w.units[m.aim.unit];
      const c = dcos(datan2(m.x0 - u.x, m.z0 - u.z) - u.a);
      const face = c > HIT_FACE.front ? "front" : c < HIT_FACE.rear ? "rear" : "side";
      w.ev.push({ k: "hit", id: u.id, x: u.x, z: u.z, kind: face, side: m.side });
      hurtVehicle(w, u, WARHEAD.agm[face], null, face);
      return;
    }
    w.ev.push({ k: "boom", x: m.x, z: m.z, n: 1 });
    const E = m.kind === "arm" ? WARHEAD.arm : WARHEAD.stray;
    explode(w, m.x, m.z, E.r, E.men, null, E.cars);
  }
}
export type { P2 };
