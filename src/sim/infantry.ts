/**
 * BỘ BINH. Tiểu đoàn trưởng chia hai tiểu đội thay nhau: đội này vọt lên thì đội kia bắn che.
 * Từng người lính: tìm chỗ nấp, nhô lên bắn, thụt xuống, bị bắn rát thì cúi lâu hơn, nghe tiếng rít thì lăn ra xa, kéo thương binh vào chỗ khuất rồi băng.
 * Mọi quyết định đều lộ ra bằng thân người, vì "thông minh thì phải thấy mới biết là thông minh".
 */
import { MORALE } from "../content/effects";
import { MAN_ON } from "../content/terrain";
import { FOOT, PEEK, RESCUE, ROLL, UNITS, WOUND } from "../content/units";
import { AT_MISSILE, MAN_AT, MOVING, PIN, RIFLE, SMOKE } from "../content/weapons";
import { WIRE_SLOW } from "../content/works";
import { centerOf, clamp, datan2, dcos, dist, dsin, headingTo, len, type P2, wrap } from "./fmath";
import { die, leaveCover, shoot, strafe } from "./combat";
import { buildWorks, dropShovels, digStep, wireSlows } from "./engineer";
import type { Pt } from "./mapdef";
import type { Cover } from "./terrain";
import type { Battalion, Intel, Unit } from "./types";
import { DT, type World } from "./world";

export interface CoverOpts {
  c: P2;
  R: number;
  hx: number;
  hz: number;
  walk?: number;
  toward?: P2;
  anchor?: P2;
}
export function findCover(w: World, s: Unit, foes: readonly Intel[], o: CoverOpts): Cover | null {
  const { map } = w;
  type T = { x: number; z: number; tank: boolean; ghost: boolean };
  const base = datan2(o.hx, o.hz);
  const D: T[] = foes.length
    ? [...foes].sort((a, b) => dist(a, s) - dist(b, s)).slice(0, 4).map((e) => ({ x: e.x, z: e.z, tank: e.kind === "tank" || e.kind === "ifv", ghost: false }))
    : [-0.4, 0, 0.4].map((g) => ({ x: o.c.x + dsin(base + g) * 32, z: o.c.z + dcos(base + g) * 32, tank: false, ghost: true }));
  const at = s.role === "at";
  let best: Cover | null = null;
  let bp = -1e9;
  for (const c of map.coversNear(o.c.x, o.c.z, o.R)) {
    if (c.by >= 0 && c.by !== s.id) continue;
    let p = -dist(s, c) * (o.walk ?? 0.6);
    if (o.toward) {
      const gain = dist(s, o.toward) - dist(c, o.toward);
      if (gain < 2) continue;
      p += Math.min(gain, 14) * 1.6;
    }
    if (o.anchor) p -= dist(c, o.anchor) * 0.7;
    for (const e of D) {
      const d = dist(c, e) || 1;
      p += ((e.x - c.x) * c.nx + (e.z - c.z) * c.nz) / d > 0.4 ? 12 : -16;
      if (d < 48 && map.clear(c.px, c.pz, 1.5, e.x, e.z, 1.4, 9)) p += at === e.tank ? 16 : 7;
      if (d < (e.tank ? 13 : 7) && !e.ghost) p -= 24;
    }
    if (c.work !== undefined) p += w.works[c.work].side === s.side ? 26 : 4;
    if (c.prop?.kind === "house") p += 5;
    if (c.hole) p += 7;
    if (c.tree) p -= 4;
    for (const a of s.bn.units)
      if (a !== s && a.hp > 0 && a.cover) {
        const d = dist(a.cover, c);
        if (d < 1.2) p -= 14;
        else if (d < 2.6) p -= 3;
      }
    p += w.rng.next() * 2;
    if (p > bp) {
      bp = p;
      best = c;
    }
  }
  return best;
}

