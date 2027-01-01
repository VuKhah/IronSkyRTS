/** NHIỆT HẠCH: cảnh báo cả hai bên, rơi trong bảy giây cuối (bắn hạ được), nổ, rồi cháy tới giây chín mươi. Không tướng nào trình nó. */
import { working } from "./bases";
import { hurtMan, hurtVehicle } from "./combat";
import { dist, len } from "./fmath";
import type { Missile } from "./flak";
import type { Side } from "./types";
import type { World } from "./world";

export const NUKE = {
  from: 12 * 60,
  cost: 600,
  /** từ mặt đất / từ tàu ngầm: cảnh báo mấy giây, vòng chết, vòng ngoài */
  land: { warn: 60, r1: 130, r2: 200 },
  sub: { warn: 15, r1: 80, r2: 130 },
  dive: 7,
  burn: 90
} as const;
export interface Pending {
  id: number;
  side: Side;
  x: number;
  z: number;
  r1: number;
  r2: number;
  at: number;
  /** bắn từ công trình nào; phá nó trước giờ bắn thì thôi nổ */
  from: number;
  launched: boolean;
}
export interface Burn {
  x: number;
  z: number;
  r1: number;
  r2: number;
  t0: number;
  until: number;
}

export class Nukes {
  readonly pending: Pending[] = [];
  readonly burns: Burn[] = [];
  /** phe nào được phép dùng (màn chơi quyết), và đã dùng mấy quả */
  readonly allowed: [boolean, boolean] = [false, false];
  readonly used: [number, number] = [0, 0];
  private id = 0;
  private readonly flying = new Map<Missile, Pending>();
  constructor(private readonly w: World) {}

