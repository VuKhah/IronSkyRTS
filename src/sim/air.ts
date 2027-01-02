/**
 * KHÔNG QUÂN: mỗi máy bay là một chiếc thật. Cất cánh, bay, hết đạn thì về nạp, bị bắn rơi là mất hẳn.
 * Tướng không quân soạn từng đợt: thử 16 hướng vào, dập phòng không trước, chờ ngoài tầm, ước lượng tổn thất; quá mức chịu được thì không bay.
 */
import { FX_TIME } from "../content/effects";
import { GENERALS, type GeneralSpec, GUN_CALL, TALENT } from "../content/generals";
import { HAND_FLY, PATROL, PLANE_CRASH, PLANE_EVADE, PLANE_EYE, PLANE_V, type PlaneKind, PLANES, WING } from "../content/planes";
import { WAVE_FLY } from "../content/seasons";
import { FOOT } from "../content/units";
import { AAM_FIRE, AIR_PRIZE, ARM_FIRE, BOMB, CRUISE_RAID, EXPLOSION, PLANE_GUN } from "../content/weapons";
import { nearHome } from "./artillery";
import { working } from "./bases";
import { dig, explode } from "./combat";
import { shield } from "./effects";
import { compass } from "./engineer";
import { centerOf, clamp, datan2, dcos, dexp, dist, dsin, len, type P2, wrap } from "./fmath";
import { falls, Flak, type Flyer, STRUCT_KEY, type Threat } from "./flak";
import { exploit, tell } from "./general";
import { Helis } from "./helis";
import { type Pt, stripOf } from "./mapdef";
import { driveTo } from "./vehicles";
import { sendTo } from "./infantry";
import type { Intel, Nation, Proposal, Side, Unit, Volley } from "./types";
import { DT, type World } from "./world";

export type PlaneState = "park" | "taxi" | "roll" | "fly" | "home" | "brake" | "taxiin" | "refit" | "fall" | "gone";
export type Job =
  | { k: "bomb"; j: number; diving?: boolean }
  | { k: "sead"; key: number }
  | { k: "guard" }
  | { k: "chase"; t: number }
  | { k: "patrol"; x: number; z: number; until: number; s: number }
  | { k: "out"; x: number; z: number; until: number }
  /** bay theo đường tới một chỗ, lượn nhìn một lúc rồi về */
  | { k: "scout"; x: number; z: number; track: P2[]; line: Pt[]; until: number };
/** Khóa bom quanh nhà dân: dải bom rộng hơn vệt pháo nên chừa xa hơn. */
const HOME_PAD = 24;

export interface Aim {
  x: number;
  z: number;
  name: string;
  struct?: number;
  bridge?: number;
  ship?: number;
  /** một điểm trên đất (đoạn ray, cây cầu tạm): cứ ném đúng chỗ, không tìm quân ở quanh */
  spot?: boolean;
  /** số mục tiêu thấy được ở đó */
  n?: number;
}
export interface StrikePlan {
  ok: boolean;
  why: string;
  /** chưa ai nhìn quanh mục tiêu: có thể còn phòng không chưa biết */
  blind: boolean;
  aim: Aim;
  hx: number;
  hz: number;
  /** chỗ tập hợp, điểm vào, điểm ra */
  form: P2;
  ip: P2;
  out: P2;
  /** lệnh thẳng của Tư lệnh: bám đường này, tướng chỉ báo chứ không bỏ đợt */
  hand?: Hand;
  bombers: number[];
  sead: { plane: number; key: number }[];
  guards: number[];
  /** ước lượng mất mấy chiếc trên tổng số */
  loss: number;
  n: number;
  block: Threat[];
}
/** Điều Tư lệnh tự quyết: mấy chiếc hay đúng những chiếc nào, bay đường nào. Bỏ trống thì để tướng. */
export interface Wish {
  n?: number;
  team?: readonly number[];
  path?: readonly Pt[];
}
export interface Hand {
  /** đường phải bám, các điểm cách đều; tới điểm thứ `ip` thì vào bom, qua mục tiêu còn kéo dài một quãng */
  track: P2[];
  /** mục tiêu lúc ra lệnh: quân địch nhích đi bao nhiêu thì đoạn cuối lệch theo bấy nhiêu */
  at: P2;
  ip: number;
  /** vệt máy bay sẽ bay thật, tính trước bằng đúng phép lái: vẽ cái này thì thấy sao bay vậy */
  line: Pt[];
  /** điều tướng muốn Tư lệnh biết trước khi bay */
  warn: string[];
  /** quân ta đã ở dưới vệt bom ngay lúc ra lệnh, Tư lệnh biết mà vẫn đánh */
  risky: boolean;
}
/** Nhịp giữa hai điểm trên đường bám. */
const STEP = 14;
/** Đoạn cuối bay thẳng vào mục tiêu: tướng tự chọn đường thì dài cho chắc; Tư lệnh vẽ thì ngắn nhất có thể, để giữ đúng nét. */
const RUN_IN = 140;
const RUN_MIN = 70;
export interface Strike extends StrikePlan {
  i: number;
  /** quá chừng này giây mà chưa ném thì bỏ đợt */
  patience: number;
  phase: string;
  t0: number;
  phaseAt: number;
  team: number[];
  dropped: number;
  moved: number;
  hold: boolean;
  near: boolean;
  exploitAt: number;
  load: Volley | null;
  lines: { pts: Pt[]; kind: "air" | "sead" }[];
}

export class Plane implements Flyer {
  px: number;
  py: number;
  pz: number;
  pa: number;
  pb = 0;
  pn = 0;
  b = 0;
  n = 0;
  v = 0;
  hp: number;
  state: PlaneState = "park";
  job: Job | null = null;
  shots: number;
  flares: number;
  delay = 0;
  until = 0;
  stage = 0;
  /** đang bám tới điểm thứ mấy của đường, và đã kẹt ở đó mấy nhịp */
  leg = 0;
  hang = 0;
  dodgeA = 0;
  dodgeT = 0;
  next = 0;
  fired = -99;
  dropped = false;
  passed = false;
  round = false;
  arms = false;
  over = 0;
  target: Flyer | null = null;
  fallV = 0;
  spinA = 1;
  hitAt = -9;
  constructor(
    readonly id: number,
    readonly kind: PlaneKind,
    readonly wing: Wing,
    readonly slot: number,
    public x: number,
    public y: number,
    public z: number,
    public a: number
  ) {
    this.px = x;
    this.py = y;
    this.pz = z;
    this.pa = a;
    this.hp = PLANES[kind].hp;
    this.shots = PLANES[kind].shots;
    this.flares = PLANES[kind].flares;
  }
  get side(): Side {
    return this.wing.side;
  }
  get live(): boolean {
    return this.state === "fly" || this.state === "home" || (this.state === "roll" && this.y > 4);
  }
  get ok(): boolean {
    return this.state !== "fall" && this.state !== "gone";
  }
  get prize(): number {
    return this.kind === "valk" ? (this.job?.k === "bomb" && this.job.diving ? AIR_PRIZE.bombing : AIR_PRIZE.valk) : AIR_PRIZE.falcon;
  }
  hurt(dmg: number, _by: Side | -1, _key: number, kind: string): void {
    this.wing.air.hitPlane(this, dmg, _by, _key, kind);
  }
}

export interface Wing {
  id: number;
  side: Side;
  nation: Nation;
  name: string;
  general: string;
  air: Air;
  /** căn cứ: công trình thứ mấy; -1 là bay vào từ ngoài bản đồ; -2 là trên tàu sân bay */
  base: number;
  ship: number;
  edge: P2;
  planes: Plane[];
  reserve: Record<PlaneKind, number>;
  /** các đợt đang bay; tướng tự mở thì mỗi lúc một đợt, Tư lệnh thì bao nhiêu cũng được */
  strikes: Strike[];
  readonly strike: Strike | null;
  proposal: Proposal | null;
  thinkAt: number;
  scrambleAt: number;
  patrolAt: number;
  restAt: number;
  refillAt: number;
  begAt: number;
  lost: number;
  dead: boolean;
  /** việc đang làm, để hiện trên ký hiệu */
  doing: string;
  /** Tư lệnh giao canh trời ở đâu, tới lúc nào */
  cap: { x: number; z: number; until: number } | null;
  hold: boolean;
  /** nằm đất theo kịch bản (sân bay ngập, hết dầu bay...) tới lúc nào, vì sao */
  wet: { until: number; why: string } | null;
}

const spec = (K: Wing): GeneralSpec => GENERALS[K.general] ?? GENERALS["Duty Officer"];

export class Air {
  readonly wings: Wing[] = [];
  readonly planes: Plane[] = [];
  readonly flak: Flak;
  readonly helis: Helis;
  bombs: { x: number; z: number; x0: number; y0: number; z0: number; at: number; born: number; load: Volley | null; side: Side }[] = [];

  constructor(readonly w: World) {
    this.flak = new Flak(w);
    this.helis = new Helis(w, this);
    w.skyFire = (u) => this.flak.truck(u);
  }
  addWing(o: { side: Side; nation?: Nation; name: string; general: string; base?: string; ship?: number; edge?: P2; falcon: number; valk: number; reserve?: [number, number] }): Wing {
    const { w } = this;
    const base = o.ship !== undefined ? -2 : o.base ? w.structs.findIndex((s) => s.sid === o.base) : -1;
    const K: Wing = {
      id: this.wings.length, side: o.side, nation: o.nation ?? o.side, name: o.name, general: o.general, air: this, base, ship: o.ship ?? -1,
      edge: o.edge ?? { x: o.side ? w.map.w + 70 : -70, z: w.map.h / 2 }, planes: [], reserve: { falcon: o.reserve?.[0] ?? WING.reserve, valk: o.reserve?.[1] ?? WING.reserve },
      strikes: [], get strike() { return this.strikes[0] ?? null; }, proposal: null, thinkAt: 14 + o.side * 5, scrambleAt: 0, patrolAt: 20, restAt: 0, refillAt: 0, begAt: 0, lost: 0, dead: false, doing: "Trực chiến", cap: null, hold: false, wet: null
    };
    this.wings.push(K);
    for (let i = 0; i < o.falcon; i++) this.addPlane(K, "falcon", i);
    for (let i = 0; i < o.valk; i++) this.addPlane(K, "valk", i + o.falcon);
    return K;
  }
  private addPlane(K: Wing, kind: PlaneKind, slot: number): Plane {
    const p = this.slot(K, slot);
    const m = new Plane(this.planes.length, kind, K, slot, p.x, p.y, p.z, p.a);
    this.planes.push(m);
    K.planes.push(m);
    return m;
  }

