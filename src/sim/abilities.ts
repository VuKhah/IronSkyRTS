/** Chiêu thức của Tư lệnh. Mỗi chiêu một mặt xấu, và có thời gian nghỉ. */
import { ABILITIES, type AbilityId, AID, REPAIR, SURGE } from "../content/abilities";
import { REP } from "../content/rules";
import { STRUCT_FIX } from "../content/structures";
import { working } from "./bases";
import { dist, len } from "./fmath";
import type { Side } from "./types";
import type { World } from "./world";

interface Zone {
  id: AbilityId;
  side: Side;
  x: number;
  z: number;
  r: number;
  from: number;
  until: number;
}

export class Abilities {
  zones: Zone[] = [];
  readonly readyAt: [Partial<Record<AbilityId, number>>, Partial<Record<AbilityId, number>>] = [{}, {}];
  /** chiêu nào màn này cho dùng; rỗng là tất cả */
  readonly allowed = new Set<AbilityId>(["repair", "surge", "emp", "aid", "justice"]);
  /** ray, cầu, ga ở ngoài vòng sửa thì ngừng tự hồi tới lúc này */
  readonly slowUntil: [number, number] = [-1, -1];
  private readonly aidUntil: [number, number] = [-1, -1];
  private readonly fixedAt = new Map<number, number>();

  constructor(private readonly w: World) {}

  why(side: Side, id: AbilityId): string {
    const { w } = this;
    const A = ABILITIES[id];
    if (!this.allowed.has(id)) return "Màn này chưa dùng được.";
    if (A.need && !w.structs.some((s) => s.side === side && s.kind === A.need && working(w, s))) return A.need === "energy" ? "Cần Nhà Năng Lượng." : "Cần Nhà Công Nghệ.";
    const at = this.readyAt[side][id] ?? -1;
    if (w.t < at) return at - w.t > 900 ? "Đã dùng rồi." : `Chờ ${Math.ceil(at - w.t)} giây nữa.`;
    if (id === "justice" && w.sides[1 - side].rep >= REP.tyrant) return "Chỉ dùng được khi địch bị coi là Độc tài.";
    if (id === "justice" && w.sides[side].rep < REP.bad) return "Danh tiếng của ta chưa đủ tốt.";
    return "";
  }
  use(side: Side, id: AbilityId, x = 0, z = 0): string {
    const { w } = this;
    const no = this.why(side, id);
    if (no) return no;
    const A = ABILITIES[id];
    const S = w.sides[side];
    this.readyAt[side][id] = w.t + A.rest;
    if (id === "justice") {
      S.justiceUntil = w.t + A.time;
      S.justiceUsed = true;
      w.news(side, "ability", "Chính nghĩa đứng về phía ta. Toàn quân tiến lên!", 6);
    } else if (id === "aid") {
      S.money += AID.money;
      this.aidUntil[side] = w.t + A.time;
      S.scale.aid = (S.scale.aid ?? 1) * AID.keep;
      w.news(side, "ability", `Đã nhận ${AID.money} quân phí. Viện trợ giảm trong ${Math.round(A.time / 60)} phút.`, 4);
    } else {
      this.zones.push({ id, side, x, z, r: A.r, from: w.t, until: w.t + A.time });
      if (id === "repair") this.slowUntil[side] = w.t + A.time + REPAIR.pause;
      if (id === "emp") {
        for (const s of w.structs) if (len(s.x - x, s.z - z) < A.r && (s.kind === "radar" || s.kind === "sam" || s.kind === "flak" || s.kind === "tower" || s.kind === "coast")) s.offUntil = Math.max(s.offUntil, w.t + A.time);
        for (const u of w.units) if (u.kind === "aa" && u.up && len(u.x - x, u.z - z) < A.r) w.air.flak.bat(u.id).dark = w.t + A.time;
        w.news((1 - side) as Side, "ability", "Xung điện từ! Ra đa của ta trong vùng đó đã tắt.", 6, x, z);
      }
      w.news(side, "ability", `${A.name}: bắt đầu.`, 3, x, z);
    }
    w.ev.push({ k: "ability", kind: id, x, z, r: A.r, side });
    return "";
  }
  /** Phòng thủ cố định ở đây bắn nhanh chậm thế nào. */
  fire(side: Side | -1, x: number, z: number): number {
    let k = 1;
    for (const q of this.zones) if (q.id === "surge" && q.side === side && len(q.x - x, q.z - z) < q.r) k = this.w.t < q.until ? SURGE.on : SURGE.off;
    return k;
  }
  /** Mỗi giây. */
  tick(): void {
    const { w } = this;
    for (const s of [0, 1] as const)
      if (this.aidUntil[s] > 0 && w.t > this.aidUntil[s]) {
        this.aidUntil[s] = -1;
        w.sides[s].scale.aid = (w.sides[s].scale.aid ?? 1) / AID.keep;
      }
    for (const q of this.zones) {
      if (q.id !== "repair" || w.t > q.until) continue;
      for (const s of w.structs) {
        if (s.side !== q.side || s.gone || s.hp >= s.hp0 || dist(s, q) > q.r) continue;
        const last = this.fixedAt.get(s.i) ?? -99;
        if (last < q.from && w.t - last < REPAIR.again) continue;
        this.fixedAt.set(s.i, w.t);
        s.hp = Math.min(s.hp0, s.hp + s.hp0 * REPAIR.rate);
        if (!s.ok && s.hp > s.hp0 * STRUCT_FIX.back) {
          s.ok = true;
          w.ev.push({ k: "structup", id: s.i, x: s.x, z: s.z, side: q.side, text: s.name });
        }
      }
      for (const b of w.map.bridges) if (dist(b, q) < q.r + 10) b.ok ? (b.hp = Math.min(b.hp0, b.hp + b.hp0 * REPAIR.rate)) : (b.fix += 1);
      for (const l of w.supply.links) if (w.t < l.cutUntil && l.way.near(q.x, q.z).d < q.r) l.cutUntil -= 1;
    }
    this.zones = this.zones.filter((q) => w.t < q.until + (q.id === "surge" ? SURGE.after : 0));
  }
}
