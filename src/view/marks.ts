/** DẤU CHẤM NHẬN QUÂN: mỗi xe, máy bay, tàu một chấm nhỏ lơ lửng phía trên, mỗi người lính một chấm nhỏ hơn.
 *  Cỡ tính theo điểm ảnh màn hình nên nhìn xa vẫn thấy. Vẽ sau cùng, đè lên cây và nhà, để quân trong rừng không mất dấu. */
import * as THREE from "three";
import { ENV } from "./material";

const MAX = 4096;
export const DOT = { man: 3.4, car: 7, ship: 8 };

export class Marks {
  readonly scene = new THREE.Scene();
  private readonly pos = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3);
  private readonly inf = new THREE.BufferAttribute(new Float32Array(MAX * 2), 2);
  private readonly geo = new THREE.BufferGeometry();
  private readonly mat: THREE.ShaderMaterial;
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
      uniforms: { uNight: ENV.uNight, uK: { value: 1 }, uA: { value: 1 }, uC: { value: [0x74b4f2, 0xf0604f, 0xe3c75a, 0xb9bab2].map((c) => new THREE.Color().setHex(c, THREE.LinearSRGBColorSpace)) } },
      vertexShader: `attribute vec2 aD;uniform float uK;uniform vec3 uC[4];varying vec3 vC;varying float vR;
      void main(){vC=uC[int(aD.x+.5)];vR=aD.y*uK*.5;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_PointSize=vR*2.+3.;}`,
      // chấm có viền tối mảnh để nổi trên cả đất sáng lẫn rừng tối; mép tự mịn, không cần khử răng cưa
      fragmentShader: `uniform float uA,uNight;varying vec3 vC;varying float vR;
      void main(){float d=length(gl_PointCoord-.5)*(vR*2.+3.);float a=1.-smoothstep(vR,vR+1.2,d);if(a<.01)discard;float r=max(.8,vR*.28);float k=1.-smoothstep(vR-r-.5,vR-r+.5,d);gl_FragColor=vec4(mix(vec3(.05,.06,.07),vC*(1.-uNight*.18),k),a*uA*mix(.8,1.,k));}`
    });
    const p = new THREE.Points(this.geo, this.mat);
    p.frustumCulled = false;
    this.scene.add(p);
  }
  begin(): void {
    this.n = 0;
  }
  add(x: number, y: number, z: number, nation: number, size: number): void {
    if (this.n >= MAX) return;
    this.pos.setXYZ(this.n, x, y, z);
    this.inf.setXY(this.n++, nation, size);
  }
  /** Cận cảnh thì quân đã rõ nên chấm tan đi; nhìn thật xa thì chấm thu nhỏ một chút cho đỡ rối. */
  draw(r: THREE.WebGLRenderer, cam: THREE.Camera, span: number, fade: number): void {
    const a = Math.min(1, Math.max(0, (span - 120) / 60)) * fade;
    if (!this.n || a <= 0.01) return;
    this.mat.uniforms.uA.value = a;
    this.mat.uniforms.uK.value = r.getPixelRatio() * Math.max(0.72, Math.min(1, 330 / span));
    this.geo.setDrawRange(0, this.n);
    for (const [q, k] of [[this.pos, 3], [this.inf, 2]] as const) {
      q.clearUpdateRanges();
      q.addUpdateRange(0, this.n * k);
      q.needsUpdate = true;
    }
    r.render(this.scene, cam);
  }
  dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
  }
}
