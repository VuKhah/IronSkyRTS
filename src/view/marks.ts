/** DẤU NHẬN QUÂN: mỗi xe chiến đấu mang ký hiệu binh chủng thu nhỏ, mỗi người lính một chấm nhỏ; máy bay, tàu, xe tiếp tế một chấm vừa.
 *  Cỡ tính theo điểm ảnh màn hình nên nhìn xa vẫn thấy. Vẽ sau cùng, đè lên cây và nhà, để quân trong rừng không mất dấu. */
import * as THREE from "three";
import { ENV } from "./material";

const MAX = 4096;
/** thứ tự ô trong tấm ký hiệu; giống ký hiệu ở bảng sư đoàn */
const KINDS = ["tank", "ifv", "arty", "rocket", "aa", "hq"];
const ICON = 22;
export const DOT = { man: 3.4, car: 7, ship: 8 };

/** Tấm ký hiệu: kênh đỏ là chỗ tô màu phe (0 là nét mực), kênh alpha là hình khung. */
function sheet(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128 * KINDS.length;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.lineJoin = "round";
  KINDS.forEach((k, i) => {
    g.save();
    // khung 24 x 16 đơn vị, giữa ô 128 x 128
    g.translate(i * 128 + 4, 24);
    g.scale(5, 5);
    g.fillStyle = "#f00";
    g.strokeStyle = "#000";
    g.fillRect(1, 1, 22, 14);
    g.lineWidth = 2;
    g.strokeRect(1, 1, 22, 14);
    g.lineWidth = 1.7;
    const p = new Path2D({ tank: "M4 8a8 4 0 1 0 16 0a8 4 0 1 0-16 0", ifv: "M1 1l22 14M23 1L1 15M5.500 8a6.500 3.600 0 1 0 13 0a6.500 3.600 0 1 0-13 0", arty: "M8.500 8a3.500 3.500 0 1 0 7 0a3.500 3.500 0 1 0-7 0", rocket: "M9 12.500V7l3-3.500L15 7v5.500M7 12.500h10", aa: "M4 13c2-12 14-12 16 0", hq: "M7 13.500V3.500h10v5.500H7" }[k]!);
    g.stroke(p);
    if (k === "arty") {
      g.fillStyle = "#000";
      g.fill(p);
    }
    g.restore();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.premultiplyAlpha = true;
  t.flipY = false;
  return t;
}

export class Marks {
  readonly scene = new THREE.Scene();
  private readonly pos = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3);
  private readonly inf = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3);
  private readonly geo = new THREE.BufferGeometry();
  private readonly mat: THREE.ShaderMaterial;
  private readonly tex = sheet();
  private n = 0;
  constructor() {
    this.pos.setUsage(THREE.DynamicDrawUsage);
    this.inf.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute("position", this.pos);
    this.geo.setAttribute("aD", this.inf);
    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { uNight: ENV.uNight, uK: { value: 1 }, uA: { value: 1 }, uH: { value: 1 }, tK: { value: this.tex }, uC: { value: [0x74b4f2, 0xf0604f, 0xb09ce0, 0xe0bf6a].map((c) => new THREE.Color().setHex(c, THREE.LinearSRGBColorSpace)) } },
      vertexShader: `attribute vec3 aD;uniform float uK,uH;uniform vec3 uC[4];varying vec3 vC;varying float vR;varying float vI;
      void main(){vC=uC[int(aD.x+.5)];vR=aD.y*uK*.5;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_PointSize=vR*2.+3.;vI=aD.z;
      // ký hiệu nằm hẳn phía trên xe, tính theo điểm ảnh, để không che xe
      if(vI>-.5){gl_PointSize=vR*2.;gl_Position.y+=vR*1.7/uH*gl_Position.w;}}`,
      // chấm có viền tối mảnh để nổi trên cả đất sáng lẫn rừng tối; mép tự mịn, không cần khử răng cưa
      fragmentShader: `uniform float uA,uNight;uniform sampler2D tK;varying vec3 vC;varying float vR;varying float vI;
      void main(){if(vI>-.5){vec4 t=texture2D(tK,vec2((floor(vI+.5)+clamp(gl_PointCoord.x,.01,.99))/6.,gl_PointCoord.y));if(t.a<.02)discard;gl_FragColor=vec4(mix(vec3(.063,.098,.122),vC*(1.-uNight*.18),t.r/t.a),t.a*uA);return;}
      float d=length(gl_PointCoord-.5)*(vR*2.+3.);float a=1.-smoothstep(vR,vR+1.2,d);if(a<.01)discard;float r=max(.8,vR*.28);float k=1.-smoothstep(vR-r-.5,vR-r+.5,d);gl_FragColor=vec4(mix(vec3(.05,.06,.07),vC*(1.-uNight*.18),k),a*uA*mix(.8,1.,k));}`
    });
    const p = new THREE.Points(this.geo, this.mat);
    p.frustumCulled = false;
    this.scene.add(p);
  }
  begin(): void {
    this.n = 0;
  }
  add(x: number, y: number, z: number, nation: number, size: number, icon = -1): void {
    if (this.n >= MAX) return;
    this.pos.setXYZ(this.n, x, y, z);
    this.inf.setXYZ(this.n++, nation, size, icon);
  }
  /** Ký hiệu binh chủng của một xe chiến đấu. */
  unit(x: number, y: number, z: number, nation: number, kind: string): void {
    this.add(x, y, z, nation, ICON, KINDS.indexOf(kind));
  }
  /** Cận cảnh thì quân đã rõ nên chấm tan đi; nhìn thật xa thì chấm thu nhỏ một chút cho đỡ rối. */
  draw(r: THREE.WebGLRenderer, cam: THREE.Camera, span: number, fade: number): void {
    const a = Math.min(1, Math.max(0, (span - 120) / 60)) * fade;
    if (!this.n || a <= 0.01) return;
    this.mat.uniforms.uA.value = a;
    this.mat.uniforms.uK.value = r.getPixelRatio() * Math.max(0.78, Math.min(1, 330 / span));
    this.mat.uniforms.uH.value = r.domElement.height;
    this.geo.setDrawRange(0, this.n);
    for (const [q, k] of [[this.pos, 3], [this.inf, 3]] as const) {
      q.clearUpdateRanges();
      q.addUpdateRange(0, this.n * k);
      q.needsUpdate = true;
    }
    r.render(this.scene, cam);
  }
  dispose(): void {
    this.geo.dispose();
    this.tex.dispose();
    this.mat.dispose();
  }
}