function walkable(w: World, s: P2, x: number, z: number): boolean {
  const n = Math.ceil(len(x - s.x, z - s.z) / 0.9);
  for (let i = 1; i < n; i++) if (w.map.block[1][w.map.cell(s.x + ((x - s.x) * i) / n, s.z + ((z - s.z) * i) / n)]) return false;
  return true;
}
export interface GoOpts {
  speed?: number;
  why?: Unit["act"]["why"];
  K?: number;
  cover?: Cover;
}
export function sendTo(w: World, s: Unit, x: number, z: number, o: GoOpts = {}): boolean {
  let p: Pt[] | undefined;
  if (len(x - s.x, z - s.z) < 7 && walkable(w, s, x, z)) p = [[x, z]];
  else p = w.route(1, s.side, s, x, z, o.K ?? 1)?.pts;
  if (!p || !p.length) return false;
  leaveCover(s);
  if (o.cover) {
    s.cover = o.cover;
    o.cover.by = s.id;
    if (o.cover.hole) w.say(s, "Xuống hố bom, nấp vào đó!", 3, 8);
  }
  s.act = { k: "move", t: 0, path: p, i: 0, speed: o.speed ?? UNITS.inf.speed, why: o.why };
  return true;
}
export const toCover = (w: World, s: Unit, c: Cover | null, o: GoOpts = {}): boolean => !!c && sendTo(w, s, c.x, c.z, { ...o, cover: c });

/** Không có chỗ nấp thì ít nhất cũng dàn hàng ngang, đừng đứng cụm. */
function spread(w: World, s: Unit, b: Battalion, foes: readonly P2[], hx: number, hz: number, ahead = 0): boolean {
  const us = w.alive(b).filter((a) => a.squad === s.squad);
  const n = us.indexOf(s) - (us.length - 1) / 2;
  const c = centerOf(us);
  if (foes.length) {
    const e = centerOf(foes);
    const d = dist(e, c) || 1;
    hx = (e.x - c.x) / d;
    hz = (e.z - c.z) / d;
  }
  const x = clamp(c.x - hz * n * 3.4 + hx * ahead + w.rand(-0.6, 0.6), 3, w.map.w - 3);
  const z = clamp(c.z + hx * n * 3.4 + hz * ahead + w.rand(-0.6, 0.6), 3, w.map.h - 3);
  return len(x - s.x, z - s.z) > 1.5 && sendTo(w, s, x, z, { speed: FOOT.shift });
}

const freeMan = (s: Unit): boolean => s.act.k === "idle" || s.act.k === "cover" || (s.act.k === "move" && s.act.why !== "save");
const moving = (us: Unit[]): boolean => us.some((s) => s.act.k === "move");
function offTrucks(b: Battalion): void {
  if (!b.mounted || b.mate) return;
  b.mounted = false;
  for (const s of b.units) if (s.ride === -2) s.ride = -1;
}