  // ---------- sân bay ----------
  /** Đường băng chạy theo hướng đông tây, ngay trước nhà chứa máy bay. */
  runway(K: Wing): { x: number; z: number; dir: number; y: number; deck: boolean } {
    const { w } = this;
    if (K.base >= 0) {
      const s = w.structs[K.base];
      const R = stripOf(w.map.h, s);
      return { x: R.x, z: R.z, dir: s.x < w.map.w / 2 ? 1 : -1, y: this.flak.floor(R.x, R.z), deck: false };
    }
    if (K.base === -2 && w.navy) {
      const h = w.navy.ships[K.ship];
      return { x: h.x, z: h.z, dir: 1, y: 6, deck: true };
    }
    return { ...K.edge, dir: K.edge.x < w.map.w / 2 ? 1 : -1, y: 20, deck: true };
  }
  slot(K: Wing, i: number): { x: number; y: number; z: number; a: number } {
    const R = this.runway(K);
    if (R.deck) return { x: R.x, y: R.y, z: R.z, a: R.dir > 0 ? 1.57 : -1.57 };
    const s = this.w.structs[K.base];
    const side = R.z > s.z ? 1 : -1;
    const x = R.x + (i - 3) * 9.5 * R.dir;
    const z = R.z - side * 9.5;
    return { x, y: this.flak.floor(x, z), z, a: side > 0 ? 0 : 3.1416 };
  }
  baseOk(K: Wing): boolean {
    if (K.dead) return false;
    if (K.base >= 0) {
      const s = this.w.structs[K.base];
      return s.side === K.side && working(this.w, s);
    }
    if (K.base === -2) return !!this.w.navy && this.w.navy.ships[K.ship].hp > 0;
    return true;
  }
  flyK(): number {
    return WAVE_FLY[this.w.sky.wave];
  }

  // ---------- NHỊP ----------
  tick(): void {
    const { w, flak } = this;
    for (const m of this.planes) {
      m.px = m.x;
      m.py = m.y;
      m.pz = m.z;
      m.pa = m.a;
      m.pb = m.b;
      m.pn = m.n;
    }
    if (w.tick % 3 === 0) {
      flak.gather([...this.planes, ...this.helis.list, ...w.recon.flights]);
      flak.look();
      this.spy();
    }
    flak.towers();
    for (const K of this.wings) {
      if (K.dead) continue;
      if ((w.tick + K.id * 5) % 10 === 0) this.think(K);
      for (const D of [...K.strikes]) this.runStrike(K, D);
    }
    for (const m of this.planes) if (m.state !== "gone" && m.state !== "park") this.fly(m);
    this.helis.tick();
    this.dropBombs();
    flak.fly();
  }
  /** Máy bay đang bay thì thấy xe địch bên dưới; không thấy người, không thấy trong rừng. */
  private spy(): void {
    const { w } = this;
    const k = w.sky.wave === "storm" || w.sky.wave === "blizzard" ? PLANE_EYE.bad : 1;
    for (const m of this.planes) {
      if (!m.live || !w.map.inside(m.x, m.z)) continue;
      for (const e of w.near((1 - m.side) as Side, m.x, m.z, PLANE_EYE.cars * k)) if (e.vehicle && !w.map.inForest(e.x, e.z) && w.hostile({ side: m.side, nation: m.wing.nation }, e)) w.learn(m.side, e);
      if (w.tick % 9 === 0) for (const s of w.structs) if (s.side !== m.side && s.seen[m.side] < 0 && dist(s, m) < PLANE_EYE.structs * k) (s.seen[m.side] = w.t), w.ev.push({ k: "found", id: s.i, x: s.x, z: s.z, side: m.side, kind: s.kind, text: s.name, pri: 4 });
    }
  }

  hitPlane(m: Plane, dmg: number, by: Side | -1, key: number, _kind: string): void {
    if (!m.ok) return;
    const { w } = this;
    dmg *= shield(PLANES[m.kind].tags);
    m.hp -= dmg;
    if (dmg > 1.6) m.hitAt = w.t;
    if (key >= 0 && key < 300000 && by >= 0) {
      const u = key < STRUCT_KEY ? w.units[key] : key < 200000 ? w.structs[key - STRUCT_KEY] : null;
      if (u) this.flak.threats[m.side].set(key, { key, x: u.x, z: u.z, r: key >= STRUCT_KEY && w.structs[key - STRUCT_KEY].kind === "sam" ? 108 : 55, t: w.t });
    }
    if (m.hp > 0) return;
    m.hp = 0;
    m.state = "fall";
    m.spinA = w.rng.next() < 0.5 ? -1 : 1;
    m.fallV = 0;
    m.job = null;
    m.wing.lost++;
    w.lost[m.side] += WING.worth;
    w.ev.push({ k: "planedown", id: m.id, x: m.x, z: m.z, y: m.y, side: m.side, kind: m.kind });
    w.news(m.side, "planedown", `Mất một ${PLANES[m.kind].short}.`, 4, m.x, m.z);
  }

