/** CẢNH TRẬN: ghép đất, cây, nhà, quân, khói lửa thành một hình. Chỉ đọc trạng thái của lõi, không bao giờ sửa. */
import * as THREE from "three";
import { STRUCTS } from "../content/structures";
import type { Unit } from "../sim/types";
import type { World } from "../sim/world";
import type { Assets } from "./assets";
import { Pool } from "./batch";
import { Camera } from "./camera";
import { Flora } from "./flora";
import { Fx } from "./fx";
import { Ground } from "./ground";
import { Marks } from "./marks";
import { ENV, SUN, installTone, surface } from "./material";
import { Smooth } from "./smooth";
import { paperPlane } from "./paper";
import { knownTo, Statics } from "./statics";
import { Soldiers, Vehicles, type View } from "./troops";

export interface Quality {
  /** máy nhỏ: vân 256, ảnh đất 2048, bóng 1024 */
  small: boolean;
  shadow: boolean;
}
interface Fire {
  x: number;
  y: number;
  z: number;
  k: number;
  t: number;
}

export class BattleScene {
  readonly scene = new THREE.Scene();
  readonly camera: Camera;
  readonly ground: Ground;
  readonly flora: Flora;
  readonly statics: Statics;
  readonly cars: Vehicles;
  readonly men: Soldiers;
  readonly fx: Fx;
  /** phần quay của công trình, tàu hỏa, tàu biển, máy bay */
  readonly actors: Pool;
  readonly marks = new Marks();
  /** null khi trình duyệt đã tự khử răng cưa */
  private readonly smooth: Smooth | null;
  private readonly paper: THREE.Mesh;
  private readonly sun = new THREE.DirectionalLight(0xffcf9c, 5);
  private readonly sky = new THREE.HemisphereLight(0x9fb0c4, 0x574c3a, 1.05);
  private readonly fires: Fire[] = [];
  private readonly see: THREE.DataTexture;
  private frame = 0;
  private groundAt = 0;
  private seeAt = 0;
  me: 0 | 1 = 0;
  /** xem trọn cả hai phe (khi xem lại, khi thử) */
  reveal = false;
  /** chấm ký hiệu trên đầu quân; tắt thì quân vẫn hiện, chỉ mất ký hiệu */
  showMarks = true;
  spin = 0;
  extra: ((v: View, dt: number, al: number) => void)[] = [];

