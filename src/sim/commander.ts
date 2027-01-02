/**
 * TƯ LỆNH ĐỊCH: cũng ngồi trước bàn như người chơi, ra lệnh qua cùng một cửa, chỉ biết những gì quân mình đã thấy.
 * Giữ ba cuốn sổ (tin, lệnh, kinh nghiệm), chọn một chiến dịch, gom quân, chuẩn bị, rồi đánh cùng lúc.
 */
import { FOE } from "../content/foe";
import { DIVISIONS } from "../content/divisions";
import { GENERAL_COST, GENERALS } from "../content/generals";
import { SLOTS } from "../content/rules";
import { freeGenerals, slotsUsed } from "./army";
import { working } from "./bases";
import { clamp, dcos, dexp, dist, dsin, type P2 } from "./fmath";
import type { StructKind } from "./mapdef";
import { NUKE } from "../content/strategic";
import { apply, type Order, whyNotBuild } from "./orders";
import type { Division, Province, Side } from "./types";
import type { World } from "./world";

export type Temper = "bold" | "steady" | "cunning";
export interface BrainSetup {
  name: string;
  temper: Temper;
  /** 0 thường, 1 khó, 2 rất khó */
  level: 0 | 1 | 2;
  /** free: tự mở chiến dịch. defend: chỉ giữ và lấy lại đất. quiet: chỉ phản ứng khi bị đánh, kịch bản lo phần còn lại */
  mode?: "free" | "defend" | "quiet";
  /** có nội gián không (mặc định theo mức khó) */
  mole?: boolean;
  /** được xây, lập quân, mua đồ */
  economy?: boolean;
}
export type CampaignKind = "city" | "split" | "choke" | "grind" | "fort" | "landing";
export const CAMPAIGN_NAME: Record<CampaignKind, string> = { city: "Giành thành phố", split: "Cắt đôi mặt trận", choke: "Bóp nghẹt tiếp tế", grind: "Bào mòn", fort: "Cố thủ", landing: "Đổ bộ sau lưng" };
interface Campaign {
  kind: CampaignKind;
  prov: number;
  team: number[];
  stage: "gather" | "prep" | "go";
  t0: number;
  at: number;
  power: number;
}
interface Tip {
  prov: number;
  t: number;
  trust: number;
}

export class Commander {
  plan: Campaign | null = null;
  /** đang giữ làm dự bị */
  reserve = -1;
  /** sổ kinh nghiệm: vùng nào từng đánh hỏng mấy lần */
  readonly lessons = new Map<number, number>();
  readonly tips: Tip[] = [];
  /** sư đoàn kịch bản đang điều, Tư lệnh không đụng vào */
  readonly hands = new Set<number>();
  /** ghi lại việc đã quyết, để kiểm và để kể lại cuối trận */
  readonly diary: { t: number; text: string }[] = [];
  private moleAt = 0;
  private buyAt: number = FOE.buy.first;
  private strikeAt: number = FOE.strike.first;
  private movedAt = new Map<number, number>();
  private readonly mole: boolean;

  constructor(
    private readonly w: World,
    readonly side: Side,
    readonly setup: BrainSetup
  ) {
    this.mole = setup.mole ?? setup.level > 0;
    this.moleAt = setup.level > 1 ? FOE.mole.first.hard : FOE.mole.first.other;
  }
  private do(o: Order): boolean {
    return apply(this.w, this.side, o) === "";
  }
  private note(text: string): void {
    this.diary.push({ t: this.w.t, text });
    if (this.diary.length > 80) this.diary.shift();
  }
  /** Nơi sắp đánh, để thám báo của phe kia chép được; -1 là chưa có gì. */
  secret(): number {
    return this.plan ? this.plan.prov : -1;
  }
  private men(): Division[] {
    return this.w.divs.filter((d) => d.side === this.side && !d.dead && !d.away && d.parent < 0 && !this.hands.has(d.id));
  }
  /** Ước lượng địch quanh một chỗ: tin cũ thì tin ít đi, mật báo thì cộng thêm. */
  foeAt(q: P2, R = 110): number {
    const { w, side } = this;
    let s = 0;
    for (const e of w.recon.sights[side].values()) {
      const age = w.t - e.t;
      const d = dist(e, q);
      if (d < R + Math.min(60, age * 0.6)) s += e.power * dexp(-age / 110);
    }
    return s;
  }
  private ownAt(q: P2, R = 110): number {
    let s = 0;
    for (const d of this.w.divs) if (d.side === this.side && !d.dead && !d.away && dist(d.c, q) < R) s += d.power;
    return s;
  }

