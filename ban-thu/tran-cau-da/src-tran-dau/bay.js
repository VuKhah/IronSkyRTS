// VẼ MÁY BAY, TRỰC THĂNG, TÊN LỬA. Falcon và Valkyrie nướng từ mô hình đã duyệt của bản cũ; trực thăng dựng mới bằng code.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {nuongXe} from './xe.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),NEN=[new T.Color(0x66756a),new T.Color(0x9c7c50)],MAUP=[new T.Color(0x2f78c8),new T.Color(0xc0341f)]
const to=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,a=new Float32Array(n*3),k=new T.Color(c);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
const hop=(w,h,d,x,y,z,c,rx=0,ry=0,rz=0)=>to(new T.BoxGeometry(w,h,d).applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(1,1,1))),c)
// thân thuôn: nối các mặt cắt tám cạnh [z, nửa rộng, đáy, đỉnh]
function thuon(S,c){const P=[],vong=([z,w,a,b])=>{const m=(b-a)*.3,k=w*.55;return[[k,a],[w,a+m],[w,b-m],[k,b],[-k,b],[-w,b-m],[-w,a+m],[-k,a]].map(([x,y])=>[x,y,z])};for(let i=1;i<S.length;i++){const A=vong(S[i-1]),B=vong(S[i]);for(let k=0;k<8;k++){const n=(k+1)%8;P.push(...A[k],...A[n],...B[k],...A[n],...B[n],...B[k])}}for(const[q,dao]of[[vong(S[0]),1],[vong(S[S.length-1]),0]])for(let k=1;k<7;k++)P.push(...q[0],...(dao?q[k+1]:q[k]),...(dao?q[k]:q[k+1]));const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();return to(g,c)}
function dungTruc(f){ // trực thăng tác chiến: hai buồng lái so le, cánh cụt treo hộp tên lửa, đuôi dài
  const n=NEN[f].clone().multiplyScalar(.62),t=n.clone().multiplyScalar(.5),s=MAUP[f],k=0x2b3a3e,L=[thuon([[-1.1,.55,.55,1.75],[-.2,.72,.3,1.95],[1.2,.66,.28,1.6],[2.2,.44,.4,1.15],[2.85,.16,.6,.92]],n),thuon([[-4.6,.11,1.35,1.72],[-2.4,.2,1.1,1.7],[-1,.45,.75,1.8]],n),
    thuon([[.35,.4,1.5,2.05],[1,.36,1.4,1.95],[1.35,.2,1.35,1.6]],k),thuon([[1.35,.36,1.05,1.62],[2,.28,.95,1.4],[2.4,.12,.95,1.1]],k),hop(1,.55,1.7,0,2.05,-.3,t),hop(.3,.4,.3,0,2.45,-.15,t),
    hop(3.7,.1,.7,0,1.05,-.05,n),hop(.5,.12,.72,1.62,1.06,-.05,s),hop(.5,.12,.72,-1.62,1.06,-.05,s),hop(.1,1.35,.62,0,2.15,-4.5,s,-.35),hop(1.5,.07,.42,0,1.5,-4,n),hop(.16,.16,1.1,0,.2,2.1,0x1b1d1c),hop(.3,.25,.35,0,.32,1.75,t)]
  for(const q of[-1,1]){L.push(hop(.42,.42,1.15,q*1.55,.78,.05,t),hop(.3,.3,1,q*1.02,.8,.05,t),hop(.07,.75,.07,q*.62,.15,.7,t,0,0,q*.35),hop(.07,.75,.07,q*.62,.15,-.6,t,0,0,q*.35),hop(.1,.08,2.4,q*.78,-.18,.1,t));for(const a of[-.1,.1])for(const b of[-.1,.1])L.push(hop(.11,.11,.06,q*1.55+a,.78+b,.64,0xc9c4b4))}
  return mergeGeometries(L)
}
const dungCanh=()=>mergeGeometries([0,1,2,3].map(i=>hop(.24,.04,4.1,0,0,2.1,0x23262a).rotateY(i*Math.PI/2)).concat(hop(.5,.16,.5,0,0,0,0x3a3d3e)))
const dungDuoi=()=>mergeGeometries([0,1].map(i=>hop(.05,.12,1.5,0,0,0,0x23262a).rotateX(i*Math.PI/2)))
const dungDu=()=>{const g=new T.SphereGeometry(1.5,10,5,0,Math.PI*2,0,Math.PI*.45);return mergeGeometries([to(g,0xe8e0cc),hop(.03,2.1,.03,.55,.1,0,0x777060,0,0,.45),hop(.03,2.1,.03,-.55,.1,0,0x777060,0,0,-.45),hop(.34,.8,.3,0,-1.2,0,0x3b4634)])}
const TL={falcon:1.45,valk:1.7,truc:1.12},NANG={falcon:-.55,valk:-.4,truc:.3}
export class DamBay{
  constructor(scene){
    const vl=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.18,side:2});this.k={};this.tt=new Map();this.xoay=0;const them=(g,n)=>{const m=new T.InstancedMesh(g,vl,n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.castShadow=true;m.frustumCulled=false;m.count=0;m.setColorAt(0,new T.Color(1,1,1));scene.add(m);return m}
    for(const f of[0,1]){for(const[l,id]of[['falcon','falcon'],['valk','valkyrie']]){const g=nuongXe(id,f?'do':'lam').than,C=g.attributes.color,c=new T.Color(),h={};for(let i=0;i<C.count;i++){c.fromBufferAttribute(C,i);c.getHSL(h,T.SRGBColorSpace);if(h.s<.3||h.l<.2)c.copy(NEN[f]).multiplyScalar(.2+h.l*h.l*1.5);else if(h.l<.8)c.lerp(MAUP[f],.6);C.setXYZ(i,c.r,c.g,c.b)}this.k[l+f]=them(g,12)}this.k['truc'+f]=them(dungTruc(f),8)}
    this.canh=them(dungCanh(),16);this.duoi=them(dungDuoi(),16);this.du=them(dungDu(),8);this.dsDu=[];this.dsBom=[];this.bom=them(mergeGeometries([to(new T.SphereGeometry(.36,8,6).scale(1,1,2.7),0x3d4436),to(new T.CylinderGeometry(.12,.3,.7,6).rotateX(-Math.PI/2).translate(0,0,-1.05),0x2c3129),hop(.95,.05,.42,0,0,-1.2,0x59604c),hop(.05,.95,.42,0,0,-1.2,0x59604c),to(new T.CylinderGeometry(.37,.37,.1,8).rotateX(Math.PI/2).translate(0,0,.45),0xc9a63c)]),40)
    const gt=mergeGeometries([to(new T.CylinderGeometry(.13,.13,1.5,6).rotateX(Math.PI/2),0xe9e4d6),to(new T.ConeGeometry(.13,.4,6).rotateX(Math.PI/2).translate(0,0,.95),0x8c2f20),hop(.62,.04,.3,0,0,-.6,0x6b6b66),hop(.04,.62,.3,0,0,-.6,0x6b6b66)]);this.ten=them(gt,40)
  }
  tha(e,y1){this.dsBom.push({...e,y1,t:0})} // bom rời cánh vẫn giữ đà tiến của máy bay, càng rơi càng chúi
  ve(w,al,dt,xaCam,thay){
    for(const k in this.k)this.k[k].count=0;this.canh.count=this.duoi.count=this.ten.count=0;this.xoay+=dt*26;const M=new T.Matrix4(),q=new T.Matrix4(),f=V(),r=V(),u=V(),den=new T.Color(.3,.28,.26),trang=new T.Color(1,1,1),to=1+T.MathUtils.clamp((xaCam-110)/220,0,.75) // nhìn từ xa thì phóng to để còn đọc được
    for(const m of w.mb){let o=this.tt.get(m.id);if(!o)this.tt.set(m.id,o={});const a=m.pa+Math.atan2(Math.sin(m.a-m.pa),Math.cos(m.a-m.pa))*al,L=k=>m['p'+k]+(m[k]-m['p'+k])*al,b=L('b'),n=L('n'),dat=m.tt==='dau'||m.tt==='nap'||m.tt==='lan'||m.tt==='lanve'||m.tt==='dap';o.x=L('x');o.y=L('y')+(dat&&m.loai!=='truc'?1.1:m.loai==='truc'?.3:0);o.z=L('z');o.a=a;o.hien=m.tt!=='mat'&&(!thay||thay(m));if(!o.hien)continue
      f.set(Math.sin(a)*Math.cos(n),Math.sin(n),Math.cos(a)*Math.cos(n));r.set(Math.cos(a),0,-Math.sin(a));u.crossVectors(f,r).normalize();const c=Math.cos(b),s=Math.sin(b),R=r.clone().multiplyScalar(c).addScaledVector(u,-s),U=u.clone().multiplyScalar(c).addScaledVector(r,s),t=TL[m.loai]*(dat?1:to);o.huong=f.clone();o.U=U.clone()
      M.makeBasis(R,U,f).setPosition(o.x,o.y,o.z).scale(V(t,t,t)).multiply(q.makeTranslation(0,NANG[m.loai],0));const I=this.k[m.loai+m.phe];I.setColorAt(I.count,m.tt==='roi'?den:trang);I.setMatrixAt(I.count++,M)
      if(m.loai==='truc'){const v=m.tt==='dau'?.12:m.tt==='nap'?.35:1;o.q=(o.q||m.id)+dt*24*v;this.canh.setMatrixAt(this.canh.count,q.makeRotationY(o.q).setPosition(0,2.68,-.15).premultiply(M));this.canh.setColorAt(this.canh.count++,trang);this.duoi.setMatrixAt(this.duoi.count,new T.Matrix4().makeRotationX(o.q*1.6).setPosition(.2,2.1,-4.6).premultiply(M));this.duoi.setColorAt(this.duoi.count++,trang)}}
    for(const t of w.tl){if(this.ten.count>=40)break;f.set(t.dx,t.dy,t.dz);r.crossVectors(V(0,1,0),f).normalize();u.crossVectors(f,r);const k=(t.l==='rada'?1.35:t.l==='tt'?.95:1.15)*Math.min(1.5,to);M.makeBasis(r,u,f).setPosition(t.px+(t.x-t.px)*al,t.py+(t.y-t.py)*al,t.pz+(t.z-t.pz)*al).scale(V(k,k,k));this.ten.setColorAt(this.ten.count,trang);this.ten.setMatrixAt(this.ten.count++,M)}
    this.bom.count=0;{const q1=new T.Quaternion(),Z=V(0,0,1),h=V(),k=1.25*Math.min(1.5,to);this.dsBom=this.dsBom.filter(b=>{b.t+=dt;const s=b.t/b.dai;if(s>=1)return false;if(this.bom.count<40){h.set((b.x-b.x0)/b.dai,-2*(b.y0-b.y1)*b.t/(b.dai*b.dai),(b.z-b.z0)/b.dai).normalize();M.compose(V(b.x0+(b.x-b.x0)*s,b.y0-(b.y0-b.y1)*s*s,b.z0+(b.z-b.z0)*s),q1.setFromUnitVectors(Z,h),V(k,k,k));this.bom.setColorAt(this.bom.count,trang);this.bom.setMatrixAt(this.bom.count++,M)}return true})}
    this.dsDu=this.dsDu.filter(d=>{d.t+=dt;d.y-=2.2*dt;d.x+=.8*dt;return d.y>w.y(T.MathUtils.clamp(d.x,1,279),T.MathUtils.clamp(d.z,1,179))+1.2&&d.t<20});this.du.count=0;for(const d of this.dsDu.slice(0,8)){M.makeRotationZ(Math.sin(d.t*1.6)*.18).setPosition(d.x,d.y,d.z);this.du.setColorAt(this.du.count,trang);this.du.setMatrixAt(this.du.count++,M)}
    for(const I of[...Object.values(this.k),this.canh,this.duoi,this.ten,this.du,this.bom]){I.instanceMatrix.needsUpdate=true;if(I.instanceColor)I.instanceColor.needsUpdate=true}
  }
}
