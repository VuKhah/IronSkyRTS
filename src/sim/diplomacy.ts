/** NGOẠI GIAO: hai nước nhỏ có thiện cảm riêng với từng phe, ba loại hiệp định, và mỗi nước tối đa một yêu cầu trong hai ngày. */
import { dist } from "./fmath";
import type { Nation, Side } from "./types";
import type { World } from "./world";

export type Treaty = "pact" | "transit" | "defence";
export const TREATIES: Record<Treaty, { name: string; about: string; need: number }> = {
  pact: { name: "Không xâm phạm", about: "Hai bên không bắn nhau.", need: 40 },
  transit: { name: "Quá cảnh", about: "Quân ta đi qua đất họ, dùng đường và cảng của họ.", need: 60 },
  defence: { name: "Phòng thủ chung", about: "Quân họ đánh cùng ta.", need: 80 }
};
export interface Ask {
  id: number;
  nation: Nation;
  side: Side;
  text: string;
  kind: "money" | "leave" | "protect";
  need: number;
  prov: number;
  until: number;
  gain: number;
  state: "open" | "done" | "missed";
}
export interface Country {
  nation: Nation;
  name: string;
  /** thiện cảm với phe 0 và phe 1, 0..100 */
  mood: [number, number];
  treaty: [Treaty | null, Treaty | null];
  /** đã tiêu bao nhiêu lần để mua thiện cảm */
  bought: [number, number];
  askAt: number;
  /** đang đánh với phe nào */
  enemy: Side | -1;
}

export class Diplomacy {
  readonly countries: Country[] = [];
  asks: Ask[] = [];
  private id = 0;
  constructor(private readonly w: World) {}

  add(nation: Nation, name: string, mood: [number, number], enemy: Side | -1 = -1): Country {
    const c: Country = { nation, name, mood, treaty: [null, null], bought: [0, 0], askAt: 60, enemy };
    this.countries.push(c);
    if (enemy < 0) this.w.peace.add(nation);
    else this.w.peace.delete(nation);
    return c;
  }
  of(nation: Nation): Country | undefined {
    return this.countries.find((c) => c.nation === nation);
  }
  change(nation: Nation, side: Side, d: number, why = ""): void {
    const c = this.of(nation);
    if (!c) return;
    c.mood[side] = Math.max(0, Math.min(100, c.mood[side] + d));
    this.w.ev.push({ k: "mood", id: nation, side, n: d, text: why });
  }
  giftCost(c: Country, side: Side): number {
    return Math.round(60 * (1 + c.bought[side] * 0.6));
  }
  gift(side: Side, nation: Nation): string {
    const c = this.of(nation);
    const S = this.w.sides[side];
    if (!c) return "Không có nước này.";
    const cost = this.giftCost(c, side);
    if (S.money < cost) return `Thiếu quân phí: cần ${cost}.`;
    S.money -= cost;
    S.spent += cost;
    c.bought[side]++;
    this.change(nation, side, 8, "Viện trợ");
    return "";
  }
  offer(side: Side, nation: Nation, t: Treaty): string {
    const { w } = this;
    const c = this.of(nation);
    if (!c) return "Không có nước này.";
    if (c.treaty[side] === t) return "Đã ký rồi.";
    if (c.mood[side] < TREATIES[t].need) return `${c.name} chưa tin ta. Cần thiện cảm ${TREATIES[t].need}.`;
    if (w.sides[side].rep < 40) return `${c.name} không ký với một phe bị coi là ${w.sides[side].rep < 20 ? "độc tài" : "kẻ ác"}.`;
    c.treaty[side] = t;
    if (c.enemy === (1 - side) || t !== "defence") {
      c.enemy = -1;
      w.peace.add(nation);
    }
    if (t === "defence") {
      c.enemy = (1 - side) as Side;
      for (const p of w.provs) if (p.nation === nation) p.owner = side;
      for (const s of w.structs) if (s.nation === nation) s.side = side;
      w.peace.delete(nation);
    }
    w.news(null, "treaty", `${c.name} ký hiệp định ${TREATIES[t].name.toLowerCase()} với ${side ? "địch" : "ta"}.`, 7);
    w.ev.push({ k: "treaty", id: nation, side, kind: t });
    return "";
  }
  /** Phe này vừa bắn vào nước đang đứng ngoài: họ thành địch, danh tiếng rơi. */
  betray(side: Side, nation: Nation): void {
    const { w } = this;
    const c = this.of(nation);
    if (!c || c.enemy === side) return;
    c.enemy = side;
    c.treaty = [null, null];
    c.mood[side] = 0;
    w.peace.delete(nation);
    w.sides[side].rep = Math.min(w.sides[side].rep, 30);
    w.news(null, "betray", `${c.name} tuyên chiến với ${side ? "địch" : "ta"}.`, 8);
  }
  answer(side: Side, id: number, yes: boolean): string {
    const { w } = this;
    const a = this.asks.find((q) => q.id === id && q.side === side && q.state === "open");
    if (!a) return "Yêu cầu này đã hết hạn.";
    if (!yes) {
      a.state = "missed";
      this.change(a.nation, side, -4, "Từ chối");
      return "";
    }
    if (a.kind === "money") {
      const S = w.sides[side];
      if (S.money < a.need) return `Thiếu quân phí: cần ${a.need}.`;
      S.money -= a.need;
      S.spent += a.need;
      this.done(a);
    }
    return "";
  }
  private done(a: Ask): void {
    a.state = "done";
    this.change(a.nation, a.side, a.gain, "Giữ lời");
    this.w.news(a.side, "ask", `${this.of(a.nation)!.name} ghi nhận: ta đã giữ lời.`, 5);
  }
  /** Mỗi giây. */
  tick(): void {
    const { w } = this;
    for (const a of this.asks) {
      if (a.state !== "open") continue;
      const P = w.provs[a.prov];
      if (a.kind === "leave" && P && !w.divs.some((d) => d.side === a.side && !d.dead && dist(d.c, P) < 60)) this.done(a);
      else if (a.kind === "protect" && P && w.t > a.until - 1 && P.nation === a.nation && P.owner !== 1 - a.side) this.done(a);
      else if (w.t > a.until) {
        a.state = "missed";
        this.change(a.nation, a.side, -6, "Lỡ hẹn");
      }
    }
    this.asks = this.asks.filter((a) => a.state === "open" || w.t < a.until + 20);
    for (const c of this.countries) {
      if (c.enemy >= 0 || w.t < c.askAt) continue;
      c.askAt = w.t + 180;
      for (const side of [0, 1] as const) {
        if (w.brains[side]) continue;
        const P = w.provs.find((p) => p.nation === c.nation);
        const near = P && w.divs.some((d) => d.side === side && !d.dead && dist(d.c, P) < 60);
        const ask: Ask = near && P
          ? { id: ++this.id, nation: c.nation, side, kind: "leave", need: 0, prov: P.id, until: w.t + 90, gain: 10, state: "open", text: `${c.name} xin quân ta rời ${P.name}.` }
          : { id: ++this.id, nation: c.nation, side, kind: "money", need: 80, prov: -1, until: w.t + 90, gain: 12, state: "open", text: `${c.name} xin 80 quân phí lương thực cho dân.` };
        this.asks.push(ask);
        w.news(side, "ask", ask.text, 5);
      }
    }
  }
}