  // ==================== TƯỚNG KHÔNG QUÂN ====================
  ready(K: Wing, kind: PlaneKind): Plane[] {
    return K.planes.filter((m) => m.kind === kind && m.state === "park" && m.hp > PLANES[kind].hp * WING.ready);
  }
  tellWing(K: Wing, text: string, pri = 5, x?: number, z?: number): void {
    const R = this.runway(K);
    this.w.ev.push({ k: "general", id: 1000 + K.id, side: K.side, text, pri, x: x ?? R.x, z: z ?? R.z, who: K.general });
  }
  private threatsOf(K: Wing): Threat[] {
    return this.flak.live(K.side);
  }
  /** Số giây nằm trong lưới lửa của từng bệ, tính theo tốc độ máy bay ném bom. */
  private expose(pts: P2[], L: readonly Threat[]): number[] {
    const out = L.map(() => 0);
    for (let i = 1; i < pts.length; i++) {
      const d = dist(pts[i - 1], pts[i]);
      const n = Math.max(1, Math.ceil(d / 9));
      for (let k = 0; k < n; k++) {
        const x = pts[i - 1].x + ((pts[i].x - pts[i - 1].x) * k) / n;
        const z = pts[i - 1].z + ((pts[i].z - pts[i - 1].z) * k) / n;
        L.forEach((p, j) => {
          const q = len(p.x - x, p.z - z);
          if (q < p.r) out[j] += ((1 - q / p.r) * d) / n / PLANES.valk.speed;
        });
      }
    }
    return out;
  }
  /** Quân ta nằm trong dải bom. Dải bom là hình chữ nhật dọc hướng bay. */
  private under(side: Side, q: P2, hx: number, hz: number, n: number, more = 0): Unit[] {
    return this.w.near(side, q.x, q.z, 48 + more).filter((u) => {
      const x = u.x - q.x;
      const z = u.z - q.z;
      const l = -x * hz + z * hx;
      return Math.abs(x * hx + z * hz) < 25 + more && l > -(n > 2 ? 20 : 9) - more && l < (n > 1 ? 20 : 9) + more;
    });
  }
  /** Lọc đường người chơi vẽ: bỏ điểm hỏng, kéo về trong rìa, cắt phần vẽ quá mục tiêu. */
  private clean(path: readonly Pt[] | undefined, aim: P2): P2[] {
    const { w } = this;
    const L: P2[] = [];
    for (const q of (path ?? []).slice(0, 160)) {
      if (!Number.isFinite(q[0]) || !Number.isFinite(q[1])) continue;
      const p = { x: clamp(q[0], -40, w.map.w + 40), z: clamp(q[1], -40, w.map.h + 40) };
      if (!L.length || dist(L[L.length - 1], p) > 4) L.push(p);
    }
    let end = L.length;
    for (let i = 0; i < L.length; i++) if (dist(L[i], aim) < 45 && (end === L.length || dist(L[i], aim) < dist(L[end - 1], aim))) end = i + 1;
    return L.slice(0, end);
  }
  /** Chia lại một đường thành các điểm cách đều. */
  private even(L: readonly P2[]): P2[] {
    const out: P2[] = [{ ...L[0] }];
    let left = STEP;
    for (let i = 1; i < L.length; i++) {
      const a = L[i - 1];
      const b = L[i];
      const d = dist(a, b);
      let s = left;
      for (; s <= d; s += STEP) out.push({ x: a.x + ((b.x - a.x) * s) / d, z: a.z + ((b.z - a.z) * s) / d });
      left = s - d;
    }
    out.push({ ...L[L.length - 1] });
    return out;
  }
  /** Điểm cần hướng mũi tới để bám đường. Dùng chung cho máy bay thật và cho phép tính vệt bay trước. */
  private guide(m: { x: number; z: number; leg: number; hang: number }, T: readonly P2[]): P2 {
    const was = m.leg;
    while (m.leg < T.length - 1 && dist(m, T[m.leg + 1]) <= dist(m, T[m.leg])) m.leg++;
    m.hang = m.leg === was ? m.hang + 1 : 0;
    // lượn mãi không tới được một điểm quá gấp thì bỏ nó, đi tiếp
    if (m.hang > 12 && m.leg < T.length - 1) {
      m.leg++;
      m.hang = 0;
    }
    return T[Math.min(T.length - 1, m.leg + 2)];
  }
  private follow(m: Plane, T: readonly P2[], dx = 0, dz = 0, y?: number): number {
    const q = this.guide(m, T);
    this.steer(m, q.x + dx, q.z + dz, { v: HAND_FLY.v, g: HAND_FLY.turn, y });
    return m.leg;
  }
  /** Bay thử trên giấy từ lúc rời đường băng, bằng đúng phép lái của follow. */
  private trace(K: Wing, T: readonly P2[], stop: number): Pt[] {
    const R = this.runway(K);
    const turn = PLANES.valk.turn * HAND_FLY.turn * DT;
    const m = { x: R.deck ? R.x : R.x - R.dir * 15, z: R.z, a: K.base === -2 && this.w.navy ? this.w.navy.ships[K.ship].a : R.dir > 0 ? 1.5708 : -1.5708, v: 48, leg: 0, hang: 0 };
    const out: Pt[] = [[m.x, m.z]];
    for (let i = 0; i < 2400 && m.leg < stop; i++) {
      const q = this.guide(m, T);
      m.a = wrap(m.a + clamp(wrap(datan2(q.x - m.x, q.z - m.z) - m.a), -turn, turn));
      m.v += clamp(HAND_FLY.v - m.v, -PLANE_V.brake * DT, PLANE_V.acc * DT);
      m.x += dsin(m.a) * m.v * DT;
      m.z += dcos(m.a) * m.v * DT;
      if (i % 2) out.push([m.x, m.z]);
    }
    return out;
  }
  /** Độ cao máy bay bay thường ở một chỗ: bàn vẽ đường bay ở đúng độ cao này để đường và máy bay trùng nhau. */
  height(x: number, z: number, kind: PlaneKind = "valk"): number {
    return PLANES[kind].high + this.flak.floor(clamp(x, 1, this.w.map.w - 1), clamp(z, 1, this.w.map.h - 1)) * 0.6;
  }
  /** Những chiếc nhận lệnh được ngay: đang đậu sẵn sàng, hoặc đang canh trời hay trinh sát trên không. */
  free(K: Wing, kind?: PlaneKind): Plane[] {
    return K.planes.filter((m) => (!kind || m.kind === kind) && ((m.state === "park" && m.hp > PLANES[m.kind].hp * WING.ready) || (m.state === "fly" && (m.job?.k === "patrol" || m.job?.k === "scout"))));
  }
  /**
   * Soạn đợt theo lệnh thẳng của Tư lệnh. Chỉ từ chối khi không thể bay được (sân hỏng, bão, không còn máy bay);
   * mọi nguy cơ khác là lời báo trong `hand.warn`.
   */
  planHand(K: Wing, aim: Aim, wish: Wish = {}): StrikePlan {
    const { w } = this;
    const no = (why: string): StrikePlan => ({ ok: false, why, blind: false, aim, hx: 0, hz: 1, form: aim, ip: aim, out: aim, bombers: [], sead: [], guards: [], loss: 9, n: 1, block: [] });
    const stuck = this.stuck(K);
    if (stuck) return no(stuck);
    const own = wish.team?.length ? new Set(wish.team) : null;
    const all = this.ready(K, "valk").filter((m) => !own || own.has(m.id));
    const V = !own && wish.n !== undefined && Number.isFinite(wish.n) ? all.slice(0, Math.max(1, Math.round(wish.n))) : all;
    const F = this.ready(K, "falcon").filter((m) => !own || own.has(m.id));
    if (!V.length) return no(own ? "Trong số đã chọn không có Valkyrie nào sẵn sàng ném bom." : "Máy bay ném bom chưa sẵn sàng.");
    const R = this.runway(K);
    const home = { x: R.x, z: R.z };
    const L = this.threatsOf(K);
    const way = this.clean(wish.path, aim);
    while (way.length && dist(way[way.length - 1], aim) < RUN_MIN) way.pop();
    let last = way[way.length - 1];
    const run = last ? RUN_MIN : RUN_IN;
    if (!last) {
      // không vẽ: tướng chọn hướng vào, không có hướng nào thì bay thẳng
      const P = this.plan(K, aim, true);
      const l = dist(home, aim) || 1;
      const hx = P.bombers.length ? P.hx : (aim.x - home.x) / l;
      const hz = P.bombers.length ? P.hz : (aim.z - home.z) / l;
      last = { x: clamp(aim.x - hx * (RUN_IN + 30), -60, w.map.w + 60), z: clamp(aim.z - hz * (RUN_IN + 30), -60, w.map.h + 60) };
      way.push(last);
    }
    const l = dist(last, aim) || 1;
    const hx = (aim.x - last.x) / l;
    const hz = (aim.z - last.z) / l;
    const ip = { x: aim.x - hx * Math.min(l, run), z: aim.z - hz * Math.min(l, run) };
    const out = { x: aim.x + hx * 75, z: aim.z + hz * 75 };
    if (dist(way[0], home) > 30) way.unshift(home);
    const head = this.even([...way, ip]);
    // nối dài qua mục tiêu: máy bay lướt thẳng qua chứ không lượn quanh điểm cuối
    const tail = this.even([ip, aim]).slice(1);
    const track = [...head, ...tail, ...this.even([aim, { x: aim.x + hx * 110, z: aim.z + hz * 110 }]).slice(1)];
    const at = head.length - 1;
    const line = this.trace(K, track, at + tail.length - 1);
    line.push([aim.x, aim.z]);
    const ex = this.expose([...line.map((q) => ({ x: q[0], z: q[1] })), out, home], L);
    const block = L.map((p, i) => ({ p, ex: ex[i] })).filter((o) => o.ex > 0.22).sort((a, b) => b.ex - a.ex);
    const sead = block.slice(0, Math.min(own ? 9 : 3, F.length)).map((o, i) => ({ plane: F[i].id, key: o.p.key }));
    const guards = F.slice(sead.length, own ? undefined : sead.length + 2).map((m) => m.id);
    const risk = block.reduce((s, o) => s + o.ex * (sead.some((d) => d.key === o.p.key) ? 0.2 : 1), 0);
    const n = V.length + sead.length + guards.length;
    const loss = V.length * (1 - dexp(-risk * 0.42)) + sead.length * 0.12;
    const blind = w.recon.looked(K.side, aim) < w.t - 150 && !w.near(K.side, aim.x, aim.z, 90).length;
    const risky = this.under(K.side, aim, hx, hz, V.length, -3).length > 0;
    const warn: string[] = [];
    if (risky) warn.push("quân ta ở dưới vệt bom");
    const P = w.provs[w.map.provAt(aim.x, aim.z)];
    if (P && P.owner >= 0 && w.peace.has(P.nation)) warn.push("ném là nước này thành kẻ thù");
    if (nearHome(w, aim.x, aim.z, HOME_PAD)) warn.push(w.mindful[K.side] ? "có nhà dân, đang khóa pháo" : "có nhà dân");
    if (blind) warn.push("chưa ai soi chỗ đó");
    if (loss >= 0.5) warn.push(`có thể mất ${Math.max(1, Math.round(loss))} trên ${n} chiếc`);
    return { ok: !warn.length, why: "", blind, aim, hx, hz, form: head[Math.min(6, at)], ip, out, bombers: V.map((m) => m.id), sead, guards, loss, n, block: block.map((o) => o.p), hand: { track, ip: at, at: { x: aim.x, z: aim.z }, line, warn, risky } };
  }
  /** Tư lệnh chỉ thẳng: chỗ nào cũng ném, kể cả chưa ai thấy gì ở đó. */
  orderHand(K: Wing, aim: Aim, wish: Wish): string {
    let q = aim;
    if (aim.struct === undefined && aim.bridge === undefined && aim.ship === undefined) {
      const m = this.fresh(K.side, aim, 14);
      q = m ? { ...m, name: aim.name } : { ...aim, spot: true };
    }
    const P = this.planHand(K, q, wish);
    if (!P.bombers.length) return P.why;
    this.start(K, P);
    return "";
  }
  /** Đường đi trinh sát, từ đường băng hoặc từ chỗ máy bay đang bay. */
  wayTo(K: Wing, q: P2, path?: readonly Pt[], up?: P2): { track: P2[]; line: Pt[] } {
    const from = up ?? this.runway(K);
    const way = this.clean(path, q);
    const track = this.even([{ x: from.x, z: from.z }, ...way.filter((p, k) => k || dist(p, from) > 30), { x: q.x, z: q.z }]);
    return { track, line: up ? track.map((p): Pt => [p.x, p.z]) : this.trace(K, track, track.length - 2) };
  }
  /** Cử đúng những chiếc này đi nhìn một chỗ. Không chỉ chiếc nào thì cử một Falcon, hết Falcon thì một Valkyrie. */
  scout(K: Wing, x: number, z: number, wish: Wish): string {
    const stuck = this.stuck(K);
    if (stuck) return stuck;
    const { w } = this;
    const free = this.free(K);
    const own = wish.team?.length ? new Set(wish.team) : null;
    const L = own ? free.filter((m) => own.has(m.id)) : [...this.ready(K, "falcon"), ...this.ready(K, "valk")].slice(0, 1);
    if (!L.length) return own ? "Những chiếc đã chọn chưa sẵn sàng." : "Chưa có máy bay nào sẵn sàng.";
    const q = { x: clamp(x, 4, w.map.w - 4), z: clamp(z, 4, w.map.h - 4) };
    L.forEach((m, i) => {
      const { track, line } = this.wayTo(K, q, wish.path, m.state === "fly" ? m : undefined);
      const job: Job = { k: "scout", x: q.x, z: q.z, track, line, until: 0 };
      if (m.state === "fly") {
        m.job = job;
        m.leg = m.hang = 0;
      } else this.send(m, i * 0.7, job);
    });
    this.tellWing(K, `${L.length > 1 ? `${L.length} chiếc` : `Một ${PLANES[L[0].kind].short}`} đi trinh sát.`, 4, q.x, q.z);
    return "";
  }
  /** Soạn một đợt: thử 16 hướng vào, chọn đường ít bị bắn nhất; còn bệ nào chắn đường thì cử tiêm kích đi dập trước. */
  plan(K: Wing, aim: Aim, all = false): StrikePlan {
    const { w } = this;
    const T = spec(K);
    const V = this.ready(K, "valk");
    const F = this.ready(K, "falcon");
    const no = (why: string): StrikePlan => ({ ok: false, why, blind: false, aim, hx: 0, hz: 1, form: aim, ip: aim, out: aim, bombers: [], sead: [], guards: [], loss: 9, n: 1, block: [] });
    const stuck = this.stuck(K);
    if (stuck) return no(stuck);
    if (!V.length) return no("Máy bay ném bom chưa sẵn sàng.");
    const L = this.threatsOf(K);
    const R = this.runway(K);
    const home = { x: R.x, z: R.z };
    const far = dist(home, aim) || 1;
    const form = { x: home.x + ((aim.x - home.x) / far) * Math.min(90, far * 0.3), z: home.z + ((aim.z - home.z) / far) * Math.min(90, far * 0.3) };
    const soft = aim.struct === undefined && aim.bridge === undefined && aim.ship === undefined && !aim.spot;
    const foes = soft ? w.foes(K.side, aim.x, aim.z, 20, 10) : [];
    let best: { d: number; near: number; hx: number; hz: number; ip: P2; out: P2; ex: number[] } | null = null;
    const pad = 60;
    for (let i = 0; i < 16; i++) {
      const g = (i * 3.14159265) / 8;
      let hx = dsin(g);
      let hz = dcos(g);
      if (aim.bridge !== undefined) {
        // cầu: bay dọc theo cầu thì cả dải bom đều trúng
        const b = w.map.bridges[aim.bridge];
        const s = i % 2 ? -1 : 1;
        if (i > 5) break;
        const o = ((i >> 1) - 1) * 0.35;
        hx = (b.hx + -b.hz * o) * s;
        hz = (b.hz + b.hx * o) * s;
        const l = len(hx, hz);
        hx /= l;
        hz /= l;
      }
      const ip = { x: aim.x - hx * 115, z: aim.z - hz * 115 };
      const out = { x: aim.x + hx * 75, z: aim.z + hz * 75 };
      if (ip.x < -pad || ip.x > w.map.w + pad || ip.z < -pad || ip.z > w.map.h + pad) continue;
      const pts = [form, ip, aim, out, { x: (out.x + home.x) / 2, z: clamp((out.z + home.z) / 2 + (out.z < aim.z ? -40 : 40), -40, w.map.h + 40) }, home];
      const ex = this.expose(pts, L);
      let along = 0;
      for (const e of foes) along += Math.abs((e.x - aim.x) * hx + (e.z - aim.z) * hz) - Math.abs((e.x - aim.x) * hz - (e.z - aim.z) * hx);
      let long = 0;
      for (let k = 1; k < pts.length; k++) long += dist(pts[k - 1], pts[k]);
      const near = this.under(K.side, aim, hx, hz, V.length, -3).length;
      const d = ex.reduce((a, b) => a + b, 0) * 30 + long * 0.05 - along * 0.12 + near * 14;
      if (!best || d < best.d) best = { d, near, hx, hz, ip, out, ex };
    }
    if (!best) return no("Không có đường bay.");
    if (best.near > 3) return no("Quân ta đang bám sát chúng, ném lúc này là trúng cả ta.");
    const block = L.map((p, i) => ({ p, ex: best!.ex[i] })).filter((o) => o.ex > 0.22).sort((a, b) => b.ex - a.ex);
    const keep = all ? 0 : Math.round((T.airKeep ?? 0.3) * K.planes.filter((m) => m.kind === "falcon" && m.ok).length);
    const free = Math.max(0, F.length - keep);
    const need = block.slice(0, 3);
    const sead = need.slice(0, Math.max(free, need.length && F.length > 2 ? 1 : 0)).map((o, i) => ({ plane: F[i].id, key: o.p.key }));
    const guards = F.slice(sead.length, sead.length + Math.min(2, Math.max(0, free - sead.length))).map((m) => m.id);
    const risk = block.reduce((s, o) => s + o.ex * (sead.some((d) => d.key === o.p.key) ? 0.2 : 1), 0);
    const n = V.length + sead.length + guards.length;
    const loss = V.length * (1 - dexp(-risk * 0.42)) + sead.length * 0.12;
    // chưa ai nhìn quanh mục tiêu thì con số tổn thất chỉ là đoán: phải nói thẳng với người ký
    const blind = w.recon.looked(K.side, aim) < w.t - 150 && !w.near(K.side, aim.x, aim.z, 90).length;
    return { ok: loss / n <= (T.airLoss ?? 0.25), why: "Phòng không quá dày.", blind, aim, hx: best.hx, hz: best.hz, form, ip: best.ip, out: best.out, bombers: V.map((m) => m.id), sead, guards, loss, n, block: block.map((o) => o.p) };
  }
  start(K: Wing, P: StrikePlan): boolean {
    if ((K.strike && !P.hand) || !P.bombers.length) return false;
    const { w } = this;
    const D: Strike = {
      ...P, aim: { ...P.aim }, i: 0, patience: 95 + (P.hand ? (P.hand.track.length * STEP) / 30 : 0), phase: "Cất cánh, tập hợp", t0: w.t, phaseAt: w.t, team: [...P.sead.map((d) => d.plane), ...P.bombers, ...P.guards], dropped: 0, moved: 0, hold: false, near: false, exploitAt: 0, load: null,
      lines: [{ pts: P.hand?.line ?? [[P.form.x, P.form.z], [P.ip.x, P.ip.z], [P.aim.x, P.aim.z], [P.out.x, P.out.z]], kind: "air" }]
    };
    K.strikes.push(D);
    K.proposal = null;
    D.team.forEach((id, i) => {
      const m = this.planes[id];
      const d = P.sead.find((q) => q.plane === id);
      // có chiếc đi dập phòng không thì đội ném bom cất cánh sau một quãng
      this.send(m, i * 0.7 + (P.hand && P.sead.length && m.kind === "valk" ? 9 : 0), m.kind === "valk" ? { k: "bomb", j: P.bombers.indexOf(id) } : d ? { k: "sead", key: d.key } : { k: "guard" });
      m.arms = !!d;
    });
    for (const d of P.sead) {
      const p = this.flak.threats[K.side].get(d.key);
      if (p) D.lines.push({ pts: [[P.form.x, P.form.z], [p.x, p.z]], kind: "sead" });
    }
    w.ev.push({ k: "plan", id: 1000 + K.id, side: K.side, text: "Không kích", x: P.aim.x, z: P.aim.z, who: K.general });
    const from = compass(-P.hx, -P.hz);
    this.tellWing(K, P.sead.length ? `${P.sead.length} Falcon dập phòng không trước. ${P.bombers.length} Valkyrie chờ ngoài tầm, vào sau.` : `${P.bombers.length} Valkyrie cất cánh, ${`vào từ phía ${from}`}.`, 6);
    K.doing = `Không kích ${P.aim.name}`;
    return true;
  }
  /** Tư lệnh chỉ thẳng một mục tiêu. Trả về lý do nếu tướng từ chối. */
  order(K: Wing, aim: Aim, force = false): string {
    if (K.strike) return "Đang có một đợt trên trời. Chờ họ về đã.";
    let q = aim;
    if (aim.struct === undefined && aim.bridge === undefined && aim.ship === undefined && !aim.spot) {
      if (this.w.mindful[K.side] && nearHome(this.w, aim.x, aim.z, HOME_PAD)) return "Đang khóa bom quanh nhà dân.";
      const m = this.fresh(K.side, aim, 34);
      if (!m) return "Chưa thấy địch ở đó. Ta không thả bom mò.";
      q = { ...m, name: aim.name };
    }
    const P = this.plan(K, q, true);
    if (!P.ok && !(force && P.bombers.length)) return `${P.why}${P.bombers.length ? " Bay vào lúc này là mất cả đội." : ""}`;
    this.start(K, P);
    return "";
  }
  /** Tư lệnh gọi về: cả không đoàn, hoặc chỉ những chiếc đã chọn. Bom đã thả thì không gọi lại được. */
  recall(K: Wing, team?: readonly number[]): string {
    const { w } = this;
    const own = team?.length ? new Set(team) : null;
    const up = K.planes.filter((m) => (!own || own.has(m.id)) && (m.state === "taxi" || m.state === "roll" || m.state === "fly") && m.job);
    const going = K.strikes.filter((D) => D.i < 3);
    if (!up.length && (own || (!going.length && !K.cap))) return own ? "Những chiếc đã chọn không bay." : "Không có máy bay nào để gọi về.";
    if (own) {
      for (const m of up) this.goHome(m);
      this.tellWing(K, `Rõ! Gọi ${up.length} chiếc về.`, 5);
      return "";
    }
    K.cap = null;
    K.restAt = Math.max(K.restAt, w.t + WING.recall);
    K.patrolAt = Math.max(K.patrolAt, w.t + WING.recall);
    for (const D of going) this.phase(D, 3, "Quay về");
    for (const m of up) this.goHome(m);
    this.tellWing(K, "Rõ! Tất cả quay về!", 7);
    return "";
  }
  /** Tên lửa hành trình bay bám đất, chỉ kịch bản gọi (đợt tập kích ở màn 6). Có mắt nhìn gần mục tiêu thì mới trúng thật chính xác. */
  volley(side: Side, from: { x: number; y: number; z: number }, aim: { x: number; z: number; struct?: number; ship?: number; bridge?: number }, n: number): void {
    const { w } = this;
    const q = aim.struct !== undefined ? w.structs[aim.struct] : aim.bridge !== undefined ? w.map.bridges[aim.bridge] : aim;
    const sharp = w.recon.scouts.some((s) => s.side === side && !s.dead && dist(s, q) < CRUISE_RAID.near) || w.near(side, q.x, q.z, CRUISE_RAID.near).length > 0 || w.recon.looked(side, q) > w.t - CRUISE_RAID.age;
    for (let i = 0; i < n; i++) {
      const wild = (sharp ? CRUISE_RAID.sharp : CRUISE_RAID.blind) + i * CRUISE_RAID.each;
      const x = clamp(q.x + w.rand(-wild, wild), 3, w.map.w - 3);
      const z = clamp(q.z + w.rand(-wild, wild), 3, w.map.h - 3);
      const l = len(x - from.x, z - from.z) || 1;
      const k = this.flak.launch("cruise", side, from.x + w.rand(-3, 3), from.y, from.z + w.rand(-3, 3), (x - from.x) / l, 1.1, (z - from.z) / l, -1);
      k.delay = CRUISE_RAID.first + i * CRUISE_RAID.gap;
      k.aim = { x, z, y: this.flak.floor(x, z) + 1, struct: aim.struct, ship: aim.ship };
    }
  }
  /** Vì sao cả không đoàn không cất cánh được; rỗng là bay được. */
  stuck(K: Wing): string {
    if (!this.baseOk(K)) return "Sân bay không hoạt động.";
    if (this.flyK() < 0.2) return "Thời tiết này không ai cất cánh được.";
    if (K.wet && this.w.t < K.wet.until) return K.wet.why;
    return "";
  }
  patrol(K: Wing, x: number, z: number, long = 180, team?: readonly number[]): string {
    const stuck = this.stuck(K);
    if (stuck) return stuck;
    if (team?.length) {
      const L = this.free(K, "falcon").filter((m) => team.includes(m.id));
      if (!L.length) return "Chỉ Falcon canh trời được. Hãy chọn ít nhất một chiếc đang sẵn sàng.";
      L.forEach((m, i) => {
        const job: Job = { k: "patrol", x, z, until: this.w.t + long, s: i % 2 ? 1 : -1 };
        if (m.state === "fly") m.job = job;
        else this.send(m, i * 0.7, job);
      });
      return "";
    }
    K.cap = { x, z, until: this.w.t + long };
    K.patrolAt = 0;
    return "";
  }

