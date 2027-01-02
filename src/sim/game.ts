/** MỘT VÁN: dựng thế giới, gắn các hệ thống theo thứ tự cố định, nhận lệnh, ghi sổ lệnh để lưu và chạy lại. */
import { LEVEL_AID, START } from "../content/economy";
import { Abilities } from "./abilities";
import { Air } from "./air";
import { tickArmy } from "./army";
import { type BrainSetup, Commander } from "./commander";
import { Diplomacy } from "./diplomacy";
import type { MapDef } from "./mapdef";
import { Navy } from "./naval";
import { Nukes } from "./nuke";
import { apply, type Order, tickBuild } from "./orders";
import { Staff } from "./proposals";
import { tickProvinces } from "./provinces";
import { Recon } from "./recon";
import { Script } from "./script";
import { Supply } from "./supply";
import type { Pack, Season, Side } from "./types";
import { type Front, Weather } from "./weather";
import { World } from "./world";

export interface SideSetup {
  pack?: Pack;
  money?: number;
  rep?: number;
  generals?: string[];
  missiles?: number;
  helis?: number;
  scale?: Record<string, number>;
  brain?: BrainSetup;
}
export interface GameSetup {
  map: MapDef;
  seed: number;
  seasons: Season[];
  /** giây đầu tiên của ván rơi vào đâu trong ngày 90 giây */
  start?: number;
  fronts?: Front[];
  sides: [SideSetup, SideSetup];
  rules?: Partial<World["rules"]>;
  sea?: boolean;
  diplomacy?: boolean;
  /** dựng quân và luật riêng của màn */
  build(w: World, s: Script): void;
}
export interface Entry {
  t: number;
  side: Side;
  o: Order;
}

export class Game {
  readonly w: World;
  readonly log: Entry[] = [];
  private queue: { side: Side; o: Order }[] = [];

  constructor(readonly setup: GameSetup) {
    const w = (this.w = new World({ map: setup.map, seed: setup.seed }));
    Object.assign(w.rules, setup.rules ?? {});
    for (const s of [0, 1] as const) {
      const S = w.sides[s];
      const o = setup.sides[s];
      S.pack = o.pack ?? "none";
      S.money = o.money ?? START.money;
      S.rep = o.rep ?? START.rep;
      S.generals = ["Duty Officer", ...(o.generals ?? []).filter((g) => g !== "Duty Officer")];
      S.missiles = o.missiles ?? START.missiles;
      S.helis = o.helis ?? START.helis;
      Object.assign(S.scale, o.scale ?? {});
    }
    w.recon = new Recon(w);
    w.supply = new Supply(w);
    w.air = new Air(w);
    w.abilities = new Abilities(w);
    w.nukes = new Nukes(w);
    w.staff = new Staff(w);
    if (setup.sea || setup.map.sea?.length) w.navy = new Navy(w);
    if (setup.diplomacy) w.diplomacy = new Diplomacy(w);
    w.weather = new Weather(w, setup.seasons, setup.start ?? 6, setup.fronts);
    for (const s of [0, 1] as const) {
      const b = setup.sides[s].brain;
      if (!b) continue;
      w.brains[s] = new Commander(w, s, b);
      if (b.level) w.sides[s].scale.aid = (w.sides[s].scale.aid ?? 1) * (b.level > 1 ? LEVEL_AID.hard : LEVEL_AID.normal);
    }
    w.script = new Script(w);
    setup.build(w, w.script);
    for (const s of [0, 1] as const) if (setup.sides[s].missiles) w.orbital.gift(s);
    const sec = (at: number, run: () => void) => (v: World): void => {
      if (v.tick % 10 === at) run();
    };
    w.systems.push(
      sec(0, () => w.weather.tick()),
      () => w.supply.tick(),
      () => w.air.tick(),
      () => w.navy?.tick(),
      () => w.recon.tick(),
      () => w.orbital.tick(),
      sec(1, () => tickProvinces(w)),
      sec(2, () => {
        tickArmy(w);
        tickBuild(w);
        w.abilities.tick();
        w.nukes.tick();
        w.diplomacy?.tick();
      }),
      sec(3, () => {
        if (!w.over) w.staff.tick();
      }),
      sec(5, () => w.brains[0]?.tick()),
      sec(8, () => w.brains[1]?.tick()),
      sec(9, () => w.script?.tick())
    );
  }
  /** Lệnh vào hàng, có hiệu lực ở nhịp kế tiếp (kể cả khi đang tạm dừng). */
  submit(side: Side, o: Order): void {
    this.queue.push({ side, o });
  }
  get waiting(): number {
    return this.queue.length;
  }
  step(): void {
    const { w } = this;
    if (this.queue.length) {
      const Q = this.queue;
      this.queue = [];
      for (const q of Q) this.run(q.side, q.o);
    }
    w.step();
    // luật chung vừa phân thắng bại: kịch bản phải chốt kết quả ngay trong nhịp này
    if (w.over && w.script && !w.script.outcome) w.script.tick();
  }
  private run(side: Side, o: Order): void {
    const { w } = this;
    this.log.push({ t: w.tick, side, o });
    const no = apply(w, side, o);
    if (no) w.ev.push({ k: "refuse", text: no, side });
  }
  /** Dựng lại một ván từ sổ lệnh: chạy nhanh từ đầu tới nhịp đã lưu. Trả quyền cho trình duyệt sau mỗi đoạn. */
  *replay(log: readonly Entry[], until: number, chunk = 200): Generator<number> {
    const { w } = this;
    let i = 0;
    while (w.tick < until) {
      while (i < log.length && log[i].t <= w.tick) this.run(log[i].side, log[i++].o);
      w.step();
      w.ev.length = 0;
      if (w.tick % chunk === 0) yield w.tick / until;
    }
    while (i < log.length && log[i].t <= w.tick) this.run(log[i].side, log[i++].o);
  }
}
