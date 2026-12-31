/** QUÂN BỘ: từng xe, từng người lính. Vị trí nội suy giữa hai nhịp của lõi; lính chuyển động bằng tư thế nướng sẵn, tính trên card đồ họa. */
import * as THREE from "three";
import type { Unit } from "../sim/types";
import type { World } from "../sim/world";
import type { Assets, SoldierKit } from "./assets";
import { Pool } from "./batch";
import { ENV, SEE_GLSL, surface } from "./material";
import { DOT, type Marks } from "./marks";

/** hình nào cho loại quân nào, phóng mấy lần, nửa bề ngang và nửa bề dài để nghiêng theo dốc */
export const LOOK: Record<string, { m: string; s: number; w: number; l: number }> = {
  tank: { m: "tank", s: 1, w: 1.5, l: 2.6 },
  ifv: { m: "ifv", s: 2, w: 1.4, l: 2.3 },
  arty: { m: "arty", s: 1.25, w: 1.4, l: 2.4 },
  rocket: { m: "rocket", s: 1.6, w: 1.5, l: 2.6 },
  aa: { m: "aa", s: 1.65, w: 1.5, l: 2.4 },
  hq: { m: "hq", s: 1.7, w: 1.2, l: 2.2 }
};
export const MAN = 1.42;
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const lerpA = (a: number, b: number, k: number): number => a + wrap(b - a) * k;

export interface View {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}
interface CarState {
  y: number;
  nx: number;
  nz: number;
  roll: number;
  jolt: number;
  seen: number;
  dead: number;
  spin: number;
}

