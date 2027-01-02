/**
 * BAN THAM MƯU: tướng thấy cơ hội thì trình, Tư lệnh ký hoặc để đó. Mỗi tướng một tờ treo, cả bàn khoảng một tờ mỗi phút.
 * Điều kiện mất thì tờ tự rút. Việc nhỏ (nhờ trinh sát, chiếm vùng trống sát bên, bắn tuyến tiếp tế) thì tướng tự làm.
 */
import { GENERALS, ODDS, PLAN_HOW, type PlanKind } from "../content/generals";
import type { Wing } from "./air";
import { seenWorks } from "./engineer";
import { centerOf, clamp, dist, type P2 } from "./fmath";
import { alive, assess, give, orderAttack, orderHold, orderRetreat, planHold, shell, tell } from "./general";
import { AIRDROP, CITY_STOP, REFILL } from "../content/economy";
import { ATTACK_MIN, BOMBARD, REP } from "../content/rules";
import { ORBITAL } from "../content/strategic";
import { long, word } from "../content/words";
import type { Division, Proposal, Province, Side } from "./types";
import type { World } from "./world";
import { working } from "./bases";

type Draft = Omit<Proposal, "id" | "born"> & { score: number };
export interface Paper {
  from: Division | Wing;
  who: string;
  unit: string;
  p: Proposal;
}
const isWing = (q: Division | Wing): q is Wing => "planes" in q;
const lowest = (d: Division): number => Math.min(d.sup.fuel, d.sup.ammo, d.sup.missile, d.sup.food);

export class Staff {
  /** loại tờ nào đang khóa (màn đầu mở dần) */
  readonly locked = new Set<string>();
  /** tướng tự trình hay không (màn dạy việc tắt đi lúc đầu) */
  on = true;
  gap = 42;
  private id = 0;
  private readonly nextAt: [number, number] = [18, 18];
  private readonly scanAt: [number, number] = [40, 40];
  private readonly dropped = new Map<string, number>();
  private readonly errands = new Map<number, { bn: number; prov: number; t0: number }>();
  private readonly cutAt = new Map<number, number>();

  constructor(private readonly w: World) {}
  nextId(): number {
    return ++this.id;
  }
  list(side: Side): Paper[] {
    const { w } = this;
    const L: Paper[] = [];
    for (const d of w.divs) if (d.side === side && !d.dead && d.proposal) L.push({ from: d, who: d.general, unit: d.name, p: d.proposal });
    for (const k of w.air.wings) if (k.side === side && !k.dead && k.proposal) L.push({ from: k, who: k.general, unit: k.name, p: k.proposal });
    return L.sort((a, b) => Number(!!b.p.urgent) - Number(!!a.p.urgent) || a.p.born - b.p.born);
  }
  private find(side: Side, id: number): Paper | undefined {
    return this.list(side).find((q) => q.p.id === id);
  }
  drop(side: Side, id: number): string {
    const q = this.find(side, id);
    if (!q) return "";
    this.dropped.set(this.key(q.from, q.p), this.w.t + 110);
    q.from.proposal = null;
    if (!isWing(q.from)) q.from.proposeAt = this.w.t + 25;
    return "";
  }
  private key(q: Division | Wing, p: { kind: string; prov?: number }): string {
    return `${isWing(q) ? "k" : "d"}${q.id}:${p.kind}:${p.prov ?? -1}`;
  }

