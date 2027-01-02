/** Đồ nghề chung để viết một màn: kiểu dữ liệu của màn, và vài hàm hỏi thế giới cho câu lệnh kịch bản đọc như lời kể. */
import type { StructKind } from "../../sim/mapdef";
import type { GameSetup, SideSetup } from "../../sim/game";
import type { Outcome } from "../../sim/script";
import type { Struct } from "../../sim/bases";
import type { Pt } from "../../sim/mapdef";
import { type Convoy, Way } from "../../sim/supply";
import type { ConvoyKind } from "../economy";
import type { Division, Province, Season, Side } from "../../sim/types";
import type { World } from "../../sim/world";
import type { AbilityId } from "../abilities";
import { orderAttack, orderHold } from "../../sim/general";
import { addDivision } from "../../sim/spawn";

/** Ai nói, nói gì. */
export type Talk = [who: string, text: string];
/** Những gì một màn cần biết về các màn trước. */
export interface Ctx {
  /** quyết định và việc đã xảy ra ở các màn trước */
  memory: Record<string, number>;
  /** tướng đã mở */
  generals: string[];
  /** đã thua màn này mấy lần liền */
  fails: number;
  seed: number;
}
export interface Mission {
  id: string;
  n: number;
  chapter: 1 | 2 | 3;
  title: string;
  /** tháng, viết như ghi trên bìa hồ sơ */
  month: string;
  season: Season;
  /** ghim trên bản đồ Biển Thiếc (1000 x 640) */
  pin: Pt;
  /** một câu trên bìa hồ sơ */
  gist: string;
  brief(c: Ctx): Talk[];
  tasks: { text: string; main: boolean }[];
  force: string;
  /** Lam nói hẳn một cách đánh, sau khi thua hai lần */
  hint: string;
  /** thắng thì mở thêm */
  unlock: string[];
  /** một dòng về thứ vừa mở, in ở bảng kết trận */
  gift?: string;
  setup(c: Ctx): GameSetup;
  /** lời ở bảng kết trận */
  end(o: Outcome): Talk[];
  /** cách đánh mẫu, để máy tự kiểm là màn thắng được. Chỉ dùng trong kiểm thử và khi xem thử. */
  play?(w: World, order: (o: import("../../sim/orders").Order) => void): void;
}

export const st = (w: World, id: string): Struct => {
  const s = w.structs.find((q) => q.sid === id);
  if (!s) throw new Error(`không có công trình "${id}"`);
  return s;
};
export const pv = (w: World, id: string): Province => {
  const i = w.map.def.provinces.findIndex((p) => p.id === id);
  if (i < 0) throw new Error(`không có vùng "${id}"`);
  return w.provs[i];
};
/** Công trình của địch đã bị phá, hay đã về tay ta. */
export const down = (w: World, id: string, side: Side = 0): boolean => {
  const s = st(w, id);
  return s.hp <= 0 || s.gone || s.side === side;
};
export const far = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2);
export const mine = (w: World, side: Side = 0): Division[] => w.divs.filter((d) => d.side === side && !d.dead && d.parent < 0);
/** Có bao nhiêu tiểu đoàn của một phe quanh một chỗ. */
export const around = (w: World, side: Side, q: { x: number; z: number }, r: number): number => {
  let n = 0;
  for (const b of w.bns) if (b.side === side && b.kind !== "hq" && !(b.kind === "inf" && b.mate) && w.alive(b).length && far(b.c, q) < r) n++;
  return n;
};
/** Một chuyến tàu, đoàn xe của kịch bản: chạy hết đường thì biến mất. */
export const sail = (w: World, side: Side, nation: number, kind: ConvoyKind, pts: Pt[]): Convoy => w.supply.spawn({ side, nation, kind, way: new Way(pts) });
/** Kịch bản tự điều một sư đoàn địch: Tư lệnh máy không đụng vào nữa cho tới khi được trả lại. */
export const drive = (w: World, d: Division, k: "attack" | "hold", prov: string | number, night = false): void => {
  const P = typeof prov === "string" ? pv(w, prov) : w.provs[prov];
  w.brains[d.side]?.hands.add(d.id);
  if (k === "attack" && P.owner !== d.side) orderAttack(w, d, P.id, { night });
  else orderHold(w, d, P.id);
};
export const release = (w: World, d: Division): void => void w.brains[d.side]?.hands.delete(d.id);
/** Khóa bớt để người chơi không phải học mọi thứ một lúc. Thứ bị khóa thì ẩn hẳn. */
export const only = (w: World, o: { build?: StructKind[]; recon?: string[]; ability?: AbilityId[] }): void => {
  if (o.ability) for (const k of [...w.abilities.allowed]) if (!o.ability.includes(k)) w.abilities.allowed.delete(k);
  if (o.build) for (const k of ["depot", "station", "radar", "sam", "flak", "tower", "coast", "arsenal", "recon", "tech", "energy", "airbase", "decoy", "fuel"] as StructKind[]) if (!o.build.includes(k)) w.noBuild.add(k);
  if (o.recon) for (const k of ["scan", "team", "sweep", "spy", "counter", "sat"]) if (!o.recon.includes(k)) w.noRecon.add(k);
};
/** Một tốp đặc công địch đi đêm tới cầu: tới nơi mà không ai cản trong tám giây thì cầu sập. */
export const raidBridge = (w: World, o: { name: string; x: number; z: number; bridge: string; at: Pt; size?: number }): Division => {
  const d = addDivision(w, { side: 1, template: "raid", size: o.size ?? 1, name: o.name, general: "Duty Officer", x: o.x, z: o.z });
  w.brains[1]?.hands.add(d.id);
  orderHold(w, d, -1, { at: { x: o.at[0], z: o.at[1] } });
  const b = w.map.bridges.find((q) => q.id === o.bridge)!;
  const men = (): number => d.all.reduce((s, q) => s + (q.kind === "inf" ? w.alive(q).filter((u) => far(u, b) < 27).length : 0), 0);
  w.script!.when(() => b.ok && men() >= 3, () => {
    for (let i = -1; i < 2; i++) w.ev.push({ k: "boom", x: b.x + b.hx * i * 5, z: b.z + b.hz * i * 5, n: 3, kind: "bomb" });
    w.supply.hurtBridge(b.i, 999);
  }, 8);
  return d;
};
export const foeSide = (o: Partial<SideSetup> = {}): SideSetup => ({ money: 300, generals: ["Grinder", "Pincer", "Old Fox", "Bulwark", "Alley Cat", "Kestrel", "Canopy"], ...o });
