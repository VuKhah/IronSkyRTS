/**
 * THẾ GIỚI: giữ toàn bộ trạng thái của một ván và nhịp chính 10 lần mỗi giây.
 * Ba tầng cùng nghĩ, tầng nào cũng chỉ dùng địch ĐÃ THẤY:
 *   Tư lệnh (người chơi, hoặc commander.ts)  -> ra lệnh cho sư đoàn
 *   Tướng (general.ts)                        -> chọn cách đánh, giao vai cho tiểu đoàn, chờ nhau
 *   Từng xe, từng lính (vehicles, infantry)   -> chọn chỗ nấp, chỗ bắn, khi nào thụt vào
 */
import { START } from "../content/economy";
import { SIGHT } from "../content/recon";
import { PROV_R, PROV_VALUE } from "../content/rules";
import { WOODS_SEE } from "../content/terrain";
import { SQUAD, UNITS, type UnitKind } from "../content/units";
import { RIFLE, SMOKE } from "../content/weapons";
import { clamp, dist, type P2, Rng } from "./fmath";
import type { MapDef, StructKind } from "./mapdef";
import { PathFinder, type Path } from "./path";
import { COARSE, type Layer, Terrain } from "./terrain";
import { Battalion, type Division, type Ev, type FireMission, type Intel, type Nation, type Province, type Side, type SideState, type Sky, Unit, type Volley } from "./types";
import { updateShots } from "./combat";
import { clearLanes, thinkArmor, runVehicle, separate } from "./vehicles";
import { thinkInfantry, runSoldier } from "./infantry";
import { thinkGuns } from "./artillery";
import { type Work, tickWorks } from "./engineer";
import { thinkGeneral } from "./general";
import { weigh } from "./effects";
import { addStruct, blastStructs, type Struct, tickBases } from "./bases";
import type { Weather } from "./weather";
import type { Supply } from "./supply";
import type { Air } from "./air";
import type { Recon } from "./recon";
import type { Abilities } from "./abilities";
import type { Staff } from "./proposals";
import type { Commander } from "./commander";
import type { Navy } from "./naval";
import type { Diplomacy } from "./diplomacy";
import type { Nukes } from "./nuke";
import { Orbitals } from "./orbital";
import type { Script } from "./script";

export const DT = 0.1;
const HASH = 32;

export interface Smoke {
  x: number;
  z: number;
  r: number;
  R: number;
  t: number;
  life: number;
}
/** Đạn bắn thẳng: trúng hay trượt và rơi ở đâu đã quyết lúc bắn, nên hình bay đúng tới chỗ đó. */
export interface Shell {
  from: number;
  side: Side;
  to: number;
  x: number;
  z: number;
  tx: number;
  tz: number;
  t: number;
  fly: number;
  hit: boolean;
  kind: "gun" | "at" | "auto";
}
/** Đạn cầu vồng: pháo, rocket, khói, lựu đạn khói. */
export interface Round {
  id: number;
  x: number;
  z: number;
  x0: number;
  z0: number;
  t: number;
  fly: number;
  kind: "he" | "smoke" | "rocket" | "naval" | "cruise";
  side: Side;
  from: number;
  load: Volley | null;
  small?: boolean;
}

export interface Raising {
  side: Side;
  template: string;
  general: string;
  name: string;
  at: number;
  x: number;
  z: number;
  prov: number;
}

export interface WorldSetup {
  map: MapDef;
  seed: number;
}

type System = (w: World) => void;
const sideState = (side: Side): SideState => ({ side, pack: "none", money: 0, income: 0, spent: 0, rep: START.rep, justiceUntil: -1, justiceUsed: false, energy: false, cars: 0, men: 0, missiles: 0, skyUntil: -1, scale: {}, helis: START.helis, generals: ["Duty Officer"], fallen: [] });

