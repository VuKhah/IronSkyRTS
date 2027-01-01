/**
 * XE TÊN LỬA QUỸ ĐẠO: thuộc thẳng Tư lệnh, không tốn suất. Tư lệnh chỉ chỗ, xe dựng bệ rồi phóng.
 * Quả đạn vọt khỏi tầm nhìn rồi rơi gần thẳng đứng, nên chỉ tên lửa phòng không ở gần mục tiêu mới chặn được.
 * Phóng là lộ chỗ: phóng xong xe tự thu bệ và chạy đi nấp.
 */
import type { Tags } from "../content/tags";
import { working } from "./bases";
import { dig, explode } from "./combat";
import { shield } from "./effects";
import type { Missile } from "./flak";
import { clamp, datan2, dcos, dist, dsin, len, type P2, wrap } from "./fmath";
import type { Pt } from "./mapdef";
import type { Side } from "./types";
import { DT, type World } from "./world";

/** Số tạm. Một đơn vị dài là 10 m, thời gian tính bằng giây. */
export const ORBITAL = {
  max: 2, cost: 160, time: 30,
  /** mỗi quả: quân phí, và một quả trong kho */
  shot: 60,
  near: 150,
  raise: 10, fly: 12, fold: 8, reload: 90,
  speed: 8, hp: 130,
  /** vòng nổ, sát thương lính, sát thương xe */
  r: 14, men: 260, cars: 200,
  /** lệch bao nhiêu khi có mắt nhìn gần mục tiêu, khi không có */
  sharp: 2, blind: 11,
  high: 400, fall: 3.5
} as const;

export interface OrbitalAim extends P2 {
  struct?: number;
  bridge?: number;
  ship?: number;
}
export const LAUNCHER_TAGS: Tags = ["Lục quân"];
export type LauncherState = "idle" | "move" | "raise" | "fold";
export interface Launcher {
  id: number;
  side: Side;
  x: number;
  z: number;
  px: number;
  pz: number;
  a: number;
  pa: number;
  hp: number;
  dead: boolean;
  state: LauncherState;
  /** việc đang làm xong lúc nào */
  until: number;
  /** bệ dựng tới đâu: 0 nằm, 1 đứng (phần vẽ đọc) */
  up: number;
  readyAt: number;
  path: Pt[];
  i: number;
  aim: OrbitalAim | null;
  /** được bảo dời trong lúc thu bệ: thu xong mới chạy */
  next: P2 | null;
  /** địch thấy lần cuối lúc nào, ở đâu; -1 là chưa */
  seenAt: number;
  sx: number;
  sz: number;
  fledAt: number;
}
interface Shot {
  side: Side;
  x: number;
  z: number;
  /** giờ rơi xuống đất */
  at: number;
  from: P2;
  bridge: number;
}

export class Orbitals {
  readonly list: Launcher[] = [];
  /** xe đang lắp ở Nhà Tác Đạn */
  buying: { side: Side; at: number }[] = [];
  readonly shots: Shot[] = [];
  private readonly flying = new Map<Missile, Shot>();
  constructor(private readonly w: World) {}