  private readonly worth: Record<string, number> = { tank: 3, ifv: 1.8, arty: 3.4, rocket: 3.6, aa: 2.4, hq: 2, inf: 0.7 };
  /** Chỗ địch dồn cục, ưu tiên quân đứng yên và trận địa pháo; không có quân ta ở gần. */
  cluster(side: Side, skip?: P2): (Aim & { p: number }) | null {
    const { w } = this;
    const D = w.allFoes(side, 9);
    let b: { p: number; n: number; L: Intel[]; dug: number } | null = null;
    for (const e of D) {
      if (skip && dist(e, skip) < 24) continue;
      if (w.mindful[side] && nearHome(w, e.x, e.z, HOME_PAD)) continue;
      if (w.near(side, e.x, e.z, 26).length > 1) continue;
      let p = 0;
      let dug = 0;
      const L: Intel[] = [];
      for (const q of D) {
        if (dist(q, e) >= 14) continue;
        const inTrench = w.units[q.id].cover?.work !== undefined;
        p += (this.worth[q.kind] ?? 1) * (q.v > 3 ? 0.55 : 1) + (inTrench ? 0.9 : 0);
        if (inTrench) dug++;
        L.push(q);
      }
      if (p >= 4.2 && (!b || p > b.p)) b = { p, n: L.length, L, dug };
    }
    if (!b) return null;
    const c = centerOf(b.L);
    const P = w.provs.reduce((a, q) => (dist(q, c) < dist(a, c) ? q : a));
    const guns = b.L.filter((e) => e.kind === "arty" || e.kind === "rocket").length;
    return { ...c, p: b.p, n: b.n, name: guns && guns * 2 >= b.n ? `trận địa pháo gần ${P.name}` : b.dug >= 3 ? `tuyến hào ở ${P.name}` : `cụm quân ở ${P.name}` };
  }
  private fresh(side: Side, q: P2, R = 26): { x: number; z: number; n: number } | null {
    const L = this.w.foes(side, q.x, q.z, R, 7).filter((e) => !this.w.mindful[side] || !nearHome(this.w, e.x, e.z, HOME_PAD));
    if (!L.length) return null;
    let b: Intel[] = [];
    for (const e of L) {
      const N = L.filter((o) => dist(o, e) < 13);
      if (N.length > b.length) b = N;
    }
    return { ...centerOf(b), n: b.length };
  }