export class World {
  t = 0;
  tick = 0;
  readonly rng: Rng;
  readonly map: Terrain;
  readonly paths: PathFinder;
  /** mọi đơn vị mặt đất; chỉ số = id */
  readonly units: Unit[] = [];
  readonly bns: Battalion[] = [];
  readonly divs: Division[] = [];
  readonly known: [Map<number, Intel>, Map<number, Intel>] = [new Map(), new Map()];
  readonly danger: [Float32Array, Float32Array];
  readonly works: Work[] = [];
  readonly wrecks: Unit[] = [];
  readonly structs: Struct[] = [];
  /** ai đánh sập công trình thứ i */
  readonly hurtBy: Record<number, Side | -1> = {};
  /** công trình mà quân bộ phải bắn phá theo lệnh màn chơi */
  readonly marked = new Set<number>();
  onStructDown: ((s: Struct, by: Side | -1) => void) | null = null;
  smokes: Smoke[] = [];
  shells: Shell[] = [];
  rounds: Round[] = [];
  volleys: Volley[] = [];
  /** loạt đang nổ, để ghi công */
  load: Volley | null = null;
  ev: Ev[] = [];
  /** giá trị quân đã mất của mỗi bên */
  readonly lost: [number, number] = [0, 0];
  /** hệ số tầm nhìn (đêm, mưa, tuyết), tốc độ xe, tốc độ lính */
  sightK = 1;
  carK = 1;
  footK = 1;
  night = false;
  readonly sky: Sky = { season: "mild", wave: "none", waveUntil: 0, day: 1, hour: 10, light: 1, night: false, winter: false };
  readonly provs: Province[] = [];
  readonly sides: [SideState, SideState] = [sideState(0), sideState(1)];
  /** nhà của mỗi phe: chỗ rút về, hướng quay lưng */
  readonly homes: [P2, P2] = [{ x: 0, z: 0 }, { x: 0, z: 0 }];
  /** nước nào đang không đánh với ta */
  readonly peace = new Set<Nation>([3]);
  /** hệ thống gắn thêm: hậu cần, không quân, kịch bản... chạy sau quân bộ */
  readonly systems: System[] = [];
  /** điểm trên bản đồ mà địch chắc có mắt canh dù chưa thấy ai (điểm chiếm, tháp) */
  watch: { x: number; z: number; side: Side; r: number }[] = [];
  /** mắt nhìn tạm thời: vệ tinh, máy bay quét, đội trinh sát, tàu */
  readonly eyes: { x: number; z: number; r: number; side: Side; until: number }[] = [];
  roundId = 0;
  rockets = 0;
  /** nổ lan sang thứ khác ngoài quân bộ: công trình, tàu, cầu (gắn bởi các hệ thống sau) */
  skyFire: ((u: Unit) => boolean) | null = null;
  blast: ((x: number, z: number, R: number, men: number, cars: number, by: Unit | null, bomb: 0 | 1 | 2) => void) | null = null;
  over: { winner: Side | -1; why: string; at: number } | null = null;

  // ---------- tầng chiến lược (gắn trong game.ts) ----------
  weather!: Weather;
  supply!: Supply;
  air!: Air;
  recon!: Recon;
  abilities!: Abilities;
  staff!: Staff;
  navy: Navy | null = null;
  diplomacy: Diplomacy | null = null;
  nukes!: Nukes;
  readonly orbital = new Orbitals(this);
  script: Script | null = null;
  readonly brains: [Commander | null, Commander | null] = [null, null];
  /** đường thắng nào đang bật; sông mất cầu thì có sửa lại được không */
  readonly rules = { points: true, hq: true, ports: true, fixBridges: true, income: true, raise: true, build: true, recon: true, dip: false };
  /** phe nào đang khóa pháo quanh nhà dân: pháo, rocket và bom không rơi vào chỗ có nhà còn đứng */
  readonly mindful: [boolean, boolean] = [false, false];
  /** công trình màn này chưa cho xây */
  readonly noBuild = new Set<StructKind>();
  /** việc trinh sát màn này chưa có: scan, team, sweep, spy, counter, sat */
  readonly noRecon = new Set<string>();
  /** sư đoàn đang tập hợp, chưa ra bàn */
  raising: Raising[] = [];
  /** công trình đang xây: chỉ số và tổng số giây */
  building: { i: number; time: number }[] = [];
  /** ai đang giữ đủ hai phần ba số điểm, từ lúc nào; tương tự với cảng */
  lead: { side: Side; since: number } | null = null;
  portLead: { side: Side; since: number } | null = null;