  // ==================== KÝ ====================
  sign(side: Side, id: number): string {
    const { w } = this;
    const q = this.find(side, id);
    if (!q) return "Tờ này đã được rút lại.";
    const p = q.p;
    q.from.proposal = null;
    w.ev.push({ k: "signed", id, side, x: p.x, z: p.z, who: q.who, text: p.title });
    // hai tờ xin cùng một thứ: ký tờ này thì tờ kia tự rút
    for (const o of this.list(side)) if (o.p.prov !== undefined && o.p.prov === p.prov && o.p.kind === p.kind) o.from.proposal = null;
    if (isWing(q.from)) {
      const a = p.data as { x: number; z: number; name: string; struct?: number; bridge?: number; ship?: number };
      return w.air.order(q.from, a, true);
    }
    const d = q.from;
    d.proposeAt = w.t + 50;
    const prov = p.prov ?? -1;
    switch (p.kind) {
      case "take":
      case "thrust":
      case "encircle": {
        if (d.strength < ATTACK_MIN) return `${d.name} không còn đủ quân để đánh.`;
        orderAttack(w, d, prov, { force: p.kind === "thrust" ? "dagger" : p.kind === "encircle" ? "pincer" : undefined, night: !!(p.data as { night?: boolean } | undefined)?.night });
        return "";
      }
      case "bombard": {
        const P = w.provs[prov];
        shell(w, d, P.x, P.z, BOMBARD.r, BOMBARD.shells);
        P.hurtUntil = w.t + CITY_STOP;
        w.sides[side].rep = Math.max(0, w.sides[side].rep - REP.bombard);
        tell(w, d, `Pháo dập ${P.name}.`, 6);
        return "";
      }
      case "clear": {
        const L = seenWorks(w, side, w.provs[prov], 40);
        const c = L.length ? centerOf(L) : w.provs[prov];
        const l = w.orbital.pick(side, c);
        const no = l ? w.orbital.order(side, l.id, "fire", { x: c.x, z: c.z }) : "Xe Tên lửa Quỹ đạo chưa sẵn sàng.";
        if (no) return no;
        orderAttack(w, d, prov, { force: "grind" });
        return "";
      }
      case "reinforce":
        w.supply.rush(d);
        return "";
      case "airdrop":
        return w.supply.airdrop(d) ? "" : "Lúc này không thả dù được.";
      case "retreat":
        orderRetreat(w, d, prov);
        return "";
      case "stand":
        orderHold(w, d, prov, { stand: true });
        tell(w, d, "Chúng tôi không lùi.", 7);
        return "";
      case "landing":
        return w.navy?.land(side, d.id, p.x, p.z) ?? "";
      default:
        if (typeof p.data === "function") (p.data as () => void)();
        return "";
    }
  }