  // ---------- mua ----------
  private yard(side: Side): P2 | null {
    const s = this.w.structs.find((q) => q.side === side && q.kind === "arsenal" && working(this.w, q));
    return s ? { x: s.x, z: s.z } : null;
  }
  count(side: Side): number {
    return this.list.filter((l) => l.side === side && !l.dead).length + this.buying.filter((b) => b.side === side).length;
  }
  whyNotBuy(side: Side): string {
    if (!this.yard(side)) return "Cần Nhà Tác Đạn.";
    if (this.count(side) >= ORBITAL.max) return `Đã đủ ${ORBITAL.max} xe.`;
    if (this.w.sides[side].money < ORBITAL.cost) return `Thiếu quân phí: cần ${ORBITAL.cost}.`;
    return "";
  }
  buy(side: Side): string {
    const no = this.whyNotBuy(side);
    if (no) return no;
    const S = this.w.sides[side];
    S.money -= ORBITAL.cost;
    S.spent += ORBITAL.cost;
    this.buying.push({ side, at: this.w.t + ORBITAL.time });
    return "";
  }
  add(side: Side, x: number, z: number): Launcher {
    const p = this.w.map.snap(0, x, z, 50);
    const a = side ? -1.5707963 : 1.5707963;
    const l: Launcher = { id: this.list.length, side, x: p.x, z: p.z, px: p.x, pz: p.z, a, pa: a, hp: ORBITAL.hp, dead: false, state: "idle", until: 0, up: 0, readyAt: 0, path: [], i: 0, aim: null, next: null, seenAt: -1, sx: 0, sz: 0, fledAt: -99 };
    this.list.push(l);
    return l;
  }
  /** Xe có sẵn đầu ván, đậu cạnh Nhà Tác Đạn. */
  gift(side: Side): void {
    const q = this.yard(side);
    if (q) this.add(side, q.x, q.z + 16);
  }

  // ---------- lệnh ----------
  get(side: Side, id: number): Launcher | undefined {
    const l = this.list[id];
    return l && l.side === side && !l.dead ? l : undefined;
  }
  /** Vì sao chưa phóng được; rỗng là phóng được. Không có mục tiêu thì chỉ xét chiếc xe. */
  why(side: Side, id: number, aim?: P2): string {
    const { w } = this;
    const l = this.get(side, id);
    if (!l) return "Xe này không còn.";
    if (l.state === "raise") return "Đang dựng bệ cho một mục tiêu khác.";
    if (l.state === "fold") return "Đang thu bệ.";
    if (w.t < l.readyAt) return `Nạp tên lửa, còn ${Math.ceil(l.readyAt - w.t)} giây.`;
    if (w.sides[side].missiles < 1) return "Hết tên lửa trong kho.";
    if (w.sides[side].money < ORBITAL.shot) return `Thiếu quân phí: cần ${ORBITAL.shot}.`;
    if (aim && !w.map.inside(aim.x, aim.z)) return "Ngoài rìa bản đồ.";
    if (aim && dist(l, aim) < ORBITAL.near) return "Mục tiêu quá gần xe, phải cách ít nhất 1,5 km.";
    return "";
  }
  /** Xe sẵn sàng hợp nhất để bắn vào một chỗ: chiếc ở gần mục tiêu hơn. */
  pick(side: Side, aim?: P2): Launcher | null {
    let best: Launcher | null = null;
    for (const l of this.list) if (!this.why(side, l.id, aim) && (!best || (aim && dist(l, aim) < dist(best, aim)))) best = l;
    return best;
  }
  /** Chỗ thật của mục tiêu: công trình, cầu, tàu mình đang thấy. */
  private place(side: Side, o: OrbitalAim): OrbitalAim {
    const { w } = this;
    const s = o.struct !== undefined ? w.structs[o.struct] : undefined;
    const b = o.bridge !== undefined ? w.map.bridges[o.bridge] : undefined;
    const c = o.ship !== undefined ? w.navy?.known[side].get(o.ship) : undefined;
    const q = s ?? b ?? c ?? o;
    return { ...o, x: q.x, z: q.z };
  }
  order(side: Side, id: number, act: "fire" | "move" | "stop", o: OrbitalAim): string {
    const { w } = this;
    const l = this.get(side, id);
    if (!l) return "Xe này không còn.";
    if (act === "stop") {
      if (l.state === "raise") this.fold(l);
      l.path = [];
      return "";
    }
    if (!Number.isFinite(o.x) || !Number.isFinite(o.z)) return "Ngoài rìa bản đồ.";
    if (act === "fire") {
      const aim = this.place(side, o);
      const no = this.why(side, id, aim);
      if (no) return no;
      const P = w.provs[w.map.provAt(aim.x, aim.z)];
      const s = aim.struct !== undefined ? w.structs[aim.struct] : null;
      const calm = s ? (w.peace.has(s.nation) && s.side !== side ? s.nation : -1) : P && P.owner >= 0 && P.owner !== side && w.peace.has(P.nation) ? P.nation : -1;
      if (calm >= 0) {
        if (!w.diplomacy) return "Màn này không đánh nước đang đứng ngoài được.";
        w.diplomacy.betray(side, calm);
      }
      l.aim = aim;
      l.path = [];
      l.state = "raise";
      l.until = w.t + ORBITAL.raise;
      return "";
    }
    if (!w.map.inside(o.x, o.z)) return "Ngoài rìa bản đồ.";
    if (l.state === "fold") {
      l.next = { x: o.x, z: o.z };
      return "";
    }
    return this.drive(l, o.x, o.z) ? "" : "Không có đường tới đó.";
  }
  private drive(l: Launcher, x: number, z: number): boolean {
    const p = this.w.map.snap(0, x, z, 50);
    const r = this.w.route(0, l.side, l, p.x, p.z, 5);
    if (!r) return false;
    l.path = r.pts;
    l.i = 0;
    l.aim = null;
    l.state = "move";
    return true;
  }
  private fold(l: Launcher): void {
    l.aim = null;
    l.state = "fold";
    l.until = this.w.t + ORBITAL.fold;
  }

