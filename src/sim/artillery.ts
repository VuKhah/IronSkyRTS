/** PHÁO VÀ XE OANH TẠC. Pháo bắn thử, chỉnh, rồi bắn hiệu lực; rocket phóng cả giàn rồi chạy ngay vì khói đã chỉ chỗ cho pháo địch. */
import { UNITS } from "../content/units";
import { ARTY_MOVE, artyFlight, GUN_TURN, NO_AMMO, ROCKET, rocketFlight, ROCKETS_PER_TRUCK, SMOKE } from "../content/weapons";
import { centerOf, clamp, dcos, dist, dsin, headingTo, TAU, wrap } from "./fmath";
import { driveTo, followPath, settle } from "./vehicles";
import type { Battalion, Unit } from "./types";
import { DT, type World } from "./world";

/** Pháo không tự vệ được trước xe tăng: biết địch áp sát là gập càng rút, chưa yên thì chưa quay lại. */
export function gunsFlee(w: World, b: Battalion, us: Unit[]): boolean {
  const c = b.c;
  const close = w.foes(b.side, c.x, c.z, 52, 7).filter((e) => e.kind === "tank" || e.kind === "ifv" || (e.kind === "inf" && dist(e, c) < 27));
  if (close.length) {
    b.calmAt = w.t + 12;
    if (w.t < b.fleeAt) return true;
    b.fleeAt = w.t + 5;
    const e = centerOf(close);
    const d = dist(e, c) || 1;
    const home = { x: b.task.x - b.task.hx * 80, z: b.task.z - b.task.hz * 80 };
    const dn = dist(home, c) || 1;
    let hx = (c.x - e.x) / d + ((home.x - c.x) / dn) * 0.8;
    let hz = (c.z - e.z) / d + ((home.z - c.z) / dn) * 0.8;
    const l = Math.sqrt(hx * hx + hz * hz);
    if (l < 0.3) {
      hx = -(c.z - e.z) / d;
      hz = (c.x - e.x) / d;
    } else {
      hx /= l;
      hz /= l;
    }
    let go = false;
    for (const u of us) {
      u.volley = null;
      for (const k of [30, 22, 14]) {
        const x = clamp(u.x + hx * k - hz * (u.i - 0.5) * 4, 6, w.map.w - 6);
        const z = clamp(u.z + hz * k + hx * (u.i - 0.5) * 4, 6, w.map.h - 6);
        if (dist(u, { x, z }) > 7 && w.map.open(0, x, z) && driveTo(w, u, x, z, { K: 4 })) {
          go = true;
          break;
        }
      }
    }
    if (go && w.t > b.shoutAt) {
      b.shoutAt = w.t + 18;
      b.queue.length = 0;
      w.say(us[0], close[0].kind === "inf" ? "Bộ binh địch áp sát! Rút pháo!" : "Tăng địch tới gần! Gập càng, rút pháo!", 6);
    }
    return true;
  }
  return w.t < b.calmAt;
}

export function thinkGuns(w: World, b: Battalion, us: Unit[]): void {
  const v = b.task;
  b.c = centerOf(us);
  b.there = !us.some((u) => u.path);
  b.foes = w.foes(b.side, b.c.x, b.c.z, 70, 9);
  b.hot = b.foes.length > 0;
  if (b.hot) b.hotAt = w.t;
  if (b.routed > 0 && w.t > b.routed) b.routed = 0;
  if (gunsFlee(w, b, us)) return;
  if (v.k === "march" && v.delay && w.t < (v.at ?? 0) + v.delay) return;
  // đang có việc bắn thì thay nhau tiến: một khẩu chạy, khẩu kia bắn. Tụt lại quá nửa tầm so với quân đi trước thì thôi bắn, cùng chạy lên
  const busy = us.length > 1 && (b.queue.length > 0 || us.some((u) => w.t - u.shotAt < 12)) && dist(b.c, b.div.c) < UNITS[b.kind].range / 2;
  // khẩu còn cách chỗ mới xa nhất được đi trước
  let moving = us.some((u) => u.path);
  const gap = (u: Unit): number => dist(u, { x: v.x - v.hz * (u.i - 0.5) * 11 + u.offX, z: v.z + v.hx * (u.i - 0.5) * 11 + u.offZ });
  for (const u of busy ? [...us].sort((p, q) => gap(q) - gap(p) || p.i - q.i) : us) {
    if (busy && moving) break;
    const m = w.map.snap(0, v.x - v.hz * (u.i - 0.5) * 11 + u.offX, v.z + v.hx * (u.i - 0.5) * 11 + u.offZ);
    if (dist(u, m) > 8 && !u.path && !(b.queue.length && dist(u, m) < 26) && driveTo(w, u, m.x, m.z, { K: 2 })) moving = true;
  }
}