  // ==================== TRÌNH ====================
  /** Mỗi giây. */
  tick(): void {
    const { w } = this;
    for (const side of [0, 1] as const) {
      this.auto(side);
      if (w.brains[side] || !this.on) continue;
      for (const d of w.divs) if (d.side === side && !d.dead && d.proposal && !this.valid(d, d.proposal)) this.withdraw(d);
      for (const k of w.air.wings) if (k.side === side && k.proposal && (k.dead || k.strike || w.t - k.proposal.born > 80)) k.proposal = null;
      let best: { q: Division | Wing; m: Draft } | null = null;
      for (const d of w.divs) {
        if (d.side !== side || d.dead || d.away || d.parent >= 0 || !d.plan) continue;
        for (const m of this.urgent(d)) if (this.ok(d, m) && (!d.proposal || !d.proposal.urgent)) this.put(d, m);
        if (d.proposal || w.t < d.proposeAt || w.t < this.nextAt[side]) continue;
        for (const m of this.ideas(d)) if (this.ok(d, m) && (!best || m.score > best.m.score)) best = { q: d, m };
      }
      if (w.t >= this.nextAt[side])
        for (const k of w.air.wings) {
          if (k.side !== side || k.dead || k.proposal || k.strike || w.t < k.restAt) continue;
          const m = this.bigStrike(k);
          if (m && this.ok(k, m) && (!best || m.score > best.m.score)) best = { q: k, m };
        }
      if (best && best.m.score > 20) {
        this.put(best.q, best.m);
        this.nextAt[side] = w.t + this.gap;
      }
    }
  }
  private ok(q: Division | Wing, m: Draft): boolean {
    return !this.locked.has(m.kind) && (this.dropped.get(this.key(q, m)) ?? -1) < this.w.t;
  }
  private put(q: Division | Wing, m: Draft): void {
    const { score: _s, ...p } = m;
    q.proposal = { ...p, id: this.nextId(), born: this.w.t };
    this.w.ev.push({ k: "proposal", id: q.proposal.id, side: q.side, text: m.title, x: m.x, z: m.z, pri: m.urgent ? 7 : 4, who: isWing(q) ? q.general : q.general });
  }
  private withdraw(d: Division): void {
    this.w.ev.push({ k: "withdraw", id: d.proposal!.id, side: d.side });
    d.proposal = null;
    d.proposeAt = this.w.t + 12;
  }
  /** Điều kiện lúc trình còn đúng không. */
  private valid(d: Division, p: Proposal): boolean {
    const { w } = this;
    const P = p.prov !== undefined && p.prov >= 0 ? w.provs[p.prov] : null;
    switch (p.kind) {
      case "take":
      case "thrust":
      case "encircle":
      case "clear":
        return !!P && P.owner !== d.side && d.strength > 0.5 && lowest(d) > 1.5 && w.t - p.born < 100;
      case "bombard":
        return !!P && P.owner !== d.side && w.t - p.born < 70;
      case "reinforce":
        return d.strength < 0.9 && w.t - p.born < 100;
      case "airdrop":
        return d.feeder < 0 && lowest(d) < 3.5;
      case "retreat":
        return d.strength < 0.6 && d.foePower > 0.5;
      case "stand":
        return !!P && P.owner === d.side && d.foePower > 2;
      default:
        return true;
    }
  }
  private sure(ratio: number, known: number, P: Province): Proposal["sure"] {
    if (!known && P.owner >= 0) return "Chưa rõ địch";
    return ratio >= ODDS.sure ? "Chắc" : ratio >= ODDS.even ? "Ngang ngửa" : "Liều";
  }
  private bill(d: Division, ratio: number): string {
    const k = clamp(0.42 / Math.max(0.5, ratio), 0.04, 0.6);
    let cars = 0;
    let men = 0;
    for (const b of d.all) for (const u of b.units) if (u.hp > 0) u.vehicle ? cars++ : men++;
    const c = Math.max(0, Math.round(cars * k));
    const m = Math.max(1, Math.round(men * k));
    return `Có thể mất chừng ${c ? `${c} xe, ` : ""}${m} lính.`;
  }
  private worth(P: Province, side: Side): string {
    const { w } = this;
    const L: string[] = [];
    if (w.rules.points && P.value) L.push(`thêm ${P.value} điểm`);
    if (P.kind === "city") L.push("thêm quân phí");
    if (P.kind === "port") L.push("có cảng nhận hàng");
    if (P.kind === "res") L.push("thêm quân phí mỏ");
    const next = P.near.map((i) => w.provs[i]).filter((q) => q.owner === 1 - side && q.kind !== "wild")[0];
    if (next) L.push(`mở đường tới ${next.name}`);
    const s = L.length ? L.join(", ") : "giữ thế chủ động";
    return s[0].toUpperCase() + s.slice(1) + ".";
  }
  private ideas(d: Division): Draft[] {
    const { w } = this;
    const out: Draft[] = [];
    const g = GENERALS[d.general];
    if (!g || d.strength < 0.55 || d.order.k === "attack") return this.calm(d, out);
    if (lowest(d) >= d.supMax * 0.6) {
      const here = w.map.provAt(d.c.x, d.c.z);
      const own = new Set<number>();
      for (const p of w.provs) if (p.owner === d.side) for (const n of p.near) own.add(n);
      const ring2 = new Set<number>();
      for (const i of own) for (const n of w.provs[i].near) ring2.add(n);
      for (const P of w.provs) {
        if (P.owner === d.side || (P.owner >= 0 && w.peace.has(P.nation)) || w.t < P.burnUntil) continue;
        const far = dist(d.c, P);
        const deep = !own.has(P.id) && !w.provs[here]?.near.includes(P.id);
        if (far > 420 || (deep && !(g.style === "thrust" && ring2.has(P.id)))) continue;
        if (w.divs.some((q) => q !== d && q.side === d.side && !q.dead && q.order.k === "attack" && q.order.prov === P.id) && g.style !== "encircle") continue;
        const goal = { x: P.x, z: P.z, name: P.name, prov: P.id };
        const W = assess(w, d, goal);
        const known = W.known > 0 || w.recon.looked(d.side, P) > w.t - 90;
        const sure = P.owner < 0 && !W.known ? "Chắc" : this.sure(W.ratio, known ? 1 : 0, P);
        const how = PLAN_HOW[W.list[0].k as PlanKind];
        const at = w.foes(d.side, P.x, P.z, 60, 300).reduce((t, e) => Math.max(t, e.t), w.recon.looked(d.side, P));
        const base = P.value * 5 + (P.owner < 0 ? 16 : 0) + Math.min(W.ratio, 3) * 9 - far * 0.05 + (known ? 6 : -8) + (P.kind === "base" ? 10 : 0);
        if (deep) {
          if (W.ratio > 1.2 && lowest(d) >= 5) out.push({ kind: "thrust", title: `Thọc sâu vào ${P.name}`, what: `${d.name} bỏ qua tuyến ngoài, dồn tăng đâm thẳng tới ${P.name}.`, gain: this.worth(P, d.side), price: `${this.bill(d, W.ratio * 0.85)} Hai bên sườn để hở.`, sure, intelAt: at, line: [[d.c.x, d.c.z], [P.x, P.z]], x: P.x, z: P.z, prov: P.id, score: base + 4 });
          continue;
        }
        const works = seenWorks(w, d.side, P, 40).length;
        if (g.style === "grind" && works >= 2 && w.orbital.pick(d.side, P)) out.push({ kind: "clear", title: `Dọn công sự ở ${P.name}`, what: `Xe Tên lửa Quỹ đạo phá hào, rồi ${d.name} ${PLAN_HOW.grind}.`, gain: this.worth(P, d.side), price: `${ORBITAL.shot} quân phí, 1 tên lửa, xe phóng lộ chỗ. ${this.bill(d, W.ratio * 1.3)}`, sure, intelAt: at, line: [[d.c.x, d.c.z], [P.x, P.z]], x: P.x, z: P.z, prov: P.id, score: base + 12 });
        const mate = g.style === "encircle" ? w.divs.find((q) => q !== d && q.side === d.side && !q.dead && dist(q.c, P) < 200 && w.t - q.lastHitAt < 25) : undefined;
        if (mate && W.known) out.push({ kind: "encircle", title: `Khép vây ở ${P.name}`, what: `${mate.name} đang ghìm chúng. ${d.name} vòng sang sườn bên kia, đánh từ hai phía.`, gain: `Địch bị kẹp giữa. ${this.worth(P, d.side)}`, price: this.bill(d, W.ratio * 1.4), sure: this.sure(W.ratio * 1.4, 1, P), intelAt: at, line: [[d.c.x, d.c.z], [P.x, P.z]], x: P.x, z: P.z, prov: P.id, score: base + 18 });
        if (W.ratio < 0.8) continue;
        const night = !w.night && w.sky.hour > 13 && (g.good === "infantry" || g.style === "lure") && P.owner >= 0;
        out.push({ kind: "take", title: `Đánh chiếm ${P.name}`, what: `${d.name} ${how}${night ? ", đợi trời tối mới nổ súng" : ""}.`, gain: this.worth(P, d.side), price: this.bill(d, W.ratio), sure, intelAt: at, line: [[d.c.x, d.c.z], [P.x, P.z]], x: P.x, z: P.z, prov: P.id, data: { night }, score: base + (d.tags.has("eager") ? 10 : 0) });
      }
    }
    return this.calm(d, out);
  }
  /** Những tờ không phải tấn công. */
  private calm(d: Division, out: Draft[]): Draft[] {
    const { w } = this;
    const S = w.sides[d.side];
    const g = GENERALS[d.general];
    const m = w.supply.missing(d);
    if (d.strength < 0.72 && d.strength >= 0.3 && d.feeder >= 0 && w.t - d.lastHitAt > 8 && S.money > 60 && (S.cars > 1 || S.men > 6)) {
      const cars = Math.min(REFILL.rush.cars, m.cars, Math.floor(S.cars));
      const men = Math.min(REFILL.rush.men, m.men, Math.floor(S.men));
      out.push({ kind: "reinforce", title: `Xin tăng viện cho ${d.name}`, what: `Dồn quân bù cho ${d.name} trước các đơn vị khác: ${cars} xe, ${men} lính.`, gain: `Từ ${Math.round(d.strength * 100)}% lên chừng ${Math.min(100, Math.round((d.strength + 0.25) * 100))}% quân.`, price: `${Math.round(cars * REFILL.car + men * REFILL.man)} quân phí. Nơi khác phải chờ.`, sure: "Chắc", intelAt: w.t, x: d.c.x, z: d.c.z, score: 34 + (1 - d.strength) * 30 });
    }
    const P = w.provs[w.map.provAt(d.c.x, d.c.z)];
    if (g?.style === "pillar" && P && P.owner === d.side && !d.order.stand && d.plan?.hold && d.foePower > d.power * 0.9 && (P.kind === "city" || P.kind === "port" || P.kind === "base" || P.kind === "res"))
      out.push({ kind: "stand", title: `Tử thủ ${P.name}`, what: `${d.name} không lùi, không tan hàng, giữ tới người cuối.`, gain: `Giữ được ${P.name} lâu hơn, chờ đơn vị khác tới.`, price: "Nếu không ai tới thì mất cả sư đoàn.", sure: "Ngang ngửa", intelAt: w.t, x: P.x, z: P.z, prov: P.id, urgent: true, score: 60 });
    if (g?.good === "arty" && d.arty.some((b) => w.alive(b).length))
      for (const q of w.provs) {
        if (q.kind !== "city" || q.owner !== 1 - d.side || w.peace.has(q.nation) || dist(q, d.c) > 230 || w.foes(d.side, q.x, q.z, 40, 20).length < 6) continue;
        out.push({ kind: "bombard", title: `Bắn phá ${q.name}`, what: `Pháo ${d.name} dập vào ${q.name} trước khi bộ binh vào.`, gain: "Quân địch trong phố mất chỗ nấp, choáng một lúc.", price: `Danh tiếng giảm ${REP.bombard}. Thành phố ngừng nộp quân phí ${long(CITY_STOP)}.`, sure: "Chắc", intelAt: w.t, x: q.x, z: q.z, prov: q.id, score: 30 });
      }
    return out;
  }
  private urgent(d: Division): Draft[] {
    const { w } = this;
    const out: Draft[] = [];
    if (d.feeder < 0 && lowest(d) < 2 && w.sky.wave !== "blizzard") out.push({ kind: "airdrop", title: `Xin thả dù cho ${d.name}`, what: `Máy bay vận tải thả hàng xuống ${d.name}. Tuyến của họ đang bị cắt.`, gain: `Thêm khoảng ${word(AIRDROP.load)} phút dầu, đạn, lương.`, price: "Chuyến bay có thể bị bắn rơi.", sure: "Ngang ngửa", intelAt: w.t, x: d.c.x, z: d.c.z, urgent: true, score: 80 });
    if (d.strength <= 0.5 && d.strength >= 0.28 && d.foePower > d.power * 0.8 && w.t - d.lastHitAt < 12 && !d.order.stand && d.plan?.k !== "retreat") {
      let best: Province | null = null;
      let m = 1e9;
      const here = w.map.provAt(d.c.x, d.c.z);
      for (const p of w.provs) {
        if (p.owner !== d.side || p.id === here || w.foes(d.side, p.x, p.z, 70, 30).length) continue;
        const q = dist(p, d.c);
        if (q < m) {
          m = q;
          best = p;
        }
      }
      if (best) out.push({ kind: "retreat", title: `Xin rút ${d.name}`, what: `${d.name} còn ${Math.round(d.strength * 100)}% quân. Rút về ${best.name}, vừa lùi vừa đánh.`, gain: "Giữ được sư đoàn và tướng để đánh tiếp.", price: `Bỏ ${w.provs[here]?.name ?? "vị trí này"}.`, sure: "Chắc", intelAt: w.t, line: [[d.c.x, d.c.z], [best.x, best.z]], x: best.x, z: best.z, prov: best.id, urgent: true, score: 90 });
    }
    return out;
  }
  /** Không kích lớn: căn cứ, ga, trạm, cầu. Riêng tướng không quân kiểu Dọn đường mới hay trình. */
  private bigStrike(k: Wing): Draft | null {
    const { w } = this;
    if (GENERALS[k.general]?.style === "airguard" || w.air.ready(k, "valk").length < 2 || w.air.flyK() < 0.5 || w.air.stuck(k)) return null;
    let best: Draft | null = null;
    const offer = (aim: { x: number; z: number; name: string; struct?: number; bridge?: number }, value: number, gain: string): void => {
      if (this.dropped.get(this.key(k, { kind: "bigstrike", prov: w.map.provAt(aim.x, aim.z) }))! > w.t) return;
      const P = w.air.plan(k, aim);
      if (!P.ok) return;
      const score = value - (P.loss / P.n) * 60;
      if (best && best.score >= score) return;
      best = { kind: "bigstrike", title: `Không kích ${aim.name}`, what: `${P.bombers.length} Valkyrie ném ${aim.name}${P.sead.length ? `, ${P.sead.length} Falcon dập phòng không trước` : ""}.`, gain, price: P.blind ? "Chưa ai soi phòng không quanh đó. Có thể mất máy bay." : P.loss < 0.5 ? "Ít khả năng mất máy bay." : `Có thể mất ${Math.max(1, Math.round(P.loss))} trên ${P.n} chiếc.`, sure: P.blind ? "Chưa rõ địch" : P.loss / P.n < 0.12 ? "Chắc" : P.loss / P.n < 0.25 ? "Ngang ngửa" : "Liều", intelAt: w.recon.looked(k.side, aim), line: [[P.form.x, P.form.z], [P.ip.x, P.ip.z], [aim.x, aim.z]], x: aim.x, z: aim.z, prov: w.map.provAt(aim.x, aim.z), data: aim, score };
    };
    for (const s of w.structs) {
      if (s.side !== 1 - k.side || w.peace.has(s.nation) || s.hp <= 0 || s.seen[k.side] < 0) continue;
      const v = { airbase: 46, station: 40, depot: 38, crane: 52, arsenal: 48, tech: 60, energy: 60, radar: 26, coast: 34, port: 30 }[s.kind as string];
      if (v) offer({ x: s.x, z: s.z, name: s.name, struct: s.i }, v + (w.marked.has(s.i) ? 14 : 0), s.kind === "airbase" ? "Máy bay địch hết chỗ nạp." : s.kind === "station" || s.kind === "depot" ? "Quân địch phía trước sẽ thiếu đồ." : "Phá được một mắt xích của chúng.");
    }
    if (!w.rules.fixBridges) return best;
    for (const b of w.map.bridges) if (b.ok && w.provs[w.map.provAt(b.x, b.z)]?.owner === 1 - k.side && !w.near(k.side, b.x, b.z, 70).length) offer({ x: b.x, z: b.z, name: b.name, bridge: b.i }, 34, "Chặn xe và tàu của chúng cho tới khi sửa xong.");
    return best;
  }

