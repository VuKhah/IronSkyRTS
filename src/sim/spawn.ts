/** Dựng một sư đoàn theo mẫu, xếp quanh một điểm, mặt quay về hướng (hx, hz). */
import { DIVISIONS } from "../content/divisions";
import { DIV_SUPPLY } from "../content/economy";
import { UNITS, type UnitKind } from "../content/units";
import { clamp } from "./fmath";
import { planHold } from "./general";
import { type Battalion, Division, type Nation, type Side } from "./types";
import type { World } from "./world";

export interface DivisionSetup {
  side: Side;
  nation?: Nation;
  template: string;
  name: string;
  general: string;
  deputy?: string;
  x: number;
  z: number;
  hx?: number;
  hz?: number;
  prov?: number;
  /** đơn vị này đủ quân thì cỡ bao nhiêu so với mẫu: trung đoàn khoảng 0,4. Bù quân cũng chỉ bù tới mức đó */
  size?: number;
  /** phần quân có mặt lúc đầu, 0..1; phần thiếu sẽ được bù dần */
  strength?: number;
  tags?: string[];
}

const NAMES: Partial<Record<UnitKind, string>> = { tank: "Thép", ifv: "Cơ giới", inf: "Bộ binh", arty: "Pháo", rocket: "Rocket", aa: "Phòng không", heli: "Trực thăng", hq: "Chỉ huy" };

export function addDivision(w: World, o: DivisionSetup): Division {
  const T = DIVISIONS[o.template];
  const side = o.side;
  const hx = o.hx ?? (side ? -1 : 1);
  const hz = o.hz ?? 0;
  const d = new Division(w.divs.length, side, o.nation ?? (side as Nation), o.name, o.template, o.general, o.deputy ?? "", o.x, o.z);
  const count: Record<string, number> = {};
  const make = (kind: UnitKind, back: number, off: number, only = false): Battalion => {
    const n = (count[kind] = (count[kind] ?? 0) + 1);
    const x = clamp(o.x - hx * back - hz * off, 10, w.map.w - 10);
    const z = clamp(o.z - hz * back + hx * off, 10, w.map.h - 10);
    const p = w.map.snap(kind === "inf" ? 1 : 0, x, z);
    const b = w.addBattalion(d, kind, only ? NAMES[kind]! : `${NAMES[kind]} ${n}`, p.x, p.z, hx, Math.max(1, Math.round(UNITS[kind].size * (o.size ?? 1))));
    b.task.hz = hz;
    const full = Math.max(1, Math.round(b.full * (o.strength ?? 1)));
    for (let i = 0; i < full; i++) {
      if (kind === "inf") w.addUnit(b, i, p.x - hx * (i % 3) * 1.6 - hz * (Math.floor(i / 3) * 1.6 - 2.4), p.z - hz * (i % 3) * 1.6 + hx * (Math.floor(i / 3) * 1.6 - 2.4));
      else w.addUnit(b, i, p.x - hz * (i - (full - 1) / 2) * 8, p.z + hx * (i - (full - 1) / 2) * 8);
    }
    return b;
  };
  const wing = (L: UnitKind[], off: number): Battalion[] =>
    L.map((k, i) => {
      const b = make(k, 6 + i * 14, off + (i % 2 ? 5 : 0));
      if (k === "ifv") {
        const m = make("inf", 12 + i * 14, off + (i % 2 ? 5 : 0) + 6);
        m.mate = b;
        b.mate = m;
        (m as { name: string }).name = `Lính ${b.name.toLowerCase()}`;
      }
      return b;
    });
  d.a = wing(T.a, 16);
  d.b = wing(T.b, -16);
  for (let i = 0; i < T.inf; i++) d.inf.push(make("inf", 4 + i * 8, 0));
  for (let i = 0; i < T.arty; i++) d.arty.push(make("arty", 46, i * 24 - (T.arty - 1) * 12));
  for (let i = 0; i < T.rocket; i++) d.rk.push(make("rocket", 54, 20, true));
  for (let i = 0; i < T.aa; i++) d.aa.push(make("aa", 22, 2, T.aa === 1));
  for (let i = 0; i < T.heli; i++) d.heli.push(make("heli", 60, -18, true));
  d.hqBn = make("hq", 32, 6, true);
  d.hq = d.hqBn.units[0];
  for (const t of o.tags ?? []) d.tags.add(t);
  d.power = d.full = w.power(d.all.flatMap((b) => (b.kind === "tank" || b.kind === "ifv" || b.kind === "inf" ? b.units : [])));
  d.menFull = d.all.reduce((s, b) => s + b.units.length, 0);
  if (d.general === "Quartermaster" || d.deputy === "Quartermaster") d.supMax = DIV_SUPPLY.quartermaster;
  d.sup = { fuel: d.supMax, ammo: d.supMax, missile: d.supMax, food: d.supMax };
  d.order = { k: "hold", prov: o.prov ?? -1, x: o.x, z: o.z, t: w.t, by: "commander" };
  w.divs.push(d);
  planHold(w, d);
  return d;
}
