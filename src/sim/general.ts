/**
 * TƯỚNG: đọc tình hình, chấm điểm các cách đánh theo tính cách, giao vai cho từng tiểu đoàn, CHỜ NHAU rồi mới đánh, đổi ý khi hỏng.
 * Tư lệnh chỉ nói "đánh chỗ này"; đánh thế nào là việc của tướng.
 */
import { GENERALS, type GeneralSpec, GUN_CALL, JOIN, PLAN_NAME, type PlanKind } from "../content/generals";
import { UNITS } from "../content/units";
import { centerOf, clamp, dcos, dist, dsin, headingTo, len, type P2 } from "./fmath";
import { seenWorks } from "./engineer";
import type { Pt } from "./mapdef";
import type { Battalion, Division, Intel, Phase, Plan, PlanLine, Province, Side, Task, TaskKind, Unit } from "./types";
import { driveTo } from "./vehicles";
import type { World } from "./world";

export interface Goal extends P2 {
  name: string;
  prov: number;
}
/** Từ xa hơn mức này thì phải hành quân tới chỗ tập kết trước, tới nơi mới bày trận. */
const FAR = 135;
const FORM_UP = 98;

const spec = (d: Division): GeneralSpec => GENERALS[d.general] ?? GENERALS["Duty Officer"];
const K = (w: World, x: number, z: number): P2 => ({ x: clamp(x, 8, w.map.w - 8), z: clamp(z, 8, w.map.h - 8) });
export const goalOf = (w: World, d: Division): Goal => {
  const at = d.order.via ?? d.order.prov;
  const p = at >= 0 ? w.provs[at] : null;
  return p ? { x: p.x, z: p.z, name: p.name, prov: p.id } : { x: d.order.x, z: d.order.z, name: "điểm hẹn", prov: -1 };
};
export const tell = (w: World, d: Division, text: string, pri = 5): void => {
  w.ev.push({ k: "general", id: d.id, side: d.side, text, pri, x: d.hq.x, z: d.hq.z, who: d.general });
};
export const alive = (w: World, L: readonly Battalion[]): Battalion[] => L.filter((b) => w.alive(b).length > 0 || (b.mate !== null && b.kind !== "inf" && w.alive(b.mate).length > 0));
/** Quân đánh nhau của sư đoàn, không kể pháo, phòng không, xe chỉ huy. */
export function fighters(_w: World, d: Division): Unit[] {
  const out: Unit[] = [];
  for (const b of d.all) if (b.kind === "tank" || b.kind === "ifv" || b.kind === "inf") for (const u of b.units) if (u.up) out.push(u);
  return out;
}
export const powerOf = (w: World, L: readonly Battalion[]): number => {
  let s = 0;
  for (const b of L) {
    s += w.power(w.alive(b));
    if (b.mate && b.kind !== "inf") s += w.power(w.alive(b.mate));
  }
  return s;
};

/** Giao việc cho một tiểu đoàn, xóa việc cũ. Tiểu đoàn cơ giới thì lính đi theo xe. */
export function give(w: World, b: Battalion, v: Task): void {
  if (b.routed > w.t) {
    b.task = { ...v, at: w.t, stand: v.stand ?? b.div.order.stand };
    return;
  }
  b.task = { ...v, at: w.t, stand: v.stand ?? b.div.order.stand };
  b.there = false;
  b.loud = false;
  b.turnAt = 0;
  if (b.kind !== "inf") {
    for (const u of b.units) {
      if (!u.hurt) {
        u.path = null;
        u.spot = null;
        u.back = false;
      }
      u.bound = false;
    }
    const m = b.mate;
    if (m && w.alive(m).length) {
      const cars = w.alive(b).length > 0;
      const t: Task = { ...v, path: null, at: w.t, set: false, started: false };
      if (cars && (v.k === "march" || v.k === "assault" || v.k === "charge")) {
        t.k = "follow";
        t.follow = b;
      } else if (v.k === "pin") t.k = "hold";
      if (v.k === "hold" || v.k === "pin") {
        // lính đứng chếch trước xe một chút, xe nhìn qua đầu lính
        t.x = v.x + v.hx * 5 + v.hz * 7;
        t.z = v.z + v.hz * 5 - v.hx * 7;
      }
      if (!cars) t.k = v.k === "charge" ? "assault" : v.k;
      if (!m.mounted) give(w, m, t);
      else m.task = { ...t };
    }
  } else
    for (const u of b.units)
      if ((u.act.k === "move" && u.act.why !== "save") || u.act.k === "dig") {
        u.work = -1;
        if (u.cover?.by === u.id) u.cover.by = -1;
        u.cover = null;
        u.act = { k: "idle", t: 0 };
      }
}

export function shell(w: World, d: Division, x: number, z: number, r: number, n: number, kind: "he" | "smoke" = "he"): void {
  const L = alive(w, d.arty);
  if (!L.length) return;
  const each = Math.max(1, Math.ceil(n / L.length));
  for (const b of L) w.fireMission(b, { x, z, r, n: each, kind });
}
/** Pháo đã vào trận địa chưa: mọi khẩu đứng yên và với tới q. Không có pháo thì khỏi đợi. */
const gunsReady = (w: World, d: Division, q: P2): boolean => alive(w, d.arty).every((b) => w.alive(b).every((u) => !u.path && dist(u, q) < UNITS.arty.range && dist(u, b.task) < 40));
/** Pháo chừa quanh cầu của mình chừng này. */
const BRIDGE_PAD = 40;
/** Đợi pháo thêm nhiều nhất từng này giây, quá thì đánh luôn kẻo lỡ thời cơ. */
const GUN_WAIT = 20;
export const shelling = (w: World, d: Division): boolean => alive(w, d.arty).some((b) => b.queue.length > 0);

/** Chỗ đáng oanh tạc nhất quanh q: đông lính, xe nhẹ, đang đứng yên; ở trong hào thì thôi vì rocket không phá nổi hào. */
export function rocketTarget(w: World, d: Division, q: P2, R = 30): P2 | null {
  const foes = w.foes(d.side, q.x, q.z, R + 12, 9);
  const G: Record<string, number> = { inf: 0.8, arty: 2.6, rocket: 2.8, aa: 2.4, hq: 1.6, tank: 1.5, ifv: 1.8 };
  let best: (P2 & { p: number }) | null = null;
  for (const e of foes) {
    if (dist(e, q) > R) continue;
    let p = 0;
    const L: P2[] = [];
    for (const f of foes) {
      if (dist(e, f) >= 12) continue;
      const u = w.units[f.id];
      p += (G[f.kind] ?? 1) * (f.v > 3 ? 0.45 : 1) * (u.cover?.work !== undefined || (u.berm !== null && u.berm >= 0) ? 0.25 : 1);
      const s = f.v > 1 ? f.v * (f.back ? -2.2 : 2.2) : 0;
      L.push({ x: clamp(f.x + dsin(f.a) * s, 3, w.map.w - 3), z: clamp(f.z + dcos(f.a) * s, 3, w.map.h - 3) });
    }
    const c = centerOf(L);
    if (p >= 2.4 && (!best || p > best.p) && !w.near(d.side, c.x, c.z, 20).length) best = { ...c, p };
  }
  return best;
}
function rockets(w: World, d: Division, x: number, z: number): boolean {
  for (const b of alive(w, d.rk)) {
    const L = w.alive(b).filter((u) => u.reload <= 0 && !u.volley);
    if (!L.length || b.queue.length) continue;
    const m = rocketTarget(w, d, { x, z });
    if (!m || L.some((u) => dist(u, m) > UNITS.rocket.range)) return false;
    b.queue.push({ x: m.x, z: m.z, r: GUN_CALL.rocketR, n: L.length, kind: "he" });
    d.rocketAt = w.t + GUN_CALL.rocket;
    return true;
  }
  return false;
}
const flare = (w: World, d: Division): void => {
  w.ev.push({ k: "flare", side: d.side, x: d.hq.x, z: d.hq.z, id: d.id });
};