  /** Mỗi giây gọi một lần; phần nghĩ nặng mỗi năm giây. */
  tick(): void {
    const { w, side } = this;
    if (w.over) return;
    if (this.mole && w.t > this.moleAt) this.listen();
    if (Math.round(w.t) % 5 !== side) return;
    const mode = this.setup.mode ?? "free";
    const L = this.men();
    this.save(L);
    this.defend(L);
    if (mode !== "quiet") {
      this.campaign(L, mode);
      this.air();
      this.fleets();
    }
    if (this.setup.economy) this.buy();
  }

  // ---------- hạm đội ----------
  /** Thấy tàu địch thì cân sức rồi đánh hoặc lùi về che cảng; biển vắng thì ra bắn quân địch gần bờ. */
  private fleets(): void {
    const { w, side } = this;
    const N = w.navy;
    if (!N) return;
    for (const f of N.fleets) {
      if (f.side !== side || f.dead || w.peace.has(f.nation) || Math.round(w.t) % 15 >= 5) continue;
      const S = N.team(f).filter((s) => !s.H.meek);
      if (!S.length) continue;
      const ours = S.reduce((n, s) => n + (s.H.worth * s.hp) / s.hp0, 0);
      const seen = [...N.known[side].values()].filter((c) => w.t - c.t < 60 && N.ships[c.id].hp > 0 && !N.ships[c.id].H.dives && !w.peace.has(N.ships[c.id].nation));
      const near = seen.sort((a, b) => dist(a, f.c) - dist(b, f.c))[0];
      if (near) {
        const theirs = seen.reduce((n, c) => n + N.ships[c.id].H.worth, 0);
        const go = ours * (this.setup.temper === "bold" ? 1.35 : 1) >= theirs * 0.9;
        const port = w.structs.find((s) => s.side === side && s.kind === "port" && s.hp > 0);
        const q = go || !port ? near : port;
        if (f.order.act !== "attack" || dist(f.order, q) > 50) this.do({ k: "fleet", f: f.id, act: "attack", x: q.x, z: q.z });
        continue;
      }
      let aim: P2 | null = null;
      for (const P of w.provs) {
        if (P.owner === side || !w.foes(side, P.x, P.z, 60, 20).length || !N.sea.snap(P.x, P.z, 10)) continue;
        if (!aim || dist(P, f.c) < dist(aim, f.c)) aim = P;
      }
      if (aim && dist(aim, f.c) < 260) this.do({ k: "fleet", f: f.id, act: "fire", x: aim.x, z: aim.z });
      else if (f.order.act === "fire") this.do({ k: "fleet", f: f.id, act: "guard", x: f.c.x, z: f.c.z });
    }
  }

