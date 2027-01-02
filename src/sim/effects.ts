/** Gom mọi hiệu ứng đang tác động lên một tiểu đoàn, mỗi giây một lần. */
import { BURN_R, type Effect, type EffectId, EFFECTS, FX_SCALE, FX_SHARE, FX_TIME, GROUP_FX, type GroupFx, LIMIT, MORALE } from "../content/effects";
import { GENERALS, type GeneralSpec, type Skill } from "../content/generals";
import { REP } from "../content/rules";
import type { Tag } from "../content/tags";
import { type UnitKind, UNITS } from "../content/units";
import { clamp, dist } from "./fmath";
import type { Battalion } from "./types";
import type { World } from "./world";

const SKILL_OF: Record<UnitKind, Skill> = { tank: "armor", ifv: "armor", inf: "infantry", arty: "arty", rocket: "arty", aa: "aa", hq: "armor", heli: "ground" };

/** Giáp của nhóm cho thứ không thuộc tiểu đoàn nào: nhân vào sát thương phải chịu. */
export function shield(tags: readonly Tag[], still = false): number {
  let g = 1;
  for (const t of tags) {
    const e: GroupFx | undefined = GROUP_FX[t];
    if (e && (!e.still || still)) g += e.guard ?? 0;
  }
  return clamp(g, LIMIT.guard[0], LIMIT.guard[1]);
}

