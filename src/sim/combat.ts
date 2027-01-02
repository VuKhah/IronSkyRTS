/** BẮN, NỔ, PHÁ: mọi thứ gây sát thương đều đi qua đây. Chỗ đạn rơi quyết ngay lúc bắn, nên hình bay luôn khớp kết quả. */
import { FX_TIME, MORALE } from "../content/effects";
import { GROUND_COST } from "../content/terrain";
import { RIDE_OUT, UNITS, WOUND, WRECK } from "../content/units";
import { ARMOR, AT_MISSILE, AUTO, AUTOCANNON, EXPLOSION, type Face, FALLOFF, HIDE, HIT_FACE, LUCK, MISS, MOVING, PIN, ROCKET, SHELL, SMOKE, TANK_GUN, THIN_SKIN } from "../content/weapons";
import { clamp, dcos, dist, headingTo, type P2 } from "./fmath";
import { bermStops, hurtWorks } from "./engineer";
import type { Prop } from "./terrain";
import type { Unit } from "./types";
import { DT, type World } from "./world";

/** Bắn trượt thì đạn hụt (đâm xuống trước mặt) hoặc vượt qua, lệch ngang ít hơn nhiều. */
export function missPoint(w: World, u: P2, e: P2, hit: boolean, d: number): P2 {
  if (hit) return { x: e.x, z: e.z };
  const hx = (e.x - u.x) / d;
  const hz = (e.z - u.z) / d;
  const q = w.rng.next() < MISS.p ? w.rand(MISS.short[0], MISS.short[1]) : w.rand(MISS.over[0], MISS.over[1]);
  const l = w.rand(-MISS.side, MISS.side);
  return { x: clamp(e.x + hx * q - hz * l, 2, w.map.w - 2), z: clamp(e.z + hz * q + hx * l, 2, w.map.h - 2) };
}

export function shoot(w: World, u: Unit, e: Unit, kind: "gun" | "at" | "auto", hit: boolean, fly: number): void {
  const d = dist(u, e) || 1;
  const p = missPoint(w, u, e, hit, d);
  u.shotAt = w.t;
  u.shotsSince++;
  w.shells.push({ from: u.id, side: u.side, to: e.id, x: u.x, z: u.z, tx: p.x, tz: p.z, t: 0, fly: Math.max(0.1, fly), hit, kind });
  w.ev.push({ k: kind === "at" ? "atgm" : kind === "auto" ? "auto" : "gun", id: u.id, to: e.id, x: p.x, z: p.z, side: u.side, ok: hit });
}

export function faceOf(e: Unit, from: P2): Face {
  const g = dcos(headingTo(e, from) - e.a);
  return g > HIT_FACE.front ? "front" : g < HIT_FACE.rear ? "rear" : "side";
}

