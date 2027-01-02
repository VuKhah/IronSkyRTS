/**
 * HẢI QUÂN. Từng tàu tự lái bằng cách thử trước nhiều cách bẻ lái trong đầu rồi chọn cách ít nguy hiểm nhất: lách ngư lôi, tránh bờ,
 * tránh nhau, quay mạn cho đủ pháo đều ra từ một phép chấm điểm. Tàu chỉ biết những gì phe mình đã thấy hoặc nghe được.
 * Đô đốc nghĩ cho cả hạm đội ở admiral.ts, đổ bộ ở landing.ts.
 */
import { BOUNTY } from "../content/economy";
import { GENERALS, TALENT } from "../content/generals";
import { AIR_NET, BIG_HULL, DOUBT, FIRE_ORDER, type HullId, HULLS, type HullSpec, RADAR_WAVE, SHIP_DRIVE, SHIP_FIX, SHIP_HURT, SHIP_K, SHIP_NAMES, SHIP_SPOT, SHIP_TAGS, SUB_DIVE } from "../content/ships";
import { SEA_EYE, STRUCTS } from "../content/structures";
import { COAST_SHELL, EXPLOSION, FLAK, GUN_TURN, GUN_VS_TORP, LUCK, NAVAL_AIM, NAVAL_SHELL, NAVAL_SPREAD, SHIP_DECOY, SHIP_WAVE, TORP, TORP_DECOY, WARHEAD } from "../content/weapons";
import { thinkFleet, thinkSub } from "./admiral";
import { hurtStruct, working } from "./bases";
import { explode } from "./combat";
import { shield } from "./effects";
import { clamp, datan2, dcos, dexp, dist, dsin, headingTo, len, type P2, PI, wrap } from "./fmath";
import { SHIP_KEY } from "./flak";
import { Landing } from "./landing";
import type { Pt } from "./mapdef";
import { Sea } from "./sea";
import type { Division, Nation, Side } from "./types";
import { DT, type World } from "./world";

export interface Barrel {
  /** hướng so với mũi tàu */
  a: number;
  pa: number;
  dead: boolean;
  load: number;
}
export type ShipAct = "go" | "attack" | "fire" | "stop" | "port";
export interface Ship {
  id: number;
  side: Side;
  nation: Nation;
  kind: HullId;
  H: HullSpec;
  name: string;
  fleet: number;
  x: number;
  z: number;
  a: number;
  px: number;
  pz: number;
  pa: number;
  v: number;
  /** bánh lái -1..1, ga -1..1 */
  rud: number;
  thr: number;
  hp: number;
  hp0: number;
  /** máy còn khỏe bao nhiêu 0..1; bánh lái kẹt tới lúc nào */
  engine: number;
  jam: number;
  tur: Barrel[];
  shots: number;
  volleyAt: number;
  beatAt: number;
  torps: number;
  tubeAt: number;
  /** đã được lệnh phóng ngư lôi vào ai hoặc vào đâu */
  torpAt: { id: number; x: number; z: number; until: number } | null;
  waves: number;
  waveAt: number;
  /** đợt rẻ đã bay, chờ đúng lúc phóng quả nặng */
  second: { id: number; x: number; z: number; at: number } | null;
  pods: number;
  podAt: number;
  lures: number;
  lureAt: number;
  fire: number;
  flood: number;
  list: number;
  plist: number;
  /** 0 nổi, 1 lặn hẳn */
  deep: number;
  under: boolean;
  /** vừa phóng ngư lôi: lộ tới lúc này */
  loud: number;
  hitAt: number;
  shotAt: number;
  /** chìm lúc nào, kiểu gì */
  sunkAt: number;
  sink: "" | "break" | "blow" | "roll";
  gone: boolean;
  /** phe kia thấy lần cuối */
  seen: [number, number];
  path: Pt[];
  pathAt: number;
  dest: P2 | null;
  /** ý muốn khi lái */
  want: { thr: number; pass: boolean; broad: number; foe: number };
  pick: [number, number, number];
  pickAt: number;
  stuck: number;
  backUntil: number;
  dodgeAt: number;
  dodged: number;
  /** đang bắn tàu nào, chỗ nào */
  target: number;
  zone: Zone | null;
  land: { x: number; z: number; struct: number } | null;
  own: { act: ShipAct; x: number; z: number; ship: number; until: number } | null;
  /** tàu ngầm đang làm gì */
  mood: "go" | "lurk" | "flee" | "load";
  moodAt: number;
  spot: P2 | null;
  kills: number;
  /** không ai chìm được nó (kịch bản), không ai lái nó */
  keep: boolean;
}
export type FleetAct = "go" | "attack" | "guard" | "port" | "netAir" | "hunt" | "fire";
export interface Fleet {
  id: number;
  side: Side;
  nation: Nation;
  general: string;
  name: string;
  dead: boolean;
  ships: number[];
  order: { act: FleetAct; x: number; z: number; ship: number; t: number };
  plan: { k: "line" | "fork" | "back" | "chase"; foe: number; t0: number; s: number; phase: number; a: number; left: number[] } | null;
  /** tàu chỉ huy */
  flag: number;
  c: P2;
  /** đang làm gì, để hiện trong bảng */
  doing: string;
  /** chỉnh tầm chung của cả đội */
  sol: { id: number; n: number; k: number; dn: number; dx: number; wait: number };
  sayAt: number;
  torpAt: number;
  /** không tự bỏ chạy (kịch bản giữ) */
  brave: boolean;
  lostAny: number;
}
export interface Contact {
  id: number;
  x: number;
  z: number;
  a: number;
  v: number;
  t: number;
  hp: number;
  kind: HullId;
}
/** Vùng nghi vấn: có địch quanh đây mà chưa thấy. */
export interface Zone {
  id: number;
  side: Side;
  src: "lost" | "torp" | "sub" | "order";
  x: number;
  z: number;
  r: number;
  rMax: number;
  t0: number;
  until: number;
  who: number;
  shots: number;
  tx: number;
  tz: number;
  probed: boolean;
}
export interface SeaShell {
  id: number;
  side: Side;
  from: number;
  x0: number;
  z0: number;
  y0: number;
  x: number;
  z: number;
  t: number;
  fly: number;
  dmg: number;
  big: boolean;
  hx: number;
  hz: number;
}
export interface Torp {
  id: number;
  salvo: number;
  side: Side;
  from: number;
  x: number;
  z: number;
  px: number;
  pz: number;
  a: number;
  a0: number;
  pa: number;
  /** âm: còn trong ống; tới 0 thì rời mạn */
  t: number;
  run: number;
  foe: number;
  lure: Lure | null;
  heard: boolean;
  told: boolean;
  hp: number;
  k: number;
}
export interface Lure {
  x: number;
  z: number;
  side: Side;
  until: number;
}
export interface AddShip {
  side: Side;
  nation?: Nation;
  kind: HullId;
  x: number;
  z: number;
  a?: number;
  name?: string;
  fleet?: number;
  hp?: number;
}

const HULL3 = [-0.85, 0, 1] as const;
const HULL2 = [-0.8, 0, 0.95] as const;

export class Navy {
  readonly ships: Ship[] = [];
  readonly fleets: Fleet[] = [];
  readonly sea: Sea;
  readonly landing: Landing;
  readonly known: [Map<number, Contact>, Map<number, Contact>] = [new Map(), new Map()];
  zones: Zone[] = [];
  shells: SeaShell[] = [];
  torps: Torp[] = [];
  lures: Lure[] = [];
  private nid = 0;
  private readonly named = new Map<number, number>();
  private readonly told = new Map<string, number>();

  constructor(readonly w: World) {
    this.sea = new Sea(w.map);
    this.landing = new Landing(w, this);
  }