export class Vehicles {
  readonly pool: Pool;
  private readonly st = new Map<number, CarState>();
  private readonly M = new THREE.Matrix4();
  private readonly B = new THREE.Matrix4();
  private readonly S = new THREE.Matrix4();
  private readonly up = new THREE.Vector3();
  private readonly f = new THREE.Vector3();
  private readonly r = new THREE.Vector3();
  constructor(
    private readonly A: Assets,
    private readonly marks: Marks,
    shadow: boolean
  ) {
    this.pool = new Pool(A, surface(A), shadow);
  }
  /** Khung đứng của một xe: đặt trên đất, nghiêng theo dốc. Trả về ma trận gốc trong this.B. */
  private stand(w: World, u: Unit, al: number, dt: number): CarState {
    let o = this.st.get(u.id);
    const L = LOOK[u.kind];
    const x = u.px + (u.x - u.px) * al;
    const z = u.pz + (u.z - u.pz) * al;
    const a = lerpA(u.pa, u.a, al);
    const s = Math.sin(a);
    const c = Math.cos(a);
    const g = (l: number, n: number): number => w.map.y(x + s * l + c * n, z + c * l - s * n);
    const f1 = g(L.l, 0);
    const b1 = g(-L.l, 0);
    const r1 = g(0, L.w);
    const l1 = g(0, -L.w);
    const y = Math.max((f1 + b1 + r1 + l1) / 4, (f1 + b1) / 2 - 0.1);
    const pitch = (b1 - f1) / (2 * L.l);
    const roll = (r1 - l1) / (2 * L.w);
    if (!o) {
      o = { y, nx: pitch, nz: roll, roll: 0, jolt: 0, seen: -1, dead: 0, spin: Math.random() * 6 };
      this.st.set(u.id, o);
    }
    const k = Math.min(1, dt * 9);
    o.y += (y - o.y) * k;
    o.nx += (pitch - o.nx) * k;
    o.nz += (roll - o.nz) * k;
    const kick = Math.exp(-(w.t - u.shotAt + al * 0.1) * 5);
    this.f.set(s, -o.nx - (u.kind === "tank" || u.kind === "arty" ? kick * 0.03 : 0), c).normalize();
    this.r.set(c, o.nz, -s).normalize();
    this.up.crossVectors(this.f, this.r).normalize();
    this.r.crossVectors(this.up, this.f).normalize();
    this.B.makeBasis(this.r, this.up, this.f).setPosition(x, o.y + u.alt, z);
    this.B.multiply(this.S.makeScale(L.s, L.s, L.s));
    return o;
  }
  draw(w: World, al: number, dt: number, v: View, show: (u: Unit) => boolean): void {
    this.pool.begin();
    for (const u of w.units) {
      if (u.gone || u.kind === "inf" || u.kind === "heli" || !LOOK[u.kind]) continue;
      if (u.x < v.x0 || u.x > v.x1 || u.z < v.z0 || u.z > v.z1) continue;
      if (u.hp > 0 && !show(u)) continue;
      const L = LOOK[u.kind];
      const o = this.stand(w, u, al, dt);
      if (u.hp > 0) this.marks.unit(this.B.elements[12], this.B.elements[13] + 3.6, this.B.elements[14], u.nation, u.kind);
      const P = this.A.models[L.m].parts;
      const burn = u.hp <= 0 ? 0.95 : Math.max(0, 0.55 - u.hp / u.hp0) * 0.9;
      const sd = (u.id * 0.37) % 1;
      if (u.hp > 0 && u.bn.wading && w.map.water[w.map.cell(u.x, u.z)] >= 2 && !w.map.onBridge(u.x, u.z)) {
        // qua sông bằng sà lan của công binh
        this.M.copy(this.B).multiply(this.S.makeScale(1 / L.s, 1 / L.s, 1 / L.s)).multiply(this.S.makeTranslation(0, -0.35, -0.4));
        this.pool.put("salan", "than", this.M, u.nation, 0, 0.3, 0);
        this.B.multiply(this.S.makeTranslation(0, 0.75 / L.s, 0));
      }
      this.pool.put(L.m, "than", this.B, u.nation, burn, sd, 1);
      if (!P.thap) continue;
      const a = lerpA(u.pa, u.a, al);
      const ta = lerpA(u.pta, u.ta, al) - a + (u.hp <= 0 ? sd * 1.4 - 0.7 : 0);
      this.M.copy(this.B).multiply(this.S.makeTranslation(P.thap.pivot.x, P.thap.pivot.y, P.thap.pivot.z));
      this.M.multiply(this.S.makeRotationY(ta));
      if (u.hp <= 0) this.M.multiply(this.S.makeRotationZ(0.12 * (sd - 0.5)));
      this.pool.put(L.m, "thap", this.M, u.nation, burn, sd, 1);
      if (P.rada) {
        o.spin += dt * (u.radar ? 2.4 : 0.5);
        const q = this.C.copy(this.M).multiply(this.S.makeTranslation(P.rada.pivot.x, P.rada.pivot.y, P.rada.pivot.z)).multiply(this.S.makeRotationY(o.spin));
        this.pool.put(L.m, "rada", q, u.nation, burn, sd, 1);
      }
      if (P.nong) {
        const kick = Math.exp(-(w.t - u.shotAt + al * 0.1) * 6.5);
        const e = u.kind === "arty" ? 0.35 + u.elev * 0.5 : u.kind === "rocket" ? u.elev * 0.75 : u.kind === "aa" ? 0.5 : 0.02;
        this.M.multiply(this.S.makeTranslation(P.nong.pivot.x, P.nong.pivot.y, P.nong.pivot.z)).multiply(this.S.makeRotationX(u.hp <= 0 ? 0.14 : -e));
        if (u.kind === "tank" || u.kind === "arty") this.M.multiply(this.S.makeTranslation(0, 0, -kick * 0.55));
        this.pool.put(L.m, "nong", this.M, u.nation, burn, sd, 1);
      }
    }
  }
  private readonly C = new THREE.Matrix4();
  end(lod: number): void {
    this.pool.end(lod);
  }
  /** Đầu nòng của một xe trong cảnh. */
  muzzle(w: World, u: Unit, out: THREE.Vector3): THREE.Vector3 {
    const L = LOOK[u.kind];
    const reach = u.kind === "tank" ? 5.6 : u.kind === "ifv" ? 3.4 : u.kind === "arty" ? 3.6 : 2.2;
    const h = u.kind === "tank" ? 2.05 : u.kind === "ifv" ? 2.2 : u.kind === "arty" ? 3.2 : 2.6;
    void L;
    return out.set(u.x + Math.sin(u.ta) * reach, w.map.y(u.x, u.z) + h, u.z + Math.cos(u.ta) * reach);
  }
}

// ---------- LÍNH ----------
const ROLE: Record<string, string> = { lead: "truong", mg: "may", at: "at", medic: "yta", rifle: "sung" };
const CAP = 960;
interface ManState {
  k: string;
  t: number;
  k0: string;
  t0: number;
  b: number;
  a: number;
  lx: number;
  lz: number;
  /** giờ trận lúc bị hạ, và lúc đó đã nằm sẵn hay chưa; -1 là còn sống */
  dead: number;
  lay: boolean;
}
/** Người đã ngã nằm lại bấy nhiêu giây rồi chìm dần vào đất. */
const REST = 45;

