/** CÔNG TRÌNH: máu, sập, tự sửa, mắt canh, pháo phòng thủ, và việc quân bộ bắn phá công trình địch. */
import { STOCK_MAX, STOCK_START } from "../content/economy";
import { STORE_BLOW, STRUCT_FIX, STRUCT_GUNS, STRUCT_SEEN, STRUCT_TAGS, STRUCT_TAKEN, STRUCTS } from "../content/structures";
import { UNITS } from "../content/units";
import { coastFlight, EXPLOSION, GUN_TURN, LUCK, NO_AMMO, SIEGE } from "../content/weapons";
import { clamp, datan2, dcos, dsin, headingTo, len, segDist, wrap } from "./fmath";
import { explode, hurtVehicle } from "./combat";
import { shield } from "./effects";
import type { StructDef, StructKind } from "./mapdef";
import type { Prop } from "./terrain";
import type { Nation, Side, Unit } from "./types";
import type { World } from "./world";

export interface Struct {
  i: number;
  sid: string;
  kind: StructKind;
  name: string;
  x: number;
  z: number;
  side: Side | -1;
  nation: Nation;
  hp: number;
  hp0: number;
  prov: number;
  /** đang dùng được */
  ok: boolean;
  /** mất hẳn, không sửa được nữa */
  gone: boolean;
  /** đang xây: 0..1, 1 là xong */
  built: number;
  hitAt: number;
  /** kho hàng: Dầu, Đạn, Tên lửa, Lương */
  stock: [number, number, number, number];
  reload: number;
  ta: number;
  /** đang bắn: id quân bộ, -1 không có */
  target: number;
  radarOn: boolean;
  /** phe này biết nó ở đâu từ lúc nào; -1 là chưa biết */
  seen: [number, number];
  prop: Prop | null;
  /** quay mặt về đâu (chỉ để vẽ) */
  rot: number;
  /** tạm ngừng vì vừa đổi chủ, vì xung điện từ */
  offUntil: number;
  /** điều phe ta đã biết thêm về nó (kịch bản ghi), hiện dưới ký hiệu và trong bảng */
  note?: string;
  /** ban đêm có sáng đèn không */
  lamp?: boolean;
}
const GUNS: Partial<Record<StructKind, { range: number; reload: number }>> = STRUCT_GUNS;

/** Bến tàu, pháo bờ quay ra biển; ga nằm dọc theo đường ray; còn lại quay mặt về phía người xem. */
function facing(w: World, d: StructDef): number {
  if (d.kind === "station") {
    let m = 1e9;
    let a = 0;
    for (const p of w.map.def.rails ?? [])
      for (let i = 1; i < p.length; i++) {
        const [ax, az] = p[i - 1];
        const [bx, bz] = p[i];
        const q = segDist(d.x, d.z, ax, az, bx, bz);
        if (q < m) {
          m = q;
          a = datan2(bx - ax, bz - az) - 1.5707963;
        }
      }
    return a;
  }
  if (d.kind !== "crane" && d.kind !== "coast") return 0;
  let bx = 0;
  let bz = 0;
  for (let k = 0; k < 16; k++) {
    const a = (k * 6.2831853) / 16;
    for (const r of [14, 24, 40, 70])
      if (w.map.inside(d.x + dsin(a) * r, d.z + dcos(a) * r) && w.map.water[w.map.cell(d.x + dsin(a) * r, d.z + dcos(a) * r)] === 3) {
        bx += dsin(a) / r;
        bz += dcos(a) / r;
      }
  }
  return bx || bz ? datan2(bx, bz) : 0;
}

export function addStruct(w: World, d: StructDef, built = 1): Struct {
  const S = STRUCTS[d.kind];
  const hp0 = d.hp ?? S.hp;
  const s: Struct = {
    i: w.structs.length, sid: d.id, kind: d.kind, name: d.name ?? S.name, x: d.x, z: d.z, side: d.side, nation: d.nation ?? (d.side < 0 ? 3 : d.side), hp: hp0, hp0,
    prov: w.map.provAt(d.x, d.z), ok: built >= 1, gone: false, built, hitAt: -99,
    stock: d.kind === "hq" || d.kind === "port" || d.kind === "airbase" ? [STOCK_MAX, STOCK_MAX, STOCK_MAX, STOCK_MAX] : d.kind === "depot" || d.kind === "station" ? [STOCK_START, STOCK_START, STOCK_START, STOCK_START] : [0, 0, 0, 0],
    reload: 2, ta: d.side === 1 ? -1.57 : 1.57, target: -1, radarOn: true, seen: [d.side === 0 || S.known ? 0 : -1, d.side === 1 || S.known ? 0 : -1], prop: null, rot: d.rot === undefined ? facing(w, d) : (d.rot * 3.14159265) / 180, offUntil: -1
  };
  s.prop = w.map.addStruct(d.x, d.z, S.w, S.d, S.h, s.i, d.kind);
  w.structs.push(s);
  return s;
}
export const working = (w: World, s: Struct): boolean => s.ok && s.built >= 1 && w.t > s.offUntil;
export const structById = (w: World, id: string): Struct | undefined => w.structs.find((s) => s.sid === id);