/** Có nhà còn đứng ngay chỗ đạn sẽ rơi không. */
export const nearHome = (w: World, x: number, z: number, pad = 12): boolean => w.map.props.some((p) => p.kind === "house" && !p.down && Math.abs(p.x - x) < p.w / 2 + pad && Math.abs(p.z - z) < p.d / 2 + pad);

export function runGun(w: World, u: Unit): void {
  const S = UNITS[u.kind];
  const b = u.bn;
  if (u.path) {
    u.elev = 0;
    followPath(w, u, S.speed * w.carK * b.pace);
    u.ta = wrap(u.ta + clamp(wrap(u.a - u.ta), -0.1, 0.1));
    return;
  }
  settle(u, u.a);
  const m = b.queue[0];
  if (!m) {
    u.elev = Math.max(0, u.elev - DT);
    return;
  }
  if (dist(u, m) > S.range) {
    b.queue.shift();
    return;
  }
  const g = wrap(headingTo(u, m) - u.ta);
  u.ta = wrap(u.ta + clamp(g, -GUN_TURN.arty * DT, GUN_TURN.arty * DT));
  u.elev = Math.min(1, u.elev + DT * GUN_TURN.artyRaise);
  if (Math.abs(g) > 0.08 || u.elev < 1 || u.reload > 0) return;
  const a = w.rng.next() * TAU;
  const q = Math.sqrt(w.rng.next()) * m.r;
  const x = clamp(m.x + dcos(a) * q, 2, w.map.w - 2);
  const z = clamp(m.z + dsin(a) * q, 2, w.map.h - 2);
  if (w.mindful[u.side] && m.kind !== "smoke" && nearHome(w, x, z)) {
    b.queue.shift();
    return;
  }
  u.reload = S.reload * (m.kind === "smoke" ? SMOKE.reload : 1) * (b.div.sup.ammo <= 0 ? NO_AMMO.arty : 1);
  u.shotAt = w.t;
  m.spot?.(x, z);
  w.rounds.push({ id: ++w.roundId, x, z, x0: u.x, z0: u.z, t: 0, fly: artyFlight(dist(u, { x, z })), kind: m.kind, side: u.side, from: u.id, load: null });
  w.ev.push({ k: "arty", id: u.id, x, z, side: u.side });
  if (--m.n <= 0) b.queue.shift();
  if (++u.shotsSince >= ARTY_MOVE.after && !b.units.some((m) => m !== u && m.up && m.path)) {
    // bắn năm phát là phải dời trận địa, không thì ăn phản pháo; khẩu kia đang chạy thì nán lại bắn đỡ
    u.shotsSince = 0;
    u.offX = w.rand(-13, 13);
    u.offZ = w.rand(-13, 13);
    const X = clamp(u.x + (w.rng.next() < 0.5 ? -1 : 1) * w.rand(ARTY_MOVE.from, ARTY_MOVE.to), 6, w.map.w - 6);
    const Z = clamp(u.z + (w.rng.next() < 0.5 ? -1 : 1) * w.rand(ARTY_MOVE.from, ARTY_MOVE.to), 6, w.map.h - 6);
    if (w.map.open(0, X, Z) && driveTo(w, u, X, Z, { K: 2 })) w.say(u, "Bắn xong, dời trận địa!", 2, 12);
  }
}

