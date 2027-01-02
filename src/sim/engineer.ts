/**
 * CÔNG BINH: bộ binh kiêm công binh. Sư đoàn đứng giữ đất thì họ TỰ đào, không có nút bấm, không tốn tài nguyên.
 *   hào  : đất lõm xuống, bờ đất phía trước. Lính trong hào không có sườn.
 *   ụ xe : vòng cung đất trước mũi xe tăng, chỉ che mặt trước.
 *   kẽm  : dây thép gai trước hào, làm chậm bộ binh; xe tăng cán qua thì đứt.
 * Đất được đắp THẬT vào bản đồ độ cao nên tầm nhìn, đường đạn, chỗ nấp tự đúng theo. Bom phá công sự nhanh nhất, rocket gần như vô ích.
 */
import { SIGHT } from "../content/recon";
import { FOOT } from "../content/units";
import { BERM, WORK_HP, WORK_ROT, WORK_TOLL, WORKS } from "../content/works";
import { clamp, datan2, dcos, dexp, dist, dsin, headingTo, len, type P2, wrap } from "./fmath";
import { leaveCover } from "./combat";
import { findCover, sendTo, toCover } from "./infantry";
import { CELL, type Cover } from "./terrain";
import type { Battalion, Intel, Side, Unit } from "./types";
import { DT, type World } from "./world";

export type WorkKind = "trench" | "berm" | "wire";
const STEPS = 6;

export interface Work {
  id: number;
  kind: WorkKind;
  side: Side;
  bn: number;
  x: number;
  z: number;
  /** hướng quay mặt và hướng dọc */
  hx: number;
  hz: number;
  tx: number;
  tz: number;
  long: number;
  /** đã xong bao nhiêu phần, 0..1 */
  p: number;
  step: number;
  hp: number;
  gone: boolean;
  car: number;
  freshAt: number;
  /** phe kia thấy lúc nào, 0 là chưa thấy */
  seenAt: number;
  ground: [number, number][];
  covers: Cover[];
  wired: boolean;
}

const COMPASS = ["bắc", "đông bắc", "đông", "đông nam", "nam", "tây nam", "tây", "tây bắc"];
export const compass = (x: number, z: number): string => COMPASS[Math.round(((datan2(x, -z) / 6.283185307179586) * 8 + 8) % 8) % 8];

function fits(w: World, x: number, z: number, road = 2.3): boolean {
  const { map } = w;
  if (!map.inside(x, z, 7) || !map.open(1, x, z)) return false;
  const k = map.cell(x, z);
  if (map.forest[k] || map.water[k] || map.swamp[k] || map.obst[Math.floor(z) * map.w + Math.floor(x)]) return false;
  for (const [a, b] of [[road, 0], [-road, 0], [0, road], [0, -road]]) if (map.road[map.cell(x + a, z + b)]) return false;
  for (const [a, b] of [[7, 0], [-7, 0], [0, 7], [0, -7]]) if (map.water[map.cell(x + a, z + b)]) return false;
  return !map.bridges.some((b) => len(x - b.x, z - b.z) < 14);
}
const at = (C: { x: number; z: number; hx: number; hz: number; tx: number; tz: number }, u: number, n: number): P2 => ({ x: C.x + C.tx * u + C.hx * n, z: C.z + C.tz * u + C.hz * n });

/** Khoảng cách từ một điểm tới công sự: hào và kẽm là đoạn thẳng, ụ là vòng cung quanh xe. */
export function toWork(C: Work, x: number, z: number): number {
  const dx = x - C.x;
  const dz = z - C.z;
  if (C.kind === "berm") return Math.abs(len(dx, dz) - 4.3);
  const u = clamp(dx * C.tx + dz * C.tz, -C.long / 2, C.long / 2);
  return len(dx - C.tx * u, dz - C.tz * u);
}

