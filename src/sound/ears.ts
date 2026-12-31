/**
 * ÂM THANH: mọi tiếng đều tổng hợp tại chỗ bằng Web Audio, không có file nào để tải.
 * Ba lớp: tiếng trên chiến trường (xa thì nhỏ và đục, phóng xa thì chỉ còn ì ầm), nền (động cơ, mưa), và nhạc.
 */
import type { Battle, Ears } from "../app/battle";
import type { Ev } from "../sim/types";
import type { Settings } from "../ui/desk";

/** to: âm lượng, lo: tần số lọc, dur: dài bao lâu, sub: tiếng trầm đi kèm (Hz) */
interface Blast {
  to: number;
  lo: number;
  dur: number;
  sub?: number;
  /** nghe được bao xa, tính theo bề rộng khung nhìn */
  far?: number;
}
const B: Record<string, Blast> = {
  rifle: { to: 0.1, lo: 3800, dur: 0.05 },
  mg: { to: 0.13, lo: 2600, dur: 0.06 },
  airgun: { to: 0.16, lo: 1900, dur: 0.12 },
  flak: { to: 0.2, lo: 1300, dur: 0.12, sub: 110 },
  hit: { to: 0.2, lo: 3200, dur: 0.1, sub: 210 },
  gun: { to: 0.36, lo: 1100, dur: 0.32, sub: 85, far: 1.1 },
  auto: { to: 0.15, lo: 1700, dur: 0.09, sub: 140 },
  towergun: { to: 0.36, lo: 900, dur: 0.3, sub: 80 },
  arty: { to: 0.4, lo: 520, dur: 0.5, sub: 62, far: 1.6 },
  coastgun: { to: 0.5, lo: 480, dur: 0.6, sub: 55, far: 1.8 },
  navalgun: { to: 0.5, lo: 460, dur: 0.7, sub: 50, far: 1.9 },
  small: { to: 0.24, lo: 1200, dur: 0.28, sub: 95 },
  shell: { to: 0.44, lo: 760, dur: 0.6, sub: 62, far: 1.4 },
  bomb: { to: 0.72, lo: 520, dur: 1.1, sub: 44, far: 2.2 },
  wreck: { to: 0.42, lo: 900, dur: 0.7, sub: 70, far: 1.2 },
  collapse: { to: 0.36, lo: 620, dur: 1.2, far: 1.2 },
  structdown: { to: 0.66, lo: 560, dur: 1.5, sub: 46, far: 2 },
  torp: { to: 0.6, lo: 420, dur: 1.2, sub: 42, far: 2 },
  bolt: { to: 0.6, lo: 340, dur: 2.4, sub: 48, far: 4 }
};
const KIND: Record<string, string> = { gun: "gun", auto: "auto", rifle: "rifle", mg: "mg", airgun: "airgun", flak: "flak", airburst: "flak", hit: "hit", shiphit: "hit", towergun: "towergun", arty: "arty", coastgun: "coastgun", navalgun: "navalgun", wreck: "wreck", crash: "bomb", planedown: "shell", collapse: "collapse", structdown: "structdown", torpboom: "torp", bolt: "bolt", sink: "collapse", siege: "small" };
/** nhạc: bốn hợp âm thứ, mỗi hợp âm mười giây (Hz) */
const CHORDS = [[110, 130.8, 164.8], [98, 116.5, 146.8], [87.3, 110, 130.8], [82.4, 98, 123.5]];
const SCALE = [220, 246.9, 261.6, 293.7, 329.6, 392, 440];

export class Sound implements Ears {
  private c: AudioContext | null = null;
  private fx!: GainNode;
  private song!: GainNode;
  private hiss!: AudioBuffer;
  private engine!: GainNode;
  private rain!: GainNode;
  private live = 0;
  private readonly last = new Map<string, number>();
  private chord = 0;
  private nextChord = 0;
  private heat = 0;
  private engineAt = 0;

