/** Vệt bọt sau tàu và ngư lôi: một dải mỏng nằm trên mặt nước, rộng dần và tan dần. Một lần vẽ cho tất cả. */
import * as THREE from "three";
import { WATER_Y } from "../sim/terrain";
import type { Assets } from "./assets";
import { ENV, SEE_GLSL } from "./material";

interface Trail {
  /** x, z, hướng ngang (x, z), lúc rải */
  p: number[];
  seen: number;
  w0: number;
  w1: number;
  life: number;
  a: number;
}
const MAX = 2600;

export class Wakes {
  readonly mesh: THREE.Mesh;
  private readonly all = new Map<number, Trail>();
  private readonly pos = new Float32Array(MAX * 6);
  private readonly dat = new Float32Array(MAX * 8);
  private readonly idx = new Uint16Array(MAX * 6);
  private t = 0;
  constructor(A: Assets) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    // ngang -1..1, dọc, độ đậm, tuổi 0..1
    g.setAttribute("aD", new THREE.BufferAttribute(this.dat, 4).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(new THREE.BufferAttribute(this.idx, 1).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { ...ENV, tN: { value: A.noise } },
      vertexShader: "attribute vec4 aD;varying vec4 d;varying vec2 p;void main(){d=aD;p=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec4 d;varying vec2 p;uniform sampler2D tN;uniform float uNight;\n${SEE_GLSL}
      void main(){float n=texture2D(tN,p*.055).r*.6+texture2D(tN,p*.17+.3).r*.55;float e=abs(d.x);
      // bọt dày ở giữa lúc mới, rồi rút về hai mép
      float body=mix(1.-e*e,smoothstep(.35,.85,e)*(1.-smoothstep(.9,1.,e))*1.1+.25*(1.-e),smoothstep(.05,.5,d.w));
      float a=d.z*body*smoothstep(.28+d.w*.32,.75+d.w*.2,n+.22)*(1.-d.w);
      vec3 c=mix(vec3(.62,.69,.71),vec3(.13,.17,.22),uNight);gl_FragColor=vec4(seeMix(c,p),a);
      #include <colorspace_fragment>
      }`
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
  }
  /** Gọi mỗi khung cho mỗi vật đang rẽ nước. */
  put(id: number, x: number, z: number, a: number, o: { w0: number; w1: number; life: number; a: number }): void {
    let q = this.all.get(id);
    if (!q) this.all.set(id, (q = { p: [], seen: 0, ...o }));
    q.seen = this.t;
    q.a = o.a;
    const n = q.p.length;
    const step = Math.max(0.9, o.w1 * 0.4);
    if (n && (q.p[n - 5] - x) ** 2 + (q.p[n - 4] - z) ** 2 < step * step) return;
    q.p.push(x, z, Math.cos(a), -Math.sin(a), this.t);
  }
  update(dt: number): void {
    this.t += dt;
    let v = 0;
    let k = 0;
    for (const [id, q] of this.all) {
      while (q.p.length && this.t - q.p[4] > q.life) q.p.splice(0, 5);
      if (!q.p.length && this.t - q.seen > 1) {
        this.all.delete(id);
        continue;
      }
      const n = q.p.length / 5;
      for (let i = 0; i < n && v + 2 <= MAX * 2 - 2; i++) {
        const j = i * 5;
        const age = (this.t - q.p[j + 4]) / q.life;
        const w = q.w0 + (q.w1 - q.w0) * Math.sqrt(age);
        const alpha = q.a * Math.min(1, i / 3);
        for (const s of [-1, 1]) {
          this.pos.set([q.p[j] + q.p[j + 2] * w * s, WATER_Y + 0.07, q.p[j + 1] + q.p[j + 3] * w * s], v * 3);
          this.dat.set([s, i, alpha, age], v * 4);
          v++;
        }
        if (i) {
          this.idx.set([v - 4, v - 3, v - 2, v - 3, v - 1, v - 2], k);
          k += 6;
        }
      }
    }
    const g = this.mesh.geometry;
    g.setDrawRange(0, k);
    this.mesh.visible = k > 0;
    if (k) for (const b of [g.attributes.position, g.attributes.aD, g.index!]) (b as THREE.BufferAttribute).needsUpdate = true;
  }
}
