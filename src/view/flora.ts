/** CÂY: mỗi cây là một tấm hình đứng quay về phía máy quay (ảnh nướng sẵn đúng góc nghiêng), xếp theo mảng bản đồ để bỏ qua phần ngoài màn hình. */
import * as THREE from "three";
import type { Terrain, Tree } from "../sim/terrain";
import type { Assets } from "./assets";
import { ENV, SEE_GLSL, SUN } from "./material";
import { TILT } from "./camera";

const CHUNK = 96;
/** thứ tự ô trong tấm ảnh: 0-3 thông, 4-5 cây lá xanh, 6 lá vàng, 7 bụi, 8-9 cháy trụi, 10 trơ cành, 11 bụi khô */
export type Leaf = "mild" | "autumn" | "winter";

export class Flora {
  readonly group = new THREE.Group();
  readonly shadeScene = new THREE.Scene();
  readonly mat: THREE.ShaderMaterial;
  private readonly attr: { a: THREE.InstancedBufferAttribute; b: THREE.InstancedBufferAttribute; idx: number[]; mesh: THREE.Mesh }[] = [];
  private readonly where = new Map<Tree, [number, number]>();
  private readonly shadeMesh: THREE.InstancedMesh;
  private readonly burnt = new Set<Tree>();
  dirty = false;

