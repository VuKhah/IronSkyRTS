/**
 * XE TĂNG VÀ XE BỘ BINH.
 * Tiểu đoàn trưởng: chọn thế đất, một xe nhảy lên thì hai xe đứng bắn che, bị ép thì lùi từng xe.
 * Từng xe: tìm chỗ thấy địch mà thân xe khuất sau gờ đất, nhô lên bắn rồi thụt xuống nạp đạn, luôn quay giáp trước về phía địch.
 */
import { MORALE } from "../content/effects";
import { CAR_ON } from "../content/terrain";
import { CAR_DRIVE, CAR_FIX, CAR_FLEE, CAR_PEEK, CRUSH, UNITS } from "../content/units";
import { AT_MISSILE, AUTO, CAR_MG, GUN_TURN, LUCK, LYNX_AT, MOVING, NO_AMMO, PIN, SMOKE, TANK_GUN } from "../content/weapons";
import { centerOf, clamp, datan2, dcos, dist, dsin, headingTo, len, type P2, wrap } from "./fmath";
import { die, leaveCover, shoot, strafe } from "./combat";
import { keepBerm } from "./engineer";
import { runGun, runRocket } from "./artillery";
import { runAA } from "./antiair";
import { fireAtStruct } from "./bases";
import type { Pt } from "./mapdef";
import type { Battalion, Intel, Spot, Unit } from "./types";
import { DT, type World } from "./world";

export interface DriveOpts {
  K?: number;
  mode?: Unit["mode"];
  spot?: Spot | null;
  speed?: number;
  path?: Pt[];
}
export function driveTo(w: World, u: Unit, x: number, z: number, o: DriveOpts = {}): boolean {
  const p = o.path ?? w.route(0, u.side, u, x, z, o.K ?? 1.2)?.pts;
  if (!p || !p.length) return false;
  u.path = p;
  u.pi = 0;
  u.mode = o.mode ?? "go";
  u.spot = o.spot ?? null;
  const e = p[p.length - 1];
  u.dest = { x: e[0], z: e[1] };
  u.back = o.mode === "back";
  u.limit = o.speed ?? 1;
  u.goAt = w.t;
  return true;
}
export function halt(u: Unit): void {
  u.path = null;
  u.back = false;
}
const take = (w: World, u: Unit, s: Spot | null, o: DriveOpts = {}): boolean => !!s && driveTo(w, u, s.x, s.z, { ...o, spot: s });

export interface SpotOpts {
  c: P2;
  R: number;
  foes: readonly Intel[];
  hx: number;
  hz: number;
  /** ngại đi xa */
  walk?: number;
  /** phải gần đích hơn */
  toward?: P2;
  hide?: boolean;
  flank?: boolean;
}
/** Chọn chỗ bắn trong vòng R quanh c: thấy địch, ít bị thấy, hợp nhất là chỉ nhô tháp pháo. */
export function findSpot(w: World, u: Unit, o: SpotOpts): Spot | null {
  const { map } = w;
  const base = datan2(o.hx, o.hz);
  type T = { x: number; z: number; a?: number; ghost?: boolean };
  const foes: T[] = o.foes.length
    ? [...o.foes].sort((a, b) => dist(a, u) - dist(b, u)).slice(0, 5)
    : [-0.45, 0, 0.45].map((g) => ({ x: clamp(o.c.x + dsin(base + g) * 48, 4, map.w - 4), z: clamp(o.c.z + dcos(base + g) * 48, 4, map.h - 4), ghost: true }));
  const mates = w.near(u.side, o.c.x, o.c.z, o.R + 16).filter((a) => a !== u && a.vehicle && a.alt < 1).map((a) => a.spot ?? a.dest ?? a);
  const n = foes.length;
  let best: Spot | null = null;
  for (let z0 = o.c.z - o.R; z0 <= o.c.z + o.R; z0 += 4)
    for (let x0 = o.c.x - o.R; x0 <= o.c.x + o.R; x0 += 4) {
      const x = x0 + (w.rng.next() - 0.5) * 2;
      const z = z0 + (w.rng.next() - 0.5) * 2;
      if ((x - o.c.x) * (x - o.c.x) + (z - o.c.z) * (z - o.c.z) > o.R * o.R || !map.open(0, x, z)) continue;
      const k = map.cell(x, z);
      if (map.water[k] >= 2) continue;
      const q = { x, z };
      let p = -dist(u, q) * (o.walk ?? 0.5) - (map.cost[0][k] - 1) * 3;
      if (o.toward) {
        const gain = dist(u, o.toward) - dist(q, o.toward);
        if (gain < 5) continue;
        p += Math.min(gain, 22) * 1.1;
      }
      let clash = false;
      for (const a of mates) {
        const d = dist(a, q);
        if (d < 6.5) {
          clash = true;
          break;
        }
        if (d < 10) p -= (10 - d) * 3;
      }
      if (clash) continue;
      let seen = 0;
      let risk = 0;
      let hull = 0;
      for (const e of foes) {
        const d = dist(q, e);
        const see = d < 62 && map.clear(x, z, 2.1, e.x, e.z, 1.3, 8);
        const low = map.clear(e.x, e.z, 2.1, x, z, 0.7);
        if (see) {
          seen++;
          if (!low) hull++;
        }
        if (low) risk++;
        if (d < 16 && !e.ghost) p -= 22;
        if (o.flank && e.a !== undefined && dcos(headingTo(e, q) - e.a) < 0.4) p += 9;
      }
      p += (seen / n) * (o.hide ? 6 : 26) - (risk / n) * (o.hide ? 26 : 15) + (hull / n) * 24 + (o.hide && map.inForest(x, z) ? 16 : 0);
      if (!best || p > best.score) best = { x, z, hx: 0, hz: 1, score: p, seen, risk, n: null };
    }
  if (!best) return null;
  const e = centerOf(foes);
  const d = dist(best, e) || 1;
  best.hx = (e.x - best.x) / d;
  best.hz = (e.z - best.z) / d;
  if (best.seen) {
    // chỗ thụt vào để nạp đạn: lùi sau gờ đất, nép góc nhà hay bìa rừng; càng gần càng tốt
    let nd = 1e9;
    const f0 = datan2(best.hx, best.hz);
    for (const g of [3.14159, 2.45, -2.45, 1.73, -1.73])
      for (let k = 3; k <= 9.5; k += 1.3) {
        const x = best.x + dsin(f0 + g) * k;
        const z = best.z + dcos(f0 + g) * k;
        const p = k + (g === 3.14159 ? 0 : 1.6);
        if (p >= nd || !map.open(0, x, z)) break;
        if (!foes.some((a) => map.clear(a.x, a.z, 2.1, x, z, 1.7, 8))) {
          best.n = { x, z };
          nd = p;
          break;
        }
      }
  }
  return best;
}