  constructor(private readonly set: Settings) {
    const wake = (): void => this.wake();
    // trình duyệt chỉ cho phát tiếng sau cú chạm đầu tiên
    for (const k of ["pointerdown", "keydown", "touchend"]) window.addEventListener(k, wake, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (!this.c) return;
      void (document.hidden ? this.c.suspend() : this.c.resume()).catch(() => {});
    });
    setInterval(() => this.compose(), 700);
  }
  private wake(): void {
    if (this.c) {
      if (this.c.state === "suspended" && !document.hidden) void this.c.resume().catch(() => {});
      return;
    }
    let c: AudioContext;
    try {
      c = new AudioContext();
    } catch {
      return;
    }
    this.c = c;
    const out = c.createDynamicsCompressor();
    out.threshold.value = -16;
    out.ratio.value = 5;
    out.connect(c.destination);
    this.fx = c.createGain();
    this.song = c.createGain();
    this.fx.connect(out);
    this.song.connect(out);
    this.hiss = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
    const d = this.hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.engine = this.loop(120, 0.5);
    this.rain = this.loop(2600, 1);
    this.levels();
  }
  private loop(freq: number, rate: number): GainNode {
    const c = this.c!;
    const s = c.createBufferSource();
    s.buffer = this.hiss;
    s.loop = true;
    s.playbackRate.value = rate;
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = freq;
    const g = c.createGain();
    g.gain.value = 0;
    s.connect(f).connect(g).connect(this.fx);
    s.start();
    return g;
  }
  /** Người chơi vừa kéo thanh âm lượng. */
  levels(): void {
    if (!this.c) return;
    const t = this.c.currentTime;
    this.fx.gain.setTargetAtTime(this.set.sound, t, 0.05);
    this.song.gain.setTargetAtTime(this.set.music * 0.55, t, 0.2);
  }

  // ---------- tiếng của giao diện ----------
  play(name: string): void {
    if (!this.c || !this.set.sound) return;
    switch (name) {
      case "chon": return this.tone(620, 0.05, 0.07, "triangle");
      case "lenh": this.tone(390, 0.07, 0.1, "triangle"); return this.tone(520, 0.09, 0.09, "triangle", 0.07);
      case "dau": this.burst({ to: 0.5, lo: 300, dur: 0.11, sub: 85 }, 1, 0); return;
      case "giay": this.burst({ to: 0.1, lo: 5200, dur: 0.16 }, 1, 0); return;
      case "dien": for (const [i, d] of [0, 0.09, 0.18, 0.34].entries()) this.tone(740, i === 3 ? 0.13 : 0.05, 0.05, "square", d); return;
      case "dien-dich": for (const d of [0, 0.14, 0.28]) this.tone(330, 0.09, 0.07, "square", d); return;
      case "xong": this.tone(392, 0.22, 0.1, "triangle"); this.tone(587, 0.4, 0.1, "triangle", 0.16); return;
      case "nut": return this.tone(880, 0.025, 0.035, "triangle");
    }
  }
  private tone(f: number, dur: number, to: number, type: OscillatorType, wait = 0, dest: AudioNode = this.fx): void {
    const c = this.c!;
    const t = c.currentTime + wait;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = f;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(to, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0004, t + dur + 0.05);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + dur + 0.08);
  }
  /** Tiếng nổ: tiếng rít bị lọc tối dần, kèm một tiếng trầm rơi xuống. near 1 là ngay trước mặt. */
  private burst(b: Blast, near: number, pan: number, wait = 0): void {
    const c = this.c!;
    if (this.live > 26) return;
    this.live++;
    const t = c.currentTime + wait;
    const s = c.createBufferSource();
    s.buffer = this.hiss;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    // xa thì mất tiếng cao trước
    f.frequency.setValueAtTime(b.lo * (0.25 + 0.75 * near) * 1.6, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(60, b.lo * 0.25 * (0.3 + near * 0.7)), t + b.dur);
    const g = c.createGain();
    const to = b.to * near;
    g.gain.setValueAtTime(to, t);
    g.gain.exponentialRampToValueAtTime(0.0006, t + b.dur);
    const p = c.createStereoPanner();
    p.pan.value = Math.max(-0.8, Math.min(0.8, pan));
    s.connect(f).connect(g).connect(p).connect(this.fx);
    s.start(t, Math.random() * 1.2, b.dur + 0.05);
    s.onended = () => {
      this.live--;
      p.disconnect();
    };
    if (!b.sub) return;
    const o = c.createOscillator();
    o.frequency.setValueAtTime(b.sub * 1.7, t);
    o.frequency.exponentialRampToValueAtTime(b.sub * 0.6, t + b.dur * 0.8);
    const q = c.createGain();
    q.gain.setValueAtTime(to * 0.9, t);
    q.gain.exponentialRampToValueAtTime(0.0006, t + b.dur * 0.9);
    o.connect(q).connect(p);
    o.start(t);
    o.stop(t + b.dur);
  }
  /** Tiếng rít kéo dài: tên lửa, rocket, máy bay vụt qua. */
  private whoosh(from: number, to: number, dur: number, vol: number, pan: number): void {
    const c = this.c!;
    if (this.live > 22) return;
    this.live++;
    const t = c.currentTime;
    const s = c.createBufferSource();
    s.buffer = this.hiss;
    const f = c.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 0.9;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0005, t);
    g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    const p = c.createStereoPanner();
    p.pan.value = Math.max(-0.8, Math.min(0.8, pan));
    s.connect(f).connect(g).connect(p).connect(this.fx);
    s.start(t, Math.random(), dur + 0.05);
    s.onended = () => {
      this.live--;
      p.disconnect();
    };
  }

  // ---------- chiến trường ----------
  frame(b: Battle, ev: readonly Ev[], dt: number): void {
    const c = this.c;
    if (!c || c.state !== "running") return;
    const now = c.currentTime;
    const { at, span } = b.cam;
    // phóng càng xa thì chiến trường càng lặng
    const lens = Math.min(1, 210 / Math.max(120, span));
    this.heat = Math.max(0, this.heat - dt * 0.05);
    for (const e of ev) {
      if (e.k === "goal" && e.kind === "done") this.play("xong");
      if (e.k === "nuke") {
        this.burst({ to: 1.1, lo: 260, dur: 2.9, sub: 30 }, 1, 0);
        this.burst({ to: 0.9, lo: 180, dur: 2.9, sub: 26 }, 1, 0, 1.3);
        continue;
      }
      if (e.x === undefined || e.z === undefined) continue;
      let key = KIND[e.k];
      if (e.k === "boom") key = e.kind === "bomb" || (e.r ?? 0) > 7 ? "bomb" : e.kind === "arty" || e.kind === "rocket" || (e.n ?? 0) > 1 ? "shell" : "small";
      const whoosh = e.k === "launch" || e.k === "atgm" || e.k === "takeoff" || (e.k === "rocket" && e.ok);
      if (!key && !whoosh) continue;
      const S = key ? B[key] : null;
      const dx = e.x - at.x;
      const d = Math.sqrt(dx * dx + (e.z - at.z) * (e.z - at.z)) / span;
      const near = Math.max(0, 1 - d / (S?.far ?? 0.9)) * (0.25 + 0.75 * lens);
      if (near < 0.05) continue;
      if (S && S.to > 0.35) this.heat = Math.min(1, this.heat + 0.03 * near);
      // cùng một loại tiếng thì không chồng quá dày
      const id = key ?? e.k;
      const gap = S && S.to < 0.2 ? 0.055 : 0.035;
      if (now - (this.last.get(id) ?? -1) < gap) continue;
      this.last.set(id, now);
      const pan = dx / span;
      if (!S) {
        if (e.k === "takeoff") this.whoosh(260, 900, 2.2, 0.16 * near, pan);
        else this.whoosh(1700, 420, 0.8, 0.2 * near, pan);
        continue;
      }
      this.burst(S, near, pan);
      if (key === "mg") for (const k of [1, 2]) this.burst(S, near * 0.9, pan, k * 0.075);
    }
    if (now < this.engineAt) return;
    this.engineAt = now + 0.4;
    let n = 0;
    if (!b.paused && span < 330) for (const u of b.w.units) if (u.vehicle && u.hp > 0 && Math.abs(u.v) > 1 && Math.abs(u.x - at.x) < span * 0.5 && Math.abs(u.z - at.z) < span * 0.4) n++;
    this.engine.gain.setTargetAtTime(Math.min(0.5, n * 0.05) * lens, now, 0.4);
    const wave = b.w.sky.wave;
    this.rain.gain.setTargetAtTime(b.paused ? 0 : wave === "storm" ? 0.075 : wave === "rain" ? 0.045 : wave === "blizzard" ? 0.035 : 0, now, 1.2);
  }
  /** Rời trận: tắt nền. */
  hush(): void {
    if (!this.c) return;
    const t = this.c.currentTime;
    this.engine.gain.setTargetAtTime(0, t, 0.2);
    this.rain.gain.setTargetAtTime(0, t, 0.2);
    this.heat = 0;
  }

  // ---------- nhạc ----------
  /** Nhạc rất thưa: nền trầm đổi hợp âm mỗi mười giây, thỉnh thoảng một nốt; đánh nhau to thì có nhịp trống. */
  private compose(): void {
    const c = this.c;
    if (!c || c.state !== "running" || !this.set.music || c.currentTime < this.nextChord - 1) return;
    const t = Math.max(c.currentTime + 0.1, this.nextChord);
    this.nextChord = t + 10;
    const H = CHORDS[this.chord++ % CHORDS.length];
    for (const [i, f] of H.entries()) {
      const o = c.createOscillator();
      o.type = i ? "triangle" : "sawtooth";
      o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.004);
      const q = c.createBiquadFilter();
      q.type = "lowpass";
      q.frequency.value = 320 + this.heat * 500;
      const g = c.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(i ? 0.07 : 0.05, t + 3.5);
      g.gain.linearRampToValueAtTime(0, t + 12);
      o.connect(q).connect(g).connect(this.song);
      o.start(t);
      o.stop(t + 12.1);
    }
    const wait = t - c.currentTime;
    for (let k = 0; k < 3; k++) if (Math.random() < 0.55) this.tone(SCALE[Math.floor(Math.random() * SCALE.length)], 2.6, 0.05, "sine", wait + 1 + k * 3 + Math.random(), this.song);
    if (this.heat > 0.22) for (let k = 0; k < 10; k++) if (k % 5 !== 4) this.tone(k % 5 ? 58 : 49, 0.3, 0.12 + this.heat * 0.2, "sine", wait + k, this.song);
  }
}
