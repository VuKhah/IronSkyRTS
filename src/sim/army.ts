/** VIỆC CỦA CẢ SƯ ĐOÀN: lập mới, tách biệt đội, nhập lại, đổi tướng, vỡ trận, và tướng có đang đánh đúng nếp của mình không. */
import { DIVISIONS } from "../content/divisions";
import { GENERAL_COST, GENERALS, STYLE, SURROUND } from "../content/generals";
import { FROST } from "../content/economy";
import { BREAK, DETACH, PRIZE, RAISE_TIME, SLOTS, SURVIVE, SWAP_CALM } from "../content/rules";
import { UNITS } from "../content/units";
import { word } from "../content/words";
import { centerOf, datan2, dist, wrap } from "./fmath";
import { alive, planHold, tell } from "./general";
import { addDivision } from "./spawn";
import { type Battalion, Division, type Side, type Unit } from "./types";
import type { World } from "./world";

export const slotsUsed = (w: World, side: Side): number =>
  w.divs.filter((d) => d.side === side && !d.dead && d.parent < 0).length + w.air.wings.filter((k) => k.side === side && !k.dead).length + (w.navy?.fleets.filter((f) => f.side === side && !f.dead).length ?? 0) + w.raising.filter((r) => r.side === side).length;

/** Tướng nào của phe này còn rảnh. */
export function freeGenerals(w: World, side: Side): string[] {
  const busy = new Set<string>();
  for (const d of w.divs) if (d.side === side && !d.dead) (busy.add(d.general), busy.add(d.deputy));
  for (const k of w.air.wings) if (k.side === side && !k.dead) busy.add(k.general);
  for (const f of w.navy?.fleets ?? []) if (f.side === side && !f.dead) busy.add(f.general);
  for (const r of w.raising) if (r.side === side) busy.add(r.general);
  return w.sides[side].generals.filter((g) => g === "Duty Officer" || (!busy.has(g) && !w.sides[side].fallen.includes(g)));
}

export function raise(w: World, side: Side, template: string, general: string, prov = -1): string {
  const T = DIVISIONS[template];
  const S = w.sides[side];
  if (!T || !w.rules.raise) return "Màn này không lập thêm sư đoàn được.";
  if (slotsUsed(w, side) >= SLOTS) return `Đã đủ ${SLOTS} suất quân.`;
  if (!freeGenerals(w, side).includes(general)) return "Tướng này đang bận.";
  const G = GENERALS[general];
  const cost = T.cost + (general === "Duty Officer" ? GENERAL_COST.duty : GENERAL_COST.named);
  if (S.money < cost) return `Thiếu quân phí: cần ${cost}.`;
  if (G.branch !== "land") return "Tướng này không chỉ huy quân bộ.";
  const at = w.structs.find((s) => s.side === side && s.kind === "hq" && s.hp > 0);
  if (!at) return "Không còn Tòa Tư Lệnh để lập quân.";
  S.money -= cost;
  S.spent += cost;
  let n = 1;
  while (w.divs.some((d) => d.side === side && d.name === `SĐ${n + side * 100}`) || w.raising.some((r) => r.side === side && r.name === `SĐ${n + side * 100}`)) n++;
  w.raising.push({ side, template, general, name: `SĐ${n + side * 100}`, at: w.t + RAISE_TIME, x: at.x, z: at.z + 20, prov });
  w.news(side, "raise", `SĐ${n + side * 100} đang tập hợp ở Tòa Tư Lệnh, ${RAISE_TIME} giây nữa có mặt.`, 3, at.x, at.z);
  return "";
}
export function tickRaising(w: World): void {
  if (!w.raising.length) return;
  for (const r of w.raising) {
    if (w.t < r.at) continue;
    const p = w.map.snap(0, r.x, r.z, 60);
    const h = w.homes[1 - r.side];
    const L = dist(h, p) || 1;
    const d = addDivision(w, { side: r.side, template: r.template, name: r.name, general: r.general, x: p.x, z: p.z, hx: (h.x - p.x) / L, hz: (h.z - p.z) / L, prov: w.map.provAt(p.x, p.z) === 255 ? -1 : w.map.provAt(p.x, p.z) });
    w.news(r.side, "raised", `${r.name} sẵn sàng. ${r.general} chỉ huy.`, 5, p.x, p.z, d.id);
  }
  w.raising = w.raising.filter((r) => w.t < r.at);
}