  // ---------- dựng ----------
  addFleet(o: { side: Side; nation?: Nation; name: string; general: string; ships: HullId[]; x: number; z: number; a?: number; act?: FleetAct; names?: string[]; brave?: boolean }): Fleet {
    const f: Fleet = {
      id: this.fleets.length, side: o.side, nation: o.nation ?? o.side, general: o.general, name: o.name, dead: false, ships: [], order: { act: o.act ?? "guard", x: o.x, z: o.z, ship: -1, t: this.w.t },
      plan: null, flag: -1, c: { x: o.x, z: o.z }, doing: "", sol: { id: -1, n: 0, k: 1, dn: 0, dx: 0, wait: 0 }, sayAt: -99, torpAt: 0, brave: !!o.brave, lostAny: -99
    };
    this.fleets.push(f);
    const a = o.a ?? (o.side ? -1.5707963 : 1.5707963);
    o.ships.forEach((kind, i) => {
      const s = this.slot(i);
      const q = this.sea.snap(o.x + dsin(a) * s.z + dcos(a) * s.x, o.z + dcos(a) * s.z - dsin(a) * s.x, HULLS[kind].B + 7) ?? { x: o.x, z: o.z };
      this.addShip({ side: f.side, nation: f.nation, kind, x: q.x, z: q.z, a, fleet: f.id, name: o.names?.[i] });
    });
    return f;
  }
  addShip(o: AddShip): Ship {
    const H = HULLS[o.kind];
    const nation = o.nation ?? o.side;
    const L = SHIP_NAMES[nation] ?? SHIP_NAMES[3];
    let n = this.named.get(nation) ?? 0;
    // không đặt trùng tên với tàu đang có
    for (let k = 0; k < L.length && this.ships.some((q) => q.name === L[n % L.length]); k++) n++;
    if (!o.name) this.named.set(nation, n + 1);
    const a = o.a ?? 0;
    const hp0 = o.hp ?? H.hp;
    const s: Ship = {
      id: this.ships.length, side: o.side, nation, kind: o.kind, H, name: o.name ?? L[n % L.length], fleet: o.fleet ?? -1, x: o.x, z: o.z, a, px: o.x, pz: o.z, pa: a, v: 0, rud: 0, thr: 0, hp: hp0, hp0, engine: 1, jam: -1,
      tur: H.guns.map((g) => ({ a: g.a, pa: g.a, dead: false, load: 1 + this.w.rng.next() })), shots: 0, volleyAt: 0, beatAt: 0, torps: H.torps, tubeAt: 0, torpAt: null, waves: H.waves, waveAt: 6, second: null, pods: H.pods, podAt: 0,
      lures: H.lures, lureAt: 0, fire: 0, flood: 0, list: 0, plist: 0, deep: H.dives ? 1 : 0, under: !!H.dives, loud: -9, hitAt: -99, shotAt: -99, sunkAt: -1, sink: "", gone: false, seen: [o.side === 0 ? 0 : -999, o.side === 1 ? 0 : -999],
      path: [], pathAt: -99, dest: null, want: { thr: 1, pass: false, broad: 0, foe: -1 }, pick: [0, 0, 0], pickAt: -9, stuck: 0, backUntil: -1, dodgeAt: -99, dodged: 0, target: -1, zone: null, land: null, own: null, mood: "go", moodAt: 0, spot: null, kills: 0, keep: false
    };
    this.ships.push(s);
    const f = this.fleets[s.fleet];
    if (f) {
      f.ships.push(s.id);
      if (f.flag < 0 || (HULLS[o.kind].worth > this.ships[f.flag].H.worth && !H.meek)) f.flag = s.id;
    }
    return s;
  }
  /** Chỗ của tàu thứ i trong đội hình, so với tàu chỉ huy: x sang phải, z về trước. */
  slot(i: number): P2 {
    const T: Pt[] = [[0, 0], [-46, -26], [46, -26], [0, -60], [-50, -84], [50, -84], [0, -118], [-46, -140], [46, -140]];
    const p = T[i % T.length];
    return { x: p[0], z: p[1] - Math.floor(i / T.length) * 150 };
  }
  team(f: Fleet): Ship[] {
    return f.ships.map((i) => this.ships[i]).filter((s) => s.hp > 0 && !s.gone);
  }
  remove(s: Ship): void {
    s.gone = true;
    s.hp = 0;
    this.known[0].delete(s.id);
    this.known[1].delete(s.id);
  }
  say(s: Ship | null | undefined, text: string, pri = 3, gap = 8): void {
    if (!s) return;
    const { w } = this;
    const key = s.side + text;
    if (w.t < (this.told.get(key) ?? -99) + gap) return;
    this.told.set(key, w.t);
    w.ev.push({ k: "shipsay", id: s.id, side: s.side, text, pri, x: s.x, z: s.z });
  }
  tell(f: Fleet, text: string, pri = 5): void {
    const c = this.ships[f.flag] ?? f.c;
    this.w.ev.push({ k: "admiral", id: f.id, side: f.side, text, pri, x: c.x, z: c.z, who: f.general });
  }

  // ---------- mắt và tai ----------
  /** Đường nhìn trên biển: bị đất cao chắn. Nước rộng thì nhảy bước dài nên rất rẻ. skip: bỏ qua đất sát hai đầu. */
  los(a: P2, b: P2, skip = 0, high = 3.5): boolean {
    const L = dist(a, b);
    if (L < 4) return true;
    const dx = (b.x - a.x) / L;
    const dz = (b.z - a.z) / L;
    const { map } = this.w;
    for (let s = 0; s < L; ) {
      const x = a.x + dx * s;
      const z = a.z + dz * s;
      const d = this.sea.at(x, z);
      if (d > 2) s += d * 0.95;
      else {
        if (s > skip && L - s > skip && map.ground(x, z) > high) return false;
        s += 3;
      }
    }
    return true;
  }
  /** Có đường nước không (cho ngư lôi, cho sonar). */
  wet(a: P2, b: P2): boolean {
    const L = dist(a, b);
    for (let s = 6; s < L - 4; ) {
      const d = this.sea.at(a.x + ((b.x - a.x) * s) / L, a.z + ((b.z - a.z) * s) / L);
      if (d <= 0) return false;
      s += Math.max(2, d * 0.95);
    }
    return true;
  }
  get radarK(): number {
    return RADAR_WAVE[this.w.sky.wave];
  }
  private seenBy(f: Side, e: Ship): boolean {
    const { w } = this;
    const loud = w.t < e.loud;
    if (e.deep > 0.5) {
      if (!loud && Math.abs(e.v) < SHIP_SPOT.silent) return false;
      for (const s of this.ships) if (s.side === f && s.hp > 0 && s.H.sonar > 0 && dist(s, e) < s.H.sonar * (loud ? SHIP_SPOT.loud : s.H.dives ? SHIP_SPOT.subEar : 1) && this.wet(s, e)) return true;
      return false;
    }
    const k = this.radarK;
    const fired = w.t - e.shotAt < 2 ? SHIP_SPOT.fired : 1;
    for (const s of this.ships) if (s.side === f && s.hp > 0 && dist(s, e) < s.H.radar * k * fired * (s.deep > 0.5 ? SHIP_SPOT.dived : 1) && this.los(s, e)) return true;
    for (const q of w.eyes) if (q.side === f && q.until > w.t && len(q.x - e.x, q.z - e.z) < q.r + 10) return true;
    for (const p of w.air.planes) if (p.side === f && p.live && len(p.x - e.x, p.z - e.z) < SHIP_SPOT.plane * k) return true;
    for (const q of w.structs) {
      if (q.side !== f || q.hp <= 0 || !working(w, q)) continue;
      const r = SEA_EYE[q.kind] ?? 0;
      if (r && dist(q, e) < r * k && this.los(q, e, 30, 8)) return true;
    }
    for (const u of w.near(f, e.x, e.z, SHIP_SPOT.shore * w.sightK)) if (u.id % 4 === 0 && this.los(u, e, 16)) return true;
    return false;
  }
  private look(): void {
    const { w } = this;
    for (const f of [0, 1] as const) {
      const B = this.known[f];
      for (const e of this.ships) {
        if (e.side === f) continue;
        if (e.hp <= 0) {
          B.delete(e.id);
          continue;
        }
        const old = B.get(e.id);
        if (this.seenBy(f, e)) {
          if (!old || w.t - old.t > 14) {
            const m = this.nearest(f, e);
            if (m && !w.peace.has(e.nation)) this.say(m, e.deep > 0.5 ? `Sonar bắt được tàu ngầm, ${bearing(m, e)}!` : e.kind === "carrier" ? `Thấy tàu sân bay ${e.name}!` : `Tàu địch, ${bearing(m, e)}!`, e.deep > 0.5 || e.kind === "carrier" ? 6 : 4, 9);
            w.ev.push({ k: "contact", id: e.id, side: f, x: e.x, z: e.z, kind: e.kind });
          }
          this.note(f, e);
          e.seen[f] = w.t;
          for (const z of this.zones) if (z.side === f && z.src !== "order" && dist(z, e) < z.r + 20) z.until = 0;
        } else if (old && w.t - old.t > 1.5 && w.t - old.t < 2.2) this.lose(f, old, e);
      }
    }
  }
  note(f: Side, e: Ship): void {
    this.known[f].set(e.id, { id: e.id, x: e.x, z: e.z, a: e.a, v: e.v, t: this.w.t, hp: e.hp, kind: e.kind });
  }
  nearest(f: Side, p: P2): Ship | null {
    let b: Ship | null = null;
    let m = 1e9;
    for (const s of this.ships) {
      if (s.side !== f || s.hp <= 0) continue;
      const d = dist(s, p);
      if (d < m) {
        m = d;
        b = s;
      }
    }
    return b;
  }
  /** Tàu địch đã thấy trong vòng `age` giây. */
  foes(f: Side, age = 2, subs = false): Contact[] {
    const { w } = this;
    const L: Contact[] = [];
    for (const c of this.known[f].values()) {
      const e = this.ships[c.id];
      if (w.t - c.t > age || e.hp <= 0 || w.peace.has(e.nation) || w.peace.has(f === 0 ? 0 : 1)) continue;
      if ((e.deep > 0.5) !== subs) continue;
      L.push(c);
    }
    return L;
  }
  /** Mất dấu: khoanh chỗ nó có thể đang ở, vùng trôi theo hướng nó đang chạy. */
  private lose(f: Side, c: Contact, e: Ship): void {
    if (this.w.peace.has(e.nation)) return;
    const sub = e.deep > 0.5;
    this.doubt(f, sub ? "sub" : "lost", c.x + dsin(c.a) * c.v * 3, c.z + dcos(c.a) * c.v * 3, sub ? DOUBT.sub.r : DOUBT.ship.r, sub ? DOUBT.sub.max : DOUBT.ship.max, c.id, dsin(c.a) * c.v * (sub ? 0.1 : 0.6), dcos(c.a) * c.v * (sub ? 0.1 : 0.6));
    const m = this.nearest(f, c);
    if (m && dist(m, c) < 320) this.say(m, sub ? "Nó tắt máy rồi. Vẫn còn quanh đây." : `Mất dấu ${e.name}. Khoanh vùng đó lại!`, 3, 14);
  }
  doubt(f: Side, src: Zone["src"], x: number, z: number, r: number, rMax: number, who = -1, tx = 0, tz = 0): Zone | null {
    const { w } = this;
    const q = this.sea.snap(clamp(x, 16, w.map.w - 16), clamp(z, 16, w.map.h - 16), 4);
    if (!q) return null;
    if (src !== "order" && this.zones.some((v) => v.side === f && (dist(v, q) < 60 || (v.src === src && v.who === who && who >= 0)))) return null;
    const v: Zone = { id: ++this.nid, side: f, src, x: q.x, z: q.z, r, rMax, t0: w.t, until: w.t + (src === "order" ? FIRE_ORDER : src === "sub" ? DOUBT.time.sub : DOUBT.time.other), who, shots: 0, tx, tz, probed: false };
    this.zones.push(v);
    w.ev.push({ k: "doubt", id: v.id, side: f, x: v.x, z: v.z, r });
    return v;
  }
  private drift(): void {
    const { w } = this;
    for (const v of this.zones) {
      if (v.src === "order") continue;
      v.r = Math.min(v.rMax, v.r + (v.src === "torp" ? DOUBT.grow.torp : DOUBT.grow.other));
      if (v.src === "lost" && w.t - v.t0 < DOUBT.drift && this.sea.at(v.x + v.tx, v.z + v.tz) > 6) {
        v.x += v.tx;
        v.z += v.tz;
      }
    }
    this.zones = this.zones.filter((v) => v.until > w.t);
  }
  /** Nghe thấy ngư lôi: báo động, rồi lần ngược vệt chạy tới chỗ kẻ bắn. */
  private hear(): void {
    const { w } = this;
    for (const t of this.torps) {
      if (t.t < 0) continue;
      const f = (1 - t.side) as Side;
      const s = this.ships.find((q) => q.side === f && q.hp > 0 && q.H.sonar > 0 && dist(q, t) < q.H.sonar * SHIP_SPOT.torpEar && this.wet(q, t));
      t.heard = !!s;
      if (!s || t.told) continue;
      const L = this.torps.filter((q) => q.salvo === t.salvo);
      for (const q of L) q.told = true;
      this.say(s, `Ngư lôi! ${["", "", "Hai vệt, ", "Ba vệt, "][L.length] ?? "Nhiều vệt, "}${bearing(s, t)}!`, 6, 4);
      w.ev.push({ k: "torpheard", id: s.id, side: f, x: t.x, z: t.z });
      const e = this.ships[t.from];
      if (w.t - (this.known[f].get(e.id)?.t ?? -99) < 4) continue;
      // hai vệt trở lên thì các đường cắt nhau ngay chỗ phóng; một vệt thì chỉ biết hướng
      const back = L.length > 1 ? t.run : t.run + w.rand(-40, 60);
      const j = L.length > 1 ? 10 : 24;
      this.doubt(f, "torp", t.x - dsin(t.a0) * back + w.rand(-j, j), t.z - dcos(t.a0) * back + w.rand(-j, j), L.length > 1 ? DOUBT.torpMany.r : DOUBT.torpOne.r, L.length > 1 ? DOUBT.torpMany.max : DOUBT.torpOne.max, e.id);
    }
  }
  /** Ai làm chủ vùng nước này: chỉ tính tàu chiến nổi đang có mặt. */
  control(q: P2, r: number): "none" | "both" | Side {
    const n = [0, 0];
    for (const s of this.ships) if (s.hp > 0 && !s.H.meek && s.deep < 0.5 && dist(s, q) < r && !this.w.peace.has(s.nation)) n[s.side]++;
    return n[0] && n[1] ? "both" : n[0] ? 0 : n[1] ? 1 : "none";
  }

