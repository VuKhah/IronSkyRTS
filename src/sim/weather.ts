/** NGÀY ĐÊM VÀ THỜI TIẾT. Cả ván được bốc sẵn từ seed lúc vào trận, nên dự báo luôn đúng và hai bên chịu như nhau. */
import { BOLT, DAY_LONG, DAY_PARTS, DAY_START, FIRST_WAVE, FORECAST, NIGHT_SIGHT, SEASON_DAYS, SEASONS, TWISTER, WAVE_NAME, WAVE_SIGHT } from "../content/seasons";
import { explode } from "./combat";
import { clamp, dcos, dist, dsin, Rng } from "./fmath";
import type { Season, Wave } from "./types";
import type { World } from "./world";

export interface Front {
  wave: Wave;
  from: number;
  to: number;
}
export interface Twister {
  x: number;
  z: number;
  a: number;
  turn: number;
  /** bắt đầu quét từ lúc này; trước đó chỉ là cảnh báo */
  at: number;
  until: number;
}

export class Weather {
  readonly fronts: Front[] = [];
  readonly bolts: { x: number; z: number; at: number; done: boolean }[] = [];
  twister: Twister | null = null;
  private boltAt = 0;
  private twistAt: number;
  private readonly rng: Rng;

  /** seasons: một mùa thì khóa suốt ván, nhiều mùa thì năm ngày đổi một lần. start: giây đầu tiên rơi vào đâu trong ngày. */
  constructor(
    private readonly w: World,
    readonly seasons: readonly Season[],
    readonly start: number = DAY_START,
    fronts?: Front[]
  ) {
    this.rng = new Rng(Math.floor(w.rng.s * 1) ^ 0x51ab37);
    this.twistAt = TWISTER.first[0] + this.rng.next() * (TWISTER.first[1] - TWISTER.first[0]);
    if (fronts) this.fronts.push(...fronts);
    else this.roll();
    this.tick();
  }
  seasonAt(t: number): Season {
    return this.seasons[Math.floor((t + this.start) / (DAY_LONG * SEASON_DAYS)) % this.seasons.length];
  }
  private roll(): void {
    const r = (a: number, b: number): number => a + this.rng.next() * (b - a);
    let t = r(FIRST_WAVE[0], FIRST_WAVE[1]);
    while (t < 2400) {
      const S = SEASONS[this.seasonAt(t)];
      let sum = 0;
      for (const [, k] of S.waves) sum += k;
      let p = this.rng.next() * sum;
      let wave: Wave = S.waves[0][0];
      for (const [v, k] of S.waves) {
        wave = v;
        if ((p -= k) <= 0) break;
      }
      const long = r(S.len[0], S.len[1]);
      this.fronts.push({ wave, from: t, to: t + long });
      t += long + r(S.gap[0], S.gap[1]);
    }
  }
  /** đợt kế tiếp, để dự báo */
  next(): Front | null {
    return this.fronts.find((f) => f.from > this.w.t) ?? null;
  }
  now(): Front | null {
    return this.fronts.find((f) => f.from <= this.w.t && f.to > this.w.t) ?? null;
  }

  /** Gọi mỗi giây. */
  tick(): void {
    const { w } = this;
    const S = w.sky;
    const T = w.t + this.start;
    S.day = 1 + Math.floor(T / DAY_LONG);
    let s = T % DAY_LONG;
    const [d, k, n] = DAY_PARTS;
    if (s < d) {
      S.light = 1;
      S.hour = 6 + (s / d) * 12;
    } else if ((s -= d) < k) {
      S.light = 1 - s / k;
      S.hour = 18 + s / k;
    } else if ((s -= k) < n) {
      S.light = 0;
      S.hour = (19 + (s / n) * 10) % 24;
    } else {
      s -= n;
      S.light = s / DAY_PARTS[3];
      S.hour = 5 + s / DAY_PARTS[3];
    }
    const night = S.light < 0.5;
    if (night !== S.night && w.t > 1) w.news(null, night ? "night" : "day", night ? "Trời tối. Tầm nhìn ngắn lại." : "Trời sáng.", 1);
    S.night = w.night = night;
    S.season = this.seasonAt(w.t);
    S.winter = SEASONS[S.season].winter;
    const f = this.now();
    const wave: Wave = f ? (f.wave === "heat" && night ? "none" : f.wave) : "none";
    if (wave !== S.wave) {
      if (w.t > 1 && !(S.wave === "heat" && night) && !(wave === "heat" && S.wave === "none" && f && w.t - f.from > 3)) w.news(null, "weather", wave === "none" ? `${WAVE_NAME[S.wave]} đã qua, trời quang.` : `${WAVE_NAME[wave]} tới.`, 3);
      S.wave = wave;
    }
    S.waveUntil = f ? f.to : (this.next()?.from ?? w.t + 999);
    w.sightK = (night ? NIGHT_SIGHT : 1) * WAVE_SIGHT[wave];
    const soon = this.next();
    if (soon && soon.from - w.t < FORECAST && soon.from - w.t >= FORECAST - 1) w.news(null, "forecast", `Dự báo: ${WAVE_NAME[soon.wave].toLowerCase()} sau ${FORECAST} giây.`, 2);
    if (S.season === "wet" || wave === "storm") this.storms(wave);
  }

