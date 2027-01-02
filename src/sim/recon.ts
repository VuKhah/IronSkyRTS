/** TRINH SÁT: máy bay quét, đội trinh sát, lùng sục, vệ tinh, thám báo. Và cuốn sổ "ta biết gì về từng sư đoàn địch". */
import { FOE_MEMORY, RECON, RECON_AIR, SCOUT_HIDE, SCOUT_HIT, SIGHT } from "../content/recon";
import { UNITS, type UnitKind } from "../content/units";
import { working } from "./bases";
import { centerOf, clamp, datan2, dcos, dist, dsin, len, type P2, wrap } from "./fmath";
import type { Flyer } from "./flak";
import type { Pt } from "./mapdef";
import type { Path } from "./path";
import type { Side } from "./types";
import { DT, type World } from "./world";

/** Điều phe mình biết về một sư đoàn địch: chỗ thấy cuối, cỡ, hướng. Ký hiệu trên bàn vẽ từ đây. */
export interface Sighting {
  div: number;
  x: number;
  z: number;
  /** thấy lúc nào, đang đi hướng nào, nhanh cỡ nào */
  t: number;
  a: number;
  v: number;
  /** 0 nhỏ, 1 vừa, 2 lớn, 3 rất lớn */
  size: 0 | 1 | 2 | 3;
  power: number;
  kinds: Partial<Record<UnitKind, number>>;
  /** Không quân hay trinh sát nói, hay chính mắt quân bộ thấy */
  firm: boolean;
}
export const SIZE_NAME = ["Nhỏ", "Vừa", "Lớn", "Rất lớn"] as const;

export class Flight implements Flyer {
  y = 26;
  px: number;
  pz: number;
  pa: number;
  a: number;
  v = 0;
  hp: number;
  state: "out" | "over" | "back" | "gone" = "out";
  until = 0;
  readonly prize = RECON_AIR.prize;
  constructor(
    private readonly w: World,
    readonly id: number,
    readonly kind: "scan" | "sweep",
    readonly side: Side,
    public x: number,
    public z: number,
    readonly home: P2,
    readonly goal: P2
  ) {
    this.px = x;
    this.pz = z;
    this.a = this.pa = datan2(goal.x - x, goal.z - z);
    this.hp = kind === "scan" ? RECON.scan.hp : RECON.sweep.hp;
    if (kind === "sweep") this.y = 11;
  }
  get live(): boolean {
    return this.state !== "gone";
  }
  hurt(dmg: number): void {
    if (this.state === "gone") return;
    this.hp -= dmg;
    if (this.hp > 0) return;
    this.state = "gone";
    this.w.ev.push({ k: "planedown", id: -1, x: this.x, z: this.z, y: this.y, side: this.side, kind: this.kind === "scan" ? "scan" : "heli" });
    this.w.news(this.side, "scanlost", this.kind === "scan" ? "Mất một máy bay quét." : "Mất trực thăng lùng sục.", 4, this.x, this.z);
  }
}
export interface Scout {
  id: number;
  side: Side;
  x: number;
  z: number;
  px: number;
  pz: number;
  a: number;
  hp: number;
  path: Pt[];
  i: number;
  job: "go" | "watch" | "mine";
  jobT: number;
  dead: boolean;
  /** lộ tới lúc nào */
  shown: number;
  /** nằm trong vùng lùng sục được bao lâu */
  swept: number;
  /** chỗ được giao; bị bắn phải chạy thì xong lại tìm đường khác tới */
  goal: P2;
  fled: number;
}
export interface Look {
  side: Side;
  kind: "scan" | "team" | "sat" | "sweep";
  x: number;
  z: number;
  r: number;
  t: number;
}
/** Tin mật chép được: có thể thiếu, có thể là tin giả nếu địch đang chống thám báo. */
export interface Tip {
  id: number;
  side: Side;
  t: number;
  text: string;
  prov: number;
  who: string;
  trust: number;
  /** đúng hay giả: chỉ lõi biết, giao diện không được hiện */
  real: boolean;
}