  // ---------- nhịp ----------
  tick(): void {
    const { w } = this;
    if (!this.list.length && !this.buying.length && !this.shots.length && !this.flying.size) return;
    for (const l of this.list) if (!l.dead) this.step(l);
    for (const s of [...this.shots])
      if (w.t >= s.at - ORBITAL.fall) {
        this.shots.splice(this.shots.indexOf(s), 1);
        const d = dist(s.from, s) || 1;
        const ox = ((s.from.x - s.x) / d) * 45;
        const oz = ((s.from.z - s.z) / d) * 45;
        const m = w.air.flak.launch("orbital", s.side, s.x + ox, w.air.flak.floor(s.x, s.z) + ORBITAL.high, s.z + oz, -ox, -ORBITAL.high, -oz);
        m.aim = { x: s.x, y: w.air.flak.floor(s.x, s.z) + 1, z: s.z };
        this.flying.set(m, s);
      }
    for (const [m, s] of this.flying)
      if (m.dead) {
        this.flying.delete(m);
        w.ev.push({ k: "airburst", x: m.x, z: m.z, y: m.y, n: 2 });
        w.news(s.side, "orbitaloff", "Tên lửa quỹ đạo bị bắn hạ ngay trên mục tiêu.", 6, s.x, s.z);
        w.news((1 - s.side) as Side, "orbitaloff", "Phòng không vừa chặn được một quả tên lửa quỹ đạo.", 5, s.x, s.z);
      }
    if (w.tick % 10 !== 7) return;
    for (const b of this.buying)
      if (w.t >= b.at) {
        const q = this.yard(b.side);
        // nhà hỏng thì xe chờ trong xưởng tới khi chạy lại
        if (!q) continue;
        b.at = -1;
        const l = this.add(b.side, q.x, q.z + 16);
        w.news(b.side, "built", "Xe Tên lửa Quỹ đạo đã sẵn sàng.", 4, l.x, l.z);
      }
    this.buying = this.buying.filter((b) => b.at >= 0);
    for (const l of this.list) if (!l.dead) this.guard(l);
  }
  private step(l: Launcher): void {
    const { w } = this;
    l.px = l.x;
    l.pz = l.z;
    l.pa = l.a;
    l.up = clamp(l.up + (l.state === "raise" ? DT / (ORBITAL.raise * 0.8) : -DT / (ORBITAL.fold * 0.8)), 0, 1);
    if (l.state === "raise") {
      if (w.t >= l.until) this.launch(l);
      return;
    }
    if (l.state === "fold") {
      if (w.t < l.until) return;
      l.state = "idle";
      const q = l.next;
      l.next = null;
      if (!q || !this.drive(l, q.x, q.z)) this.hide(l);
      return;
    }
    if (l.state !== "move") return;
    const p = l.path[l.i];
    if (!p) {
      l.state = "idle";
      return;
    }
    const dx = p[0] - l.x;
    const dz = p[1] - l.z;
    const d = len(dx, dz);
    const v = ORBITAL.speed * w.carK * DT * (w.map.road[w.map.cell(l.x, l.z)] > 0 ? 1.3 : 1);
    if (d <= v) {
      l.x = p[0];
      l.z = p[1];
      l.i++;
      return;
    }
    const a = datan2(dx, dz);
    l.a = wrap(l.a + clamp(wrap(a - l.a), -1.8 * DT, 1.8 * DT));
    l.x += (dx / d) * v;
    l.z += (dz / d) * v;
  }
  private launch(l: Launcher): void {
    const { w } = this;
    const S = w.sides[l.side];
    const aim = l.aim;
    this.fold(l);
    if (!aim) return;
    if (S.missiles < 1 || S.money < ORBITAL.shot) {
      w.news(l.side, "orbitaloff", "Xe Tên lửa Quỹ đạo hủy phóng: hết tên lửa hoặc thiếu quân phí.", 5, l.x, l.z);
      return;
    }
    S.missiles--;
    S.money -= ORBITAL.shot;
    S.spent += ORBITAL.shot;
    l.readyAt = w.t + ORBITAL.reload;
    const q = this.place(l.side, aim);
    const sharp = w.recon.scouts.some((s) => s.side === l.side && !s.dead && dist(s, q) < 70) || w.near(l.side, q.x, q.z, 70).length > 0 || w.recon.looked(l.side, q) > w.t - 30;
    const wild = sharp ? ORBITAL.sharp : ORBITAL.blind;
    const x = clamp(q.x + w.rand(-wild, wild), 3, w.map.w - 3);
    const z = clamp(q.z + w.rand(-wild, wild), 3, w.map.h - 3);
    this.shots.push({ side: l.side, x, z, at: w.t + ORBITAL.fly, from: { x: l.x, z: l.z }, bridge: aim.bridge ?? -1 });
    const up = w.air.flak.launch("orbital", l.side, l.x, w.map.ground(l.x, l.z) + 4, l.z, 0, 1, 0);
    up.climb = true;
    this.spot(l);
    w.news((1 - l.side) as Side, "orbital", `Tên lửa quỹ đạo vừa phóng lên gần ${w.provs[w.map.provAt(l.x, l.z)]?.name ?? "đây"}. Chưa rõ nhắm vào đâu.`, 6, l.x, l.z);
  }
  /** Rơi tới đất. Gọi từ hệ tên lửa. */
  explode(m: Missile): void {
    const { w } = this;
    const s = this.flying.get(m);
    this.flying.delete(m);
    const { x, z } = m;
    const load = { side: m.side, x, z, left: 0, until: w.t + 1.5, cars: 0, men: 0, works: 0, houses: 0, bomb: true };
    w.volleys.push(load);
    w.load = load;
    w.ev.push({ k: "boom", x, z, n: 3, kind: "bomb" });
    explode(w, x, z, ORBITAL.r, ORBITAL.men, null, ORBITAL.cars, 1);
    w.load = null;
    w.navy?.blast(x, z, ORBITAL.r, 300, m.side);
    const b = s && s.bridge >= 0 ? w.map.bridges[s.bridge] : undefined;
    if (b?.ok && dist(b, m) < ORBITAL.r) w.supply.hurtBridge(b.i, 30);
    if (!(w.navy && w.navy.sea.at(x, z) > 0)) dig(w, x, z, 5.5, 1.5, true);
  }