/** Tan hàng: bỏ chạy về phía nhà, một lúc sau mới gom lại được. */
function rout(w: World, b: Battalion, us: Unit[]): boolean {
  if (b.morale <= 0 && b.routed < w.t && !b.task.stand) {
    b.routed = w.t + MORALE.rout;
    b.morale = MORALE.routLeft;
    w.ev.push({ k: "rout", side: b.side, x: b.c.x, z: b.c.z, id: b.id, text: `${b.div.name}: ${b.name} tan hàng`, pri: 6 });
    const foes = w.foes(b.side, b.c.x, b.c.z, 90, 14);
    const e = foes.length ? centerOf(foes) : { x: b.c.x + b.task.hx * 30, z: b.c.z + b.task.hz * 30 };
    const d = dist(e, b.c) || 1;
    for (const u of us) {
      const p = w.map.snap(0, u.x + ((b.c.x - e.x) / d) * 80 + w.rand(-10, 10), u.z + ((b.c.z - e.z) / d) * 80 + w.rand(-10, 10));
      w.popSmoke(u, foes);
      driveTo(w, u, p.x, p.z, { K: 3, speed: CAR_FLEE });
    }
  }
  if (b.routed > w.t) return true;
  if (b.routed > 0) {
    b.routed = 0;
    b.morale = Math.max(b.morale, MORALE.rally);
    b.task.set = false;
    b.task.started = false;
    w.ev.push({ k: "rally", side: b.side, x: b.c.x, z: b.c.z, id: b.id, text: `${b.name} đã gom lại` });
  }
  return false;
}