export function updateShots(w: World): void {
  for (const k of w.smokes) {
    k.t += DT;
    k.r = k.R * Math.min(1, k.t / SMOKE.grow) * (k.t > k.life - SMOKE.fade ? Math.max(0, (k.life - k.t) / SMOKE.fade) : 1);
  }
  if (w.smokes.length) w.smokes = w.smokes.filter((k) => k.t < k.life);
  if (w.shells.length)
    w.shells = w.shells.filter((s) => {
      s.t += DT;
      if (s.t < s.fly) return true;
      const e = w.units[s.to];
      const u = w.units[s.from];
      if (Math.abs(e.x - s.tx) + Math.abs(e.z - s.tz) > MISS.dodge) s.hit = false;
      if (e.vehicle && s.hit && e.hp > 0 && e.ride < 0) {
        if (s.kind !== "auto" && bermStops(w, e, s)) return false;
        const face = faceOf(e, s);
        const soft = e.kind === "tank" ? 1 : THIN_SKIN;
        const dmg = s.kind === "auto" ? AUTOCANNON[face] : ARMOR[face] * (s.kind === "at" ? AT_MISSILE.power : 1);
        w.ev.push({ k: "hit", id: e.id, x: s.tx, z: s.tz, kind: face, side: s.side });
        hurtVehicle(w, e, dmg * soft * u.bn.atk, u, face);
      } else {
        const x = s.hit ? e.x : s.tx;
        const z = s.hit ? e.z : s.tz;
        w.ev.push({ k: "boom", x, z, n: 0 });
        if (s.kind === "auto") explode(w, x, z, AUTO.r, AUTO.men * u.bn.atk, u);
        else explode(w, x, z, s.kind === "at" ? AT_MISSILE.r : TANK_GUN.r, (s.kind === "at" ? AT_MISSILE.men : TANK_GUN.men) * u.bn.atk, u);
      }
      return false;
    });
  if (w.rounds.length)
    w.rounds = w.rounds.filter((p) => {
      p.t += DT;
      if (p.t < p.fly) return true;
      const u = p.from >= 0 ? w.units[p.from] : null;
      const k = u?.bn.atk ?? 1;
      if (p.kind === "smoke") w.putSmoke(p.x, p.z, p.small ? SMOKE.grenade : SMOKE.shell);
      else if (p.kind === "rocket") {
        w.ev.push({ k: "boom", x: p.x, z: p.z, n: 0, kind: "rocket" });
        w.load = p.load;
        explode(w, p.x, p.z, ROCKET.r, ROCKET.men * k, u, ROCKET.cars * k, 2);
        w.load = null;
        if (p.load) {
          p.load.left--;
          p.load.until = w.t + 1.1;
        }
        if (++w.rockets % ROCKET.holeEvery === 0) dig(w, p.x, p.z, ROCKET.hole, ROCKET.deep, false);
      } else {
        w.ev.push({ k: "boom", x: p.x, z: p.z, n: p.kind === "he" ? 1 : 2 });
        const B = p.kind !== "he" ? SHELL.heavy : SHELL.he;
        explode(w, p.x, p.z, B.r, B.men * k, u, B.cars * k);
        dig(w, p.x, p.z, B.hole, B.deep, false);
      }
      return false;
    });
  if (w.volleys.length)
    w.volleys = w.volleys.filter((L) => {
      if (L.left > 0 || w.t < L.until) return true;
      const c = [L.cars && `cháy ${L.cars} xe`, L.men && `gục ${L.men} lính`, L.works && `sập ${L.works} công sự`, L.houses && `đổ ${L.houses} nhà`].filter(Boolean).join(", ");
      if (c) w.ev.push({ k: "tally", side: L.side, x: L.x, z: L.z, text: c[0].toUpperCase() + c.slice(1), n: L.cars * 2 + L.men, ok: L.bomb });
      return false;
    });
}

/** Đào hố thật: đất lõm, rừng san, lính xuống nấp được. */
export function dig(w: World, x: number, z: number, r: number, deep: number, big: boolean): void {
  w.map.crater(x, z, r, deep, big);
  w.ev.push({ k: "crater", x, z, r, ok: big });
  if (big) for (const u of w.units) if (u.cover?.dead) leaveCover(u);
}
export function leaveCover(u: Unit): void {
  if (u.cover) {
    if (u.cover.by === u.id) u.cover.by = -1;
    u.cover = null;
  }
}

/**
 * Nổ ở (x, z). men: sát thương với lính, cars: với xe. bomb: 0 đạn pháo, 1 bom máy bay, 2 rocket.
 * Lính nằm xuống, nấp, ở trong hào thì đỡ nhiều hơn; rocket gần như vô ích với hào.
 */