export function thinkInfantry(w: World, b: Battalion, us: Unit[]): void {
  const v = b.task;
  if (b.mate && b.mounted) {
    // ngồi trong xe: đi theo xe, không nghĩ gì
    b.c = centerOf(us);
    b.hot = b.mate.hot;
    return;
  }
  const c = centerOf(us);
  b.c = c;
  const foes = w.foes(b.side, c.x, c.z, 62, 9);
  const hot = us.some((u) => u.seen.length > 0) || us.some((u) => u.sup > 0.3);
  b.foes = foes;
  b.hot = hot;
  if (hot) b.hotAt = w.t;
  const goal = { x: v.x, z: v.z };
  const { hx, hz } = v;
  const lead = us.find((u) => u.role === "lead") ?? us[0];
  const squads = [us.filter((s) => s.squad === 0), us.filter((s) => s.squad === 1)];
  const near = us.filter((u) => dist(u, goal) < 13).length >= us.length * 0.6;
  b.there = near && !moving(us);

  if (b.morale <= 0 && b.routed < w.t && !v.stand) {
    b.routed = w.t + MORALE.rout;
    b.morale = MORALE.routLeft;
    offTrucks(b);
    w.ev.push({ k: "rout", side: b.side, x: c.x, z: c.z, id: b.id, text: `${b.div.name}: ${b.name} tan hàng`, pri: 6 });
    const e = foes.length ? centerOf(foes) : { x: c.x + hx * 30, z: c.z + hz * 30 };
    const d = dist(e, c) || 1;
    for (const s of us) {
      const p = w.map.snap(1, s.x + ((c.x - e.x) / d) * 65 + w.rand(-12, 12), s.z + ((c.z - e.z) / d) * 65 + w.rand(-12, 12));
      sendTo(w, s, p.x, p.z, { speed: FOOT.flee, why: "flee", K: 2 });
    }
  }
  if (b.routed > w.t) return;
  if (b.routed > 0) {
    b.routed = 0;
    b.morale = Math.max(b.morale, MORALE.rally);
    v.set = false;
    v.started = false;
    w.ev.push({ k: "rally", side: b.side, x: c.x, z: c.z, id: b.id, text: `${b.name} đã gom lại` });
  }

  if (v.k === "march") {
    if (v.delay && w.t < (v.at ?? 0) + v.delay && !hot) return;
    if (hot && foes.some((e) => dist(e, c) < 52)) {
      v.k = v.then ?? "assault";
      v.set = false;
      b.turnAt = 0;
      offTrucks(b);
      w.say(lead, "Có địch! Tản ra, tìm chỗ nấp!", 4);
      for (const s of us) if (freeMan(s)) toCover(w, s, findCover(w, s, foes, { c: s, R: 13, hx, hz }), { speed: FOOT.run }) || spread(w, s, b, foes, hx, hz);
      return;
    }
    if (!v.started) {
      v.started = true;
      v.path = v.path ?? w.route(1, b.side, c, v.x, v.z, v.quiet ? 5 : 0.8)?.pts ?? null;
      const p0 = v.path;
      if (!p0 || !p0.length) {
        v.k = "assault";
        return;
      }
      const far = dist(c, goal) > 90 && !b.mate && !v.quiet;
      b.mounted = far;
      us.forEach((s, i) => {
        const p = p0.map((q, k): Pt => {
          const a = k ? p0[k - 1] : [c.x, c.z];
          const d = len(q[0] - a[0], q[1] - a[1]) || 1;
          const l = s.squad ? 1.7 : -1.7;
          const back = k === p0.length - 1 ? Math.min((i % 6) * 1.7, Math.max(0, d - 1)) : 0;
          const X = q[0] - ((q[1] - a[1]) / d) * l - ((q[0] - a[0]) / d) * back;
          const Z = q[1] + ((q[0] - a[0]) / d) * l - ((q[1] - a[1]) / d) * back;
          return w.map.open(1, X, Z) ? [X, Z] : [q[0], q[1]];
        });
        leaveCover(s);
        s.ride = far ? -2 : -1;
        s.act = { k: "move", t: -(i % 6) * 0.38, path: p, i: 0, speed: far ? FOOT.truck : FOOT.march, why: "column" };
      });
    } else if (!moving(us)) {
      offTrucks(b);
      v.k = v.then ?? "hold";
      v.set = false;
    } else if (b.mounted && dist(c, goal) < 26) {
      offTrucks(b);
      for (const s of us) if (s.act.k === "move") s.act.speed = FOOT.march;
    }
    return;
  }
  offTrucks(b);

  if (v.k === "follow") {
    // đi sau lưng xe tăng, lấy thân xe làm lá chắn
    const cars = v.follow ? v.follow.units.filter((u) => u.hp > 0 && !u.hurt) : [];
    if (!cars.length || foes.some((e) => e.kind === "inf" && dist(e, c) < 24) || cars.every((u) => !u.path && dist(u, goal) < 22) || dist(c, centerOf(cars)) > 70) {
      v.k = "assault";
      w.say(lead, "Tản ra khỏi xe, vào vị trí!", 3);
      return;
    }
    us.forEach((s, i) => {
      if (!freeMan(s)) return;
      const x = cars[i % cars.length];
      const n = Math.floor(i / cars.length);
      const l = (n % 2 ? 1 : -1) * 0.75;
      const q = 3.5 + (n >> 1) * 1.35;
      const m = { x: x.x - dsin(x.a) * q + dcos(x.a) * l, z: x.z - dcos(x.a) * q - dsin(x.a) * l };
      const d = dist(s, m);
      if (d > 1.2) {
        leaveCover(s);
        const p = d > 14 || !walkable(w, s, m.x, m.z) ? (w.route(1, s.side, s, m.x, m.z, 1)?.pts ?? [[m.x, m.z] as Pt]) : [[m.x, m.z] as Pt];
        s.act = { k: "move", t: 0, path: p, i: 0, speed: d > 5 ? FOOT.follow : clamp(d * 1.6, 1.6, 4), why: "follow" };
      } else if (s.act.k !== "cover") {
        s.act = { k: "cover", t: 1, phase: "duck" };
        s.stand = 0;
      }
    });
    return;
  }

  if (v.k === "assault" || v.k === "charge") {
    const close = foes.filter((e) => dist(e, goal) < 30 || dist(e, c) < 46);
    if (near && !close.some((e) => dist(e, goal) < 24)) {
      v.k = "hold";
      v.set = false;
      return;
    }
    if (!close.length) {
      if (!moving(us) && !near)
        us.forEach((s, i) => {
          const n = (i % 6) - 2.5;
          const p = w.map.snap(1, v.x - hz * n * 2.2 + (s.squad ? 3 : -3) * hx, v.z + hx * n * 2.2 + (s.squad ? 3 : -3) * hz);
          if (freeMan(s)) sendTo(w, s, p.x, p.z, { speed: FOOT.calm, K: 1 });
        });
      return;
    }
    const D = squads[b.turn];
    const Y = squads[1 - b.turn];
    if (D.some((s) => s.act.k === "move" && s.act.why === "advance") && w.t - b.turnAt < 8) return;
    if (w.t < b.turnAt + 4.2) return;
    for (const s of us)
      if (freeMan(s) && s.act.k !== "move" && (s.act.k !== "cover" || (!s.cover && w.t > s.lookAt))) {
        s.lookAt = w.t + 6;
        toCover(w, s, findCover(w, s, close, { c: s, R: 11, hx, hz }), { speed: FOOT.run }) || spread(w, s, b, close, hx, hz);
      }
    b.turn = D.length && Y.length ? 1 - b.turn : D.length ? b.turn : 1 - b.turn;
    const M = squads[b.turn];
    let sup = 0;
    for (const s of M) sup += s.sup;
    if (sup / (M.length || 1) > 0.55 && w.t - b.turnAt < 10) return;
    b.turnAt = w.t;
    const m = centerOf(M);
    const e = close.reduce((a, q) => (dist(a, m) < dist(q, m) ? a : q));
    const exposed = M.some((s) => w.sees(e.x, e.z, 1.8, s.x, s.z, 1.4));
    const thrower = us.find((s) => s.smoke > 0 && s.act.k === "cover");
    if (exposed && thrower && dist(e, m) < SMOKE.throwNear && w.t > b.smokeAt) {
      b.smokeAt = w.t + SMOKE.restMan;
      thrower.smoke--;
      const d = dist(m, e) || 1;
      const q = Math.min(SMOKE.throwMax, d * SMOKE.throwPart);
      thrower.act = { k: "throw", t: 0, x: m.x + ((e.x - m.x) / d) * q, z: m.z + ((e.z - m.z) / d) * q };
      w.say(thrower, "Ném khói!", 3);
    }
    let n = 0;
    for (const s of M)
      if (freeMan(s)) {
        const q = findCover(w, s, close, { c: s, R: 17, hx, hz, toward: goal, walk: 0.3 });
        if ((q && toCover(w, s, q, { speed: FOOT.bound, why: "advance", K: 2 })) || spread(w, s, b, [goal], hx, hz, Math.min(11, dist(s, goal) * 0.5))) {
          s.act.why = "advance";
          s.act.t = -n * 0.3 - 0.5;
          n++;
        }
      }
    if (n) {
      w.signal(lead, "go", goal.x, goal.z);
      w.say(lead, `Tiểu đội ${b.turn + 1} vọt lên! Tiểu đội ${2 - b.turn} bắn che!`, 4, 7);
    }
    return;
  }

  if (v.k === "fallback") {
    if (!v.started) {
      v.started = true;
      v.setAt = w.t;
      v.sq0 = v.sq1 = false;
      w.say(lead, "Lùi từng tiểu đội!", 4);
    }
    for (const t of [0, 1] as const) {
      const key = t ? "sq1" : "sq0";
      if (w.t - (v.setAt ?? 0) <= t * 4 || v[key]) continue;
      v[key] = true;
      for (const s of squads[t]) if (freeMan(s)) toCover(w, s, findCover(w, s, foes, { c: goal, R: 16, hx, hz }), { speed: FOOT.run, K: 2 }) || sendTo(w, s, goal.x + w.rand(-6, 6), goal.z + w.rand(-6, 6), { speed: FOOT.run });
    }
    if (v.sq1 && !moving(us)) {
      v.k = "hold";
      v.set = false;
    }
    return;
  }

  // giữ / ghìm: yên thì đào công sự, địch tới thì bỏ xẻng vào vị trí
  if (foes.some((e) => dist(e, c) < 50)) dropShovels(w, b, us, foes);
  const e = foes.length ? centerOf(foes) : null;
  const g = e ? headingTo(c, e) : datan2(hx, hz);
  const turned = v.face !== undefined && Math.abs(wrap(g - v.face)) > 0.9 && w.t - (v.setAt ?? 0) > 9;
  if (!v.set || turned) {
    if (turned && v.set && e) {
      w.signal(lead, "point", e.x, e.z);
      w.say(lead, "Chúng vòng sang bên! Đổi hướng!", 4);
    }
    v.set = true;
    v.face = g;
    v.setAt = w.t;
    const fx = dsin(g);
    const fz = dcos(g);
    for (const s of us) if (freeMan(s)) leaveCover(s);
    us.forEach((s, i) => {
      if (!freeMan(s)) return;
      const q = findCover(w, s, foes, { c: goal, R: v.R ?? 16, hx: fx, hz: fz, walk: 0.15, anchor: goal });
      if (toCover(w, s, q, { speed: dist(s, goal) > 30 ? FOOT.postFar : FOOT.post, K: 1.5 })) s.act.t = -(i % 6) * 0.25;
      else sendTo(w, s, goal.x + w.rand(-5, 5), goal.z + w.rand(-5, 5));
    });
  }
  if (v.k === "hold") buildWorks(w, b, us, foes);
}