  private readonly hash: [Unit[][], Unit[][]];
  private readonly hw: number;
  private readonly hh: number;
  private readonly talk = new Map<string, number>();
  private readonly job: [{ list: Intel[]; i: number; buf: Float32Array } | null, { list: Intel[]; i: number; buf: Float32Array } | null] = [null, null];
  private readonly recent: [Intel[], Intel[]] = [[], []];

  constructor(setup: WorldSetup) {
    this.rng = new Rng(setup.seed * 7919 + 13);
    this.map = new Terrain(setup.map);
    this.paths = new PathFinder(this.map);
    const n = this.map.cx * this.map.cz;
    this.danger = [new Float32Array(n), new Float32Array(n)];
    this.hw = Math.ceil(this.map.w / HASH);
    this.hh = Math.ceil(this.map.h / HASH);
    this.hash = [Array.from({ length: this.hw * this.hh }, () => []), Array.from({ length: this.hw * this.hh }, () => [])];
    this.setProvinces();
    for (const s of setup.map.structs ?? []) addStruct(this, s);
    this.blast = (x, z, R, men, cars, by, bomb) => {
      blastStructs(this, x, z, R, men, cars, by ? by.side : -1, bomb);
      this.orbital.blast(x, z, R, cars);
    };
  }
  private setProvinces(): void {
    const { map } = this;
    map.def.provinces.forEach((p, id) => {
      const owner = p.owner;
      this.provs.push({ id, name: p.name, x: p.x, z: p.z, kind: p.kind, value: PROV_VALUE[p.kind], owner, nation: p.nation ?? (owner < 0 ? 3 : owner), taker: -1, hold: 0, r: p.kind === "city" || p.kind === "port" ? PROV_R.big : PROV_R.small, near: [], foughtAt: -99, takenAt: -99, hurtUntil: -1, burnUntil: -1 });
    });
    const link = this.provs.map(() => new Set<number>());
    for (let j = 0; j < map.cz; j++)
      for (let i = 0; i < map.cx; i++) {
        const a = map.prov[j * map.cx + i];
        if (a === 255) continue;
        for (const k of [i + 1 < map.cx ? j * map.cx + i + 1 : -1, j + 1 < map.cz ? (j + 1) * map.cx + i : -1]) {
          const b = k < 0 ? 255 : map.prov[k];
          if (b !== 255 && b !== a) {
            link[a].add(b);
            link[b].add(a);
          }
        }
      }
    this.provs.forEach((p, i) => (p.near = [...link[i]].sort((a, b) => a - b)));
    for (const s of [0, 1] as const) {
      const own = this.provs.filter((p) => p.owner === s);
      const h = own.find((p) => p.kind === "base") ?? own[0];
      this.homes[s] = h ? { x: h.x, z: h.z } : { x: s ? map.w - 40 : 40, z: map.h / 2 };
    }
  }

  rand(a: number, b: number): number {
    return a + this.rng.next() * (b - a);
  }