  // ---------- lái ----------
  private move(q: { x: number; z: number; a: number; v: number; rud: number }, H: HullSpec, rud: number, thr: number, engine: number, dt: number): void {
    q.rud += clamp(rud - q.rud, -SHIP_DRIVE.rudder * dt, SHIP_DRIVE.rudder * dt);
    const vm = H.speed * thr * (thr < 0 ? SHIP_DRIVE.reverse : 1) * (1 - SHIP_DRIVE.turnLoss * Math.abs(q.rud)) * engine;
    q.v += clamp(vm - q.v, -(q.v > 0 ? H.brake : H.acc) * dt, (q.v < 0 ? H.brake : H.acc) * dt);
    q.a += q.rud * H.turn * clamp(q.v / (H.speed * SHIP_DRIVE.steer), -0.6, 1) * dt;
    q.x += dsin(q.a) * q.v * dt;
    q.z += dcos(q.a) * q.v * dt;
  }
  /** Đặt đích. Đích xê dịch ít thì giữ đường cũ. */
  steer(s: Ship, x: number, z: number, o: { thr?: number; pass?: boolean; broad?: number; foe?: number; dread?: (x: number, z: number) => number } = {}): void {
    const { w } = this;
    s.want = { thr: o.thr ?? 1, pass: !!o.pass, broad: o.broad ?? 0, foe: o.foe ?? -1 };
    const p = this.sea.ok(x, z, s.H.B + 7) ? { x, z } : this.sea.snap(x, z, s.H.B + 7);
    if (!p) return;
    if (s.dest && s.path.length && dist(s.dest, p) < 12 && w.t - s.pathAt < 12) {
      s.dest = p;
      if (s.path.length === 1) s.path[0] = [p.x, p.z];
      return;
    }
    s.dest = p;
    s.path = this.sea.path(s, p, s.H.B + 6, o.dread) ?? [];
    s.pathAt = w.t;
  }
  halt(s: Ship): void {
    s.path = [];
    s.dest = null;
    s.want = { thr: 0, pass: false, broad: 0, foe: -1 };
  }
  private threats(s: Ship): Torp[] {
    const L = this.torps.filter((t) => t.side !== s.side && t.heard && !t.lure && (t.t >= 0) && dist(t, s) < 205 && (dist(t, s) < 44 || dcos(headingTo(t, s) - t.a) > 0.55));
    return L.sort((a, b) => dist(a, s) - dist(b, s) || a.id - b.id).slice(0, 5);
  }
  private helm(s: Ship): void {
    const { w, sea } = this;
    const { H } = s;
    const D = this.threats(s);
    const alarm = D.length > 0;
    const Tk = alarm ? 12 : 9.6;
    const dt = alarm ? 0.65 : 0.8;
    const n = Math.round(Tk / dt);
    while (s.path.length > 1 && len(s.x - s.path[0][0], s.z - s.path[0][1]) < H.L + 16) s.path.shift();
    const m = s.path.length ? { x: s.path[0][0], z: s.path[0][1] } : null;
    const last = s.path.length === 1;
    const dm = m ? dist(s, m) : 0;
    const off = m ? Math.abs(wrap(headingTo(s, m) - s.a)) : 0;
    // chỗ cần tới nằm ngay sau lái thì lùi, không vòng
    const reverse = !!m && last && !s.want.pass && off > 2.15 && dm < 62;
    let thr0 = m ? s.want.thr * (last && !s.want.pass ? (dm < 9 ? 0 : clamp(dm / (H.L * 2.4), 0.22, 1)) : 1) : 0;
    if (reverse) thr0 *= -1;
    if (!m && !alarm) {
      s.pick = [0, 0, 0];
      s.pickAt = w.t;
      return;
    }
    const near = this.ships.filter((o) => o !== s && (o.hp > 0 || w.t - o.sunkAt < 9) && !o.gone && o.under === s.under && dist(o, s) < H.L + o.H.L + 70);
    const C: [number, number, number][] = [];
    if (alarm) {
      for (const r1 of [-1, -0.45, 0, 0.45, 1]) for (const r2 of r1 === 0 ? [0, 1, -1] : [r1, 0, r1 > 0 ? -1 : 1]) {
        C.push([r1, r2, 1]);
        if (r1 === 0 || r2 === r1) C.push([r1, r2, 0]);
      }
      for (const r of [-1, 0, 1]) C.push([r, r, -1]);
    } else for (const r of [-1, -0.55, -0.22, 0, 0.22, 0.55, 1]) C.push([r, Math.abs(r) > 0.5 ? r * 0.35 : r * 0.5, thr0]);
    if (!alarm && !reverse && (s.stuck > 1.5 || s.backUntil > w.t)) for (const r of [-1, 0, 1]) C.push([r, r, -0.8]);
    const foe = s.want.foe >= 0 ? this.ships[s.want.foe] : null;
    let best = 1e18;
    let pick = C[0];
    let hits = 0;
    let gap = 1e9;
    for (const c of C) {
      const [r1, r2, g] = c;
      const q = { x: s.x, z: s.z, a: s.a, v: s.v, rud: s.rud };
      let J = Math.abs(r1 - s.pick[0]) * 5 + Math.abs(r1) * 2;
      if (g < 0 && !reverse && s.pick[2] >= 0) J += alarm ? 10 : 26;
      if (s.backUntil > w.t && g >= 0) J += 70;
      const T = D.map((t) => ({ x: t.x, z: t.z, a: t.a, m: 1e9, at: 0, left: TORP.run - t.run }));
      let first = 1e9;
      for (let i = 1; i <= n && J < best; i++) {
        this.move(q, H, w.t < s.jam ? s.rud : i * dt < 3.8 ? r1 : r2, g, s.engine, dt);
        const S = dsin(q.a);
        const K = dcos(q.a);
        let c0 = 1e9;
        for (const k of HULL3) c0 = Math.min(c0, sea.at(q.x + S * H.L * k, q.z + K * H.L * k) - H.B);
        if (i < 6) first = Math.min(first, c0);
        if (c0 < 1.5) J += 5200 * (1 - (i / n) * 0.6);
        else if (c0 < 15) J += (15 - c0) * (15 - c0) * 0.4;
        const edge = Math.min(q.x, q.z, w.map.w - q.x, w.map.h - q.z);
        if (edge < 20) J += (20 - edge) * 30;
        for (const o of near) {
          const ox = o.x + dsin(o.a) * o.v * i * dt;
          const oz = o.z + dcos(o.a) * o.v * i * dt;
          if (len(q.x - ox, q.z - oz) > H.L + o.H.L + 14) continue;
          let m2 = 1e9;
          for (const k of HULL2) for (const h of HULL2) m2 = Math.min(m2, len(q.x + S * H.L * k - ox - dsin(o.a) * o.H.L * h, q.z + K * H.L * k - oz - dcos(o.a) * o.H.L * h));
          m2 -= H.B + o.H.B;
          if (m2 < 2) J += 2600 * (1 - (i / n) * 0.7);
          else if (m2 < 11) J += (11 - m2) * (11 - m2);
        }
        for (const t of T) {
          if (t.left <= 0) continue;
          t.left -= TORP.v * dt;
          const ex = q.x - t.x;
          const ez = q.z - t.z;
          const d = len(ex, ez);
          const ga = wrap(datan2(ex, ez) - t.a);
          if (d < TORP.home && Math.abs(ga) < 0.62) t.a += clamp(ga, -TORP.turn * dt, TORP.turn * dt);
          t.x += dsin(t.a) * TORP.v * dt;
          t.z += dcos(t.a) * TORP.v * dt;
          if (d > H.L + 34) continue;
          for (const b of [0.75, 0.5, 0.25, 0]) {
            const x = t.x - dsin(t.a) * TORP.v * dt * b - q.x;
            const z = t.z - dcos(t.a) * TORP.v * dt * b - q.z;
            const l = clamp(x * S + z * K, -H.L, H.L);
            const h = len(x - S * l, z - K * l) - H.B;
            if (h < t.m) {
              t.m = h;
              t.at = i * dt;
            }
          }
          if (t.m < 1.6) t.left = 0;
        }
      }
      if (J >= best) continue;
      let bad = 0;
      for (const t of T) {
        J += t.m < 1.6 ? 2400 - t.at * 40 : 420 * dexp(-(t.m - 1.6) / 6);
        if (t.m < 1.6) bad++;
      }
      if (m) {
        const ga = Math.abs(wrap(datan2(m.x - q.x, m.z - q.z) - q.a + (reverse ? PI : 0)));
        J += (last && dm < 30 ? 0.25 : 1) * (ga * 34 + (len(m.x - q.x, m.z - q.z) - dm) * 0.8);
      }
      if (foe && s.want.broad) {
        const ga = Math.abs(wrap(headingTo(q, foe) - q.a));
        J += (3 - (ga < 2.4 ? 2 : 0) - (ga > 0.78 ? 1 : 0)) * s.want.broad;
      }
      if (J < best) {
        best = J;
        pick = c;
        hits = bad;
        gap = first;
      }
    }
    const was = s.pick[2] < 0;
    s.pick = pick;
    s.pickAt = w.t;
    if (!alarm && !reverse && (gap < 2.5 || s.stuck > 1.5) && m && thr0 > 0 && s.backUntil < w.t - 8) {
      s.backUntil = w.t + 8;
      if (!was && !s.under) this.say(s, "Vướng rồi, lùi hết máy!", 2, 20);
    }
    if (!alarm) return;
    if (w.t - s.dodgeAt > 9) {
      this.say(s, pick[2] < 0 ? "Lùi hết máy! Cho ngư lôi lướt qua mũi!" : pick[2] === 0 ? "Dừng máy! Cho ngư lôi lướt qua mũi!" : Math.abs(pick[0]) < 0.2 ? "Giữ lái, để ngư lôi lướt hai bên!" : `Hết lái sang ${pick[0] > 0 ? "trái" : "phải"}, lách ngư lôi!`, 5, 3);
      w.ev.push({ k: "dodge", id: s.id, side: s.side, x: s.x, z: s.z });
    }
    s.dodgeAt = w.t;
    if (hits && dist(D[0], s) < TORP_DECOY.near && s.lures > 0 && w.t > s.lureAt) {
      s.lures--;
      s.lureAt = w.t + TORP_DECOY.rest;
      const L: Lure = { x: s.x - dsin(s.a) * (H.L + 10), z: s.z - dcos(s.a) * (H.L + 10), side: s.side, until: w.t + TORP_DECOY.life };
      this.lures.push(L);
      w.ev.push({ k: "lure", id: s.id, side: s.side, x: L.x, z: L.z });
      this.say(s, "Không lách kịp, thả mồi nhử!", 5, 4);
      for (const t of D) if (dist(t, s) < TORP_DECOY.reach && w.rng.next() < TORP_DECOY.fool) t.lure = L;
    }
  }
  private drive(s: Ship): void {
    const { w, sea } = this;
    const { H } = s;
    const x0 = s.x;
    const z0 = s.z;
    this.move(s, H, w.t < s.jam ? s.rud || 0.8 : w.t - s.pickAt < 3.6 ? s.pick[0] : s.pick[1], s.pick[2], s.engine, DT);
    s.thr = s.pick[2];
    // chạm bờ thì bị đẩy ra, không bao giờ leo lên cạn
    for (const k of HULL3) {
      const x = s.x + dsin(s.a) * H.L * k;
      const z = s.z + dcos(s.a) * H.L * k;
      const d = sea.at(x, z);
      if (d > H.B) continue;
      const gx = sea.at(x + 3, z) - sea.at(x - 3, z);
      const gz = sea.at(x, z + 3) - sea.at(x, z - 3);
      const g = len(gx, gz) || 1;
      s.x += (gx / g) * 0.5;
      s.z += (gz / g) * 0.5;
      s.v *= 0.93;
    }
    for (const o of this.ships) {
      if (o.id <= s.id || o.hp <= 0 || o.under !== s.under || dist(o, s) > H.L + o.H.L) continue;
      let m = 1e9;
      let mx = 0;
      let mz = 0;
      for (const k of HULL2) for (const h of HULL2) {
        const x = s.x + dsin(s.a) * H.L * k - o.x - dsin(o.a) * o.H.L * h;
        const z = s.z + dcos(s.a) * H.L * k - o.z - dcos(o.a) * o.H.L * h;
        const d = len(x, z);
        if (d < m) {
          m = d;
          mx = x;
          mz = z;
        }
      }
      const r = H.B + o.H.B;
      if (m >= r) continue;
      const q = (r - m) / (m || 1) / 2;
      s.x += mx * q;
      s.z += mz * q;
      o.x -= mx * q;
      o.z -= mz * q;
      s.v *= 0.95;
      o.v *= 0.95;
    }
    s.x = clamp(s.x, 8, w.map.w - 8);
    s.z = clamp(s.z, 8, w.map.h - 8);
    s.a = wrap(s.a);
    s.stuck = len(s.x - x0, s.z - z0) < 0.08 && s.dest && s.path.length && dist(s, s.dest) > 40 ? s.stuck + DT : 0;
    const lean = (-s.rud * s.v) / H.speed * (H.L > BIG_HULL ? 0.05 : 0.12) + s.flood * 0.12;
    s.list += (lean - s.list) * 0.07;
  }