const NAME_OF = ["A", "B", "C", "D"];
/** Tách tối đa ba tiểu đoàn thành một biệt đội, có xe chỉ huy riêng. */
export function split(w: World, d: Division, bns: readonly number[]): Division | string {
  if (d.parent >= 0) return "Biệt đội không tách nhỏ thêm được.";
  if (d.dead || d.away) return "Sư đoàn này đang không nhận lệnh được.";
  const L = d.all.filter((b) => bns.includes(b.id) && b.kind !== "hq" && w.alive(b).length > 0);
  for (const b of [...L]) if (b.mate && !L.includes(b.mate) && w.alive(b.mate).length) L.push(b.mate);
  const n = L.filter((b) => !(b.kind === "inf" && b.mate)).length;
  if (!n) return "Chưa chọn tiểu đoàn nào.";
  if (n > DETACH.bns) return `Biệt đội tối đa ${word(DETACH.bns)} tiểu đoàn.`;
  if (d.all.filter((b) => b.kind !== "hq" && !(b.kind === "inf" && b.mate) && w.alive(b).length).length - n < DETACH.left) return "Tách thêm thì sư đoàn chính không còn đủ quân.";
  if (w.divs.filter((q) => q.parent === d.id && !q.dead).length >= DETACH.max) return `Sư đoàn này đã tách ${word(DETACH.max)} biệt đội rồi.`;
  let k = 0;
  while (w.divs.some((q) => q.parent === d.id && !q.dead && q.name === `${d.name}${NAME_OF[k]}`)) k++;
  const c = centerOf(L.flatMap((b) => w.alive(b)));
  const q = new Division(w.divs.length, d.side, d.nation, `${d.name}${NAME_OF[k]}`, "detached", d.general, d.deputy, c.x, c.z);
  q.parent = d.id;
  q.supMax = d.supMax;
  q.sup = { ...d.sup };
  for (const b of L) move(b, d, q);
  q.hqBn = w.addBattalion(q, "hq", "Chỉ huy", c.x, c.z, d.side ? -1 : 1);
  const p = w.map.snap(0, c.x - (d.side ? -12 : 12), c.z);
  q.hq = w.addUnit(q.hqBn, 0, p.x, p.z);
  q.order = { ...d.order, by: "commander" };
  recount(w, q);
  recount(w, d);
  w.divs.push(q);
  planHold(w, q);
  tell(w, d, `Đã tách ${q.name}, ${n} tiểu đoàn.`, 4);
  return q;
}
function move(b: Battalion, from: Division, to: Division): void {
  for (const k of ["a", "b", "inf", "arty", "rk", "aa", "heli"] as const) {
    const i = from[k].indexOf(b);
    if (i >= 0) {
      from[k].splice(i, 1);
      if (k === "a" && to.parent >= 0 && to.a.length > to.b.length && b.kind !== "inf") to.b.push(b);
      else to[k].push(b);
    }
  }
  const j = from.all.indexOf(b);
  if (j >= 0) from.all.splice(j, 1);
  to.all.push(b);
  b.div = to;
}
function recount(w: World, d: Division): void {
  // mũi A không được rỗng khi mũi B còn quân
  if (!d.a.length && d.b.length) d.a.push(d.b.shift()!);
  d.power = d.full = w.power(d.all.flatMap((b) => (b.kind === "tank" || b.kind === "ifv" || b.kind === "inf" ? b.units.filter((u) => u.hp > 0) : [])));
  d.menFull = d.all.reduce((s, b) => s + b.full, 0);
}
export function merge(w: World, q: Division): string {
  const d = w.divs[q.parent];
  if (!d) return "Đây không phải biệt đội.";
  if (d.dead) return "Sư đoàn mẹ không còn.";
  if (dist(q.c, d.c) > DETACH.merge) return `Phải về gần ${d.name} mới nhập lại được.`;
  for (const b of [...q.all]) if (b.kind !== "hq") move(b, q, d);
  retire(q.hq);
  q.dead = true;
  recount(w, d);
  planHold(w, d);
  tell(w, d, `${q.name} đã về lại đội hình.`, 3);
  return "";
}

