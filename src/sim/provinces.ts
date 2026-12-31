/** TỈNH: chiếm, đổi chủ, điểm, quân phí, và ba đường thắng. Mỗi tỉnh có đúng một điểm chiếm. */
import { takeStructs } from "./bases";
import { len } from "./fmath";
import type { Province, Side } from "./types";
import type { World } from "./world";

/** Đất trống cần 1 tiểu đoàn, đất có chủ cần 3; đứng đủ 20 giây. Căn cứ thì cần có bộ binh và 30 giây. */
export const TAKE_TIME = 20;
export const BASE_TIME = 30;
export const NEED_ENEMY = 3;
/** giữ hai phần ba số điểm (hoặc mọi cảng) bao lâu thì thắng */
export const LEAD_TIME = 60;
export const PORT_TIME = 45;

export interface Presence {
  n: number;
  men: boolean;
}
/** Bao nhiêu tiểu đoàn của một phe đang đứng ở điểm chiếm. Còn trên một phần tư quân, không đang tan hàng thì mới tính. */
export function presence(w: World, P: Province, side: Side): Presence {
  let n = 0;
  let men = false;
  for (const b of w.bns) {
    if (b.side !== side || b.div.away || b.div.dead || w.t < b.routed || (b.kind !== "tank" && b.kind !== "ifv" && b.kind !== "inf") || w.peace.has(b.nation)) continue;
    if (len(b.c.x - P.x, b.c.z - P.z) > P.r + 26) continue;
    let up = 0;
    let k = 0;
    for (const u of b.units)
      if (u.up) {
        up++;
        if (len(u.x - P.x, u.z - P.z) < P.r) k++;
      }
    if (up <= b.full * 0.25 || k * 3 < up) continue;
    if (b.kind === "inf") men = true;
    // lính cơ giới đi cùng xe thì tính chung một tiểu đoàn
    if (b.kind === "inf" && b.mate && b.mate.units.some((u) => u.up)) continue;
    n++;
  }
  return { n, men };
}

/** Vùng đang cháy, và đất của nước đứng ngoài, thì không tính điểm cho ai. */
const fighting = (w: World, P: Province): boolean => w.t < P.burnUntil || (P.owner >= 0 && w.peace.has(P.nation));
export const scoreOf = (w: World, side: Side): number => w.provs.reduce((s, p) => s + (p.owner === side && !fighting(w, p) ? p.value : 0), 0);
export const scoreTotal = (w: World): number => w.provs.reduce((s, p) => s + (fighting(w, p) ? 0 : p.value), 0);
export const scoreNeed = (w: World): number => Math.ceil((scoreTotal(w) * 2) / 3 - 1e-9);

export function setOwner(w: World, P: Province, side: Side, nation: number = side): void {
  const was = P.owner;
  P.owner = side;
  P.nation = nation;
  P.taker = -1;
  P.hold = 0;
  P.takenAt = w.t;
  takeStructs(w, P.id, side, nation);
  w.ev.push({ k: "prov", id: P.id, side, x: P.x, z: P.z, text: P.name });
  const S = w.sides[side];
  if (!S.scale["took" + P.id]) {
    S.scale["took" + P.id] = 1;
    S.rep = Math.min(100, S.rep + (S.rep < 0 ? 0 : 2));
  }
  w.news(side, "take", `Đã chiếm ${P.name}.`, 6, P.x, P.z, P.id);
  if (was >= 0) w.news((1 - side) as Side, "lost", `Mất ${P.name}!`, 8, P.x, P.z, P.id);
}

export function tickProvinces(w: World): void {
  w.watch = w.provs.filter((p) => p.owner >= 0).map((p) => ({ x: p.x, z: p.z, side: p.owner as Side, r: p.r }));
  for (const P of w.provs) {
    if (w.peace.has(P.nation) && P.owner >= 0) continue;
    const A = [presence(w, P, 0), presence(w, P, 1)] as const;
    if (A[0].n && A[1].n) {
      P.foughtAt = w.t;
      continue;
    }
    const base = P.kind === "base" && P.owner >= 0;
    const need = P.owner < 0 ? 1 : NEED_ENEMY;
    const side = ([0, 1] as const).find((s) => P.owner !== s && A[s].n >= need && (!base || (A[s].men && w.rules.hq)));
    if (side === undefined) {
      P.hold = Math.max(0, P.hold - 1);
      if (!P.hold) P.taker = -1;
      continue;
    }
    if (P.taker !== side) {
      P.taker = side;
      P.hold = 0;
      if (P.owner >= 0) w.news(P.owner as Side, "taking", `${P.name} đang bị chiếm!`, 7, P.x, P.z, P.id);
    }
    P.hold++;
    if (P.hold >= (base ? (w.t < P.burnUntil ? 15 : BASE_TIME) : TAKE_TIME)) {
      setOwner(w, P, side);
      if (base && w.rules.hq && !w.over) w.over = { winner: side, why: "Chiếm Tòa Tư Lệnh", at: w.t };
    }
  }
  if (w.rules.income) income(w);
  if (!w.over) judge(w);
}