export class Recon {
  readonly sights: [Map<number, Sighting>, Map<number, Sighting>] = [new Map(), new Map()];
  flights: Flight[] = [];
  scouts: Scout[] = [];
  looks: Look[] = [];
  readonly tips: Tip[] = [];
  readonly sats: { side: Side; x: number; z: number; at: number; done: boolean }[] = [];
  readonly spyAt: [number, number] = [-1, -1];
  readonly counterUntil: [number, number] = [-1, -1];
  /** muốn địch tin là ta sắp đánh vào đâu */
  readonly lie: [number, number] = [-1, -1];
  readonly restAt: Record<string, number> = {};
  /** bao nhiêu lần thám báo miễn phí còn lại */
  readonly freeSpy: [number, number] = [0, 0];
  private id = 0;

  constructor(private readonly w: World) {}

  // ---------- đặt lệnh ----------
  private base(side: Side, q: P2): P2 | null {
    let best: P2 | null = null;
    let m = 1e9;
    for (const s of this.w.structs) {
      if (s.side !== side || !working(this.w, s) || (s.kind !== "recon" && s.kind !== "airbase")) continue;
      const d = dist(s, q);
      if (d < m) {
        m = d;
        best = s;
      }
    }
    return best;
  }
  private pay(side: Side, key: string, cost: number, rest: number): string {
    const { w } = this;
    const S = w.sides[side];
    const at = this.restAt[side + key] ?? -1;
    if (w.t < at) return `Chờ ${Math.ceil(at - w.t)} giây nữa.`;
    if (S.money < cost) return `Thiếu quân phí: cần ${cost}.`;
    S.money -= cost;
    S.spent += cost;
    this.restAt[side + key] = w.t + rest;
    return "";
  }
  fly(kind: "scan" | "sweep", side: Side, x: number, z: number): string {
    const { w } = this;
    const from = this.base(side, { x, z });
    if (!from) return "Cần Nhà Trinh Sát hoặc sân bay.";
    if (w.sky.wave === "blizzard" || (w.sky.wave === "storm" && kind === "sweep")) return "Thời tiết này không bay được.";
    const K = RECON[kind];
    const no = this.pay(side, kind, K.cost, K.rest);
    if (no) return no;
    this.flights.push(new Flight(w, ++this.id, kind, side, from.x, from.z, { x: from.x, z: from.z }, { x: clamp(x, 6, w.map.w - 6), z: clamp(z, 6, w.map.h - 6) }));
    return "";
  }
  team(side: Side, x: number, z: number): string {
    const { w } = this;
    if (this.scouts.filter((s) => s.side === side && !s.dead).length >= RECON.team.max) return `Đã có ${RECON.team.max} đội ngoài thực địa.`;
    let from: P2 | null = null;
    let m = 1e9;
    for (const s of w.structs) {
      if (s.side !== side || !working(w, s) || (s.kind !== "recon" && s.kind !== "hq" && s.kind !== "depot" && s.kind !== "station" && s.kind !== "airbase")) continue;
      const d = dist(s, { x, z });
      if (d < m) {
        m = d;
        from = w.map.snap(1, s.x, s.z + 12, 40);
      }
    }
    if (!from) return "Không có chỗ nào để đội trinh sát xuất phát.";
    ({ x, z } = this.perch(side, x, z));
    const r = this.sneak(side, from, x, z);
    if (!r) return "Không có đường bộ tới đó.";
    const no = this.pay(side, "team", RECON.team.cost, RECON.team.rest);
    if (no) return no;
    this.scouts.push({ id: ++this.id, side, x: from.x, z: from.z, px: from.x, pz: from.z, a: 0, hp: RECON.team.hp, path: r.pts, i: 0, job: "go", jobT: 0, dead: false, shown: -1, swept: 0, goal: { x, z }, fled: -99 });
    return "";
  }
  /** Đường đi của đội trinh sát: vòng xa mọi điểm địch đang giữ, dù chưa thấy ai ở đó. */
  private sneak(side: Side, from: P2, x: number, z: number): Path | null {
    const { w } = this;
    const { map } = w;
    const D = w.danger[side].slice();
    const ring = (q: P2, R: number, k: number): void => {
      for (let b = Math.max(0, Math.floor((q.z - R) / 8)); b <= Math.min(map.cz - 1, Math.floor((q.z + R) / 8)); b++)
        for (let a = Math.max(0, Math.floor((q.x - R) / 8)); a <= Math.min(map.cx - 1, Math.floor((q.x + R) / 8)); a++) {
          const d = len((a + 0.5) * 8 - q.x, (b + 0.5) * 8 - q.z);
          if (d < R) D[b * map.cx + a] += k * (1.25 - d / R);
        }
    };
    for (const p of w.provs) if (p.owner === 1 - side && !w.peace.has(p.nation)) ring(p, 58, 2);
    // lính đã thấy tận mắt thì tránh kỹ hơn, đi trong rừng thì gan hơn
    for (const e of w.foes(side, from.x, from.z, 9999, 60)) if (e.kind === "inf") ring(e, 40, 0.6);
    for (let b = 0; b < map.cz; b++) for (let a = 0; a < map.cx; a++) if (D[b * map.cx + a] > 0 && map.inForest((a + 0.5) * 8, (b + 0.5) * 8)) D[b * map.cx + a] *= 0.45;
    return w.paths.find(1, from, x, z, 9, D);
  }
  /** Được bảo tới một chỗ có địch thì đội trinh sát không đi vào sân nhà nó: tìm chỗ kín cách đó chừng bốn trăm mét mà vẫn nhìn được. */
  private perch(side: Side, x: number, z: number): P2 {
    const { w } = this;
    const foe = (1 - side) as Side;
    const hot = w.structs.some((s) => s.side === foe && s.hp > 0 && s.seen[side] >= 0 && dist(s, { x, z }) < 40) || w.foes(side, x, z, 45, 60).length > 0 || w.provs.some((p) => p.owner === foe && dist(p, { x, z }) < 40);
    if (!hot) return { x, z };
    const known = w.foes(side, x, z, 120, 90);
    const mid = w.provs.find((p) => p.owner === foe && dist(p, { x, z }) < 60);
    let best: P2 = { x, z };
    let m = -1e9;
    for (let i = 0; i < 24; i++) {
      const g = (i * 6.2831853) / 12;
      const R = i < 12 ? 43 : 50;
      const q = w.map.snap(1, clamp(x + dsin(g) * R, 6, w.map.w - 6), clamp(z + dcos(g) * R, 6, w.map.h - 6), 12);
      let s = w.map.inForest(q.x, q.z) ? 24 : 0;
      if (w.map.town[w.map.cell(q.x, q.z)] > 0) s -= 40;
      if (w.map.road[w.map.cell(q.x, q.z)] > 0) s -= 14;
      for (const e of known) s -= Math.max(0, 46 - dist(e, q)) * 1.4;
      if (mid) s += Math.min(60, dist(mid, q)) * 0.5;
      s -= Math.abs(dist(q, { x, z }) - 44) * 0.8;
      if (s > m) {
        m = s;
        best = q;
      }
    }
    return best;
  }
  /** Ra lệnh cho một đội đang ngoài thực địa: đi chỗ khác, hoặc đặt mìn ray. */
  order(side: Side, id: number, act: "go" | "mine", x = 0, z = 0): string {
    const s = this.scouts.find((q) => q.id === id && q.side === side && !q.dead);
    if (!s) return "Không còn đội này.";
    if (act === "go") {
      ({ x, z } = this.perch(side, x, z));
      const r = this.sneak(side, s, x, z);
      if (!r) return "Không có đường tới đó.";
      s.path = r.pts;
      s.i = 0;
      s.job = "go";
      s.goal = { x, z };
      return "";
    }
    const l = this.railNear(s);
    if (!l) return "Không có đường ray nào ở gần đội này.";
    s.job = "mine";
    s.jobT = 0;
    return "";
  }
  railNear(s: P2): { link: number; s: number } | null {
    for (const l of this.w.supply.links) {
      if (l.by !== "rail" || l.gone) continue;
      const n = l.way.near(s.x, s.z);
      if (n.d < RECON.team.rail) return { link: l.i, s: n.s };
    }
    return null;
  }
  satellite(side: Side, x: number, z: number): string {
    const { w } = this;
    const has = (k: string): boolean => w.structs.some((s) => s.side === side && s.kind === k && working(w, s));
    if (!has("tech") || !has("energy")) return "Vệ tinh cần cả Nhà Công Nghệ lẫn Nhà Năng Lượng.";
    const no = this.pay(side, "sat", RECON.sat.cost, RECON.sat.rest);
    if (no) return no;
    this.sats.push({ side, x, z, at: w.t + RECON.sat.warn, done: false });
    w.news((1 - side) as Side, "sat", `Vệ tinh địch sắp chụp vùng ${w.provs[w.map.provAt(x, z)]?.name ?? "này"}.`, 5, x, z);
    return "";
  }
  spy(side: Side): string {
    if (this.spyAt[side] > 0) return "Người của ta đang chép lệnh, chờ đã.";
    if (this.freeSpy[side] > 0) this.freeSpy[side]--;
    else {
      const no = this.pay(side, "spy", RECON.spy.cost, 0);
      if (no) return no;
    }
    this.spyAt[side] = this.w.t + RECON.spy.time;
    return "";
  }
  counter(side: Side, prov: number): string {
    const no = this.pay(side, "counter", RECON.counter.cost, RECON.counter.rest);
    if (no) return no;
    this.counterUntil[side] = this.w.t + RECON.counter.time;
    this.lie[side] = prov;
    return "";
  }