// ==================== TỪNG NGƯỜI LÍNH ====================
const idle = (s: Unit): void => {
  s.act = { k: "idle", t: 0 };
};
const duck = (s: Unit, t = 0): void => {
  s.act = { k: "cover", t, phase: "duck" };
};

export function runSoldier(w: World, s: Unit): void {
  const v = s.act;
  if (s.alt > 0.1) return;
  v.t += DT;
  if (s.sign && (s.sign.t += DT) > 1.7) s.sign = null;
  s.sup = Math.max(0, s.sup - (v.k === "cover" && v.phase === "duck" ? PIN.easeDuck : PIN.ease));
  s.reload -= DT;
  if (v.k === "down") {
    s.bleed -= DT;
    if (s.bleed <= 0) die(w, s);
    return;
  }
  if (v.k === "getup") {
    if (v.t > 1.5) idle(s);
    return;
  }
  // tránh pháo: nghe tiếng rít là lăn ra xa rồi nằm xuống
  if (v.k !== "dive" && v.k !== "drag" && v.k !== "treat" && s.ride !== -2)
    for (const p of w.rounds)
      if (p.kind !== "smoke" && p.fly - p.t < ROLL.warn && s.dodge !== p.id && (p.x - s.x) * (p.x - s.x) + (p.z - s.z) * (p.z - s.z) < ROLL.reach2) {
        s.dodge = p.id;
        const d = len(s.x - p.x, s.z - p.z) || 1;
        leaveCover(s);
        s.act = { k: "dive", t: 0, hx: (s.x - p.x) / d, hz: (s.z - p.z) / d };
        w.say(s, "PHÁO! Nấp mau!", 3, 4);
        return;
      }
  if (v.k === "dive") {
    s.a = datan2(v.hx!, v.hz!);
    if (v.t < ROLL.time) {
      const x = s.x + v.hx! * ROLL.speed * DT;
      const z = s.z + v.hz! * ROLL.speed * DT;
      if (w.map.open(1, x, z)) {
        s.x = x;
        s.z = z;
      }
      s.stand = 0;
    } else if (v.t > ROLL.lie && !toCover(w, s, findCover(w, s, s.bn.foes, { c: s, R: 12, hx: s.nx, hz: s.nz }), { speed: FOOT.run })) idle(s);
    return;
  }
  if (v.k === "throw") {
    s.a = datan2(v.x! - s.x, v.z! - s.z);
    s.stand = 1;
    if (v.t > 0.62 && !v.thrown) {
      v.thrown = true;
      w.ev.push({ k: "throw", id: s.id, x: v.x, z: v.z });
      w.rounds.push({ id: -1, x: v.x!, z: v.z!, x0: s.x, z0: s.z, t: 1.6, fly: 2.5, kind: "smoke", side: s.side, from: s.id, load: null, small: true });
    }
    if (v.t > 1.25) duck(s, 0.5);
    return;
  }
  if (s.lane && giveWay(w, s)) return;
  if (v.k === "drag" || v.k === "treat") return rescue(w, s);
  if (v.k === "dig") return digStep(w, s);
  // cứu người: cứu thương đi trước, không có thì người gần nhất
  if (w.t > s.thinkAt && s.ride !== -2) {
    s.thinkAt = w.t + 0.5;
    for (const b of s.bn.units) {
      if (b.act.k !== "down" || b.helper >= 0) continue;
      const d = dist(s, b);
      if (d > (s.role === "medic" ? RESCUE.medic : RESCUE.reach) || s.sup > RESCUE.calm) continue;
      if (s.role !== "medic" && s.bn.units.some((a) => a.role === "medic" && a.up && a.helping < 0 && dist(a, b) < RESCUE.wait)) continue;
      b.helper = s.id;
      s.helping = b.id;
      if (sendTo(w, s, b.x, b.z, { speed: FOOT.save, K: 1, why: "save" })) {
        w.say(s, "Giữ chặt lấy tôi!", 5, 6);
        w.ev.push({ k: "save", id: s.id, x: b.x, z: b.z, side: s.side });
        return;
      }
      b.helper = -1;
      s.helping = -1;
    }
  }
  if (v.k === "move") return walk(w, s);
  s.v = 0;
  const foes = s.bn.foes;
  if (v.k === "idle") {
    if (foes.length && v.t > 0.4) return duck(s);
    s.stand += (0.99 - s.stand) * 0.2;
    if (s.seen.length) {
      const m = w.units[s.seen[0]];
      s.a = headingTo(s, m);
      rifle(w, s, RIFLE.loose);
      if (w.t > s.lookAt) {
        s.lookAt = w.t + 2;
        toCover(w, s, findCover(w, s, foes, { c: s, R: 13, hx: s.nx, hz: s.nz }), { speed: FOOT.run });
      }
    }
    return;
  }
  // nấp: cúi, nhô lên bắn, thụt xuống
  const c = s.cover;
  const quiet = s.bn.task.holdFire && !s.bn.loud;
  if (v.phase === "reload") {
    s.stand = 0;
    if (v.t > RIFLE.load) {
      s.ammo = s.role === "mg" ? RIFLE.mg.mag : RIFLE.mag;
      duck(s, 0.3);
    }
    return;
  }
  if ((w.tick + s.id) % 3 === 0 || v.phase === "fire") {
    let m = -1;
    let mp = -1e9;
    for (const e of foes) {
      const E = w.units[e.id];
      if (E.alt > 3) continue;
      const d = dist(s, e);
      if (d > (s.role === "at" ? MAN_AT.range : UNITS.inf.range)) continue;
      let p = -d;
      if (E.vehicle) {
        if (s.role !== "at" || s.reload > 0) continue;
        p += 60 + (dcos(headingTo(E, s) - E.a) < 0.5 ? 25 : -12);
      } else if (s.role === "at") p -= 10;
      if (s.target === e.id) p += 8;
      if (p > mp) {
        mp = p;
        m = e.id;
      }
    }
    if (m >= 0) s.target = m;
  }
  const M = s.target >= 0 ? w.known[s.side].get(s.target) : undefined;
  const ok = !!M && w.t - M.t < 9 && w.units[M.id].hp > 0 && foes.length > 0;
  if (ok && M) {
    const d = dist(s, M) || 1;
    s.nx = (M.x - s.x) / d;
    s.nz = (M.z - s.z) / d;
  }
  s.a = datan2(s.nx, s.nz);
  if (v.phase !== "fire") {
    s.stand += (0 - s.stand) * 0.35;
    if (!ok && !foes.length) s.stand += (0.6 - s.stand) * 0.1;
    if (s.ammo <= 0) {
      v.phase = "reload";
      v.t = 0;
      return;
    }
    if (ok && M && !quiet && v.t > PEEK.wait + s.sup * PEEK.pinned) {
      const d = dist(s, M);
      const x = c ? c.px : s.x;
      const z = c ? c.pz : s.z;
      if (d < UNITS.inf.range && w.sees(x, z, c?.work !== undefined ? 2.1 : 1.55, M.x, M.z, 1.3, 16)) s.act = { k: "cover", t: 0, phase: "fire", dur: w.rand(PEEK.fire[0], PEEK.fire[1]) + (s.role === "mg" ? PEEK.mg : 0) };
      else if (v.t > 5 && w.t > s.lookAt) {
        s.lookAt = w.t + 7;
        const n = findCover(w, s, foes, { c: s, R: 10, hx: s.nx, hz: s.nz });
        if (n && n !== c) toCover(w, s, n, { speed: FOOT.shift });
      } else v.t = Math.min(v.t, 4.9 + w.rng.next() * 0.3);
    }
    return;
  }
  const high = c && !c.low ? 1 : 0.25;
  s.stand += ((c?.low || !c?.prop ? 0.62 : high) - s.stand) * 0.4;
  if (v.t > v.dur! || s.sup > PIN.duck || s.ammo <= 0 || !ok || !M) {
    s.act = { k: "cover", t: 0, phase: s.ammo <= 0 ? "reload" : "duck" };
    return;
  }
  if (v.t > PEEK.aim) {
    const E = w.units[M.id];
    if (E.vehicle) {
      if (s.role === "at" && s.reload <= 0 && v.t > PEEK.aimAt) {
        s.reload = MAN_AT.reload;
        shoot(w, s, E, "at", w.rng.next() < MAN_AT.hit - (Math.abs(E.v) > MOVING.target ? MAN_AT.dodge : 0), dist(s, E) / AT_MISSILE.v);
        v.dur = v.t + 0.7;
      }
    } else rifle(w, s, 1, E);
  }
}