function add(w: World, kind: WorkKind, b: Battalion, x: number, z: number, hx: number, hz: number, car?: Unit): Work {
  const { map } = w;
  const L = len(hx, hz) || 1;
  hx /= L;
  hz /= L;
  const C: Work = { id: w.works.length, kind, side: b.side, bn: b.id, x, z, hx, hz, tx: -hz, tz: hx, long: WORKS[kind].long, p: 0, step: 0, hp: WORK_HP, gone: false, car: car?.id ?? -1, freshAt: w.t, seenAt: 0, ground: [], covers: [], wired: false };
  w.works.push(C);
  if (kind !== "wire") {
    const R = 8;
    for (let j = Math.max(1, Math.floor((z - R) / CELL)); j <= Math.min(map.nz - 1, (z + R) / CELL + 1); j++)
      for (let i = Math.max(1, Math.floor((x - R) / CELL)); i <= Math.min(map.nx - 1, (x + R) / CELL + 1); i++) {
        const dx = i * CELL - x;
        const dz = j * CELL - z;
        const u = dx * C.tx + dz * C.tz;
        const n = dx * hx + dz * hz;
        const g = (v: number, s: number): number => dexp(-(v / s) * (v / s));
        let k: number;
        if (kind === "trench") k = clamp((C.long / 2 + 1.3 - Math.abs(u)) / 1.4, 0, 1) * (-0.6 * g(n, 1.25) + 0.6 * g(n - 2.3, 1.15) + 0.18 * g(n + 2.4, 1));
        else {
          const r = len(dx, dz);
          k = 1.05 * g(r - 4.3, 1.1) * clamp((1.45 - Math.abs(datan2(u, n))) / 0.4, 0, 1) - 0.4 * g(r, 2.4);
        }
        if (Math.abs(k) > 0.03) C.ground.push([j * (map.nx + 1) + i, k]);
      }
  }
  if (car) car.berm = C.id;
  return C;
}

function spotFor(C: Work, k: number): P2 & { a: number } {
  if (C.kind === "trench") return { ...at(C, (k - 1) * 2.8, -0.6), a: datan2(C.hx, C.hz) };
  if (C.kind === "wire") return { ...at(C, (k - 0.5) * 4.4, -1.2), a: datan2(C.hx, C.hz) };
  const g = (k - 0.5) * 1.1;
  const x = C.hx * dcos(g) + C.tx * dsin(g);
  const z = C.hz * dcos(g) + C.tz * dsin(g);
  return { x: C.x + x * 6.4, z: C.z + z * 6.4, a: datan2(-x, -z) };
}
const busy = (s: Unit, C: Work): boolean => s.work === C.id && (s.act.k === "dig" || (s.act.k === "move" && s.act.why === "dig"));
const live = (w: World, b: Battalion): Work[] => w.works.filter((C) => C.side === b.side && !C.gone && dist(C, b.c) < 90);

/** Tiểu đoàn trưởng bộ binh nhìn thế đất rồi vạch hai đoạn hào chếch nhau, bắn chéo cánh sẻ. */
function layTrenches(w: World, b: Battalion): (P2 & { hx: number; hz: number })[] {
  const { hx, hz, x: X, z: Z } = b.task;
  const tx = -hz;
  const tz = hx;
  const out: (P2 & { hx: number; hz: number })[] = [];
  for (const s of [-1, 1]) {
    let best: (P2 & { hx: number; hz: number; p: number }) | null = null;
    for (const n of [-5, -2, 1, 4, 7, 10, 13, 17])
      for (const q of [0, 4.5, 7, 10, 13, 16, 20]) {
        const c = 0.24 * s;
        const x = X + hx * n + tx * q * s;
        const z = Z + hz * n + tz * q * s;
        const ax = hx * dcos(c) + tx * dsin(c);
        const az = hz * dcos(c) + tz * dsin(c);
        const C = { x, z, hx: ax, hz: az, tx: -az, tz: ax };
        if (out.some((o) => dist(o, C) < 10.5) || w.works.some((o) => !o.gone && dist(o, C) < 10.5)) continue;
        let ok = true;
        for (const u of [-4.6, -2.3, 0, 2.3, 4.6]) {
          for (const k of [-0.8, 2.6]) {
            const p = at(C, u, k);
            if (!fits(w, p.x, p.z)) {
              ok = false;
              break;
            }
          }
          if (!ok) break;
        }
        if (!ok) continue;
        let p = -Math.abs(n - 7) * 0.45 - Math.abs(q - 8) * 0.5;
        const f = datan2(ax, az);
        for (const g of [-0.55, 0, 0.55])
          for (const R of [18, 30, 42]) {
            const px = x + dsin(f + g) * R;
            const pz = z + dcos(f + g) * R;
            if (w.map.inside(px, pz) && w.map.clear(x, z, 1.5, px, pz, 1.2, 8)) p += 1.6;
          }
        if (!best || p > best.p) best = { x, z, hx: ax, hz: az, p };
      }
    if (best) out.push(best);
  }
  return out;
}