export function thinkArmor(w: World, b: Battalion, us: Unit[]): void {
  const { map } = w;
  const v = b.task;
  const c = centerOf(us);
  b.c = c;
  const foes = w.foes(b.side, c.x, c.z, 86, 11);
  const seeing = us.some((u) => u.seen.length > 0);
  const hit = us.some((u) => w.t - u.hitAt < 2.5);
  const hot = (seeing && foes.length > 0) || hit;
  b.foes = foes;
  b.hot = hot;
  if (hot) b.hotAt = w.t;
  if (b.mate?.mounted && (hot || (v.k !== "march" && dist(c, v) < 70))) dismount(w, b);
  if (rout(w, b, us)) return;
  const goal = { x: v.x, z: v.z };
  const { hx, hz } = v;
  // xe trọng thương tự lui ra sau, xe khác ở lại che
  for (const u of us)
    if (u.hp < u.hp0 * CAR_FIX.at && !u.hurt && v.k !== "charge" && us.length > 1 && foes.length) {
      u.hurt = w.t;
      const e = centerOf(foes);
      const d = dist(u, e) || 1;
      for (const k of [34, 26, 18]) {
        const x = clamp(u.x + ((u.x - e.x) / d) * k, 5, map.w - 5);
        const z = clamp(u.z + ((u.z - e.z) / d) * k, 5, map.h - 5);
        if (!map.open(0, x, z)) continue;
        w.popSmoke(u, foes);
        driveTo(w, u, x, z, { mode: "back", K: 3 });
        w.say(u, "Trúng nặng, lùi ra sau!", 4);
        w.say(us.find((a) => a !== u && !a.hurt), "Để tôi che!", 2);
        break;
      }
    }
  const ok = us.filter((u) => !u.hurt);
  const L = ok.length ? ok : us;
  // bị bắn từ hông: quay giáp trước về phía đó rồi đổi thế đứng
  for (const u of L)
    if (w.t - u.flankAt < 1 && w.t > u.dodgeAt && v.k !== "charge") {
      u.dodgeAt = w.t + 7;
      w.say(u, "Địch bên hông! Quay giáp trước!", 4, 4);
      if (!u.path || u.mode === "column") {
        if (w.rng.next() < SMOKE.flanked) w.popSmoke(u, foes);
        take(w, u, findSpot(w, u, { c: u, R: 14, foes, hx, hz, walk: 0.8 }), { K: 2 });
      }
    }
  const near = L.filter((u) => dist(u, goal) < 15).length >= L.length * 0.6;
  b.there = near && !L.some((u) => u.path);
  // đang chạm địch thì không ai đứng ì giữa bãi trống
  if (foes.length && v.k !== "charge" && v.k !== "fallback" && v.k !== "march")
    for (const u of L)
      if (!u.path && !u.spot && w.t > u.pickAt) {
        u.pickAt = w.t + 3;
        take(w, u, findSpot(w, u, { c: u, R: 15, foes, hx, hz, walk: 0.6 }), { K: 1.5 });
        break;
      }

  if (v.k === "march") {
    if (v.delay && w.t < (v.at ?? 0) + v.delay && !hot) return;
    if (v.quiet && hit && foes.length && w.t > b.smokeAt) {
      b.smokeAt = w.t + SMOKE.restCar;
      const u = L.find((a) => a.smoke > 0);
      if (u && w.popSmoke(u, foes)) w.say(u, "Thả khói, lách tiếp!", 4);
    }
    if (hot && !(v.quiet && foes.every((e) => dist(e, c) > (hit ? 35 : 25)))) {
      // chạm địch: đang hàng dọc thì xòe ra
      v.k = v.then ?? "assault";
      v.set = false;
      b.spreadAt = w.t;
      w.say(L[0], v.quiet ? "Lộ rồi! Triển khai!" : "Chạm địch! Xòe đội hình!", 5);
      if (hit) w.popSmoke(L[0], foes);
      for (const u of L) take(w, u, findSpot(w, u, { c: u, R: 15, foes, hx, hz, walk: 0.7 }), { K: 1 });
      b.turnAt = w.t + 2.5;
      return;
    }
    if (!v.started) {
      const p = v.path ?? w.route(0, b.side, c, v.x, v.z, v.quiet ? 6 : 0.8)?.pts;
      if (!p || !p.length) {
        v.k = "assault";
        return;
      }
      v.path = p;
      v.started = true;
      const f = p[Math.min(1, p.length - 1)];
      const fp = { x: f[0], z: f[1] };
      const row = [...L].sort((a, d) => dist(a, fp) - dist(d, fp));
      row.forEach((u, i) => {
        u.col = i;
        u.ahead = i ? row[i - 1].id : -1;
        const q = p.map((a) => [a[0], a[1]] as Pt);
        if (i) {
          const e = q[q.length - 1];
          const k = q.length > 1 ? q[q.length - 2] : [u.x, u.z];
          const d = len(e[0] - k[0], e[1] - k[1]) || 1;
          const s = i % 2 ? 7 : -7;
          q[q.length - 1] = [clamp(e[0] - ((e[0] - k[0]) / d) * 4 * i + ((e[1] - k[1]) / d) * s, 4, map.w - 4), clamp(e[1] - ((e[1] - k[1]) / d) * 4 * i - ((e[0] - k[0]) / d) * s, 4, map.h - 4)];
        }
        driveTo(w, u, 0, 0, { path: q, mode: "column" });
      });
      if (b.mate && !b.mate.hot && dist(c, goal) > 50) mount(w, b);
    } else if (b.there || !L.some((u) => u.path)) {
      v.k = v.then ?? "hold";
      v.set = false;
    }
    return;
  }

  if (v.k === "charge") {
    // mũi dùi: không dừng, vừa chạy vừa bắn, cả hàng tiến cùng nhau
    if (!v.started) {
      v.started = true;
      const row = [...L].sort((p, q) => p.x * -hz + p.z * hx - (q.x * -hz + q.z * hx));
      row.forEach((u, i) => {
        const s = (i - (row.length - 1) / 2) * 8.5;
        u.ahead = -1;
        driveTo(w, u, clamp(v.x - hz * s, 5, map.w - 5), clamp(v.z + hx * s, 5, map.h - 5), { mode: "charge", K: 0 });
      });
      w.say(L[0], "Mũi dùi, xung phong! Không dừng lại!", 5);
    }
    let far = 0;
    for (const u of L) far = Math.max(far, dist(u, goal));
    for (const u of L) u.limit = dist(u, goal) < far - 9 ? 0.62 : 1;
    if (!L.some((u) => u.path)) {
      v.k = "hold";
      v.set = false;
    }
    return;
  }

  if (v.k === "fallback") {
    // lùi thay nhau: xe yếu đi trước, một xe ở lại bắn che
    if (!v.started) {
      v.started = true;
      v.setAt = w.t;
      for (const u of us) u.bound = false;
      w.say(L[0], v.bait ? "Rút! Kéo chúng theo!" : "Lùi từng xe, giữ mặt trước về phía địch!", 5);
      w.popSmoke(L[0], foes);
    }
    const S = [...us].sort((p, q) => p.hp - q.hp);
    S.forEach((u, i) => {
      if (u.bound || (u.path && u.mode === "back")) return;
      const clearAhead = S.slice(0, i).every((a) => dist(a, u) > 13 || a.bound);
      if (i && !clearAhead && w.t - (v.setAt ?? 0) < 7) return;
      u.bound = true;
      const s = (i - 1) * 9;
      const close = foes.some((e) => dist(e, u) < 66);
      const p = map.snap(0, v.x - hz * s, v.z + hx * s);
      driveTo(w, u, p.x, p.z, { mode: close ? "back" : "go", K: 2 });
    });
    if (!us.some((u) => u.path) && S.every((u) => u.bound)) {
      v.k = "hold";
      v.set = false;
    }
    return;
  }

  if (v.k === "assault") {
    // tiến từng nấc: một xe nhảy lên thế đất mới, hai xe đứng bắn che
    const close = foes.filter((e) => dist(e, goal) < 34 || dist(e, c) < 60);
    if (b.there && !foes.some((e) => dist(e, goal) < 30)) {
      v.k = "hold";
      v.set = false;
      return;
    }
    if (!close.length && !hot) {
      if (w.t - b.hotAt > 3 && !L.some((u) => u.path) && !near)
        L.forEach((u, i) => {
          const s = (i - (L.length - 1) / 2) * 9;
          const p = map.snap(0, v.x - hz * s - hx * Math.abs(s) * 0.4, v.z + hx * s - hz * Math.abs(s) * 0.4);
          driveTo(w, u, p.x, p.z, { K: 1.5, speed: 0.8 });
        });
      return;
    }
    if (L.some((u) => u.path && u.bound) && w.t - b.turnAt < 9) return;
    if (hot && L.some((u) => u.path && !u.bound && dist(u, goal) > 14))
      for (const u of L)
        if (u.path && !u.bound && w.t - u.goAt > 1) {
          halt(u);
          take(w, u, findSpot(w, u, { c: u, R: 11, foes: close, hx, hz, walk: 0.9 }));
        }
    for (const u of L) u.bound = false;
    if (w.t < b.turnAt + (v.hard ? 1.2 : 2.6)) return;
    b.turnAt = w.t;
    const row = L.filter((u) => w.t - u.hitAt > 1.2).sort((p, q) => dist(q, goal) - dist(p, goal));
    const n = v.hard && L.length > 2 ? 2 : 1;
    let go = 0;
    for (const u of row) {
      if (go >= n) break;
      const s = findSpot(w, u, { c: u, R: 28, foes: close.length ? close : foes, hx, hz, toward: goal, walk: 0.25, flank: true });
      if (take(w, u, s, { K: 1.5 })) {
        u.bound = true;
        go++;
      }
    }
    if (go) {
      const u = L.find((a) => a.bound);
      const y = L.find((a) => !a.bound);
      if (u && y && close.length) w.say(y, `Xe ${u.i + 1} vọt lên, chúng tôi bắn che!`, 3, 6);
    } else if (row[0] && !near) {
      const u = row[0];
      const d = dist(u, goal) || 1;
      const p = map.snap(0, u.x + ((goal.x - u.x) / d) * 15, u.z + ((goal.z - u.z) / d) * 15);
      driveTo(w, u, p.x, p.z, { K: 1.5 });
      u.bound = true;
    }
    return;
  }

  // giữ / ghìm: chiếm thế đất tốt nhất quanh chỗ được giao, đổi chỗ khi hướng đe dọa đổi
  const e = foes.length ? centerOf(foes) : null;
  const g = e ? headingTo(c, e) : datan2(hx, hz);
  const turned = v.face !== undefined && Math.abs(wrap(g - v.face)) > 0.8 && w.t - (v.setAt ?? 0) > 7;
  if (!v.set || turned || (v.k === "pin" && foes.length > 0 && !seeing && w.t - (v.setAt ?? 0) > 10)) {
    if (v.set && turned) w.say(L[0], "Địch đổi hướng, xoay trận địa!", 4);
    v.set = true;
    v.face = g;
    v.setAt = w.t;
    const O = L.filter((u) => !keepBerm(w, u, g));
    for (const u of O) {
      u.spot = null;
      u.dest = null;
    }
    const seenBy = v.k === "pin" && foes.length ? foes : foes.filter((q) => dist(q, goal) < 80);
    for (const u of O) take(w, u, findSpot(w, u, { c: goal, R: v.R ?? 18, foes: seenBy, hx, hz, walk: 0.3, hide: v.hide }), { K: v.quiet || v.hide ? 4 : 1.2 });
  }
  if (v.set) b.there = !L.some((u) => u.path);
}