export function hurtStruct(w: World, s: Struct, dmg: number, by: Side | -1): void {
  if (s.gone || dmg <= 0) return;
  // người đang bắn thì biết mình bắn vào đâu
  if (by >= 0 && s.seen[by as Side] < 0) s.seen[by as Side] = w.t;
  s.hitAt = w.t;
  const was = s.hp;
  s.hp = Math.max(0, s.hp - dmg * shield(STRUCTS[s.kind].tags ?? STRUCT_TAGS, true));
  if (s.hp > 0 || was <= 0) {
    if (was > s.hp0 * 0.5 && s.hp <= s.hp0 * 0.5) w.ev.push({ k: "crack", id: s.prop?.id ?? -1, x: s.x, z: s.z });
    return;
  }
  s.ok = false;
  s.built = 1;
  if (STRUCTS[s.kind].gone) s.gone = true;
  w.hurtBy[s.i] = by;
  w.ev.push({ k: "structdown", id: s.i, x: s.x, z: s.z, side: s.side < 0 ? undefined : (s.side as Side), kind: s.kind, text: s.name, pri: 6 });
  if (s.kind === "fuel" || s.kind === "arsenal") explode(w, s.x, s.z, STORE_BLOW.r, STORE_BLOW.men, null, STORE_BLOW.cars);
  w.onStructDown?.(s, by);
}

/** Đổi chủ khi vùng đất đổi chủ. */
export function takeStructs(w: World, prov: number, side: Side, nation: Nation): void {
  for (const s of w.structs) {
    if (s.prov !== prov || s.gone || s.side === side || s.kind === "decoy") continue;
    s.side = side;
    s.nation = nation;
    s.seen = [0, 0];
    s.offUntil = w.t + STRUCT_TAKEN.off;
    s.target = -1;
    s.stock = [s.stock[0] * STRUCT_TAKEN.keep, s.stock[1] * STRUCT_TAKEN.keep, s.stock[2] * STRUCT_TAKEN.keep, s.stock[3] * STRUCT_TAKEN.keep];
  }
}