  /** Sét và lốc đều báo trước. Không đánh vào Tòa Tư Lệnh, không diệt gọn một đơn vị. */
  private storms(wave: Wave): void {
    const { w, rng } = this;
    if (wave === "storm" && w.t >= this.boltAt) {
      this.boltAt = w.t + BOLT.every[0] + rng.next() * (BOLT.every[1] - BOLT.every[0]);
      let x = 10 + rng.next() * (w.map.w - 20);
      let z = 10 + rng.next() * (w.map.h - 20);
      const radars = w.structs.filter((s) => s.kind === "radar" && s.ok);
      const p = rng.next();
      if (p < BOLT.radar && radars.length) ({ x, z } = radars[Math.floor(rng.next() * radars.length)]);
      else if (p < BOLT.unit && w.units.length) {
        const u = w.units[Math.floor(rng.next() * w.units.length)];
        x = clamp(u.x + (rng.next() - 0.5) * BOLT.wild, 8, w.map.w - 8);
        z = clamp(u.z + (rng.next() - 0.5) * BOLT.wild, 8, w.map.h - 8);
      }
      if (!w.structs.some((s) => s.kind === "hq" && dist(s, { x, z }) < BOLT.safe)) this.bolts.push({ x, z, at: w.t + BOLT.warn, done: false });
    }
    for (const b of this.bolts) {
      if (b.done || w.t < b.at) continue;
      b.done = true;
      w.ev.push({ k: "bolt", x: b.x, z: b.z });
      explode(w, b.x, b.z, BOLT.r, BOLT.men, null, BOLT.cars);
      w.map.clearForest(b.x, b.z, BOLT.r);
      for (const s of w.structs) if ((s.kind === "radar" || s.kind === "power") && dist(s, b) < BOLT.off.r) s.offUntil = Math.max(s.offUntil, w.t + BOLT.off.time);
    }
    while (this.bolts.length && this.bolts[0].done && w.t - this.bolts[0].at > 3) this.bolts.shift();
    if (!this.twister && w.t > this.twistAt && w.map.def.sea?.length) {
      // sinh ở biển, chạy vào bờ
      for (let i = 0; i < 40; i++) {
        const x = 20 + rng.next() * (w.map.w - 40);
        const z = 20 + rng.next() * (w.map.h - 40);
        if (w.map.water[w.map.cell(x, z)] !== 3) continue;
        const a = clamp(rng.next(), 0, 1) * 6.2831853;
        this.twister = { x, z, a, turn: (rng.next() - 0.5) * 0.05, at: w.t + TWISTER.warn, until: w.t + TWISTER.last };
        w.news(null, "twister", `Lốc xoáy đang hình thành ngoài biển. ${TWISTER.warn} giây nữa sẽ quét.`, 5, x, z);
        break;
      }
      this.twistAt = w.t + TWISTER.every;
    }
    const T = this.twister;
    if (T && w.t >= T.at) {
      T.a += T.turn;
      T.x += dsin(T.a) * TWISTER.speed;
      T.z += dcos(T.a) * TWISTER.speed;
      const land = w.map.inside(T.x, T.z) && w.map.water[w.map.cell(T.x, T.z)] !== 3;
      if (land) {
        T.until -= 1;
        w.map.clearForest(T.x, T.z, TWISTER.wood);
        w.ev.push({ k: "crater", x: T.x, z: T.z, r: 1.2 });
      }
      for (const s of [0, 1] as const)
        for (const u of w.near(s, T.x, T.z, TWISTER.r)) {
          u.bn.morale -= TWISTER.calm / u.bn.full;
          if (u.hp > u.hp0 * TWISTER.floor) u.hp -= u.hp0 * TWISTER.hit;
        }
      if (w.t > T.until || !w.map.inside(T.x, T.z, -30)) this.twister = null;
    }
  }
}