// ==================== CHẤM ĐIỂM ====================
export interface Weighing {
  foe: number;
  own: number;
  ratio: number;
  known: number;
  list: { k: PlanKind; score: number }[];
}
export function assess(w: World, d: Division, P: Goal): Weighing {
  const g = spec(d);
  const foes = w.foes(d.side, P.x, P.z, 50, 60);
  const cars = foes.filter((e) => e.kind === "tank" || e.kind === "ifv").length;
  const men = foes.filter((e) => e.kind === "inf").length;
  const foe = Math.max(3, w.power(foes));
  const a = powerOf(w, d.a);
  const b = powerOf(w, d.b);
  const i = powerOf(w, d.inf);
  const own = a + b + i;
  const r = own / foe;
  const tanks = [...d.a, ...d.b].filter((q) => q.kind !== "inf").reduce((s, q) => s + w.alive(q).length, 0);
  const town = w.map.town[w.map.cell(P.x, P.z)] > 0 || w.provs[P.prov]?.kind === "city";
  const arty = alive(w, d.arty).length;
  const works = Math.min(2, seenWorks(w, d.side, P, 36).length);
  const menA = alive(w, d.inf).length + [...d.a, ...d.b].filter((q) => q.kind === "inf" || (q.mate && w.alive(q.mate).length > 4)).length;
  const S: Record<PlanKind, number> = {
    front: 42 + 6 * Math.min(r, 3),
    pincer: (a > 2 && b > 2 ? 46 : 8) + (foes.length > 2 ? 10 : 0) - (r > 3 ? 8 : 0) + works * 4,
    dagger: tanks >= 3 ? 32 + 11 * Math.min(r, 2.5) - (town ? men * 1.4 : 0) - works * 7 : 5,
    grind: arty ? 34 + Math.min(20, foes.length * 2.2) + (town ? 4 : 0) + works * 8 : 0,
    lure: a > 2 && b > 2 && foes.length ? 28 + (r < 1.25 ? 16 : 0) + (cars >= 2 ? 16 : -8) : 0,
    street: town && menA >= 2 ? 40 + Math.min(16, men) : 4
  };
  const list = (Object.keys(S) as PlanKind[]).map((k) => ({ k, score: Math.round(Math.min(99, S[k] * (g.like[k] ?? 1))) })).sort((x, y) => y.score - x.score);
  return { foe, own, ratio: r, known: foes.length, list };
}

// ==================== LẬP KẾ HOẠCH ====================
interface Kit {
  a: P2;
  l: P2;
  H: { hx: number; hz: number };
  at(n: number, s?: number): P2;
  go(L: readonly Battalion[], q: P2, then: TaskKind, o?: Partial<Task> & { line?: PlanLine["kind"]; hx?: number; hz?: number }): Pt[];
  set(L: readonly Battalion[], v: Partial<Task> & { k: TaskKind; x: number; z: number }, gap?: number): void;
  guns(n: number): void;
  arrived(...L: (readonly Battalion[])[]): boolean;
  has(L: readonly Battalion[]): boolean;
  center(L: readonly Battalion[]): P2;
}
const unitsOf = (w: World, L: readonly Battalion[]): Unit[] => L.flatMap((b) => (w.alive(b).length ? w.alive(b) : b.mate ? w.alive(b.mate) : []));

function kit(w: World, d: Division, P: Goal, a: P2, lines: PlanLine[]): Kit {
  const l = { x: -a.z, z: a.x };
  const H = { hx: a.x, hz: a.z };
  const at = (n: number, s = 0): P2 => K(w, P.x - a.x * n + l.x * s, P.z - a.z * n + l.z * s);
  const has = (L: readonly Battalion[]): boolean => alive(w, L).length > 0;
  const center = (L: readonly Battalion[]): P2 => (has(L) ? centerOf(unitsOf(w, L)) : at(42));
  const spread = (L: readonly Battalion[], x: number, z: number, hx: number, hz: number, gap: number): [Battalion, P2][] => {
    const A = alive(w, L);
    // ai đang ở phía nào thì nhận chỗ phía đó, khỏi cắt mặt nhau
    const row = [...A].sort((p, q) => p.c.x * -hz + p.c.z * hx - (q.c.x * -hz + q.c.z * hx) || p.id - q.id);
    return row.map((b, i) => {
      const s = (i - (row.length - 1) / 2) * gap;
      return [b, K(w, x - hz * s - hx * (i % 2) * 5, z + hx * s - hz * (i % 2) * 5)];
    });
  };
  return {
    a,
    l,
    H,
    at,
    has,
    center,
    go(L, q, then, o = {}) {
      const { line = "march", hx = H.hx, hz = H.hz, ...t } = o;
      let first: Pt[] = [];
      spread(L, q.x, q.z, hx, hz, 18).forEach(([b, g], i) => {
        const layer = b.kind === "inf" ? 1 : 0;
        const s = w.map.snap(layer, g.x, g.z);
        const from = w.alive(b).length ? centerOf(w.alive(b)) : b.c;
        if (dist(from, s) < 14) give(w, b, { hx, hz, ...t, k: then, x: s.x, z: s.z });
        else {
          const p = w.route(layer, d.side, from, s.x, s.z, t.quiet ? 7 : 1)?.pts ?? null;
          give(w, b, { hx, hz, delay: i * 1.6, ...t, k: "march", x: s.x, z: s.z, path: p, then });
          if (p) {
            lines.push({ bn: b.id, pts: [[from.x, from.z], ...p], kind: line });
            if (!first.length) first = p;
          }
        }
      });
      return first;
    },
    set(L, v, gap = 16) {
      const hx = v.hx ?? H.hx;
      const hz = v.hz ?? H.hz;
      for (const [b, g] of spread(L, v.x, v.z, hx, hz, gap)) give(w, b, { ...v, x: g.x, z: g.z, hx, hz });
    },
    guns(n) {
      const q = at(n);
      alive(w, d.arty).forEach((b, i) => give(w, b, { k: "hold", ...K(w, q.x + l.x * i * 26, q.z + l.z * i * 26), ...H }));
      alive(w, d.rk).forEach((b) => give(w, b, { k: "hold", ...at(n + 10, 20), ...H }));
      alive(w, d.aa).forEach((b, i) => give(w, b, { k: "hold", ...at(n * 0.62, i % 2 ? 16 : -14), ...H }));
    },
    arrived: (...G) => G.every((L) => alive(w, L).every((b) => b.there || b.task.k === "assault" || b.routed > w.t || (b.task.k !== "march" && b.task.k !== "fallback" && !w.alive(b).some((u) => u.path)))),
  };
}

function axisTo(w: World, d: Division, P: P2): P2 {
  const F = fighters(w, d);
  const c = F.length ? centerOf(F) : d.hq;
  const from = dist(c, P) < 30 ? w.homes[d.side] : c;
  const L = dist(from, P) || 1;
  return dist(from, P) < 1 ? { x: d.side ? -1 : 1, z: 0 } : { x: (P.x - from.x) / L, z: (P.z - from.z) / L };
}

/** Hai đường vòng sườn: chọn đường ít bị nhìn thấy hơn. */
function flankWay(w: World, d: Division, L: readonly Battalion[], P: P2, a: P2): { q: P2; p: Pt[]; s: number } | null {
  const U = unitsOf(w, L);
  if (!U.length) return null;
  const c = centerOf(U);
  const l = { x: -a.z, z: a.x };
  let best: { g: number; q: P2; p: Pt[]; s: number } | null = null;
  const order = c.x * l.x + c.z * l.z >= P.x * l.x + P.z * l.z ? [1, -1] : [-1, 1];
  for (const s of order) {
    const q = K(w, P.x + l.x * s * 52 + a.x * 2, P.z + l.z * s * 52 + a.z * 2);
    const k = w.map.snap(0, q.x, q.z);
    if (dist(k, P) < 32) continue;
    const p = w.route(U[0].kind === "inf" ? 1 : 0, d.side, c, k.x, k.z, 7);
    if (!p) continue;
    const g = p.cost + w.foes(d.side, k.x, k.z, 36, 30).length * 40;
    if (!best || g < best.g) best = { g, q: k, p: p.pts, s };
  }
  return best;
}

function open(w: World, d: Division, k: string, name: string, P: Goal, a: P2, phases: Phase[], lines: PlanLine[], more: Partial<Plan> = {}): Plan {
  const h: Plan = { k, name, P, a, l: { x: -a.z, z: a.x }, phases, i: -1, phase: "", t0: w.t, phaseAt: w.t, lines, power0: Math.max(3, d.power), hold: false, ...more };
  d.plan = h;
  return h;
}
function next(w: World, d: Division): void {
  const h = d.plan!;
  h.i++;
  h.phaseAt = w.t;
  h.gunsAt = undefined;
  const p = h.phases[h.i];
  h.phase = p?.name ?? "";
  p?.enter();
}