export function weigh(w: World, b: Battalion): void {
  let n = 0;
  let hp = 0;
  let town = 0;
  let woods = 0;
  let swamp = 0;
  let dug = 0;
  let wade: 0 | 1 | 2 = 0;
  const car = b.kind !== "inf";
  for (const u of b.units) {
    if (u.hp <= 0) continue;
    n++;
    hp += u.hp / u.hp0;
    const k = w.map.cell(u.x, u.z);
    if (w.map.town[k]) town++;
    if (w.map.forest[k]) woods++;
    if (w.map.swamp[k]) swamp++;
    if (u.cover?.work !== undefined || (u.berm !== null && u.berm >= 0)) dug++;
    if (w.map.water[k] === 2 && !w.map.onBridge(u.x, u.z)) wade = Math.max(wade, w.map.nearBridge(u.x, u.z) ? 1 : 2) as 0 | 1 | 2;
  }
  b.strength = hp / b.full;
  if (!n) return;
  const d = b.div;
  const S = w.sides[b.side];
  const T = w.sky;
  const G = GENERALS[d.general];
  const H = GENERALS[d.deputy] as GeneralSpec | undefined;
  let atk = 0;
  let guard = 0;
  let pace = 0;
  let calm = 0;
  const why: [string, number][] = [];
  const winterMan = G?.good === "winter" || H?.good === "winter";
  const grit = G?.good === "grit" || H?.good === "grit";
  const add = (e: Effect, m: number): void => {
    const a = (e.atk ?? 0) * m;
    const g = (e.guard ?? 0) * m;
    const p = (e.pace ?? 0) * m;
    atk += a;
    guard += g;
    pace += p;
    calm += (e.calm ?? 0) * m;
    const v = a || -g || p || (e.calm ?? 0) * 0.1;
    if (Math.abs(v) > 0.005) why.push([e.name, Math.round(v * 100)]);
  };
  const on = (id: EffectId, k = 1): void => {
    const e: Effect = EFFECTS[id];
    let m = k * (S.scale[id] ?? 1);
    if (winterMan && e.tag === "mùa đông") m *= FX_SCALE.winterMan;
    if (grit && (id === "noAmmo" || id === "noFuel")) m *= FX_SCALE.grit;
    if (S.energy && id === "noFuel") m *= FX_SCALE.energy;
    add(e, m);
  };
  // nhóm quân
  const still = b.units.every((u) => u.hp <= 0 || (!u.path && Math.abs(u.v) < 0.5));
  for (const t of UNITS[b.kind].tags) {
    const e: GroupFx | undefined = GROUP_FX[t];
    if (e && (!e.still || still)) add(e, 1);
  }
  // gói và tướng
  if (S.pack === "mech") on("packMech");
  if (S.pack === "landing") on("packLanding");
  if (S.pack === "garrison" && w.provs[w.map.provAt(b.c.x, b.c.z)]?.owner === b.side) on("packGarrison");
  const skill = SKILL_OF[b.kind];
  const has = (k: Skill): number => (G?.good === k || H?.good === k ? 1 : 0) - (G?.bad === k || H?.bad === k ? 1 : 0);
  const s = has(skill) + (w.t - d.landedAt < FX_TIME.landed ? has("landing") : 0);
  if (d.parent >= 0) on("detached");
  else if (s > 0) on("good");
  else if (s < 0) on("bad");
  if (d.style > 0) on("styleOn");
  else if (d.style < 0) on("styleOff");
  if (w.t - d.headDeadAt < FX_TIME.headless) on("headless");
  if (w.t - d.leaderAt < FX_TIME.newLeader) on("newLeader");
  // nơi đứng
  if (town > n / FX_SHARE.place) on(car ? "carTown" : "infTown");
  else if (woods > n / FX_SHARE.place) on(car ? "carWoods" : "infWoods");
  if (swamp > n / FX_SHARE.place) on("swamp");
  if (dug > n / FX_SHARE.trench) on("trench");
  if (wade) b.wadedAt = w.t;
  b.wading = wade;
  if (wade === 1) on("ferry");
  else if (wade === 2) on("raft");
  else if (w.t - b.wadedAt < FX_TIME.scattered) on("scattered");
  const P = w.provs[w.map.provAt(b.c.x, b.c.z)];
  if (P && P.burnUntil > w.t && dist(P, b.c) < BURN_R) on("burning");
  // trời
  if (T.night) on(car ? "night" : "nightInf");
  if (T.wave === "rain") on("rain", car ? 1 : FX_SCALE.infRain);
  else if (T.wave === "storm") on("storm", car ? 1 : FX_SCALE.infStorm);
  else if (T.wave === "heat" && !woods && !town) on("heat");
  else if (T.wave === "snow") on("snow", car ? 1 : FX_SCALE.infSnow);
  else if (T.wave === "blizzard") on("blizzard");
  if (T.winter) {
    on("cold", T.season === "bitter" ? FX_SCALE.bitter : 1);
    if (d.sup.fuel <= 0) on("coldNoFuel");
    if (d.sup.food <= 0) on("coldNoFood");
  }
  // đồ dùng
  if (d.sup.ammo <= 0) on("noAmmo");
  if (d.sup.fuel <= 0 && car) on("noFuel");
  if (d.sup.food <= 0) on("noFood");
  else on("fed");
  // tinh thần
  if (b.routed > w.t) on("rout");
  else if (b.morale < MORALE.waver) on("waver");
  else if (b.morale < MORALE.shaky) on("shaky");
  if (b.task.stand) on("lastStand");
  if (w.t < b.shakenUntil) on("shaken");
  if (w.t < b.exposedUntil) on("exposed");
  // chính trị
  if (S.justiceUntil > w.t) on("justice");
  if (S.rep < 0) on("outcast");
  else if (S.rep < REP.tyrant) on("tyrant");
  if (S.skyUntil > w.t) on("skyOurs");

  b.atk = 1 + clamp(atk, LIMIT.atk[0], S.rep < 0 ? LIMIT.outcast : LIMIT.atk[1]);
  b.guard = clamp(1 + guard, LIMIT.guard[0], LIMIT.guard[1]);
  b.pace = clamp(1 + pace, LIMIT.pace[0], LIMIT.pace[1]);
  b.notes = why.sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 8);
  // tinh thần hồi khi yên, tụt khi bạn bên cạnh bỏ chạy
  let hitAt = -99;
  for (const u of b.units) if (u.hitAt > hitAt) hitAt = u.hitAt;
  const top = d.sup.food <= 0 ? MORALE.hungry : 100;
  if (w.t - hitAt > MORALE.healAfter && b.routed < w.t) b.morale += MORALE.heal + Math.max(0, calm);
  if (calm < 0) b.morale += b.morale > MORALE.floor ? calm : 0;
  b.morale = clamp(b.morale, b.task.stand ? 1 : 0, Math.max(top, 1));
}