/** Lính của tiểu đoàn cơ giới lên xe, xuống xe. */
export function mount(w: World, b: Battalion): void {
  const m = b.mate;
  if (!m || m.mounted) return;
  const cars = w.alive(b);
  const men = w.alive(m);
  if (!cars.length || men.some((s) => cars.every((c) => dist(c, s) > 45))) return;
  m.mounted = true;
  men.forEach((s, i) => {
    if (s.cover?.by === s.id) s.cover.by = -1;
    s.cover = null;
    s.act = { k: "idle", t: 0 };
    s.ride = cars[i % cars.length].id;
  });
}
export function dismount(w: World, b: Battalion): void {
  const m = b.mate;
  if (!m || !m.mounted) return;
  m.mounted = false;
  let n = 0;
  for (const s of m.units)
    if (s.ride >= 0) {
      const c = w.units[s.ride];
      const k = n++;
      const p = w.map.snap(1, c.x - dsin(c.a) * (3.4 + (k % 4) * 1.2) + dcos(c.a) * (k % 2 ? 0.9 : -0.9), c.z - dcos(c.a) * (3.4 + (k % 4) * 1.2) - dsin(c.a) * (k % 2 ? 0.9 : -0.9));
      s.ride = -1;
      s.x = s.px = p.x;
      s.z = s.pz = p.z;
      s.a = c.a;
    }
  m.task.set = false;
  if (n) w.say(w.alive(m)[0], "Xuống xe! Tản ra!", 3, 8);
}

