/** HỢP LỆNH: mọi thứ làm đổi thế giới đều đi qua đây, của người chơi hay của máy. Trả về lý do nếu không làm được, rỗng là đã nhận. */
import type { AbilityId } from "../content/abilities";
import { DIVISIONS } from "../content/divisions";
import { ATTACK_MIN, type Treaty } from "../content/rules";
import { BUILD, STRUCTS } from "../content/structures";
import { pct } from "../content/words";
import { changeGeneral, merge, raise, split } from "./army";
import { addStruct } from "./bases";
import { dist, len } from "./fmath";
import { orderAttack, orderHold, orderRetreat } from "./general";
import type { Pt, StructKind } from "./mapdef";
import type { Division, Side } from "./types";
import type { World } from "./world";

export type Order =
  | { k: "attack"; d: number; prov: number; night?: boolean }
  | { k: "hold"; d: number; prov: number; stand?: boolean }
  | { k: "point"; d: number; x: number; z: number }
  | { k: "retreat"; d: number; prov: number }
  | { k: "split"; d: number; bns: number[]; x?: number; z?: number; prov?: number }
  | { k: "merge"; d: number }
  | { k: "general"; d: number; general: string; deputy?: string }
  | { k: "raise"; template: string; general: string; prov?: number }
  | { k: "sign"; id: number }
  | { k: "drop"; id: number }
  | { k: "scan" | "sweep" | "team" | "sat"; x: number; z: number }
  | { k: "scout"; id: number; act: "go" | "mine"; x?: number; z?: number }
  | { k: "spy" }
  | { k: "counter"; prov: number }
  | { k: "strike"; wing: number; x: number; z: number; struct?: number; bridge?: number; ship?: number; force?: boolean; hand?: boolean; n?: number; team?: number[]; path?: Pt[] }
  | { k: "recall"; wing: number; team?: number[] }
  | { k: "look"; wing: number; x: number; z: number; team?: number[]; path?: Pt[] }
  | { k: "cap"; wing: number; x: number; z: number; team?: number[] }
  | { k: "launcher" }
  | { k: "orbital"; id: number; act: "fire" | "move" | "stop"; x: number; z: number; struct?: number; ship?: number; bridge?: number }
  | { k: "build"; kind: StructKind; x: number; z: number }
  | { k: "ability"; id: AbilityId; x?: number; z?: number }
  | { k: "gift"; nation: number }
  | { k: "treaty"; nation: number; t: Treaty }
  | { k: "reply"; id: number; yes: boolean }
  | { k: "nuke"; x: number; z: number; sub?: number }
  | { k: "fleet"; f: number; act: "go" | "attack" | "guard" | "port" | "netAir" | "hunt" | "fire"; x: number; z: number; ship?: number }
  | { k: "ship"; id: number; act: string; x?: number; z?: number; ship?: number }
  | { k: "land"; d: number; x: number; z: number }
  | { k: "pick"; id: string; n: number };

/** Sư đoàn này có nhận lệnh được không; và có đánh được không. */
export function whyNot(w: World, d: Division | undefined, side: Side, attack: boolean): string {
  if (!d || d.side !== side) return "Không phải quân của ta.";
  if (d.dead) return `${d.name} không còn.`;
  if (d.away) return `${d.name} đang trên đường, chưa nhận lệnh được.`;
  if (!attack) return "";
  if (d.strength < ATTACK_MIN && d.parent < 0) return `${d.name} còn dưới ${pct(ATTACK_MIN)} quân, phải bù quân trước đã.`;
  if (d.sup.fuel <= 0 && d.all.some((b) => b.kind === "tank" || b.kind === "ifv")) return `${d.name} hết dầu, không tấn công được.`;
  if (w.sky.winter && d.sup.food <= 0) return `${d.name} hết lương giữa mùa đông, không tấn công được.`;
  return "";
}