  // ---------- nội gián ----------
  private listen(): void {
    const { w, side } = this;
    const foe = (1 - side) as Side;
    this.moleAt = w.t + (this.setup.level > 1 ? FOE.mole.every.hard : FOE.mole.every.other);
    let prov = -1;
    if (w.recon.counterUntil[foe] > w.t && w.recon.lie[foe] >= 0) prov = w.recon.lie[foe];
    else {
      const d = w.divs.filter((q) => q.side === foe && !q.dead && q.order.k === "attack" && q.order.prov >= 0 && w.t - q.order.t > FOE.mole.from && w.t - q.order.t < FOE.mole.to)[0];
      if (d) prov = d.order.prov;
    }
    if (prov < 0) {
      this.moleAt = w.t + FOE.mole.again;
      return;
    }
    this.believe(prov, FOE.mole.trust);
  }
  /** Nhận một mật báo. Kịch bản cũng dùng hàm này để gieo lệnh giả. */
  believe(prov: number, trust: number): void {
    const { w } = this;
    const o = this.tips.find((t) => t.prov === prov);
    if (o) {
      o.trust = Math.min(0.95, o.trust + (1 - o.trust) * trust * 0.6);
      o.t = w.t;
    } else this.tips.push({ prov, t: w.t, trust });
    this.note(`Mật báo: địch sắp đánh ${w.provs[prov].name}.`);
  }

  // ---------- giữ ----------
  private save(L: Division[]): void {
    const { w, side } = this;
    for (const d of L) {
      if (d.strength >= 0.42 || w.t - d.lastHitAt > 15 || d.order.stand || d.plan?.k === "retreat" || d.foePower < d.power * 0.8) continue;
      let best: Province | null = null;
      let m = 1e9;
      const here = w.map.provAt(d.c.x, d.c.z);
      for (const p of w.provs) {
        if (p.owner !== side || p.id === here || this.foeAt(p, 90) > 8) continue;
        const q = dist(p, d.c);
        if (q < m) {
          m = q;
          best = p;
        }
      }
      if (best && this.do({ k: "retreat", d: d.id, prov: best.id })) this.note(`${d.name} rút về ${best.name}.`);
    }
  }
  private busy(d: Division): boolean {
    return !!this.plan && this.plan.stage === "go" && this.plan.team.includes(d.id);
  }
  private defend(L: Division[]): void {
    const { w, side } = this;
    const need: { P: Province; gap: number }[] = [];
    for (const P of w.provs) {
      if (P.owner !== side || w.peace.has(P.nation)) continue;
      let foe = this.foeAt(P);
      for (const t of this.tips) if (t.prov === P.id && w.t - t.t < 150) foe += 26 * t.trust;
      const own = this.ownAt(P, 95);
      const k = P.kind === "base" ? 1.3 : P.value >= 4 ? 1.1 : 0.8;
      if (foe * k > own + 2 && foe > 5) need.push({ P, gap: (foe * k - own) * (1 + P.value * 0.2) + (P.kind === "base" ? 40 : 0) });
      if (P.taker >= 0 && P.taker !== side) need.push({ P, gap: 60 + P.value * 6 });
    }
    need.sort((a, b) => b.gap - a.gap || a.P.id - b.P.id);
    let n = 0;
    for (const { P } of need) {
      if (n >= 2) break;
      const free = L.filter((d) => !this.busy(d) && d.strength > 0.45 && w.t - (this.movedAt.get(d.id) ?? -99) > 25 && !(d.order.prov === P.id) && !(w.t - d.lastHitAt < 8 && dist(d.c, P) > 110) && this.foeAt(d.c, 90) < 10).sort((a, b) => dist(a.c, P) - dist(b.c, P) || a.id - b.id);
      const d = free[0];
      if (!d || dist(d.c, P) > 560) continue;
      const k: Order = this.foeAt(P, 40) > 3 && w.t - P.takenAt > 5 && P.taker >= 0 ? { k: "hold", d: d.id, prov: P.id } : { k: "hold", d: d.id, prov: P.id, stand: P.kind === "base" };
      if (!this.do(k)) continue;
      n++;
      this.movedAt.set(d.id, w.t);
      this.drop(d.id);
      this.note(`${d.name} về giữ ${P.name}.`);
    }
  }
  private drop(id: number): void {
    if (!this.plan) return;
    this.plan.team = this.plan.team.filter((i) => i !== id);
    if (!this.plan.team.length) this.plan = null;
  }