// ==================== TỪNG CHIẾC XE ====================
export function runVehicle(w: World, u: Unit): void {
  const S = UNITS[u.kind];
  const b = u.bn;
  if (u.alt > 0.1 || u.kind === "heli") return;
  u.reload -= DT;
  if (w.t < u.stun) {
    u.reload = Math.max(u.reload, PIN.stunLoad);
    w.say(u, "Choáng quá! Không nghe thấy gì!", 4, 12);
    settle(u, u.a);
    return;
  }
  if (u.kind === "arty") return runGun(w, u);
  if (u.kind === "rocket") return runRocket(w, u);
  if (u.kind === "aa") return runAA(w, u);
  // 1. chọn mục tiêu: xe đang hở sườn, sắp hỏng, gần; cả tiểu đoàn dồn hỏa lực
  if ((w.tick + u.id) % 4 === 0) {
    let m = -1;
    let mp = -1e9;
    for (const id of u.seen) {
      const e = w.units[id];
      if (!e.up || e.alt > 3) continue;
      const d = dist(u, e);
      if (d > S.range || (u.kind === "hq" && e.vehicle)) continue;
      let p = -d * 0.5;
      if (e.vehicle) {
        p += 40 + (1 - e.hp / e.hp0) * 35;
        if (dcos(headingTo(e, u) - e.a) < 0.5) p += 26;
        if (e.target === u.id) p += 10;
        if (b.target === id) p += 12;
      } else p += e.role === "at" ? 34 : d < 30 ? 26 : 8;
      if (u.target === id) p += 9;
      if (p > mp) {
        mp = p;
        m = id;
      }
    }
    if (m !== u.target && m >= 0 && u.kind === "tank") b.target = m;
    u.target = m;
  }
  const quiet = b.task.holdFire && !b.loud;
  let e: Unit | null = u.target >= 0 ? w.units[u.target] : null;
  if (e && !e.up) {
    e = null;
    u.target = -1;
  }
  // 2. tháp pháo: bám mục tiêu, không có thì chia nhau canh các hướng
  let ga: number;
  if (e) ga = headingTo(u, e);
  else if (u.siege >= 0) ga = headingTo(u, w.structs[u.siege]);
  else {
    const k = u.path ? ([0, -0.95, 0.95][u.col] ?? 0) : ([0, -0.7, 0.7][u.i] ?? 0);
    let g = u.a;
    if (!u.path && b.foes.length) g = headingTo(u, centerOf(b.foes));
    ga = (u.back && u.path ? u.a : g) + k * (b.foes.length ? 0.4 : 1) + dsin(w.t * 0.55 + u.id * 2) * 0.28;
  }
  const dq = wrap(ga - u.ta);
  u.ta = wrap(u.ta + clamp(dq, -GUN_TURN.car * DT, GUN_TURN.car * DT) * (e ? 1 : GUN_TURN.carIdle));
  if (!e && u.siege >= 0 && Math.abs(dq) < 0.08 && !quiet && u.reload <= 0 && w.t > b.routed && u.kind !== "hq") fireAtStruct(w, u);
  // 3. bắn
  if (e && Math.abs(dq) < 0.06 && !quiet && w.t > b.routed) {
    const d = dist(u, e);
    if (u.kind === "tank" && u.reload <= 0 && (e.vehicle || u.reload < -0.2)) {
      const sx = dsin(u.ta);
      const sz = dcos(u.ta);
      let blocked = false;
      for (const a of w.near(u.side, u.x + sx * d * 0.5, u.z + sz * d * 0.5, d * 0.5 + 3)) {
        if (a === u || !a.vehicle || a.alt > 1) continue;
        const f = (a.x - u.x) * sx + (a.z - u.z) * sz;
        const l = Math.abs((a.x - u.x) * sz - (a.z - u.z) * sx);
        if (f > 2 && f < d - 3 && l < 2) {
          blocked = true;
          break;
        }
      }
      if (!blocked && w.sees(u.x, u.z, 2.2, e.x, e.z, e.vehicle ? 1.9 : 1, 14)) {
        u.reload = S.reload * w.rand(LUCK.tank[0], LUCK.tank[1]) * (b.div.sup.ammo <= 0 ? NO_AMMO.car : 1);
        shoot(w, u, e, "gun", w.rng.next() < (Math.abs(u.v) > MOVING.gun ? TANK_GUN.hitMoving : TANK_GUN.hit) * (w.night ? TANK_GUN.night : 1), d / TANK_GUN.v);
      }
    } else if (u.kind === "ifv") {
      if (u.reload <= 0 && e.kind === "tank" && d > LYNX_AT.min && Math.abs(u.v) < MOVING.at && w.sees(u.x, u.z, 2.4, e.x, e.z, 1.9, 14)) {
        u.reload = S.reload * w.rand(LUCK.ifv[0], LUCK.ifv[1]);
        shoot(w, u, e, "at", w.rng.next() < LYNX_AT.hit - (Math.abs(e.v) > MOVING.target ? LYNX_AT.dodge : 0), d / AT_MISSILE.v);
      } else if (e.vehicle && w.t > u.mgAt && d < AUTO.range && w.sees(u.x, u.z, 2.2, e.x, e.z, 1.7, 14)) {
        u.mgAt = w.t + AUTO.reload;
        shoot(w, u, e, "auto", w.rng.next() < (Math.abs(u.v) > MOVING.gun ? AUTO.hitMoving : AUTO.hit), d / AUTO.v);
      }
    }
  }
  if (!quiet && w.t > u.mgAt && w.t > b.routed) {
    let q: Unit | null = null;
    const G = u.kind === "ifv" ? CAR_MG.ifv : CAR_MG.other;
    let qd: number = u.kind === "hq" ? S.range : CAR_MG.range;
    for (const id of u.seen) {
      const a = w.units[id];
      if (a.vehicle || !a.up) continue;
      const d = dist(a, u);
      if (d < qd) {
        qd = d;
        q = a;
      }
    }
    u.mgAt = w.t + (q ? G.reload : 0.6);
    if (q && w.rng.next() < CAR_MG.busy) {
      u.shotAt = w.t;
      w.ev.push({ k: "mg", id: u.id, x: q.x + w.rand(-1, 1), z: q.z + w.rand(-1, 1) });
      strafe(w, q, u, G.hit, CAR_MG.dmg, G.pin);
    }
  }
  // 4. đi
  const v0 = S.speed * u.limit * w.carK * b.pace;
  if (u.path) return followPath(w, u, v0);
  const s = u.spot;
  if (s?.n && b.foes.length && b.task.k !== "charge") {
    // nhô lên bắn, thụt xuống nạp đạn
    const upNow = u.reload < CAR_PEEK.ready && !(w.t - u.hitAt < CAR_PEEK.hurt && u.reload > 0.2);
    const d = upNow ? s : s.n;
    const f = datan2(s.hx, s.hz);
    if (dist(u, d) > 1.1) steer(w, u, d.x, d.z, 5.2, !upNow, f);
    else settle(u, f);
    u.peek = upNow ? 1 : 0;
    return;
  }
  let g = s ? datan2(s.hx, s.hz) : datan2(b.task.hx, b.task.hz);
  const threat = w.t - u.hitAt < 5 && u.hitBy >= 0 ? w.units[u.hitBy] : e;
  if (threat?.vehicle) g = headingTo(u, threat);
  settle(u, g);
  if (u.hurt && w.t - u.hitAt > CAR_FIX.calm) {
    u.hp = Math.min(u.hp0 * CAR_FIX.to, u.hp + CAR_FIX.rate * DT);
    if (u.hp >= u.hp0 * CAR_FIX.back) {
      u.hurt = 0;
      w.say(u, "Sửa xong, trở lại hàng!", 3);
    }
  }
}