/** Luật đất xây: công trình chỉ trên đất của ta, không sát địch, không đè lên nhà, nước, đường ray. */
export function whyNotBuild(w: World, side: Side, kind: StructKind, x: number, z: number): string {
  const S = STRUCTS[kind];
  if (!w.rules.build || S.cost === undefined || w.noBuild.has(kind)) return "Màn này không xây được thứ đó.";
  if (!w.map.inside(x, z, 10)) return "Ngoài rìa bản đồ.";
  const P = w.provs[w.map.provAt(x, z)];
  if (S.home && P?.owner !== side) return "Chỉ xây được trên đất của ta.";
  if (P && w.peace.has(P.nation) && P.owner >= 0) return "Đây là đất nước khác.";
  if (kind === "station" && !(w.map.def.rails ?? []).some((p) => near(p, x, z) < BUILD.rail)) return "Ga phải nằm sát đường ray.";
  if (kind === "coast" && !shore(w, x, z)) return "Pháo bờ phải ở gần biển.";
  if ((kind === "tech" || kind === "energy" || kind === "recon" || kind === "arsenal") && w.structs.some((s) => s.side === side && s.kind === kind && !s.gone)) return "Đã có một nhà như vậy.";
  for (const s of w.structs) if (!s.gone && Math.abs(s.x - x) < (STRUCTS[s.kind].w + S.w) / 2 + BUILD.gap && Math.abs(s.z - z) < (STRUCTS[s.kind].d + S.d) / 2 + BUILD.gap) return "Vướng công trình khác.";
  for (const [dx, dz] of [[0, 0], [-S.w / 2, -S.d / 2], [S.w / 2, -S.d / 2], [-S.w / 2, S.d / 2], [S.w / 2, S.d / 2]]) if (!w.map.open(0, x + dx, z + dz)) return "Chỗ này không xây được: nước, nhà hoặc núi.";
  if (w.foes(side, x, z, BUILD.foe, 12).length) return "Địch ở quá gần.";
  return "";
}
function near(p: readonly [number, number][], x: number, z: number): number {
  let m = 1e9;
  for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1];
    const dx = p[i][0] - ax;
    const dz = p[i][1] - az;
    const L = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
    m = Math.min(m, len(ax + dx * t - x, az + dz * t - z));
  }
  return m;
}
function shore(w: World, x: number, z: number): boolean {
  for (let k = 0; k < 8; k++) {
    const dx = [1, 0.7, 0, -0.7, -1, -0.7, 0, 0.7][k] * BUILD.shore;
    const dz = [0, 0.7, 1, 0.7, 0, -0.7, -1, -0.7][k] * BUILD.shore;
    if (w.map.inside(x + dx, z + dz) && w.map.water[w.map.cell(x + dx, z + dz)] === 3) return true;
  }
  return false;
}