/** Quân bộ rảnh tay ở gần công trình phòng thủ của địch thì bắn phá nó. Gọi mỗi giây. */
function siege(w: World): void {
  const list = w.structs.filter((s) => s.side >= 0 && !s.gone && s.hp > 0 && (STRUCTS[s.kind].raze || w.marked.has(s.i)));
  for (const u of w.units) {
    if (!u.up || u.ride >= 0) {
      u.siege = -1;
      continue;
    }
    if (u.kind !== "tank" && u.kind !== "ifv" && u.kind !== "inf") continue;
    u.siege = -1;
    if (u.target >= 0 && u.vehicle) continue;
    if (u.bn.task.holdFire || w.t < u.bn.routed) continue;
    const R = SIEGE[u.kind].range;
    let best = 1e9;
    for (const s of list) {
      if (s.side === u.side || w.peace.has(s.nation) || w.peace.has(u.nation)) continue;
      // nhà chưa rõ thật giả thì chỉ phá khi được lệnh đánh đúng vùng đó
      if (s.kind === "decoy" && (u.bn.div.order.k !== "attack" || u.bn.div.order.prov !== s.prov)) continue;
      const d = len(s.x - u.x, s.z - u.z);
      const rank = d - (STRUCTS[s.kind].gone ? 0 : 20) - (w.marked.has(s.i) ? 30 : 0);
      if (d < R && rank < best && w.map.clear(u.x, u.z, 2.2, s.x, s.z, STRUCTS[s.kind].h + 1.5, 16)) {
        best = rank;
        u.siege = s.i;
      }
    }
    // lính: bắn tên lửa vai và đặt thuốc nổ
    if (u.kind === "inf" && u.siege >= 0) {
      const s = w.structs[u.siege];
      const d = len(s.x - u.x, s.z - u.z);
      if (d < SIEGE.inf.charge.range) hurtStruct(w, s, SIEGE.inf.charge.dmg * u.bn.atk, u.side);
      else if (u.role === "at" && u.reload <= 0) {
        u.reload = SIEGE.inf.rocket.reload;
        u.shotAt = w.t;
        hurtStruct(w, s, SIEGE.inf.rocket.dmg * u.bn.atk, u.side);
        w.ev.push({ k: "siege", id: u.id, x: s.x, z: s.z, side: u.side, kind: "at" });
      } else if (w.rng.next() < 0.35) w.ev.push({ k: "mg", id: u.id, x: s.x + w.rand(-2, 2), z: s.z + w.rand(-2, 2) });
    }
  }
}
/** Xe bắn vào công trình: gọi trong lúc xoay tháp (vehicles.ts). */
export function fireAtStruct(w: World, u: Unit): void {
  const s = w.structs[u.siege];
  if (!s || s.hp <= 0) return;
  const tank = u.kind === "tank";
  u.reload = (tank ? UNITS.tank.reload : SIEGE.ifv.reload) * w.rand(LUCK.siege[0], LUCK.siege[1]) * (u.bn.div.sup.ammo <= 0 ? NO_AMMO.car : 1);
  u.shotAt = w.t;
  hurtStruct(w, s, (tank ? SIEGE.tank.dmg : SIEGE.ifv.dmg) * u.bn.atk, u.side);
  w.ev.push({ k: "siege", id: u.id, x: s.x + w.rand(-2, 2), z: s.z + w.rand(-2, 2), side: u.side, kind: tank ? "gun" : "auto" });
}

/** Lô cốt và pháo bờ bắn quân bộ. */
function guns(w: World, s: Struct): void {
  const G = GUNS[s.kind]!;
  s.reload -= 0.5 * (w.abilities?.fire(s.side, s.x, s.z) ?? 1);
  const foe = (1 - s.side) as Side;
  let e: Unit | null = null;
  let m = G.range;
  for (const u of w.near(foe, s.x, s.z, G.range)) {
    if (u.alt > 1 || !w.hostile({ side: s.side as Side, nation: s.nation }, u)) continue;
    const d = len(u.x - s.x, u.z - s.z) * (u.vehicle ? 0.7 : 1);
    if (d < m && w.t - (w.known[s.side as Side].get(u.id)?.t ?? -99) < 6) {
      m = d;
      e = u;
    }
  }
  s.target = e ? e.id : -1;
  // pháo bờ: tàu trong tầm thì bắn tàu trước
  const ship = s.kind === "coast" ? w.navy?.coastTarget(s, STRUCT_GUNS.coast.sea) : null;
  if (ship) {
    s.target = -1;
    const g = headingTo(s, ship);
    s.ta = wrap(s.ta + clamp(wrap(g - s.ta), -GUN_TURN.struct, GUN_TURN.struct));
    if (s.reload > 0 || Math.abs(wrap(g - s.ta)) > 0.1) return;
    s.reload = G.reload;
    w.navy!.coastShot(s, s.side as Side, ship, s.ta);
    w.ev.push({ k: "coastgun", id: s.i, x: s.x, z: s.z, side: s.side as Side, tx: ship.x, tz: ship.z });
    return;
  }
  if (!e) return;
  const g = headingTo(s, e);
  s.ta = wrap(s.ta + clamp(wrap(g - s.ta), -GUN_TURN.struct, GUN_TURN.struct));
  if (s.reload > 0 || Math.abs(wrap(g - s.ta)) > 0.1) return;
  s.reload = G.reload;
  const d = len(e.x - s.x, e.z - s.z);
  if (s.kind === "coast") {
    for (const o of [-1, 1]) {
      const x = clamp(e.x + w.rand(-STRUCT_GUNS.coast.wild, STRUCT_GUNS.coast.wild), 3, w.map.w - 3);
      const z = clamp(e.z + w.rand(-STRUCT_GUNS.coast.wild, STRUCT_GUNS.coast.wild) + o * 2, 3, w.map.h - 3);
      w.rounds.push({ id: ++w.roundId, x, z, x0: s.x, z0: s.z, t: 0, fly: coastFlight(d), kind: "naval", side: s.side as Side, from: -1, load: null });
    }
    w.ev.push({ k: "coastgun", id: s.i, x: s.x, z: s.z, side: s.side as Side, tx: e.x, tz: e.z });
    return;
  }
  const hit = w.rng.next() < (e.vehicle ? STRUCT_GUNS.tower.car : STRUCT_GUNS.tower.man) * (w.night ? STRUCT_GUNS.tower.night : 1) && w.sees(s.x, s.z, 5, e.x, e.z, e.vehicle ? 2 : 1, 14);
  w.ev.push({ k: "towergun", id: s.i, x: s.x, z: s.z, side: s.side as Side, tx: e.x + (hit ? 0 : w.rand(-3, 3)), tz: e.z + (hit ? 0 : w.rand(-3, 3)), ok: hit });
  if (hit) {
    if (e.vehicle) hurtVehicle(w, e, STRUCT_GUNS.tower.dmg, null, "front");
    else explode(w, e.x, e.z, STRUCT_GUNS.tower.r, STRUCT_GUNS.tower.men, null);
  }
}