  constructor(
    private readonly A: Assets,
    private readonly map: Terrain,
    private readonly leaf: Leaf
  ) {
    const S = A.trees;
    const cells = S.loai.map((l) => new THREE.Vector4(l.w, l.y0, l.y1, l.h));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { ...ENV, tC: { value: A.treeColor }, tL: { value: A.treeLight }, uCell: { value: cells }, uGrid: { value: new THREE.Vector2(S.cot, S.hang) }, uSunC: { value: new THREE.Color(5, 4.05, 3.05) }, uSkyC: { value: new THREE.Color(0.62, 0.69, 0.77) }, uYaw: { value: new THREE.Vector2(1, 0) }, uFar: { value: 0 }, uCut: { value: 0.08 } },
      defines: { TILT_C: Math.cos(TILT).toFixed(5), TILT_S: Math.sin(TILT).toFixed(5) },
      vertexShader: `attribute vec4 aP;attribute vec4 aQ;uniform vec4 uCell[12];uniform vec2 uGrid,uYaw;uniform float uTime;varying vec2 vU;varying vec3 vT;varying vec3 vW;varying float vH;
      void main(){int k=int(aQ.x+.5);vec4 c=uCell[k];vec2 q=position.xy;float s=aP.w;float lx=q.x*c.x*s,ly=mix(c.y,c.z,q.y)*s;
      float sway=sin(uTime*1.3+aP.x*.21+aP.z*.17)*.05*q.y*q.y*s*step(float(k),7.5);
      vec3 right=vec3(uYaw.x,0.,-uYaw.y),fwd=vec3(uYaw.y,0.,uYaw.x);vec3 up=vec3(0.,TILT_C,0.)-fwd*TILT_S;
      vec3 w=aP.xyz+right*(lx+sway)+up*ly;
      // kéo tấm hình về phía máy quay một chút theo chiều cao để ngọn cây không chìm vào sườn đồi phía sau
      vec4 v=viewMatrix*vec4(w,1.);v.z+=max(0.,ly)*.35;
      vU=(vec2(mod(float(k),uGrid.x),floor(float(k)/uGrid.x))+vec2(aQ.w>.5?1.-(q.x+.5):q.x+.5,1.-q.y))/uGrid;vT=vec3(aQ.y,aQ.z,float(k));vW=aP.xyz;vH=q.y;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec2 vU;varying vec3 vT;varying vec3 vW;varying float vH;uniform sampler2D tC,tL,uNoise;uniform vec3 uSunC,uSkyC;uniform float uSnow,uNight,uWet,uCut;
      ${SEE_GLSL}
      void main(){vec3 l=texture2D(tL,vU).rgb;float a=l.b;float fw=fwidth(a);a=clamp((a-.42)/max(fw,.02)+.5,0.,1.);if(a<uCut)discard;
      vec3 c=texture2D(tC,vU).rgb;c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.62)*vec3(.86,.84,.8);c*=vec3(1.+vT.y*.22,1.+vT.x*.18,1.-vT.y*.12)*(.92+vT.x*.22);
      float sn=min(1.,uSnow)*smoothstep(.35,.8,l.g+(texture2D(uNoise,vU*5.).r-.5)*.3)*.85;c=mix(c,vec3(.72,.76,.82),sn);c*=1.-uWet*.25;
      vec3 o=c*(uSunC*l.r*(.55+.45*vH)*.318*2.1+uSkyC*(l.g*.75+.12));o=seeMix(o,vW.xz);gl_FragColor=vec4(o,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
    });
    this.mat.alphaToCoverage = true;
    this.mat.stencilWrite = true;
    this.mat.stencilRef = 1;
    this.mat.stencilZPass = THREE.ReplaceStencilOp;
    const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    const nx = Math.ceil(map.w / CHUNK);
    const nz = Math.ceil(map.h / CHUNK);
    const bins: number[][] = Array.from({ length: nx * nz }, () => []);
    map.trees.forEach((t, i) => bins[Math.min(nz - 1, Math.floor(t.z / CHUNK)) * nx + Math.min(nx - 1, Math.floor(t.x / CHUNK))].push(i));
    bins.forEach((L, q) => {
      if (!L.length) return;
      // xa trước, gần sau: đỡ viền răng cưa ở mép lá
      L.sort((a, b) => map.trees[a].z - map.trees[b].z);
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute("position", quad.attributes.position);
      g.setIndex(quad.index);
      const a = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 4), 4);
      const b = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 4), 4);
      g.setAttribute("aP", a);
      g.setAttribute("aQ", b);
      g.instanceCount = L.length;
      const x = ((q % nx) + 0.5) * CHUNK;
      const z = (Math.floor(q / nx) + 0.5) * CHUNK;
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, 4, z), CHUNK * 0.75 + 8);
      const m = new THREE.Mesh(g, this.mat);
      m.renderOrder = 1;
      m.matrixAutoUpdate = false;
      this.group.add(m);
      const n = this.attr.push({ a, b, idx: L, mesh: m }) - 1;
      L.forEach((i, j) => {
        this.where.set(map.trees[i], [n, j]);
        this.write(n, j, map.trees[i]);
      });
    });
    // bóng cây in xuống đất: tấm tròn kéo dài theo hướng nắng
    const sm = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcColorFactor,
      vertexShader: "varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
      fragmentShader: "varying vec2 u;void main(){float d=length(u);float k=(1.-smoothstep(.35,1.,d))*.72;gl_FragColor=vec4(k,0.,0.,1.);}"
    });
    this.shadeMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), sm, Math.max(1, map.trees.length));
    this.shadeMesh.frustumCulled = false;
    this.shadeScene.add(this.shadeMesh);
    this.shadows();
  }
  private kind(t: Tree): number {
    if (this.burnt.has(t)) return t.k < 0.5 ? 8 : 9;
    if (t.lone) {
      if (t.k < 0.45) return this.leaf === "mild" ? 7 : 11;
      if (this.leaf === "winter") return t.k < 0.8 ? 10 : 0;
      return t.k < 0.72 ? 4 : t.k < 0.96 ? 5 : 6;
    }
    // trong rừng: thông là chính, lẫn cây lá rộng ở những chỗ trũng
    if (t.k < 0.72) return Math.floor((t.k / 0.72) * 4);
    if (this.leaf === "winter") return t.k < 0.86 ? 10 : 1;
    if (this.leaf === "autumn") return t.k < 0.82 ? 6 : t.k < 0.92 ? 4 : 5;
    return t.k < 0.86 ? 4 : t.k < 0.985 ? 5 : 6;
  }
  private write(n: number, j: number, t: Tree): void {
    const { a, b } = this.attr[n];
    const down = (t as Tree & { down?: boolean }).down && !this.burnt.has(t);
    const s = down ? 0 : (t.lone ? 0.86 : 0.78) + t.c * 0.34;
    a.setXYZW(j, t.x, this.map.ground(t.x, t.z) - 0.05, t.z, s);
    b.setXYZW(j, this.kind(t), t.c * 2 - 1, ((t.k * 7) % 1) * 2 - 1, (t.c * 13) % 1);
  }
  private shadows(): void {
    const M = new THREE.Matrix4();
    const kx = -SUN.x / SUN.y;
    const kz = -SUN.z / SUN.y;
    const l = Math.sqrt(kx * kx + kz * kz);
    const dx = kx / l;
    const dz = kz / l;
    let n = 0;
    for (const t of this.map.trees) {
      if ((t as Tree & { down?: boolean }).down && !this.burnt.has(t)) continue;
      const k = this.kind(t);
      const c = this.A.trees.loai[k];
      const s = (t.lone ? 0.86 : 0.78) + t.c * 0.34;
      const H = c.h * s;
      const R = c.w * 0.36 * s * (k >= 8 && k <= 10 ? 0.35 : 1);
      const L = (H * l) / 2;
      const cx = t.x + dx * L * 0.95;
      const cz = t.z + dz * L * 0.95;
      M.set(dx * (L + R * 0.4), -dz * R, 0, cx, dz * (L + R * 0.4), dx * R, 0, cz, 0, 0, 1, 0, 0, 0, 0, 1);
      this.shadeMesh.setMatrixAt(n++, M);
    }
    this.shadeMesh.count = n;
    this.shadeMesh.instanceMatrix.needsUpdate = true;
  }
  /** Có cây đổ hoặc cháy: cập nhật chỗ đó. fire = nhiệt hạch hay đám cháy lớn để lại thân trụi. */
  touch(x: number, z: number, r: number, fire: boolean): void {
    let any = false;
    for (const e of this.attr) {
      const s = e.mesh.geometry.boundingSphere!;
      if (Math.abs(s.center.x - x) > r + CHUNK || Math.abs(s.center.z - z) > r + CHUNK) continue;
      let hit = false;
      e.idx.forEach((i, j) => {
        const t = this.map.trees[i];
        const d2 = (t.x - x) * (t.x - x) + (t.z - z) * (t.z - z);
        if (d2 > r * r) return;
        const down = (t as Tree & { down?: boolean }).down;
        if (fire && !this.burnt.has(t) && (down || d2 < r * r * 0.8)) this.burnt.add(t);
        else if (!down) return;
        else if (!this.burnt.has(t) && t.c < 0.4) this.burnt.add(t);
        const w = this.where.get(t)!;
        this.write(w[0], j, t);
        hit = true;
      });
      if (hit) {
        e.a.needsUpdate = e.b.needsUpdate = true;
        any = true;
      }
    }
    if (any) this.dirty = true;
  }
  /** Gọi mỗi khung: hướng máy quay và ánh sáng. */
  update(yaw: number, sun: THREE.Color, sky: THREE.Color): void {
    this.mat.uniforms.uYaw.value.set(Math.cos(yaw), Math.sin(yaw));
    (this.mat.uniforms.uSunC.value as THREE.Color).copy(sun);
    (this.mat.uniforms.uSkyC.value as THREE.Color).copy(sky);
    if (this.dirty) {
      this.dirty = false;
      this.shadows();
    }
  }
  dispose(): void {
    for (const e of this.attr) e.mesh.geometry.dispose();
    this.mat.dispose();
    this.shadeMesh.dispose();
  }
}