export function explode(w: World, x: number, z: number, R: number, men: number, by: Unit | null, cars = 0, bomb: 0 | 1 | 2 = 0): void {
  for (const s of [0, 1] as const)
    for (const u of w.near(s, x, z, Math.max(R * EXPLOSION.reach, bomb ? EXPLOSION.stunBomb.r : 0))) {
      if (u.alt > 3) continue;
      const d = Math.sqrt((u.x - x) * (u.x - x) + (u.z - z) * (u.z - z));
      const k = clamp(EXPLOSION.falloff - d / R, 0, 1);
      if (cars && by && by.side !== u.side) {
        // bị pháo nã thì nản, kể cả khi mất ít quân
        u.bn.morale -= (bomb === 1 ? MORALE.bomb : MORALE.shell) / u.bn.full;
        if (k > EXPLOSION.shaken) u.bn.shakenUntil = w.t + FX_TIME.shaken;
        u.bn.div.shelledAt = w.t;
      }
      if (u.vehicle) {
        if (bomb === 1 && d < EXPLOSION.stunBomb.r) u.stun = w.t + w.rand(EXPLOSION.stunBomb.from, EXPLOSION.stunBomb.to);
        if (bomb === 2 && d < EXPLOSION.stunRocket.r) u.stun = Math.max(u.stun, w.t + w.rand(EXPLOSION.stunRocket.from, EXPLOSION.stunRocket.to));
        if (cars && k > 0) {
          const inBerm = u.berm !== null && u.berm >= 0 && w.works[u.berm]?.p >= 1 && !w.works[u.berm].gone;
          hurtVehicle(w, u, cars * k * k * (bomb === 1 && Math.abs(u.v) > EXPLOSION.movingOver ? EXPLOSION.bombMoving : 1) * (bomb === 2 && u.kind === "tank" ? EXPLOSION.rocketTank : 1) * (inBerm ? EXPLOSION.berm[bomb] : 1), by, "top");
        }
      } else if (d < R * EXPLOSION.reach) {
        const c = u.cover;
        const safe = c?.work !== undefined && dist(u, c) < 1.5 ? EXPLOSION.trench[bomb] : c && u.stand < 0.5 ? EXPLOSION.cover[bomb] : u.act.k === "dive" ? EXPLOSION.dive : 1;
        if (bomb === 2 && k > 0) u.sup = 1;
        u.sup = Math.min(1, u.sup + PIN.blast);
        if (k > 0) hurtMan(w, u, men * k * safe * w.rand(LUCK.blast[0], LUCK.blast[1]), by);
      }
    }
  const size = bomb === 1 ? "bomb" : bomb === 2 ? "rocket" : cars ? "shell" : "small";
  hurtWorks(w, x, z, EXPLOSION.works[size].r, EXPLOSION.works[size].dmg);
  if (R < 2) return;
  for (const p of w.map.props) {
    if (p.down || p.kind === "rock" || p.kind === "struct" || Math.abs(p.x - x) > 14 || Math.abs(p.z - z) > 14) continue;
    const d = Math.max(Math.abs(p.x - x) - p.w / 2, Math.abs(p.z - z) - p.d / 2);
    if (p.kind === "house") {
      if (d >= R * EXPLOSION.houseReach) continue;
      const was = p.hp;
      p.hp -= men * EXPLOSION.house[size];
      if (p.hp <= 0) dropProp(w, p);
      else if (was >= 100 && p.hp < 100) w.ev.push({ k: "crack", id: p.id, x: p.x, z: p.z });
    } else if (size !== "small" && cars && d < R * EXPLOSION.fence[size].r && (p.hp -= EXPLOSION.fence[size].dmg) <= 0) dropProp(w, p);
  }
  w.blast?.(x, z, R, men, cars, by, bomb);
}

export function dropProp(w: World, p: Prop): void {
  w.map.fall(p);
  if (p.kind === "house" && w.load) w.load.houses++;
  w.ev.push({ k: "collapse", id: p.id, x: p.x, z: p.z, kind: p.kind });
  for (const s of [0, 1] as const) for (const u of w.near(s, p.x, p.z, 10)) if (u.cover?.dead) leaveCover(u);
}