  // ---------- đánh ----------
  private get odds(): number {
    return FOE.odds[this.setup.temper] - this.setup.level * FOE.oddsLevel;
  }
  private guess(P: Province): number {
    const { w, side } = this;
    const seen = this.foeAt(P, 95);
    const fresh = w.recon.looked(side, P) > w.t - 60 || w.near(side, P.x, P.z, 80).length > 0;
    if (P.owner < 0) return Math.max(2, seen);
    return fresh ? Math.max(3, seen) : Math.max(seen, P.kind === "base" ? 20 : P.value >= 4 ? 13 : 7);
  }
  private splits(P: Province): boolean {
    // bỏ vùng này đi thì đất địch có bị cắt làm đôi không
    const { w, side } = this;
    const L = w.provs.filter((q) => q.owner === 1 - side && q.id !== P.id && !w.peace.has(q.nation));
    if (L.length < 3) return false;
    const seen = new Set([L[0].id]);
    const Q = [L[0]];
    while (Q.length) for (const i of Q.pop()!.near) if (!seen.has(i) && i !== P.id && w.provs[i].owner === 1 - side) (seen.add(i), Q.push(w.provs[i]));
    return seen.size < L.length;
  }
  private pick(L: Division[], mode: string): Campaign | null {
    const { w, side } = this;
    const fit = L.filter((d) => d.strength > 0.6 && Math.min(d.sup.fuel, d.sup.ammo) > d.supMax * 0.45 && d.order.k !== "attack" && d.plan?.k !== "retreat");
    // luôn chừa một sư đoàn làm dự bị khi có từ ba trở lên
    const home = w.homes[side];
    if (L.length >= 3 && this.setup.temper !== "bold") {
      const r = [...L].sort((a, b) => dist(a.c, home) - dist(b.c, home) || a.id - b.id)[0];
      this.reserve = r.id;
    } else this.reserve = -1;
    const urgent = w.lead?.side === 1 - side || w.portLead?.side === 1 - side;
    const F = fit.filter((d) => d.id !== this.reserve || urgent);
    if (!F.length) return null;
    let best: (Campaign & { score: number }) | null = null;
    for (const P of w.provs) {
      if (P.owner === side || (P.owner >= 0 && w.peace.has(P.nation)) || w.t < P.burnUntil) continue;
      if (mode === "defend" && w.t - P.takenAt > 240) continue;
      if (!P.near.some((i) => w.provs[i].owner === side) && !F.some((d) => dist(d.c, P) < 150)) continue;
      const foe = this.guess(P);
      const team = [...F].sort((a, b) => dist(a.c, P) - dist(b.c, P) || a.id - b.id);
      const T: Division[] = [];
      let own = 0;
      for (const d of team) {
        if (own >= foe * this.odds * 1.15 || T.length > 3) break;
        T.push(d);
        own += d.power;
      }
      const ratio = own / foe;
      if (ratio < this.odds && !urgent) continue;
      const far = T.reduce((s, d) => s + dist(d.c, P), 0) / T.length;
      const choke = w.structs.some((s) => s.prov === P.id && s.hp > 0 && (s.kind === "depot" || s.kind === "station" || s.kind === "port" || s.kind === "airbase")) && P.owner >= 0;
      const split = P.owner >= 0 && this.splits(P);
      const weak = [...w.recon.sights[side].values()].some((s) => dist(s, P) < 90 && s.size <= 1 && w.t - s.t < 60);
      const kind: CampaignKind = split ? "split" : P.value >= 4 ? "city" : choke ? "choke" : weak ? "grind" : "city";
      const taste = { bold: { city: 8, split: 12, choke: 0, grind: 4, fort: 0, landing: 6 }, steady: { city: 10, split: 6, choke: 10, grind: 8, fort: 6, landing: 0 }, cunning: { city: 4, split: 12, choke: 14, grind: 6, fort: 0, landing: 10 } }[this.setup.temper][kind];
      const score = P.value * 9 + (P.owner < 0 ? 14 : 0) + Math.min(ratio, 3) * 8 + (split ? 18 : 0) + (choke ? 10 : 0) + (P.kind === "base" ? 22 : 0) + taste - far * 0.09 - (this.lessons.get(P.id) ?? 0) * 16 + w.rng.next() * 7 + (urgent && P.owner === 1 - side ? 30 : 0);
      if (!best || score > best.score) best = { kind, prov: P.id, team: T.map((d) => d.id), stage: "gather", t0: w.t, at: w.t, power: own, score };
    }
    return best;
  }
  private campaign(L: Division[], mode: string): void {
    const { w, side } = this;
    const C = this.plan;
    if (!C) {
      if (w.t < 12 + side) return;
      const n = this.pick(L, mode);
      if (!n) return;
      this.plan = n;
      const P = w.provs[n.prov];
      this.note(`Chiến dịch ${CAMPAIGN_NAME[n.kind]}: ${P.name}, ${n.team.length} sư đoàn.`);
      const near = P.near.map((i) => w.provs[i]).filter((q) => q.owner === side);
      for (const id of n.team) {
        const d = w.divs[id];
        if (dist(d.c, P) < 170 || !near.length) continue;
        const g = near.reduce((a, b) => (dist(b, d.c) + dist(b, P) < dist(a, d.c) + dist(a, P) ? b : a));
        if (d.order.prov !== g.id && dist(d.c, g) > 60) this.do({ k: "hold", d: id, prov: g.id });
        this.movedAt.set(id, w.t);
      }
      return;
    }
    const P = w.provs[C.prov];
    const T = C.team.map((i) => w.divs[i]).filter((d) => d && !d.dead && !d.away && d.plan?.k !== "retreat");
    C.team = T.map((d) => d.id);
    if (!T.length) {
      this.lessons.set(C.prov, (this.lessons.get(C.prov) ?? 0) + 1);
      this.plan = null;
      return;
    }
    if (P.owner === side) {
      this.note(`Đã lấy ${P.name}.`);
      this.lessons.delete(P.id);
      this.plan = null;
      return;
    }
    if (C.stage === "gather") {
      const ready = T.every((d) => dist(d.c, P) < 190 || d.plan?.k !== "march");
      if (ready || w.t - C.at > 80) {
        C.stage = "prep";
        C.at = w.t;
        if (P.owner >= 0) {
          this.do({ k: "scan", x: P.x, z: P.z });
          this.softStrike(P);
        }
      }
      return;
    }
    if (C.stage === "prep") {
      if (w.t - C.at < (P.owner >= 0 ? 16 : 3)) return;
      const own = T.reduce((s, d) => s + d.power, 0);
      const foe = this.guess(P);
      const urgent = w.lead?.side === 1 - side;
      if (own < foe * this.odds * 0.8 && !urgent) {
        // trinh sát cho thấy địch đông hơn tưởng: bỏ, chọn chỗ khác
        this.note(`${P.name} có đông địch hơn tưởng, thôi.`);
        this.lessons.set(P.id, (this.lessons.get(P.id) ?? 0) + 0.5);
        this.plan = null;
        return;
      }
      C.stage = "go";
      C.at = w.t;
      C.power = own;
      for (const d of T) this.do({ k: "attack", d: d.id, prov: P.id, night: this.setup.temper === "cunning" && !w.night && w.sky.hour > 14 });
      this.note(`Mở màn đánh ${P.name}.`);
      return;
    }
    const own = T.reduce((s, d) => s + d.power, 0);
    if (own < C.power * 0.5 || w.t - C.at > 260) {
      this.lessons.set(P.id, (this.lessons.get(P.id) ?? 0) + 1);
      this.note(`Đánh ${P.name} không xong, dừng.`);
      const back = P.near.map((i) => w.provs[i]).filter((q) => q.owner === side)[0];
      for (const d of T) if (back) this.do({ k: "retreat", d: d.id, prov: back.id });
      this.plan = null;
      return;
    }
    for (const d of T) if (d.order.k !== "attack" && d.plan?.hold && w.t - C.at > 12) this.do({ k: "attack", d: d.id, prov: P.id });
    // đang thắng thế mà còn dự bị thì tung ra
    if (this.reserve >= 0 && w.t - C.at > 45 && own > this.foeAt(P) * 1.2 && this.setup.level > 0) {
      const r = w.divs[this.reserve];
      if (r && !r.dead && r.order.k !== "attack" && this.foeAt(r.c, 130) < 6 && this.do({ k: "attack", d: r.id, prov: P.id })) {
        C.team.push(r.id);
        this.reserve = -1;
        this.note(`${r.name} vào trận.`);
      }
    }
  }