  private think(K: Wing): void {
    const { w } = this;
    const T = spec(K);
    // mất sân: máy bay dưới đất mất theo, chiếc đang bay tìm sân khác
    if (K.base >= 0 && w.structs[K.base].side !== K.side) {
      for (const m of K.planes) if (m.state === "park" || m.state === "refit" || m.state === "taxi" || m.state === "taxiin") m.state = "gone";
      const s = w.structs.find((q) => q.kind === "airbase" && q.side === K.side && working(w, q));
      if (s) K.base = s.i;
      else {
        K.base = -1;
        K.edge = { x: K.side ? w.map.w + 70 : -70, z: clamp(w.homes[K.side].z, 20, w.map.h - 20) };
        K.reserve = { falcon: 0, valk: 0 };
      }
      this.tellWing(K, "Mất sân bay rồi!", 8);
    }
    if (!K.planes.some((m) => m.ok) && !K.reserve.falcon && !K.reserve.valk) {
      K.dead = true;
      w.news(K.side, "wing", `${K.name} không còn máy bay nào.`, 8);
      return;
    }
    this.replace(K);
    const f = K.side;
    if (this.flyK() < 0.2) {
      for (const D of K.strikes) if (!D.dropped && D.i < 3) this.abort(K, D, "Thời tiết xấu quá. Quay về!");
      for (const m of K.planes) if (m.state === "fly" && m.job?.k !== "bomb") this.goHome(m);
      K.doing = "Nằm đất vì thời tiết";
      return;
    }
    if (K.wet && w.t < K.wet.until) {
      K.doing = K.wet.why.replace(/\.$/, "");
      return;
    }
    if (!K.strike) K.doing = K.cap ? "Canh trời" : "Trực chiến";
    const F = this.ready(K, "falcon");
    const seen = this.flak.seen(f, 2.5).filter((e) => e.kind !== "cruise" && !falls(e.kind));
    const ours = w.units;
    const R = this.runway(K);
    const L = this.threatsOf(K);
    const inside = seen.filter((m) => !L.some((p) => len(p.x - m.x, p.z - m.z) < p.r) && (len(m.x - R.x, m.z - R.z) < 230 || (K.cap && dist(m, K.cap) < 120) || w.near(f, m.x, m.z, 66).length > 0));
    void ours;
    const up = K.planes.filter((m) => m.kind === "falcon" && m.ok && (m.job?.k === "chase" || m.job?.k === "patrol"));
    for (const m of up) if (inside.length && m.job!.k === "patrol") m.job = { k: "chase", t: w.t };
    // đang trên đường về mà địch vào, còn đạn và còn khỏe thì quay lại đánh
    if (inside.length) for (const m of K.planes) if (m.kind === "falcon" && m.state === "home" && m.stage === 0 && m.shots > 0 && m.hp > PLANES.falcon.hp * WING.again && len(m.x - R.x, m.z - R.z) > 70) {
      m.state = "fly";
      m.job = { k: "chase", t: w.t };
      up.push(m);
    }
    if (inside.length && F.length && up.length < Math.min(3, inside.length + 1) && w.t > K.scrambleAt) {
      K.scrambleAt = w.t + 14;
      const n = Math.min(F.length, Math.max(1, Math.min(3, inside.length + 1) - up.length));
      for (let i = 0; i < n; i++) this.send(F[i], i * 1.4, { k: "chase", t: w.t });
      this.tellWing(K, `${inside[0].kind === "heli" ? "Trực thăng" : "Máy bay"} địch vào! Trực chiến cất cánh!`, 6);
    } else if (K.cap && w.t < K.cap.until && F.length && up.length < 2 && w.t > K.patrolAt) {
      K.patrolAt = w.t + 12;
      const n = Math.min(2 - up.length, F.length);
      for (let i = 0; i < n; i++) this.send(F[i], i * 1.4, { k: "patrol", x: K.cap.x, z: K.cap.z, until: Math.min(K.cap.until, w.t + (i || up.length ? PATROL.second : PATROL.first)), s: i ? 1 : -1 });
    } else if (!K.cap && T.style === "airguard" && !K.strike && w.t > K.patrolAt && F.length >= 2 && !up.length) {
      // Kestrel tự canh trời trên chỗ quân bộ đang đánh
      const d = w.divs.filter((q) => q.side === f && !q.dead && w.t - q.lastHitAt < 20)[0];
      if (d) {
        K.patrolAt = w.t + PATROL.every;
        for (let i = 0; i < 2; i++) this.send(F[i], i * 1.4, { k: "patrol", x: d.c.x, z: d.c.z, until: w.t + PATROL.time, s: i ? 1 : -1 });
        this.tellWing(K, "Hai Falcon lên giữ trời cho quân bộ.", 4);
      }
    }
    if (K.cap && w.t > K.cap.until) K.cap = null;
    const alive = K.planes.filter((m) => m.ok && m.state !== "park").length;
    w.sides[f].skyUntil = up.length >= 2 && !seen.some((e) => e.kind === "falcon") ? w.t + FX_TIME.skyOurs : w.sides[f].skyUntil;
    void alive;
    if (K.strike || K.hold || w.t < K.restAt || w.t < K.thinkAt || w.sides[f].missiles < 2) return;
    // tướng tự đánh cụm quân đang ép quân bộ của ta, trong mức tổn thất chịu được
    if (this.ready(K, "valk").length < 2) return;
    const q = this.cluster(f);
    if (!q || !w.divs.some((d) => d.side === f && !d.dead && !d.away && dist(d.c, q) < 130)) return;
    const P = this.plan(K, q);
    if (P.ok) {
      this.start(K, P);
      return;
    }
    K.restAt = w.t + 7;
    const p = P.block[0];
    if (!p || w.t < K.begAt) return;
    // phòng không dày: nhờ pháo của sư đoàn gần nhất dập giùm
    const d = w.divs.filter((e) => e.side === f && !e.dead && !e.away && e.arty.some((b) => w.alive(b).length && !b.queue.length && dist(b.c, p) < GUN_CALL.sky.reach)).sort((a, b) => dist(a.c, p) - dist(b.c, p) || a.id - b.id)[0];
    if (!d) return;
    K.begAt = w.t + GUN_CALL.sky.rest;
    d.shellAt = w.t + GUN_CALL.sky.hold;
    d.ranging = null;
    for (const b of d.arty) if (w.alive(b).length) w.fireMission(b, { x: p.x, z: p.z, r: GUN_CALL.sky.r, n: GUN_CALL.sky.shells, kind: "he" });
    this.tellWing(K, "Phòng không quá dày, ta không nướng máy bay. Xin pháo dập trước.", 6, p.x, p.z);
    tell(w, d, "Pháo, dập phòng không, mở đường cho máy bay!", 5);
  }
  private replace(K: Wing): void {
    const { w } = this;
    if (w.t < K.refillAt || !this.baseOk(K)) return;
    for (const kind of ["falcon", "valk"] as const) {
      if (K.reserve[kind] <= 0) continue;
      const old = K.planes.find((m) => m.kind === kind && m.state === "gone");
      if (!old) continue;
      const S = w.sides[K.side];
      if (S.money < PLANES[kind].cost) return;
      S.money -= PLANES[kind].cost;
      S.spent += PLANES[kind].cost;
      K.reserve[kind]--;
      K.refillAt = w.t + WING.replace;
      K.planes = K.planes.filter((m) => m !== old);
      const m = this.addPlane(K, kind, old.slot);
      m.state = "refit";
      m.until = w.t + PLANES[kind].refit;
      return;
    }
  }
  send(m: Plane, delay: number, job: Job): void {
    m.state = "taxi";
    m.delay = delay;
    m.job = job;
    m.shots = PLANES[m.kind].shots;
    m.arms = job.k === "sead";
    m.target = null;
    m.dropped = m.passed = m.round = false;
    m.stage = 0;
    m.leg = m.hang = 0;
  }
  goHome(m: Plane): void {
    if (m.state === "fly") {
      m.state = "home";
      m.stage = 0;
      m.job = null;
    } else if (m.state === "taxi") {
      m.state = "taxiin";
      m.job = null;
    } else if (m.state === "roll") m.job = null; // đang lấy đà thì phải cất cánh xong mới vòng về được
  }
  private abort(K: Wing, D: Strike, text: string): void {
    this.tellWing(K, text, 7);
    for (const id of D.team) if (this.planes[id].ok) this.goHome(this.planes[id]);
    this.phase(D, 3, "Quay về");
  }
  private phase(D: Strike, i: number, name: string): void {
    D.i = i;
    D.phase = name;
    D.phaseAt = this.w.t;
  }
  private aimOk(D: Strike): boolean {
    const { w } = this;
    const A = D.aim;
    if (A.struct !== undefined) return w.structs[A.struct].hp > 0;
    if (A.bridge !== undefined) return w.map.bridges[A.bridge].ok;
    if (A.ship !== undefined) {
      const s = w.navy?.ships[A.ship];
      if (!s || s.hp <= 0) return false;
      A.x = s.x;
      A.z = s.z;
      return true;
    }
    return true;
  }
  private hard(D: Strike): boolean {
    return D.aim.struct !== undefined || D.aim.bridge !== undefined || D.aim.ship !== undefined || !!D.aim.spot;
  }

