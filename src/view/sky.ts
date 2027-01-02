/** TRÊN TRỜI VÀ TRÊN ĐƯỜNG TIẾP TẾ: máy bay, trực thăng, tên lửa, bom, đoàn tàu, xe tải, kiện dù, đường băng, mưa tuyết, sét, lốc, nấm nhiệt hạch. */
import { ORBITAL } from "../content/strategic";
import * as THREE from "three";
import { PLANES } from "../content/planes";
import { MISSILES } from "../content/weapons";
import { type Flyer, Cargo } from "../sim/flak";
import { STRIP_HALF, stripOf } from "../sim/mapdef";
import type { Convoy } from "../sim/supply";
import { WATER_Y } from "../sim/terrain";
import type { Ev } from "../sim/types";
import { DOT } from "./marks";
import { ENV, SEE_GLSL } from "./material";
import type { BattleScene } from "./scene";
import { knownTo } from "./statics";
import type { View } from "./troops";

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const lerpA = (a: number, b: number, k: number): number => a + wrap(b - a) * k;
const rnd = Math.random;
const h = (): number => rnd() - 0.5;
/** mô hình và phóng mấy lần */
const PLANE_LOOK = { falcon: { m: "falcon", s: 1.45 }, valk: { m: "valk", s: 1.7 } } as const;
const HELI = 1.12;

interface Trail {
  x: number;
  y: number;
  z: number;
  seen: number;
}
interface Crate {
  x: number;
  z: number;
  y: number;
  t: number;
  side: number;
  a: number;
}
interface Bolt {
  mesh: THREE.Mesh;
  t: number;
}

export class SkyView {
  private readonly M = new THREE.Matrix4();
  private readonly T = new THREE.Matrix4();
  private readonly trails = new Map<number, Trail>();
  private readonly crates: Crate[] = [];
  private readonly strips: { mesh: THREE.Mesh; i: number }[] = [];
  private readonly bolts: Bolt[] = [];
  private readonly fall: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private flashK = 0;
  private spin = 0;
  private frame = 0;

  constructor(private readonly s: BattleScene) {
    s.extra.push((v, dt, al) => this.draw(v, dt, al));
    const { w } = s;
    const mat = this.asphalt();
    for (const q of w.structs) {
      if (q.kind !== "airbase") continue;
      const R = stripOf(w.map.h, q);
      const g = new THREE.PlaneGeometry(STRIP_HALF * 2, 15).rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(g, mat);
      mesh.position.set(R.x, w.map.ground(R.x, R.z) + 0.09, R.z);
      mesh.receiveShadow = true;
      mesh.renderOrder = 1.5;
      s.scene.add(mesh);
      this.strips.push({ mesh, i: q.i });
    }
    this.fall = this.precipitation();
    s.scene.add(this.fall);
  }