  // ---------- nhịp ----------
  tick(): void {
    const { w } = this;
    for (const f of this.flights) this.move(f);
    for (const s of this.scouts) if (!s.dead) this.walk(s);
    if (w.tick % 10 !== 6) return;
    this.flights = this.flights.filter((f) => f.live);
    for (const f of this.flights) if (f.state === "over") this.see(f);
    for (const s of this.scouts) if (!s.dead) this.watch(s);
    this.scouts = this.scouts.filter((s) => !s.dead);
    for (const q of this.sats)
      if (!q.done && w.t >= q.at) {
        q.done = true;
        this.shoot(q.side, q.x, q.z);
      }
    if (this.looks.length > 60) this.looks = this.looks.filter((l) => w.t - l.t < 400);
    for (const s of [0, 1] as const) {
      if (this.spyAt[s] > 0 && w.t >= this.spyAt[s]) {
        this.spyAt[s] = -1;
        this.copy(s);
      }
      this.book(s);
    }
  }
  private move(f: Flight): void {
    const { w } = this;
    f.px = f.x;
    f.pz = f.z;
    f.pa = f.a;
    if (!f.live) return;
    const K = RECON[f.kind];
    const to = f.state === "back" ? f.home : f.goal;
    let a: number;
    if (f.state === "over") {
      const g = datan2(f.x - f.goal.x, f.z - f.goal.z) + 0.8;
      const R = f.kind === "scan" ? 26 : 17;
      a = datan2(f.goal.x + dsin(g) * R - f.x, f.goal.z + dcos(g) * R - f.z);
      if (w.t > f.until) f.state = "back";
    } else a = datan2(to.x - f.x, to.z - f.z);
    f.a = wrap(f.a + clamp(wrap(a - f.a), -RECON_AIR.turn * DT, RECON_AIR.turn * DT));
    f.v = K.speed * (f.state === "over" ? RECON_AIR.over : 1) * (w.sky.wave === "rain" || w.sky.wave === "snow" ? RECON_AIR.slow : 1);
    f.x += dsin(f.a) * f.v * DT;
    f.z += dcos(f.a) * f.v * DT;
    const g = w.map.inside(f.x, f.z, 0) ? w.map.ground(f.x, f.z) : 0;
    f.y += (g + (f.kind === "scan" ? 26 : 11) - f.y) * 0.08;
    if (f.state === "out" && dist(f, f.goal) < (f.kind === "scan" ? 30 : 20)) {
      f.state = "over";
      f.until = w.t + K.stay;
    } else if (f.state === "back" && dist(f, f.home) < 14) f.state = "gone";
  }
  private see(f: Flight): void {
    const { w } = this;
    const foe = (1 - f.side) as Side;
    const R = RECON[f.kind].r * (w.sky.wave === "none" || w.sky.wave === "heat" ? 1 : RECON_AIR.badSky) * (w.night && f.kind === "scan" ? RECON_AIR.night : 1);
    this.look({ side: f.side, kind: f.kind, x: f.goal.x, z: f.goal.z, r: R, t: w.t });
    for (const u of w.near(foe, f.goal.x, f.goal.z, R)) if (f.kind === "scan" ? u.vehicle : true) w.learn(f.side, u);
    for (const c of w.supply.convoys) if (c.side === foe && !c.dead && dist(c, f.goal) < R) c.seen[f.side] = w.t;
    this.reveal(f.side, f.goal, R);
    if (f.kind === "sweep")
      for (const s of this.scouts)
        if (s.side === foe && !s.dead && dist(s, f.goal) < R) {
          s.shown = w.t + SCOUT_HIDE.shownSweep;
          if (++s.swept >= RECON.sweep.find) this.kill(s, "bị trực thăng lùng thấy");
        }
  }
  private reveal(side: Side, q: P2, R: number): void {
    const { w } = this;
    w.orbital.reveal(side, q, R);
    for (const s of w.structs)
      if (s.side !== side && s.seen[side] < 0 && dist(s, q) < R) {
        s.seen[side] = w.t;
        w.ev.push({ k: "found", id: s.i, x: s.x, z: s.z, side, kind: s.kind, text: s.name, pri: 4 });
      }
  }
  /** Máy bay chiến đấu lượn trên một chỗ cũng tính là đã soi chỗ đó. */
  glance(side: Side, q: P2, r: number): void {
    this.look({ side, kind: "scan", x: q.x, z: q.z, r, t: this.w.t });
    this.reveal(side, q, r);
  }
  private look(l: Look): void {
    const o = this.looks.find((q) => q.side === l.side && q.kind === l.kind && dist(q, l) < 12);
    if (o) o.t = l.t;
    else this.looks.push(l);
  }
  /** Lần cuối phe này soi chỗ đó bằng cách nào đó; rất âm là chưa bao giờ (để "mới soi trong 90 giây" không đúng nhầm lúc đầu ván). */
  looked(side: Side, q: P2, kind?: Look["kind"]): number {
    let t = -999;
    for (const l of this.looks) if (l.side === side && (!kind || l.kind === kind) && dist(l, q) < l.r) t = Math.max(t, l.t);
    return t;
  }
  private walk(s: Scout): void {
    const { w } = this;
    s.px = s.x;
    s.pz = s.z;
    if (s.job !== "go") return;
    const p = s.path[s.i];
    if (!p) {
      // vừa chạy thoát thì nằm im một lúc cho chúng bỏ cuộc, rồi vòng đường khác tới chỗ được giao
      if (dist(s, s.goal) < 12) s.job = "watch";
      else if (w.t > s.shown && w.t > s.fled + 6) {
        const r = this.sneak(s.side, s, s.goal.x, s.goal.z);
        s.fled = w.t;
        if (r) {
          s.path = r.pts;
          s.i = 0;
        } else s.job = "watch";
      }
      return;
    }
    const dx = p[0] - s.x;
    const dz = p[1] - s.z;
    const d = len(dx, dz);
    const v = RECON.team.speed * DT * (w.map.inForest(s.x, s.z) ? RECON.team.wood : 1);
    if (d <= v) {
      s.x = p[0];
      s.z = p[1];
      s.i++;
      return;
    }
    s.x += (dx / d) * v;
    s.z += (dz / d) * v;
    s.a = datan2(dx, dz);
  }
  private watch(s: Scout): void {
    const { w } = this;
    const foe = (1 - s.side) as Side;
    const R = RECON.team.r * Math.max(SIGHT.floor, w.sightK);
    this.look({ side: s.side, kind: "team", x: s.x, z: s.z, r: RECON.team.mark, t: w.t });
    for (const u of w.near(foe, s.x, s.z, R)) if (w.sees(s.x, s.z, 1.6, u.x, u.z, u.vehicle ? 2.1 : 1.4, 14)) w.learn(s.side, u);
    for (const c of w.supply.convoys) if (c.side === foe && !c.dead && dist(c, s) < R) c.seen[s.side] = w.t;
    this.reveal(s.side, s, RECON.team.open);
    if (s.job === "mine") {
      const l = this.railNear(s);
      s.shown = w.t + SCOUT_HIDE.shownMine;
      if (!l) s.job = "watch";
      else if (++s.jobT >= RECON.team.mine) {
        w.supply.links[l.link].mine = { side: s.side, s: l.s };
        s.job = "watch";
        s.jobT = 0;
        w.news(s.side, "mine", "Đội trinh sát đã đặt mìn dưới đường ray.", 4, s.x, s.z);
      }
    }
    // lộ: bộ binh địch ở gần, hoặc đi vào phố địch. Nằm yên trong rừng, ban đêm thì phải tới sát mới thấy
    const wood = w.map.inForest(s.x, s.z);
    const H = SCOUT_HIDE;
    const hide = (wood ? H.wood : 1) * (s.job === "go" ? 1 : H.still) * (w.night ? H.night : 1);
    const near = w.near(foe, s.x, s.z, H.reach * hide).filter((u) => u.kind === "inf");
    const P = w.provs[w.map.provAt(s.x, s.z)];
    const town = w.map.town[w.map.cell(s.x, s.z)] > 0 && P?.owner === foe;
    if (near.length || (town && w.rng.next() < H.town)) s.shown = w.t + H.shown;
    if (w.t > s.shown) {
      s.hp = Math.min(RECON.team.hp, s.hp + RECON.team.heal);
      return;
    }
    const guns = w.near(foe, s.x, s.z, SCOUT_HIT.range).filter((u) => u.kind === "inf" || u.kind === "ifv").length;
    if (guns) {
      s.hp -= (wood ? SCOUT_HIT.wood : SCOUT_HIT.open) * Math.min(SCOUT_HIT.guns, guns);
      const u = w.near(foe, s.x, s.z, SCOUT_HIT.range)[0];
      if (u) w.ev.push({ k: "mg", id: u.id, x: s.x + w.rand(-1, 1), z: s.z + w.rand(-1, 1) });
      if (s.hp <= 0) this.kill(s, "bị bộ binh địch phát hiện");
      else if (s.job !== "mine" && w.t > s.fled + 7) {
        // bị bắn thì chạy trước: ra xa chỗ địch đông, ưu tiên chỗ có cây
        s.fled = w.t;
        const them = w.near(foe, s.x, s.z, SCOUT_HIT.range);
        let cx = 0;
        let cz = 0;
        for (const e of them) {
          cx += e.x / them.length;
          cz += e.z / them.length;
        }
        const a0 = datan2(s.x - cx, s.z - cz);
        let best: P2 | null = null;
        let m = -1e9;
        for (let i = -2; i <= 2; i++) {
          const a = a0 + i * 0.5;
          const q = w.map.snap(1, clamp(s.x + dsin(a) * 48, 5, w.map.w - 5), clamp(s.z + dcos(a) * 48, 5, w.map.h - 5), 14);
          const v = (w.map.inForest(q.x, q.z) ? 30 : 0) + len(q.x - cx, q.z - cz);
          if (v > m) {
            m = v;
            best = q;
          }
        }
        const r = best && w.route(1, s.side, s, best.x, best.z, 5);
        if (r) {
          s.path = r.pts;
          s.i = 0;
          s.job = "go";
        }
      }
    }
  }
  private kill(s: Scout, why: string): void {
    s.dead = true;
    this.w.news(s.side, "scoutlost", `Mất một đội trinh sát: ${why}.`, 5, s.x, s.z);
    this.w.ev.push({ k: "dead", id: -1, x: s.x, z: s.z, side: s.side });
  }
  private shoot(side: Side, x: number, z: number): void {
    const { w } = this;
    this.look({ side, kind: "sat", x, z, r: RECON.sat.r, t: w.t });
    for (const u of w.near((1 - side) as Side, x, z, RECON.sat.r)) if (u.vehicle || w.rng.next() < RECON.sat.men) w.learn(side, u);
    this.reveal(side, { x, z }, RECON.sat.r);
    w.news(side, "satdone", "Ảnh vệ tinh đã về.", 4, x, z);
    w.ev.push({ k: "satshot", x, z, r: RECON.sat.r, side });
  }