  // ==================== TƯỚNG TỰ LÀM ====================
  private auto(side: Side): void {
    const { w } = this;
    // nhờ trinh sát nhìn trước chỗ sắp đánh, tối đa một lần mỗi hai phút cả phe
    if (w.rules.recon && w.t > this.scanAt[side] && w.sides[side].money > 70 && w.air.flyK() > 0.5) {
      const d = w.divs.find((q) => q.side === side && !q.dead && !q.away && ((q.order.k === "attack" && q.order.prov >= 0 && w.recon.looked(side, w.provs[q.order.prov]) < w.t - 80) || (q.plan?.hold && w.t - q.lastHitAt < 10 && !w.foes(side, q.c.x, q.c.z, 90, 8).length)));
      if (d) {
        const P = d.order.k === "attack" ? w.provs[d.order.prov] : d.c;
        if (!w.recon.fly("scan", side, P.x, P.z)) {
          this.scanAt[side] = w.t + 120;
          tell(w, d, "Xin máy bay quét nhìn trước chỗ đó.", 3);
        } else this.scanAt[side] = w.t + 15;
      }
    }
    for (const d of w.divs) {
      if (d.side !== side || d.dead || d.away || !d.plan) continue;
      const E = this.errands.get(d.id);
      if (E) this.errand(d, E);
      else if (d.plan.hold && d.parent < 0 && w.t - d.lastHitAt > 15 && w.t - d.plan.t0 > 12 && !d.plan.counterAt && d.strength > 0.6 && !d.tags.has("stay")) this.vacant(d);
      if (GENERALS[d.general]?.style === "supply" && w.t > (this.cutAt.get(d.id) ?? 30)) this.cut(d);
    }
  }
  /** Vùng trống sát bên: cử một tiểu đoàn nhẹ sang cắm cờ rồi về. */
  private vacant(d: Division): void {
    const { w } = this;
    const here = w.provs[w.map.provAt(d.c.x, d.c.z)];
    if (!here || here.owner !== d.side) return;
    for (const i of here.near) {
      const P = w.provs[i];
      if (P.owner !== -1 || dist(P, d.c) > 230 || w.t < P.burnUntil || w.foes(d.side, P.x, P.z, 70, 60).length) continue;
      if ([...this.errands.values()].some((e) => e.prov === i) || w.divs.some((q) => q.side === d.side && !q.dead && q.order.prov === i)) continue;
      const b = [...d.b, ...d.a].find((q) => q.kind === "ifv" && w.alive(q).length > 1) ?? d.inf.find((q) => w.alive(q).length > 6) ?? [...d.b, ...d.a].find((q) => q.kind === "inf" && w.alive(q).length > 6);
      if (!b) return;
      const c = centerOf(w.alive(b));
      const L = b.kind === "inf" ? 1 : 0;
      const g = w.map.snap(L, P.x, P.z);
      const r = w.route(L, d.side, c, g.x, g.z, 2);
      if (!r) continue;
      const D = dist(c, g) || 1;
      give(w, b, { k: "march", x: g.x, z: g.z, hx: (g.x - c.x) / D, hz: (g.z - c.z) / D, path: r.pts, then: "hold" });
      this.errands.set(d.id, { bn: b.id, prov: i, t0: w.t });
      tell(w, d, `${b.name} sang cắm cờ ở ${P.name}, đang trống.`, 3);
      return;
    }
  }
  private errand(d: Division, E: { bn: number; prov: number; t0: number }): void {
    const { w } = this;
    const P = w.provs[E.prov];
    const b = w.bns[E.bn];
    const off = P.owner === d.side || w.t - E.t0 > 150 || !w.alive(b).length || w.foes(d.side, P.x, P.z, 60, 6).length > 3 || d.order.k === "attack" || b.div !== d;
    if (!off) return;
    this.errands.delete(d.id);
    if (d.plan?.hold && w.alive(b).length) planHold(w, d);
  }
  /** Quartermaster tự nã pháo vào ray, cầu, trạm địch trong tầm. */
  private cut(d: Division): void {
    const { w } = this;
    this.cutAt.set(d.id, w.t + 45);
    const guns = alive(w, d.arty)[0];
    if (!guns || guns.queue.length || w.sides[d.side].scale.noCut) return;
    let q: P2 | null = null;
    for (const s of w.structs) if (s.side === 1 - d.side && (s.kind === "depot" || s.kind === "station") && s.hp > 0 && s.seen[d.side] >= 0 && !w.peace.has(s.nation) && dist(s, guns.c) < 270) q = s;
    if (!q)
      for (const l of w.supply.links) {
        if (l.by !== "rail" || l.gone || w.t < l.cutUntil || w.structs[l.a].side !== 1 - d.side) continue;
        const n = l.way.near(guns.c.x, guns.c.z);
        if (n.d < 260) q = l.way.at(n.s);
      }
    if (!q) return;
    w.fireMission(guns, { x: q.x, z: q.z, r: 5, n: 6, kind: "he" });
    this.cutAt.set(d.id, w.t + 90);
    tell(w, d, "Pháo, bắn vào tuyến tiếp tế của chúng!", 4);
  }
  /** Còn công trình nào dùng được không (để giao diện hỏi nhanh). */
  has(side: Side, kind: string): boolean {
    return this.w.structs.some((s) => s.side === side && s.kind === kind && working(this.w, s));
  }
}