  private runStrike(K: Wing, D: Strike): void {
    const { w } = this;
    const S = D.team.map((i) => this.planes[i]);
    const V = S.filter((m) => m.kind === "valk" && m.job?.k === "bomb" && (m.state === "fly" || m.state === "taxi" || m.state === "roll"));
    const lost = S.filter((m) => !m.ok).length;
    const f = K.side;
    if (D.i < 3) {
      if (!V.length) return this.abort(K, D, S.some((m) => m.kind === "valk" && m.ok) ? "Đội ném bom trúng đạn, phải quay về. Cả đội rút!" : "Mất cả đội ném bom. Những chiếc còn lại, về ngay!");
      if (w.t - D.t0 > D.patience && !D.dropped) return this.abort(K, D, "Chờ quá lâu rồi. Bỏ đợt này, quay về!");
      if (!D.hand && !D.dropped && lost / S.length > (spec(K).airLoss ?? 0.25)) return this.abort(K, D, `Mất ${lost} máy bay rồi. Bỏ đợt đánh, quay về!`);
      if (!this.aimOk(D)) return this.abort(K, D, "Mục tiêu không còn. Quay về.");
      if (D.i === 0) {
        if (D.hand) {
          D.near = true;
          if (V.some((m) => m.state === "fly")) this.phase(D, 1, "Bay tới mục tiêu");
        } else if (S.every((m) => !m.ok || m.state === "fly") || w.t - D.t0 > 20) this.phase(D, 1, D.sead.length ? "Dập phòng không" : "Tới điểm vào");
      } else if (D.i === 1) {
        if (D.hand) {
          if (!V.some((m) => m.leg >= D.hand!.ip)) return;
          // quân địch đã đi chỗ khác thì ném đúng chỗ Tư lệnh chỉ, không tự đổi mục tiêu
          const q = this.hard(D) ? null : this.fresh(f, D.aim, 30);
          if (q) {
            D.aim.x = q.x;
            D.aim.z = q.z;
          } else if (!this.hard(D)) D.aim.spot = true;
          this.warnOurs(K, D, V.length);
          this.phase(D, 2, "Vào bom");
          this.tellWing(K, "Vào bom!", 7, D.aim.x, D.aim.z);
          return;
        }
        const near = dist(V[0], D.ip) < 42;
        const done = D.sead.every((d) => !this.planes[d.plane].ok || this.planes[d.plane].fired > D.t0) || w.t - D.phaseAt > 40;
        D.near = near;
        if (!near || (!done && D.sead.length)) return;
        if (!this.hard(D)) {
          const q = this.fresh(f, D.aim);
          if (!q) {
            if (this.retarget(K, D, V, "Chúng chạy mất rồi.")) return;
            return this.abort(K, D, "Mục tiêu đã chạy mất. Mang bom về.");
          }
          D.aim.x = q.x;
          D.aim.z = q.z;
          if (this.slide(K, D, V.length) > 5) {
            if (this.retarget(K, D, V, "Quân ta đã vào sát chỗ đó.")) return;
            return this.abort(K, D, "Quân ta ở quá gần mục tiêu. Không thả!");
          }
        }
        this.warnOurs(K, D, V.length);
        this.phase(D, 2, "Vào bom");
        for (const m of V) if (m.job?.k === "bomb") m.job.diving = true;
        this.tellWing(K, D.sead.length ? "Ra đa địch tắt rồi. Valkyrie, vào!" : "Vào bom!", 7, D.aim.x, D.aim.z);
      } else {
        if (!D.dropped) {
          if (!this.hard(D)) {
            const q = this.fresh(f, D.aim, 20);
            if (q) {
              D.aim.x += clamp(q.x - D.aim.x, -1.5, 1.5);
              D.aim.z += clamp(q.z - D.aim.z, -1.5, 1.5);
            }
          }
          if (w.tick % 3 === 0) {
            const left = this.hard(D) ? this.under(f, D.aim, D.hx, D.hz, V.length, -3).length : this.slide(K, D, V.length);
            this.warnOurs(K, D, V.length);
            if (!D.hold && !D.hand?.risky && left > 0 && V.some((m) => dist(m, D.aim) < 80 && !m.round)) {
              if (!D.hand && !this.hard(D) && this.retarget(K, D, V, "Quân ta đang ở dưới!")) return;
              D.hold = true;
              this.tellWing(K, "Quân ta đang ở dưới! Giữ bom, bay qua!", 7, D.aim.x, D.aim.z);
            }
          }
        }
        this.scatter(D, V, f);
        if (V.every((m) => m.shots <= 0 || m.passed) || w.t - D.phaseAt > 26) {
          if (D.dropped > 4) D.exploitAt = w.t + 1.2;
          for (const m of S) {
            if (!m.ok) continue;
            if (m.state === "fly" && m.job?.k !== "sead") {
              m.job = { k: "out", x: D.out.x, z: D.out.z, until: w.t + 1.8 };
              m.passed = false;
            } else this.goHome(m);
          }
          this.phase(D, 3, "Quay về");
        }
      }
      return;
    }
    if (D.exploitAt && w.t >= D.exploitAt) {
      D.exploitAt = 0;
      exploit(w, f, D.aim);
    }
    if (S.every((m) => !m.ok || m.state === "refit" || m.state === "park" || m.state === "taxiin") || w.t - D.phaseAt > 120) {
      this.tellWing(K, lost ? `Về ${S.length - lost} chiếc, mất ${lost}.` : D.dropped ? "Đánh xong, về đủ cả đội." : "Về đủ, chưa thả quả nào.", 5);
      K.strikes = K.strikes.filter((q) => q !== D);
      K.restAt = Math.max(K.restAt, w.t + WING.between);
    }
  }
  /** Trượt dải bom sang bên, tới, lui: phủ nhiều địch nhất mà không đè lên quân ta. Trả về số quân ta còn nằm dưới. */
  private slide(K: Wing, D: Strike, n: number): number {
    const { w } = this;
    const f = K.side;
    const { hx, hz } = D;
    const L = w.foes(f, D.aim.x, D.aim.z, 60, 7);
    const score = (x: number, z: number): number => {
      let p = 0;
      for (const e of L) {
        const a = e.x - x;
        const b = e.z - z;
        const l = -a * hz + b * hx;
        if (Math.abs(a * hx + b * hz) < 22 && l > -(n > 2 ? 17 : 7) && l < (n > 1 ? 17 : 7)) p += this.worth[e.kind] ?? 1;
      }
      return p;
    };
    const ours = (x: number, z: number): number => this.under(f, { x, z }, hx, hz, n, -1).length;
    let b = { x: D.aim.x, z: D.aim.z, p: score(D.aim.x, D.aim.z) + 1 - ours(D.aim.x, D.aim.z) * 5 };
    for (const p of [-18, -9, 0, 9, 18])
      for (const a of [-14, 0, 14]) {
        if (!p && !a) continue;
        const x = clamp(D.aim.x - hz * p + hx * a, 8, w.map.w - 8);
        const z = clamp(D.aim.z + hx * p + hz * a, 8, w.map.h - 8);
        const e = score(x, z);
        if (e < 2) continue;
        const d = e - ours(x, z) * 5 - Math.abs(p) * 0.04 - Math.abs(a) * 0.03;
        if (d > b.p) b = { x, z, p: d };
      }
    D.aim.x = b.x;
    D.aim.z = b.z;
    return this.under(f, D.aim, hx, hz, n, -3).length;
  }
  /** Báo quân ta lùi khỏi dải bom trước khi máy bay tới. */
  private warnOurs(K: Wing, D: Strike, n: number): void {
    const { w } = this;
    const key = Math.floor(D.t0 * 10) + D.moved;
    for (const u of this.under(K.side, D.aim, D.hx, D.hz, n, 5)) {
      if (u.bn.shoutAt === key + u.i / 100 || u.alt > 1) continue;
      u.bn.shoutAt = key + u.i / 100;
      const l = -(u.x - D.aim.x) * D.hz + (u.z - D.aim.z) * D.hx;
      const b = (l >= 0 ? 1 : -1) * ((l >= 0 ? n > 1 : n > 2) ? 27 : 16) - l;
      const x = clamp(u.x - D.hz * b, 5, w.map.w - 5);
      const z = clamp(u.z + D.hx * b, 5, w.map.h - 5);
      if (u.vehicle) driveTo(w, u, x, z, { K: 0, mode: "back" });
      else if (u.act.k !== "drag" && u.act.k !== "treat" && u.act.k !== "down") sendTo(w, u, x, z, { speed: FOOT.scram });
      w.say(u, "Bom của ta sắp xuống! Lùi ra!", 5, 9);
    }
  }
  /** Quân dưới đất THẤY máy bay lao tới thì tản ra; không thấy thì chịu. */
  private scatter(D: Strike, V: Plane[], f: Side): void {
    const { w } = this;
    const foe = (1 - f) as Side;
    const m = V.find((q) => dist(q, D.aim) < 84 && w.t - (this.flak.sky[foe].get(q) ?? -9) < 1);
    if (!m) return;
    const dx = dsin(m.a);
    const dz = dcos(m.a);
    for (const u of w.near(foe, D.aim.x, D.aim.z, 19)) {
      if (u.dodgeAt === D.t0 || u.act.k === "down") continue;
      u.dodgeAt = D.t0;
      if (w.rng.next() < EXPLOSION.unaware) continue;
      const l = (u.x - D.aim.x) * dz - (u.z - D.aim.z) * dx;
      const s = l >= 0 ? 1 : -1;
      if (u.vehicle) {
        if (u.kind !== "aa" && !(u.kind === "arty" && u.path)) driveTo(w, u, clamp(u.x + dz * s * 17, 5, w.map.w - 5), clamp(u.z - dx * s * 17, 5, w.map.h - 5), { K: 0 });
        w.say(u, "MÁY BAY! Tản ra!", 5, 8);
      } else if (u.act.k !== "drag" && u.act.k !== "treat" && u.act.k !== "dive") {
        u.act = { k: "dive", t: -w.rng.next() * 0.4, hx: dz * s, hz: -dx * s };
        w.say(u, "Máy bay! Nằm xuống!", 4, 8);
      }
    }
  }
  /** Mục tiêu cũ hỏng: tìm ngay mục tiêu khác trong lúc còn mang bom, chỉ về tay không khi hết chỗ đáng đánh. */
  private retarget(K: Wing, D: Strike, V: Plane[], why: string): boolean {
    const { w } = this;
    if (D.moved >= 2 || !V.length) return false;
    const q = this.cluster(K.side, D.aim);
    if (!q || dist(q, D.aim) > 260) return false;
    const b = V[0];
    const L = this.threatsOf(K);
    let best: { d: number; ex: number; hx: number; hz: number; ip: P2; out: P2 } | null = null;
    for (let i = 0; i < 16; i++) {
      const g = (i * 3.14159265) / 8;
      const hx = dsin(g);
      const hz = dcos(g);
      const ip = { x: q.x - hx * 95, z: q.z - hz * 95 };
      const out = { x: q.x + hx * 70, z: q.z + hz * 70 };
      if (ip.x < -58 || ip.x > w.map.w + 58 || ip.z < -58 || ip.z > w.map.h + 58) continue;
      const ex = this.expose([b, ip, q, out], L).reduce((a, c) => a + c, 0);
      const d = ex * 40 + dist(b, ip) * 0.5 + this.under(K.side, q, hx, hz, V.length, -3).length * 14;
      if (!best || d < best.d) best = { d, ex, hx, hz, ip, out };
    }
    if (!best || best.ex > 1.6) return false;
    D.moved++;
    D.aim = q;
    D.hx = best.hx;
    D.hz = best.hz;
    D.ip = best.ip;
    D.out = best.out;
    D.hold = false;
    D.lines = [{ pts: [[b.x, b.z], [best.ip.x, best.ip.z], [q.x, q.z]], kind: "air" }];
    for (const m of V) {
      m.round = m.passed = false;
      if (m.job?.k === "bomb") m.job.diving = false;
    }
    this.phase(D, 1, "Đổi mục tiêu");
    this.tellWing(K, `${why} Đổi mục tiêu: ${q.name}!`, 6, q.x, q.z);
    return true;
  }