export function settle(u: Unit, g: number): void {
  u.v *= 0.7;
  u.x += dsin(u.a) * u.v * DT;
  u.z += dcos(u.a) * u.v * DT;
  const d = wrap(g - u.a);
  if (Math.abs(d) > 0.07) u.a = wrap(u.a + clamp(d, -CAR_DRIVE.settle * DT, CAR_DRIVE.settle * DT));
}

export function followPath(w: World, u: Unit, vmax: number): void {
  const p = u.path!;
  let q = p[u.pi];
  while (u.pi < p.length - 1 && len(q[0] - u.x, q[1] - u.z) < 3.4) q = p[++u.pi];
  const last = u.pi === p.length - 1;
  const d = len(q[0] - u.x, q[1] - u.z);
  if (last && d < (u.spot ? 1.3 : 2.4)) {
    halt(u);
    u.peek = 1;
    return;
  }
  if (last) vmax = Math.min(vmax, 1.5 + d * 1.3);
  if (u.mode === "column") {
    const t = u.ahead >= 0 ? w.units[u.ahead] : null;
    if (t && t.hp > 0) {
      const k = dist(t, u);
      vmax *= k < 7.5 ? 0.25 : k > 13 ? 1.12 : 0.98;
    } else vmax *= 0.86;
  }
  // bánh quay mà xe không nhích cũng là kẹt
  let jam = false;
  if (!u.mark || w.t >= u.mark.t) {
    const m = u.mark;
    jam = !!m && m.p === p && len(u.x - m.x, u.z - m.z) < 0.9 * Math.min(1, vmax / 3);
    u.mark = { x: u.x, z: u.z, t: w.t + 1.8, p };
  }
  if (jam) u.stuck = 2;
  if ((Math.abs(u.v) < 0.35 || jam) && w.t - u.goAt > 1.5) {
    if ((u.stuck += DT) > 1.6) {
      u.stuck = 0;
      u.stuckN++;
      const e = p[p.length - 1];
      const n = w.route(0, u.side, { x: u.x + w.rand(-3, 3), z: u.z + w.rand(-3, 3) }, e[0], e[1]);
      if (u.stuckN > 3 || !n) {
        u.stuckN = 0;
        halt(u);
        return;
      }
      u.path = n.pts;
      u.pi = 0;
      u.ghost = w.t + 1.6;
    }
  } else {
    u.stuck = 0;
    if (Math.abs(u.v) > 3) u.stuckN = 0;
  }
  if (!u.path) return;
  steer(w, u, q[0], q[1], vmax, u.mode === "back");
}