export function buildWorks(w: World, b: Battalion, us: Unit[], foes: readonly Intel[]): void {
  const v = b.task;
  const d = b.div;
  // lính đi cùng xe không phải công binh; sư đoàn sắp đi thì không đào
  if (b.mate || w.t < b.digAt || us.length < 3 || !d.plan?.hold || w.t - d.order.t < 9) return;
  b.digAt = w.t + 0.9;
  if (foes.some((e) => dist(e, b.c) < 54) || us.filter((s) => dist(s, v) < 26).length < us.length * 0.5) return;
  const lead = us.find((u) => u.role === "lead") ?? us[0];
  if (!v.dug) {
    v.dug = true;
    const old = live(w, b).filter((C) => C.kind === "trench" && dist(C, v) < 24 && C.hx * v.hx + C.hz * v.hz > 0.3);
    const L = old.length > 1 ? [] : layTrenches(w, b).slice(0, 2 - old.length);
    for (const o of L) add(w, "trench", b, o.x, o.z, o.hx, o.hz);
    if (L.length) {
      w.signal(lead, "point", v.x + v.hx * 30, v.z + v.hz * 30);
      w.say(lead, `Địch sẽ tới từ phía ${compass(v.hx, v.hz)}. Đào hào ngay đây!`, 5, 9);
      w.ev.push({ k: "digstart", side: b.side, x: L[0].x, z: L[0].z, id: b.id });
    }
  }
  const mine = live(w, b).filter((C) => C.kind === "trench" && C.bn === b.id && dist(C, v) < 34);
  if (mine.every((C) => C.p > 0.2)) {
    for (const T of [...d.a, ...d.b]) {
      if (T.kind === "inf" || !(T.task.k === "hold" || T.task.k === "pin") || T.task.hide) continue;
      for (const u of w.alive(T)) {
        if (u.path || u.hurt || !u.spot || u.berm !== null || dist(u, b.c) > 58 || dist(u, u.spot) > 3) continue;
        const { hx, hz } = u.spot;
        const ok = [-0.8, 0, 0.8].every((g) => {
          const x = u.spot!.x + (hx * dcos(g) - hz * dsin(g)) * 4.6;
          const z = u.spot!.z + (hz * dcos(g) + hx * dsin(g)) * 4.6;
          return fits(w, x, z, 1.8) && !w.works.some((C) => !C.gone && toWork(C, x, z) < 3);
        });
        if (!ok) {
          u.berm = -1;
          continue;
        }
        add(w, "berm", b, u.spot.x, u.spot.z, hx, hz, u);
        w.say(u, "Công binh, đắp cho tôi cái ụ!", 4, 14);
      }
    }
    for (const h of mine)
      if (h.p >= 1 && !h.wired) {
        h.wired = true;
        const q = at(h, 0, 8.5);
        if ([-4.4, -2, 2, 4.4].every((u) => { const p = at(h, u, 8.5); return fits(w, p.x, p.z, 2.2); }) && !w.works.some((C) => !C.gone && toWork(C, q.x, q.z) < 4)) add(w, "wire", b, q.x, q.z, h.hx, h.hz);
      }
  }
  // xạ thủ súng máy và một tổ chống tăng canh gác, còn lại đào
  const jobs = live(w, b).filter((C) => C.p < 1 && C.bn === b.id);
  if (!jobs.length) return;
  const guards = new Set(us.filter((s) => s.role === "mg" || s === lead || (s.role === "at" && s.squad === 1 && s.i % 6 === 2)).slice(0, us.length > 7 ? 4 : 1));
  const free = us.filter((s) => !guards.has(s) && (s.act.k === "idle" || s.act.k === "cover" || (s.act.k === "move" && s.act.why === undefined && dist(s, v) < 40)) && s.helping < 0);
  for (const C of jobs)
    for (let k = 0; k < WORKS[C.kind].crew && free.length; k++) {
      if (us.some((s) => busy(s, C) && s.workSlot === k)) continue;
      const q = spotFor(C, k);
      const s = free.reduce((a, c) => (dist(a, q) < dist(c, q) ? a : c));
      if (dist(s, q) > 62) break;
      if (sendTo(w, s, q.x, q.z, { speed: FOOT.dig, why: "dig", K: 0 })) {
        s.work = C.id;
        s.workSlot = k;
        free.splice(free.indexOf(s), 1);
      }
    }
}

export function dropShovels(w: World, b: Battalion, us: Unit[], foes: readonly Intel[]): void {
  let n = 0;
  for (const s of us)
    if (s.act.k === "dig" || (s.act.k === "move" && s.act.why === "dig")) {
      s.work = -1;
      s.act = { k: "idle", t: 0 };
      n++;
      if (foes.length) toCover(w, s, findCover(w, s, foes, { c: s, R: 14, hx: b.task.hx, hz: b.task.hz }), { speed: FOOT.scram });
    }
  if (n && foes.length) w.say(us[0], "Địch tới! Bỏ xẻng, vào vị trí!", 5, 8);
}

