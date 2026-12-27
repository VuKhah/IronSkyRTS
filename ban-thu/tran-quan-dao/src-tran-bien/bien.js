// BIỂN VÀ ĐẢO: mặt nước có sóng, nông dần vào bờ; đảo dựng đúng theo độ cao bộ não dùng; vệt nước nằm lại sau tàu và ngư lôi.
// Vệt nước không phải để trang trí: nhìn nó cong là thấy con tàu vừa bẻ lái, nhìn vệt ngư lôi là đoán được nó từ đâu tới.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {W,H,DAO,toiBo,caoDao,hat} from './bien-do.mjs'
export const NEN=0xb9c6c6
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),kep=T.MathUtils.clamp
// ---------- ảnh sóng lặp được: RG là độ nghiêng mặt nước, B là độ cao ----------
function anhSong(){
  const n=256,r=hat(7),S=[],D=new Uint8Array(n*n*4),h=new Float32Array(n*n),gx=new Float32Array(n*n),gz=new Float32Array(n*n);for(let i=0;i<40;i++){const k=2+r()*r()*24,a=.35+(r()-.5)*2.1,x=Math.round(Math.cos(a)*k),z=Math.round(Math.sin(a)*k),m=Math.hypot(x,z);if(m<1.5)continue;S.push([x,z,1/m**1.25,r()*6.283])}
  let mh=0,mg=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){let a=0,b=0,c=0;for(const[x,z,A,f]of S){const q=6.28318*(x*i+z*j)/n+f,s=Math.sin(q);a+=A*Math.cos(q);b-=A*x*s;c-=A*z*s}const k=j*n+i;h[k]=a;gx[k]=b;gz[k]=c;mh=Math.max(mh,Math.abs(a));mg=Math.max(mg,Math.abs(b),Math.abs(c))}
  for(let k=0;k<n*n;k++){D[k*4]=127.5+gx[k]/mg*127;D[k*4+1]=127.5+gz[k]/mg*127;D[k*4+2]=127.5+h[k]/mh*127;D[k*4+3]=255}
  const t=new T.DataTexture(D,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t
}
const L0=200
function anhBo(){const nx=380,nz=268,D=new Uint8Array(nx*nz*4);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const d=toiBo(-L0+(i+.5)/nx*(W+2*L0),-L0+(j+.5)/nz*(H+2*L0)),k=(j*nx+i)*4;D[k]=kep((d+20)*2,0,255);D[k+3]=255}const t=new T.DataTexture(D,nx,nz);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t}
export const SONG=anhSong()
function matBien(){
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.2,metalness:0}),U={uS:{value:SONG},uB:{value:anhBo()},uT:{value:0}};m.u=U
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform sampler2D uS,uB;uniform float uT;vec2 gS;float cS;')
    .replace('#include <color_fragment>',`
      vec2 p=vW.xz;vec3 a=texture2D(uS,p/190.+uT*vec2(-.011,-.004)).xyz*2.-1.,b=texture2D(uS,p.yx/71.+uT*vec2(.013,-.021)).xyz*2.-1.,c=texture2D(uS,p/760.+uT*vec2(-.003,.002)).xyz*2.-1.;
      float xaM=length(vViewPosition),k=smoothstep(1500.,250.,xaM);gS=a.xy*(.30+.12*k)+b.yx*.26*k+c.xy*.16;cS=a.z*.5+c.z*.6;
      vec2 q=(p+${L0}.)/vec2(${W+2*L0}.,${H+2*L0}.);float d=texture2D(uB,q).r*127.5-20.;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)d=107.;
      vec3 sau=mix(vec3(.004,.034,.066),vec3(.010,.068,.104),clamp(cS*.6+.5,0.,1.));float nong=1.-smoothstep(1.,38.,d+a.z*7.);vec3 M=mix(sau,vec3(.045,.23,.235),nong*.85);M=mix(M,vec3(.32,.42,.33),smoothstep(9.,-1.,d+b.z*2.)*.6);
      float vo=sin(d*.4+uT*1.05+a.z*2.4),bot=smoothstep(5.5,0.,d+b.z*3.4+a.z*2.)*.85+smoothstep(.8,1.,vo)*smoothstep(24.,5.,d)*(.25+.5*max(0.,b.z+.3));
      diffuseColor.rgb=mix(M,vec3(.66,.76,.80),clamp(bot,0.,.95));`)
    .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(-gS.x,1.,-gS.y,0.)).xyz);')
    .replace('#include <emissivemap_fragment>','{float f=1.-max(0.,dot(normalize(vViewPosition),normal));totalEmissiveRadiance+=vec3(.40,.50,.53)*(.022+.62*f*f*f*f);}')}
  return m
}
// ---------- đảo ----------
function luoiDao(D,duong){
  const b=3,n=Math.ceil((D.R+12)/b),P=[],C=[],I=[],Q=new Map(),c=new T.Color(),ca=new T.Color(0xcdb988),co=new T.Color(0x6f7f45),kho=new T.Color(0x97924f),da=new T.Color(0x857b69),dat=new T.Color(0x9b8558),y=(x,z)=>caoDao(x,z);
  const dinh=(i,j)=>{const k=i+'_'+j;if(Q.has(k))return Q.get(k);const x=D.x+i*b,z=D.z+j*b,h=y(x,z),s=Math.hypot(y(x+2,z)-y(x-2,z),y(x,z+2)-y(x,z-2))/4,r=(Math.sin(x*12.99+z*78.2)*43758.5)%1;c.copy(co).lerp(kho,kep(.5+.5*Math.sin(x*.09)*Math.cos(z*.11)+r*.25,0,1));c.lerp(da,kep((s-.42)*3.2,0,1));c.lerp(ca,1-kep((h-1.7)/1.5,0,1));if(duong){let m=99;for(const p of duong)m=Math.min(m,Math.hypot(p.x-x,p.z-z));c.lerp(dat,kep((8.5-m)/3,0,.9))}if(h<.4)c.multiplyScalar(.72);c.offsetHSL(0,0,r*.02);const id=P.length/3;P.push(x,h,z);C.push(c.r,c.g,c.b);Q.set(k,id);return id}
  for(let j=-n;j<n;j++)for(let i=-n;i<n;i++){if(toiBo(D.x+(i+.5)*b,D.z+(j+.5)*b)>7)continue;const a=dinh(i,j),e=dinh(i+1,j),f=dinh(i,j+1),g=dinh(i+1,j+1);I.push(a,f,e,e,f,g)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g
}
export class Bien{
  constructor(scene,w){
    this.m=matBien();const g=new T.PlaneGeometry(6400,5200,1,1).rotateX(-Math.PI/2).translate(W/2,0,H/2),b=new T.Mesh(g,this.m);b.receiveShadow=true;scene.add(b)
    const cho=new Map(w.tran.map(G=>[G.dao.id,G.cho])),vl=new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),dao=new T.Mesh(mergeGeometries(DAO.map(D=>luoiDao(D,cho.get(D.id)))),vl);dao.castShadow=dao.receiveShadow=true;scene.add(dao)
    // cây: tán tròn thấp, đá quanh bờ
    const r=hat(31),C=[],R=[];for(const D of DAO){const n=D.R*D.R*.05|0,ds=cho.get(D.id);for(let i=0;i<n;i++){const a=r()*6.283,q=Math.sqrt(r())*D.R,x=D.x+Math.sin(a)*q,z=D.z+Math.cos(a)*q,s=toiBo(x,z);if(s>-6||ds&&ds.some(p=>Math.hypot(p.x-x,p.z-z)<8.5))continue;if(Math.sin(x*.13+D.id)*Math.cos(z*.12)+r()*.9<.1)continue;C.push([x,caoDao(x,z),z,1.7+r()*1.9])}
      for(let i=0;i<D.R*.5;i++){const v=D.V[r()*D.V.length|0],a=r()*6.283,x=v.x+Math.sin(a)*(v.r+r()*5-1),z=v.z+Math.cos(a)*(v.r+r()*5-1),s=toiBo(x,z);if(s<-3||s>6)continue;R.push([x,Math.min(.5,caoDao(x,z)),z,.9+r()*2])}}
    const tan=new T.IcosahedronGeometry(1,1),A=tan.attributes.position;for(let i=0;i<A.count;i++){const x=A.getX(i),y=A.getY(i),z=A.getZ(i),k=1+.16*Math.sin(x*7+y*5)*Math.cos(z*6);A.setXYZ(i,x*k,y*.82*k+.62,z*k)}tan.computeVertexNormals();const M=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),mau=new T.Color()
    this.cay=new T.InstancedMesh(tan,new T.MeshStandardMaterial({roughness:1,flatShading:true}),C.length);C.forEach(([x,y,z,s],i)=>{this.cay.setMatrixAt(i,M.compose(V(x,y-.2,z),q.setFromEuler(e.set(0,r()*6,0)),V(s,s*(1+r()*.4),s)));this.cay.setColorAt(i,mau.setHSL(.24+r()*.05,.3+r()*.12,.2+r()*.09))});this.cay.castShadow=true;scene.add(this.cay);this.ds=C
    const hon=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({color:0x7d7566,roughness:1,flatShading:true}),R.length);R.forEach(([x,y,z,s],i)=>hon.setMatrixAt(i,M.compose(V(x,y,z),q.setFromEuler(e.set(r()*3,r()*6,r()*3)),V(s*1.3,s*.8,s))));hon.castShadow=hon.receiveShadow=true;scene.add(hon)
    // vết cháy trên đảo sau bom và pháo
    const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d'),gr=x.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,'rgba(30,24,18,.95)');gr.addColorStop(.5,'rgba(48,38,27,.7)');gr.addColorStop(1,'rgba(60,48,33,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);this.vet=new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),90);this.vet.count=0;this.vet.frustumCulled=false;this.iV=0;scene.add(this.vet)
  }
  // bom, đạn rơi trên đảo: để lại vết cháy, quật cây
  chay(x,z,R){const h=1.5,n=V(caoDao(x-h,z)-caoDao(x+h,z),2*h,caoDao(x,z-h)-caoDao(x,z+h)).normalize(),M=new T.Matrix4().compose(V(x,caoDao(x,z)+.25,z),new T.Quaternion().setFromUnitVectors(V(0,1,0),n),V(R,1,R));this.vet.setMatrixAt(this.iV++%90,M);this.vet.count=Math.min(90,this.iV);this.vet.instanceMatrix.needsUpdate=true;let d=0;this.ds.forEach((c,i)=>{if(c[3]&&Math.hypot(c[0]-x,c[2]-z)<R*.8){c[3]=0;this.cay.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));d=1}});if(d)this.cay.instanceMatrix.needsUpdate=true}
  cuon(x,z,R){const L=[];this.ds.forEach((c,i)=>{if(c[3]&&L.length<4&&Math.hypot(c[0]-x,c[2]-z)<R){L.push([...c]);c[3]=0;this.cay.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0))}});if(L.length)this.cay.instanceMatrix.needsUpdate=true;return L}
  ve(t){this.m.u.uT.value=t}
}
// ---------- vệt nước: dải nằm lại trên mặt biển, rộng dần rồi tan ----------
export class VetNuoc{
  constructor(scene,{duong=20,diem=60,tuoi=16,buoc=7,no=.55,kieu=0,mau=0xeef4f0,y=.25,dam=1}){
    Object.assign(this,{duong,diem,tuoi,buoc,no,L:new Map()});const n=duong*diem*2;this.P=new Float32Array(n*3);this.A=new Float32Array(n*4);const g=new T.BufferGeometry(),I=[];this.p=new T.BufferAttribute(this.P,3).setUsage(T.DynamicDrawUsage);this.a=new T.BufferAttribute(this.A,4).setUsage(T.DynamicDrawUsage);g.setAttribute('position',this.p);g.setAttribute('aA',this.a);for(let d=0;d<duong;d++)for(let i=0;i<diem-1;i++){const o=(d*diem+i)*2;I.push(o,o+1,o+2,o+1,o+3,o+2)}g.setIndex(I);this.y=y
    this.m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,fog:true,uniforms:{...T.UniformsLib.fog,uS:{value:SONG},C:{value:new T.Color(mau)},K:{value:kieu},D:{value:dam}},vertexShader:`attribute vec4 aA;varying vec4 v;varying vec2 q;
#include <fog_pars_vertex>
void main(){v=aA;q=position.xz;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,fragmentShader:`uniform sampler2D uS;uniform vec3 C;uniform float K,D;varying vec4 v;varying vec2 q;
#include <fog_pars_fragment>
void main(){float n=abs(v.x),g=v.y,s=texture2D(uS,q/47.).z*.6+texture2D(uS,q.yx/19.).z*.4,a;if(K<.5){float e=smoothstep(.6,.86,n)*smoothstep(1.,.9,n)*.62*(1.-g),m=smoothstep(.62,.1,n)*(1.-g)*(1.-g)*.95;a=(e+m)*smoothstep(.22,.62,s+.28*(1.-g));}else a=smoothstep(1.,.25,n)*(1.-g*g)*(.55+.45*smoothstep(.3,.6,s));gl_FragColor=vec4(C,a*v.z*D);if(gl_FragColor.a<.004)discard;
#include <fog_fragment>
}`});const M=new T.Mesh(g,this.m);M.frustumCulled=false;M.renderOrder=1;scene.add(M)
  }
  them(id,x,z,a,rong,dam,t){let o=this.L.get(id);if(!o){if(this.L.size>=this.duong)return;this.L.set(id,o={p:[]})}const l=o.p[o.p.length-1],q={x,z,c:Math.cos(a),s:Math.sin(a),w:rong,d:dam,t};if(l&&!l.dau&&Math.hypot(l.x-x,l.z-z)<this.buoc){o.dau=q;return}o.p.push(q);o.dau=null;if(o.p.length>this.diem-1)o.p.shift()}
  ve(t){let d=0;for(const[id,o]of this.L){while(o.p.length&&t-o.p[0].t>this.tuoi)o.p.shift();if(!o.p.length){this.L.delete(id);continue}const Q=o.dau?[...o.p,o.dau]:o.p;for(let i=0;i<this.diem;i++){const p=Q[Math.min(i,Q.length-1)],g=Math.min(1,(t-p.t)/this.tuoi),w=p.w*(1+this.no*(t-p.t)),k=(d*this.diem+i)*2;for(const s of[0,1]){const h=s?1:-1,e=(k+s)*3,f=(k+s)*4;this.P[e]=p.x+p.c*w*h;this.P[e+1]=this.y;this.P[e+2]=p.z-p.s*w*h;this.A[f]=h;this.A[f+1]=g;this.A[f+2]=p.d*(i<Q.length?1:0);this.A[f+3]=0}}if(++d>=this.duong)break}
    this.P.fill(0,d*this.diem*6);this.p.needsUpdate=this.a.needsUpdate=true}
}
