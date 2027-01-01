/** KHÓI LỬA, VỆT ĐẠN, MẢNH VĂNG. Mỗi cụm khói là một ảnh 36 khung nướng sẵn chỗ sáng, chỗ tối, độ nóng. Cụm mới nở nhanh, nguội dần từ lửa sang khói. */
import * as THREE from "three";
import type { Assets } from "./assets";
import { ENV } from "./material";

const rnd = Math.random;
const h = (): number => rnd() - 0.5;

interface Puff {
  t: number;
  dai: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  g: number;
  ma: number;
  r0: number;
  r1: number;
  q: number;
  vq: number;
  a: number;
  c: [number, number, number];
  n: number;
  ng: number;
  vao: number;
  d: number;
}
interface Bit {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  t: number;
  dai: number;
  hot: boolean;
  q: number;
  w: number;
}
export interface Tracer {
  a: THREE.Vector3;
  b: THREE.Vector3;
  t: number;
  T: number;
  /** độ cong */
  arc: number;
  len: number;
  r: number;
  color: [number, number, number];
  smoke: number;
  acc: number;
  /** 1: mờ dần rồi mất (đang vọt lên khuất tầm nhìn); -1: hiện dần (đang rơi xuống) */
  fade?: 1 | -1;
}
interface Ring {
  x: number;
  y: number;
  z: number;
  r: number;
  t: number;
  dai: number;
  color: [number, number, number];
}

export class Fx {
  readonly group = new THREE.Group();
  private puffs: Puff[] = [];
  private bits: Bit[] = [];
  tracers: Tracer[] = [];
  private rings: Ring[] = [];
  private readonly a: THREE.InstancedBufferAttribute;
  private readonly b: THREE.InstancedBufferAttribute;
  private readonly c: THREE.InstancedBufferAttribute;
  private readonly smoke: THREE.Mesh;
  private readonly geo = new THREE.InstancedBufferGeometry();
  private readonly solid: THREE.InstancedMesh;
  private readonly ringMesh: THREE.InstancedMesh;
  /** đèn nổ: tối đa hai chỗ sáng nhất cùng lúc */
  readonly lights: THREE.PointLight[] = [];
  private readonly max: number;
  /** mật độ hiệu ứng, giảm khi máy yếu */
  density = 1;
  /** cỡ nhìn: xa thì phóng nhẹ cho dễ thấy */
  scale = 1;
  wind = 0.3;

