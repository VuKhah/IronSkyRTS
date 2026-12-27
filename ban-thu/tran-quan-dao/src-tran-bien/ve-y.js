// VẼ Ý ĐỊNH xuống mặt nước: mũi tên kế hoạch, đường lái tàu đang cân nhắc, nét dồn hỏa lực, đường lần ngược ngư lôi, vùng nghi vấn.
// Mọi nét dồn vào một khối duy nhất, dựng lại mỗi khung hình.
import * as T from 'three'
const NQ=5200
export class Vach{
  constructor(scene){
    this.P=new Float32Array(NQ*12);this.A=new Float32Array(NQ*16);this.C=new Float32Array(NQ*12);const g=new T.BufferGeometry(),I=new Uint32Array(NQ*6);for(let i=0;i<NQ;i++)I.set([i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2],i*6);const at=(n,a,k)=>{const b=new T.BufferAttribute(a,k).setUsage(T.DynamicDrawUsage);g.setAttribute(n,b);return b};this.at=[at('position',this.P,3),at('aA',this.A,4),at('aC',this.C,3)];g.setIndex(new T.BufferAttribute(I,1));this.g=g
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,vertexShader:'attribute vec4 aA;attribute vec3 aC;varying vec4 v;varying vec3 c;void main(){v=aA;c=aC;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec4 v;varying vec3 c;void main(){float a=v.w;if(v.z>0.&&mod(v.y,v.z)>v.z*.58)discard;float e=smoothstep(.66,.9,abs(v.x));gl_FragColor=vec4(mix(c,vec3(1.),e*.6),a*(.62+.38*e));}'});this.m=new T.Mesh(g,m);this.m.frustumCulled=false;this.m.renderOrder=3;scene.add(this.m);this.n=0
  }
  dau(){this.n=0}
  tu(a,b,c,d,na,nb,ua,ub,gach,al,C,y){if(this.n>=NQ)return;const i=this.n++,p=i*12,q=i*16;[a,b,c,d].forEach((v,k)=>{this.P[p+k*3]=v[0];this.P[p+k*3+1]=y;this.P[p+k*3+2]=v[1];this.A[q+k*4]=k%2?nb:na;this.A[q+k*4+1]=k<2?ua:ub;this.A[q+k*4+2]=gach;this.A[q+k*4+3]=al;this.C[p+k*3]=C.r;this.C[p+k*3+1]=C.g;this.C[p+k*3+2]=C.b})}
  // pts: [[x,z],...]; rong nửa bề rộng; gach: chu kỳ nét đứt; dich: dòng chảy của nét đứt; dai: vẽ tới tỉ lệ mấy; mui: cỡ đầu mũi tên
  net(pts,{rong=2,mau,al=.7,gach=0,dich=0,dai=1,mui=0,y=1.2,thon=0}={}){
    if(pts.length<2||al<=.01)return;let L=0;const D=[0];for(let i=1;i<pts.length;i++)D.push(L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const het=L*dai;let tr=null,cuoi=null
    for(let i=0;i<pts.length;i++){let p=pts[i],u=D[i],xong=0;if(u>het){const k=(het-D[i-1])/(u-D[i-1]||1),o=pts[i-1];p=[o[0]+(p[0]-o[0])*k,o[1]+(p[1]-o[1])*k];u=het;xong=1}const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+(xong?0:1))],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,r=rong*(thon?1-thon*u/L:Math.min(1,.4+u/L*1.2)),x=dz/l*r,z=-dx/l*r,q={a:[p[0]-x,p[1]-z],b:[p[0]+x,p[1]+z],u,p,h:[dx/l,dz/l]};if(tr)this.tu(tr.a,tr.b,q.a,q.b,-1,1,tr.u-dich+1e4*gach,q.u-dich+1e4*gach,gach,al*Math.min(1,.35+u/60),mau,y);tr=cuoi=q;if(xong)break}
    if(mui&&cuoi&&dai>.05){const[p,h,s]=[cuoi.p,cuoi.h,mui];this.tu([p[0]-h[1]*s,p[1]+h[0]*s],[p[0]+h[1]*s,p[1]-h[0]*s],[p[0]+h[0]*s*1.7,p[1]+h[1]*s*1.7],[p[0]+h[0]*s*1.7,p[1]+h[1]*s*1.7],0,0,0,0,0,al*1.15,mau,y+.05)}
  }
  vong(x,z,R,o={}){const n=Math.max(20,Math.min(64,R*.7|0)),P=[];for(let i=0;i<=n;i++){const a=i/n*6.28318;P.push([x+Math.sin(a)*R,z+Math.cos(a)*R])}this.net(P,{thon:1e-6,...o})}
  xong(){this.g.setDrawRange(0,this.n*6);for(const a of this.at){a.clearUpdateRanges();a.addUpdateRange(0,this.n*4*a.itemSize);a.needsUpdate=true}}
}
// đường cong trơn qua các điểm, dùng cho mũi tên kế hoạch
export function tron(pts){const P=pts.map(p=>new T.Vector3(p[0],0,p[1])).filter((p,i,a)=>!i||p.distanceTo(a[i-1])>6);if(P.length<2)return null;const c=new T.CatmullRomCurve3(P,false,'centripetal'),L=c.getLength();if(L<26)return null;return c.getSpacedPoints(Math.max(6,Math.ceil(L/9))).map(p=>[p.x,p.z])}
// ---------- vùng nước nghi vấn: vành đỏ hoặc xanh, gạch chéo trôi chậm ----------
export class VungNghi{
  constructor(scene){this.scene=scene;this.o=new Map();this.g=new T.CircleGeometry(1,56).rotateX(-Math.PI/2)}
  ve(w,phe,dt,hien){const co=new Set();for(const f of[0,1])for(const v of w.nghi[f].vung){if(!phe(f)||!hien)continue;co.add(v.id);let o=this.o.get(v.id);if(!o){const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{R:{value:1},A:{value:0},t:{value:0},K:{value:0},C:{value:new T.Color(f?0xff7050:0x58b4ff)}},vertexShader:'uniform float R;varying vec2 q;varying vec2 w;void main(){q=position.xz;vec4 p=modelMatrix*vec4(position,1.);w=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:'uniform float R,A,t,K;uniform vec3 C;varying vec2 q,w;void main(){float r=length(q)*R,v=smoothstep(R-3.,R-2.1,r),h=step(.72,fract((w.x+w.y)/13.-t*.12)),s=smoothstep(0.,1.,1.-abs(fract(t*.45)*R-r)/9.);float a=v*.9+h*.17+.06+s*.25*(1.-v);gl_FragColor=vec4(mix(C,vec3(1.,.86,.5),v*.45),a*A);}'});o={m:new T.Mesh(this.g,m),v,R:4,x:v.x,z:v.z};o.m.renderOrder=2;o.m.frustumCulled=false;this.scene.add(o.m);this.o.set(v.id,o)}o.v=v}
    for(const[id,o]of this.o){const U=o.m.material.uniforms;o.a=(o.a||0)+((co.has(id)?1:0)-(o.a||0))*Math.min(1,dt*3.5);if(!co.has(id)&&o.a<.03){this.scene.remove(o.m);o.m.material.dispose();this.o.delete(id);continue}const k=Math.min(1,dt*3);o.R+=(o.v.R-o.R)*k;o.x+=(o.v.x-o.x)*k;o.z+=(o.v.z-o.z)*k;o.m.scale.set(o.R,1,o.R);o.m.position.set(o.x,.9,o.z);U.R.value=o.R;U.A.value=o.a;U.t.value=w.t}}
}