  // ---------- quân ----------
  addBattalion(div: Division, kind: UnitKind, name: string, x: number, z: number, hx: number, full = UNITS[kind].size): Battalion {
    const b = new Battalion(this.bns.length, div.side, div.nation, kind, div, name, full, x, z, hx);
    this.bns.push(b);
    div.all.push(b);
    return b;
  }
  addUnit(b: Battalion, i: number, x: number, z: number): Unit {
    const k = b.kind;
    const p = this.map.snap(k === "inf" ? 1 : 0, x, z);
    const u = new Unit(this.units.length, k, b.side, b.nation, b, i, p.x, p.z, b.side ? -1.5707963 : 1.5707963, UNITS[k].hp);
    u.reload = this.rand(0, 1);
    u.thinkAt = this.t + this.rand(0, 0.5);
    u.smoke = UNITS[k].smoke;
    if (k === "inf") {
      u.role = SQUAD[i % SQUAD.length];
      u.squad = Math.floor(i / SQUAD.length);
      u.ammo = u.role === "mg" ? RIFLE.mg.mag : RIFLE.mag;
    }
    this.units.push(u);
    b.units.push(u);
    return u;
  }
  alive(b: Battalion): Unit[] {
    return b.units.filter((u) => u.up);
  }
  hostile(a: { side: Side; nation: Nation }, b: { side: Side; nation: Nation }): boolean {
    return a.side !== b.side && !this.peace.has(a.nation) && !this.peace.has(b.nation);
  }

  // ---------- ai ở gần ----------
  /** người đang nằm bị thương */
  readonly fallen: Unit[] = [];
  private rehash(): void {
    for (const s of this.hash) for (const c of s) c.length = 0;
    this.fallen.length = 0;
    for (const u of this.units) if (u.act.k === "down" && u.hp > 0 && u.ride < 0) this.fallen.push(u);
    for (const u of this.units) if (u.up && u.ride < 0) this.hash[u.side][clamp(Math.floor(u.z / HASH), 0, this.hh - 1) * this.hw + clamp(Math.floor(u.x / HASH), 0, this.hw - 1)].push(u);
  }
  near(side: Side, x: number, z: number, r: number): Unit[] {
    const out: Unit[] = [];
    const j1 = Math.min(this.hh - 1, Math.floor((z + r) / HASH));
    const i1 = Math.min(this.hw - 1, Math.floor((x + r) / HASH));
    for (let j = Math.max(0, Math.floor((z - r) / HASH)); j <= j1; j++)
      for (let i = Math.max(0, Math.floor((x - r) / HASH)); i <= i1; i++)
        for (const u of this.hash[side][j * this.hw + i]) if (u.hp > 0 && (u.x - x) * (u.x - x) + (u.z - z) * (u.z - z) < r * r) out.push(u);
    return out;
  }

