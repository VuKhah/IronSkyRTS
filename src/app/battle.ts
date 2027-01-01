/** MỘT TRẬN ĐANG CHƠI: nối lõi, cảnh, bàn chiến lược, giao diện và tai nghe. Giữ vòng lặp và nhịp thời gian. */
import * as THREE from "three";
import type { Game } from "../sim/game";
import type { Order } from "../sim/orders";
import type { Division, Ev, Side } from "../sim/types";
import type { World } from "../sim/world";
import type { Assets } from "../view/assets";
import type { Camera } from "../view/camera";
import { ENV } from "../view/material";
import { BattleScene } from "../view/scene";
import { ShipView } from "../view/ships";
import { SkyView } from "../view/sky";
import { Board } from "../ui/board";
import type { Desk, Settings } from "../ui/desk";
import { el } from "../ui/dom";
import { sendFleet } from "../ui/fleet";
import { Hud } from "../ui/hud";
import { listen } from "./input";

/** Phần âm thanh mà trận cần. */
export interface Ears {
  play(name: string): void;
  frame(b: Battle, ev: readonly Ev[], dt: number): void;
  hush(): void;
}
/** Chip hình liền máy tính xách tay: vẽ được, nhưng không dư sức. */
function weakGpu(): boolean {
  const g = document.createElement("canvas").getContext("webgl2");
  const e = g?.getExtension("WEBGL_debug_renderer_info");
  const name = g && e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : "";
  g?.getExtension("WEBGL_lose_context")?.loseContext();
  return /Intel(?!.*Arc)|SwiftShader|Basic Render|Mali|Adreno|PowerVR|Radeon\(?T?M?\)? (?:Vega|Graphics)/i.test(name);
}

export interface BattleOptions {
  game: Game;
  assets: Assets;
  set: Settings;
  small: boolean;
  ears: Ears | null;
  /** nhìn vào đâu lúc mở màn */
  look?: { x: number; z: number; span?: number };
  onMenu(b: Battle): void;
  onOver(b: Battle): void;
  onSave?(b: Battle): void;
}

export class Battle implements Desk {
  readonly root = el("div", "tran");
  readonly game: Game;
  readonly w: World;
  readonly me: Side = 0;
  readonly cam: Camera;
  readonly board: Board;
  readonly set: Settings;
  readonly scene: BattleScene;
  readonly hud: Hud;
  readonly layer = { net: true, units: true, see: false };
  paused = false;
  speed = 1;
  /** đã xong, chỉ còn cảnh cuối */
  ended = false;
  private readonly r: THREE.WebGLRenderer;
  private readonly sky: SkyView;
  private raf = 0;
  private last = 0;
  private acc = 0;
  private al = 0;
  private overT = 0;
  private saveT = 0;
  private slow = 0;
  private frames = 0;
  private warm = 0;
  private late = 0;
  /** trần điểm ảnh, và phần còn giữ lại khi máy chậm */
  private readonly cap: number;
  private keep = 1;
  private sized = false;
  private readonly keys = new Set<string>();
  private readonly off: () => void;
  private readonly bag: Ev[] = [];