  // ---------- pháo ----------
  /** Chọn ai để bắn: cả đội dồn một mục tiêu nếu với tới, không thì bắn con gần nhất, không có tàu thì bắn bờ. */
  private aims(f: Fleet): void {
    const { w } = this;
    const S = this.team(f).filter((s) => s.H.guns.length || s.H.waves);
    if (!S.length) return;
    const D = this.foes(f.side, 1.6);
    let b: Contact | null = null;
    let bp = -1e9;
    for (const c of D) {
      let n = 0;
      for (const s of S) if (s.H.range && dist(s, c) < s.H.range && this.los(s, c)) n++;
      if (!n) continue;
      const e = this.ships[c.id];
      const p = n * 5 + (1 - c.hp / e.hp0) * 17 + (f.sol.id === c.id ? 9 : 0) + (c.kind === "carrier" || c.kind === "tanker" ? 9 : 0) - dist(c, f.c) * 0.03 + (f.order.ship === c.id ? 30 : 0);
      if (p > bp) {
        bp = p;
        b = c;
      }
    }
    if (b && f.sol.id !== b.id) {
      f.sol = { id: b.id, n: 0, k: 1, dn: (w.rng.next() < 0.5 ? -1 : 1) * w.rand(NAVAL_AIM.first[0], NAVAL_AIM.first[1]), dx: w.rand(-1, 1), wait: 0 };
      const T = S.filter((s) => s.H.range && dist(s, b!) < s.H.range);
      if (T.length > 1) {
        this.say(this.ships[f.flag].hp > 0 ? this.ships[f.flag] : T[0], `Dồn hỏa lực vào ${this.ships[b.id].name}!`, 5, 9);
        w.ev.push({ k: "focus", id: b.id, side: f.side, x: b.x, z: b.z });
      }
    }
    for (const s of S) {
      s.target = -1;
      s.zone = null;
      s.land = null;
      const o = s.own;
      const R = s.H.range || s.H.keep + 20;
      if (o && (o.act === "fire" || o.act === "attack")) {
        if (o.ship >= 0 && w.t - (this.known[f.side].get(o.ship)?.t ?? -99) < 1.6 && dist(s, this.ships[o.ship]) < R) {
          s.target = o.ship;
          continue;
        }
      }
      const fireAt = o?.act === "fire" ? o : f.order.act === "fire" ? f.order : null;
      if (fireAt && dist(s, fireAt) < R + 10) {
        if (this.sea.at(fireAt.x, fireAt.z) > 0) {
          s.zone = this.zones.find((v) => v.side === f.side && v.src === "order" && dist(v, fireAt) < 6) ?? this.doubt(f.side, "order", fireAt.x, fireAt.z, 24, 24);
          if (s.zone) continue;
        } else {
          s.land = { x: fireAt.x, z: fireAt.z, struct: w.structs.find((q) => q.side === 1 - f.side && q.hp > 0 && dist(q, fireAt) < 16)?.i ?? -1 };
          continue;
        }
      }
      if (b && dist(s, b) < R && this.los(s, b)) {
        s.target = b.id;
        continue;
      }
      let m = R;
      for (const c of D) {
        const d = dist(s, c);
        if (d < m && this.los(s, c)) {
          m = d;
          s.target = c.id;
        }
      }
      if (s.target >= 0 || !s.H.range) continue;
      const z = this.zones.filter((v) => v.side === f.side && v.src !== "sub" && v.shots < 24 && dist(v, s) < s.H.range && this.los(s, v)).sort((p, q) => q.t0 - p.t0)[0];
      if (z) {
        s.zone = z;
        continue;
      }
      s.land = this.shore(s);
    }
  }
  /** Bắn lên bờ: pháo bờ và phòng thủ đã thấy, rồi tới quân bộ địch, không bắn gần quân mình. */
  private shore(s: Ship): Ship["land"] {
    const { w } = this;
    const f = s.side;
    if (w.peace.has(s.nation)) return null;
    let best: Ship["land"] = null;
    let m = 1e9;
    for (const q of w.structs) {
      if (q.side !== 1 - f || q.hp <= 0 || q.gone || q.seen[f] < 0 || w.peace.has(q.nation) || q.kind === "decoy") continue;
      if (!STRUCTS[q.kind].raze && !w.marked.has(q.i) && q.kind !== "radar" && q.kind !== "sam" && q.kind !== "flak") continue;
      const d = dist(q, s) - (q.kind === "coast" ? 160 : 0);
      if (dist(q, s) > s.H.range || d >= m || w.near(f, q.x, q.z, 20).length) continue;
      m = d;
      best = { x: q.x, z: q.z, struct: q.i };
    }
    if (best) return best;
    for (const k of w.foes(f, s.x, s.z, s.H.range, 4)) {
      if (w.peace.has(w.units[k.id].nation) || k.kind === "heli") continue;
      const d = dist(k, s) - (k.kind === "inf" ? 0 : 30);
      if (d >= m || w.near(f, k.x, k.z, 24).length) continue;
      m = d;
      best = { x: k.x, z: k.z, struct: -1 };
    }
    return best;
  }
  private guns(s: Ship): void {
    const { w } = this;
    const { H } = s;
    if (!H.guns.length) return;
    for (const t of s.tur) {
      t.pa = t.a;
      t.load -= DT * w.abilities.fire(s.side, s.x, s.z);
    }
    const f = this.fleets[s.fleet];
    let P: P2 | null = null;
    let T = 0;
    const c = s.target >= 0 ? this.known[s.side].get(s.target) : undefined;
    if (c && w.t - c.t < 5) {
      P = c;
      for (let k = 0; k < 2; k++) {
        T = dist(s, P) / H.shell + 0.05;
        const l = T + w.t - c.t;
        P = { x: c.x + dsin(c.a) * c.v * l, z: c.z + dcos(c.a) * c.v * l };
      }
    } else if (s.zone) P = s.zone;
    else if (s.land) P = s.land;
    if (P) T = dist(s, P) / H.shell + 0.05;
    const ready: number[] = [];
    let bearing = 0;
    s.tur.forEach((t, i) => {
      if (t.dead) return;
      const G = H.guns[i];
      if (!P) {
        t.a = wrap(t.a + clamp(wrap(G.a - t.a), -GUN_TURN.shipIdle * DT, GUN_TURN.shipIdle * DT));
        return;
      }
      const g = wrap(headingTo(s, P) - s.a);
      const q = wrap(g - G.a);
      const ok = Math.abs(q) < G.arc;
      const to = ok ? q : clamp(q, -G.arc, G.arc);
      const now = wrap(t.a - G.a);
      t.a = wrap(G.a + now + clamp(to - now, -(G.second ? GUN_TURN.shipSmall : GUN_TURN.ship) * DT, (G.second ? GUN_TURN.shipSmall : GUN_TURN.ship) * DT));
      if (!ok || Math.abs(wrap(t.a - g)) > 0.05) return;
      bearing++;
      if (t.load <= 0) ready.push(i);
    });
    if (!P || !ready.length || dist(s, P) > H.range + 14 || w.t < s.beatAt) return;
    const d = dist(s, P);
    const hx = (P.x - s.x) / d;
    const hz = (P.z - s.z) / d;
    let X = P.x;
    let Z = P.z;
    let spread = (NAVAL_SPREAD.base + d * NAVAL_SPREAD.per) * (w.sky.wave === "blizzard" || w.sky.wave === "storm" ? NAVAL_SPREAD.storm : 1) * (f && GENERALS[f.general]?.good === "ship" ? TALENT.shipSpread : 1);
    let go = ready;
    if (c && s.target >= 0) {
      const g = f?.sol.id === s.target ? f.sol : null;
      if (g && g.n === 0) {
        if (g.wait > w.t) return;
        g.wait = w.t + T + NAVAL_AIM.wait;
        go = ready.slice(0, 1);
        this.say(s, "Bắn thử, chỉnh tầm!", 2, 16);
      } else if (H.beat && s.volleyAt > 0) go = ready.slice(0, 1);
      // đủ tháp cùng thấy mục tiêu: dồn một loạt, rồi lại bắn nối
      if (H.beat && g && g.n > 0 && bearing >= s.tur.filter((t) => !t.dead).length && s.volleyAt <= 0) {
        if (ready.length < bearing) return;
        go = ready;
        s.volleyAt = NAVAL_AIM.salvo;
        this.say(s, "Đủ tháp, cả mạn cùng bắn!", 3, 24);
      } else if (H.beat) s.volleyAt--;
      const k = g ? g.k : NAVAL_AIM.loose.k;
      const n = (g?.dn ?? NAVAL_AIM.loose.long) * d * NAVAL_AIM.long * k;
      const l = (g?.dx ?? NAVAL_AIM.loose.side) * d * NAVAL_AIM.side * k;
      X += hx * n + hz * l;
      Z += hz * n - hx * l;
      if (g) this.later.push({ t: w.t + T, f: f.id, id: g.id, k: g.k });
    } else if (s.zone) {
      if (ready.length < bearing) return;
      const k = s.zone.shots++;
      const r = s.zone.r * Math.sqrt(((k % 17) + 0.5) / 17);
      X += dsin(k * 2.4) * r;
      Z += dcos(k * 2.4) * r;
      spread = NAVAL_SPREAD.zone;
      if (!k) this.say(s, "Dội vào vùng nghi vấn!", 4, 8);
      s.beatAt = w.t + H.guns[0].reload * NAVAL_AIM.zoneBeat;
    } else if (H.beat) go = ready.slice(0, 1);
    if (H.beat) s.beatAt = w.t + H.beat;
    s.shotAt = w.t;
    for (const i of go) {
      const G = H.guns[i];
      s.tur[i].load = G.reload * w.rand(LUCK.shipGun[0], LUCK.shipGun[1]);
      const x0 = s.x + (dsin(s.a) * G.z + dcos(s.a) * G.x) * SHIP_K;
      const z0 = s.z + (dcos(s.a) * G.z - dsin(s.a) * G.x) * SHIP_K;
      for (let k = 0; k < G.n; k++) {
        const u = (w.rng.next() + w.rng.next() + w.rng.next() - 1.5) * spread * NAVAL_AIM.along;
        const v = (w.rng.next() + w.rng.next() + w.rng.next() - 1.5) * spread * NAVAL_AIM.across;
        this.shells.push({ id: ++this.nid, side: s.side, from: s.id, x0, z0, y0: 3, x: X + hx * u + hz * v, z: Z + hz * u - hx * v, t: -k * (G.big ? 0 : 0.06), fly: T, dmg: G.dmg, big: !!G.big, hx, hz });
      }
      w.ev.push({ k: "navalgun", id: s.id, n: i, side: s.side, x: x0, z: z0, tx: X, tz: Z, r: G.big ? 2 : G.second ? 0.8 : 1.2 });
      s.shots++;
    }
  }
  private readonly later: { t: number; f: number; id: number; k: number }[] = [];
  /** Pháo bờ ngắm tàu: gọi từ bases.ts. */
  coastTarget(q: { x: number; z: number; side: Side | -1 }, r: number): Ship | null {
    let b: Ship | null = null;
    let m = r * this.radarK;
    if (q.side < 0) return null;
    for (const c of this.foes(q.side as Side, 1.5)) {
      const d = dist(c, q) - (1 - c.hp / this.ships[c.id].hp0) * 20;
      if (d < m) {
        m = d;
        b = this.ships[c.id];
      }
    }
    return b;
  }
  coastShot(q: P2, side: Side, e: Ship, turn: number): void {
    const { w } = this;
    const d = dist(q, e);
    const T = d / COAST_SHELL.v + 0.3;
    const err = COAST_SHELL.spread + d * COAST_SHELL.per;
    const x = e.x + dsin(e.a) * e.v * T;
    const z = e.z + dcos(e.a) * e.v * T;
    for (const o of [-1, 1]) this.shells.push({ id: ++this.nid, side, from: -1, x0: q.x + dsin(turn) * 6, z0: q.z + dcos(turn) * 6, y0: w.map.ground(q.x, q.z) + 4, x: x + w.rand(-err, err) + o, z: z + w.rand(-err, err), t: 0, fly: T, dmg: COAST_SHELL.dmg, big: true, hx: (x - q.x) / d, hz: (z - q.z) / d });
  }
  private fall(): void {
    const { w } = this;
    if (this.later.length) {
      for (const q of this.later) {
        if (w.t < q.t) continue;
        const g = this.fleets[q.f]?.sol;
        if (g && g.id === q.id && w.t - (this.known[this.fleets[q.f].side].get(q.id)?.t ?? -9) < 1.5) {
          if (g.n === 0) this.say(this.ships[this.fleets[q.f].flag], "Đã chỉnh! Cả đội, bắn hiệu lực!", 3, 14);
          g.n++;
          g.k = Math.max(NAVAL_AIM.best, Math.min(g.k, q.k * NAVAL_AIM.better));
        }
      }
      const L = this.later.filter((q) => w.t < q.t);
      this.later.length = 0;
      this.later.push(...L);
    }
    this.shells = this.shells.filter((p) => {
      p.t += DT;
      if (p.t < p.fly) return true;
      // đạn bay thấp: hơi quá tầm vẫn xuyên vào thân tàu trên đường bay
      for (const b of [0, 4, 8]) {
        const q = { x: p.x - p.hx * b, z: p.z - p.hz * b };
        const e = this.ships.find((s) => s.side !== p.side && s.hp > 0 && s.deep < 0.5 && !w.peace.has(s.nation) && this.on(s, q, 0.8));
        if (!e) continue;
        this.hurt(e, p.dmg * w.rand(LUCK.shipShell[0], LUCK.shipShell[1]), p.big ? "shell2" : "shell", p.side, p.from, q);
        this.note(p.side, e);
        return false;
      }
      const wet = !w.map.inside(p.x, p.z, 0) || this.sea.at(p.x, p.z) > 0 || w.map.water[w.map.cell(p.x, p.z)] >= 2;
      if (wet) {
        w.ev.push({ k: "plume", x: p.x, z: p.z, n: p.big ? 2 : 1 });
        for (const t of this.torps) if (t.side !== p.side && dist(t, p) < NAVAL_SHELL.torpReach) t.hp -= NAVAL_SHELL.torp;
        return false;
      }
      w.ev.push({ k: "boom", x: p.x, z: p.z, n: p.big ? 2 : 1 });
      // bê tông chịu đạn tốt hơn người và xe nhiều: vài chiếc tàu phải nã cỡ một phút mới xong một công trình
      const blast = w.blast;
      w.blast = null;
      const B = p.big ? NAVAL_SHELL.big : NAVAL_SHELL.small;
      explode(w, p.x, p.z, B.r, p.dmg * B.men, null, p.dmg * B.cars);
      w.blast = blast;
      for (const q of w.structs) if (q.side === 1 - p.side && q.hp > 0 && len(q.x - p.x, q.z - p.z) < NAVAL_SHELL.structReach) hurtStruct(w, q, p.dmg * NAVAL_SHELL.struct, p.side);
      if (w.rng.next() < NAVAL_SHELL.holes) {
        w.map.crater(p.x, p.z, B.hole, B.deep, false);
        w.ev.push({ k: "crater", x: p.x, z: p.z, r: B.hole, ok: false });
      }
      return false;
    });
  }
  on(s: Ship, p: P2, more = 0): boolean {
    const { L, B } = s.H;
    const x = p.x - s.x;
    const z = p.z - s.z;
    const S = dsin(s.a);
    const C = dcos(s.a);
    const l = x * S + z * C;
    return Math.abs(l) < L + more * 0.6 && Math.abs(x * C - z * S) < (B + more) * (l > L * 0.55 ? clamp((L - l) / (L * 0.45) + 0.2, 0.2, 1) : 1);
  }
  hurt(s: Ship, dmg: number, how: "shell" | "shell2" | "torp" | "bomb" | "missile" | "mine", by: Side | -1, from = -1, p: P2 = s): void {
    const { w } = this;
    if (s.hp <= 0 || s.gone) return;
    const x = p.x - s.x;
    const z = p.z - s.z;
    const l = x * dsin(s.a) + z * dcos(s.a);
    const n = x * dcos(s.a) - z * dsin(s.a);
    const was = s.hp;
    dmg *= shield(s.H.tags ?? SHIP_TAGS, Math.abs(s.v) < 0.5);
    s.hp -= dmg;
    s.hitAt = w.t;
    w.ev.push({ k: "shiphit", id: s.id, side: s.side, x: p.x, z: p.z, n: how === "torp" ? 3 : how === "shell" ? 1 : 2, kind: how });
    s.tur.forEach((t, i) => {
      if (t.dead || Math.abs(s.H.guns[i].z * SHIP_K - l) > 4 || w.rng.next() > dmg * (s.H.L > BIG_HULL ? SHIP_HURT.turret.big : SHIP_HURT.turret.small)) return;
      t.dead = true;
      this.say(s, `Tháp pháo ${s.H.guns[i].z > 0 ? "mũi" : "đuôi"} hỏng rồi!`, 3, 5);
    });
    if (l < -s.H.L * 0.6 && w.t > s.jam + SHIP_HURT.rudder.rest && w.rng.next() < dmg * SHIP_HURT.rudder.p) {
      s.jam = w.t + SHIP_HURT.rudder.time;
      this.say(s, "Kẹt bánh lái!", 5, 6);
    }
    if (w.rng.next() < dmg * SHIP_HURT.fire.p) s.fire = Math.min(SHIP_HURT.fire.max, s.fire + 1);
    if (how === "torp") {
      s.flood = clamp(s.flood + (n > 0 ? 1 : -1) * (dmg / s.hp0), -1, 1);
      s.engine = Math.max(SHIP_HURT.torp.min, s.engine * (s.H.L > BIG_HULL ? SHIP_HURT.torp.big : SHIP_HURT.torp.small));
      s.v *= SHIP_HURT.torp.slow;
    } else if (dmg > SHIP_HURT.shell.heavy) s.engine = Math.max(SHIP_HURT.shell.min, s.engine * SHIP_HURT.shell.engine);
    if (was >= s.hp0 * 0.45 && s.hp < s.hp0 * 0.45 && s.hp > 0) this.say(s, s.kind === "carrier" ? "Boong cháy lớn! Dập lửa!" : s.kind === "tanker" ? "Khoang dầu bén lửa! Chưa bỏ tàu!" : "Trúng nặng! Giữ lấy tàu!", 5, 9);
    if (s.hp > 0) return;
    if (s.keep) {
      s.hp = 1;
      return;
    }
    s.hp = 0;
    s.sunkAt = w.t;
    s.sink = how === "torp" ? "break" : w.rng.next() < 0.55 ? "blow" : "roll";
    s.under = false;
    w.lost[s.side] += s.H.worth;
    if (from >= 0) this.ships[from].kills++;
    if (by >= 0) w.sides[by as Side].money += Math.round(s.H.cost * BOUNTY.ship);
    w.ev.push({ k: "sink", id: s.id, side: s.side, x: s.x, z: s.z, kind: s.sink, n: s.H.L > BIG_HULL ? 2 : 1 });
    w.news(s.side, "ship", `${s.H.name} ${s.name} chìm.`, 7, s.x, s.z, s.id);
    if (w.t - (this.known[(1 - s.side) as Side].get(s.id)?.t ?? -99) < 5) w.news((1 - s.side) as Side, "shipkill", `Đã đánh chìm ${s.H.name} ${s.name} của địch.`, 6, s.x, s.z, s.id);
    this.landing.sunk(s);
    const f = this.fleets[s.fleet];
    if (!f) return;
    f.lostAny = w.t;
    if (f.flag === s.id) {
      const m = this.team(f).sort((a, b) => Number(!!a.H.meek) - Number(!!b.H.meek) || b.H.worth - a.H.worth || a.id - b.id)[0];
      if (m) {
        f.flag = m.id;
        this.say(m, "Kỳ hạm chìm rồi. Tàu tôi nhận chỉ huy!", 6, 3);
      }
    }
    if (!this.team(f).length) {
      f.dead = true;
      w.news(f.side, "fleetlost", `${f.name} không còn tàu nào.`, 8, s.x, s.z);
    }
  }
  /** Tên lửa trúng tàu. */
  hitBy(id: number, dmg: number, side: Side): void {
    const s = this.ships[id];
    if (s) this.hurt(s, dmg, "missile", side);
  }
  /** Bom, nhiệt hạch nổ ở một chỗ. */
  blast(x: number, z: number, r: number, dmg: number, by: Side | -1): void {
    for (const s of this.ships) {
      if (s.hp <= 0 || s.gone || (s.deep > 0.5 && dmg < 500) || (by >= 0 && s.side === by && dmg < 500)) continue;
      const l = clamp((x - s.x) * dsin(s.a) + (z - s.z) * dcos(s.a), -s.H.L, s.H.L);
      const d = len(x - s.x - dsin(s.a) * l, z - s.z - dcos(s.a) * l) - s.H.B;
      if (d < r) this.hurt(s, dmg * clamp(EXPLOSION.ship - Math.max(0, d) / r, 0, 1), "bomb", by, -1, { x, z });
    }
    if (dmg < 500 && this.sea.at(clamp(x, 1, this.w.map.w - 1), clamp(z, 1, this.w.map.h - 1)) > 0) this.w.ev.push({ k: "plume", x, z, n: 3 });
  }

