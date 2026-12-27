// VẼ MÁY BAY, TÊN LỬA, BOM của Trận Quần Đảo (chép từ Trận Cầu Đá, bỏ trực thăng, thêm việc đậu và chạy trên boong tàu).
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {nuongXe} from '../src-tran-dau/xe.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),NEN=[new T.Color(0x66756a),new T.Color(0x9c7c50)],MAUP=[new T.Color(0x2f78c8),new T.Color(0xc0341f)]
const to=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,a=new Float32Array(n*3),k=new T.Color(c);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
const hop=(w,h,d,x,y,z,c,rx=0,ry=0,rz=0)=>to(new T.BoxGeometry(w,h,d).applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(1,1,1))),c)
const dungDu=()=>{const g=new T.SphereGeometry(1.5,10,5,0,Math.PI*2,0,Math.PI*.45);return mergeGeometries([to(g,0xe8e0cc),hop(.03,2.1,.03,.55,.1,0,0x777060,0,0,.45),hop(.03,2.1,.03,-.55,.1,0,0x777060,0,0,-.45),hop(.34,.8,.3,0,-1.2,0,0x3b4634)])}
const TL={falcon:1.5,valk:1.6},NANG={falcon:0,valk:0},BOONG_=new Set(['dau','cho','nang','may','phong','dap','lanve','nap'])
export class DamBay{
  constructor(scene){
    const vl=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.18,side:2});this.k={};this.tt=new Map();this.xoay=0;const them=(g,n)=>{const m=new T.InstancedMesh(g,vl,n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.castShadow=true;m.frustumCulled=false;m.count=0;m.setColorAt(0,new T.Color(1,1,1));scene.add(m);return m}
    for(const f of[0,1]){for(const[l,id]of[['falcon','falcon'],['valk','valkyrie']]){const g=nuongXe(id,f?'do':'lam').than,C=g.attributes.color,c=new T.Color(),h={};for(let i=0;i<C.count;i++){c.fromBufferAttribute(C,i);c.getHSL(h,T.SRGBColorSpace);if(h.s<.3||h.l<.2)c.copy(NEN[f]).multiplyScalar(.2+h.l*h.l*1.5);else if(h.l<.8)c.lerp(MAUP[f],.6);C.setXYZ(i,c.r,c.g,c.b)}this.k[l+f]=them(g,12)}}
    this.du=them(dungDu(),8);this.dsDu=[];this.dsBom=[];this.bom=them(mergeGeometries([to(new T.SphereGeometry(.36,8,6).scale(1,1,2.7),0x3d4436),to(new T.CylinderGeometry(.12,.3,.7,6).rotateX(-Math.PI/2).translate(0,0,-1.05),0x2c3129),hop(.95,.05,.42,0,0,-1.2,0x59604c),hop(.05,.95,.42,0,0,-1.2,0x59604c),to(new T.CylinderGeometry(.37,.37,.1,8).rotateX(Math.PI/2).translate(0,0,.45),0xc9a63c)]),60)
    const gt=mergeGeometries([to(new T.CylinderGeometry(.13,.13,1.5,6).rotateX(Math.PI/2),0xe9e4d6),to(new T.ConeGeometry(.13,.4,6).rotateX(Math.PI/2).translate(0,0,.95),0x8c2f20),hop(.62,.04,.3,0,0,-.6,0x6b6b66),hop(.04,.62,.3,0,0,-.6,0x6b6b66)]);this.ten=them(gt,160)
  }
  tha(e,y1){this.dsBom.push({...e,y1,t:0})} // bom rời cánh vẫn giữ đà tiến của máy bay, càng rơi càng chúi
  ve(w,al,dt,xaCam,thay){
    for(const k in this.k)this.k[k].count=0;this.ten.count=0;const M=new T.Matrix4(),q=new T.Matrix4(),f=V(),r=V(),u=V(),den=new T.Color(.3,.28,.26),trang=new T.Color(1,1,1),to=1.25+T.MathUtils.clamp((xaCam-200)/420,0,1.05) // nhìn từ xa thì phóng to để còn đọc được
    for(const m of w.mb){let o=this.tt.get(m.id);if(!o)this.tt.set(m.id,o={});const a=m.pa+Math.atan2(Math.sin(m.a-m.pa),Math.cos(m.a-m.pa))*al,L=k=>m['p'+k]+(m[k]-m['p'+k])*al,b=L('b'),n=L('n'),dat=BOONG_.has(m.tt);o.x=L('x');o.y=L('y')+(dat?.12:0);o.z=L('z');o.a=a;o.hien=m.tt!=='mat'&&(!thay||thay(m));if(!o.hien)continue
      f.set(Math.sin(a)*Math.cos(n),Math.sin(n),Math.cos(a)*Math.cos(n));r.set(Math.cos(a),0,-Math.sin(a));u.crossVectors(f,r).normalize();const c=Math.cos(b),s=Math.sin(b),R=r.clone().multiplyScalar(c).addScaledVector(u,-s),U=u.clone().multiplyScalar(c).addScaledVector(r,s),t=TL[m.loai]*(o.to=dat?1:(o.to||1)+(to-(o.to||1))*Math.min(1,dt*1.6));o.huong=f.clone();o.U=U.clone()
      M.makeBasis(R,U,f).setPosition(o.x,o.y,o.z).scale(V(t,t,t)).multiply(q.makeTranslation(0,NANG[m.loai],0));const I=this.k[m.loai+m.phe];I.setColorAt(I.count,m.tt==='roi'?den:trang);I.setMatrixAt(I.count++,M)
    }
    for(const t of w.tl){if(this.ten.count>=160)break;f.set(t.dx,t.dy,t.dz);r.crossVectors(V(0,1,0),f).normalize();u.crossVectors(f,r);const k=({ht:2.7,ch:1.7,be:1.35,ng:3.4}[t.l]||1.25)*Math.min(1.9,to);M.makeBasis(r,u,f).setPosition(t.px+(t.x-t.px)*al,t.py+(t.y-t.py)*al,t.pz+(t.z-t.pz)*al).scale(V(k,k,k));this.ten.setColorAt(this.ten.count,trang);this.ten.setMatrixAt(this.ten.count++,M)}
    this.bom.count=0;{const q1=new T.Quaternion(),Z=V(0,0,1),h=V(),k=1.35*Math.min(1.9,to);this.dsBom=this.dsBom.filter(b=>{b.t+=dt;const s=b.t/b.dai;if(s>=1)return false;if(this.bom.count<60){h.set((b.x-b.x0)/b.dai,-2*(b.y0-b.y1)*b.t/(b.dai*b.dai),(b.z-b.z0)/b.dai).normalize();M.compose(V(b.x0+(b.x-b.x0)*s,b.y0-(b.y0-b.y1)*s*s,b.z0+(b.z-b.z0)*s),q1.setFromUnitVectors(Z,h),V(k,k,k));this.bom.setColorAt(this.bom.count,trang);this.bom.setMatrixAt(this.bom.count++,M)}return true})}
    this.dsDu=this.dsDu.filter(d=>{d.t+=dt;d.y-=2.2*dt;d.x+=.8*dt;return d.y>1.2&&d.t<24});this.du.count=0;for(const d of this.dsDu.slice(0,8)){M.makeRotationZ(Math.sin(d.t*1.6)*.18).setPosition(d.x,d.y,d.z);this.du.setColorAt(this.du.count,trang);this.du.setMatrixAt(this.du.count++,M)}
    for(const I of[...Object.values(this.k),this.ten,this.du,this.bom]){I.instanceMatrix.needsUpdate=true;if(I.instanceColor)I.instanceColor.needsUpdate=true}
  }
}