  // ==================== TỪNG CHIẾC ====================
  private steer(m: Plane, tx: number, tz: number, o: { v?: number; y?: number; g?: number } = {}): void {
    const L = PLANES[m.kind];
    const d = wrap(datan2(tx - m.x, tz - m.z) - m.a);
    const q = L.turn * (o.g ?? 1) * DT;
    m.a = wrap(m.a + clamp(d, -q, q));
    m.b += (clamp(d * 2.2, -1, 1) * (o.g ? 1.3 : 0.95) - m.b) * 0.24;
    m.v += clamp((o.v ?? L.speed) - m.v, -PLANE_V.brake * DT, PLANE_V.acc * DT);
    const vy = clamp(((o.y ?? L.high + this.flak.floor(m.x, m.z) * 0.6) - m.y) * 1.9, -PLANE_V.climb, PLANE_V.climb);
    m.y += vy * DT;
    m.n += (vy / Math.max(10, m.v) - m.n) * 0.3;
    m.x += dsin(m.a) * m.v * DT;
    m.z += dcos(m.a) * m.v * DT;
  }
  private circle(m: Plane, c: P2, R: number, s = 1): void {
    const g = datan2(m.x - c.x, m.z - c.z) + 0.75 * s;
    this.steer(m, c.x + dsin(g) * R, c.z + dcos(g) * R);
  }
  /** Thấy tên lửa bám theo: thả mồi, bẻ gấp vuông góc với đường tên lửa tới. */
  private evade(m: Plane): void {
    const { w } = this;
    let t = null as (typeof this.flak.missiles)[number] | null;
    let td: number = PLANE_EVADE.see;
    for (const q of this.flak.missiles)
      if (q.fly === m && !q.dead) {
        const d = len(q.x - m.x, q.z - m.z);
        if (d < td) {
          td = d;
          t = q;
        }
      }
    if (!t) return;
    if (m.flares > 0 && !t.decoyed && td < PLANE_EVADE.flare) {
      t.decoyed = true;
      m.flares--;
      w.ev.push({ k: "flare2", id: m.id, x: m.x, z: m.z, y: m.y });
      if (w.rng.next() < WING.fool) {
        t.fly = null;
        t.aim = { x: m.x, y: m.y - 5, z: m.z };
      }
    }
    if (!t.dodged && td < PLANE_EVADE.dodge) {
      t.dodged = true;
      const g = datan2(t.dx, t.dz);
      const p = wrap(g + 1.5708 - m.a);
      const q = wrap(g - 1.5708 - m.a);
      m.dodgeA = g + (Math.abs(p) < Math.abs(q) ? 1 : -1) * 1.5708;
      m.dodgeT = w.t + 0.8;
    }
  }