export function apply(w: World, side: Side, o: Order): string {
  const shut = (k: string): boolean => side === 0 && w.noRecon.has(k);
  const D = (i: number): Division | undefined => w.divs[i];
  switch (o.k) {
    case "attack": {
      const d = D(o.d);
      const no = whyNot(w, d, side, true);
      if (no) return no;
      const P = w.provs[o.prov];
      if (!P) return "Không có vùng này.";
      if (P.owner === side) {
        orderHold(w, d!, o.prov);
        return "";
      }
      if (P.owner >= 0 && w.peace.has(P.nation)) {
        if (!w.diplomacy) return "Không đánh nước đang đứng ngoài.";
        w.diplomacy.betray(side, P.nation);
      }
      orderAttack(w, d!, o.prov, { night: o.night });
      return "";
    }
    case "hold": {
      const d = D(o.d);
      const no = whyNot(w, d, side, false);
      if (no) return no;
      if (!w.provs[o.prov]) return "Không có vùng này.";
      orderHold(w, d!, o.prov, { stand: o.stand });
      return "";
    }
    case "point": {
      const d = D(o.d);
      const no = whyNot(w, d, side, false);
      if (no) return no;
      const p = w.map.snap(0, o.x, o.z, 50);
      orderHold(w, d!, -1, { at: p });
      return "";
    }
    case "retreat": {
      const d = D(o.d);
      const no = whyNot(w, d, side, false);
      if (no) return no;
      if (!w.provs[o.prov]) return "Không có vùng này.";
      orderRetreat(w, d!, o.prov);
      return "";
    }
    case "split": {
      const d = D(o.d);
      const no = whyNot(w, d, side, false);
      if (no) return no;
      const q = split(w, d!, o.bns);
      if (typeof q === "string") return q;
      if (o.prov !== undefined && w.provs[o.prov]) w.provs[o.prov].owner === side ? orderHold(w, q, o.prov) : orderAttack(w, q, o.prov);
      else if (o.x !== undefined) orderHold(w, q, -1, { at: w.map.snap(0, o.x, o.z!, 50) });
      return "";
    }
    case "merge": {
      const d = D(o.d);
      return whyNot(w, d, side, false) || merge(w, d!);
    }
    case "general": {
      const d = D(o.d);
      return whyNot(w, d, side, false) || changeGeneral(w, d!, o.general, o.deputy);
    }
    case "raise":
      if (!w.rules.raise || DIVISIONS[o.template]?.script) return "Màn này không lập được sư đoàn đó.";
      return raise(w, side, o.template, o.general, o.prov);
    case "sign":
      return w.staff.sign(side, o.id);
    case "drop":
      return w.staff.drop(side, o.id);
    case "scan":
    case "sweep":
      return w.rules.recon && !shut(o.k) ? w.recon.fly(o.k, side, o.x, o.z) : "Màn này chưa dùng được.";
    case "team":
      return w.rules.recon && !shut("team") ? w.recon.team(side, o.x, o.z) : "Màn này chưa dùng được.";
    case "sat":
      return shut("sat") ? "Màn này chưa dùng được." : w.recon.satellite(side, o.x, o.z);
    case "scout":
      return w.recon.order(side, o.id, o.act, o.x, o.z);
    case "spy":
      return shut("spy") ? "Màn này chưa dùng được." : w.recon.spy(side);
    case "counter":
      return w.provs[o.prov] ? w.recon.counter(side, o.prov) : "Chọn một vùng để địch tin.";
    case "strike": {
      const K = w.air.wings[o.wing];
      if (!K || K.side !== side || K.dead) return "Không có không đoàn này.";
      const s = o.struct !== undefined ? w.structs[o.struct] : null;
      if (s && s.side === side) return "Đó là công trình của ta.";
      if (!o.hand && s && w.peace.has(s.nation)) return "Không đánh nước đang đứng ngoài.";
      const b = o.bridge !== undefined ? w.map.bridges[o.bridge] : null;
      if (o.hand) {
        const at = { x: s?.x ?? b?.x ?? o.x, z: s?.z ?? b?.z ?? o.z };
        if (!Number.isFinite(at.x) || !Number.isFinite(at.z) || !w.map.inside(at.x, at.z)) return "Ngoài rìa bản đồ.";
        const P = w.provs[w.map.provAt(at.x, at.z)];
        const calm = s ? (w.peace.has(s.nation) ? s.nation : -1) : P && P.owner >= 0 && w.peace.has(P.nation) ? P.nation : -1;
        if (calm >= 0 && !w.diplomacy) return "Màn này không đánh nước đang đứng ngoài được.";
        const no = w.air.orderHand(K, { ...at, name: s?.name ?? b?.name ?? P?.name ?? "vùng biển", struct: o.struct, bridge: o.bridge, ship: o.ship }, { n: o.n, team: o.team, path: o.path });
        if (!no && calm >= 0) w.diplomacy!.betray(side, calm);
        return no;
      }
      return w.air.order(K, { x: s?.x ?? b?.x ?? o.x, z: s?.z ?? b?.z ?? o.z, name: s?.name ?? b?.name ?? w.provs[w.map.provAt(o.x, o.z)]?.name ?? "mục tiêu", struct: o.struct, bridge: o.bridge, ship: o.ship }, o.force);
    }
    case "recall": {
      const K = w.air.wings[o.wing];
      return K && K.side === side && !K.dead ? w.air.recall(K, o.team) : "Không có không đoàn này.";
    }
    case "look": {
      const K = w.air.wings[o.wing];
      if (!K || K.side !== side || K.dead) return "Không có không đoàn này.";
      return Number.isFinite(o.x) && Number.isFinite(o.z) ? w.air.scout(K, o.x, o.z, { team: o.team, path: o.path }) : "Ngoài rìa bản đồ.";
    }
    case "cap": {
      const K = w.air.wings[o.wing];
      return K && K.side === side && !K.dead ? w.air.patrol(K, o.x, o.z, undefined, o.team) : "Không có không đoàn này.";
    }
    case "launcher":
      return w.orbital.buy(side);
    case "orbital":
      return w.orbital.order(side, o.id, o.act, { x: o.x, z: o.z, struct: o.struct, ship: o.ship, bridge: o.bridge });
    case "build": {
      const no = whyNotBuild(w, side, o.kind, o.x, o.z);
      if (no) return no;
      const S = w.sides[side];
      const T = STRUCTS[o.kind];
      if (S.money < T.cost!) return `Thiếu quân phí: cần ${T.cost}.`;
      S.money -= T.cost!;
      S.spent += T.cost!;
      const s = addStruct(w, { id: `xay-${w.structs.length}`, kind: o.kind, x: o.x, z: o.z, side }, 0);
      w.building.push({ i: s.i, time: T.time ?? BUILD.time });
      w.ev.push({ k: "build", id: s.i, x: s.x, z: s.z, side, kind: o.kind });
      return "";
    }
    case "ability":
      return w.abilities.use(side, o.id, o.x, o.z);
    case "gift":
      return w.diplomacy?.gift(side, o.nation) ?? "Màn này không có ngoại giao.";
    case "treaty":
      return w.diplomacy?.offer(side, o.nation, o.t) ?? "Màn này không có ngoại giao.";
    case "reply":
      return w.diplomacy?.answer(side, o.id, o.yes) ?? "Màn này không có ngoại giao.";
    case "nuke":
      return w.nukes.launch(side, o.x, o.z);
    case "fleet":
      return w.navy?.order(side, o) ?? "Không có hạm đội.";
    case "ship":
      return w.navy?.shipOrder(side, o) ?? "Không có hạm đội.";
    case "land":
      return w.navy?.land(side, o.d, o.x, o.z) ?? "Không có tàu đổ bộ.";
    case "pick":
      return w.script?.pick(o.id, o.n) ?? "";
  }
}