  // ---------- trên trời, tên lửa ----------
  private softStrike(P: Province): void {
    const { w, side } = this;
    for (const K of w.air.wings) {
      if (K.side !== side || K.dead || K.strike) continue;
      const m = w.air.cluster(side);
      if (m && dist(m, P) < 120) {
        if (w.air.order(K, m) === "") return;
      }
    }
  }
  private air(): void {
    const { w, side } = this;
    if (w.t < this.strikeAt) return;
    this.strikeAt = w.t + FOE.strike.every;
    for (const K of w.air.wings) {
      if (K.side !== side || K.dead || K.strike || w.air.ready(K, "valk").length < 2) continue;
      let best: { s: number; i: number } | null = null;
      for (const s of w.structs) {
        if (s.side !== 1 - side || s.hp <= 0 || w.peace.has(s.nation) || s.seen[side] < 0) continue;
        const v = { depot: 30, station: 32, airbase: 34, arsenal: 40, tech: 60, energy: 62, radar: 18, sam: 10 }[s.kind as string] ?? 0;
        if (!v) continue;
        const p = w.air.plan(K, { x: s.x, z: s.z, name: s.name, struct: s.i });
        if (!p.ok) continue;
        const score = v - (p.loss / p.n) * 70 + (this.plan?.kind === "choke" && dist(s, w.provs[this.plan.prov]) < 220 ? 16 : 0) + w.rng.next() * 6;
        if (score > 16 && (!best || score > best.s)) best = { s: score, i: s.i };
      }
      if (best) {
        const s = w.structs[best.i];
        this.do({ k: "strike", wing: K.id, x: s.x, z: s.z, struct: s.i });
        this.strikeAt = w.t + FOE.strike.rest;
        return;
      }
    }
    this.orbital();
  }
  /** Bắn vào thứ đứng yên đáng giá nhất mà phe này đã thấy; chỗ sắp đánh tới thì ưu tiên phòng không ở đó. */
  private orbital(): void {
    const { w, side } = this;
    if (!w.orbital.pick(side)) return;
    let best: { s: number; i: number } | null = null;
    for (const s of w.structs) {
      if (s.side !== 1 - side || s.hp <= 0 || w.peace.has(s.nation) || s.seen[side] < 0 || !w.orbital.pick(side, s)) continue;
      const v = { tech: 60, energy: 62, arsenal: 50, airbase: 36, station: 30, depot: 32, sam: 30, radar: 24 }[s.kind as string] ?? 0;
      const score = v + (v && this.plan && dist(s, w.provs[this.plan.prov]) < 140 ? 24 : 0);
      if (score > 0 && (!best || score > best.s)) best = { s: score, i: s.i };
    }
    if (!best) return;
    const t = w.structs[best.i];
    const l = w.orbital.pick(side, t);
    if (l) this.do({ k: "orbital", id: l.id, act: "fire", x: t.x, z: t.z, struct: t.i });
  }