  // ---------- ngư lôi ----------
  /** Phóng ngay một loạt quạt, đón đầu mục tiêu. Trả về false nếu đường không thông. */
  torpedo(s: Ship, foe: number, x: number, z: number): boolean {
    const { w } = this;
    const c = foe >= 0 ? this.known[s.side].get(foe) : undefined;
    let P: P2 = c ?? { x, z };
    if (c) for (let k = 0; k < 4; k++) {
      const T = dist(s, P) / TORP.v + (w.t - c.t);
      P = { x: c.x + dsin(c.a) * c.v * T, z: c.z + dcos(c.a) * c.v * T };
    }
    const d = dist(s, P);
    if (s.torps <= 0 || w.t < s.tubeAt || d > TORP.run * TORP.launch || d < TORP.min || !this.wet(s, P)) return false;
    const g = headingTo(s, P);
    const rel = Math.abs(wrap(g - s.a));
    if (s.H.dives ? rel > TORP.tube : rel < TORP.side[0] || rel > TORP.side[1]) return false;
    const salvo = ++this.nid;
    const quiet = s.H.dives && w.t - (this.known[(1 - s.side) as Side].get(s.id)?.t ?? -99) > 10;
    const nose = s.H.dives ? s.H.L * 0.8 : 0;
    for (let i = 0; i < s.H.tubes; i++) {
      const a = g + (i - (s.H.tubes - 1) / 2) * TORP.fan;
      const x0 = s.x + dsin(s.a) * nose + dsin(g) * (s.H.dives ? 1 : s.H.B + 4);
      const z0 = s.z + dcos(s.a) * nose + dcos(g) * (s.H.dives ? 1 : s.H.B + 4);
      this.torps.push({ id: ++this.nid, salvo, side: s.side, from: s.id, x: x0, z: z0, px: x0, pz: z0, a, a0: a, pa: a, t: -i * TORP.gap, run: 0, foe: -1, lure: null, heard: false, told: false, hp: TORP.hp, k: quiet ? TORP.surprise : 1 });
    }
    s.torps--;
    s.tubeAt = w.t + s.H.tubeLoad;
    s.shotAt = s.H.dives ? s.shotAt : w.t;
    if (s.H.dives) s.loud = w.t + SHIP_SPOT.loudFor;
    s.torpAt = null;
    w.ev.push({ k: "torpfire", id: s.id, side: s.side, x: s.x, z: s.z, tx: P.x, tz: P.z });
    this.say(s, quiet && c ? `${this.ships[foe].name} chưa hay biết gì. Phóng!` : "Ngư lôi, phóng!", 5, 6);
    return true;
  }
  private swim(): void {
    const { w } = this;
    this.lures = this.lures.filter((m) => w.t < m.until);
    this.torps = this.torps.filter((t) => {
      t.px = t.x;
      t.pz = t.z;
      t.pa = t.a;
      t.t += DT;
      if (t.t < 0) return true;
      const end = (n: number, kind: string): boolean => {
        w.ev.push({ k: "torpboom", x: t.x, z: t.z, n, kind, side: t.side });
        return false;
      };
      if (t.hp <= 0) return end(1, "shot");
      let P: P2 | null = null;
      if (t.lure) {
        if (w.t > t.lure.until) t.lure = null;
        else if (dist(t, t.lure) < 5) return end(1, "lure");
        else P = t.lure;
      } else if (t.run > TORP.arm) {
        let m = 1e9;
        const was = t.foe;
        t.foe = -1;
        for (const e of this.ships) {
          if (e.side === t.side || e.hp <= 0 || w.peace.has(e.nation) || (e.deep > 0.5 && Math.abs(e.v) < SHIP_SPOT.silent && w.t > e.loud)) continue;
          const d = dist(t, e);
          if (d < TORP.home + e.H.L * 0.5 && d < m && Math.abs(wrap(headingTo(t, e) - t.a)) < (was === e.id ? TORP.keep : TORP.find)) {
            m = d;
            t.foe = e.id;
            const T = (d / TORP.v) * 0.7;
            P = { x: e.x + dsin(e.a) * e.v * T, z: e.z + dcos(e.a) * e.v * T };
          }
        }
        if (was >= 0 && t.foe < 0 && this.ships[was].hp > 0) {
          this.ships[was].dodged++;
          this.say(this.ships[was], "Lách được rồi!", 4, 5);
        }
      }
      if (P) t.a = wrap(t.a + clamp(wrap(headingTo(t, P) - t.a), -TORP.turn * DT * (t.lure ? TORP.toLure : 1), TORP.turn * DT * (t.lure ? TORP.toLure : 1)));
      const v = TORP.v * Math.min(1, 0.45 + t.t * 0.5) * DT;
      for (let k = 0; k < 2; k++) {
        t.x += (dsin(t.a) * v) / 2;
        t.z += (dcos(t.a) * v) / 2;
        for (const e of this.ships) {
          if (e.side === t.side || e.hp <= 0 || !this.on(e, t, 0.6)) continue;
          this.hurt(e, TORP.dmg * t.k * w.rand(LUCK.torp[0], LUCK.torp[1]), "torp", t.side, t.from, t);
          return end(3, "ship");
        }
      }
      t.run += v;
      if (!w.map.inside(t.x, t.z, 2)) return false;
      if (this.sea.at(t.x, t.z) <= 0) return end(2, "shore");
      return t.run < TORP.run;
    });
    // pháo nhỏ chúc nòng xuống nước, phá ngư lôi khi nó đã sát mạn
    if (w.tick % 2 === 0)
      for (const s of this.ships) {
        if (s.hp <= 0 || !s.H.mounts) continue;
        let b: Torp | null = null;
        let m = GUN_VS_TORP.range + s.H.L * 0.5;
        for (const t of this.torps) {
          const d = dist(t, s);
          if (t.side !== s.side && t.heard && t.t > 0 && !t.lure && d < m) {
            m = d;
            b = t;
          }
        }
        if (!b) continue;
        b.hp -= GUN_VS_TORP.dmg * w.rand(LUCK.gunVsTorp[0], LUCK.gunVsTorp[1]);
        if (w.tick % 4 === 0) w.ev.push({ k: "wetfire", id: s.id, side: s.side, x: b.x + w.rand(-3, 3), z: b.z + w.rand(-3, 3) });
      }
  }