export const REP_BANDS = [
  { from: 80, name: "Đồng minh", aid: 1.15 },
  { from: 60, name: "Phát triển", aid: 1.07 },
  { from: 40, name: "Trung lập", aid: 1 },
  { from: 20, name: "Kẻ ác", aid: 0.78 },
  { from: 0, name: "Độc tài", aid: 0.45 },
  { from: -99, name: "Không thể tha thứ", aid: 0 }
] as const;
export const repBand = (rep: number): (typeof REP_BANDS)[number] => REP_BANDS.find((b) => rep >= b.from) ?? REP_BANDS[5];

/** Quân phí: viện trợ nền 200 mỗi phút, cộng chút ít cho cảng, sân bay, tài nguyên, thành phố còn nguyên. */
function income(w: World): void {
  for (const s of [0, 1] as const) {
    const S = w.sides[s];
    let v = 200 * (S.scale.aid ?? 1);
    for (const p of w.provs) if (p.owner === s && p.kind !== "wild" && p.kind !== "base" && w.t > p.hurtUntil && w.t > p.burnUntil) v += p.kind === "city" ? 10 : 20;
    for (const q of w.structs) if (q.side === s && q.ok && q.kind === "airbase") v += 10;
    S.income = v * repBand(S.rep).aid;
    S.money += S.income / 60;
    // không vi phạm gì thì danh tiếng nhích lên rất chậm
    if (S.rep >= 0 && S.rep < 60 && w.tick % 900 === 0) S.rep += 1;
  }
}

function judge(w: World): void {
  if (w.rules.points) {
    const need = scoreNeed(w);
    const side = ([0, 1] as const).find((s) => scoreOf(w, s) >= need);
    if (side === undefined) w.lead = null;
    else if (!w.lead || w.lead.side !== side) {
      w.lead = { side, since: w.t };
      w.news(side, "lead", `Ta giữ đủ hai phần ba số điểm. Giữ thêm ${LEAD_TIME} giây là thắng.`, 8);
      w.news((1 - side) as Side, "lead", `Địch giữ đủ hai phần ba số điểm! Còn ${LEAD_TIME} giây để lấy lại một vùng.`, 9);
    } else if (w.t - w.lead.since >= LEAD_TIME) w.over = { winner: side, why: "Giữ hai phần ba số điểm", at: w.t };
  }
  if (w.rules.ports && !w.over) {
    const ports = w.provs.filter((p) => p.kind === "port");
    const o = ports[0]?.owner;
    if (ports.length < 2 || o === undefined || o < 0 || ports.some((p) => p.owner !== o)) w.portLead = null;
    else if (!w.portLead || w.portLead.side !== o) {
      w.portLead = { side: o as Side, since: w.t };
      w.news(o as Side, "lead", `Ta giữ mọi cảng. Giữ thêm ${PORT_TIME} giây là thắng.`, 8);
      w.news((1 - o) as Side, "lead", `Địch giữ mọi cảng! Còn ${PORT_TIME} giây.`, 9);
    } else if (w.t - w.portLead.since >= PORT_TIME) w.over = { winner: o as Side, why: "Giữ mọi cảng", at: w.t };
  }
  if (w.t > 35 * 60 && !w.over && (w.rules.points || w.rules.hq)) {
    const a = scoreOf(w, 0);
    const b = scoreOf(w, 1);
    w.over = { winner: a === b ? -1 : a > b ? 0 : 1, why: "Hết giờ, tính theo điểm", at: w.t };
  }
}

/** Phần nhà quanh trung tâm một vùng đã sập, 0..1. */
export function hurtOf(w: World, P: Province, r = 48): number {
  let n = 0;
  let down = 0;
  for (const p of w.map.props) {
    if (p.kind !== "house" || Math.abs(p.x - P.x) > r || Math.abs(p.z - P.z) > r) continue;
    n++;
    if (p.down) down++;
  }
  return n ? down / n : 0;
}