function rifle(w: World, s: Unit, k: number, E?: Unit): void {
  E = E ?? w.units[s.seen[0]];
  if (!E || E.vehicle || !E.up || w.t < s.burst) return;
  const mg = s.role === "mg";
  s.burst = w.t + (mg ? RIFLE.mg.reload : UNITS.inf.reload) + (w.rng.next() < RIFLE.rest.p ? RIFLE.rest.time : 0);
  s.ammo--;
  s.shotAt = w.t;
  w.ev.push({ k: "rifle", id: s.id, x: E.x + w.rand(-0.6, 0.6), z: E.z + w.rand(-0.6, 0.6), ok: mg });
  strafe(w, E, s, RIFLE.hit * k * (w.night ? RIFLE.night : 1), RIFLE.dmg, mg ? RIFLE.mg.pin : RIFLE.pin);
}

/** Xe lao tới thì bước ngang ra khỏi vệt bánh. Đang bị ghìm chặt, hoặc đang dìu người, thì không né nổi. */
function giveWay(w: World, s: Unit): boolean {
  const L = s.lane!;
  const v = s.act;
  if (s.sup > 0.7 || v.k === "drag" || v.k === "treat") return false;
  const m = Math.min(L.need, FOOT.aside * DT);
  for (const q of [1, -1]) {
    const x = s.x + L.x * m * q;
    const z = s.z + L.z * m * q;
    if (!w.map.open(1, x, z)) continue;
    // đang nấp hay đứng yên thì phải rời chỗ thật; đang chạy thì giữ nguyên đường, chỉ lách
    if (v.k !== "move") {
      leaveCover(s);
      s.act = { k: "move", t: 0, path: [[s.x + L.x * (L.need + 0.4) * q, s.z + L.z * (L.need + 0.4) * q]], i: 0, speed: FOOT.aside };
    }
    s.x = x;
    s.z = z;
    s.v = FOOT.aside;
    s.stand = 1;
    s.a = wrap(s.a + clamp(wrap(datan2(L.x * q, L.z * q) - s.a), -UNITS.inf.turn * DT, UNITS.inf.turn * DT));
    return true;
  }
  return false;
}