  /** Còn thiếu gì; rỗng là bắn được. */
  why(side: Side): string {
    const { w } = this;
    if (!this.allowed[side]) return "Ta không có đầu đạn nhiệt hạch.";
    const has = (k: string): boolean => w.structs.some((s) => s.side === side && s.kind === k && working(w, s));
    if (w.t < NUKE.from) return `Chỉ dùng được từ phút ${NUKE.from / 60}.`;
    if (!has("energy")) return "Cần Nhà Năng Lượng còn chạy.";
    if (!has("tech")) return "Cần Nhà Công Nghệ còn chạy.";
    if (!has("arsenal")) return "Cần Nhà Tác Đạn còn chạy.";
    if (w.sides[side].money < NUKE.cost) return `Thiếu quân phí: cần ${NUKE.cost}.`;
    if (this.pending.some((p) => p.side === side)) return "Một quả đang trên đường.";
    return "";
  }
  launch(side: Side, x: number, z: number, o: { from?: number; sub?: boolean; free?: boolean } = {}): string {
    const { w } = this;
    if (!o.free) {
      const no = this.why(side);
      if (no) return no;
      w.sides[side].money -= NUKE.cost;
    }
    const K = o.sub ? NUKE.sub : NUKE.land;
    const from = o.from ?? w.structs.findIndex((s) => s.side === side && s.kind === "energy" && s.hp > 0);
    this.pending.push({ id: ++this.id, side, x, z, r1: K.r1, r2: K.r2, at: w.t + K.warn, from, launched: false });
    this.used[side]++;
    w.sides[side].rep = Math.min(w.sides[side].rep, 10);
    const P = w.provs[w.map.provAt(x, z)]?.name ?? "chiến trường";
    w.news((1 - side) as Side, "nuke", `NHIỆT HẠCH! Địch nhắm vào ${P}. Còn ${K.warn} giây.`, 9, x, z);
    w.news(side, "nuke", `Đã phóng. Mục tiêu ${P}. Còn ${K.warn} giây.`, 9, x, z);
    const s = w.structs[from];
    if (s) {
      s.seen[1 - side] = w.t;
      w.ev.push({ k: "found", id: s.i, x: s.x, z: s.z, side: (1 - side) as Side, kind: s.kind, text: s.name, pri: 8 });
    }
    return "";
  }
  tick(): void {
    const { w } = this;
    for (const p of [...this.pending]) {
      const s = p.from >= 0 ? w.structs[p.from] : null;
      if (!p.launched && s && (s.hp <= 0 || s.side !== p.side)) {
        this.drop(p);
        w.news(null, "nukeoff", "Bệ phóng nhiệt hạch đã bị phá. Quả đạn không bao giờ rời mặt đất.", 9, p.x, p.z);
        continue;
      }
      if (!p.launched && w.t >= p.at - NUKE.dive) {
        p.launched = true;
        // từ trên cao rơi chéo xuống trong bảy giây
        const m = w.air.flak.launch("nuke", p.side, p.x - 60, 400, p.z - 40, 60, -400, 40, -1);
        m.aim = { x: p.x, y: w.map.ground(p.x, p.z) + 6, z: p.z };
        this.flying.set(m, p);
      }
    }
    for (const [m, p] of this.flying)
      if (m.dead) {
        this.flying.delete(m);
        if (this.pending.includes(p)) {
          this.drop(p);
          w.news(null, "nukeoff", "Đầu đạn bị bắn hạ trên trời!", 9, p.x, p.z);
          w.ev.push({ k: "airburst", x: m.x, z: m.z, y: m.y, n: 2 });
        }
      }
    for (const b of this.burns) this.burn(b);
    while (this.burns.length && w.t > this.burns[0].until) this.burns.shift();
  }
  private drop(p: Pending): void {
    this.pending.splice(this.pending.indexOf(p), 1);
  }
  explode(m: Missile): void {
    const { w } = this;
    const p = this.flying.get(m);
    if (!p) return;
    this.flying.delete(m);
    this.drop(p);
    const { x, z, r1, r2 } = p;
    w.ev.push({ k: "nuke", x, z, r: r1, n: r2, side: p.side });
    for (const u of w.units) {
      if (u.hp <= 0 || u.ride >= 0) continue;
      const d = len(u.x - x, u.z - z);
      if (d > r2) continue;
      if (d < r1) u.vehicle ? hurtVehicle(w, u, 9999, null, "top") : hurtMan(w, u, 9999, null);
      else {
        const k = 1 - (d - r1) / (r2 - r1);
        u.bn.shakenUntil = w.t + 20;
        u.bn.morale -= 45 / u.bn.full;
        if (u.vehicle) hurtVehicle(w, u, 60 * k, null, "top");
        else if (w.rng.next() < k * 0.8) hurtMan(w, u, 120, null);
      }
    }
    for (const m2 of w.air.planes) if (m2.live && len(m2.x - x, m2.z - z) < r1) m2.hurt(9999, p.side, -1, "nuke");
    for (const s of w.structs) {
      if (s.gone) continue;
      const d = len(s.x - x, s.z - z);
      if (d < r1) {
        s.hp = 0;
        s.ok = false;
        s.gone = s.kind !== "hq";
        w.hurtBy[s.i] = p.side;
        w.ev.push({ k: "structdown", id: s.i, x: s.x, z: s.z, kind: s.kind, text: s.name, pri: 6 });
        w.onStructDown?.(s, p.side);
      } else if (d < r2) s.offUntil = Math.max(s.offUntil, w.t + 90);
    }
    for (const c of w.supply.convoys) if (!c.dead && dist(c, p) < r2) c.dead = true;
    for (const l of w.supply.links) if (!l.gone && l.way.near(x, z).d < r1 * 0.9 && l.by !== "sea") l.gone = true;
    for (const b of w.map.bridges) if (b.ok && len(b.x - x, b.z - z) < r1) w.supply.hurtBridge(b.i, 999);
    w.map.clearForest(x, z, r1);
    for (const P of w.provs) {
      if (P.kind === "base" || len(P.x - x, P.z - z) > r1) continue;
      P.owner = -1;
      P.taker = -1;
      P.hold = 0;
      P.burnUntil = w.t + NUKE.burn;
      P.hurtUntil = w.t + 9999;
      w.ev.push({ k: "prov", id: P.id, x: P.x, z: P.z, text: P.name });
    }
    w.navy?.blast(x, z, r1, 900, p.side);
    w.orbital.blast(x, z, r1, 9999);
    w.map.crater(x, z, 18, 4, true);
    w.ev.push({ k: "crater", x, z, r: 18, ok: true });
    this.burns.push({ x, z, r1, r2, t0: w.t, until: w.t + NUKE.burn });
    w.news(null, "nuked", `Nhiệt hạch nổ ở ${w.provs[w.map.provAt(x, z)]?.name ?? "chiến trường"}.`, 9, x, z);
  }
  /** Mười hai giây đầu không ai vào tâm mà sống; sau đó mất 2% mỗi giây ở tâm, 0,5% ở rìa. */
  private burn(b: Burn): void {
    const { w } = this;
    const early = w.t - b.t0 < 12;
    for (const s of [0, 1] as const)
      for (const u of w.near(s, b.x, b.z, b.r1)) {
        if (u.alt > 2) continue;
        const d = len(u.x - b.x, u.z - b.z) / b.r1;
        const k = early && d < 0.6 ? 0.5 : 0.02 - 0.015 * d;
        if (u.vehicle) hurtVehicle(w, u, u.hp0 * k, null, "top");
        else if (w.rng.next() < k * 1.6) hurtMan(w, u, 200, null);
      }
  }
}