  constructor(readonly o: BattleOptions) {
    this.game = o.game;
    this.w = o.game.w;
    this.set = o.set;
    const high = o.set.quality === "high";
    const low = o.set.quality === "low";
    // khử răng cưa ngốn hơn một phần ba thời gian vẽ trên chip hình liền máy: chỗ đó để dành cho độ nét
    this.r = new THREE.WebGLRenderer({ antialias: high || (!low && !o.small && !weakGpu()), powerPreference: "high-performance" });
    this.cap = low ? 0.8 : o.small ? 1.75 : 2;
    this.scene = new BattleScene(this.r, o.assets, this.w, { small: o.small || low, shadow: !low });
    this.sky = new SkyView(this.scene);
    if (this.w.navy) new ShipView(this.scene);
    this.cam = this.scene.camera;
    this.scene.me = this.me;
    this.board = new Board(this.w, this.cam);
    this.board.me = this.me;
    this.root.append(this.r.domElement, this.board.cv);
    this.hud = new Hud(this);
    this.hud.paperImg = this.scene.paperImage;
    this.root.append(this.hud.root);
    ENV.uSeeOn.value = 0;
    this.off = listen(this);
    window.addEventListener("resize", this.resize);
    window.addEventListener("keydown", this.down);
    window.addEventListener("keyup", this.up);
    window.addEventListener("blur", this.blur);
    document.addEventListener("visibilitychange", this.hide);
  }
  /** Gắn vào trang và bắt đầu chạy. */
  start(): void {
    this.fit();
    const L = this.o.look;
    // không có quân bộ thì nhìn vào hạm đội; biển rộng nên đứng cao hơn một chút
    const own = this.w.divs.find((d) => d.side === this.me && !d.dead && !d.away) ?? this.w.navy?.fleets.find((f) => f.side === this.me && !f.dead);
    const p = L ?? (own ? { x: own.c.x, z: own.c.z } : { x: this.w.map.w / 2, z: this.w.map.h / 2 });
    this.cam.jump(p.x, p.z, L?.span ?? Math.min(420, this.cam.paperFrom * 0.8));
    this.cam.snap();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  // ==================== VÒNG LẶP ====================
  private readonly loop = (now: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.1, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    this.keyPan(dt);
    const run = this.paused ? 0 : this.ended ? Math.max(0.15, 1 - this.overT * 0.35) : this.speed;
    if (run > 0) {
      this.acc += dt * run;
      let n = 0;
      while (this.acc >= 0.1 && n < 6) {
        this.game.step();
        this.acc -= 0.1;
        n++;
      }
      // máy không kịp: bỏ phần thiếu chứ không dồn lại
      if (this.acc > 0.2) this.acc = 0.1;
      if (n) this.board.pending.length = 0;
      this.al = Math.min(1, this.acc / 0.1);
    }
    const ev = this.w.ev;
    if (ev.length) this.bag.push(...ev);
    if (!this.sized) this.fit();
    this.scene.render(dt, this.al, run);
    this.board.net = this.layer.net;
    this.board.units = this.layer.units;
    this.scene.showMarks = this.layer.units;
    this.board.see = this.layer.see;
    this.board.draw(dt);
    if (this.bag.length) {
      this.hud.events(this.bag);
      this.feel(this.bag);
    }
    this.hud.frame(dt);
    this.o.ears?.frame(this, this.bag, dt);
    this.bag.length = 0;
    ev.length = 0;
    this.root.classList.toggle("nham", !!this.board.aim);
    if (this.w.over) {
      this.ended = true;
      if ((this.overT += dt) > 3.4 && this.overT < 100) {
        this.overT = 100;
        this.o.onOver(this);
      }
    } else if (!this.paused && (this.saveT += dt) > 20) {
      this.saveT = 0;
      this.o.onSave?.(this);
    }
    this.adapt(dt);
  };
  /** Nổ lớn ở gần chỗ đang nhìn thì rung nhẹ. */
  private feel(L: readonly Ev[]): void {
    if (!this.set.shake) return;
    for (const e of L) {
      const k = e.k === "nuke" ? 26 : e.k === "structdown" ? 3 : e.k === "boom" && (e.r ?? 0) > 7 ? 1.6 : 0;
      if (!k || e.x === undefined) continue;
      const d = Math.hypot(e.x - this.cam.at.x, e.z! - this.cam.at.z);
      this.cam.shake = Math.min(k > 10 ? 14 : 3, this.cam.shake + k * Math.max(0, 1 - d / (this.cam.span * (k > 10 ? 3 : 0.8))));
    }
  }
  /** Máy chậm thì bớt theo thứ tự mắt ít thấy nhất: bóng cập nhật thưa hơn, độ nét còn 85%, rồi mới tắt bóng.
   *  Không bao giờ xuống dưới 85% (điện thoại 70%): hình nhòe khó chịu hơn hình hơi chậm. */
  private adapt(dt: number): void {
    if (this.set.quality !== "auto" || this.paused || document.hidden) return;
    if (this.warm < 90) {
      this.warm++;
      return;
    }
    this.slow += dt;
    if (++this.frames < 90) return;
    const avg = this.slow / this.frames;
    this.slow = this.frames = 0;
    // phải chậm hai đợt liền, để lúc nạp hình hay một vụ nổ lớn không bị tính nhầm
    if (avg < 1 / 24) return void (this.late = 0);
    if (++this.late < 2) return;
    this.late = 0;
    const least = this.o.small ? 0.7 : 0.85;
    if (this.scene.q.shadow && this.scene.shadowEvery < 4) this.scene.shadowEvery = 4;
    else if (avg < 1 / 20) return;
    else if (this.keep > least) {
      this.keep = Math.max(least, this.keep - 0.15);
      this.resize();
    } else if (avg > 1 / 18) this.scene.q.shadow = false;
    this.warm = 30;
  }
  /** Đổi cỡ làm khung vẽ bị xóa trắng, nên chờ tới ngay trước lúc vẽ mới đổi. */
  readonly resize = (): void => void (this.sized = false);
  private fit(): void {
    this.sized = true;
    const W = window.innerWidth;
    const H = window.innerHeight;
    // tính lại mỗi lần đổi cỡ, vì phóng to thu nhỏ trang web cũng đổi số điểm ảnh thật
    const k = Math.min(window.devicePixelRatio || 1, this.cap) * this.keep;
    // khung vẽ phải khớp từng điểm ảnh của màn hình, lệch một điểm là cả hình bị kéo giãn
    const R = this.r.domElement.getBoundingClientRect();
    const px = (n: number): number => (Math.round(n * k) + 0.01) / k;
    this.r.setPixelRatio(k);
    this.r.setSize(px(R.width || W), px(R.height || H), false);
    this.scene.resize(W, H);
    this.board.resize(W, H);
    this.hud.resize();
  }

  // ==================== VIỆC CỦA BÀN ====================
  order(o: Order): void {
    this.game.submit(this.me, o);
    if (!this.paused) return;
    // đang tạm dừng: ghi lại bằng nét đứt để người chơi biết lệnh đã nhận
    const P = "prov" in o && o.prov !== undefined ? this.w.provs[o.prov] : "x" in o && o.x !== undefined ? { x: o.x, z: (o as { z: number }).z } : null;
    if ("d" in o && P) {
      this.board.pending = this.board.pending.filter((p) => p.d !== o.d);
      this.board.pending.push({ d: o.d, x: P.x, z: P.z, text: "" });
    }
    this.hud.toast("Đã ghi lệnh. Chạy tiếp là thi hành.");
  }
  pause(on: boolean): void {
    if (this.ended) return;
    this.paused = on;
    this.root.classList.toggle("dung", on);
    if (on) this.o.onSave?.(this);
    this.hud.refresh();
  }
  pace(n: number): void {
    this.speed = n;
    if (this.paused) this.pause(false);
    this.hud.refresh();
  }
  toggle(l: "net" | "units" | "see"): void {
    this.layer[l] = !this.layer[l];
    if (l === "see") ENV.uSeeOn.value = this.layer.see ? 1 : 0;
  }
  turn(): void {
    this.cam.setAngle(this.cam.angle ? 0 : 1);
  }
  menu(): void {
    this.o.onMenu(this);
  }
  sound(name: string): void {
    this.o.ears?.play(name);
  }
  /** Bấm lên bàn. */
  tap(px: number, py: number): void {
    const { board, hud } = this;
    if (hud.busy || this.ended) return;
    if (board.aim) return hud.aimTap(px, py);
    if (hud.moveFlight(px, py)) return;
    if (hud.asking) hud.endConfirm();
    if (!board.tap(px, py)) hud.closeAll();
  }
  /** Chuột phải, hay chạm giữ: ra lệnh nhanh cho thứ đang chọn. */
  quick(px: number, py: number): void {
    const { board, hud, w } = this;
    if (hud.busy || this.ended) return;
    if (board.aim) return hud.endAim(true);
    if (hud.asking) return hud.endConfirm();
    const s = board.sel;
    if (s?.k === "div" && w.divs[s.id].side === this.me) return this.send(w.divs[s.id], px, py);
    if (s?.k === "wing" && w.air.wings[s.id].side === this.me) return hud.strikeAt(s.id, px, py);
    if (s?.k === "rig") return hud.dropRig(s.id, px, py);
    if (s?.k === "fleet" && w.navy!.fleets[s.id].side === this.me) {
      const at = this.cam.pick(px, py);
      if (at && w.map.inside(at.x, at.z) && w.navy!.sea.at(at.x, at.z) > 0) return sendFleet(hud, w.navy!.fleets[s.id], at.x, at.z);
      return hud.toast("Tàu không lên bờ được.");
    }
    hud.closeAll();
  }
  /** Mũi tên vẽ từ một sư đoàn tới một chỗ: đất địch là đánh, đất ta là tới đứng. */
  send(d: Division, px: number, py: number): void {
    const { hud, w } = this;
    const at = this.cam.pick(px, py);
    if (!at || !w.map.inside(at.x, at.z)) return;
    if (d.away && w.navy?.canLand(d)) {
      const no = w.navy.whyNotLand(this.me, d.id, at.x, at.z);
      if (no) return hud.toast(no);
      this.order({ k: "land", d: d.id, x: at.x, z: at.z });
      return this.sound("lenh");
    }
    const p = w.map.provAt(at.x, at.z);
    if (p === 255) return hud.toast("Chỗ đó là biển.");
    const P = w.provs[p];
    if (P.owner !== this.me && (P.owner >= 0 || Math.hypot(P.x - at.x, P.z - at.z) < 60)) return hud.confirmAttack(d, p);
    if (P.owner === this.me && Math.hypot(P.x - at.x, P.z - at.z) < 34) this.order({ k: "hold", d: d.id, prov: p });
    else this.order({ k: "point", d: d.id, x: at.x, z: at.z });
    this.sound("lenh");
  }

  // ==================== BÀN PHÍM ====================
  private readonly down = (e: KeyboardEvent): void => {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === "INPUT" || t.tagName === "SELECT")) return;
    if (e.ctrlKey || e.metaKey || e.altKey || this.root.classList.contains("ngu")) return;
    const k = e.code;
    const { hud } = this;
    if (k === "Escape") {
      if (!hud.back()) this.menu();
      return e.preventDefault();
    }
    if (hud.busy) return;
    if (k === "Space") {
      this.pause(!this.paused);
      return e.preventDefault();
    }
    const act: Record<string, () => void> = {
      Digit1: () => this.pace(1), Digit2: () => this.pace(2), Digit3: () => this.pace(4), KeyC: () => hud.flip(), KeyB: () => hud.flipAir(),
      KeyG: () => this.toggle("net"), KeyU: () => this.toggle("units"), KeyV: () => this.toggle("see"), KeyF: () => this.turn(), Enter: () => hud.key("sign"), Tab: () => this.next()
    };
    if (act[k] && !e.repeat) {
      act[k]();
      hud.refresh();
      return e.preventDefault();
    }
    this.keys.add(k);
  };
  private readonly up = (e: KeyboardEvent): void => void this.keys.delete(e.code);
  private readonly blur = (): void => this.keys.clear();
  private readonly hide = (): void => {
    if (!document.hidden) return;
    this.o.onSave?.(this);
    if (!this.ended) this.pause(true);
  };
  private keyPan(dt: number): void {
    const K = this.keys;
    if (!K.size) return;
    const on = (...L: string[]): number => (L.some((k) => K.has(k)) ? 1 : 0);
    const x = on("ArrowLeft", "KeyA") - on("ArrowRight", "KeyD");
    const y = on("ArrowUp", "KeyW") - on("ArrowDown", "KeyS");
    if (x || y) this.cam.pan(x * dt * 950, y * dt * 950, true);
    const z = on("Minus", "KeyQ", "PageUp") - on("Equal", "KeyE", "PageDown");
    if (z) this.cam.zoom(1 + z * dt * 1.6);
  }
  /** Tới sư đoàn kế tiếp. */
  private next(): void {
    const L = this.w.divs.filter((d) => d.side === this.me && !d.dead && !d.away);
    if (!L.length) return;
    const s = this.board.sel;
    const i = s?.k === "div" ? L.findIndex((d) => d.id === s.id) : -1;
    this.hud.select({ k: "div", id: L[(i + 1) % L.length].id }, true);
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.off();
    window.removeEventListener("resize", this.resize);
    window.removeEventListener("keydown", this.down);
    window.removeEventListener("keyup", this.up);
    window.removeEventListener("blur", this.blur);
    document.removeEventListener("visibilitychange", this.hide);
    this.o.ears?.hush();
    this.hud.dispose();
    this.sky.dispose();
    this.scene.dispose();
    this.r.dispose();
    this.r.forceContextLoss();
    this.root.remove();
  }
}
