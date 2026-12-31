/** KHỬ RĂNG CƯA SAU KHI VẼ (FXAA): chép khung hình vừa vẽ, tìm mép gắt rồi làm mịn riêng chỗ đó.
 *  Rẻ hơn nhiều so với cách của trình duyệt (MSAA), vốn phải nhân bốn số điểm mẫu của cả màn hình. */
import * as THREE from "three";

/** Đo độ sáng bốn góc quanh điểm; chênh ít thì giữ nguyên (đa số màn hình, nên rẻ và không làm mờ vân đất),
 *  chênh nhiều thì trộn dọc theo hướng của mép. */
const FRAG = `uniform sampler2D tDiffuse;uniform vec2 resolution;varying vec2 u;
float Y(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 T(vec2 o){return texture2D(tDiffuse,u+o*resolution).rgb;}
void main(){vec3 m=T(vec2(0.));float M=Y(m),a=Y(T(vec2(-.5,-.5))),b=Y(T(vec2(.5,-.5))),c=Y(T(vec2(-.5,.5))),d=Y(T(vec2(.5,.5)));
float lo=min(M,min(min(a,b),min(c,d))),hi=max(M,max(max(a,b),max(c,d)));
if(hi-lo<max(.045,hi*.13)){gl_FragColor=vec4(m,1.);return;}
vec2 g=vec2((c+d)-(a+b),(a+c)-(b+d));
float k=1./(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03125,.0078));
g=clamp(g*k,-6.,6.);
vec3 A=.5*(T(g*-.1667)+T(g*.1667)),B=A*.5+.25*(T(g*-.5)+T(g*.5));
float q=Y(B);gl_FragColor=vec4(q<lo||q>hi?A:B,1.);}`;

export class Smooth {
  private tex: THREE.FramebufferTexture | null = null;
  private readonly size = new THREE.Vector2();
  private readonly scene = new THREE.Scene();
  private readonly cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quad: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  constructor() {
    const m = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, resolution: { value: new THREE.Vector2() } }, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: FRAG, depthTest: false, depthWrite: false, toneMapped: false });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }
  apply(r: THREE.WebGLRenderer): void {
    const { x, y } = r.getDrawingBufferSize(this.size);
    if (!this.tex || this.tex.image.width !== x || this.tex.image.height !== y) {
      this.tex?.dispose();
      this.tex = new THREE.FramebufferTexture(x, y);
      this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter;
      this.quad.material.uniforms.tDiffuse.value = this.tex;
      this.quad.material.uniforms.resolution.value.set(1 / x, 1 / y);
    }
    r.copyFramebufferToTexture(this.tex);
    r.render(this.scene, this.cam);
  }
  dispose(): void {
    this.tex?.dispose();
    this.quad.geometry.dispose();
    this.quad.material.dispose();
  }
}