  // ---------- lộ, trúng đạn, đi nấp ----------
  private spot(l: Launcher): void {
    l.seenAt = this.w.t;
    l.sx = l.x;
    l.sz = l.z;
  }
  /** Phe này vừa soi một vùng: xe địch nằm trong đó thì lộ. */
  reveal(side: Side, q: P2, r: number): void {
    for (const l of this.list) if (!l.dead && l.side !== side && dist(l, q) < r) this.spot(l);
  }
  /** Xe địch mà phe này thấy trong vòng mấy giây. */
  known(side: Side, age = 25): Launcher[] {
    return this.list.filter((l) => !l.dead && l.side !== side && l.seenAt >= 0 && this.w.t - l.seenAt < age);
  }
  blast(x: number, z: number, R: number, cars: number): void {
    if (!cars) return;
    for (const l of this.list) if (!l.dead) {
      const k = clamp(1.25 - len(l.x - x, l.z - z) / R, 0, 1);
      if (k > 0) this.hurt(l, cars * k * k);
    }
  }
  private hurt(l: Launcher, dmg: number): void {
    const { w } = this;
    if (l.dead || (l.hp -= dmg * shield(LAUNCHER_TAGS, l.state !== "move")) > 0) return;
    l.hp = 0;
    l.dead = true;
    l.aim = null;
    w.news(l.side, "orbitallost", "Mất một Xe Tên lửa Quỹ đạo.", 6, l.x, l.z);
    if (l.seenAt >= 0) w.news((1 - l.side) as Side, "orbitalkill", "Đã diệt một Xe Tên lửa Quỹ đạo của địch.", 6, l.x, l.z);
    w.ev.push({ k: "boom", x: l.x, z: l.z, n: 2 });
    explode(w, l.x, l.z, 5, 60, null, 34);
  }
  /** Mỗi giây: quân địch ở gần thấy thì bắn; xe đang rảnh thì tự chạy. */
  private guard(l: Launcher): void {
    const { w } = this;
    const foe = (1 - l.side) as Side;
    const them = w.near(foe, l.x, l.z, 48 * w.sightK).filter((u) => !w.peace.has(u.nation) && w.sees(u.x, u.z, 2, l.x, l.z, 2.4, 12));
    if (!them.length) return;
    this.spot(l);
    let dmg = 0;
    for (const u of them.slice(0, 6)) dmg += u.kind === "tank" ? 16 : u.kind === "ifv" ? 9 : u.kind === "inf" ? 4 : 0;
    w.ev.push({ k: "mg", id: them[0].id, x: l.x + w.rand(-1, 1), z: l.z + w.rand(-1, 1) });
    this.hurt(l, dmg);
    if (!l.dead && l.state === "idle" && w.t > l.fledAt + 10) this.hide(l);
  }
  /** Tìm chỗ kín cách đây chừng bốn tới bảy trăm mét: trong rừng, xa đường, xa địch đã thấy. */
  private hide(l: Launcher): void {
    const { w } = this;
    l.fledAt = w.t;
    const foes = w.foes(l.side, l.x, l.z, 220, 40);
    const L: { q: P2; s: number }[] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i * 6.2831853) / 12;
      const R = i < 12 ? 42 : 68;
      const q = w.map.snap(0, clamp(l.x + dsin(a) * R, 8, w.map.w - 8), clamp(l.z + dcos(a) * R, 8, w.map.h - 8), 14);
      const c = w.map.cell(q.x, q.z);
      const P = w.provs[w.map.provAt(q.x, q.z)];
      let s = (w.map.inForest(q.x, q.z) ? 30 : 0) - (w.map.road[c] > 0 ? 14 : 0) - (w.map.town[c] > 0 ? 20 : 0) + (P?.owner === l.side ? 15 : -25);
      s -= Math.max(0, 32 - dist(q, l)) * 3;
      for (const e of foes) s -= Math.max(0, 110 - dist(e, q)) * 0.3;
      L.push({ q, s });
    }
    L.sort((a, b) => b.s - a.s);
    for (const { q } of L.slice(0, 4)) if (this.drive(l, q.x, q.z)) return;
  }
  hash(f: (v: number) => void): void {
    for (const l of this.list) {
      f(l.x);
      f(l.z);
      f(l.hp);
    }
  }
}