/** Một người, một nhịp xúc. */
export function digStep(w: World, s: Unit): void {
  const C = w.works[s.work];
  if (!C || C.gone || C.p >= 1) {
    s.work = -1;
    s.act = { k: "idle", t: 0 };
    return;
  }
  const q = spotFor(C, s.workSlot);
  s.a = wrap(s.a + clamp(wrap(q.a - s.a), -0.5, 0.5));
  s.v = 0;
  s.stand = 0.9;
  s.nx = dsin(q.a);
  s.nz = dcos(q.a);
  C.freshAt = w.t;
  C.p = Math.min(1, C.p + DT / WORKS[C.kind].time);
  raise(w, C);
  if (C.p >= 1) finish(w, C);
}
function raise(w: World, C: Work): void {
  const b = Math.min(STEPS, Math.floor(C.p * STEPS + 1e-6));
  if (b <= C.step) return;
  const k = (b - C.step) / STEPS;
  C.step = b;
  for (const [i, h] of C.ground) w.map.height[i] += h * k;
  w.ev.push({ k: "work", id: C.id, x: C.x, z: C.z });
}
function cellsOf(w: World, C: Work): Set<number> {
  const S = new Set<number>();
  for (let k = -4; k <= 4; k++) {
    const g = k * 0.26;
    const p = C.kind === "berm" ? { x: C.x + (C.hx * dcos(g) + C.tx * dsin(g)) * 4.3, z: C.z + (C.hz * dcos(g) + C.tz * dsin(g)) * 4.3 } : at(C, (k * C.long) / 8, C.kind === "trench" ? 1 : 0);
    S.add(w.map.cell(p.x, p.z));
  }
  return S;
}
const toll = (C: Work): [0 | 1, number] => [C.kind === "wire" ? 1 : 0, WORK_TOLL[C.kind]];

function finish(w: World, C: Work): void {
  w.ev.push({ k: "workdone", id: C.id, x: C.x, z: C.z, side: C.side, kind: C.kind });
  const b = w.bns[C.bn];
  const crew = b.units.filter((s) => busy(s, C));
  for (const s of crew) {
    s.work = -1;
    s.act = { k: "idle", t: 0 };
  }
  const [l, v] = toll(C);
  for (const o of cellsOf(w, C)) w.map.cost[l][o] += v;
  if (C.kind === "trench") {
    for (let i = 0; i < 5; i++) {
      const p = at(C, (i - 2) * 1.95, -0.1);
      const c = w.map.addCover({ x: p.x, z: p.z, px: p.x, pz: p.z, nx: C.hx, nz: C.hz, low: true, prop: null, lean: 0, work: C.id });
      if (c) C.covers.push(c);
    }
    const free = w.alive(b).filter((s) => (s.act.k === "idle" || s.act.k === "cover") && s.cover?.work === undefined);
    for (const c of C.covers) {
      if (c.by >= 0 || !free.length) continue;
      const s = free.reduce((a, q) => (dist(a, c) < dist(q, c) ? a : q));
      if (dist(s, c) > 26) break;
      free.splice(free.indexOf(s), 1);
      toCover(w, s, c, { speed: FOOT.calm });
    }
    w.say(crew[0] ?? w.alive(b)[0], "Hào xong! Vào vị trí!", 5, 6);
  } else if (C.kind === "berm") {
    const u = w.units[C.car];
    if (u?.spot) u.spot.n = null;
    w.say(u, "Ụ đất xong. Chỉ còn tháp pháo nhô lên!", 4, 9);
  }
}