export function changeGeneral(w: World, d: Division, general: string, deputy?: string): string {
  if (w.t - d.lastHitAt < SWAP_CALM) return "Đang giữa trận, không thay tướng được.";
  if (general !== d.general) {
    if (!freeGenerals(w, d.side).includes(general)) return "Tướng này đang bận.";
    if (GENERALS[general].branch !== "land") return "Tướng này không chỉ huy quân bộ.";
    const cost = general === "Duty Officer" ? GENERAL_COST.duty : GENERAL_COST.named;
    const S = w.sides[d.side];
    if (S.money < cost) return `Thiếu quân phí: cần ${cost}.`;
    S.money -= cost;
    S.spent += cost;
    d.general = general;
    d.leaderAt = w.t;
    d.proposal = null;
  }
  if (deputy !== undefined) d.deputy = deputy;
  planHold(w, d);
  tell(w, d, "Tôi nhận sư đoàn.", 4);
  return "";
}

/** Rời khỏi bàn: không chết, nhưng không còn trên bản đồ nữa. */
export function retire(u: Unit): void {
  u.hp = 0;
  u.gone = true;
  u.act = { k: "dead", t: 0 };
}

/** Vỡ trận: dưới 30% quân thì sư đoàn giải tán. Người còn sống về làm quân bù, hai tướng mất theo, phe kia được thưởng. */
export function breakUp(w: World, d: Division): void {
  if (d.dead) return;
  d.dead = true;
  d.plan = null;
  d.proposal = null;
  const S = w.sides[d.side];
  const foe = w.sides[1 - d.side];
  let cars = 0;
  let men = 0;
  for (const b of d.all)
    for (const u of b.units)
      if (u.hp > 0) {
        u.vehicle ? cars++ : men++;
        retire(u);
      }
  S.cars += Math.floor(cars * SURVIVE.cars);
  S.men += Math.floor(men * SURVIVE.men);
  if (d.template === "raid") {
    foe.money += PRIZE.raid;
    w.news((1 - d.side) as Side, "broke", `Diệt gọn ${d.name.toLowerCase()}.`, 6, d.c.x, d.c.z, d.id);
  } else if (d.parent < 0) {
    // đánh tan một trung đoàn thì thưởng ít hơn đánh tan cả sư đoàn
    const part = Math.min(1, d.menFull / Math.max(1, d.all.reduce((s, b) => s + UNITS[b.kind].size, 0)));
    const prize = Math.round((PRIZE.division * part) / 10) * 10;
    foe.money += prize;
    for (const g of [d.general, d.deputy]) if (g && g !== "Duty Officer" && !S.fallen.includes(g)) S.fallen.push(g);
    w.news(d.side, "broken", `${d.name} vỡ trận. ${d.general === "Duty Officer" ? "Ban chỉ huy" : d.general} không về.`, 9, d.c.x, d.c.z, d.id);
    w.news((1 - d.side) as Side, "broke", `Đánh vỡ một ${part < 0.6 ? "trung đoàn" : "sư đoàn"} địch. Thêm ${prize} quân phí.`, 7, d.c.x, d.c.z, d.id);
  } else w.news(d.side, "broken", `Mất liên lạc với ${d.name}.`, 7, d.c.x, d.c.z, d.id);
  w.ev.push({ k: "broken", id: d.id, side: d.side, x: d.c.x, z: d.c.z });
}