  // ---------- đường băng ----------
  private asphalt(): THREE.MeshStandardMaterial {
    const c = document.createElement("canvas");
    c.width = 2048;
    c.height = 308;
    const x = c.getContext("2d")!;
    x.fillStyle = "#5b5b58";
    x.fillRect(0, 0, 2048, 308);
    // tấm bê tông lệch màu, vết vá, vệt lốp ở hai đầu
    for (let i = 0; i < 26; i++)
      for (let j = 0; j < 4; j++) {
        const g = 78 + rnd() * 22;
        x.fillStyle = `rgb(${g},${g},${g - 4})`;
        x.fillRect(i * 79 + 1, j * 77 + 1, 77, 75);
      }
    for (let i = 0; i < 90; i++) {
      x.fillStyle = `rgba(${rnd() < 0.5 ? "38,38,36" : "120,118,110"},${0.05 + rnd() * 0.12})`;
      x.beginPath();
      x.ellipse(rnd() * 2048, rnd() * 308, 6 + rnd() * 60, 3 + rnd() * 16, 0, 0, 7);
      x.fill();
    }
    for (const at of [330, 1718])
      for (let i = 0; i < 46; i++) {
        x.fillStyle = `rgba(22,22,22,${0.06 + rnd() * 0.1})`;
        x.fillRect(at + h() * 330, 154 + (rnd() < 0.5 ? -1 : 1) * (16 + rnd() * 20), 60 + rnd() * 170, 3 + rnd() * 5);
      }
    x.fillStyle = "rgba(226,222,206,.82)";
    for (let i = 0; i < 17; i++) x.fillRect(200 + i * 100, 150, 56, 8);
    for (let j = 0; j < 8; j++) for (const a of [44, 1936]) x.fillRect(a, 34 + j * 32 + (j > 3 ? 8 : 0), 68, 14);
    x.fillRect(0, 10, 2048, 5);
    x.fillRect(0, 293, 2048, 5);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.93, color: 0x9a9890, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, ENV);
      s.vertexShader = "varying vec3 vWp;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;");
      s.fragmentShader = "varying vec3 vWp;uniform float uSnow,uWet;\n" + SEE_GLSL + s.fragmentShader
        .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb*(1.-uWet*.35),vec3(.6,.63,.68),smoothstep(.3,1.1,uSnow)*.55);")
        .replace("#include <opaque_fragment>", "outgoingLight=seeMix(outgoingLight,vWp.xz);\n#include <opaque_fragment>");
    };
    return m;
  }

  // ---------- mưa, tuyết, chớp: một tấm phủ cả màn hình ----------
  private precipitation(): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
    const g = new THREE.PlaneGeometry(2, 2);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { uT: ENV.uTime, uRain: { value: 0 }, uFlake: { value: 0 }, uAsp: { value: 1 }, uZoom: { value: 1 }, uFlash: { value: 0 }, uNight: ENV.uNight },
      vertexShader: "varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `varying vec2 u;uniform float uT,uRain,uFlake,uAsp,uZoom,uFlash,uNight;
      float r1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
      float rain(vec2 p,float k,float sp){p.x+=p.y*.16;p*=vec2(34.,3.1)*k;p.y+=uT*sp;vec2 i=floor(p),f=fract(p);float a=r1(i+k);p.y+=a*7.;i=floor(p);f=fract(p);a=r1(i*1.7+k);return step(.55,a)*smoothstep(.1,.0,abs(f.x-.2-a*.6)*1.4)*smoothstep(0.,.25,f.y)*smoothstep(.7,.3,f.y);}
      float flake(vec2 p,float k,float sp){p*=9.*k;p.y+=uT*sp;p.x+=sin(uT*.6+p.y*.7+k)*.5+uT*sp*.35;vec2 i=floor(p),f=fract(p)-.5;vec2 o=vec2(r1(i+k),r1(i*1.3+k+7.))-.5;return smoothstep(.15,.03,length(f-o*.7))*step(.42,r1(i*2.1+k));}
      void main(){vec2 p=u*vec2(uAsp,1.);float a=0.;vec3 c=vec3(.66,.72,.78)*mix(1.,.4,uNight);
      if(uRain>.01)a+=(rain(p,1.,9.)*.26+rain(p,1.7,11.)*.18+rain(p,2.6,12.)*.12)*uRain;
      if(uFlake>.01){float s=flake(p,1.,.9)*.8+flake(p,1.8,1.3)*.6+flake(p,3.,1.7)*.45;a+=s*uFlake;c=mix(c,vec3(.95,.97,1.)*mix(1.,.45,uNight),step(.01,s));}
      a*=uZoom;float f=uFlash;gl_FragColor=vec4(mix(c,vec3(1.,.97,.9),clamp(f*1.4,0.,1.)),clamp(a+f,0.,1.));}`
    });
    const q = new THREE.Mesh(g, m);
    q.frustumCulled = false;
    q.renderOrder = 60;
    return q;
  }

  /** Phe ta có thấy vật bay này không. */
  private sees(f: Flyer): boolean {
    const { s } = this;
    if (s.reveal || f.side === s.me) return true;
    const t = s.w.air.flak.sky[s.me].get(f);
    return t !== undefined && s.w.t - t < 2.4;
  }
  private inside(v: View, x: number, z: number, m = 30): boolean {
    return x > v.x0 - m && x < v.x1 + m && z > v.z0 - m && z < v.z1 + m;
  }
  /** Khung của một vật bay: đứng ở đâu, hướng nào, chúi và nghiêng bao nhiêu. */
  private at(x: number, y: number, z: number, a: number, n: number, b: number, k: number): THREE.Matrix4 {
    this.M.makeTranslation(x, y, z).multiply(this.T.makeRotationY(a));
    if (n) this.M.multiply(this.T.makeRotationX(-n));
    if (b) this.M.multiply(this.T.makeRotationZ(-b));
    return this.M.multiply(this.T.makeScale(k, k, k));
  }

  draw(v: View, dt: number, al: number): void {
    const { s } = this;
    const { w } = s;
    this.frame++;
    this.spin += dt * 34;
    if (this.frame % 30 === 1) for (const q of this.strips) q.mesh.visible = s.reveal || knownTo(w.structs[q.i], s.me);
    this.events(v);
    this.planes(v, dt, al);
    this.helis(v, dt, al);
    this.missiles(v, dt, al);
    this.launchers(v, dt, al);
    this.convoys(v, dt, al);
    this.scoutPlanes(v, al);
    this.sheet(dt);
    this.twister(v, dt);
    this.burnt(v, dt);
  }

  /** Chấm nhận quân phía trên vật vừa đặt vào this.M. */
  private dot(side: number, up: number): void {
    const e = this.M.elements;
    this.s.marks.add(e[12], e[13] + up, e[14], side, DOT.car);
  }
  private planes(v: View, dt: number, al: number): void {
    const { s } = this;
    const { w, fx, actors } = s;
    for (const p of w.air.planes) {
      if (p.state === "gone") continue;
      const x = p.px + (p.x - p.px) * al;
      const y = p.py + (p.y - p.py) * al;
      const z = p.pz + (p.z - p.pz) * al;
      if (!this.inside(v, x, z, 20)) continue;
      const down = !p.live && p.state !== "fall";
      // máy bay địch đậu dưới đất: chỉ thấy khi đã biết sân bay đó và có mắt ở gần
      if (down ? !(s.reveal || p.side === s.me || (p.wing.base >= 0 && knownTo(w.structs[p.wing.base], s.me))) : !this.sees(p) && p.state !== "fall") continue;
      if (down && p.wing.base < 0) continue;
      const L = PLANE_LOOK[p.kind];
      const burn = p.state === "fall" ? 0.9 : Math.max(0, 0.5 - p.hp / PLANES[p.kind].hp) * 0.8;
      this.at(x, y + (down ? 0.2 : 0), z, lerpA(p.pa, p.a, al), p.pn + (p.n - p.pn) * al, lerpA(p.pb, p.b, al), L.s);
      actors.putAll(L.m, this.M, p.wing.nation, burn, (p.id * 0.37) % 1, 1);
      if (p.live) s.marks.add(x, y + 3, z, p.wing.nation, DOT.car);
      const a = p.a;
      const sx = Math.sin(a);
      const cz = Math.cos(a);
      if (p.state === "fall") fx.burn(x - sx * 2, y, z - cz * 2, dt * 5, 0.9);
      else if (p.hp < PLANES[p.kind].hp * 0.45 && p.live && rnd() < dt * 14) fx.puff({ x: x - sx * 3, y, z: z - cz * 3, vy: 0.4, r0: 0.5, r1: 2, dai: 2.4, c: [0.16, 0.15, 0.14], a: 0.55 });
      else if ((p.state === "roll" || (p.live && p.v > 50)) && rnd() < dt * 22) fx.puff({ x: x - sx * L.s * 2.6, y: y + 0.9, z: z - cz * L.s * 2.6, vx: -sx * 9, vz: -cz * 9, ma: 5, r0: 0.35, r1: 0.7, dai: 0.22, c: [0.5, 0.36, 0.22], n: 1, ng: 0.9, a: 0.5 });
    }
  }
  private helis(v: View, dt: number, al: number): void {
    const { s } = this;
    for (const m of s.w.air.helis.list) {
      const { u } = m;
      if (u.gone || m.state === "gone") continue;
      const x = u.px + (u.x - u.px) * al;
      const z = u.pz + (u.z - u.pz) * al;
      if (!this.inside(v, x, z)) continue;
      const wreck = u.hp <= 0 && m.state !== "fall";
      if (!wreck && m.state !== "fall" && !s.visible(u) && !this.sees(m)) continue;
      const y = m.py + (m.y - m.py) * al;
      this.at(x, y, z, lerpA(u.pa, u.a, al), m.pn + (m.n - m.pn) * al, m.pb + (m.b - m.pb) * al, HELI);
      this.rotor(u.nation, u.hp <= 0 ? 0.9 : Math.max(0, 0.5 - u.hp / u.hp0), wreck ? 0 : u.alt > 0.5 || m.state !== "park" ? 1 : 0.12);
      if (m.state === "fall") s.fx.burn(x, y + 1, z, dt * 4, 0.9);
      else if (!wreck && u.alt < 7 && u.alt > 0.6 && rnd() < dt * 9 && ENV.uWet.value < 0.4) {
        const a = rnd() * 6.283;
        s.fx.puff({ x: x + Math.cos(a) * 3, y: s.w.map.y(x, z) + 0.3, z: z + Math.sin(a) * 3, vx: Math.cos(a) * 7, vz: Math.sin(a) * 7, vy: 0.3, ma: 1.6, r0: 0.6, r1: 2.2, dai: 1.3, c: ENV.uSnow.value > 0.5 ? [0.6, 0.62, 0.66] : [0.3, 0.25, 0.18], a: 0.24 });
      }
    }
  }
  private rotor(side: number, burn: number, k: number): void {
    const { actors, A } = this.s;
    const c = A.models.truc.parts.canh?.pivot;
    if (burn < 0.85) this.dot(side, 3.5);
    actors.put("truc", "than", this.M, side, burn, 0.4, 1);
    if (c) actors.put("truc", "canh", this.M.multiply(this.T.makeTranslation(c.x, c.y, c.z)).multiply(this.T.makeRotationY(this.spin * k)), side, burn, 0.4, 0);
  }

  /** Xe Tên lửa Quỹ đạo: quả đạn nằm trên lưng xe, dựng đứng dần lúc chuẩn bị phóng. */
  private launchers(v: View, dt: number, al: number): void {
    const { s } = this;
    const { w, actors, fx } = s;
    for (const l of w.orbital.list) {
      if (l.dead || !(s.reveal || l.side === s.me || (l.seenAt >= 0 && w.t - l.seenAt < 3)) || !this.inside(v, l.x, l.z, 20)) continue;
      const x = l.px + (l.x - l.px) * al;
      const z = l.pz + (l.z - l.pz) * al;
      const a = lerpA(l.pa, l.a, al);
      const sx = Math.sin(a);
      const cz = Math.cos(a);
      const f = w.map.y(x + sx * 4, z + cz * 4);
      const b = w.map.y(x - sx * 4, z - cz * 4);
      const y = (f + b) / 2;
      const tilt = Math.atan2(f - b, 8);
      const burn = Math.max(0, 0.5 - l.hp / ORBITAL.hp);
      this.at(x, y, z, a, tilt, 0, 1.45);
      actors.putAll("xetai", this.M, l.side, burn, 0.3, 1);
      s.marks.add(x, y + 5.5, z, l.side, DOT.car);
      // vừa phóng xong thì lưng xe trống tới khi nạp lại
      if (l.state !== "fold" && (w.t >= l.readyAt || l.readyAt - w.t < 20)) {
        const up = l.up * 1.5 + tilt * (1 - l.up);
        const half = 3.2;
        const back = -3.4;
        this.at(x + sx * (back + Math.cos(up) * half), y + 3.5 + Math.sin(up) * half, z + cz * (back + Math.cos(up) * half), a, up, 0, 1.5);
        actors.putAll("hanhtrinh", this.M, l.side, burn, 0.2, 1);
      }
      if (l.state === "move" && rnd() < dt * 5) fx.dust(x - sx * 4, z - cz * 4, 1, ENV.uWet.value > 0.4 || ENV.uSnow.value > 0.5);
    }
  }
  private missiles(v: View, dt: number, al: number): void {
    const { s } = this;
    const { fx, actors } = s;
    for (const m of s.w.air.flak.missiles) {
      if (m.dead || m.delay > 0) continue;
      const x = m.px + (m.x - m.px) * al;
      const y = m.py + (m.y - m.py) * al;
      const z = m.pz + (m.z - m.pz) * al;
      if (!this.inside(v, x, z, m.kind === "nuke" || m.kind === "orbital" ? 120 : 30)) continue;
      if ((m.kind === "cruise" || m.kind === "swarm") && !this.sees(m)) continue;
      const pitch = Math.asin(Math.max(-1, Math.min(1, m.dy)));
      const k = m.kind === "nuke" ? 1.5 : m.kind === "cruise" ? 0.85 : m.kind === "swarm" ? 0.55 : m.kind === "orbital" ? 1.5 : 0.8;
      this.at(x, y, z, m.a, pitch, 0, k);
      actors.putAll(m.kind === "nuke" ? "nhiethach" : m.kind === "cruise" || m.kind === "orbital" ? "hanhtrinh" : "tenlua", this.M, m.side, 0, 0.2, 1);
      let t = this.trails.get(m.id);
      if (!t) this.trails.set(m.id, (t = { x: m.px, y: m.py, z: m.pz, seen: 0 }));
      t.seen = this.frame;
      if (m.t > MISSILES[m.kind].burn) continue;
      const dx = x - t.x;
      const dy = y - t.y;
      const dz = z - t.z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const step = (m.kind === "nuke" ? 2.4 : m.kind === "cruise" ? 3.6 : 1.7) / Math.max(0.4, fx.density) * Math.max(1, s.camera.span / 260);
      const n = Math.min(24, Math.floor(d / step));
      for (let i = 1; i <= n; i++) {
        const u = (i * step) / d;
        const w = m.kind === "nuke" ? 2.6 : m.kind === "cruise" ? 0.55 : m.kind === "swarm" ? 0.5 : m.kind === "orbital" ? 2 : 1;
        fx.puff({ x: t.x + dx * u, y: t.y + dy * u, z: t.z + dz * u, vx: h() * 0.5, vy: 0.15, vz: h() * 0.5, r0: 0.34 * w, r1: 1.25 * w, dai: (m.kind === "cruise" ? 0.9 : 2) + rnd() * 0.8, c: [0.5, 0.49, 0.47], a: 0.46, n: 0.85, ng: 0.16 });
      }
      if (n) {
        const u = (n * step) / d;
        t.x += dx * u;
        t.y += dy * u;
        t.z += dz * u;
      }
      if (m.kind === "nuke" && this.frame % 3 === 0) fx.flash(x, y, z, 500);
      void dt;
    }
    if (this.frame % 120 === 0) for (const [k, t] of this.trails) if (this.frame - t.seen > 90) this.trails.delete(k);
    for (const b of s.w.air.bombs) {
      const u = Math.max(0, Math.min(1, (s.w.t + al * 0.1 - 0.1 - b.born) / (b.at - b.born || 1)));
      const x = b.x0 + (b.x - b.x0) * u;
      const z = b.z0 + (b.z - b.z0) * u;
      if (!this.inside(v, x, z)) continue;
      const g = s.w.map.y(b.x, b.z);
      const y = g + (b.y0 - g) * (1 - u * u);
      this.at(x, y, z, Math.atan2(b.x - b.x0, b.z - b.z0), -u * 1.25, 0, 1.5);
      actors.putAll("bom", this.M, b.side, 0, 0.5, 0);
    }
  }

  private carSeen(c: Convoy, sky: Set<Convoy>): boolean {
    const { s } = this;
    return s.reveal || c.side === s.me || sky.has(c) || (c.seen[s.me] >= 0 && s.w.t - c.seen[s.me] < 5);
  }
  private convoys(v: View, dt: number, al: number): void {
    const { s } = this;
    const { w, actors, fx } = s;
    const sky = new Set<Convoy>();
    for (const [f, t] of w.air.flak.sky[s.me]) if (f instanceof Cargo && w.t - t < 2.4) sky.add(f.c);
    const one = (m: string, x: number, z: number, a: number, side: number, burn: number, k = 1, dy = 0): void => {
      if (!this.inside(v, x, z, 15)) return;
      const f = 3 * k;
      const g = w.map;
      const s1 = g.y(x + Math.sin(a) * f, z + Math.cos(a) * f);
      const s2 = g.y(x - Math.sin(a) * f, z - Math.cos(a) * f);
      this.at(x, (s1 + s2) / 2 + dy, z, a, Math.atan2(s1 - s2, 2 * f), 0, k);
      actors.putAll(m, this.M, side, burn, (x * 0.13) % 1, 1);
      // cả đoàn tàu hỏa chỉ một chấm ở đầu máy
      if (burn < 0.9 && (m === "dautau" || m === "xetai")) s.marks.add(x, (s1 + s2) / 2 + dy + 3.4, z, side, DOT.car * 0.75);
    };
    for (const c of w.supply.convoys) {
      if (c.dead || !this.carSeen(c, sky)) continue;
      const q = c.ps + (c.s - c.ps) * al;
      if (!this.inside(v, c.x, c.z, 60)) continue;
      const burn = Math.max(0, 0.6 - c.hp / c.hp0);
      const moving = c.s > c.ps + 0.01;
      if (c.kind === "train") {
        const head = c.way.at(q);
        one("dautau", head.x, head.z, head.a, c.nation, burn);
        const oil = c.load[0] > c.load[1] + c.load[2];
        for (let i = 0; i < 5; i++) {
          const p = c.way.at(Math.max(0, q - 7.4 - i * 6.7));
          if (q - 7.4 - i * 6.7 < 0) break;
          one(i === 4 ? "toapk" : i % 2 === (oil ? 0 : 1) ? "toadau" : "toahang", p.x, p.z, p.a, c.nation, burn);
        }
        if (moving && rnd() < dt * 9 && this.inside(v, head.x, head.z)) fx.puff({ x: head.x, y: w.map.y(head.x, head.z) + 3.4, z: head.z, vx: 0.4, vy: 2.4, ma: 0.4, r0: 0.45, r1: 1.9, dai: 1.8, c: [0.24, 0.23, 0.22], a: 0.4 });
      } else if (c.kind === "truck") {
        const n = Math.max(2, Math.min(5, 2 + Math.ceil(c.cars / 2)));
        for (let i = 0; i < n; i++) {
          const o = q - i * 9.5;
          const p = c.way.at(Math.max(0, o));
          if (o < 0 && i) break;
          one("xetai", p.x, p.z, p.a, c.nation, burn);
          if (moving && rnd() < dt * 3) fx.dust(p.x - Math.sin(p.a) * 3, p.z - Math.cos(p.a) * 3, 1, ENV.uWet.value > 0.4 || ENV.uSnow.value > 0.5);
        }
      } else if (c.kind === "ship" || c.kind === "container") {
        const p = c.way.at(q);
        const k = c.kind === "container" ? 1.35 : 0.85;
        this.at(p.x, WATER_Y + Math.sin(ENV.uTime.value * 0.9 + c.id) * 0.12, p.z, p.a, Math.sin(ENV.uTime.value * 0.7 + c.id) * 0.012, Math.sin(ENV.uTime.value * 0.8 + c.id * 2) * 0.02, k);
        actors.putAll("tauhang", this.M, c.nation, burn, 0.4, 1);
        this.dot(c.nation, 7);
        if (moving) this.wake(p.x - Math.sin(p.a) * 17 * k, p.z - Math.cos(p.a) * 17 * k, p.a, dt, k);
        if (burn > 0.2) fx.burn(p.x, 3, p.z, dt, 1.4);
      } else if (c.kind === "heli") {
        const p = c.way.at(q);
        const up = Math.min(9, 1 + Math.min(q, c.way.len - q) * 0.35);
        this.at(p.x, w.map.y(p.x, p.z) + up, p.z, p.a, -0.12, 0, HELI);
        this.rotor(c.nation, burn, 1);
      } else {
        const p = c.way.at(q);
        const left = c.way.len - q;
        const y = c.kind === "drop" ? 32 : Math.min(30, 1.2 + Math.max(0, left - 26) * 0.24);
        this.at(p.x, w.map.y(p.x, p.z) + y, p.z, p.a, c.kind === "plane" && left < 120 ? 0.05 : 0, 0, 0.6);
        actors.putAll("vantai", this.M, c.nation, burn, 0.4, 1);
        this.dot(c.nation, 3);
        if (burn > 0.1 && rnd() < dt * 20) fx.puff({ x: p.x, y: w.map.y(p.x, p.z) + y, z: p.z, r0: 0.8, r1: 3, dai: 2.6, c: [0.12, 0.11, 0.1], a: 0.6 });
      }
    }
    for (let i = this.crates.length - 1; i >= 0; i--) {
      const k = this.crates[i];
      k.t += dt;
      if (k.t > 34) {
        this.crates.splice(i, 1);
        continue;
      }
      if (!this.inside(v, k.x, k.z)) continue;
      const g = w.map.y(k.x, k.z);
      const y = Math.max(0, 30 - k.t * 4.4);
      const sway = y > 0 ? Math.sin(k.t * 1.7 + k.a) * 0.16 : 0;
      const sink = k.t > 28 ? (k.t - 28) * 0.7 : 0;
      this.at(k.x + (y > 0 ? sway * 3 : 0), g + y + 2.4 - sink, k.z, k.a, sway, sway * 0.7, y > 0 ? 1.7 : 1.5);
      actors.putAll("du", this.M, k.side, 0, 0.5, 0);
    }
  }
  /** Bọt nước sau đuôi tàu. */
  wake(x: number, z: number, a: number, dt: number, k: number): void {
    if (rnd() < dt * 12 * this.s.fx.density) this.s.fx.puff({ x: x + h() * 2 * k, y: WATER_Y + 0.25, z: z + h() * 2 * k, vx: -Math.sin(a) * 1.4 + h(), vz: -Math.cos(a) * 1.4 + h(), ma: 0.6, r0: 0.9 * k, r1: 3.1 * k, dai: 3.4, c: [0.46, 0.5, 0.52], a: 0.24, vao: 0.1 });
  }
  private scoutPlanes(v: View, al: number): void {
    const { s } = this;
    for (const f of s.w.recon.flights) {
      if (f.state === "gone" || !this.sees(f as unknown as Flyer) || !this.inside(v, f.x, f.z)) continue;
      const k = (al - 1) * 0.1 * f.v;
      const x = f.x + Math.sin(f.a) * k;
      const z = f.z + Math.cos(f.a) * k;
      if (f.kind === "scan") {
        this.at(x, f.y, z, f.a, 0, 0, 0.62);
        s.actors.putAll("trinhsat", this.M, f.side, 0, 0.3, 1);
        this.dot(f.side, 3);
      } else {
        this.at(x, f.y, z, f.a, -0.14, 0, HELI);
        this.rotor(f.side, 0, 1);
      }
    }
  }

  // ---------- trời ----------
  private rain = 0;
  private flake = 0;
  private sheet(dt: number): void {
    const { s } = this;
    const W = s.w.sky.wave;
    const k = Math.min(1, dt * 0.6);
    this.rain += ((W === "rain" ? 0.75 : W === "storm" ? 1.25 : 0) - this.rain) * k;
    this.flake += ((W === "snow" ? 0.6 : W === "blizzard" ? 1.15 : 0) - this.flake) * k;
    this.flashK *= Math.exp(-dt * (this.flashK > 0.9 ? 1.2 : 5));
    const u = this.fall.material.uniforms;
    u.uRain.value = this.rain;
    u.uFlake.value = this.flake;
    u.uAsp.value = s.camera.w / s.camera.h;
    u.uZoom.value = 1 - s.camera.paper;
    u.uFlash.value = this.flashK < 0.01 ? 0 : Math.min(0.96, this.flashK);
    this.fall.visible = this.rain > 0.02 || this.flake > 0.02 || this.flashK > 0.01;
    for (const b of this.bolts) {
      b.t -= dt;
      b.mesh.visible = b.t > 0 && (b.t > 0.16 || Math.floor(b.t * 40) % 2 === 0);
    }
  }
  /** Tia sét: dải gấp khúc từ mây xuống đất. */
  private strike(x: number, z: number): void {
    let b = this.bolts.find((q) => q.t <= 0);
    if (!b) {
      if (this.bolts.length > 3) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(15 * 6 * 3), 3));
      const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 10, 14), side: THREE.DoubleSide }));
      mesh.frustumCulled = false;
      mesh.renderOrder = 22;
      this.s.scene.add(mesh);
      this.bolts.push((b = { mesh, t: 0 }));
    }
    const P = b.mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
    const g = this.s.w.map.y(x, z);
    let px = x + h() * 14;
    let py = g + 130;
    let k = 0;
    for (let i = 1; i <= 15; i++) {
      const ny = g + 130 * (1 - i / 15);
      const nx = i === 15 ? x : x + h() * 15 * (1 - i / 17);
      const t0 = 0.16 + (1 - (i - 1) / 15) * 0.34;
      const t1 = 0.16 + (1 - i / 15) * 0.34;
      for (const [a, c] of [[px - t0, py], [px + t0, py], [nx + t1, ny], [px - t0, py], [nx + t1, ny], [nx - t1, ny]]) P.setXYZ(k++, a, c, z);
      px = nx;
      py = ny;
    }
    P.needsUpdate = true;
    b.t = 0.34;
    this.flashK = Math.max(this.flashK, 0.42);
    this.s.fx.flash(x, g + 14, z, 2600);
    this.s.fx.boom(x, z, 0.8);
  }
  private twister(v: View, dt: number): void {
    const T = this.s.w.weather.twister;
    if (!T || !this.inside(v, T.x, T.z, 40)) return;
    const { fx } = this.s;
    const y0 = this.s.w.map.y(Math.max(1, T.x), Math.max(1, T.z));
    const calm = this.s.w.t < T.at;
    const n = Math.ceil(dt * (calm ? 40 : 95) * fx.density);
    for (let i = 0; i < n; i++) {
      const u = rnd() * rnd();
      const y = y0 + u * 62;
      const r = 1.6 + u * 17;
      const a = rnd() * 6.283;
      fx.puff({ x: T.x + Math.cos(a) * r, y, z: T.z + Math.sin(a) * r, vx: -Math.sin(a) * (15 + r), vz: Math.cos(a) * (15 + r), vy: 5, ma: 0.9, r0: 1 + u * 2, r1: 2.4 + u * 5, dai: 1.1, c: calm ? [0.36, 0.38, 0.4] : [0.25, 0.23, 0.2], a: calm ? 0.2 : 0.4, vao: 0.05, vq: 1 });
    }
  }
  /** Vùng nhiệt hạch còn cháy. */
  private burnt(v: View, dt: number): void {
    for (const b of this.s.w.nukes.burns) {
      const n = dt * 26 * this.s.fx.density;
      for (let i = 0; i < n + rnd(); i++) {
        const a = rnd() * 6.283;
        const r = Math.sqrt(rnd()) * b.r1;
        const x = b.x + Math.cos(a) * r;
        const z = b.z + Math.sin(a) * r;
        if (this.inside(v, x, z, 0) && this.s.w.map.inside(x, z)) this.s.fx.burn(x, this.s.w.map.y(x, z) + 0.6, z, 0.12, 1.7);
      }
    }
  }
  /** Nấm nhiệt hạch: chớp trắng, hai vòng ép, cột khói, tán nấm. */
  private mushroom(x: number, z: number, r1: number, r2: number): void {
    const { fx } = this.s;
    const y = this.s.w.map.y(x, z);
    this.flashK = 2.4;
    this.s.camera.shake = 3.2;
    fx.flash(x, y + 30, z, 90000);
    fx.ring(x, z, r1, 1.7, [3.4, 2.1, 1]);
    fx.ring(x, z, r2, 3, [1.1, 0.9, 0.7]);
    for (let i = 0; i < 90 * fx.density; i++) {
      const a = rnd() * 6.283;
      const s = 30 + rnd() * 34;
      fx.puff({ x: x + Math.cos(a) * 6, y: y + 2, z: z + Math.sin(a) * 6, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 1 + rnd() * 2, ma: 0.62, r0: 4, r1: 13 + rnd() * 6, dai: 7 + rnd() * 4, c: [0.24, 0.2, 0.15], a: 0.6, n: 0.7, ng: 1.6 });
    }
    for (let i = 0; i < 70 * fx.density; i++) fx.puff({ x: x + h() * 14, y: y + 3 + rnd() * 10, z: z + h() * 14, vx: h() * 6, vz: h() * 6, vy: 9 + rnd() * 20, ma: 0.18, r0: 7, r1: 12 + rnd() * 6, dai: 9 + rnd() * 5, c: [0.17, 0.14, 0.12], a: 0.92, n: 1.25, ng: 5.5 });
    for (let i = 0; i < 110 * fx.density; i++) {
      const a = rnd() * 6.283;
      const r = 6 + rnd() * 20;
      fx.puff({ x: x + Math.cos(a) * r * 0.4, y: y + 30 + rnd() * 10, z: z + Math.sin(a) * r * 0.4, vx: Math.cos(a) * r * 0.9, vz: Math.sin(a) * r * 0.9, vy: 11 + rnd() * 10, ma: 0.3, r0: 9, r1: 20 + rnd() * 9, dai: 11 + rnd() * 5, c: [0.2, 0.165, 0.14], a: 0.94, n: 1.4, ng: 7, vao: 0.25 });
    }
  }

  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private events(v: View): void {
    const { fx, w, camera } = this.s;
    for (const e of w.ev as Ev[]) {
      const x = e.x ?? 0;
      const z = e.z ?? 0;
      if (e.k === "nuke") {
        this.mushroom(x, z, e.r ?? 130, e.n ?? 200);
        continue;
      }
      if (e.k === "crate") {
        if (this.crates.length < 40) this.crates.push({ x, z, y: 30, t: rnd() * 1.4, side: e.side ?? 0, a: rnd() * 6 });
        continue;
      }
      if (e.k === "bolt") {
        if (this.inside(v, x, z, 60)) this.strike(x, z);
        else this.flashK = Math.max(this.flashK, 0.12);
        continue;
      }
      if (!this.inside(v, x, z, 40)) continue;
      const y = e.y ?? w.map.y(x, z) + 2;
      switch (e.k) {
        case "flak":
        case "airgun":
          this.a.set(x, y, z);
          this.b.set(e.tx!, e.r!, e.tz!);
          fx.trace(this.a, this.b, 250, { len: 2.6, r: 0.055, color: e.side === this.s.me ? [12, 8, 2.4] : [14, 4.5, 1.6] });
          if (e.k === "flak" && rnd() < 0.4) fx.muzzle(x, y, z, 0, 0, 0.5);
          if (e.k === "flak" && rnd() < 0.3) fx.puff({ x: e.tx!, y: e.r!, z: e.tz!, r0: 0.3, r1: 1.5, dai: 1.6, c: [0.09, 0.09, 0.09], a: 0.7, n: 0.9, ng: 0.12 });
          break;
        case "launch":
          if (e.kind === "sam" || e.kind === "cruise" || e.kind === "swarm" || e.kind === "nuke" || (e.kind === "orbital" && y < 60)) {
            const k = e.kind === "nuke" ? 3 : e.kind === "orbital" ? 2.2 : 1;
            for (let i = 0; i < 6 * k; i++) fx.puff({ x: x + h() * k, y, z: z + h() * k, vx: h() * 9 * k, vy: 0.8, vz: h() * 9 * k, ma: 2, r0: 0.7 * k, r1: 2.6 * k, dai: 2.2, c: [0.44, 0.42, 0.39], a: 0.6, n: 0.9, ng: 0.35 });
            fx.flash(x, y + 1, z, 500 * k);
          }
          break;
        case "airburst": {
          const k = e.n === 2 ? 3 : e.n ? 1.4 : 0.9;
          fx.flash(x, y, z, 700 * k);
          for (let i = 0; i < 9 * k; i++) fx.puff({ x, y, z, vx: h() * 11 * k, vy: h() * 9 * k, vz: h() * 11 * k, ma: 3, r0: 0.6 * k, r1: 2.2 * k, dai: 1.6 + rnd(), c: [0.1, 0.095, 0.09], a: 0.85, n: 1.1, ng: 0.5 });
          break;
        }
        case "planedown":
          fx.flash(x, y, z, 1600);
          for (let i = 0; i < 16; i++) fx.puff({ x, y, z, vx: h() * 13, vy: h() * 9, vz: h() * 13, ma: 2.4, r0: 1, r1: 3.4, dai: 2 + rnd(), c: [0.1, 0.09, 0.085], a: 0.95, n: 1.4, ng: 1 });
          camera.shake = Math.min(1, camera.shake + 0.25);
          break;
        case "crash":
          fx.boom(x, z, e.kind === "valk" ? 2 : 1.4, w.map.water[w.map.cell(x, z)] === 3);
          camera.shake = Math.min(1.2, camera.shake + 0.5);
          break;
        case "flare2":
          for (let i = 0; i < 4; i++) {
            const s = i % 2 ? 1 : -1;
            this.a.set(x, y, z);
            this.b.set(x + s * (5 + rnd() * 8), Math.max(1, y - 11 - rnd() * 6), z + h() * 14);
            fx.trace(this.a, this.b, 13, { len: 0.7, r: 0.17, color: [16, 12, 6], smoke: 9, arc: 1.5 });
          }
          break;
        case "sead":
          fx.flash(x, y, z, 380);
          break;
        case "convoydown":
          for (let i = 0; i < (e.kind === "train" ? 4 : 2); i++) setTimeout(() => fx.boom(x + h() * 14, z + h() * 14, 1.3), i * 210);
          camera.shake = Math.min(1, camera.shake + 0.4);
          break;
        case "bridge":
          if (!e.ok) for (let i = 0; i < 4; i++) setTimeout(() => fx.boom(x + h() * 12, z + h() * 12, 1.2, i % 2 === 1), i * 170);
          break;
        case "ability":
          fx.ring(x, z, e.r ?? 40, 1.1, e.kind === "emp" ? [0.5, 1.2, 2.2] : e.kind === "surge" ? [2, 1.3, 0.4] : [0.6, 1.5, 0.7]);
          if (e.kind === "emp") this.flashK = Math.max(this.flashK, 0.25);
          break;
        default:
      }
    }
  }
  dispose(): void {
    for (const q of this.strips) {
      q.mesh.geometry.dispose();
      (q.mesh.material as THREE.MeshStandardMaterial).map?.dispose();
      (q.mesh.material as THREE.Material).dispose();
    }
    this.fall.geometry.dispose();
    this.fall.material.dispose();
    for (const b of this.bolts) b.mesh.geometry.dispose();
  }
}
