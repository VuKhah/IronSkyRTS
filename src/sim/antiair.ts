/** SKYGUARD: hai nòng pháo và bốn quả tên lửa trên một xe. Đi cùng sư đoàn, che trời cho sư đoàn. */
import { GUN_TURN } from "../content/weapons";
import { UNITS } from "../content/units";
import { clamp, dsin, wrap } from "./fmath";
import { followPath, settle } from "./vehicles";
import type { Unit } from "./types";
import { DT, type World } from "./world";

export function runAA(w: World, u: Unit): void {
  if (u.path) followPath(w, u, UNITS.aa.speed * w.carK * u.bn.pace);
  else settle(u, u.a);
  if (w.t < u.bn.routed || w.skyFire?.(u)) return;
  // trời yên: bệ súng quay chậm, canh cả vòng
  const g = u.a + dsin(w.t * 0.35 + u.id) * 1.2;
  u.ta = wrap(u.ta + clamp(wrap(g - u.ta), -GUN_TURN.aaIdle * DT, GUN_TURN.aaIdle * DT));
  u.elev += (0.25 - u.elev) * 0.05;
}