/** Tướng có đang đánh đúng nếp của mình không: 1 đúng, -1 sai, 0 bình thường. Tính mỗi giây. */
export function judgeStyle(w: World, d: Division): void {
  const s = GENERALS[d.general]?.style ?? "none";
  const h = d.plan;
  const set = (v: number, why: string): void => {
    d.style = v;
    d.styleWhy = why;
  };
  set(0, "");
  if (s === "none" || !h || d.parent >= 0) return;
  const cell = w.map.cell(d.c.x, d.c.z);
  const town = w.map.town[cell] > 0;
  const woods = w.map.forest[cell] > 0;
  const attack = !h.hold && h.k !== "regroup" && h.k !== "retreat" && h.k !== "march";
  const fight = w.t - d.lastHitAt < 8;
  const P = w.provs[w.map.provAt(d.c.x, d.c.z)];
  const home = P?.owner === d.side;
  switch (s) {
    case "thrust":
      if (attack && !town && !woods) set(1, "Tiến công trên đất trống");
      else if (h.hold && w.t - h.t0 > STYLE.idle && d.foePower > 4) set(-1, "Đứng yên quá lâu trước mặt địch");
      break;
    case "encircle": {
      if (!attack) break;
      const n = sides(w, d);
      if (n >= 2) set(1, "Địch bị đánh từ hai hướng");
      else if (h.i > 1 && h.k !== "pincer") set(-1, "Chỉ đánh chính diện");
      break;
    }
    case "grind":
      if (!attack) break;
      if (w.t - Math.max(...d.arty.flatMap((b) => b.units.map((u) => u.shotAt)), -99) < STYLE.guns) set(1, "Pháo đang cày trước");
      else if (fight) set(-1, "Xông vào khi pháo chưa bắn");
      break;
    case "lure":
      if (h.sprung || (h.k === "lure" && h.i >= 3)) set(1, "Địch đã vào bẫy");
      else if (attack && h.k !== "lure" && d.tags.has("dug")) set(-1, "Đánh vào chỗ địch cố thủ");
      break;
    case "street":
      if (town || woods) set(1, "Đánh trong phố, trong rừng");
      else if (fight) set(-1, "Đánh trên đất trống");
      break;
    case "umbrella":
      if (w.divs.some((q) => q !== d && q.side === d.side && !q.dead && q.parent !== d.id && dist(q.c, d.c) < STYLE.ally)) set(1, "Có bạn đứng cạnh");
      else if (attack) set(-1, "Đánh một mình");
      break;
    case "pillar":
      if (home && h.hold && w.works.some((c) => c.side === d.side && c.p >= 1 && dist(c, d.c) < STYLE.works)) set(1, "Giữ chỗ đã đào công sự");
      else if (attack && P && P.owner !== d.side && P.owner >= 0) set(-1, "Tấn công đất địch");
      break;
    case "supply":
      if (d.feeder >= 0) set(1, "Tuyến tiếp tế thông");
      else set(-1, "Tuyến tiếp tế bị cắt");
      break;
    case "bridgehead":
      if (d.landedAt < 0) break;
      if (w.t - d.landedAt < STYLE.landed || d.feeder >= 0) set(1, "Vừa đổ bộ, hoặc đã nối tuyến");
      else set(-1, `Quá ${STYLE.landed} giây chưa nối được tuyến`);
      break;
    case "blizzard":
      if (w.sky.wave === "snow" || w.sky.wave === "blizzard") set(1, "Đang có tuyết");
      else if (w.sky.wave === "heat") set(-1, "Nắng nóng");
      break;
    default:
  }
}
/** Địch trước mặt đang bị đánh từ mấy hướng cách nhau trên 60 độ. */
function sides(w: World, d: Division): number {
  const P = d.plan!.P;
  const A: number[] = [];
  for (const q of w.divs) {
    if (q.side !== d.side || q.dead || dist(q.c, P) > SURROUND.r) continue;
    for (const L of [q.a, q.b, q.inf])
      for (const b of alive(w, L)) {
        if (w.t - b.hotAt > SURROUND.hot && !b.units.some((u) => w.t - u.shotAt < SURROUND.shot)) continue;
        const a = datan2(b.c.x - P.x, b.c.z - P.z);
        if (A.every((v) => Math.abs(wrap(v - a)) > SURROUND.angle)) A.push(a);
      }
  }
  return A.length;
}

/** Mỗi giây: vỡ trận, đói rét, biệt đội mất mẹ. */
export function tickArmy(w: World): void {
  for (const d of w.divs) {
    if (d.dead || d.away) continue;
    judgeStyle(w, d);
    if (d.strength < (d.parent >= 0 ? BREAK.detached : BREAK.division) && d.menNow < d.menFull * BREAK.men && w.t > 5) {
      breakUp(w, d);
      continue;
    }
    // mùa đông mà cạn dầu hay lương: mất quân dần
    if (w.sky.winter && (d.sup.food <= 0 || d.sup.fuel <= 0) && w.tick % ((w.sky.season === "bitter" ? FROST.everyBitter : FROST.every) * 10) === 0) {
      const L = d.all.flatMap((b) => (b.kind === (d.sup.food <= 0 ? "inf" : "ifv") ? b.units.filter((u) => u.up) : []));
      const u = L.length ? L[Math.floor(w.rng.next() * L.length)] : null;
      if (u) {
        u.hp = u.vehicle ? u.hp - FROST.car : 0;
        if (u.hp <= 0) {
          if (u.vehicle) w.wrecks.push(u);
          else u.act = { k: "dead", t: 0 };
          w.lost[u.side] += UNITS[u.kind].worth;
          w.ev.push({ k: "frozen", id: u.id, x: u.x, z: u.z, side: u.side });
        }
      }
    }
  }
  tickRaising(w);
}