  constructor(
    A: Assets,
    private readonly y: (x: number, z: number) => number,
    small: boolean
  ) {
    this.max = small ? 420 : 1000;
    this.density = small ? 0.55 : 1;
    const g = this.geo;
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const mk = (): THREE.InstancedBufferAttribute => {
      const q = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4);
      q.setUsage(THREE.DynamicDrawUsage);
      return q;
    };
    this.a = mk();
    this.b = mk();
    this.c = mk();
    g.setAttribute("a", this.a);
    g.setAttribute("b", this.b);
    g.setAttribute("c", this.c);
    A.smoke.generateMipmaps = false;
    A.smoke.minFilter = THREE.LinearFilter;
    this.smoke = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { t: { value: A.smoke }, uNight: ENV.uNight },
        vertexShader: `attribute vec4 a,b,c;varying vec2 u;varying vec4 B,C;varying float Y;void main(){u=position.xy*.5+.5;B=b;C=c;vec4 m=viewMatrix*vec4(a.xyz,1.);float s=sin(b.x),k=cos(b.x);m.xy+=mat2(k,s,-s,k)*position.xy*a.w;m.z+=a.w*.5;Y=b.w+position.y*a.w*.8;gl_Position=projectionMatrix*m;}`,
        fragmentShader: `uniform sampler2D t;uniform float uNight;varying vec2 u;varying vec4 B,C;varying float Y;vec4 o(float f){f=clamp(f,0.,35.);vec2 q=vec2(mod(f,6.),floor(f/6.));vec2 w=clamp(u,.01,.99);return texture2D(t,vec2((q.x+w.x)/6.,(q.y+1.-w.y)/6.));}
        void main(){float f=B.y*35.;vec4 e=mix(o(floor(f)),o(floor(f)+1.),fract(f));float a=e.a*B.z*smoothstep(-.35,.5,Y);if(a<.004)discard;float L=e.r;vec3 k=C.rgb*(vec3(.3,.33,.38)+vec3(2.1,1.8,1.4)*L*L)*mix(1.,.2,uNight);float q=clamp(e.g*1.5*C.a-(1.-C.a)*.55,0.,1.);k=mix(k,vec3(0.),q*.6);k+=vec3(7.,2.3,.42)*q*q*C.a+vec3(5.,4.4,2.6)*pow(q,5.)*C.a;gl_FragColor=vec4(k,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`
      })
    );
    this.smoke.frustumCulled = false;
    this.smoke.renderOrder = 20;
    this.solid = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 420);
    this.solid.count = 0;
    this.solid.frustumCulled = false;
    this.solid.renderOrder = 19;
    this.solid.setColorAt(0, new THREE.Color());
    this.ringMesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: "varying vec2 u;varying vec3 c;void main(){u=position.xz;c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
        fragmentShader: "varying vec2 u;varying vec3 c;void main(){float d=length(u);float k=smoothstep(.72,.95,d)*(1.-smoothstep(.95,1.,d));gl_FragColor=vec4(c*k,1.);}"
      }),
      24
    );
    this.ringMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(24 * 3), 3);
    this.ringMesh.count = 0;
    this.ringMesh.frustumCulled = false;
    this.ringMesh.renderOrder = 18;
    this.group.add(this.smoke, this.solid, this.ringMesh);
    for (let i = 0; i < 2; i++) {
      const l = new THREE.PointLight(0xffa050, 0, 70, 1.6);
      this.lights.push(l);
      this.group.add(l);
    }
  }

  puff(o: Partial<Puff>): void {
    if (this.puffs.length >= this.max) return;
    this.puffs.push({ t: 0, dai: 2, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, ma: 1.2, r0: 0.5, r1: 2, q: h() * 0.9, vq: h() * 0.25, a: 0.9, c: [0.2, 0.18, 0.16], n: 0, ng: 1, vao: 0, d: 0, ...o });
  }
  flash(x: number, y: number, z: number, I: number): void {
    const l = this.lights[0].intensity < this.lights[1].intensity ? this.lights[0] : this.lights[1];
    if (I < l.intensity) return;
    l.position.set(x, y, z);
    l.intensity = I;
  }
  private scatter(x: number, y: number, z: number, k: number, v: number, hot: boolean): void {
    for (let i = 0; i < k * this.density && this.bits.length < 260; i++) {
      const a = rnd() * 6.283;
      const s = v * (0.3 + rnd());
      this.bits.push({ x, y, z, vx: Math.cos(a) * s * 0.7, vy: s * (0.7 + rnd() * 0.7), vz: Math.sin(a) * s * 0.7, r: hot ? 0.05 + rnd() * 0.04 : 0.08 + rnd() * rnd() * 0.3, t: 0, dai: hot ? 0.5 + rnd() * 0.7 : 1.4 + rnd(), hot, q: rnd() * 6, w: h() * 14 });
    }
  }
  ring(x: number, z: number, r: number, dai = 0.5, color: [number, number, number] = [0.6, 0.5, 0.35]): void {
    if (this.rings.length < 24) this.rings.push({ x, y: this.y(x, z) + 0.4, z, r, t: 0, dai, color });
  }
  /** Tiếng nổ có đất đá: k là cỡ (1 = đạn pháo). */
  boom(x: number, z: number, k = 1, water = false, y0?: number): void {
    const y = y0 ?? this.y(x, z);
    const D = this.density;
    this.flash(x, y + 2.5 * k, z, 1100 * k);
    if (water) {
      this.splash(x, z, k);
      return;
    }
    for (let i = 0; i < 8 * D; i++) this.puff({ x: x + h() * 1.2 * k, y: y + 0.7 * k, z: z + h() * 1.2 * k, vx: h() * 7 * k, vy: (3 + rnd() * 8) * k, vz: h() * 7 * k, ma: 2.2, r0: 1.1 * k, r1: (2.6 + rnd() * 1.4) * k, dai: 1.8 + rnd() * 1.6, c: [0.11, 0.1, 0.09], n: 1, ng: 1.7, a: 0.96 });
    for (let i = 0; i < 5 * D; i++) this.puff({ x: x + h() * k, y: y + (1.5 + i * 0.7) * k, z: z + h() * k, vx: this.wind + h() * 1.4, vy: (4.2 + i * 0.75) * k, vz: h() * 1.4, ma: 0.62, r0: 1.3 * k, r1: (3 + rnd() * 1.4) * k, dai: 3.6 + rnd() * 2.4, c: [0.13, 0.118, 0.105], n: 0.75, ng: 2.4, a: 0.9 });
    const m = Math.round(11 * D);
    for (let i = 0; i < m; i++) {
      const a = (i / m) * 6.283 + h() * 0.4;
      const s = (8 + rnd() * 6) * k;
      this.puff({ x: x + Math.cos(a) * k, y: y + 0.45, z: z + Math.sin(a) * k, vx: Math.cos(a) * s, vy: 0.6 + rnd(), vz: Math.sin(a) * s, ma: 3.4, r0: 0.8 * k, r1: (2.1 + rnd() * 1.2) * k, dai: 1.6 + rnd() * 1.6, c: [0.2, 0.155, 0.1], a: 0.45 });
    }
    for (let i = 0; i < 5 * D; i++) {
      const a = rnd() * 6.283;
      const s = (4 + rnd() * 5) * k;
      const u = (10 + rnd() * 8) * k;
      for (let j = 0; j < 4; j++) this.puff({ x, y: y + 0.3, z, vx: Math.cos(a) * s * (1 - j * 0.13), vy: u * (1 - j * 0.13), vz: Math.sin(a) * s * (1 - j * 0.13), g: 15, ma: 0.5, r0: 0.32 * k, r1: (0.95 - j * 0.08) * k, dai: 1.1 + rnd() * 0.5, c: [0.2, 0.155, 0.1], a: 0.85 });
    }
    this.scatter(x, y + 0.4, z, 18 * k, 11 * k, false);
    this.scatter(x, y + 0.8, z, 12 * k, 13 * k, true);
    if (k > 1.2) this.ring(x, z, 9 * k, 0.45);
  }
  splash(x: number, z: number, k = 1): void {
    const y = this.y(x, z);
    for (let i = 0; i < 14 * this.density; i++) this.puff({ x: x + h() * k, y: y + 0.3 + i * 0.25 * k, z: z + h() * k, vx: h() * 2.5 * k, vy: (6 + rnd() * 9) * k, vz: h() * 2.5 * k, g: 12, ma: 0.5, r0: 0.5 * k, r1: (1.8 + rnd()) * k, dai: 1.2 + rnd() * 0.8, c: [0.55, 0.58, 0.6], a: 0.62 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283;
      this.puff({ x, y: y + 0.2, z, vx: Math.cos(a) * 6 * k, vy: 0.6, vz: Math.sin(a) * 6 * k, ma: 2.6, r0: 0.6 * k, r1: 2 * k, dai: 1.2, c: [0.5, 0.53, 0.55], a: 0.4 });
    }
  }
  /** Nổ nhỏ: đạn tăng trúng thép, lựu đạn. */
  pop(x: number, y: number, z: number, k = 1, dust: [number, number, number] = [0.22, 0.18, 0.13]): void {
    this.flash(x, y + 1, z, 260 * k);
    for (let i = 0; i < 5 * this.density + 1; i++) this.puff({ x: x + h() * 0.5, y: y + 0.2, z: z + h() * 0.5, vx: h() * 5 * k, vy: 1.5 + rnd() * 3, vz: h() * 5 * k, ma: 2.6, r0: 0.45 * k, r1: (1.3 + rnd() * 0.7) * k, dai: 0.9 + rnd() * 0.8, c: dust, n: i < 3 ? 0.9 : 0, ng: 0.6, a: 0.8 });
    this.scatter(x, y + 0.3, z, 7 * k, 7, true);
  }
  /** Xe tăng, pháo bắn: chớp nòng và bụi hai bên. */
  gun(x: number, y: number, z: number, dx: number, dz: number, k = 1): void {
    this.flash(x, y + 0.4, z, 420 * k);
    for (let i = 0; i < 5; i++) this.puff({ x: x + dx * i * 0.5 * k, y, z: z + dz * i * 0.5 * k, vx: dx * (16 - i), vy: 0.4, vz: dz * (16 - i), ma: 7, r0: 0.38 * k, r1: 1.05 * k, dai: 0.4, c: [0.4, 0.36, 0.3], n: 1, ng: 0.5, a: 1 });
    for (let i = 0; i < 6 * this.density; i++) {
      const s = i % 2 ? 1 : -1;
      this.puff({ x, y, z, vx: dx * 3 + s * dz * (2 + i), vy: 0.7, vz: dz * 3 - s * dx * (2 + i), ma: 3, r0: 0.45 * k, r1: 1.8 * k, dai: 1.4 + rnd(), c: [0.42, 0.39, 0.35], a: 0.4 });
    }
    for (let i = 0; i < 5 * this.density; i++) this.puff({ x: x + dx * (1 + i * 0.8) + h(), y: this.y(x, z) + 0.3, z: z + dz * (1 + i * 0.8) + h(), vx: h() * 3, vy: 0.5, vz: h() * 3, ma: 2, r0: 0.6 * k, r1: 2 * k, dai: 1.5 + rnd(), c: [0.28, 0.22, 0.15], a: 0.3 });
  }
  muzzle(x: number, y: number, z: number, dx: number, dz: number, r = 0.26): void {
    this.puff({ x, y, z, vx: dx * 3, vz: dz * 3, r0: r * 0.45, r1: r, dai: 0.07, c: [1, 0.8, 0.4], n: 1.4, ng: 1, a: 1 });
  }
  trace(a: THREE.Vector3, b: THREE.Vector3, v: number, o: Partial<Tracer> = {}): void {
    if (this.tracers.length > 260) return;
    this.tracers.push({ a: a.clone(), b: b.clone(), t: 0, T: Math.max(0.05, a.distanceTo(b) / v), arc: 0, len: 3.2, r: 0.07, color: [14, 7, 2], smoke: 0, acc: 0, ...o });
  }
  /** Đám cháy âm ỉ: gọi đều mỗi khung với dt. */
  burn(x: number, y: number, z: number, dt: number, k = 1): void {
    if (rnd() < dt * 5 * k * this.density + 0.0001) this.puff({ x: x + h() * 1.1 * k, y: y + rnd() * 0.3, z: z + h() * 1.1 * k, vx: this.wind + 0.35 + h() * 0.4, vy: 2 + rnd() * 0.8, vz: h() * 0.4, ma: 0.12, r0: 0.6 * k, r1: (2.8 + rnd() * 1.5) * k, dai: 5 + rnd() * 2.5, c: [0.085, 0.08, 0.076], n: 0.8, ng: 1, a: 0.82, vao: 0.1 });
    if (rnd() < dt * 4 * k) this.puff({ x: x + h() * k, y, z: z + h() * k, vy: 1.9 + rnd(), vx: 0.2, ma: 0.2, r0: 0.35 * k, r1: 0.8 * k, dai: 0.65, c: [0.2, 0.12, 0.06], n: 1.1, ng: 0.55, a: 0.95 });
  }
  /** Bụi sau xe chạy. */
  dust(x: number, z: number, k: number, wet: boolean): void {
    if (wet) return;
    this.puff({ x: x + h(), y: this.y(x, z) + 0.3, z: z + h(), vx: this.wind + h() * 0.8, vy: 0.4 + rnd() * 0.4, vz: h() * 0.8, ma: 0.9, r0: 0.5, r1: 1.9 * k, dai: 1.7 + rnd(), c: [0.3, 0.25, 0.18], a: 0.2, vao: 0.12 });
  }
  /** Màn khói che mắt địch. */
  screen(x: number, z: number, r: number): void {
    const y = this.y(x, z);
    for (let i = 0; i < 9; i++) {
      const a = rnd() * 6.283;
      const d = Math.sqrt(rnd()) * r * 0.7;
      this.puff({ x: x + Math.cos(a) * d * 0.4, y: y + 0.8 + rnd() * 1.4, z: z + Math.sin(a) * d * 0.4, vx: Math.cos(a) * d * 0.5, vz: Math.sin(a) * d * 0.5, vy: 0.3, ma: 0.9, r0: 1, r1: r * 0.55, dai: 13 + rnd() * 3, c: [0.42, 0.42, 0.41], a: 0.66, vao: 0.03, vq: h() * 0.12 });
    }
  }

  private readonly M = new THREE.Matrix4();
  private readonly Q = new THREE.Quaternion();
  private readonly E = new THREE.Euler();
  private readonly P = new THREE.Vector3();
  private readonly S = new THREE.Vector3();
  private readonly D = new THREE.Vector3();
  private readonly K = new THREE.Color();
  update(dt: number, cam: THREE.Camera): void {
    const P = this.P;
    const cp = cam.position;
    for (const o of this.puffs) {
      o.t += dt;
      const f = Math.exp(-o.ma * dt);
      o.vx *= f;
      o.vz *= f;
      o.vy = o.vy * f - o.g * dt;
      o.x += (o.vx + this.wind) * dt;
      o.y += o.vy * dt;
      o.z += o.vz * dt;
      o.q += o.vq * dt;
      o.d = (o.x - cp.x) ** 2 + (o.y - cp.y) ** 2 + (o.z - cp.z) ** 2;
    }
    this.puffs = this.puffs.filter((o) => o.t < o.dai);
    this.puffs.sort((a, b) => b.d - a.d);
    this.puffs.forEach((o, i) => {
      const t = o.t / o.dai;
      const r = (o.r0 + (o.r1 - o.r0) * (1 - Math.pow(1 - t, 2.4))) * this.scale;
      const v = o.vao ? Math.min(1, o.t / o.vao / 3) : 1;
      this.a.setXYZW(i, o.x, o.y, o.z, r * 1.35);
      this.b.setXYZW(i, o.q, 0.06 + t * 0.94, o.a * v * Math.min(1, (1 - t) * 2.2), o.y - this.y(o.x, o.z));
      this.c.setXYZW(i, o.c[0], o.c[1], o.c[2], Math.max(0, o.n * (1 - o.t / o.ng)));
    });
    const n = this.puffs.length;
    this.geo.instanceCount = n;
    this.smoke.visible = n > 0;
    for (const a of [this.a, this.b, this.c]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * 4);
      a.needsUpdate = n > 0;
    }
    for (const l of this.lights) l.intensity = l.intensity < 2 ? 0 : l.intensity * Math.exp(-dt * 9);
    let k = 0;
    const put = (r: number, g: number, b: number): void => {
      if (k >= 420) return;
      this.solid.setMatrixAt(k, this.M);
      this.solid.setColorAt(k++, this.K.setRGB(r, g, b));
    };
    for (const o of this.bits) {
      o.t += dt;
      o.vy -= (o.hot ? 9 : 17) * dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.z += o.vz * dt;
      const g = this.y(o.x, o.z);
      if (o.y < g + 0.04) {
        o.y = g + 0.04;
        o.vx *= 0.5;
        o.vz *= 0.5;
        o.vy *= -0.25;
        o.w *= 0.4;
      }
      o.q += o.w * dt;
      this.M.compose(P.set(o.x, o.y, o.z), this.Q.setFromEuler(this.E.set(o.q, o.q * 0.7, o.q * 0.4)), this.S.set(o.r, o.r * 0.6, o.r * 1.3));
      const e = 1 - o.t / o.dai;
      if (o.hot) put(9 * e, 3.2 * e, 0.6);
      else put(0.075, 0.062, 0.048);
    }
    this.bits = this.bits.filter((o) => o.t < o.dai);
    for (const d of this.tracers) {
      d.t += dt;
      if (d.t < 0) continue; // chưa tới lúc hiện
      const u = Math.min(1, d.t / d.T);
      const q = d.fade ? 1 - (d.fade > 0 ? u : 1 - u) ** 3 : 1;
      P.lerpVectors(d.a, d.b, u);
      P.y += d.arc * 4 * u * (1 - u);
      this.D.subVectors(d.b, d.a);
      this.D.y += d.arc * 4 * (1 - 2 * u);
      this.D.normalize();
      this.M.compose(P, this.Q.setFromUnitVectors(this.S.set(0, 0, 1), this.D), new THREE.Vector3(d.r * this.scale * q, d.r * this.scale * q, d.len * q));
      put(d.color[0], d.color[1], d.color[2]);
      if (d.smoke) {
        d.acc += dt * d.smoke * this.density * q;
        while (d.acc > 1) {
          d.acc--;
          this.puff({ x: P.x - this.D.x * rnd() * 2, y: P.y - this.D.y * rnd() * 2, z: P.z - this.D.z * rnd() * 2, vx: h() * 0.6, vy: 0.2, vz: h() * 0.6, r0: 0.35, r1: 1.4, dai: 1.6 + rnd() * 0.8, c: [0.42, 0.41, 0.39], a: 0.42, n: 0.5, ng: 0.25 });
        }
      }
    }
    this.tracers = this.tracers.filter((d) => d.t < d.T);
    this.solid.count = k;
    this.solid.visible = k > 0;
    this.solid.instanceMatrix.needsUpdate = true;
    if (this.solid.instanceColor) this.solid.instanceColor.needsUpdate = true;
    let m = 0;
    for (const r of this.rings) {
      r.t += dt;
      const u = Math.min(1, r.t / r.dai);
      const R = r.r * (1 - (1 - u) * (1 - u));
      this.M.makeScale(R, 1, R).setPosition(r.x, r.y, r.z);
      this.ringMesh.setMatrixAt(m, this.M);
      this.ringMesh.instanceColor!.setXYZ(m++, r.color[0] * (1 - u), r.color[1] * (1 - u), r.color[2] * (1 - u));
    }
    this.rings = this.rings.filter((r) => r.t < r.dai);
    this.ringMesh.count = m;
    this.ringMesh.visible = m > 0;
    this.ringMesh.instanceMatrix.needsUpdate = true;
    this.ringMesh.instanceColor!.needsUpdate = true;
  }
  dispose(): void {
    this.geo.dispose();
    this.solid.dispose();
    this.ringMesh.dispose();
  }
}