  private fly(m: Plane): void {
    const { w } = this;
    const L = PLANES[m.kind];
    const K = m.wing;
    const R = this.runway(K);
    const D = K.strikes.find((q) => q.team.includes(m.id)) ?? null;
    switch (m.state) {
      case "refit":
        m.hp = Math.min(L.hp, m.hp + (L.hp / WING.fix) * DT);
        if (R.deck) {
          m.x = R.x;
          m.z = R.z;
          m.y = R.y;
        }
        if (w.t > m.until) {
          m.state = "park";
          m.shots = L.shots;
          m.flares = L.flares;
        }
        return;
      case "taxi": {
        if ((m.delay -= DT) > 0) return;
        if (!this.baseOk(K)) {
          m.state = "park";
          m.job = null;
          return;
        }
        if (R.deck) {
          m.x = R.x;
          m.z = R.z;
          m.y = R.y;
          m.a = K.base === -2 && w.navy ? w.navy.ships[K.ship].a : R.dir > 0 ? 1.5708 : -1.5708;
          m.v = 26;
          m.state = "roll";
          w.ev.push({ k: "takeoff", id: m.id, x: m.x, z: m.z, side: m.side });
          return;
        }
        const p = { x: R.x - R.dir * 42, z: R.z };
        const d = dist(m, p);
        m.v = Math.min(24, m.v + 22 * DT);
        const g = wrap(datan2(p.x - m.x, p.z - m.z) - m.a);
        m.a = wrap(m.a + clamp(g, -3 * DT, 3 * DT));
        if (Math.abs(g) > 1) m.v = Math.min(m.v, 4);
        m.x += dsin(m.a) * m.v * DT;
        m.z += dcos(m.a) * m.v * DT;
        m.y = this.flak.floor(m.x, m.z);
        if (d < 4.5) {
          m.state = "roll";
          m.v = 4;
          w.ev.push({ k: "takeoff", id: m.id, x: m.x, z: m.z, side: m.side });
        }
        return;
      }
      case "roll": {
        const g = R.deck ? m.a : R.dir > 0 ? 1.5708 : -1.5708;
        m.a = wrap(m.a + clamp(wrap(g - m.a), -3 * DT, 3 * DT));
        if (!R.deck) m.z += (R.z - m.z) * 0.3;
        m.v += 34 * DT;
        m.x += dsin(m.a) * m.v * DT;
        m.z += dcos(m.a) * m.v * DT;
        if (m.v > 30) {
          m.y += 17 * DT;
          m.n += (0.36 - m.n) * 0.25;
        }
        if (m.y > R.y + 9) m.state = "fly";
        return;
      }
      case "home":
        return this.land(m, R);
      case "brake": {
        m.y = this.flak.floor(m.x, m.z);
        m.n *= 0.7;
        m.b *= 0.7;
        m.v = Math.max(9, m.v - 20 * DT);
        m.a = wrap(m.a + clamp(wrap((R.dir > 0 ? 1.5708 : -1.5708) - m.a), -2 * DT, 2 * DT));
        m.x += dsin(m.a) * m.v * DT;
        m.z += dcos(m.a) * m.v * DT;
        if (m.v <= 9.1) m.state = "taxiin";
        return;
      }
      case "taxiin": {
        const p = this.slot(K, m.slot);
        const d = dist(m, p);
        if (d < 1.6 || R.deck) {
          m.v = 0;
          m.x = p.x;
          m.z = p.z;
          m.y = p.y;
          m.a = wrap(m.a + clamp(wrap(p.a - m.a), -2 * DT, 2 * DT));
          if (R.deck || Math.abs(wrap(p.a - m.a)) < 0.08) {
            m.state = "refit";
            m.until = w.t + L.refit;
            m.job = null;
          }
        } else {
          const g = wrap(datan2(p.x - m.x, p.z - m.z) - m.a);
          m.v += clamp(Math.min(20, 1.5 + d * 1.4) * (Math.abs(g) > 0.9 ? 0.25 : 1) - m.v, -20 * DT, 10 * DT);
          m.a = wrap(m.a + clamp(g, -3 * DT, 3 * DT));
          m.x += dsin(m.a) * m.v * DT;
          m.z += dcos(m.a) * m.v * DT;
          m.y = this.flak.floor(m.x, m.z);
        }
        m.b *= 0.7;
        m.n *= 0.7;
        return;
      }
      case "fall": {
        m.fallV -= 17 * DT;
        m.a = wrap(m.a + m.spinA * 0.7 * DT);
        m.b += m.spinA * 1.6 * DT;
        m.n -= 0.35 * DT;
        m.x += dsin(m.a) * m.v * DT;
        m.z += dcos(m.a) * m.v * DT;
        m.y += m.fallV * DT;
        const y = this.flak.floor(m.x, m.z);
        if (m.y > y + 0.4) return;
        m.y = y;
        m.state = "gone";
        w.ev.push({ k: "crash", x: m.x, z: m.z, side: m.side, kind: m.kind });
        if (w.map.inside(m.x, m.z)) explode(w, m.x, m.z, PLANE_CRASH.r, PLANE_CRASH.men, null, PLANE_CRASH.cars);
        return;
      }
      default:
    }
    // ---- đang bay, có việc ----
    const v = m.job;
    if (!v) return this.goHome(m);
    this.evade(m);
    const diving = v.k === "bomb" && v.diving;
    if (w.t < m.dodgeT && !diving) return this.steer(m, m.x + dsin(m.dodgeA) * 40, m.z + dcos(m.dodgeA) * 40, { g: 1.9 });
    if (m.hp < L.hp * WING.home && !diving) return this.goHome(m);
    if (v.k === "out") {
      this.steer(m, v.x, v.z, { v: L.speed * PLANE_V.out });
      if (w.t > v.until || dist(m, v) < 14) this.goHome(m);
      return;
    }
    if (v.k === "chase" || v.k === "patrol") {
      if (this.dogfight(m, K)) {
        m.job = { k: "chase", t: w.t };
        return;
      }
      if (v.k === "patrol") {
        this.circle(m, v, 44, v.s);
        if (w.t > v.until) this.goHome(m);
        return;
      }
      if (w.t - v.t > 5) {
        if (K.cap && w.t < K.cap.until) m.job = { k: "patrol", x: K.cap.x, z: K.cap.z, until: Math.min(K.cap.until, w.t + PATROL.after), s: m.slot % 2 ? 1 : -1 };
        else this.goHome(m);
        return;
      }
      this.circle(m, { x: R.x + R.dir * 60, z: R.z }, 44, m.slot % 2 ? 1 : -1);
      return;
    }
    if (v.k === "scout") {
      if (v.until) {
        this.circle(m, v, 30);
        if (w.tick % 10 === 0) w.recon.glance(m.side, v, 60);
        if (w.t > v.until) this.goHome(m);
      } else if (this.follow(m, v.track) >= v.track.length - 2 || dist(m, v) < 32) v.until = w.t + 20;
      return;
    }
    if (!D) return this.goHome(m);
    if (v.k === "guard") return this.guard(m, D, K);
    if (v.k === "sead") return this.sead(m, D, K, v.key);
    this.bomb(m, D);
  }
  private guard(m: Plane, D: Strike, K: Wing): void {
    const b = D.bombers.map((i) => this.planes[i]).find((q) => q.ok);
    if (!b) return this.goHome(m);
    if (this.flak.seen(m.side, 2).some((e) => e.kind === "falcon" && dist(e, b) < 66) && this.dogfight(m, K)) return;
    const s = m.slot % 2 ? 1 : -1;
    if (b.state !== "fly") return this.circle(m, D.form, 42, s);
    const tx = b.x + dcos(b.a) * 15 * s + dsin(b.a) * 12;
    const tz = b.z - dsin(b.a) * 15 * s + dcos(b.a) * 12;
    this.steer(m, tx, tz, { v: clamp(b.v + dist(m, { x: tx, z: tz }) * 0.5 - 3, PLANE_V.guard[0], PLANE_V.guard[1]), y: 30 });
  }
  private sead(m: Plane, D: Strike, K: Wing, key: number): void {
    const { w } = this;
    const p = this.flak.threats[K.side].get(key);
    const unit = key < STRUCT_KEY ? w.units[key] : null;
    const st = unit ? null : w.structs[key - STRUCT_KEY];
    const gone = !p || (unit ? unit.hp <= 0 : !st || st.hp <= 0);
    if (gone || m.shots <= 0) {
      m.fired = Math.max(m.fired, w.t);
      m.arms = false;
      m.job = { k: "guard" };
      m.shots = Math.max(m.shots, 0);
      return this.circle(m, D.form, 44);
    }
    const d = dist(m, p);
    const g = Math.abs(wrap(datan2(p.x - m.x, p.z - m.z) - m.a));
    const l = dist(D.form, p) || 1;
    const back = p.r + 34;
    const c = { x: p.x + ((D.form.x - p.x) / l) * back, z: p.z + ((D.form.z - p.z) / l) * back };
    if (D.i === 0 || (!D.near && D.i === 1)) return this.circle(m, D.i ? c : D.form, 40);
    if ((m.fired > D.t0 && w.t - m.fired < 3) || d < p.r * 0.75) return this.steer(m, c.x, c.z, { g: 1.5, v: PLANE_V.sead });
    this.steer(m, p.x, p.z, { v: PLANE_V.sead, g: 1.3 });
    if (d < Math.max(ARM_FIRE.range, p.r) && g < ARM_FIRE.angle && w.t > m.next) {
      m.next = w.t + ARM_FIRE.rest;
      m.shots--;
      m.fired = w.t;
      const q = this.flak.launch("arm", m.side, m.x, m.y - 1, m.z, dsin(m.a), -0.1, dcos(m.a), -1);
      q.aim = { x: p.x, y: this.flak.floor(p.x, p.z) + 2, z: p.z, unit: unit?.id, struct: st?.i };
      w.ev.push({ k: "sead", id: m.id, x: m.x, z: m.z, y: m.y, tx: p.x, tz: p.z, side: m.side });
    }
  }
  private bomb(m: Plane, D: Strike): void {
    const { w } = this;
    const V = D.bombers.map((i) => this.planes[i]).filter((q) => q.state === "fly" && q.job?.k === "bomb");
    const j = Math.max(0, V.indexOf(m));
    const b = V[0];
    const off = j ? (j % 2 ? 1 : -1) * 11 * Math.ceil(j / 2) : 0;
    if (D.hand && m.leg < D.hand.ip) {
      // từng chiếc tự bám đường, nối đuôi nhau, nên chiếc nào cũng đi đúng nét vẽ
      if (this.follow(m, D.hand.track) >= D.hand.ip && m.job?.k === "bomb") m.job.diving = true;
      return;
    }
    if (D.i < 2 && !D.hand) {
      const c = D.i === 0 ? D.form : D.ip;
      if (j && b) {
        const tx = b.x + dcos(b.a) * off - dsin(b.a) * 8;
        const tz = b.z - dsin(b.a) * off - dcos(b.a) * 8;
        this.steer(m, tx + dsin(b.a) * 14, tz + dcos(b.a) * 14, { v: clamp(b.v + ((tx - m.x) * dsin(b.a) + (tz - m.z) * dcos(b.a)) * 0.9, PLANE_V.form[0], PLANE_V.form[1]) });
        return;
      }
      if (dist(m, c) > 40) this.steer(m, c.x, c.z, { v: PLANE_V.toTarget });
      else this.circle(m, c, 36);
      return;
    }
    // Lượt ném: bám đúng đường thẳng đã chọn, hạ thấp, thả cả dải bom một lần rồi vọt ra. Bom giữ đà của máy bay nên phải thả từ trước mục tiêu.
    const { hx, hz } = D;
    const q = { x: D.aim.x - hz * off, z: D.aim.z + hx * off };
    const s = (m.x - q.x) * hx + (m.z - q.z) * hz;
    const l = (m.x - q.x) * -hz + (m.z - q.z) * hx;
    const lg = Math.abs(wrap(datan2(hx, hz) - m.a));
    const fl = this.flak.floor(m.x, m.z);
    const fallT = Math.sqrt((2 * Math.max(4, m.y - fl)) / BOMB.fall);
    const lead = m.v * BOMB.carry * fallT;
    if (!m.dropped && s > -lead - 22 && (lg > 0.3 || Math.abs(l) > 9) && s < 20 && !m.round) m.round = true;
    const H = D.hand;
    if (H && m.leg < H.track.length) {
      // vẫn bám nét vẽ cho tới lúc thả; lỡ không thả được thì bỏ nét, vòng lại ném lượt nữa như thường
      if (m.shots > 0 && !m.dropped && s > 20 && !D.hold) {
        m.leg = H.track.length;
        m.round = true;
      } else {
        m.round = false;
        this.follow(m, H.track, q.x - H.at.x, q.z - H.at.z, s < 8 ? Math.max(15, fl + 12) : undefined);
      }
    } else if (m.round) {
      this.steer(m, q.x - hx * 150, q.z - hz * 150, { g: 1.5 });
      if (s < -lead - 62) m.round = false;
      return;
    } else this.steer(m, q.x + hx * (s + 30), q.z + hz * (s + 30), { v: lg > 0.5 ? PLANE_V.runTurn : PLANE_V.run, g: lg > 0.3 ? 1.8 : 1.2, y: s < 8 ? Math.max(15, fl + 12) : undefined });
    if (D.hold) {
      m.passed = true;
      return;
    }
    if (m.shots > 0 && lg < (H ? 0.45 : 0.3) && s + lead > -20 && s < 12) {
      m.shots--;
      m.dropped = true;
      D.dropped++;
      const wild = BOMB.wild + (1 - this.flyK()) * BOMB.wildWeather + (w.night ? BOMB.wildNight : 0);
      const x = m.x + dsin(m.a) * lead + w.rand(-wild, wild);
      const z = m.z + dcos(m.a) * lead + w.rand(-wild, wild);
      if (!D.load) w.volleys.push((D.load = { side: m.side, x, z, left: 0, until: w.t + 9, cars: 0, men: 0, works: 0, houses: 0, bomb: true }));
      D.load.left++;
      this.bombs.push({ x, z, x0: m.x, y0: m.y - 1, z0: m.z, at: w.t + fallT, born: w.t, load: D.load, side: m.side });
      w.sides[m.side].missiles = Math.max(0, w.sides[m.side].missiles - BOMB.stock);
    }
    if (s > 4 || !m.shots) m.passed = true;
  }
  private dropBombs(): void {
    const { w } = this;
    if (!this.bombs.length) return;
    this.bombs = this.bombs.filter((b) => {
      if (w.t < b.at) return true;
      if (b.load) {
        b.load.left--;
        b.load.until = w.t + 1.1;
      }
      if (!w.map.inside(b.x, b.z, 0)) return false;
      w.ev.push({ k: "boom", x: b.x, z: b.z, n: 3, kind: "bomb" });
      w.load = b.load;
      explode(w, b.x, b.z, BOMB.r, BOMB.men, null, BOMB.cars, 1);
      w.load = null;
      w.navy?.blast(b.x, b.z, BOMB.r, BOMB.ship, b.side);
      dig(w, b.x, b.z, BOMB.hole, BOMB.deep, true);
      return false;
    });
  }
  private land(m: Plane, R: { x: number; z: number; dir: number; y: number; deck: boolean }): void {
    this.evade(m);
    if (this.w.t < m.dodgeT) return this.steer(m, m.x + dsin(m.dodgeA) * 40, m.z + dcos(m.dodgeA) * 40, { g: 1.6 });
    if (R.deck) {
      this.steer(m, R.x, R.z, { v: dist(m, R) < 60 ? 34 : undefined, y: dist(m, R) < 60 ? R.y + 4 : undefined, g: 1.5 });
      if (dist(m, R) < 11) {
        m.state = "refit";
        m.until = this.w.t + PLANES[m.kind].refit;
        m.v = 0;
        m.b = m.n = 0;
      }
      return;
    }
    const d = R.dir;
    const A = { x: R.x - d * 150, z: R.z + (m.z > R.z ? 44 : -44) };
    const B = { x: R.x - d * 118, z: R.z };
    if (m.stage === 0) {
      this.steer(m, A.x, A.z);
      if (dist(m, A) < 34 || ((m.x - A.x) * d < 0 && Math.abs(m.z - R.z) < 60)) m.stage = 1;
    } else if (m.stage === 1) {
      this.steer(m, B.x, B.z, { v: 34, g: 1.5 });
      if (dist(m, B) < 20) m.stage = 2;
    } else {
      const left = (R.x - d * 40 - m.x) * d;
      const jam = this.planes.some((o) => o !== m && o.wing === m.wing && o.state === "home" && o.stage === 2 && (o.x - m.x) * d > 0 && (o.x - m.x) * d < 14);
      this.steer(m, m.x + d * 22, R.z, { v: jam ? 19 : 28, y: R.y + clamp((left / 60) * 18, 0, 26), g: 1.5 });
      if (left < 3 && m.y < R.y + 1.6) {
        m.state = "brake";
        m.y = R.y;
      } else if (left < -46) m.stage = 0;
    }
  }
  /** Không chiến: bám đuôi, bắn tên lửa khi mũi đã chĩa trúng, không đuổi vào lưới phòng không. */
  private dogfight(m: Plane, K: Wing): boolean {
    const { w } = this;
    const L = this.threatsOf(K);
    let e: Flyer | null = null;
    let bp = -1e9;
    for (const q of this.flak.seen(m.side, 2.5)) {
      if (q.kind === "cruise" || falls(q.kind) || L.some((p) => len(p.x - q.x, p.z - q.z) < p.r * 0.85)) continue;
      let p = -dist(m, q) * 0.35 + (q.kind === "valk" ? 30 : q.kind === "heli" ? 16 : 14);
      if (this.planes.some((o) => o !== m && o.side === m.side && o.target === q && o.ok)) p -= 12;
      if (m.target === q) p += 9;
      if (p > bp) {
        bp = p;
        e = q;
      }
    }
    if (!e || dist(m, e) > 170) {
      m.target = null;
      return false;
    }
    m.target = e;
    const d = dist(m, e);
    const tx = e.x + (dsin(e.a) * e.v * d) / 150;
    const tz = e.z + (dcos(e.a) * e.v * d) / 150;
    const g = Math.abs(wrap(datan2(tx - m.x, tz - m.z) - m.a));
    if (w.t < m.over) {
      this.steer(m, m.x + dsin(m.a) * 30, m.z + dcos(m.a) * 30, { v: PLANE_V.fight });
      return true;
    }
    if (d < 17) {
      m.over = w.t + 0.9;
      this.steer(m, m.x + dsin(m.a) * 30, m.z + dcos(m.a) * 30, { v: PLANE_V.fight });
      return true;
    }
    this.steer(m, tx, tz, { v: e.kind === "heli" ? PLANE_V.vsHeli : d > 45 ? PLANE_V.fight : PLANE_V.close, y: e.y + (e.kind === "heli" ? 9 : 1), g: 1.35 });
    if (m.shots > 0 && !m.arms && w.t > m.next && d > AAM_FIRE.min && d < AAM_FIRE.max && g < AAM_FIRE.angle) {
      m.next = w.t + AAM_FIRE.rest;
      m.shots--;
      const q = this.flak.launch("aam", m.side, m.x, m.y - 0.6, m.z, dsin(m.a), (e.y - m.y) / d, dcos(m.a), -1);
      q.fly = e;
    } else if (d < PLANE_GUN.range && g < PLANE_GUN.angle) {
      const good = spec(K).good === "air" ? TALENT.airGood : spec(K).bad === "air" ? TALENT.airBad : 1;
      e.hurt(PLANE_GUN.dmg * good * (e.kind === "falcon" ? PLANE_GUN.vsFalcon : 1), m.side, -1, "gun");
      if (w.tick % 2 === 0) w.ev.push({ k: "airgun", id: m.id, x: m.x, z: m.z, y: m.y, tx: e.x, tz: e.z, r: e.y, side: m.side });
    }
    return true;
  }
}