function walk(w: World, s: Unit): void {
  const v = s.act;
  if (v.t < 0) return;
  const p = v.path!;
  if (!v.mark || v.t >= v.mark.t) {
    const m = v.mark;
    v.mark = { x: s.x, z: s.z, t: v.t + 1.6 };
    if (m && v.why !== "follow" && len(s.x - m.x, s.z - m.z) < 0.5) {
      const e = p[p.length - 1];
      v.tries = (v.tries ?? 0) + 1;
      const n = v.tries < 3 ? w.route(1, s.side, s, e[0], e[1]) : null;
      if (n) {
        v.path = n.pts;
        v.i = 0;
        return;
      }
      if (v.why === "save" && s.helping >= 0) {
        w.units[s.helping].helper = -1;
        s.helping = -1;
      }
      leaveCover(s);
      return idle(s);
    }
  }
  const q = p[v.i!];
  const dx = q[0] - s.x;
  const dz = q[1] - s.z;
  const d = len(dx, dz);
  if (d < 0.7 || (d < 1.6 && v.i! < p.length - 1)) {
    if (++v.i! < p.length) return;
    if (v.why === "save" && s.helping >= 0) return reachWounded(w, s);
    if (v.why === "dig") {
      s.act = { k: "dig", t: w.rand(0, 0.8) };
      return;
    }
    if (s.cover) {
      s.nx = s.cover.nx;
      s.nz = s.cover.nz;
      duck(s, w.rand(0.1, 0.7));
    } else idle(s);
    return;
  }
  let speed = v.speed! * (1 - MAN_ON.pinned * s.sup) * w.footK * s.bn.pace;
  const cell = w.map.cell(s.x, s.z);
  const k = w.map.cost[1][cell];
  if (w.map.water[cell] === 2) speed = Math.min(speed, k < 3 ? MAN_ON.river.bridge : k < 6 ? MAN_ON.river.near : MAN_ON.river.open);
  else if (k > MAN_ON.hard) speed *= MAN_ON.hardK;
  if (k > 2.5 && wireSlows(w, s)) {
    speed *= WIRE_SLOW;
    w.say(s, "Vướng kẽm gai!", 4, 12);
  }
  s.a = wrap(s.a + clamp(wrap(datan2(dx, dz) - s.a), -UNITS.inf.turn * DT, UNITS.inf.turn * DT));
  const m = Math.min(d, speed * DT);
  s.x += (dx / d) * m;
  s.z += (dz / d) * m;
  s.v = speed;
  s.stand = 1;
  s.nx = dx / d;
  s.nz = dz / d;
  if (v.why === "save") {
    const b = s.helping >= 0 ? w.units[s.helping] : null;
    if (!b || b.hp <= 0 || b.act.k !== "down") {
      s.helping = -1;
      idle(s);
    }
  }
  if (speed < RIFLE.walk.under && s.seen.length && w.rng.next() < RIFLE.walk.p) rifle(w, s, RIFLE.walk.hit);
}