  constructor(
    readonly r: THREE.WebGLRenderer,
    readonly A: Assets,
    readonly w: World,
    readonly q: Quality
  ) {
    installTone();
    const { map } = w;
    this.camera = new Camera(map.w, map.h, (x, z) => map.ground(x, z));
    this.ground = new Ground(r, A, map, q.small ? 2048 : 4096);
    const S = w.sky.season;
    this.flora = new Flora(A, map, S === "cold" || S === "bitter" ? "winter" : S === "cool" ? "autumn" : "mild");
    // không khử răng cưa thì mép lá cắt ở giữa, kẻo tán cây phình ra
    const msaa = !!r.getContextAttributes()?.antialias;
    this.smooth = msaa || !q.shadow ? null : new Smooth();
    if (!msaa) this.flora.mat.uniforms.uCut.value = 0.5;
    this.statics = new Statics(A, w);
    this.cars = new Vehicles(A, this.marks, q.shadow);
    this.men = new Soldiers(A.soldiers, this.marks, q.shadow);
    this.fx = new Fx(A, (x, z) => map.y(x, z), q.small);
    this.actors = new Pool(A, surface(A), q.shadow);
    this.paper = paperPlane(map, this.ground.tint, q.small ? 1536 : 2560, ENV.uTeam.value);
    this.scene.background = new THREE.Color(0x15181a);
    this.scene.add(this.ground.group, this.flora.group, this.statics.pool.group, this.cars.pool.group, this.men.group, this.actors.group, this.fx.group, this.paper, this.sun, this.sun.target, this.sky);
    this.sun.castShadow = q.shadow;
    const sz = q.small ? 1536 : 3072;
    this.sun.shadow.mapSize.set(sz, sz);
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.09;
    r.shadowMap.enabled = q.shadow;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    r.toneMapping = THREE.CustomToneMapping;
    r.toneMappingExposure = 1.22;
    // trời để phản chiếu lên kính, thép
    const e = new THREE.Scene();
    e.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), new THREE.ShaderMaterial({ side: 1, vertexShader: "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 p;void main(){vec3 c=mix(vec3(.72,.68,.6),vec3(.36,.42,.5),smoothstep(0.,.7,p.y));c=mix(vec3(.15,.15,.08),c,smoothstep(-.06,.05,p.y));gl_FragColor=vec4(c,1.);}" })));
    const pm = new THREE.PMREMGenerator(r);
    this.scene.environment = pm.fromScene(e, 0.03).texture;
    pm.dispose();
    this.see = new THREE.DataTexture(new Uint8Array(map.cx * map.cz * 4), map.cx, map.cz);
    this.see.magFilter = this.see.minFilter = THREE.LinearFilter;
    this.see.needsUpdate = true;
    ENV.uSee.value = this.see;
    this.ground.setOwners(w.provs, w.peace);
  }

  /** Tấm bản đồ giấy đã vẽ sẵn, để bản đồ con dùng lại. */
  get paperImage(): HTMLCanvasElement {
    return ((this.paper.material as THREE.ShaderMaterial).uniforms.t.value as THREE.Texture).image as HTMLCanvasElement;
  }
  /** Phe ta có đang thấy đơn vị này không. */
  visible(u: Unit): boolean {
    if (this.reveal || u.side === this.me) return true;
    const k = this.w.known[this.me].get(u.id);
    return !!k && this.w.t - k.t < 1.6;
  }
  view(pad = 12): View {
    const c = this.camera;
    const L = [c.pick(0, 0), c.pick(c.w, 0), c.pick(0, c.h), c.pick(c.w, c.h)].filter((p): p is { x: number; z: number } => !!p);
    return { x0: Math.min(...L.map((p) => p.x)) - pad, x1: Math.max(...L.map((p) => p.x)) + pad, z0: Math.min(...L.map((p) => p.z)) - pad, z1: Math.max(...L.map((p) => p.z)) + pad };
  }
  resize(w: number, h: number): void {
    this.camera.resize(w, h);
  }

  // ---------- trời ----------
  private light(): void {
    const { sky } = this.w;
    const d = sky.light;
    const storm = sky.wave === "storm" || sky.wave === "blizzard" ? 0.45 : sky.wave === "rain" || sky.wave === "snow" ? 0.65 : 1;
    const dusk = Math.max(0, 1 - Math.abs(d - 0.5) * 2.4);
    this.sun.color.setRGB(1, 0.8 - dusk * 0.2, 0.58 - dusk * 0.26).lerp(new THREE.Color(0.42, 0.55, 0.9), 1 - Math.min(1, d * 1.6));
    this.sun.intensity = (1.9 + 3.2 * Math.min(1, d * 1.15)) * storm;
    this.sky.color.setRGB(0.35, 0.43, 0.55).lerp(new THREE.Color(0.2, 0.27, 0.42), 1 - d);
    this.sky.groundColor.setRGB(0.1, 0.075, 0.045).multiplyScalar(0.7 + d * 0.3);
    this.sky.intensity = (1.55 - 0.45 * d) * (storm < 1 ? 1.12 : 1);
    this.scene.environmentIntensity = (0.26 + 0.34 * d) * (0.5 + storm * 0.5);
    ENV.uNight.value += (1 - d - ENV.uNight.value) * 0.1;
    const s = this.sun.color;
    const k = this.sun.intensity;
    this.sunC.setRGB(s.r * k, s.g * k, s.b * k);
    const h = this.sky.color;
    this.skyC.setRGB(h.r, h.g, h.b).multiplyScalar(1.1 * this.sky.intensity);
  }
  private readonly sunC = new THREE.Color();
  private readonly skyC = new THREE.Color();
  /** Bóng đổ vẽ lại sau mỗi mấy hình. */
  shadowEvery = 2;
  private shadows(): void {
    const c = this.camera;
    const near = c.span < 480 && this.w.sky.light > 0.25 && this.q.shadow;
    this.sun.castShadow = near;
    const R = Math.min(300, c.span * 0.62);
    // dịch theo bước điểm ảnh của bóng để bóng không rung khi kéo bản đồ
    const step = (R * 2) / this.sun.shadow.mapSize.x;
    const x = Math.round(c.at.x / step) * step;
    const z = Math.round((c.at.z - R * 0.08) / step) * step;
    this.sun.target.position.set(x, 0, z);
    this.sun.position.set(x + SUN.x * 400, SUN.y * 400, z + SUN.z * 400);
    const s = this.sun.shadow.camera;
    if (s.right !== R) {
      s.left = -R;
      s.right = R;
      s.top = R;
      s.bottom = -R;
      s.near = 60;
      s.far = 760;
      s.updateProjectionMatrix();
    }
    this.r.shadowMap.needsUpdate = near && (this.frame % this.shadowEvery === 0 || c.span < 150);
  }

  // ---------- tầm nhìn ----------
  private updateSee(): void {
    const { w } = this;
    const { map } = w;
    const d = this.see.image.data as Uint8Array;
    for (let i = 0; i < d.length; i += 4) d[i] = 0;
    const paint = (x: number, z: number, r: number): void => {
      const j1 = Math.min(map.cz - 1, Math.floor((z + r) / 8));
      const i1 = Math.min(map.cx - 1, Math.floor((x + r) / 8));
      for (let j = Math.max(0, Math.floor((z - r) / 8)); j <= j1; j++)
        for (let i = Math.max(0, Math.floor((x - r) / 8)); i <= i1; i++) {
          const a = (i + 0.5) * 8 - x;
          const b = (j + 0.5) * 8 - z;
          const e = 1 - (a * a + b * b) / (r * r);
          if (e > 0) {
            const k = (j * map.cx + i) * 4;
            d[k] = Math.max(d[k], Math.min(255, e * 900));
          }
        }
    };
    const done = new Set<number>();
    for (const u of w.units) {
      if (u.side !== this.me || !u.up) continue;
      const c = Math.floor(u.z / 16) * 4096 + Math.floor(u.x / 16);
      if (done.has(c)) continue;
      done.add(c);
      paint(u.x, u.z, 62 * w.sightK);
    }
    for (const s of w.structs) if (s.side === this.me && s.hp > 0) paint(s.x, s.z, STRUCTS[s.kind].sight * w.sightK);
    for (const e of w.eyes) if (e.side === this.me) paint(e.x, e.z, e.r);
    this.see.needsUpdate = true;
  }

  // ---------- sự kiện của lõi thành hình ----------
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private inView(x: number, z: number, v: View): boolean {
    return x > v.x0 - 30 && x < v.x1 + 30 && z > v.z0 - 30 && z < v.z1 + 30;
  }
  /** Trả về sự kiện đã xử lý; phần giao diện và âm thanh đọc cùng danh sách này. */
  events(v: View): void {
    const { w, fx } = this;
    const { map } = w;
    const far = this.camera.paper > 0.95;
    const cells = new Set<number>(map.dirty);
    map.dirty.length = 0;
    for (const e of w.ev) {
      const x = e.x ?? 0;
      const z = e.z ?? 0;
      const u = e.id !== undefined ? w.units[e.id] : undefined;
      if (e.k === "crater") {
        const r = e.r ?? 3;
        this.ground.mark(x, z, r * (e.ok ? 2.1 : 1.7), e.ok ? 0.8 : 0.6, 0.85);
        this.flora.touch(x, z, r * 2 + 4, false);
        cells.add(map.coarse(x, z));
        continue;
      }
      if (e.k === "collapse" || e.k === "crack" || e.k === "workdone" || e.k === "workgone" || e.k === "work" || e.k === "structup" || e.k === "found" || e.k === "bridge" || e.k === "built") this.statics.dirty = true;
      if (e.k === "wreck") {
        this.ground.mark(x, z, 5, 0.9, 0.3);
        this.fires.push({ x, y: map.y(x, z) + (u?.alt ?? 0) + 1.6, z, k: 0.8, t: 45 + Math.random() * 40 });
      }
      if (e.k === "structdown") {
        this.statics.dirty = true;
        this.ground.mark(x, z, 13, 0.9, 0.6);
        for (let i = 0; i < 3; i++) this.fires.push({ x: x + (Math.random() - 0.5) * 10, y: map.ground(x, z) + 2, z: z + (Math.random() - 0.5) * 6, k: 1.5, t: 80 });
      }
      if (far || !this.inView(x, z, v)) continue;
      const Y = map.y(x, z);
      switch (e.k) {
        case "gun":
        case "auto":
        case "atgm":
        case "siege": {
          if (!u || !this.visible(u)) break;
          const kind = e.k === "siege" ? e.kind : e.k === "atgm" ? "at" : e.k;
          this.b.set(x, Y + (e.k === "siege" ? 3 : 1.5), z);
          if (u.kind === "inf") this.a.set(u.x + Math.sin(u.a) * 1.4, map.y(u.x, u.z) + (u.stand > 0.5 ? 2.2 : 1.4), u.z + Math.cos(u.a) * 1.4);
          else this.cars.muzzle(w, u, this.a);
          const dx = this.b.x - this.a.x;
          const dz = this.b.z - this.a.z;
          const l = Math.sqrt(dx * dx + dz * dz) || 1;
          if (kind === "gun") {
            fx.gun(this.a.x, this.a.y, this.a.z, dx / l, dz / l, 1);
            fx.trace(this.a, this.b, 230);
            if (e.k === "siege") setTimeout(() => fx.pop(x, Y + 2.5, z, 1.4, [0.3, 0.28, 0.25]), (l / 230) * 1000);
          } else if (kind === "at") {
            fx.puff({ x: this.a.x - (dx / l) * 1.5, y: this.a.y, z: this.a.z - (dz / l) * 1.5, vx: (-dx / l) * 9, vz: (-dz / l) * 9, ma: 4, r0: 0.4, r1: 1.6, dai: 1.2, c: [0.45, 0.43, 0.4], a: 0.6, n: 0.7, ng: 0.3 });
            fx.trace(this.a, this.b, 82, { smoke: 34, len: 1.4, r: 0.09, color: [12, 8, 4], arc: 0.6 });
          } else for (let i = 0; i < 3; i++) setTimeout(() => (fx.muzzle(this.a.x, this.a.y, this.a.z, dx / l, dz / l, 0.45), fx.trace(this.a.clone(), this.b.clone().add(new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5)), 190, { len: 1.8, r: 0.05 })), i * 90);
          break;
        }
        case "towergun":
        case "coastgun": {
          const s = w.structs[e.id!];
          const q = e.k === "coastgun" ? 9.5 : 6.4;
          this.a.set(s.x + Math.sin(s.ta) * q, map.ground(s.x, s.z) + (e.k === "coastgun" ? 4 : 4.8), s.z + Math.cos(s.ta) * q);
          fx.gun(this.a.x, this.a.y, this.a.z, Math.sin(s.ta), Math.cos(s.ta), e.k === "coastgun" ? 2 : 1.1);
          if (e.k === "towergun") fx.trace(this.a, this.b.set(e.tx!, map.y(e.tx!, e.tz!) + 1.4, e.tz!), 230);
          break;
        }
        case "hit":
          fx.pop(x, Y + 1.6, z, 1, [0.3, 0.27, 0.22]);
          break;
        case "boom": {
          const wet = map.water[map.cell(x, z)] >= 1 && map.ground(x, z) < -0.4;
          const k = e.kind === "rocket" ? 0.75 : e.kind === "bomb" ? 1.7 : e.n === 0 ? 0.42 : e.n === 1 ? 0.85 : 1.35;
          if (e.n === 0 && e.kind !== "rocket") fx.pop(x, Y + 0.3, z, 1);
          else fx.boom(x, z, k, wet);
          if (!wet && e.n) this.ground.mark(x, z, 3.4 * k, 0.75, 0.5);
          if (k > 0.7) this.camera.shake = Math.min(0.9, this.camera.shake + 0.16 * k);
          break;
        }
        case "wreck":
          fx.boom(x, z, 0.8, false, Y + (u?.alt ?? 0));
          this.camera.shake = Math.min(0.9, this.camera.shake + 0.12);
          break;
        case "structdown":
          for (let i = 0; i < 3; i++) setTimeout(() => fx.boom(x + (Math.random() - 0.5) * 12, z + (Math.random() - 0.5) * 8, 1.5), i * 260);
          this.camera.shake = 1;
          break;
        case "collapse":
          for (let i = 0; i < 10; i++) fx.puff({ x: x + (Math.random() - 0.5) * 7, y: Y + 1 + Math.random() * 2, z: z + (Math.random() - 0.5) * 7, vx: (Math.random() - 0.5) * 7, vy: 1 + Math.random() * 2, vz: (Math.random() - 0.5) * 7, ma: 1.6, r0: 1.3, r1: 4.2, dai: 3.6, c: [0.36, 0.32, 0.27], a: 0.7 });
          break;
        case "crack":
          for (let i = 0; i < 4; i++) fx.puff({ x: x + (Math.random() - 0.5) * 5, y: Y + 2, z: z + (Math.random() - 0.5) * 5, vy: 1, r0: 0.8, r1: 2.6, dai: 2, c: [0.36, 0.32, 0.27], a: 0.6 });
          break;
        case "mg":
        case "rifle": {
          if (!u || !this.visible(u)) break;
          const s = u.kind === "inf" ? 1.3 : 0.6;
          const y = map.y(u.x, u.z) + (u.kind === "inf" ? (u.stand > 0.5 ? 2.1 : 1.35) : 2.7);
          const dx = x - u.x;
          const dz = z - u.z;
          const l = Math.sqrt(dx * dx + dz * dz) || 1;
          this.a.set(u.x + (dx / l) * s, y, u.z + (dz / l) * s);
          fx.muzzle(this.a.x, this.a.y, this.a.z, dx / l, dz / l);
          if (e.k === "mg" || e.ok || Math.random() < 0.45) fx.trace(this.a, this.b.set(x, Y + 1 + Math.random(), z), 210, { len: 1.7, r: 0.035 });
          break;
        }
        case "arty": {
          if (!u || !this.visible(u)) break;
          this.cars.muzzle(w, u, this.a);
          fx.gun(this.a.x, this.a.y + 0.6, this.a.z, Math.sin(u.ta), Math.cos(u.ta), 1.25);
          break;
        }
        case "rocket": {
          if (!u || !this.visible(u)) break;
          this.cars.muzzle(w, u, this.a);
          for (let i = 0; i < 4; i++) fx.puff({ x: u.x - Math.sin(u.ta) * (2 + i), y: Y + 1, z: u.z - Math.cos(u.ta) * (2 + i), vx: -Math.sin(u.ta) * 7, vz: -Math.cos(u.ta) * 7, vy: 0.6, ma: 2, r0: 0.7, r1: 2.6, dai: 2.6, c: [0.4, 0.37, 0.33], a: 0.55, n: 0.8, ng: 0.35 });
          fx.flash(this.a.x, this.a.y, this.a.z, 300);
          break;
        }
        case "smoke":
          fx.screen(x, z, e.r ?? 6);
          break;
        case "flare":
          this.a.set(x, Y + 2, z);
          fx.trace(this.a, this.b.set(x + 3, Y + 34, z), 22, { smoke: 12, len: 0.8, r: 0.16, color: e.side === this.me ? [3, 9, 4] : [14, 3, 2] });
          break;
        case "berm":
          fx.pop(x, Y + 0.6, z, 1, [0.24, 0.19, 0.12]);
          break;
        case "splash":
          fx.splash(x, z, e.r ?? 1);
          break;
        default:
      }
    }
    if (cells.size) this.pending = new Set([...this.pending, ...cells]);
  }
  private pending = new Set<number>();

  // ---------- mỗi khung hình ----------
  /** run: trận chạy nhanh mấy lần (0 là đang dừng). Máy quay luôn theo thời gian thật. */
  render(dt: number, al: number, run = 1): void {
    const { w, camera, fx } = this;
    this.frame++;
    camera.update(dt);
    dt *= run;
    ENV.uTime.value += dt;
    const paper = camera.paper;
    const v = this.view();
    this.events(v);
    const snowing = w.sky.wave === "snow" || w.sky.wave === "blizzard";
    const cold = w.sky.season === "bitter" ? 0.95 : w.sky.season === "cold" ? 0.62 : 0;
    ENV.uSnow.value += ((snowing ? Math.min(1.1, cold + 0.25) : cold) - ENV.uSnow.value) * Math.min(1, dt * 0.2 + (this.frame < 3 ? 1 : 0));
    ENV.uWet.value += ((w.sky.wave === "rain" || w.sky.wave === "storm" ? 1 : 0) - ENV.uWet.value) * Math.min(1, dt * 0.25 + (this.frame < 3 ? 1 : 0));
    this.light();
    if (w.t >= this.seeAt || this.frame < 3) {
      this.seeAt = w.t + 0.7;
      if (ENV.uSeeOn.value > 0) this.updateSee();
      if (this.ground.setOwners(w.provs, w.peace)) this.statics.dirty = true;
    }
    if (this.pending.size && this.frame - this.groundAt > 18) {
      this.groundAt = this.frame;
      this.ground.refresh(this.pending);
      this.pending.clear();
    }
    this.ground.flush();
    this.flora.update(camera.yaw, this.sunC, this.skyC);
    if (this.ground.shadeDirty || this.flora.dirty) this.ground.drawShade(this.flora.shadeScene);
    const real = paper < 0.98;
    this.ground.group.visible = this.flora.group.visible = this.statics.pool.group.visible = real;
    this.cars.pool.group.visible = this.men.group.visible = this.actors.group.visible = real;
    (this.paper.material as THREE.ShaderMaterial).uniforms.a.value = paper;
    (this.paper.material as THREE.ShaderMaterial).uniforms.uNight.value = ENV.uNight.value;
    this.paper.visible = paper > 0.001;
    fx.group.visible = real;
    this.marks.begin();
    if (real) {
      const span = camera.span;
      const lod = span < 150 ? 0 : 1;
      this.ground.lod(span > 560);
      this.statics.update(v, span < 170 && !this.q.small ? 0 : 1, this.me);
      const show = (u: Unit): boolean => this.visible(u);
      this.cars.draw(w, al, dt, v, show);
      this.men.draw(w, al, dt, v, span < 110 && !this.q.small ? 0 : span < 175 ? 1 : 2, show);
      this.drawActors(v, dt);
      for (const f of this.extra) f(v, dt, al);
      this.cars.end(lod);
      this.actors.end(lod);
      fx.scale = Math.max(1, Math.min(1.7, span / 260));
      for (const f of this.fires) if (this.inView(f.x, f.z, v)) fx.burn(f.x, f.y, f.z, dt, f.k * Math.min(1, f.t / 15));
      if (this.frame % 5 === 0) for (const u of w.units) if (u.vehicle && u.hp > 0 && Math.abs(u.v) > 2.5 && u.alt < 1 && Math.random() < 0.3 * fx.density && this.inView(u.x, u.z, v) && this.visible(u)) fx.dust(u.x - Math.sin(u.a) * 2.6, u.z - Math.cos(u.a) * 2.6, 1, ENV.uWet.value > 0.4 || ENV.uSnow.value > 0.5);
      this.rounds(dt);
    }
    for (let i = this.fires.length - 1; i >= 0; i--) if ((this.fires[i].t -= dt) <= 0) this.fires.splice(i, 1);
    fx.update(dt, camera.cam);
    this.shadows();
    this.r.render(this.scene, camera.cam);
    // chấm vẽ sau khi làm mịn để giữ nét
    this.r.autoClear = false;
    if (real) this.smooth?.apply(this.r);
    if (real && this.showMarks) this.marks.draw(this.r, camera.cam, camera.span, 1 - paper);
    this.r.autoClear = true;
  }
  private readonly shotSeen = new Map<number, number>();
  /**
   * Đạn bắn vòng cầu. Rocket, và pháo bắn xa, bay cao hơn tầm nhìn: chỉ thấy lúc vọt lên và lúc cắm xuống, đoạn giữa trống.
   * Giờ nổ là của lõi; ở đây chỉ chia quãng thời gian đó thành ba đoạn.
   */
  private rounds(dt: number): void {
    void dt;
    for (const p of this.w.rounds) {
      if (this.shotSeen.has(p.id)) continue;
      this.shotSeen.set(p.id, 1);
      const d = Math.sqrt((p.x - p.x0) ** 2 + (p.z - p.z0) ** 2);
      const left = Math.max(0.1, p.fly - p.t);
      this.a.set(p.x0, this.w.map.ground(p.x0, p.z0) + 3, p.z0);
      this.b.set(p.x, this.w.map.ground(p.x, p.z), p.z);
      const rk = p.kind === "rocket" || p.kind === "cruise";
      if (p.kind === "rocket" || (p.kind !== "naval" && p.kind !== "cruise" && !p.small && d > 90)) {
        this.loft(d, left, rk);
        continue;
      }
      this.fx.tracers.push({ a: this.a.clone(), b: this.b.clone(), t: 0, T: left, arc: d * (rk ? 0.14 : 0.2), len: rk ? 1.6 : 1.1, r: p.kind === "naval" ? 0.2 : 0.11, color: rk ? [12, 6, 2] : [5, 3.6, 2], smoke: rk ? 14 : 0, acc: 0 });
    }
    // chỉ quên viên đã nổ: quên cả viên đang bay thì nó bị vẽ lại lần nữa
    if (this.shotSeen.size > 600) {
      const live = new Set(this.w.rounds.map((p) => p.id));
      for (const id of this.shotSeen.keys()) if (!live.has(id)) this.shotSeen.delete(id);
    }
  }
  /** Hai đoạn nhìn thấy của một viên bay cao, từ this.a tới this.b. */
  private loft(d: number, left: number, rk: boolean): void {
    const { a, b, fx } = this;
    const high = Math.max(46, this.camera.span * 0.55);
    const up = Math.min(rk ? 0.95 : 0.4, left * 0.4);
    const down = Math.min(rk ? 0.5 : 0.36, left * 0.4);
    const kx = (b.x - a.x) / (d || 1);
    const kz = (b.z - a.z) / (d || 1);
    const s = Math.min(d * 0.3, high * 0.5);
    const look = { arc: 0, len: rk ? 2.6 : 1.6, r: rk ? 0.14 : 0.11, color: (rk ? [14, 7, 2] : [6, 4, 2]) as [number, number, number], acc: 0 };
    fx.tracers.push({ ...look, a: a.clone(), b: new THREE.Vector3(a.x + kx * s, a.y + high, a.z + kz * s), t: 0, T: up, smoke: rk ? 30 : 0, fade: 1 });
    fx.tracers.push({ ...look, a: new THREE.Vector3(b.x - kx * s * 0.5, b.y + high, b.z - kz * s * 0.5), b: b.clone(), t: down - left, T: down, smoke: rk ? 12 : 0, fade: -1 });
  }
  private readonly M = new THREE.Matrix4();
  private readonly T = new THREE.Matrix4();
  /** Phần quay của công trình: ra đa, bệ tên lửa, tháp pháo. */
  private drawActors(v: View, dt: number): void {
    this.actors.begin();
    this.spin += dt * 1.6;
    for (const s of this.w.structs) {
      if (s.x < v.x0 - 15 || s.x > v.x1 + 15 || s.z < v.z0 - 15 || s.z > v.z1 + 15 || !(this.reveal || knownTo(s, this.me)) || s.built < 1) continue;
      const m = "ct_" + s.kind;
      const P = this.A.models[m].parts;
      const part = P.quay ? "quay" : P.thap ? "thap" : null;
      if (!part) continue;
      const dead = s.hp <= 0;
      const p = P[part];
      const side = s.side < 0 ? 3 : s.nation;
      const burn = dead ? 1 : Math.max(0, 0.6 - s.hp / s.hp0);
      const turn = part === "quay" ? (s.ok && s.radarOn ? this.spin + s.i : s.i) : s.ta - (s.kind === "coast" || s.kind === "tower" || s.kind === "sam" || s.kind === "flak" ? 0 : s.rot);
      this.M.makeTranslation(s.x, this.w.map.ground(s.x, s.z), s.z);
      if (part === "quay") this.M.multiply(this.T.makeRotationY(s.rot));
      // khớp xoay nằm lệch tâm nền thì phải xoay theo hướng nền trước
      if (part === "thap") {
        const c = Math.cos(s.rot);
        const n = Math.sin(s.rot);
        this.M.multiply(this.T.makeTranslation(p.pivot.x * c + p.pivot.z * n, p.pivot.y * (dead ? 0.42 : 1), -p.pivot.x * n + p.pivot.z * c));
      } else this.M.multiply(this.T.makeTranslation(p.pivot.x, p.pivot.y * (dead ? 0.42 : 1), p.pivot.z));
      this.M.multiply(this.T.makeRotationY(turn));
      if (dead) this.M.multiply(this.T.makeRotationZ(0.25));
      this.actors.put(m, part, this.M, side, burn, 0.3, 1);
      if (P.nong) {
        const n = P.nong.pivot;
        const up = s.kind === "sam" ? 0.6 : s.kind === "flak" ? 0.65 : s.kind === "coast" ? 0.12 : 0;
        this.M.multiply(this.T.makeTranslation(n.x, n.y, n.z)).multiply(this.T.makeRotationX(dead ? 0.2 : -up));
        this.actors.put(m, "nong", this.M, side, burn, 0.3, 1);
      }
    }
  }
  dispose(): void {
    this.ground.dispose();
    this.flora.dispose();
    this.statics.dispose();
    this.cars.pool.dispose();
    this.actors.dispose();
    this.fx.dispose();
    this.marks.dispose();
    this.smooth?.dispose();
    this.see.dispose();
    ((this.paper.material as THREE.ShaderMaterial).uniforms.t.value as THREE.Texture).dispose();
    this.scene.environment?.dispose();
    this.sun.shadow.map?.dispose();
  }
}