  // ---------- tiền ----------
  private spot(kind: StructKind): P2 | null {
    const { w, side } = this;
    const c = w.structs.find((s) => s.side === side && s.kind === "hq") ?? w.homes[side];
    for (let r = 45; r < 170; r += 18)
      for (let i = 0; i < 14; i++) {
        const a = (i * 6.2831853) / 14 + r;
        const x = clamp(c.x + dsin(a) * r, 14, w.map.w - 14);
        const z = clamp(c.z + dcos(a) * r, 14, w.map.h - 14);
        if (!whyNotBuild(w, side, kind, x, z)) return { x, z };
      }
    return null;
  }
  private build(kind: StructKind): boolean {
    const p = this.spot(kind);
    return !!p && this.do({ k: "build", kind, x: p.x, z: p.z });
  }
  private buy(): void {
    const { w, side } = this;
    const S = w.sides[side];
    if (w.t < this.buyAt) return;
    this.buyAt = w.t + FOE.buy.every;
    const has = (k: StructKind): boolean => w.structs.some((s) => s.side === side && s.kind === k && !s.gone);
    if (!w.nukes.why(side)) {
      this.nuke();
      return;
    }
    const slots = slotsUsed(w, side);
    const want = this.setup.level > 1 ? SLOTS : this.setup.level > 0 ? FOE.buy.slots.normal : FOE.buy.slots.easy;
    if (slots < want && S.money > FOE.buy.army) {
      const G = freeGenerals(w, side).filter((g) => GENERALS[g].branch === "land");
      const g = G[Math.floor(w.rng.next() * G.length)] ?? "Duty Officer";
      const armor = w.divs.filter((d) => d.side === side && !d.dead && d.template === "armor").length;
      const t = GENERALS[g].good === "infantry" || GENERALS[g].good === "grit" ? "infantry" : GENERALS[g].good === "armor" && armor < 2 ? "armor" : "mixed";
      if (S.money > DIVISIONS[t].cost + GENERAL_COST.named && this.do({ k: "raise", template: t, general: g })) this.note(`Lập thêm một sư đoàn ${DIVISIONS[t].name.toLowerCase()}.`);
      return;
    }
    if (!has("radar") && S.money > FOE.buy.radar) return void this.build("radar");
    if (!has("sam") && S.money > FOE.buy.sam && w.air.wings.some((k) => k.side !== side && !k.dead)) return void this.build("sam");
    if (!has("recon") && !has("airbase") && S.money > FOE.buy.recon) return void this.build("recon");
    if (this.setup.level > 0 && w.t > FOE.buy.bigFrom && S.money > FOE.buy.big) {
      if (!has("arsenal")) return void this.build("arsenal");
      if (w.orbital.count(side) < this.setup.level && !w.orbital.whyNotBuy(side)) return void this.do({ k: "launcher" });
      if (w.nukes.allowed[side] && !has("tech")) return void this.build("tech");
      if (w.nukes.allowed[side] && !has("energy")) return void this.build("energy");
    }
  }
  /** Chỉ bắn khi đang thua điểm hoặc đã quá phút 16, và không bắn gần nhà mình. */
  private nuke(): void {
    const { w, side } = this;
    if (w.t < NUKE.from + FOE.nuke.wait || !(w.lead?.side === 1 - side || w.t > FOE.nuke.late)) return;
    let best: Province | null = null;
    let m = 18;
    for (const P of w.provs) {
      if (P.owner !== 1 - side || w.peace.has(P.nation) || dist(P, w.homes[side]) < FOE.nuke.home || w.near(side, P.x, P.z, 200).length > 4) continue;
      const v = this.foeAt(P, 130) + P.value * 3;
      if (v > m) {
        m = v;
        best = P;
      }
    }
    if (best && w.structs.some((s) => s.side === side && s.kind === "energy" && working(w, s))) this.do({ k: "nuke", x: best.x, z: best.z });
  }
}