function reachWounded(w: World, s: Unit): void {
  const b = w.units[s.helping];
  if (b.act.k !== "down") {
    s.helping = -1;
    return idle(s);
  }
  const foes = s.bn.foes;
  let c: Cover | null = null;
  let bd = 1e9;
  for (const q of w.map.coversNear(b.x, b.z, 14)) {
    if (q.by >= 0) continue;
    let p = dist(q, b);
    for (const e of foes) if (((e.x - q.x) * q.nx + (e.z - q.z) * q.nz) / (dist(q, e) || 1) < 0.4) p += 8;
    if (p < bd) {
      bd = p;
      c = q;
    }
  }
  if (!c || dist(c, b) < 2 || !foes.length) s.act = { k: "treat", t: 0 };
  else {
    s.act = { k: "drag", t: 0, cover: c };
    s.cover = c;
    c.by = s.id;
  }
}
function rescue(w: World, s: Unit): void {
  const v = s.act;
  const b = s.helping >= 0 ? w.units[s.helping] : null;
  if (!b || b.hp <= 0 || b.act.k !== "down") {
    s.helping = -1;
    return idle(s);
  }
  s.stand = 0.4;
  if (v.k === "drag") {
    if (v.t < 0.5) {
      s.a = headingTo(s, b);
      return;
    }
    const dx = v.cover!.x - s.x;
    const dz = v.cover!.z - s.z;
    const d = len(dx, dz);
    if (d < 0.5 || v.t > RESCUE.giveUp) {
      s.act = { k: "treat", t: 0 };
      return;
    }
    s.x += (dx / d) * WOUND.drag * DT;
    s.z += (dz / d) * WOUND.drag * DT;
    s.a = datan2(-dx, -dz);
    const k = dist(b, s) || 1;
    b.a = headingTo(s, b);
    if (k > 1) {
      b.x = s.x + (b.x - s.x) / k;
      b.z = s.z + (b.z - s.z) / k;
    }
    return;
  }
  s.a = headingTo(s, b);
  if (v.t > WOUND.treat) {
    b.hp = WOUND.hp;
    b.act = { k: "getup", t: 0 };
    b.helper = -1;
    s.helping = -1;
    if (s.cover) duck(s);
    else idle(s);
    w.say(b, "Tôi đánh tiếp được!", 4);
  }
}