export function steer(w: World, u: Unit, tx: number, tz: number, vmax: number, reverse = false, keep?: number): void {
  const S = UNITS[u.kind];
  let g = datan2(tx - u.x, tz - u.z);
  const fx = dsin(g);
  const fz = dcos(g);
  for (const a of w.near(u.side, u.x, u.z, 9)) avoid(a);
  for (const a of w.near((1 - u.side) as 0 | 1, u.x, u.z, 7)) avoid(a);
  function avoid(a: Unit): void {
    if (a === u || !a.vehicle || a.alt > 1) return;
    const dx = a.x - u.x;
    const dz = a.z - u.z;
    const f = dx * fx + dz * fz;
    const l = dx * fz - dz * fx;
    if (f < 0.5 || Math.abs(l) > 3.7) return;
    const along = (dsin(a.a) * fx + dcos(a.a) * fz) * a.v;
    if (along > 1.5 && a.side === u.side) vmax = Math.min(vmax, f < 6 ? along * 0.8 : along + 1);
    else {
      g += (l >= 0 ? -1 : 1) * (f < 6 ? 0.85 : 0.45);
      if (f < 5) vmax *= 0.6;
    }
  }
  // quân mình đi bộ ngay trước mũi xe: rà phanh chờ họ bước sang; người nằm bị thương thì vòng qua
  const near = reverse ? -1 : 1;
  for (const a of w.near(u.side, u.x, u.z, 8)) if (!a.vehicle && a.alt < 1 && !dugIn(a)) mind(a, false);
  for (const a of w.fallen) if (a.side === u.side && Math.abs(a.x - u.x) < 11 && Math.abs(a.z - u.z) < 11) mind(a, true);
  function mind(a: Unit, down: boolean): void {
    const hx = dsin(u.a) * near;
    const hz = dcos(u.a) * near;
    const dx = a.x - u.x;
    const dz = a.z - u.z;
    const f = dx * hx + dz * hz;
    const l = dx * hz - dz * hx;
    if (f < 0 || f > (down ? 11 : 7.5) || Math.abs(l) > HALF_W + (down ? 0.9 : 0.3)) return;
    if (down) {
      const s = dx * fz - dz * fx;
      g += (s >= 0 ? -1 : 1) * 0.5;
      vmax = Math.min(vmax, 3.5);
    } else vmax = Math.min(vmax, Math.max(0.8, (f - HALF_L - 0.6) * 1.6));
  }
  const k = w.map.cost[0][w.map.cell(u.x, u.z)];
  const wet = w.map.water[w.map.cell(u.x, u.z)] === 2;
  if (wet) vmax = Math.min(vmax, k < 3 ? CAR_ON.river.bridge : k < 6 ? CAR_ON.river.near : CAR_ON.river.open);
  else vmax *= k < CAR_ON.fast ? CAR_ON.fastK : k > CAR_ON.hard ? CAR_ON.hardK : 1;
  const h = reverse ? g + 3.141592653589793 : g;
  const d = wrap(h - u.a);
  const e = Math.abs(d);
  if (!(keep !== undefined && e > 1.2)) u.a = wrap(u.a + clamp(d, -S.turn * DT, S.turn * DT));
  let v = e > 1 ? 0 : vmax * (1 - e * 0.65);
  if (reverse) v = -v * CAR_DRIVE.reverse;
  u.v += clamp(v - u.v, -CAR_DRIVE.brake * DT, CAR_DRIVE.acc * DT);
  u.x += dsin(u.a) * u.v * DT;
  u.z += dcos(u.a) * u.v * DT;
  // xe tăng húc đổ tường thấp, hàng rào, bao cát
  if (u.kind !== "aa" && Math.abs(u.v) > 1) {
    const o = w.map.obst[clamp(Math.floor(u.z), 0, w.map.h - 1) * w.map.w + clamp(Math.floor(u.x), 0, w.map.w - 1)];
    if (o > 0.5 && o < 1.8)
      for (const p of w.map.props)
        if (!p.down && p.h < 1.7 && p.kind !== "rock" && p.kind !== "struct" && Math.abs(u.x - p.x) < p.w / 2 + 1.3 && Math.abs(u.z - p.z) < p.d / 2 + 1.3) {
          w.map.fall(p);
          w.ev.push({ k: "collapse", id: p.id, x: p.x, z: p.z, kind: p.kind });
        }
  }
}

/** nửa bề ngang, nửa chiều dài thân xe, đã cộng vai người */
const HALF_W = 1.75;
const HALF_L = 2.9;
/** Dưới hào, dưới hố thì xe chạy qua trên đầu. */
const dugIn = (s: Unit): boolean => !!s.cover && (!!s.cover.hole || s.cover.work !== undefined) && s.act.k === "cover";

/** Trước mỗi nhịp: xe nào đang lao tới ai thì báo người đó biết phải bước sang bên nào. */
export function clearLanes(w: World): void {
  for (const s of w.units) if (s.lane) s.lane = null;
  const soon = new Map<number, number>();
  for (const c of w.units) {
    if (!c.vehicle || c.hp <= 0 || c.alt > 1 || c.ride >= 0 || Math.abs(c.v) < 0.7) continue;
    const m = c.v > 0 ? 1 : -1;
    const fx = dsin(c.a) * m;
    const fz = dcos(c.a) * m;
    const v = Math.abs(c.v);
    const far = HALF_L + 2 + v * 1.1;
    for (const side of [0, 1] as const)
      for (const s of w.near(side, c.x + (fx * far) / 2, c.z + (fz * far) / 2, far / 2 + 3)) {
        if (s.vehicle || s.alt > 0.1 || s.ride !== -1 || dugIn(s)) continue;
        const dx = s.x - c.x;
        const dz = s.z - c.z;
        const f = dx * fx + dz * fz;
        const l = dx * fz - dz * fx;
        const need = HALF_W + 0.55 - Math.abs(l);
        if (f < -HALF_L || f > far || need <= 0) continue;
        const t = Math.max(0, f - HALF_L) / v;
        if (t >= (soon.get(s.id) ?? 99)) continue;
        soon.set(s.id, t);
        const q = l >= 0 ? 1 : -1;
        s.lane = { x: fz * q, z: -fx * q, need };
      }
  }
}