  // ---------- điều đã biết ----------
  /** Địch phe này đã thấy trong vòng `age` giây, ở quanh (x, z). */
  foes(side: Side, x: number, z: number, r: number, age = 9): Intel[] {
    const out: Intel[] = [];
    for (const k of this.recent[side]) if (this.t - k.t < age && (k.x - x) * (k.x - x) + (k.z - z) * (k.z - z) < r * r && this.units[k.id].up) out.push(k);
    return out;
  }
  allFoes(side: Side, age: number): Intel[] {
    return this.recent[side].filter((k) => this.t - k.t < age && this.units[k.id].up);
  }
  learn(side: Side, u: Unit, blur = 0): void {
    this.known[side].set(u.id, { id: u.id, x: u.x + (blur ? this.rand(-blur, blur) : 0), z: u.z + (blur ? this.rand(-blur, blur) : 0), t: this.t, kind: u.kind, a: u.a, hp: u.hp, v: Math.abs(u.v), back: u.back, div: u.bn.div.id });
  }
  power(list: readonly { kind: string; hp: number }[]): number {
    let s = 0;
    for (const u of list) s += (UNITS[u.kind as UnitKind]?.worth ?? 0.5) * (u.kind === "inf" ? 1 : 0.4 + (0.6 * u.hp) / UNITS[u.kind as UnitKind].hp);
    return s;
  }
  /** Nhìn thấy nhau, tính cả khói. */
  sees(x1: number, z1: number, h1: number, x2: number, z2: number, h2: number, woods: number = WOODS_SEE): boolean {
    if (this.smokes.length) {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const L = dx * dx + dz * dz || 1;
      for (const k of this.smokes) {
        if (k.r <= 1.5) continue;
        const u = clamp(((k.x - x1) * dx + (k.z - z1) * dz) / L, 0, 1);
        const a = x1 + dx * u - k.x;
        const b = z1 + dz * u - k.z;
        if (a * a + b * b < k.r * k.r * 0.64) return false;
      }
    }
    return this.map.clear(x1, z1, h1, x2, z2, h2, woods);
  }
  private look(u: Unit): void {
    const S = UNITS[u.kind];
    const B = this.known[u.side];
    const eye = u.alt > 1 ? u.alt + 2 : u.vehicle ? 2.3 : u.cover?.work !== undefined ? 1.9 : u.stand > 0.5 ? 1.6 : 1.2;
    u.seen.length = 0;
    const far = S.sight * this.sightK;
    for (const e of this.near((1 - u.side) as Side, u.x, u.z, far)) {
      if (!this.hostile(u, e)) continue;
      const d = dist(u, e);
      const fired = this.t - e.shotAt < SIGHT.fired;
      if (d > far * (e.vehicle || fired ? 1 : SIGHT.man)) continue;
      if (!this.sees(u.x, u.z, eye, e.x, e.z, e.alt > 1 ? e.alt : e.vehicle ? 2.1 : 1.4, fired ? SIGHT.wood.fired : d < SIGHT.near ? SIGHT.wood.near : SIGHT.wood.far)) continue;
      const old = B.get(e.id);
      if (!old || this.t - old.t > 14) {
        if (!this.foes(u.side, e.x, e.z, 40, 14).length) {
          this.ev.push({ k: "spot", id: u.id, side: u.side, x: e.x, z: e.z });
          if (u.kind === "inf") this.signal(u, "point", e.x, e.z);
          this.say(u, e.vehicle ? "Thiết giáp địch!" : "Bộ binh địch!", 2, 9);
        }
      }
      this.learn(u.side, e);
      u.seen.push(e.id);
    }
  }
  private updateDanger(): void {
    for (const s of [0, 1] as const) {
      let j = this.job[s];
      if (!j) {
        if ((this.tick + s * 15) % 30 !== 0) continue;
        const list = this.recent[s].filter((e) => this.t - e.t < 25 && (e.kind === "tank" || e.kind === "ifv" || e.id % 3 === 0)).slice(0, 60);
        for (const p of this.watch) if (p.side !== s) list.push({ id: 0, x: p.x, z: p.z, t: 0, kind: "ghost", a: 0, hp: 1, v: 0, back: false, div: -1, guess: true });
        j = this.job[s] = { list, i: 0, buf: new Float32Array(this.danger[s].length) };
      }
      const { map } = this;
      for (let n = 0; n < 4 && j.i < j.list.length; n++) {
        const e = j.list[j.i++];
        const big = e.kind === "tank" || e.guess;
        const R = (big ? 62 : 42) * this.sightK;
        for (let b = Math.max(0, Math.floor((e.z - R) / COARSE)); b <= Math.min(map.cz - 1, Math.floor((e.z + R) / COARSE)); b++)
          for (let a = Math.max(0, Math.floor((e.x - R) / COARSE)); a <= Math.min(map.cx - 1, Math.floor((e.x + R) / COARSE)); a++) {
            const x = (a + 0.5) * COARSE;
            const z = (b + 0.5) * COARSE;
            if ((x - e.x) * (x - e.x) + (z - e.z) * (z - e.z) < R * R && map.clear(e.x, e.z, 2, x, z, 1.6)) j.buf[b * map.cx + a] += big ? 1 : 0.5;
          }
      }
      if (j.i >= j.list.length) {
        this.danger[s].set(j.buf);
        this.job[s] = null;
      }
    }
  }
  route(l: Layer, side: Side, from: P2, x: number, z: number, K = 0): Path | null {
    return this.paths.find(l, from, x, z, K, this.danger[side]);
  }