  /** Thám báo xong: chép được một lệnh thật (thiếu một phần), hoặc bản giả nếu địch đang chống thám báo. */
  private copy(side: Side): void {
    const { w } = this;
    const foe = (1 - side) as Side;
    if (w.rng.next() > RECON.spy.sure && this.counterUntil[foe] < w.t) {
      w.news(side, "spy", "Thám báo về tay không.", 4);
      return;
    }
    const lied = this.counterUntil[foe] > w.t && this.lie[foe] >= 0;
    if (lied) {
      this.addTip(side, this.lie[foe], "", false);
      return;
    }
    const L = w.divs.filter((d) => d.side === foe && !d.dead && d.order.k === "attack" && d.order.prov >= 0);
    const plan = w.brains[foe]?.secret() ?? -1;
    if (!L.length && plan < 0) {
      w.news(side, "spy", "Thám báo: chưa có lệnh tấn công nào trên bàn của chúng.", 4);
      return;
    }
    const d = L.length ? L[Math.floor(w.rng.next() * L.length)] : null;
    this.addTip(side, d ? d.order.prov : plan, d && w.rng.next() < RECON.spy.who ? d.name : "", true);
  }
  addTip(side: Side, prov: number, who: string, real: boolean): Tip {
    const { w } = this;
    const P = w.provs[prov];
    const text = `${who || "Một mũi địch"} được lệnh đánh ${P.name}.${who ? "" : " Chưa rõ đơn vị nào."}`;
    const old = this.tips.find((t) => t.side === side && t.prov === prov && w.t - t.t < RECON.spy.same);
    const base = old ? (old.trust * RECON.spy.more) / (old.trust * RECON.spy.more + (1 - old.trust) * RECON.spy.less) : RECON.spy.trust;
    const tip: Tip = { id: ++this.id, side, t: w.t, text, prov, who, trust: Math.min(RECON.spy.top, base), real };
    this.tips.push(tip);
    w.news(side, "spy", `Thám báo: ${text}`, 6, P.x, P.z, tip.id);
    return tip;
  }