export function runRocket(w: World, u: Unit): void {
  const S = UNITS.rocket;
  const b = u.bn;
  const m = b.queue[0];
  if (u.path) {
    u.elev = Math.max(0, u.elev - DT);
    followPath(w, u, S.speed * w.carK * b.pace);
    u.ta = wrap(u.ta + clamp(wrap(u.a - u.ta), -0.12, 0.12));
    return;
  }
  settle(u, u.a);
  if (!u.volley && (!m || u.reload > 0 || m.done?.includes(u.id))) {
    u.elev = Math.max(0, u.elev - DT * 0.7);
    return;
  }
  if (!u.volley) {
    if (dist(u, m) > S.range) {
      b.queue.shift();
      return;
    }
    if (w.mindful[u.side] && nearHome(w, m.x, m.z)) {
      b.queue.shift();
      return;
    }
    if (!m.load) {
      m.load = { side: u.side, x: m.x, z: m.z, left: 0, until: w.t + 9, cars: 0, men: 0, works: 0, houses: 0, bomb: false };
      w.volleys.push(m.load);
    }
    u.volley = { m, n: ROCKETS_PER_TRUCK, t: 0 };
    (m.done ??= []).push(u.id);
    if (m.done.length >= Math.min(m.n, w.alive(b).length)) b.queue.shift();
  }
  const G = u.volley;
  const M = G.m;
  const g = wrap(headingTo(u, M) - u.ta);
  u.ta = wrap(u.ta + clamp(g, -GUN_TURN.rocket * DT, GUN_TURN.rocket * DT));
  u.elev = Math.min(1, u.elev + DT * GUN_TURN.rocketRaise);
  if (Math.abs(g) > 0.08 || u.elev < 1 || (G.t -= DT) > 0) return;
  G.t = ROCKET.gap;
  const N = ROCKETS_PER_TRUCK;
  const i = N - G.n--;
  const L = dist(u, M) || 1;
  const fx = (M.x - u.x) / L;
  const fz = (M.z - u.z) / L;
  const q = ((i / (N - 1)) * 2 - 1) * M.r + w.rand(-ROCKET.wild, ROCKET.wild);
  const l = (((i * 7 + u.i * 3) % N) / (N - 1) * 2 - 1) * M.r * ROCKET.wide + w.rand(-ROCKET.wildSide, ROCKET.wildSide);
  const x = clamp(M.x + fx * q - fz * l, 2, w.map.w - 2);
  const z = clamp(M.z + fz * q + fx * l, 2, w.map.h - 2);
  M.load!.left++;
  u.shotAt = w.t;
  w.rounds.push({ id: ++w.roundId, x, z, x0: u.x, z0: u.z, t: 0, fly: rocketFlight(dist(u, { x, z })), kind: "rocket", side: u.side, from: u.id, load: M.load! });
  w.ev.push({ k: "rocket", id: u.id, x, z, side: u.side, ok: i === 0 });
  if (G.n > 0) return;
  u.volley = null;
  u.reload = S.reload * (b.div.sup.ammo <= 0 ? NO_AMMO.rocket : 1);
  for (let k = 0; k < 8; k++) {
    const c = w.rng.next() * TAU;
    const X = clamp(u.x + dsin(c) * 25, 6, w.map.w - 6);
    const Z = clamp(u.z + dcos(c) * 25, 6, w.map.h - 6);
    if (w.map.open(0, X, Z) && driveTo(w, u, X, Z, { K: 2 })) {
      u.offX = X - (b.task.x - b.task.hz * (u.i - 0.5) * 11);
      u.offZ = Z - (b.task.z + b.task.hx * (u.i - 0.5) * 11);
      break;
    }
  }
  w.say(u, "Phóng xong, chạy ngay!", 4, 8);
}