export function collapse(w: World, C: Work, silent = false): void {
  if (C.gone) return;
  C.gone = true;
  if (!silent && w.load && C.side !== w.load.side) w.load.works++;
  for (const [i, h] of C.ground) w.map.height[i] -= ((h * C.step) / STEPS) * 0.6;
  if (C.p >= 1) {
    const [l, v] = toll(C);
    for (const o of cellsOf(w, C)) w.map.cost[l][o] = Math.max(0.6, w.map.cost[l][o] - v);
  }
  for (const c of C.covers) {
    c.dead = true;
    const s = c.by >= 0 ? w.units[c.by] : null;
    if (s && s.cover === c) leaveCover(s);
  }
  if (C.car >= 0 && w.units[C.car].berm === C.id) w.units[C.car].berm = null;
  w.ev.push({ k: "workgone", id: C.id, x: C.x, z: C.z, ok: silent });
}
export function hurtWorks(w: World, x: number, z: number, R: number, dmg: number): void {
  for (const C of w.works)
    if (!C.gone && C.p > 0.15 && Math.abs(C.x - x) < R + 7 && Math.abs(C.z - z) < R + 7 && toWork(C, x, z) < R) {
      C.hp -= dmg;
      if (C.hp <= 0) collapse(w, C);
    }
}
/** Ụ đất nuốt một nửa số đạn bắn thẳng vào mặt trước; bắn vào hông thì không đỡ được. */
export function bermStops(w: World, e: Unit, from: P2): boolean {
  const C = e.berm !== null && e.berm >= 0 ? w.works[e.berm] : null;
  if (!C || C.gone || C.p < 1 || dist(e, C) > 2.6) return false;
  const x = from.x - e.x;
  const z = from.z - e.z;
  const L = len(x, z) || 1;
  if ((x * C.hx + z * C.hz) / L < 0.5 || w.rng.next() > BERM.stop) return false;
  C.hp -= BERM.wear;
  const q = { x: C.x + (x / L) * 4.2, z: C.z + (z / L) * 4.2 };
  w.ev.push({ k: "boom", x: q.x, z: q.z, n: 0 }, { k: "berm", x: q.x, z: q.z, id: e.id });
  w.say(e, "Trúng ụ đất, xe không sao!", 4, 7);
  e.hitAt = w.t;
  if (C.hp <= 0) collapse(w, C);
  return true;
}
/** Xe đang có ụ quay đúng hướng thì ở lại trong ụ, không đi tìm chỗ khác. */
export function keepBerm(w: World, u: Unit, g: number): boolean {
  const C = u.berm !== null && u.berm >= 0 ? w.works[u.berm] : null;
  if (!C || C.gone || dist(u, C) > 9 || Math.abs(wrap(datan2(C.hx, C.hz) - g)) > 0.8) {
    if (u.berm !== null && u.berm >= 0) u.berm = null;
    if (u.berm === -1) u.berm = null;
    return false;
  }
  u.spot = { x: C.x, z: C.z, hx: C.hx, hz: C.hz, score: 0, seen: 1, risk: 0, n: null };
  if (dist(u, C) > 1.5 && !u.path) {
    u.path = [[C.x, C.z]];
    u.pi = 0;
    u.mode = "go";
    u.back = false;
    u.limit = 0.5;
    u.goAt = w.t;
  }
  return true;
}

/** Mỗi giây: ai đã nhìn thấy công sự nào; bỏ không thì sụt dần; xe cán đứt kẽm. */
export function tickWorks(w: World): void {
  for (const C of w.works) {
    if (C.gone) continue;
    const foe = (1 - C.side) as Side;
    if (!C.seenAt && C.p > 0.3 && w.near(foe, C.x, C.z, SIGHT.work * w.sightK).some((u) => w.sees(u.x, u.z, u.vehicle ? 2.3 : 1.6, C.x + C.hx * 2.3, C.z + C.hz * 2.3, 0.9, 9))) C.seenAt = w.t;
    if (C.kind === "wire" && [...w.near(0, C.x, C.z, 8), ...w.near(1, C.x, C.z, 8)].some((u) => u.vehicle && Math.abs(u.v) > 1 && toWork(C, u.x, u.z) < 2.2)) {
      collapse(w, C);
      continue;
    }
    if (C.kind === "berm") {
      const u = w.units[C.car];
      if (u.hp <= 0 || dist(u, C) > 7) {
        if (C.p < 1) {
          collapse(w, C, true);
          continue;
        }
        if (u.berm === C.id) u.berm = null;
      }
    }
    if (w.near(C.side, C.x, C.z, 46).some((u) => u.kind === "inf")) C.freshAt = w.t;
    else if (w.t - C.freshAt > WORK_ROT.after && (C.hp -= WORK_ROT.loss) <= 0) collapse(w, C, true);
  }
}
export const wireSlows = (w: World, s: P2): boolean => w.works.some((C) => C.kind === "wire" && C.p >= 1 && !C.gone && Math.abs(C.x - s.x) < 6 && Math.abs(C.z - s.z) < 6 && toWork(C, s.x, s.z) < 1.1);
/** Công sự địch mà phe này đã nhìn thấy, quanh q. */
export const seenWorks = (w: World, side: Side, q: P2, R: number): Work[] => w.works.filter((C) => C.side !== side && !C.gone && C.seenAt > 0 && C.kind !== "wire" && dist(C, q) < R);
export const faceOfWork = (C: Work): number => headingTo({ x: 0, z: 0 }, { x: C.hx, z: C.hz });