  /** Lời đồn, tin từ phòng cơ yếu: kịch bản đưa vào, có thể sai. */
  rumor(side: Side, prov: number, text: string, trust: number, real: boolean): void {
    const { w } = this;
    const P = w.provs[prov];
    this.tips.push({ id: ++this.id, side, t: w.t, text, prov, who: "", trust, real });
    w.news(side, "spy", text, 6, P.x, P.z);
  }

  /** Gom địch đã thấy thành từng sư đoàn. */
  private book(side: Side): void {
    const { w } = this;
    const S = this.sights[side];
    const by = new Map<number, { x: number; z: number; t: number; kind: UnitKind; a: number; v: number; hp: number }[]>();
    for (const k of w.allFoes(side, 24)) {
      if (k.kind === "ghost") continue;
      let L = by.get(k.div);
      if (!L) by.set(k.div, (L = []));
      L.push({ x: k.x, z: k.z, t: k.t, kind: k.kind, a: k.a, v: k.v, hp: k.hp });
    }
    for (const [id, all] of by) {
      let t = -1;
      for (const k of all) t = Math.max(t, k.t);
      const L = all.filter((k) => t - k.t < 12);
      const c = centerOf(L);
      let power = 0;
      let sx = 0;
      let sz = 0;
      let v = 0;
      const kinds: Sighting["kinds"] = {};
      for (const k of L) {
        power += UNITS[k.kind].worth;
        kinds[k.kind] = (kinds[k.kind] ?? 0) + 1;
        sx += dsin(k.a) * k.v;
        sz += dcos(k.a) * k.v;
        v += k.v;
      }
      const o = S.get(id);
      // thấy một phần thì đừng quên phần đã thấy lúc nãy
      const P = o && w.t - o.t < FOE_MEMORY.same ? Math.max(power, o.power * FOE_MEMORY.fade) : power;
      S.set(id, { div: id, x: c.x, z: c.z, t, a: sx || sz ? datan2(sx, sz) : (o?.a ?? 0), v: v / L.length, size: P < FOE_MEMORY.size[0] ? 0 : P < FOE_MEMORY.size[1] ? 1 : P < FOE_MEMORY.size[2] ? 2 : 3, power: P, kinds, firm: true });
    }
    for (const [id, s] of S) if (w.t - s.t > FOE_MEMORY.keep || (w.divs[id]?.dead && w.t - s.t > 4)) S.delete(id);
  }
  /** Bán kính vùng nó có thể đang ở, tính từ lần thấy cuối. */
  spread(s: Sighting): number {
    const age = this.w.t - s.t;
    const F = FOE_MEMORY.fog;
    return age < F.after ? 0 : Math.min(F.max, (age - F.after) * Math.max(F.min, s.v * F.k));
  }
}