/** Mỗi nhịp gọi một lần; phần nặng chia theo giây. */
export function tickBases(w: World): void {
  if (w.tick % 10 === 7) siege(w);
  if (w.tick % 5 !== 0) return;
  for (const s of w.structs) {
    if ((w.tick / 5 + s.i) % 2 === 0) {
      // mắt canh
      if (s.side >= 0 && s.hp > 0 && s.built >= 1 && w.t > s.offUntil) {
        const R = STRUCTS[s.kind].sight * w.sightK;
        if (R > 0) for (const e of w.near((1 - s.side) as Side, s.x, s.z, R)) if (w.hostile({ side: s.side as Side, nation: s.nation }, e) && w.sees(s.x, s.z, STRUCTS[s.kind].h + 3, e.x, e.z, e.vehicle ? 2.1 : 1.4, 11)) w.learn(s.side as Side, e);
      }
      // tự sửa khi yên
      if (!s.gone && s.side >= 0 && w.t - s.hitAt > (s.hp <= 0 ? STRUCT_FIX.calmDown : STRUCT_FIX.calm) && s.hp < s.hp0) {
        s.hp = Math.min(s.hp0, s.hp + s.hp0 * STRUCT_FIX.rate * (w.sides[s.side as Side].energy ? STRUCT_FIX.energy : 1));
        if (!s.ok && s.built >= 1 && s.hp > s.hp0 * STRUCT_FIX.back) {
          s.ok = true;
          w.ev.push({ k: "structup", id: s.i, x: s.x, z: s.z, side: s.side as Side, text: s.name });
        }
      }
    }
    // quân đối phương nhìn thấy công trình
    for (const side of [0, 1] as const) {
      if (s.side === side || s.seen[side] >= 0 || (w.tick / 5 + s.i) % 4 !== 0) continue;
      for (const u of w.near(side, s.x, s.z, STRUCT_SEEN * w.sightK)) {
        if (!w.map.clear(u.x, u.z, u.vehicle ? 2.3 : 1.7, s.x, s.z, STRUCTS[s.kind].h + 1, 18)) continue;
        s.seen[side] = w.t;
        w.ev.push({ k: "found", id: s.i, x: s.x, z: s.z, side, kind: s.kind, text: s.name, pri: 4 });
        break;
      }
    }
    if (GUNS[s.kind] && s.side >= 0 && working(w, s)) guns(w, s);
  }
}

/** Nổ trúng công trình. */
export function blastStructs(w: World, x: number, z: number, R: number, men: number, cars: number, by: Side | -1, bomb: number): void {
  if (R < 2) return;
  for (const s of w.structs) {
    if (s.gone || s.hp <= 0) continue;
    const S = STRUCTS[s.kind];
    const dx = Math.max(0, Math.abs(s.x - x) - S.w / 2);
    const dz = Math.max(0, Math.abs(s.z - z) - S.d / 2);
    const d = len(dx, dz);
    if (d > R) continue;
    if (by >= 0 && by === s.side) continue;
    const k = 1 - d / R;
    hurtStruct(w, s, (men * EXPLOSION.struct.men + cars * (bomb === 1 ? EXPLOSION.struct.carsBomb : EXPLOSION.struct.cars)) * k, by);
  }
}