/** Cứ điểm địch nằm chắn trên đường tới đích mà ta biết là có quân giữ. */
function gate(w: World, d: Division, pts: readonly Pt[], P: P2): Province | null {
  if (d.order.k !== "attack" || d.order.via !== undefined || d.parent >= 0) return null;
  let best: Province | null = null;
  let m = dist(d.c, P) - 40;
  for (const p of w.provs) {
    if (p.owner !== 1 - d.side || w.peace.has(p.nation) || p.id === d.order.prov) continue;
    const far = dist(p, d.c);
    if (far > m) continue;
    let near = 1e9;
    let a: P2 = d.c;
    for (const q of pts) {
      const b = { x: q[0], z: q[1] };
      const L = dist(a, b) || 1;
      const k = clamp(((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / (L * L), 0, 1);
      near = Math.min(near, len(a.x + (b.x - a.x) * k - p.x, a.z + (b.z - a.z) * k - p.z));
      a = b;
    }
    if (near > 52 || w.power(w.foes(d.side, p.x, p.z, 62, 120)) < d.power * 0.2) continue;
    m = far;
    best = p;
  }
  return best;
}
function takeFirst(w: World, d: Division, p: Province): void {
  d.order.via = p.id;
  d.failed = "";
  tell(w, d, `${p.name} nằm chắn giữa đường. Lấy nó trước đã.`, 7);
  planAttack(w, d);
}

export function planAttack(w: World, d: Division, force?: PlanKind): void {
  if (d.order.via !== undefined && w.provs[d.order.via].owner !== 1 - d.side) d.order.via = undefined;
  const P = goalOf(w, d);
  const F = fighters(w, d);
  d.c = F.length ? centerOf(F) : { x: d.hq.x, z: d.hq.z };
  d.power = w.power(F);
  if (dist(d.c, P) > FAR && !w.foes(d.side, d.c.x, d.c.z, 70, 8).length) return planApproach(w, d, P, () => planAttack(w, d, force));
  if (d.order.night && !w.night && w.t - d.order.t < 330) return planWait(w, d, P, force);
  const g = spec(d);
  const G = assess(w, d, P);
  let k = force ?? G.list[0].k;
  if (!force && d.failed === k && G.list[1].score > 25) k = G.list[1].k;
  const a = axisTo(w, d, P);
  const lines: PlanLine[] = [];
  const t = kit(w, d, P, a, lines);
  const { at, l } = t;
  const name = g.name;
  const phases: Phase[] = [];
  const A = d.a;
  const B = d.b;
  const I = d.inf;
  const all = [...A, ...B, ...I];
  const foesNear = (R: number): Intel[] => w.foes(d.side, P.x, P.z, R, 8);
  const works = seenWorks(w, d.side, P, 36);
  const aim = works.length ? centerOf(works) : { x: P.x + a.x * 2, z: P.z + a.z * 2 };
  const nameOf = (L: readonly Battalion[], other: string): string => alive(w, L)[0]?.name ?? other;
  if (works.length) tell(w, d, `Chúng đã đào công sự ở ${P.name}. Pháo dọn trước rồi mới vào!`, 6);

  if (k === "pincer") {
    const v = powerOf(w, B) >= 2 ? B : A;
    const gh = v === B ? A : B;
    const V = flankWay(w, d, v, P, a) ?? { q: at(20, 44), p: [[P.x, P.z]] as Pt[], s: 1 };
    const face = { hx: -V.s * l.x, hz: -V.s * l.z };
    phases.push({
      name: "Vào chỗ, chờ cánh vòng",
      max: 62,
      enter() {
        t.go(gh, at(40, -V.s * 8), "pin", { line: "pin" });
        t.go(I, at(28, -V.s * 4), "hold", { line: "pin" });
        t.go(v, V.q, "hold", { line: "flank", quiet: true, holdFire: true, ...face });
        lines.push({ bn: alive(w, v)[0]?.id ?? 0, pts: [[V.q.x, V.q.z], [P.x + l.x * V.s * 12, P.z + l.z * V.s * 12]], kind: "flank" });
        t.guns(76);
        tell(w, d, `${nameOf(gh, "Chính diện")} ghìm trước mặt. ${nameOf(v, "Cánh vòng")} vòng cánh ${V.s * (d.side ? -1 : 1) > 0 ? "phải" : "trái"}, đi kín, chưa được nổ súng.`, 6);
      },
      done: () => t.arrived(gh) && (t.arrived(v) || dist(t.center(v), V.q) < 16)
    });
    phases.push({
      name: "Pháo dập, thả khói",
      max: 11,
      guns: true,
      enter() {
        flare(w, d);
        shell(w, d, aim.x, aim.z, 9, 5);
        rockets(w, d, aim.x, aim.z);
        shell(w, d, P.x - a.x * 14, P.z - a.z * 14, 7, 2, "smoke");
        tell(w, d, "Hai cánh đã vào chỗ. Pháo, bắn!", 6);
      },
      done: () => !shelling(w, d)
    });
    phases.push({
      name: "Khép gọng kìm",
      max: 60,
      enter() {
        flare(w, d);
        t.set(v, { k: "assault", x: P.x + l.x * V.s * 5, z: P.z + l.z * V.s * 5, ...face, hard: true });
        t.set(gh, { k: "pin", ...at(30, -V.s * 8) });
        t.set(I, { k: "assault", ...at(10) });
        tell(w, d, `${nameOf(v, "Cánh vòng")} đánh vào sườn! Chính diện giữ chặt chúng lại!`, 7);
      },
      done: () => (t.has(v) && dist(t.center(v), P) < 24) || foesNear(28).length < 2
    });
  } else if (k === "dagger") {
    const g0 = at(68);
    const q = K(w, P.x + a.x * 13, P.z + a.z * 13);
    phases.push({
      name: "Gom quân một chỗ",
      max: 48,
      enter() {
        t.go(A, K(w, g0.x + l.x * 14, g0.z + l.z * 14), "hold", { line: "gather" });
        t.go(B, K(w, g0.x - l.x * 14, g0.z - l.z * 14), "hold", { line: "gather" });
        t.go(I, K(w, g0.x - a.x * 13, g0.z - a.z * 13), "hold", { line: "gather" });
        t.guns(90);
        lines.push({ bn: d.a[0]?.id ?? 0, pts: [[g0.x, g0.z], [P.x, P.z], [q.x, q.z]], kind: "thrust" });
        tell(w, d, "Tất cả xe tăng gom về một chỗ. Ta đâm thẳng.", 6);
      },
      done: () => t.arrived(A, B)
    });
    phases.push({
      name: "Pháo mở cửa",
      max: 12,
      guns: true,
      enter() {
        shell(w, d, P.x - a.x * 4, P.z - a.z * 4, 9, 6);
        rockets(w, d, P.x - a.x * 2, P.z - a.z * 2);
        for (const s of [17, -17]) shell(w, d, P.x + l.x * s - a.x * 8, P.z + l.z * s - a.z * 8, 3, 1, "smoke");
        tell(w, d, "Pháo mở cửa, khói che hai bên sườn!", 6);
      },
      done: () => alive(w, d.arty).every((b) => b.queue.length < 2)
    });
    phases.push({
      name: "Đâm xuyên",
      max: 40,
      enter() {
        flare(w, d);
        t.set([...A, ...B], { k: "charge", x: q.x, z: q.z }, 20);
        const lead = alive(w, A)[0] ?? alive(w, B)[0];
        for (const b of alive(w, I)) give(w, b, lead ? { k: "follow", follow: lead, x: P.x, z: P.z, ...t.H } : { k: "assault", x: P.x, z: P.z, ...t.H });
        tell(w, d, "XUNG PHONG! Không dừng lại vì bất cứ thứ gì!", 8);
      },
      done: () => alive(w, [...A, ...B]).every((b) => b.task.k !== "charge")
    });
  } else if (k === "grind") {
    phases.push({
      name: "Dàn hàng ngang",
      max: 46,
      enter() {
        t.go(A, at(46, 14), "pin", { line: "gather" });
        t.go(B, at(46, -14), "pin", { line: "gather" });
        t.go(I, at(58), "hold", { line: "gather" });
        t.guns(86);
        lines.push({ bn: alive(w, d.arty)[0]?.id ?? 0, pts: [at(26), P, K(w, P.x + a.x * 12, P.z + a.z * 12)].map((p): Pt => [p.x, p.z]), kind: "fire" });
        tell(w, d, "Dàn hàng ngang sau màn pháo. Không ai vượt lên trước đạn của ta.", 6);
      },
      done: () => t.arrived(A, B)
    });
    ([[24, 36, "Lớp pháo thứ nhất"], [10, 25, "Lớp pháo thứ hai"], [-3, 15, "Lớp pháo thứ ba"]] as const).forEach(([n, m, label], i) =>
      phases.push({
        name: label,
        max: 24,
        enter() {
          const q = at(n);
          for (const s of [8, -8]) shell(w, d, q.x + l.x * s, q.z + l.z * s, 8, 3);
          if (i !== 1) rockets(w, d, q.x - a.x * 4, q.z - a.z * 4);
          if (i) {
            t.set(A, { k: "assault", ...at(m + 4, 12) });
            t.set(B, { k: "assault", ...at(m + 4, -12) });
            const lead = alive(w, A).find((b) => b.kind !== "inf");
            for (const b of alive(w, I)) give(w, b, lead ? { k: "follow", follow: lead, ...at(m), ...t.H } : { k: "assault", ...at(m), ...t.H });
          }
          tell(w, d, i ? "Pháo chuyển làn lên trước. Tiến theo!" : "Pháo, cày nát tuyến đầu cho ta!", 5);
        },
        done: () => !shelling(w, d) && !w.rounds.some((p) => p.side === d.side && p.kind === "he" && dist(p, P) < 60)
      })
    );
  } else if (k === "lure") {
    const bait = A;
    const trap = [B, I];
    const T = at(84);
    const s = 0.6;
    let teased = 0;
    phases.push({
      name: "Đặt bẫy",
      max: 52,
      enter() {
        t.go(B, K(w, T.x + l.x * 25, T.z + l.z * 25), "hold", { line: "ambush", quiet: true, holdFire: true, hide: true, hx: -l.x * s + a.x * 0.5, hz: -l.z * s + a.z * 0.5 });
        t.go(I, K(w, T.x - l.x * 22, T.z - l.z * 22), "hold", { line: "ambush", quiet: true, holdFire: true, hx: l.x * s + a.x * 0.5, hz: l.z * s + a.z * 0.5 });
        t.go(bait, at(60), "pin", { line: "gather" });
        t.guns(106);
        lines.push({ bn: bait[0]?.id ?? 0, pts: [at(42), T].map((p): Pt => [p.x, p.z]), kind: "back" });
        tell(w, d, `${nameOf(B, "Cánh sau")} và bộ binh nấp hai bên, giữ lửa. ${nameOf(bait, "Mồi")} ra mặt cho chúng thấy.`, 6);
      },
      done: () => t.arrived(...trap)
    });
    phases.push({
      name: "Thả mồi",
      max: 32,
      enter() {
        t.set(bait, { k: "assault", ...at(32) });
        tell(w, d, `${nameOf(bait, "Mồi")}, chọc cho chúng tức rồi quay đầu!`, 5);
      },
      done: () => {
        if (unitsOf(w, bait).some((u) => w.t - u.hitAt < 4 || w.t - u.shotAt < 3)) teased++;
        return teased > 7 || !t.has(bait);
      }
    });
    phases.push({
      name: "Giả thua, kéo địch vào bẫy",
      max: 34,
      enter() {
        t.set(bait, { k: "fallback", ...at(93), bait: true });
        const q = at(48);
        shell(w, d, q.x, q.z, 5, 1, "smoke");
        tell(w, d, "Rút! Cứ để chúng tưởng ta thua.", 6);
      },
      done: () => w.foes(d.side, T.x, T.z, 42, 5).length >= 2
    });
    phases.push({
      name: "Sập bẫy",
      max: 24,
      enter() {
        const n = w.foes(d.side, T.x, T.z, 48, 6).length;
        flare(w, d);
        t.set(bait, { k: "pin", ...at(86) });
        for (const b of all) {
          b.loud = true;
          b.task.holdFire = false;
        }
        if (n) {
          shell(w, d, T.x + a.x * 12, T.z + a.z * 12, 8, 4);
          rockets(w, d, T.x + a.x * 14, T.z + a.z * 14);
          d.tags.add("sprung");
        }
        tell(w, d, n ? "Chúng vào bẫy rồi. KHAI HỎA!" : "Chúng không cắn câu. Vậy ta đánh thật.", n ? 8 : 4);
      },
      done: () => !w.foes(d.side, T.x, T.z, 48, 5).length
    });
  } else if (k === "street") {
    const men = [...I, ...[...A, ...B].filter((b) => b.kind === "inf")];
    const cars = [...A, ...B].filter((b) => b.kind !== "inf");
    phases.push({
      name: "Vào bìa phố",
      max: 52,
      enter() {
        t.go(men, at(34), "hold", { line: "attack" });
        t.go(cars, at(46), "pin", { line: "pin" });
        t.guns(84);
        lines.push({ bn: men[0]?.id ?? 0, pts: [at(34), P].map((p): Pt => [p.x, p.z]), kind: "attack" });
        tell(w, d, "Không dùng pháo. Lấn từng căn nhà một, giữ nguyên phố cho dân.", 6);
      },
      done: () => t.arrived(men, cars)
    });
    ([[20, "Lấn dãy nhà thứ nhất"], [9, "Lấn dãy nhà thứ hai"]] as const).forEach(([n, label]) =>
      phases.push({
        name: label,
        max: 42,
        enter() {
          t.set(men, { k: "assault", ...at(n) }, 13);
          t.set(cars, { k: "pin", ...at(n + 18) });
          for (const b of alive(w, cars)) if (b.mate && w.alive(b.mate).length) give(w, b.mate, { k: "assault", ...at(n), ...t.H });
          tell(w, d, n > 15 ? "Vào dãy nhà đầu. Từng căn một!" : "Sang dãy tiếp theo!", 5);
        },
        done: () => w.t - (d.plan?.phaseAt ?? 0) > 8 && t.arrived(men) && !w.foes(d.side, at(n).x, at(n).z, 16, 5).length
      })
    );
  } else {
    phases.push({
      name: "Chiếm thế đất cao",
      max: 46,
      enter() {
        t.go(A, at(38, 10), "pin", { line: "pin" });
        t.go(B, at(50, -14), "pin", { line: "gather" });
        t.go(I, at(42), "hold", { line: "gather" });
        t.guns(80);
        lines.push({ bn: B[0]?.id ?? 0, pts: [at(48, -13), P].map((p): Pt => [p.x, p.z]), kind: "attack" });
        tell(w, d, `Lấy chỗ cao trước. ${nameOf(A, "Cánh trái")} ghìm, ${nameOf(B, "cánh phải")} tiến từng nấc.`, 5);
      },
      done: () => t.arrived(A, B)
    });
    phases.push({
      name: "Một nửa bắn, một nửa tiến",
      guns: true,
      max: 52,
      enter() {
        shell(w, d, aim.x, aim.z, 9, 4);
        rockets(w, d, aim.x, aim.z);
        t.set(B, { k: "assault", ...at(16, -9) });
        const lead = alive(w, B).find((b) => b.kind !== "inf");
        for (const b of alive(w, I)) give(w, b, lead ? { k: "follow", follow: lead, ...at(12), ...t.H } : { k: "assault", ...at(12), ...t.H });
        tell(w, d, `${nameOf(A, "Cánh trái")} bắn che. ${nameOf(B, "Cánh phải")} và bộ binh, tiến!`, 6);
      },
      done: () => (t.has(B) && dist(t.center(B), P) < 28) || foesNear(32).length < 2
    });
  }
  phases.push({
    name: "Chiếm mục tiêu",
    max: 64,
    enter() {
      t.set([...A, ...B], { k: "assault", x: P.x + a.x * 4, z: P.z + a.z * 4, hard: true }, 15);
      for (const b of alive(w, I)) give(w, b, { k: "assault", x: P.x, z: P.z, ...t.H });
      const c = t.center(I.length ? I : B);
      if (d.plan) d.plan.lines = [{ bn: (I[0] ?? A[0])?.id ?? 0, pts: [[c.x, c.z], [P.x, P.z]], kind: "attack" }];
      tell(w, d, "Tất cả vào chiếm mục tiêu!", 6);
    },
    done: () => false
  });
  open(w, d, k, PLAN_NAME[k], P, a, phases, lines);
  w.ev.push({ k: "plan", id: d.id, side: d.side, text: PLAN_NAME[k], x: d.hq.x, z: d.hq.z, who: name });
  next(w, d);
}

/** Đợi trời tối: nằm im ở chỗ khuất, giữ lửa. Tối thì đánh; bị địch tìm ra trước thì đánh luôn. */
function planWait(w: World, d: Division, P: Goal, force?: PlanKind): void {
  const a = axisTo(w, d, P);
  const t = kit(w, d, P, a, []);
  const h = open(w, d, "wait", PLAN_NAME.wait, P, a, [
    {
      name: "Nằm im chờ trời tối",
      max: 330,
      enter() {
        for (const b of alive(w, d.all)) {
          if (b.kind === "hq") continue;
          const c = w.alive(b).length ? centerOf(w.alive(b)) : b.c;
          const s = w.map.snap(b.kind === "inf" ? 1 : 0, c.x, c.z);
          give(w, b, { k: "hold", x: s.x, z: s.z, ...t.H, hide: true, holdFire: true, quiet: true });
        }
        tell(w, d, `Tất cả nằm im, không ai bắn trước. Trời tối ta sẽ đánh ${P.name}.`, 6);
      },
      done: () => w.night
    }
  ], []);
  h.need = -1;
  h.wait = 0;
  arriveThen.set(d, () => {
    if (!w.night) d.order.night = false;
    planAttack(w, d, force);
  });
  next(w, d);
}

/** Xe tăng còn đánh được của sư đoàn. */
const tanksOf = (w: World, d: Division): Unit[] => [...d.a, ...d.b].filter((b) => b.kind === "tank" && b.routed <= w.t).flatMap((b) => w.alive(b).filter((u) => !u.hurt));
/** Sư đoàn không có tăng: có sư đoàn tăng nào của ta cùng đánh chỗ này mà còn ở phía sau không. */
function armorBehind(w: World, d: Division, P: P2): Division | null {
  if (d.order.k !== "attack" || d.order.alone || d.parent >= 0 || tanksOf(w, d).length) return null;
  const at = d.order.via ?? d.order.prov;
  const own = Math.min(...alive(w, [...d.a, ...d.b, ...d.inf]).map((b) => dist(b.c, P)));
  for (const q of w.divs) {
    if (q === d || q.side !== d.side || q.dead || q.away || q.parent >= 0 || q.order.k !== "attack" || (q.order.prov !== at && q.order.via !== at)) continue;
    if (q.plan?.k === "regroup" || q.plan?.k === "retreat" || q.plan?.k === "wait") continue;
    const U = tanksOf(w, q);
    if (U.length && dist(centerOf(U), P) > Math.max(JOIN.near, own - JOIN.gap)) return q;
  }
  return null;
}
/** Dừng tại chỗ, nấp, chờ xe tăng vượt lên. */
function planJoin(w: World, d: Division, P: Goal, q: Division): void {
  const a = axisTo(w, d, P);
  const t = kit(w, d, P, a, []);
  const name = `Chờ xe tăng của ${q.name}`;
  open(w, d, "join", PLAN_NAME.join, P, a, [
    {
      name,
      max: JOIN.wait,
      enter() {
        for (const b of alive(w, d.all)) {
          if (b.kind === "hq") continue;
          const c = w.alive(b).length ? centerOf(w.alive(b)) : b.c;
          give(w, b, { k: "hold", ...w.map.snap(b.kind === "inf" ? 1 : 0, c.x, c.z), ...t.H, hide: true });
        }
        tell(w, d, `Dừng ở đây, chờ xe tăng của ${q.name} lên trước rồi cùng vào ${P.name}.`, 6);
      },
      done: () => false
    }
  ], []);
  next(w, d);
}

/** Hành quân đường dài: nối đuôi theo thứ tự, dừng ở chỗ khuất ngoài tầm mắt địch rồi mới bày trận. */
function planApproach(w: World, d: Division, P: Goal, then: () => void): void {
  const lead = alive(w, [...d.a, ...d.b, ...d.inf]);
  const cars = lead.some((b) => b.kind !== "inf");
  const from = d.c;
  const r = w.route(cars ? 0 : 1, d.side, from, P.x, P.z, 1.5);
  const pts: Pt[] = r?.pts ?? [[P.x, P.z]];
  const shut = gate(w, d, pts, P);
  if (shut) return takeFirst(w, d, shut);
  let S: P2 = { x: from.x, z: from.z };
  let prev: P2 = from;
  for (const p of pts) {
    const q = { x: p[0], z: p[1] };
    const L = dist(prev, q);
    let stop = false;
    for (let s = 6; s <= L; s += 6) {
      const m = { x: prev.x + ((q.x - prev.x) * s) / L, z: prev.z + ((q.z - prev.z) * s) / L };
      if (dist(m, P) < FORM_UP) {
        stop = true;
        break;
      }
      S = m;
    }
    if (stop) break;
    prev = q;
  }
  const L = dist(S, P) || 1;
  const a = { x: (P.x - S.x) / L, z: (P.z - S.z) / L };
  const lines: PlanLine[] = [{ bn: lead[0]?.id ?? 0, pts: [[from.x, from.z], ...pts], kind: "march" }];
  const t = kit(w, d, P, a, []);
  const h = open(w, d, "march", PLAN_NAME.march, P, a, [
    {
      name: `Hành quân tới ${P.name}`,
      max: 60 + (r?.cost ?? 100) * 0.42,
      enter() {
        const row = alive(w, [...d.a, ...d.b, ...d.inf]);
        row.forEach((b, i) => {
          const n = i - (row.length - 1) / 2;
          const layer = b.kind === "inf" ? 1 : 0;
          const g = w.map.snap(layer, S.x + t.l.x * n * 15 - a.x * (i % 2) * 9, S.z + t.l.z * n * 15 - a.z * (i % 2) * 9);
          const c = w.alive(b).length ? centerOf(w.alive(b)) : b.c;
          if (dist(c, g) < 16) give(w, b, { k: "hold", ...g, ...t.H });
          else give(w, b, { k: "march", ...g, ...t.H, delay: i * 2.4, then: "hold", path: w.route(layer, d.side, c, g.x, g.z, 1.5)?.pts ?? null });
        });
        const g = (b: Battalion, n: number, s: number, k: number): void => give(w, b, { k: "march", ...K(w, S.x - a.x * n + t.l.x * s, S.z - a.z * n + t.l.z * s), ...t.H, delay: k * 2.4 });
        alive(w, d.aa).forEach((b, i) => g(b, 18, i % 2 ? 14 : -14, 3));
        alive(w, d.arty).forEach((b, i) => g(b, 34, i * 24, row.length + i));
        alive(w, d.rk).forEach((b, i) => g(b, 40, -20, row.length + 1 + i));
      },
      done: () => t.arrived(d.a, d.b, d.inf)
    }
  ], lines);
  h.need = -1;
  h.wait = 0;
  d.marchAt = w.t;
  arriveThen.set(d, then);
  next(w, d);
}
/** Việc làm tiếp khi hành quân tới nơi. Không cần lưu: bản lưu là chạy lại từ đầu. */
const arriveThen = new WeakMap<Division, () => void>();

/** Mối nguy ở phía nào: địch đã thấy, không thì điểm địch gần nhất. */
export function threatDir(w: World, side: Side, P: P2): P2 {
  const foes = w.foes(side, P.x, P.z, 110, 30);
  let q: P2 | null = foes.length ? centerOf(foes) : null;
  if (!q || dist(q, P) < 3) {
    const L = w.provs.filter((p) => p.owner !== side && p.owner >= 0 && dist(p, P) > 5);
    q = L.length ? L.reduce((a, b) => (dist(a, P) <= dist(b, P) ? a : b)) : w.homes[1 - side];
  }
  const L = dist(q, P) || 1;
  return dist(q, P) < 1 ? { x: side ? -1 : 1, z: 0 } : { x: (q.x - P.x) / L, z: (q.z - P.z) / L };
}

export function planHold(w: World, d: Division): void {
  const P = goalOf(w, d);
  const F = fighters(w, d);
  d.c = F.length ? centerOf(F) : { x: d.hq.x, z: d.hq.z };
  d.power = w.power(F);
  if (dist(d.c, P) > FAR && !w.foes(d.side, d.c.x, d.c.z, 60, 8).length) return planApproach(w, d, P, () => planHold(w, d));
  const g = spec(d);
  const stand = !!d.order.stand;
  const a = threatDir(w, d.side, P);
  const l = { x: -a.z, z: a.x };
  const fox = g.counter === "ambush" && !stand;
  const lines: PlanLine[] = [];
  const at = (n: number, s = 0): P2 => K(w, P.x + a.x * n + l.x * s, P.z + a.z * n + l.z * s);
  const mid = w.map.h / 2;
  const s = P.z > mid === l.z > 0 ? -1 : 1;
  const t = kit(w, d, P, a, lines);
  const send = (L: readonly Battalion[], q: P2, o: Partial<Task> = {}): void => {
    t.go(L, q, "hold", { line: "pin", ...o });
  };
  // tiểu đoàn mỏng quân ra sau nhận quân bù, tiểu đoàn còn khỏe đứng trước
  const thin = (b: Battalion): boolean => b.strength < 0.45 && !stand;
  const A = d.a.filter((b) => !thin(b));
  const B = d.b.filter((b) => !thin(b));
  const weak = [...d.a, ...d.b, ...d.inf].filter(thin);
  send(A, at(10, s * 16), fox ? { holdFire: true, hide: true } : {});
  const q2 = fox ? at(6, -s * 27) : at(-15, -s * 10);
  send(B, q2, fox ? { holdFire: true, hide: true } : { hide: true });
  send(d.inf.filter((b) => !thin(b)), at(3), fox ? { holdFire: true } : {});
  if (weak.length) send(weak, at(-30, s * 6), { hide: true });
  alive(w, d.arty).forEach((b, i) => give(w, b, { k: "hold", ...at(-46, i * 28), hx: a.x, hz: a.z }));
  alive(w, d.rk).forEach((b) => give(w, b, { k: "hold", ...at(-54, -s * 20), hx: a.x, hz: a.z }));
  alive(w, d.aa).forEach((b, i) => give(w, b, { k: "hold", ...at(-14, i % 2 ? 14 : -s * 6), hx: a.x, hz: a.z }));
  const k = stand ? "stand" : fox ? "ambush" : "hold";
  const h = open(w, d, k, PLAN_NAME[k], P, a, [], lines, { hold: true, q2, s });
  h.i = 0;
  h.phase = stand ? "Không lùi một bước" : fox ? "Nấp kín, giữ lửa" : alive(w, B).length ? `${alive(w, B)[0].name} làm dự bị` : "Giữ vị trí";
}

function planRegroup(w: World, d: Division, h: Plan, foe?: P2): void {
  const g = spec(d);
  d.failed = h.k;
  // đang trên đường mà bị chặn thì lùi khỏi đám chặn đường, không phải lùi khỏi cái đích còn ở xa
  const L0 = foe ? dist(foe, d.c) || 1 : 1;
  const a = foe ? { x: (foe.x - d.c.x) / L0, z: (foe.z - d.c.z) / L0 } : h.a;
  const q = foe ? K(w, d.c.x - a.x * 64, d.c.z - a.z * 64) : K(w, h.P.x - h.a.x * 80, h.P.z - h.a.z * 80);
  const H = { hx: a.x, hz: a.z };
  for (const [L, s] of [[d.a, 15], [d.b, -15], [d.inf, 0]] as const)
    alive(w, L).forEach((b, i) => {
      b.loud = true;
      give(w, b, { k: "fallback", ...K(w, q.x + h.l.x * (s + i * 14), q.z + h.l.z * (s + i * 14)), ...H });
    });
  shell(w, d, d.c.x + h.a.x * 16, d.c.z + h.a.z * 16, 7, 2, "smoke");
  tell(w, d, `Mất quá nhiều. Dừng ${h.name}, lùi về gom quân!`, 7);
  const n = open(w, d, "regroup", PLAN_NAME.regroup, h.P as Goal, h.a, [], [{ bn: d.a[0]?.id ?? 0, pts: [[d.c.x, d.c.z], [q.x, q.z]], kind: "back" }], { power0: h.power0, wait: 40 + g.risk * 10, need: h.power0 * 0.85 });
  n.i = 0;
  n.phase = "Lùi, chờ quân bù";
}

// ==================== LỆNH ====================
export function orderAttack(w: World, d: Division, prov: number, o: { by?: "commander" | "general"; force?: PlanKind; night?: boolean } = {}): void {
  const p = w.provs[prov];
  d.order = { k: "attack", prov, x: p.x, z: p.z, t: w.t, by: o.by ?? "commander", night: o.night };
  d.failed = "";
  d.proposal = null;
  d.doneFor = 0;
  planAttack(w, d, o.force);
}
export function orderHold(w: World, d: Division, prov: number, o: { by?: "commander" | "general"; stand?: boolean; at?: P2 } = {}): void {
  const p = prov >= 0 ? w.provs[prov] : o.at!;
  d.order = { k: "hold", prov, x: p.x, z: p.z, t: w.t, by: o.by ?? "commander", stand: o.stand };
  d.proposal = null;
  d.doneFor = 0;
  planHold(w, d);
}
/** Rút: vừa lùi vừa giữ mặt trước về phía địch. */
export function orderRetreat(w: World, d: Division, prov: number): void {
  const p = w.provs[prov];
  d.order = { k: "hold", prov, x: p.x, z: p.z, t: w.t, by: "commander" };
  d.proposal = null;
  const a = threatDir(w, d.side, d.c);
  const l = { x: -a.z, z: a.x };
  const L = dist(d.c, p) || 1;
  const step = Math.min(L, 90);
  const q = { x: d.c.x + ((p.x - d.c.x) / L) * step, z: d.c.z + ((p.z - d.c.z) / L) * step };
  for (const [G, s] of [[d.a, 15], [d.b, -15], [d.inf, 0]] as const) alive(w, G).forEach((b, i) => give(w, b, { k: "fallback", ...K(w, q.x + l.x * (s + i * 14), q.z + l.z * (s + i * 14)), hx: a.x, hz: a.z }));
  for (const b of alive(w, [...d.arty, ...d.rk, ...d.aa])) give(w, b, { k: "hold", ...K(w, q.x - a.x * 30, q.z - a.z * 30), hx: a.x, hz: a.z });
  shell(w, d, d.c.x + a.x * 18, d.c.z + a.z * 18, 7, 3, "smoke");
  tell(w, d, `Rút về ${p.name}. Lùi từng bước, đừng quay lưng!`, 7);
  const h = open(w, d, "retreat", "Rút quân", { ...q, name: p.name, prov } as Goal, a, [], [{ bn: d.a[0]?.id ?? 0, pts: [[d.c.x, d.c.z], [p.x, p.z]], kind: "back" }], { wait: 26 });
  h.i = 0;
  h.phase = `Lùi về ${p.name}`;
}
/** Bom vừa dập xong, địch còn choáng: sư đoàn nào đang chờ trước mục tiêu đó thì bỏ các bước còn lại, đánh luôn. */
export function exploit(w: World, side: Side, q: P2): void {
  for (const d of w.divs) {
    const h = d.plan;
    if (d.side !== side || d.dead || !h || h.hold || h.k === "regroup" || h.k === "march" || h.k === "wait" || h.k === "retreat" || dist(h.P, q) > 42 || h.i >= h.phases.length - 1) continue;
    h.i = h.phases.length - 2;
    next(w, d);
    tell(w, d, "Bom dập trúng rồi, chúng còn choáng. Vào ngay!", 8);
  }
}

// ==================== MỖI GIÂY ====================
export function thinkGeneral(w: World, d: Division): void {
  if (d.away) return;
  const x = d.hq;
  const L = fighters(w, d);
  if (x.hp <= 0) {
    // mất xe chỉ huy: rối một lúc rồi tướng lên xe khác
    if (!d.headDead) {
      d.headDead = true;
      tell(w, d, "Xe chỉ huy trúng đạn! Tôi còn sống, đang đổi xe!", 8);
    }
    if (w.t - d.headDeadAt > 40 && L.length) {
      const c = centerOf(L);
      const g = w.map.snap(0, c.x - (d.plan?.a.x ?? 0) * 26, c.z - (d.plan?.a.z ?? 0) * 26);
      d.hqBn.units = d.hqBn.units.filter((u) => u.hp > 0);
      d.hq = w.addUnit(d.hqBn, 0, g.x, g.z);
      d.headDead = false;
      tell(w, d, "Tôi đã lên xe mới, tiếp tục chỉ huy.", 5);
    }
  }
  let now = 0;
  let full = 0;
  for (const b of d.all) {
    if (b.kind === "hq") continue;
    full += UNITS[b.kind].worth * b.full;
    for (const u of b.units) if (u.hp > 0) now += (UNITS[b.kind].worth * u.hp) / u.hp0;
  }
  d.strength = now / (full || 1);
  d.menNow = L.length;
  d.power = w.power(L);
  if (!L.length) return;
  if (!d.plan) planHold(w, d);
  const h = d.plan!;
  const P = h.P as Goal;
  d.c = centerOf(L);
  const foes = w.foes(d.side, d.c.x, d.c.z, 150, 10);
  if (foes.some((e) => dist(e, d.c) < 70) && L.some((u) => w.t - u.hitAt < 3)) d.lastHitAt = w.t;
  if (x.hp > 0) moveHq(w, d, h, foes);
  if (d.headDead) return;
  const nearP = foes.filter((e) => dist(e, P) < 54);
  d.foePower = w.power(nearP);
  autoFire(w, d, P, h);
  d.doing = h.phase;
  if (h.k === "march") return onMarch(w, d, h, P, foes);
  if (h.k === "join") {
    const close = foes.filter((e) => dist(e, d.c) < 78);
    const late = w.t - h.phaseAt > JOIN.wait;
    if (!late && w.power(close) <= d.power * 0.3 && armorBehind(w, d, P)) return;
    d.order.alone = true;
    tell(w, d, late ? "Xe tăng chưa lên được. Không chờ nữa, ta tự vào!" : "Hết chờ. Tiến vào!", 6);
    return planAttack(w, d);
  }
  if (h.k === "wait") {
    const seen = w.t - d.lastHitAt < 2 && w.t - h.t0 > 3;
    if (seen) tell(w, d, "Bị lộ rồi! Không chờ nữa, đánh ngay!", 7);
    if (seen || w.night || w.t - h.phaseAt > 330) arriveThen.get(d)?.();
    return;
  }
  if (h.hold) return keepGround(w, d, h, P, foes, nearP);
  if (h.k === "retreat") {
    if (w.t - h.t0 > (h.wait ?? 26) || !alive(w, [...d.a, ...d.b, ...d.inf]).some((b) => b.task.k === "fallback")) planHold(w, d);
    return;
  }
  const at = d.order.via ?? d.order.prov;
  if (at >= 0 && w.provs[at].owner === d.side && !foes.some((e) => dist(e, P) < 36)) {
    if (++d.doneFor > 4) {
      d.doneFor = 0;
      if (d.order.via !== undefined) {
        d.order.via = undefined;
        tell(w, d, `Lấy xong ${P.name}, đường đã thông. Đi tiếp!`, 6);
        planAttack(w, d);
        return;
      }
      tell(w, d, `Đã chiếm ${P.name}. Chuyển sang giữ.`, 6);
      d.order = { ...d.order, k: "hold", t: w.t };
      planHold(w, d);
    }
    return;
  }
  d.doneFor = 0;
  if (h.k === "regroup") {
    if (w.t - h.t0 > (h.wait ?? 42) || (d.power >= (h.need ?? 0) && w.t - h.t0 > 14)) {
      tell(w, d, "Đủ quân rồi. Đánh lại, lần này cách khác.", 6);
      planAttack(w, d);
    }
    return;
  }
  // đã đứng sát mục tiêu lúc nhận lệnh: chưa vào thế đánh thì vẫn kịp dừng lại chờ
  if (h.i === 0 && w.t - d.order.t < 4) {
    const q = armorBehind(w, d, P);
    if (q) return planJoin(w, d, P, q);
  }
  if (d.power < h.power0 * (1 - spec(d).risk) && d.foePower > d.power * 0.7) return planRegroup(w, d, h);
  // cánh vòng bị lộ: đánh luôn, không chờ nữa
  if (h.k === "pincer" && h.i === 0 && w.t - h.phaseAt > 4 && !h.blown) {
    const v = [...d.a, ...d.b].find((b) => b.spreadAt > h.t0 && w.t - b.spreadAt < 3 && b.task.quiet);
    if (v) {
      h.blown = true;
      tell(w, d, `${v.name} bị lộ! Đánh luôn, không chờ nữa!`, 7);
      h.i = 1;
      next(w, d);
      return;
    }
  }
  const ph = h.phases[h.i];
  if (!ph) return;
  const t = w.t - h.phaseAt;
  if ((t > 1.5 && ph.done()) || t > ph.max) {
    const then = h.phases[h.i + 1];
    if (then?.guns && !gunsReady(w, d, P)) {
      h.gunsAt ??= w.t;
      if (w.t - h.gunsAt < GUN_WAIT && w.t - d.lastHitAt > 3) {
        if (w.t - h.gunsAt < 1) tell(w, d, "Đợi pháo vào trận địa đã.", 4);
        return;
      }
    }
    if (then) next(w, d);
    else if (t > ph.max) {
      d.failed = h.k;
      tell(w, d, "Giằng co quá lâu. Đổi cách đánh.", 6);
      planAttack(w, d);
    }
  }
}

function moveHq(w: World, d: Division, h: Plan, foes: Intel[]): void {
  const x = d.hq;
  const n = h.hold ? 26 : 32;
  const back = w.map.snap(0, clamp(d.c.x - h.a.x * n, 8, w.map.w - 8), clamp(d.c.z - h.a.z * n, 8, w.map.h - 8));
  if (foes.some((e) => dist(e, x) < 34) && !x.path) driveTo(w, x, clamp(x.x - h.a.x * 32, 6, w.map.w - 6), clamp(x.z - h.a.z * 32, 6, w.map.h - 6), { K: 6, mode: "back" });
  else if ((!x.path && dist(x, back) > 16) || (x.path && x.dest && dist(x.dest, back) > 30 && w.t - x.goAt > 3)) driveTo(w, x, back.x, back.z, { K: 6 });
}

function onMarch(w: World, d: Division, h: Plan, P: Goal, foes: Intel[]): void {
  // chạm địch giữa đường: đám nhỏ thì tiểu đoàn tự lo, đông thì cả sư đoàn dừng lại đánh
  const close = foes.filter((e) => dist(e, d.c) < 78);
  const E = w.power(close);
  if (h.counterAt !== undefined && close.length && d.power < h.power0 * (1 - spec(d).risk)) return planRegroup(w, d, h, centerOf(close));
  if (E > d.power * 0.3 || E > 7) {
    h.wait = (h.wait ?? 0) + 1;
    if (h.wait > 3 && w.t - (h.counterAt ?? -99) > 25) {
      const q = centerOf(close);
      const G = d.order.k === "attack" && d.order.via === undefined && d.parent < 0 ? w.provs.find((p) => p.owner === 1 - d.side && !w.peace.has(p.nation) && p.id !== d.order.prov && dist(p, q) < 74) : undefined;
      if (G) return takeFirst(w, d, G);
      h.counterAt = w.t;
      if (E > d.power * 0.95) {
        tell(w, d, "Chúng đông hơn ta. Lùi ra, đừng húc vào!", 7);
        return planRegroup(w, d, h, q);
      }
      const a = { x: (q.x - d.c.x) / (dist(q, d.c) || 1), z: (q.z - d.c.z) / (dist(q, d.c) || 1) };
      const t = kit(w, d, { ...q, name: "địch chặn đường", prov: -1 }, a, []);
      t.set(d.a, { k: "pin", ...t.at(34, 12), ...t.H });
      t.set(d.b, { k: "assault", ...t.at(8, -10), ...t.H });
      t.set(d.inf, { k: "assault", ...t.at(14), ...t.H });
      shell(w, d, q.x, q.z, 9, 4);
      tell(w, d, "Địch chặn đường! Dừng lại dọn cho xong đã.", 6);
      h.phase = "Dọn đường";
    }
    return;
  }
  h.wait = 0;
  if (h.counterAt !== undefined) {
    if (w.t - h.counterAt < 9 || foes.some((e) => dist(e, d.c) < 60 && w.t - e.t < 5)) return;
    // dọn xong thì đi tiếp
    h.counterAt = undefined;
    const go = arriveThen.get(d);
    if (go) planApproach(w, d, P, go);
    return;
  }
  if (alive(w, [...d.a, ...d.b, ...d.inf]).some((b) => dist(b.c, P) < JOIN.at)) {
    const q = armorBehind(w, d, P);
    if (q) return planJoin(w, d, P, q);
  }
  const ph = h.phases[0];
  const t = w.t - h.phaseAt;
  if ((t > 3 && ph.done()) || t > ph.max || dist(d.c, P) < FORM_UP * 0.8) arriveThen.get(d)?.();
}

function keepGround(w: World, d: Division, h: Plan, P: Goal, foes: Intel[], nearP: Intel[]): void {
  const g = spec(d);
  const a = threatDir(w, d.side, P);
  if (a.x * h.a.x + a.z * h.a.z < 0.35 && foes.some((e) => dist(e, P) < 74) && w.t - h.t0 > 9) {
    tell(w, d, "Địch tới từ hướng khác! Xoay cả trận địa!", 6);
    planHold(w, d);
    return;
  }
  const F = alive(w, [...d.a, ...d.b, ...d.inf]);
  // giữ lửa: đợi địch vào thật gần rồi cả sư đoàn cùng bắn
  if (h.k === "ambush" && !h.sprung) {
    if (F.some((b) => foes.some((e) => dist(e, b.c) < 31) || w.alive(b).some((u) => w.t - u.hitAt < 1.5))) {
      h.sprung = true;
      for (const b of F) {
        b.loud = true;
        if (b.mate) b.mate.loud = true;
      }
      flare(w, d);
      tell(w, d, "KHAI HỎA!", 8);
      d.tags.add("sprung");
      h.phase = "Sập bẫy";
    }
    return;
  }
  const R = alive(w, d.b);
  const n = powerOf(w, R);
  const cars = nearP.filter((e) => e.kind === "tank" || e.kind === "ifv");
  if (h.counterAt) {
    const left = foes.some((e) => dist(e, P) < 80);
    if (!left || w.t - h.counterAt > 26 || !R.length) {
      h.counterAt = 0;
      h.phase = R.length ? `${R[0].name} về lại dự bị` : "Giữ vị trí";
      h.counterRest = w.t + 10;
      h.lines = [];
      kit(w, d, P, h.a, h.lines).go(R, h.q2!, "hold", { line: "pin" });
    }
    return;
  }
  if (!cars.length || n < 4 || w.t < (h.counterRest ?? 0) || w.t - h.t0 < 5 || d.sup.fuel <= 0) return;
  const q = centerOf(cars);
  const leaving = cars.every((e) => e.back);
  const t = kit(w, d, { ...q, name: "địch", prov: -1 }, h.a, []);
  let line: PlanLine["kind"] = "flank";
  let text = "";
  let dest: P2 | null = null;
  if (leaving) {
    if (g.chase < 0.5 || w.t < (h.chaseAt ?? 0) || d.order.stand) return;
    h.chaseAt = w.t + 40;
    dest = K(w, q.x + h.a.x * 8, q.z + h.a.z * 8);
    t.set(R, { k: "assault", ...dest, hard: true });
    text = `Chúng đang lùi. ${R[0].name}, đuổi theo!`;
    line = "attack";
  } else if (cars.length >= 2 || nearP.length > 5) {
    if (g.counter === "charge" && R.some((b) => b.kind !== "inf")) {
      dest = K(w, q.x + h.a.x * 6, q.z + h.a.z * 6);
      t.set(R, { k: "charge", ...dest });
      text = "Dự bị, đâm thẳng vào giữa chúng!";
      line = "thrust";
    } else if (g.counter === "shell") {
      shell(w, d, q.x, q.z, 9, 5);
      dest = K(w, P.x + h.a.x * 6 - h.l.x * (h.s ?? 1) * 14, P.z + h.a.z * 6 - h.l.z * (h.s ?? 1) * 14);
      t.set(R, { k: "pin", ...dest });
      text = `Pháo dập vào chỗ chúng dồn cục. ${R[0].name} lên bịt cửa!`;
    } else {
      const s = h.s ?? 1;
      dest = K(w, q.x - h.l.x * s * 36 - h.a.x * 8, q.z - h.l.z * s * 36 - h.a.z * 8);
      t.go(R, dest, "pin", { quiet: true, hx: h.l.x * s, hz: h.l.z * s });
      text = "Dự bị vòng ra, đánh vào sườn chúng!";
    }
  }
  if (!dest) return;
  h.counterAt = w.t;
  const o = centerOf(unitsOf(w, R));
  h.phase = "Dự bị phản công";
  h.lines = [{ bn: R[0].id, pts: [[o.x, o.z], [dest.x, dest.z]], kind: line }];
  flare(w, d);
  tell(w, d, text, 7);
}

/** Ai đang nhìn thấy chỗ đó, ưu tiên tiểu đội trưởng: người này sẽ gọi pháo. */
function observer(w: World, d: Division, q: P2): Unit | null {
  let best: Unit | null = null;
  let bp = 1e9;
  for (const own of [true, false]) {
    if (best) break;
    for (const u of own ? d.all.flatMap((b) => b.units) : w.near(d.side, q.x, q.z, 95)) {
      if (!u.up || !u.seen.some((i) => dist(w.units[i], q) < 16)) continue;
      const p = (u.role === "lead" ? 0 : u.vehicle ? 30 : 12) + dist(u, q) * 0.2;
      if (p < bp) {
        bp = p;
        best = u;
      }
    }
  }
  return best;
}

/**
 * Pháo tự tìm mục tiêu: BẤT KỲ địch nào phe ta đang thấy, trong tầm pháo, dù sư đoàn nào thấy. Chỗ dồn cục và chỗ gần quân mình được ưu tiên.
 * Bắn thử MỘT quả, người quan sát chỉnh lại, rồi mới bắn hiệu lực. */
function autoFire(w: World, d: Division, P: P2, h: Plan): void {
  if (h.k === "ambush" && !h.sprung) return;
  const arty = alive(w, d.arty);
  const rk = alive(w, d.rk).find((b) => w.alive(b).some((u) => u.reload <= 0 && !u.volley));
  const gun = arty[0];
  // mất hết pháo giữa lúc đang bắn thử thì thôi việc đó
  if (!gun) d.ranging = null;
  const rocketNow = !!rk && w.t >= d.rocketAt;
  const gunNow = !!gun && w.t >= d.shellAt && !shelling(w, d);
  // chưa ai bắn được thì khỏi dò cả vùng trong tầm cho tốn máy
  if (!d.ranging && !rocketNow && !gunNow) return;
  const o = (gun ?? rk!).c;
  const foes = w.foes(d.side, o.x, o.z, Math.max(gun ? UNITS.arty.range : 0, rk ? UNITS.rocket.range : 0), 10).filter((e) => !w.peace.has(w.units[e.id].nation) && w.units[e.id].alt <= 3);
  // không nã sát quân mình, cũng không nã sát cây cầu đang dùng ở đất mình: địch mò tới cầu thì phải có người ra gác
  const ours = w.map.bridges.filter((b) => b.ok && w.provs.length && w.provs.reduce((p, q) => (dist(q, b) < dist(p, b) ? q : p)).owner === d.side);
  const safe = (q: P2, R = 13): boolean => !w.near(d.side, q.x, q.z, R).length && !ours.some((b) => dist(b, q) < BRIDGE_PAD);
  const B = d.ranging;
  if (B) {
    if (B.hit ? w.t < B.hit.t + 3 : w.t - B.t0 < GUN_CALL.test) return;
    d.ranging = null;
    if (!B.hit) return;
    const left = foes.filter((e) => w.t - e.t < 4 && dist(e, B) < 22);
    const u = observer(w, d, left[0] ?? B);
    if (!left.length) {
      d.shellAt = w.t + GUN_CALL.stop;
      w.say(u, "Chúng chạy rồi. Ngừng bắn!", 4);
      return;
    }
    const q = centerOf(left);
    if (!safe(q)) {
      d.shellAt = w.t + GUN_CALL.stop;
      w.say(u, "Quân ta ở gần quá. Ngừng bắn!", 4);
      return;
    }
    if (u) {
      w.signal(u, "point", q.x, q.z);
      w.say(u, `Lệch ${Math.max(30, Math.round(dist(q, B.hit)) * 10)} mét. Chỉnh lại, bắn hiệu lực!`, 4);
    }
    // mục tiêu lẻ thì vài phát, dồn cục thì cả loạt
    shell(w, d, q.x, q.z, GUN_CALL.r, left.length > 1 ? GUN_CALL.many : GUN_CALL.one);
    return;
  }
  // thấy chớp pháo, khói rocket địch: phản pháo vào đúng chỗ đó (nó khôn thì đã chạy rồi)
  if (arty.length && w.t >= d.shellAt && !shelling(w, d))
    for (const s of w.units) {
      if (s.side === d.side || !(s.kind === "arty" || s.kind === "rocket") || s.hp <= 0 || w.t - s.shotAt > 3 || s.path || dist(s, arty[0].c) > UNITS.arty.range) continue;
      if (w.rng.next() < (s.kind === "rocket" ? GUN_CALL.back.rocket : GUN_CALL.back.arty)) {
        d.shellAt = w.t + GUN_CALL.back.rest;
        shell(w, d, s.x + w.rand(-4, 4), s.z + w.rand(-4, 4), GUN_CALL.back.r, GUN_CALL.back.shells);
        tell(w, d, s.kind === "rocket" ? "Thấy khói rocket địch. Phản pháo!" : "Thấy chớp pháo địch. Phản pháo!", 4);
        return;
      }
      break;
    }
  let b: (P2 & { p: number }) | null = null;
  let c: (P2 & { p: number }) | null = null;
  let bp = 0;
  let cp = 0;
  for (const e of foes) {
    // đang đánh giáp lá cà trong phố thì không nã vào phố đó
    if (w.t - e.t > 6 || (h.k === "street" && dist(e, P) < 60) || !safe(e)) continue;
    let p = 0;
    const L: P2[] = [];
    for (const f of foes)
      if (dist(e, f) < 11) {
        p += (f.kind === "inf" ? 0.6 : 1.3) * (f.v > 3 ? 0.7 : 1);
        L.push(f);
      }
    const q = { ...centerOf(L), p };
    // chỗ sư đoàn mình đang đánh vẫn đáng bắn hơn chỗ của bạn
    const k = dist(e, P) > 90 ? p * 0.6 : p;
    if (rocketNow && p > GUN_CALL.crowd && k > cp && dist(q, rk!.c) < UNITS.rocket.range) {
      cp = k;
      c = q;
    }
    if (gunNow && k > bp && dist(q, gun.c) < UNITS.arty.range) {
      bp = k;
      b = q;
    }
  }
  if (c && rockets(w, d, c.x, c.z)) {
    tell(w, d, "Chúng dồn cục rồi. Xe oanh tạc, phủ kín chỗ đó!", 6);
    return;
  }
  if (!b) return;
  d.shellAt = w.t + (spec(d).style === "grind" ? GUN_CALL.grind : GUN_CALL.rest);
  const T = (d.ranging = { x: b.x, z: b.z, t0: w.t, hit: null as { x: number; z: number; t: number } | null });
  const u = observer(w, d, b);
  if (u) {
    w.signal(u, "point", b.x, b.z);
    w.say(u, "Gọi pháo! Bắn thử một quả!", 4);
  }
  arty[0].queue.push({ x: b.x, z: b.z, r: 9, n: 1, kind: "he", spot: (x, z) => (T.hit = { x, z, t: w.t }) });
}
export const lookToward = (a: P2, b: P2): number => headingTo(a, b);