  // ---------- tên lửa ----------
  /** Một đợt: quả rẻ bay trước cho địch xả mồi, quả nặng theo sau đúng lúc. */
  wave(s: Ship, foe: number, x: number, z: number): boolean {
    const { w } = this;
    if (s.waves <= 0 || w.t < s.waveAt || s.second) return false;
    const P = foe >= 0 ? this.ships[foe] : { x, z };
    if (dist(s, P) > SHIP_WAVE.range) return false;
    s.waves--;
    s.waveAt = w.t + SHIP_WAVE.rest;
    s.shotAt = w.t;
    s.second = { id: foe, x: P.x, z: P.z, at: w.t + (s.H.light ? SHIP_WAVE.second : 0) };
    this.volley(s, "swarm", s.H.light, foe, P);
    this.say(s, foe >= 0 ? `Mưa tên lửa vào ${this.ships[foe].name}!` : "Phóng vào vùng chỉ định!", 5, 8);
    return true;
  }
  private volley(s: Ship, kind: "swarm" | "cruise", n: number, foe: number, P: P2): void {
    const { flak } = this.w.air;
    const { w } = this;
    for (let i = 0; i < n; i++) {
      const g = headingTo(s, P) + w.rand(-0.5, 0.5);
      const m = flak.launch(kind, s.side, s.x + dsin(s.a) * w.rand(-0.5, 0.5) * s.H.L, 4, s.z + dcos(s.a) * w.rand(-0.5, 0.5) * s.H.L, dsin(g) * 0.35, 1, dcos(g) * 0.35, SHIP_KEY + s.id * 8);
      const j = foe >= 0 ? 0 : SHIP_WAVE.wild;
      m.aim = { x: P.x + w.rand(-j, j), y: 1.5, z: P.z + w.rand(-j, j), ship: foe >= 0 ? foe : undefined };
      m.delay = i * SHIP_WAVE.gap[kind];
      m.dmg = WARHEAD[kind].ship;
    }
  }
  private rockets(s: Ship): void {
    const { w } = this;
    const q = s.second;
    if (q) {
      const e = q.id >= 0 ? this.ships[q.id] : null;
      if (e && e.hp <= 0) s.second = null;
      else if (w.t > q.at && (!e || e.podAt > w.t || w.t > q.at + SHIP_WAVE.wait)) {
        this.volley(s, "cruise", s.H.heavy, q.id, e ?? q);
        this.volley(s, "swarm", Math.round(s.H.light / SHIP_WAVE.escort), q.id, e ?? q);
        if (e) this.say(s, "Nó hết mồi rồi. Quả nặng, phóng!", 5, 8);
        s.second = null;
      }
      return;
    }
    if (s.waves <= 0 || w.t < s.waveAt) return;
    if (s.zone && s.zone.src === "order") return void this.wave(s, -1, s.zone.x, s.zone.z);
    if (s.target >= 0) this.wave(s, s.target, 0, 0);
  }
  /** Tự vệ trước tên lửa: gây nhiễu và mồi. */
  private defend(): void {
    const { w } = this;
    const { flak } = w.air;
    for (const m of flak.missiles) {
      if (m.dead || m.delay > 0 || m.decoyed || !m.aim || m.aim.ship === undefined) continue;
      const e = this.ships[m.aim.ship];
      if (!e || e.hp <= 0) {
        m.aim.ship = undefined;
        continue;
      }
      if (!m.jammed) {
        const j = this.ships.find((s) => s.side === e.side && s.hp > 0 && s.H.jam && dist(s, m) < s.H.jam[0]);
        if (j) {
          m.jammed = true;
          if (w.rng.next() < j.H.jam![1]) {
            this.stray(m, e);
            continue;
          }
        }
      }
      if (dist(m, e) > SHIP_DECOY.near) continue;
      if (e.podAt <= w.t && e.pods > 0) {
        e.pods--;
        e.podAt = w.t + SHIP_DECOY.rest;
        w.ev.push({ k: "chaff", id: e.id, side: e.side, x: e.x, z: e.z });
        this.say(e, "Tung mồi!", 3, 8);
        let n = 0;
        for (const o of flak.missiles) if (!o.dead && !o.decoyed && o.aim?.ship === e.id && dist(o, e) < SHIP_DECOY.reach && n < SHIP_DECOY.most) {
          n++;
          if (w.rng.next() < SHIP_DECOY.fool) this.stray(o, e);
        }
      }
    }
  }
  private stray(m: { aim: { x: number; y: number; z: number; ship?: number } | null; decoyed: boolean }, e: Ship): void {
    const a = this.w.rng.next() * 6.283;
    m.decoyed = true;
    m.aim = { x: e.x + dsin(a) * (e.H.L + 14), y: 0.5, z: e.z + dcos(a) * (e.H.L + 14) };
  }
  private air(): void {
    const { w } = this;
    const { flak } = w.air;
    if (w.tick % 5 === 0) {
      flak.shipRadars = [];
      for (const s of this.ships) if (s.hp > 0 && s.H.flak && s.deep < 0.5 && !w.peace.has(s.nation)) flak.shipRadars.push({ side: s.side, x: s.x, z: s.z, r: FLAK[s.H.flak].radar * Math.max(SHIP_SPOT.radarFloor, this.radarK) });
    }
    for (const s of this.ships) {
      if (s.hp <= 0 || !s.H.flak || s.deep > 0.5 || w.peace.has(s.nation)) continue;
      const f = this.fleets[s.fleet];
      // đứng yên làm lưới thì bắn nhanh hơn hẳn: máy ngắm không phải bù chuyển động của tàu
      const net = f?.order.act === "netAir" && Math.abs(s.v) < AIR_NET.still ? AIR_NET.rate : 1;
      for (let i = 0; i < s.H.mounts; i++) {
        const z = s.H.L * (i / Math.max(1, s.H.mounts - 1) - 0.5) * 1.1;
        const key = SHIP_KEY + s.id * 8 + i;
        flak.engage({ key, side: s.side, x: s.x + dsin(s.a) * z, z: s.z + dcos(s.a) * z, y: 6, spec: FLAK[s.H.flak], ta: flak.turn(key), elev: 0.5, still: true, guided: true, rate: net * w.abilities.fire(s.side, s.x, s.z) });
      }
    }
  }