  // ---------- lời nói, ra hiệu ----------
  say(u: Unit | null | undefined, text: string, pri = 0, gap = 5): void {
    if (!u) return;
    const key = u.side + text;
    if (this.t < (this.talk.get(key) ?? -99) + gap) return;
    this.talk.set(key, this.t);
    this.ev.push({ k: "say", id: u.id, side: u.side, text, pri, x: u.x, z: u.z });
  }
  /** Tin cho Tư lệnh. side null: cả hai phe đều biết. pri 7 trở lên thì tự bật và nằm lại tới khi đọc. */
  news(side: Side | null, kind: string, text: string, pri: number, x?: number, z?: number, id?: number): void {
    this.ev.push({ k: "news", side: side ?? undefined, kind, text, pri, x, z, id });
  }
  signal(u: Unit, k: "point" | "go", x: number, z: number): void {
    if (u.kind === "inf") u.sign = { k, t: 0, x, z };
  }
  putSmoke(x: number, z: number, r = 6): void {
    this.smokes.push({ x, z, r: 0, R: r, t: 0, life: SMOKE.life });
    this.ev.push({ k: "smoke", x, z, r });
  }
  /** Xe tự thả khói che mình trước mặt địch. */
  popSmoke(u: Unit, foes: readonly P2[]): boolean {
    if (u.smoke <= 0 || !foes.length) return false;
    u.smoke--;
    const e = foes.reduce((a, b) => (dist(a, u) < dist(b, u) ? a : b));
    const d = dist(e, u) || 1;
    const fx = (e.x - u.x) / d;
    const fz = (e.z - u.z) / d;
    for (const s of [-1, 1]) this.putSmoke(u.x + fx * 8 + fz * 3.6 * s, u.z + fz * 8 - fx * 3.6 * s, SMOKE.car);
    return true;
  }
  fireMission(b: Battalion | undefined, m: FireMission): void {
    if (b && this.alive(b).length) b.queue.push({ ...m, x: clamp(m.x, 4, this.map.w - 4), z: clamp(m.z, 4, this.map.h - 4) });
  }

  // ---------- NHỊP CHÍNH ----------
  step(): void {
    this.t = ++this.tick * DT;
    const T = this.tick;
    for (const u of this.units) {
      u.px = u.x;
      u.pz = u.z;
      u.pa = u.a;
      u.pta = u.ta;
    }
    this.rehash();
    if (T % 5 === 0)
      for (const s of [0, 1] as const) {
        const list = (this.recent[s] = []) as Intel[];
        for (const k of this.known[s].values()) if (this.t - k.t < 60 && this.units[k.id].up) list.push(k);
      }
    this.updateDanger();
    updateShots(this);
    for (const u of this.units) if (u.up && u.ride < 0 && (T + u.id) % 5 === 0) this.look(u);
    for (const d of this.divs) if (!d.dead && (T + d.id * 3) % 10 === 0) thinkGeneral(this, d);
    if (T % 10 === 4) for (const b of this.bns) weigh(this, b);
    for (const b of this.bns)
      if ((T + b.id) % 5 === 0 && !b.div.away) {
        const us = this.alive(b);
        if (!us.length) continue;
        if (b.kind === "tank" || b.kind === "ifv") thinkArmor(this, b, us);
        else if (b.kind === "inf") thinkInfantry(this, b, us);
        else if (b.kind === "arty" || b.kind === "rocket" || b.kind === "aa") thinkGuns(this, b, us);
      }
    clearLanes(this);
    for (const u of this.units) if (u.hp > 0 && u.ride < 0) u.vehicle ? runVehicle(this, u) : runSoldier(this, u);
    separate(this);
    if (T % 10 === 0) tickWorks(this);
    tickBases(this);
    for (const s of this.systems) s(this);
  }

  hashState(): number {
    let h = 2166136261;
    const f = (v: number): void => {
      h = Math.imul(h ^ Math.floor(v * 100), 16777619);
    };
    for (const u of this.units) {
      f(u.x);
      f(u.z);
      f(u.hp);
    }
    this.navy?.hash(f);
    this.orbital.hash(f);
    f(this.rng.s);
    return h >>> 0;
  }
}