/** Công trình đang xây: có địch ở gần thì ngừng tay. Xong thì nối vào mạng tiếp tế gần nhất. */
export function tickBuild(w: World): void {
  for (const b of w.building) {
    const s = w.structs[b.i];
    if (s.hp <= 0 || s.gone) {
      b.time = 0;
      s.gone = true;
      continue;
    }
    if (s.side >= 0 && w.near((1 - s.side) as Side, s.x, s.z, BUILD.halt).length) continue;
    s.built = Math.min(1, s.built + 1 / b.time);
    if (s.built < 1) continue;
    s.ok = true;
    b.time = 0;
    w.ev.push({ k: "structup", id: s.i, x: s.x, z: s.z, side: s.side as Side, text: s.name, kind: "built" });
    w.news(s.side as Side, "built", `${s.name} đã xây xong.`, 4, s.x, s.z);
    if (s.kind === "station" || s.kind === "depot") {
      let best = -1;
      let m: number = BUILD.link;
      for (const q of w.structs) {
        if (q === s || q.side !== s.side || q.hp <= 0 || !(q.kind === "hq" || q.kind === "port" || q.kind === "airbase" || q.kind === "station" || q.kind === "depot")) continue;
        const d = dist(q, s);
        if (d < m) {
          m = d;
          best = q.i;
        }
      }
      if (best >= 0) w.supply.addLink(best, s.i, s.kind === "station" && w.structs[best].kind === "station" ? "rail" : "road") ?? w.supply.addLink(best, s.i, "road");
    }
  }
  w.building = w.building.filter((b) => b.time > 0);
}