  // ---------- nhịp ----------
  tick(): void {
    const { w } = this;
    const T = w.tick;
    if (!this.ships.length) return this.landing.tick();
    for (const s of this.ships) {
      s.px = s.x;
      s.pz = s.z;
      s.pa = s.a;
      s.plist = s.list;
    }
    if (T % 4 === 0) this.look();
    if (T % 5 === 1) this.hear();
    if (T % 10 === 3) this.drift();
    for (const f of this.fleets) {
      if (f.dead) continue;
      if ((T + f.id * 3) % 10 === 0) thinkFleet(this, f);
      if ((T + f.id * 3) % 5 === 2) this.aims(f);
    }
    for (const s of this.ships) {
      if (s.gone) continue;
      if (s.hp <= 0) {
        s.v *= 0.985;
        s.x += dsin(s.a) * s.v * DT;
        s.z += dcos(s.a) * s.v * DT;
        if (w.t - s.sunkAt > 40) s.gone = true;
        continue;
      }
      if (s.H.dives && (T + s.id) % 10 === 5) thinkSub(this, s);
      if ((T + s.id) % (w.t - s.dodgeAt < 1 ? 3 : 5) === 0) this.helm(s);
      this.drive(s);
      s.deep = clamp(s.deep + (s.under ? SUB_DIVE.down : -SUB_DIVE.up) * DT, 0, 1);
      if (s.fire > 0) {
        s.hp = Math.max(1, s.hp - s.fire * SHIP_HURT.fire.burn * DT);
        s.fire = Math.max(0, s.fire - SHIP_HURT.fire.out * DT);
      }
      this.guns(s);
      if (s.H.waves) this.rockets(s);
      const q = s.torpAt;
      if (q && (w.t > q.until || this.torpedo(s, q.id, q.x, q.z))) s.torpAt = null;
      if ((T + s.id) % 10 === 7) this.refit(s);
    }
    this.fall();
    this.swim();
    this.defend();
    this.air();
    this.landing.tick();
  }
  /** Gần cảng nhà và yên tĩnh: sửa tàu, nạp ngư lôi, tên lửa, mồi. */
  private refit(s: Ship): void {
    const { w } = this;
    s.engine = Math.min(1, s.engine + SHIP_FIX.self);
    if (w.t - s.hitAt < SHIP_FIX.calm || Math.abs(s.v) > 3) return;
    const p = this.port(s.side, s);
    if (!p || dist(p, s) > SHIP_FIX.range) return;
    s.hp = Math.min(s.hp0, s.hp + s.hp0 * SHIP_FIX.hp);
    s.engine = Math.min(1, s.engine + SHIP_FIX.engine);
    s.flood *= SHIP_FIX.flood;
    const { H } = s;
    if (w.rng.next() < SHIP_FIX.turret) s.tur.find((t) => t.dead && (t.dead = false, true));
    if (w.rng.next() < SHIP_FIX.torps && s.torps < H.torps) s.torps++;
    if (w.rng.next() < SHIP_FIX.waves && s.waves < H.waves) s.waves++;
    if (w.rng.next() < SHIP_FIX.pods && s.pods < H.pods) s.pods++;
    if (w.rng.next() < SHIP_FIX.lures && s.lures < H.lures) s.lures++;
  }
  /** Cảng gần nhất còn dùng được: của ta, hoặc của nước cho mượn cảng. */
  port(side: Side, p: P2): { x: number; z: number; name: string } | null {
    const { w } = this;
    let b: { x: number; z: number; name: string } | null = null;
    let m = 1e9;
    for (const s of w.structs) {
      if (s.side !== side || s.kind !== "port" || !working(w, s)) continue;
      const d = dist(s, p);
      if (d < m) {
        m = d;
        b = s;
      }
    }
    return b;
  }