export class Soldiers {
  readonly group = new THREE.Group();
  private readonly st = new Map<number, ManState>();
  private readonly sets: { role: string; mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry[]; p: THREE.InstancedBufferAttribute; f: THREE.InstancedBufferAttribute; c: THREE.InstancedBufferAttribute; n: number }[] = [];
  private readonly byRole = new Map<string, number>();
  constructor(
    private readonly kit: SoldierKit,
    private readonly marks: Marks,
    shadow: boolean
  ) {
    const bones = `uniform highp sampler2D uX;attribute vec4 aSI;attribute vec4 aSW;attribute vec4 aP;attribute vec4 aF;attribute vec4 aM;
      mat4 rd(float i,float h){int k=int(i+.5)*3,r=int(h+.5);vec4 a=texelFetch(uX,ivec2(k,r),0),b=texelFetch(uX,ivec2(k+1,r),0),c=texelFetch(uX,ivec2(k+2,r),0);return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
      mat4 po(float i){mat4 m=rd(i,aF.x);if(aM.x>.02){mat4 q=rd(i,aF.y);m=m*(1.-aM.x)+q*aM.x;}if(aM.y<.98){mat4 q=rd(i,aF.z);m=q*(1.-aM.y)+m*aM.y;}return m;}
      mat4 bo(){
      #ifdef ONE_BONE
        return po(aSI.x);
      #else
        mat4 m=po(aSI.x)*aSW.x;if(aSW.y>.02)m+=po(aSI.y)*aSW.y;if(aSW.z>.02)m+=po(aSI.z)*aSW.z;if(aSW.w>.02)m+=po(aSI.w)*aSW.w;return m;
      #endif
      }\n`;
    const body = `mat4 B=bo();float cs=cos(aP.w),sn=sin(aP.w);mat3 R=mat3(cs,0.,-sn,0.,1.,0.,sn,0.,cs);`;
    const pose = { value: kit.pose };
    const patch = (s: { uniforms: Record<string, unknown>; vertexShader: string }): void => {
      s.uniforms.uX = pose;
      s.vertexShader = bones + s.vertexShader.replace("void main() {", "void main() {\n" + body).replace("#include <beginnormal_vertex>", "vec3 objectNormal=R*(mat3(B)*normal);").replace("#include <begin_vertex>", `vec3 transformed=R*((B*vec4(position,1.)).xyz*${MAN.toFixed(3)})+aP.xyz;`);
    };
    const mat = (one: boolean): THREE.MeshStandardMaterial => {
      const m = new THREE.MeshStandardMaterial({ roughness: 0.92 });
      if (one) m.defines = { ONE_BONE: "" };
      m.onBeforeCompile = (s) => {
        patch(s);
        Object.assign(s.uniforms, ENV);
        s.vertexShader = "attribute vec4 aC;attribute vec3 aR;attribute float aK;varying vec3 vR;varying float vK;varying vec3 vC;varying vec3 vW;uniform vec3 uTeam[4];\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvR=aR;vK=aK;vW=transformed;{int s=int(aF.w+.5);vec3 c=aC.rgb*aC.rgb;vec3 t=s==1?vec3(1.5,1.12,.74):s==2?vec3(.82,.92,1.2):s==3?vec3(1.15,1.12,1.05):vec3(1.);if(aK<1.5)c*=t;if(aK>5.5)c=uTeam[s]*1.1;vC=c*(1.-aM.w*.75);}");
        s.fragmentShader =
          "varying vec3 vR;varying float vK;varying vec3 vC;varying vec3 vW;uniform sampler2D uNoise;uniform float uSnow;float kv(float a){return step(abs(vK-a),.5);}vec3 nh(float s){return(texture2D(uNoise,vR.xy*s).rgb+texture2D(uNoise,vR.zy*s+.37).rgb)*.5;}\n" +
          SEE_GLSL +
          s.fragmentShader
            .replace(
              "#include <color_fragment>",
              `{vec3 a=nh(.9),b=nh(2.6),c=nh(9.);float vai=kv(0.),bo=kv(1.);vec3 q=vC;q=mix(q,q*vec3(.5,.56,.48),smoothstep(.5,.53,b.r)*vai);q=mix(q,q*vec3(1.5,1.38,1.2),smoothstep(.55,.58,b.g)*vai);q=mix(q,vec3(.035,.034,.026),smoothstep(.585,.6,a.b*.4+b.b*.6)*vai*.8);
        q*=1.+(c.r-.5)*(vai+bo)*.9+(b.g-.5)*.5;q=mix(q,vec3(.13,.105,.072)*(.7+b.r*.6),(smoothstep(.75,.0,vR.y+(b.b-.5)*.7)*.75+smoothstep(.5,.62,a.g*.5+b.b*.5)*.3)*(1.-kv(4.)-kv(3.)*.7-kv(6.)));q=mix(q,vec3(.6,.64,.7),uSnow*.35*(vai+bo));diffuseColor.rgb=q;}`
            )
            .replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(mix(.95,.5,kv(3.)),.2,kv(4.));")
            .replace("#include <opaque_fragment>", "outgoingLight=seeMix(outgoingLight,vW.xz);\n#include <opaque_fragment>");
      };
      m.customProgramCacheKey = () => "linh" + one;
      return m;
    };
    const near = mat(false);
    const far = mat(true);
    const dep = (one: boolean): THREE.MeshDepthMaterial => {
      const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
      if (one) d.defines = { ...(d.defines ?? {}), ONE_BONE: "" };
      d.onBeforeCompile = patch;
      d.customProgramCacheKey = () => "linh-bong" + one;
      return d;
    };
    this.mats = [near, near, far];
    this.deps = [dep(false), dep(false), dep(true)];
    for (const role in kit.roles) {
      const R = kit.roles[role];
      const mk = (n: number): THREE.InstancedBufferAttribute => {
        const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
        a.setUsage(THREE.DynamicDrawUsage);
        return a;
      };
      const cap = role === "sung" || role === "at" ? CAP / 2 : CAP / 4;
      const p = mk(cap);
      const f = mk(cap);
      const c = mk(cap);
      const geo = R.lod.map((g) => {
        const q = new THREE.InstancedBufferGeometry();
        for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
        q.setIndex(g.index);
        q.setAttribute("aP", p);
        q.setAttribute("aF", f);
        q.setAttribute("aM", c);
        q.instanceCount = 0;
        return q;
      });
      const mesh = new THREE.Mesh(geo[1], near);
      mesh.customDepthMaterial = this.deps[1];
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.renderOrder = 3;
      this.group.add(mesh);
      this.byRole.set(role, this.sets.length);
      this.sets.push({ role, mesh, geo, p, f, c, n: 0 });
    }
  }
  private readonly mats: THREE.Material[];
  private readonly deps: THREE.MeshDepthMaterial[];

  /** Bộ não đang làm gì thì thân mình làm động tác đó. t < 0 nghĩa là để động tác tự chạy. */
  private clip(w: World, s: Unit): [string, number, number] {
    const a = s.act;
    switch (a.k) {
      case "dead":
        return ["nga", a.t, 0];
      case "down":
        return a.t < 2 ? ["nga", a.t, 0] : ["nam", a.t, 0];
      case "getup":
        return ["day", a.t, 0];
      case "dive":
        return ["lan", a.t, 0];
      case "throw":
        return ["nem", a.t, 0];
      case "drag":
        return ["keo", a.t, 0];
      case "treat":
        return ["bang", a.t, 0];
      case "dig":
        return ["dao", -1, 0];
      case "move":
        return a.t < 0 ? ["quycanh", -1, 0] : s.v < 2 ? ["khom", -1, 1.7] : s.v < 3.2 ? ["di", -1, 1.7] : ["chay", -1, 4.9];
      default:
    }
    if (s.sign && s.sign.t < 1.5 && a.phase !== "fire") return [s.sign.k === "point" ? "chi" : "tien", s.sign.t, 0];
    if (a.k === "cover") {
      if (a.phase === "fire") return [s.stand > 0.8 ? "ngamdung" : s.stand > 0.45 ? "ngamnua" : "ngamquy", 0, 0];
      if (a.phase === "reload") return ["thay", a.t, 0];
      const hot = s.seen.length > 0 || w.t - s.bn.hotAt < 8;
      return hot ? [s.sup > 0.5 ? "ghim" : "cui", -1, 0] : [s.id % 3 ? "quycanh" : "canh", -1, 0];
    }
    return ["canh", -1, 0];
  }
  draw(w: World, al: number, dt: number, v: View, lod: number, show: (u: Unit) => boolean): void {
    for (const s of this.sets) s.n = 0;
    const C = this.kit.clips;
    for (const s of w.units) {
      if (s.gone || s.kind !== "inf" || s.ride >= 0 || s.ride === -2) continue;
      let o = this.st.get(s.id);
      // ghi giờ ngã trước khi xét có trong khung nhìn hay không: lát nữa nhìn tới thì người đó đã nằm rồi
      if (s.hp <= 0 && o && o.dead < 0) {
        o.dead = w.t;
        o.lay = o.k === "nam" || o.k === "nga";
      }
      if (s.x < v.x0 || s.x > v.x1 || s.z < v.z0 || s.z > v.z1) continue;
      if (s.hp > 0 && !show(s)) continue;
      if (!o) this.st.set(s.id, (o = { k: "", t: 0, k0: "", t0: 0, b: 1, a: s.a, lx: 0, lz: 0, dead: s.hp <= 0 ? w.t - REST / 2 : -1, lay: true }));
      const gone = s.hp <= 0 ? w.t + al * 0.1 - o.dead : 0;
      if (gone > REST + 3) continue;
      const [k, tt, vc] = s.alt > 1 ? (["canh", -1, 0] as [string, number, number]) : s.hp <= 0 ? (["nga", o.lay ? 99 : gone, 0] as [string, number, number]) : this.clip(w, s);
      if (k !== o.k) {
        if (o.k && !(o.k === "nga" && k === "nam")) {
          o.k0 = o.k;
          o.t0 = o.t;
          o.b = 0;
        }
        o.k = k;
        o.t = tt >= 0 ? tt : Math.random() * 3;
      }
      const c = C[k];
      if (tt >= 0) o.t = tt + al * 0.1;
      else o.t += dt * (vc ? Math.max(0.5, Math.min(1.5, s.v / MAN / vc)) : 1);
      o.b = Math.min(1, o.b + dt * (k === "nga" || k === "lan" || k === "nem" ? 9 : 5.5));
      let x = s.px + (s.x - s.px) * al;
      let z = s.pz + (s.z - s.pz) * al;
      // nhô ra khỏi chỗ nấp khi bắn
      let lx = 0;
      let lz = 0;
      if (s.cover && !s.cover.low && s.act.k === "cover" && s.act.phase === "fire") {
        lx = (s.cover.px - s.cover.x) * 0.8;
        lz = (s.cover.pz - s.cover.z) * 0.8;
      }
      o.lx += (lx - o.lx) * Math.min(1, dt * 9);
      o.lz += (lz - o.lz) * Math.min(1, dt * 9);
      x += o.lx;
      z += o.lz;
      if (k === "nga" || k === "nam") {
        // nhìn từ trên xuống, người nằm dọc theo hướng nhìn trông như đang đứng: ngã thì xoay cho thân nằm ngang màn hình
        const lie = (Math.sin(s.a) < 0 ? -1 : 1) * (Math.PI / 2) + (((s.id * 0.37) % 1) - 0.5) * 0.9;
        o.a += wrap(lie - o.a) * (o.lay && s.hp <= 0 ? 1 : Math.min(1, dt * 3.5));
      } else o.a += wrap(s.a - o.a) * Math.min(1, dt * 11);
      const F = c.lap ? ((((o.t / c.dai) % 1) + 1) % 1) * c.n : Math.max(0, Math.min(1, o.t / c.dai)) * (c.n - 1);
      const f0 = Math.min(c.n - 1, Math.floor(F));
      const f1 = c.lap ? (f0 + 1) % c.n : Math.min(c.n - 1, f0 + 1);
      let r = c.off + f0;
      if (o.b < 1 && o.k0) {
        const c0 = C[o.k0];
        const g = c0.lap ? ((((o.t0 / c0.dai) % 1) + 1) % 1) * c0.n : Math.max(0, Math.min(1, o.t0 / c0.dai)) * (c0.n - 1);
        r = c0.off + Math.min(c0.n - 1, Math.floor(g));
      }
      const S = this.sets[this.byRole.get(ROLE[s.role])!];
      const n = S.n;
      if (n * 4 >= S.p.array.length) continue;
      S.n++;
      S.p.setXYZW(n, x, w.map.y(x, z) + s.alt - Math.max(0, gone - REST) * 0.25, z, o.a);
      if (s.hp > 0) this.marks.add(x, w.map.y(x, z) + s.alt + 2.4, z, s.nation, DOT.man);
      S.f.setXYZW(n, c.off + f0, c.off + f1, r, s.nation);
      S.c.setXYZW(n, F - f0, o.b * o.b * (3 - 2 * o.b), 0, s.hp <= 0 ? 0.35 : 0);
    }
    for (const s of this.sets) {
      const g = s.geo[lod];
      s.mesh.geometry = g;
      s.mesh.material = this.mats[lod];
      s.mesh.customDepthMaterial = this.deps[lod];
      s.mesh.visible = s.n > 0;
      g.instanceCount = s.n;
      for (const a of [s.p, s.f, s.c]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, s.n * 4);
        a.needsUpdate = s.n > 0;
      }
    }
  }
}