export function hurtVehicle(w: World, e: Unit, dmg: number, by: Unit | null, face: Face | "top"): void {
  if (e.hp <= 0) return;
  e.hp -= dmg * e.bn.guard;
  e.hitAt = w.t;
  if (by) {
    e.hitBy = by.id;
    if (face === "side" || face === "rear") {
      e.flankAt = w.t;
      e.bn.morale -= face === "rear" ? MORALE.rear : MORALE.side;
    }
    const k = w.known[e.side].get(by.id);
    if (!k || w.t - k.t > 3) w.learn(e.side, by, 3);
  }
  if (e.hp > 0) return;
  e.hp = 0;
  e.bn.morale -= MORALE.car / e.bn.full;
  w.lost[e.side] += UNITS[e.kind].worth;
  if (w.load && e.side !== w.load.side) w.load.cars++;
  if (by) by.kills++;
  w.ev.push({ k: "wreck", id: e.id, x: e.x, z: e.z, side: e.side, kind: e.kind });
  if (e.alt > 2) return;
  w.map.cost[0][w.map.cell(e.x, e.z)] += GROUND_COST.car.wreck;
  w.wrecks.push(e);
  if (e.kind === "hq") e.bn.div.headDeadAt = w.t;
  for (const s of e.bn.mate?.units ?? [])
    if (s.ride === e.id) {
      s.ride = -1;
      s.x = clamp(e.x + w.rand(-3, 3), 4, w.map.w - 4);
      s.z = clamp(e.z + w.rand(-3, 3), 4, w.map.h - 4);
      hurtMan(w, s, w.rand(RIDE_OUT[0], RIDE_OUT[1]), by);
    }
  explode(w, e.x, e.z, WRECK.r, WRECK.men, null);
  const mate = e.bn.units.find((a) => a.hp > 0);
  if (mate && by && e.kind === "tank") w.say(mate, face === "side" || face === "rear" ? "Mất một xe, địch ở bên sườn!" : "Mất một xe rồi!", 4);
}

/** Một loạt đạn bắn vào một người lính: trúng hay không, và làm những người quanh đó cúi xuống. */
export function strafe(w: World, e: Unit, u: Unit, p: number, dmg: number, sup: number): void {
  const d = dist(e, u);
  p *= clamp(FALLOFF.base - d / FALLOFF.per, FALLOFF.min, FALLOFF.max) * u.bn.atk;
  const c = e.cover;
  if (c) {
    const dug = c.work !== undefined && w.works[c.work].side === e.side;
    const k = dug ? 1 : ((u.x - e.x) * c.nx + (u.z - e.z) * c.nz) / (d || 1);
    if (k > 0.3) p *= e.stand < 0.35 ? HIDE.down : dug ? HIDE.trench : HIDE.cover;
  } else if (e.v > MOVING.man) p *= HIDE.running;
  for (const a of e.bn.units) if (a.up && Math.abs(a.x - e.x) + Math.abs(a.z - e.z) < PIN.near) a.sup = Math.min(1, a.sup + sup);
  if (w.rng.next() < p) hurtMan(w, e, dmg, u);
}

export function hurtMan(w: World, s: Unit, dmg: number, by: Unit | null): void {
  if (s.hp <= 0 || s.act.k === "down" || s.ride >= 0) return;
  s.hp -= dmg * s.bn.guard;
  s.hitAt = w.t;
  if (by && !w.known[s.side].has(by.id)) w.learn(s.side, by, 4);
  if (s.hp > 0) return;
  leaveCover(s);
  s.bn.morale -= MORALE.man / s.bn.full;
  if (w.load && s.side !== w.load.side) w.load.men++;
  if (s.helping >= 0) {
    w.units[s.helping].helper = -1;
    s.helping = -1;
  }
  if (by) by.kills++;
  if (s.downed || w.rng.next() < WOUND.dead || dmg > WOUND.overkill) {
    die(w, s);
    return;
  }
  s.downed = true;
  s.hp = 1;
  s.bleed = WOUND.bleed;
  s.helper = -1;
  s.act = { k: "down", t: 0 };
  w.ev.push({ k: "down", id: s.id, x: s.x, z: s.z, side: s.side });
  w.say(s, "Tôi trúng rồi!", 3, 5);
}
export function die(w: World, s: Unit): void {
  s.hp = 0;
  s.act = { k: "dead", t: 0 };
  w.lost[s.side] += UNITS.inf.worth;
  w.ev.push({ k: "dead", id: s.id, x: s.x, z: s.z, side: s.side });
}