  // ---------- lệnh ----------
  order(side: Side, o: { f: number; act: FleetAct; x: number; z: number; ship?: number }): string {
    const { w } = this;
    const f = this.fleets[o.f];
    if (!f || f.side !== side || f.dead) return "Không có hạm đội này.";
    let { x, z } = o;
    let ship = o.ship ?? -1;
    if (ship >= 0) {
      const e = this.ships[ship];
      if (!e || (e.side === side ? o.act !== "guard" : !this.known[side].has(ship))) return "Chưa thấy tàu đó.";
      if (e.side !== side && w.peace.has(e.nation)) return "Không đánh nước đang đứng ngoài.";
    }
    if (o.act === "port") {
      const p = this.port(side, f.c);
      if (!p) return "Không còn cảng nào để về.";
      x = p.x;
      z = p.z;
    }
    if (o.act !== "fire") {
      const q = this.sea.snap(x, z, 12, o.act === "port" ? 140 : 70);
      if (!q) return "Chỗ đó tàu không vào được.";
      if (!this.sea.path(f.c, q, 8)) return "Không có đường biển tới đó.";
      x = q.x;
      z = q.z;
    } else ship = -1;
    f.order = { act: o.act, x, z, ship, t: w.t };
    f.plan = null;
    for (const s of this.team(f)) {
      s.own = null;
      s.pathAt = -99;
      if (s.H.dives) {
        s.spot = null;
        s.mood = "go";
        s.moodAt = w.t;
      }
    }
    const P = w.provs[w.map.provAt(x, z)]?.name;
    this.tell(f, { go: "Rõ. Nhổ neo.", attack: "Rõ. Toàn đội vào vị trí chiến đấu.", guard: "Rõ. Chúng tôi giữ vùng nước này.", port: "Rõ. Về cảng sửa chữa.", netAir: "Tắt máy, giăng lưới. Không gì bay lọt qua đây.", hunt: "Rõ. Rà từng luồng nước.", fire: P ? `Rõ. Ngắm vào ${P}.` : "Rõ. Ngắm vào vùng đó." }[o.act], 5);
    return "";
  }
  shipOrder(side: Side, o: { id: number; act: string; x?: number; z?: number; ship?: number }): string {
    const { w } = this;
    const s = this.ships[o.id];
    if (!s || s.side !== side || s.hp <= 0) return "Không có tàu này.";
    if (o.act === "free") {
      s.own = null;
      return "";
    }
    const act = o.act as ShipAct;
    let x = o.x ?? s.x;
    let z = o.z ?? s.z;
    if (act === "port") {
      const p = this.port(side, s);
      if (!p) return "Không còn cảng nào để về.";
      x = p.x;
      z = p.z;
    }
    if (act === "go" || act === "port") {
      const q = this.sea.snap(x, z, s.H.B + 8, 140);
      if (!q || !this.sea.path(s, q, s.H.B + 6)) return "Chỗ đó tàu không vào được.";
      x = q.x;
      z = q.z;
    }
    if (act === "fire" && !s.H.range && !s.H.waves) return "Tàu này không bắn được mặt nước hay bờ.";
    if (act === "attack" && !(o.ship !== undefined && this.known[side].has(o.ship))) return "Chưa thấy tàu đó.";
    s.own = { act, x, z, ship: o.ship ?? -1, until: act === "fire" ? w.t + FIRE_ORDER : 1e9 };
    s.pathAt = -99;
    this.say(s, { go: "Rõ, đổi hướng.", attack: "Rõ, đánh nó.", fire: "Rõ, ngắm vào đó.", stop: "Dừng máy.", port: "Rõ, về cảng." }[act], 3, 1);
    return "";
  }
  canLand(d: Division): boolean {
    return this.landing.can(d);
  }
  whyNotLand(side: Side, d: number, x: number, z: number): string {
    return this.landing.whyNot(side, d, x, z);
  }
  land(side: Side, d: number, x: number, z: number): string {
    return this.landing.start(side, d, x, z);
  }
  hash(f: (v: number) => void): void {
    for (const s of this.ships) {
      f(s.x);
      f(s.z);
      f(s.hp);
    }
  }
}
/** Hướng nói theo mũi tàu, như người trên đài chỉ huy. Góc tăng về mạn trái theo hệ của bản đồ. */
export function bearing(s: P2 & { a: number }, e: P2): string {
  const g = wrap(headingTo(s, e) - s.a);
  const a = Math.abs(g);
  return a < 0.5 ? "trước mũi" : a > 2.6 ? "sau lái" : g > 0 ? "mạn trái" : "mạn phải";
}