/** Thân xe chạm người: đẩy sang hai bên hông, không bao giờ đẩy theo hướng chạy. Xe địch đang lao thì cán. */
function bump(w: World, c: Unit, s: Unit): void {
  if (dugIn(s)) return;
  const fx = dsin(c.a);
  const fz = dcos(c.a);
  const dx = s.x - c.x;
  const dz = s.z - c.z;
  const f = dx * fx + dz * fz;
  const l = dx * fz - dz * fx;
  const out = HALF_W - Math.abs(l);
  if (out <= 0 || Math.abs(f) >= HALF_L) return;
  // bị cán khi trúng phần giữa mũi xe; sượt mép thì chỉ bị hất sang bên
  if (Math.abs(c.v) > CRUSH && s.ride === -1 && w.hostile(c, s) && f * c.v > 0 && (out > 0.5 || s.act.k === "down")) {
    leaveCover(s);
    s.hitAt = w.t;
    c.kills++;
    die(w, s);
    return;
  }
  if (s.act.k === "down") return;
  // đuôi hoặc mũi xe gần như đứng yên: lùi ra theo chiều dọc nếu gần hơn
  if (Math.abs(c.v) < 0.7 && HALF_L - Math.abs(f) < out) {
    const k = Math.min(0.35, HALF_L - Math.abs(f)) * (f >= 0 ? 1 : -1);
    if (w.map.open(1, s.x + fx * k, s.z + fz * k)) {
      s.x += fx * k;
      s.z += fz * k;
    }
    return;
  }
  for (const q of l >= 0 ? [1, -1] : [-1, 1]) {
    const k = (HALF_W - l * q + 0.02) * q;
    const x = s.x + fz * k;
    const z = s.z - fx * k;
    if (!w.map.open(1, x, z)) continue;
    s.x = x;
    s.z = z;
    return;
  }
}

/** Xe không đè lên nhau, chạm lính thì gạt sang bên hoặc cán, ủi được xác xe chắn đường. */
export function separate(w: World): void {
  const { map } = w;
  for (const a of w.units) {
    if (a.hp <= 0 || a.ride >= 0 || a.alt > 1 || !a.vehicle) continue;
    for (const s of [0, 1] as const)
      for (const b of w.near(s, a.x, a.z, 5)) {
        if (b.id === a.id || b.alt > 1) continue;
        if (!b.vehicle) {
          bump(w, a, b);
          continue;
        }
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const q = dx * dx + dz * dz;
        if (q < 1e-6) {
          b.x += 0.05;
          continue;
        }
        const d = Math.sqrt(q);
        if (b.id < a.id) continue;
        const l = (5 - d) * (d > 3.1 && (w.t < a.ghost || w.t < b.ghost) ? 0.12 : 0.4);
        const ka = a.path ? 0.6 : 0.4;
        a.x -= (dx / d) * l * ka;
        a.z -= (dz / d) * l * ka;
        b.x += (dx / d) * l * (1 - ka);
        b.z += (dz / d) * l * (1 - ka);
      }
    for (const s of w.fallen) if (s.hp > 0 && s.side !== a.side && Math.abs(s.x - a.x) < 5 && Math.abs(s.z - a.z) < 5) bump(w, a, s);
    for (const c of w.wrecks) {
      const dx = a.x - c.x;
      const dz = a.z - c.z;
      if (dx > 4 || dx < -4 || dz > 4 || dz < -4) continue;
      const d = Math.sqrt(dx * dx + dz * dz);
      if (d < 3.9 && d > 0.01) {
        a.x += (dx / d) * (3.9 - d) * 0.35;
        a.z += (dz / d) * (3.9 - d) * 0.35;
        if (Math.abs(a.v) > 1) {
          c.x -= (dx / d) * 0.12;
          c.z -= (dz / d) * 0.12;
        }
      }
    }
    if (!map.open(0, a.x, a.z)) {
      const o = map.nearestOpen(0, a.x, a.z);
      if (o >= 0) {
        const x = ((o % map.nx) + 0.5) * 2;
        const z = (Math.floor(o / map.nx) + 0.5) * 2;
        const d = len(x - a.x, z - a.z) || 1;
        a.x += ((x - a.x) / d) * Math.min(d, 0.35);
        a.z += ((z - a.z) / d) * Math.min(d, 0.35);
      }
    }
    a.x = clamp(a.x, 4, map.w - 4);
    a.z = clamp(a.z, 4, map.h - 4);
  }
  for (const a of w.units) {
    if (a.vehicle || a.hp <= 0 || a.act.k !== "move" || a.ride >= 0) continue;
    for (const b of w.near(a.side, a.x, a.z, 1)) {
      if (b.vehicle || b.id <= a.id || b.act.k !== "move") continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.sqrt(dx * dx + dz * dz);
      if (d < 1e-3) continue;
      const l = (1 - d) * 0.25;
      a.x -= (dx / d) * l;
      a.z -= (dz / d) * l;
      b.x += (dx / d) * l;
      b.z += (dz / d) * l;
    }
  }
}
