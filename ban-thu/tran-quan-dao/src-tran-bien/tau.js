// TÀU VÀ PHÁO ĐẢO. Khu trục dựng mới bằng code cho dễ nhận từ xa: thân thon mũi loe, ba tháp pháo, hai bệ ngư lôi xoay được.
// Thân chia sẵn hai nửa để khi trúng ngư lôi thì gãy đôi thật. Tàu sân bay mượn mô hình đã duyệt của bản cũ (chỉ đọc).
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {buildCarrier} from '../../../src/render/models/units/carrier.ts'
import {nuongXe} from '../src-tran-dau/xe.js'
import {LOAI,KHUNG} from './nao.mjs'
import {to,hop,tru,ong,khoi} from './khoi-dung.js'
import {dungPH,VEPH} from './phao-ham.js'
import {dungTL,VETL} from './tau-ten-lua.js'
import {dungTG,VETG} from './thiet-giap.js'
import {dungPKH,VEPKH,LO} from './phong-khong-ham.js'
import {caoDao} from './bien-do.mjs'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),kep=T.MathUtils.clamp,em=u=>{u=kep(u,0,1);return u*u*(3-2*u)},W1=new T.Vector3(1,1,1)
// góc bắn theo tầm của pháo hạm bắn nối: vòng cung thấy rõ mà vẫn thấp
export const gocBan=d=>.1+.26*Math.min(1,d/300)
export const MAUP=[new T.Color(0x2f78c8),new T.Color(0xc8402a)],THANM=[0x7d8b90,0x978a76],BOONGM=[0x55615f,0x6e6047]
// vỏ tàu: nối các mặt cắt [z, nửa rộng ở mớn nước, nửa rộng ở mép boong, cao boong]
const CAT=[[-24,2.1,2.7,2.5],[-21,2.9,3.2,2.5],[-13,3.5,3.6,2.6],[0,3.7,3.75,2.8],[9,3.1,3.6,3.2],[16,1.9,2.9,3.9],[21,.75,1.7,4.6],[24.6,.05,.25,5.2]]
function vo(a,b,than,boong,phe){const S=CAT.filter(c=>c[0]>=a&&c[0]<=b),P=[],C=[],mt=new T.Color(than),md=mt.clone().multiplyScalar(.34),mb=new T.Color(boong),ms=MAUP[phe],tg=(p,q,r,c)=>{P.push(...p,...q,...r);for(let i=0;i<3;i++)C.push(c.r,c.g,c.b)},tu=(p,q,r,s,c)=>{tg(p,q,r,c);tg(p,r,s,c)}
  const v=([z,m,d,y],s,k)=>k===0?[s*m*.6,-3,z]:k===1?[s*m,.35,z]:k===2?[s*(m+(d-m)*.62),y-.95,z]:[s*d,y,z];for(let i=1;i<S.length;i++)for(const s of[1,-1])for(let k=0;k<3;k++){const p=v(S[i-1],s,k),q=v(S[i],s,k),r=v(S[i],s,k+1),t=v(S[i-1],s,k+1),c=k===0?md:k===2&&S[i-1][0]<16?ms:mt;s>0?tu(p,t,r,q,c):tu(p,q,r,t,c)}
  for(let i=1;i<S.length;i++)tu(v(S[i-1],-1,3),v(S[i],-1,3),v(S[i],1,3),v(S[i-1],1,3),mb);for(const[c,dau]of[[S[0],0],[S[S.length-1],1]])for(let k=0;k<3;k++){const p=v(c,-1,k),q=v(c,1,k),r=v(c,1,k+1),t=v(c,-1,k+1);dau?tu(p,q,r,t,mt):tu(p,t,r,q,mt)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();return g}
function dungKT(f){
  const n=new T.Color(THANM[f]),s=n.clone().multiplyScalar(1.12),t=n.clone().multiplyScalar(.62),k=0x25343a,ph=MAUP[f],d=0x2a2d2e
  const truoc=[vo(0,30,n,BOONGM[f],f),tru(2,2.2,1.5,0,3.9,10.4,t,14),khoi(6,6.4,5.2,5.4,2.5,0,2.9,5,n),khoi(4.6,4.4,4,3.6,2,0,5.4,5,s,.1),hop(4.3,.75,3.9,0,7,5.1,k),khoi(4.5,4.2,4,3.4,.45,0,7.4,5,s),hop(7.4,.35,1.7,0,5.6,4.6,t),tru(.75,.75,.9,0,8.2,5.4,t,8),hop(2.8,.3,.4,0,8.5,5.4,s),
    tru(.16,.34,8,0,10,2.6,t,6),hop(4.4,.16,.2,0,11.6,2.6,t),hop(2.8,.14,.2,0,13,2.6,t),hop(.12,3.4,.12,.55,9.2,1.9,t,.18),hop(.12,3.4,.12,-.55,9.2,1.9,t,.18),
    hop(.12,.12,5,2.9,3.9,12.6,t),hop(.12,.12,5,-2.9,3.9,12.6,t),hop(1.1,.45,1.5,0,4.6,19.6,t),hop(.26,.5,2.4,.55,4.9,21.2,d),hop(.26,.5,2.4,-.55,4.9,21.2,d)]
  const sau=[vo(-30,0,n,BOONGM[f],f),khoi(3.6,4.6,2.7,3.5,3.4,0,2.8,-.9,n,-.5),tru(1.12,1.32,2.3,0,7.1,-1.35,n,12,1.45),tru(1.17,1.17,.85,0,7.3,-1.35,ph,12,1.45),tru(.98,1.1,.35,0,8.35,-1.35,d,12,1.45),
    tru(1.7,1.8,.5,0,3,-3.6,t,12),tru(1.7,1.8,.5,0,3,-7.6,t,12),khoi(4,4.4,3.4,3.8,2.1,0,2.6,-12.2,n),hop(3.5,.1,3.9,0,4.75,-12.2,t),hop(5.4,.08,3.5,0,2.62,-21.6,ph),hop(4.6,.1,.5,0,2.66,-21.6,0xe8e4d6),hop(.5,.1,2.9,0,2.67,-21.6,0xe8e4d6),
    khoi(2.2,2.6,1.7,2,1.5,2.1,2.8,.3,t),khoi(2.2,2.6,1.7,2,1.5,-2.1,2.8,.3,t),tru(.1,.16,4.6,0,6.6,-10.6,t,6),hop(1,.6,2.2,2.6,2.95,-16.8,t),hop(1,.6,2.2,-2.6,2.95,-16.8,t)]
  for(const g of truoc)g.translate(0,0,0);const L=o=>mergeGeometries(o.map(g=>g.index?g.toNonIndexed():g))
  const thap=L([khoi(3.5,4,2.8,3,1.55,0,0,-.1,s,-.25),hop(2.3,.1,2.1,0,1.6,-.4,ph),hop(3.3,.62,.5,0,.92,1.75,t),tru(1.7,1.8,.7,0,-.3,0,t,14)]),nong=L([ong(.25,6.4,0,0,0,d,-.05),ong(.34,1.9,0,0,0,t,-.05),ong(.33,.5,0,.3,5.95,d,-.05)])
  const ongNL=L([tru(1.35,1.45,.4,0,.2,0,t,12),...[-1,0,1].flatMap(i=>[ong(.42,6.6,i*.92,.82,-3.1,s),ong(.32,.12,i*.92,.82,3.46,d),hop(.9,.12,.3,i*.92,1.2,1.5,ph)]),khoi(3,1.6,2.4,1.1,1.1,0,.9,-1.1,n)])
  const pk=L([tru(.62,.75,.55,0,.25,0,t,10),khoi(1.5,1.2,1.1,.7,.75,0,.5,-.1,s),ong(.1,2.7,.3,.9,.3,d,-.62),ong(.1,2.7,-.3,.9,.3,d,-.62)])
  const rada=L([hop(4.2,1.35,.22,0,.7,0,s),hop(4.4,.14,.34,0,1.4,0,t),hop(.3,.7,.3,0,.1,0,t)])
  return{truoc:L(truoc),sau:L(sau),thap,nong,ong:ongNL,pk,rada}
}
// tàu ngầm: thân điếu xì gà, tháp chỉ huy, bánh lái ngang; kính tiềm vọng tách riêng vì nó thò lên khi thân đã chìm
function dungTN(f){
  const n=new T.Color(f?0x5a4c42:0x3f4d55),t=n.clone().multiplyScalar(.6),ph=MAUP[f],L=o=>mergeGeometries(o.map(g=>g.index?g.toNonIndexed():g)),P=[[0,-17],[.55,-16],[1.35,-12],[2.1,-6],[2.4,1],[2.35,8],[1.9,13],[1.15,15.8],[0,17]].map(([r,z])=>new T.Vector2(r,z)),than=to(new T.LatheGeometry(P,16).rotateX(Math.PI/2).scale(1,.92,1),n)
  return{than:L([than,hop(1.5,.3,22,0,2.05,.5,t),khoi(1.9,6.4,1.5,5.2,3.1,0,1.9,2.4,n,-.2),hop(1.56,.5,5.2,0,4.3,2.2,ph),hop(5.6,.2,1.5,0,3.7,3.2,t),hop(7.4,.24,1.7,0,0,-14.2,t),hop(.26,4.6,1.9,0,.6,-14.6,t),hop(1.1,.08,3,0,2.24,10.5,ph),tru(.5,.62,.3,0,0,-17.2,0x8a7a3a,8)]),kinh:L([tru(.13,.16,5,0,2.4,0,0x2a3134,7),hop(.42,.62,.5,0,4.9,.08,0x2a3134),hop(.3,.26,.06,0,4.95,.36,0x9fd6e8)])}
}
// ngư lôi lúc còn trên không: thân dài, đầu đạn màu phe, chân vịt
const dungNL=f=>mergeGeometries([to(new T.CylinderGeometry(.5,.5,5.4,10).rotateX(Math.PI/2),0x5d666a),to(new T.SphereGeometry(.5,10,6).scale(1,1,1.7).translate(0,0,2.7),MAUP[f]),to(new T.ConeGeometry(.5,1.2,10).rotateX(-Math.PI/2).translate(0,0,-3.2),0x3a4144),hop(1.7,.1,.7,0,0,-3.2,0x8a7a3a),hop(.1,1.7,.7,0,0,-3.2,0x8a7a3a)].map(g=>g.index?g.toNonIndexed():g))
function nuongSB(f){
  const rig=buildCarrier(f?'do':'lam'),R=rig.root;for(let i=0;i<4;i++)rig.update(.05,i*.05,new Set());R.updateMatrixWorld(true);const L=[],Q=[];let goc=null;R.traverse(o=>{if(/^Radar quay/.test(o.userData.part||'')&&!goc)goc=o});const g0=goc?V().setFromMatrixPosition(goc.matrixWorld):V(),bo=/^(Mặt biển|Máy bay đậu|Valkyrie đậu|Máy bay trên máy phóng|Tấm chắn)|[Vv]ệt nước|[Bb]ọt|[Ss]óng/
  R.traverse(m=>{if(!m.isMesh)return;let r=false;for(let p=m;p;p=p.parent){if(!p.visible||bo.test(p.userData.part||''))return;if(p===goc)r=true}const v=m.material;if(v.transparent&&v.opacity<.5)return
    let g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrixWorld);for(const a in g.attributes)if(a!=='position'&&a!=='normal')g.deleteAttribute(a);g.computeBoundingBox();if(g.boundingBox.min.z<-62)return;if(m.matrixWorld.determinant()<0)for(const a of['position','normal']){const A=g.attributes[a].array;for(let i=0;i<A.length;i+=9)for(let c=0;c<3;c++){const t=A[i+3+c];A[i+3+c]=A[i+6+c];A[i+6+c]=t}}
    const n=g.attributes.position.count,c=(v.color||new T.Color(0x888888)).clone(),h={};c.getHSL(h,T.SRGBColorSpace);if(h.s<.28&&h.l<.8)c.lerp(new T.Color(h.l>.32?THANM[f]:BOONGM[f]).multiplyScalar(.55+h.l),.62);const C=new Float32Array(n*3);for(let i=0;i<n;i++)C.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new T.BufferAttribute(C,3));if(r)g.translate(-g0.x,-g0.y,-g0.z);(r?Q:L).push(g)})
  // cờ hiệu màu phe to ở đuôi boong, nhìn từ trên xuống biết ngay tàu ai
  L.push(hop(9,.06,5,2.2,7.09,-46.2,MAUP[f]),hop(7,.07,.7,2.2,7.1,-46.2,0xe8e4d6),hop(.7,.07,4,2.2,7.1,-46.2,0xe8e4d6));return{than:mergeGeometries(L),rada:Q.length?mergeGeometries(Q):null,g0}
}
// phần vẽ riêng của từng khung tàu: chỗ gãy đôi, độ cao từng tháp, khoảng cách nòng...
const VE={ph:VEPH,tl:VETL,tg:VETG,pkh:VEPKH,kt:{cat:0,thapY:[4.05,4.9,3.1],thapC:[1,1,1],nongX:[[-.98,0,.98],[-.98,0,.98],[-.98,0,.98]],nongC:[1,1,1],nongDai:6.5,ongY:3.2,ongC:1,pkY:[4.35,4.35,4.8],rada:[[0,13.9,2.6,1]],khoi:[0,8.8,-1.2]}}
export class DamTau{
  constructor(scene,w){
    this.scene=scene
    const vl=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.12});this.tt=new Map();this.k=[];this.kp=[];this.kt=[];this.kg=[];this.kh=[];const them=(g,n)=>{const m=new T.InstancedMesh(g,vl,n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.count=0;m.setColorAt(0,new T.Color(1,1,1));scene.add(m);return m}
    for(const f of[0,1]){const g=dungKT(f),s=nuongSB(f),tn=dungTN(f),p=nuongXe('artillery',f?'do':'lam');this.k[f]={truoc:them(g.truoc,8),sau:them(g.sau,8),thap:them(g.thap,24),nong:them(g.nong,72),tn:them(tn.than,3),kinh:them(tn.kinh,3),nl:them(dungNL(f),24),ong:them(g.ong,16),pk:them(g.pk,40),rada:them(g.rada,8),sb:them(s.than,1),sbr:s.rada?them(s.rada,1):null,g0:s.g0,pt:them(p.than,6),ptt:p.thap?them(p.thap,6):null,ptn:p.nong?them(p.nong,6):null,P:p};const q=dungPH(f?0x9c9388:0x8d999f,f?0x5a5249:0x4a565e,MAUP[f]);this.kp[f]={truoc:them(q.truoc,8),sau:them(q.sau,8),thap:them(q.thap,24),nong:them(q.nong,48),ong:them(q.ong,8),pk:them(q.pk,32),pkSung:them(q.pkSung,32),rada:them(q.rada,16)}}this.tat=[...this.k,...this.kp];if(w.tau.some(s=>s.lop==='tl'))for(const f of[0,1]){const q=dungTL(f?0xa3988a:0x93a1a8,f?0x5a5249:0x4a565e,MAUP[f]);this.kt[f]={truoc:them(q.truoc,8),sau:them(q.sau,8),thap:them(q.thap,16),nong:them(q.nong,16),pk:them(q.pk,16),pkSung:them(q.pkSung,16),rada:them(q.rada,8)};this.tat.push(this.kt[f])}if(w.tau.some(s=>s.lop==='tg'))for(const f of[0,1]){const q=dungTG(f?0xa3988a:0x93a1a8,f?0x5a5249:0x47535a,MAUP[f]),S={truoc:2,sau:2,thap:6,nong:18,thap2:4,nong2:8,pk:12,pkSung:12,pk2:24,pkSung2:24,rada:4};this.kg[f]={};for(const n in S)this.kg[f][n]=them(q[n],S[n]);this.tat.push(this.kg[f])}if(w.tau.some(s=>s.lop==='pkh'))for(const f of[0,1]){const q=dungPKH(f?0xa3988a:0x93a1a8,f?0x5a5249:0x47535a,MAUP[f]),S={truoc:2,sau:2,thap:2,nong:4,cot:2,canh:12,pk:12,pkSung:12,pk2:36,pkSung2:36,rada:2};this.kh[f]={};for(const n in S)this.kh[f][n]=them(q[n],S[n]);this.tat.push(this.kh[f])}
    // bọt ôm quanh thân tàu, đậm theo tốc độ
    const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d');x.filter='blur(4px)';x.strokeStyle='#fff';x.lineWidth=9;x.beginPath();x.moveTo(32,14);x.bezierCurveTo(56,70,54,150,47,236);x.moveTo(32,14);x.bezierCurveTo(8,70,10,150,17,236);x.stroke();x.lineWidth=16;x.globalAlpha=.8;x.beginPath();x.moveTo(20,238);x.lineTo(44,238);x.stroke()
    this.bot=new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2).rotateY(Math.PI),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,blending:T.AdditiveBlending}),26);this.bot.frustumCulled=false;this.bot.count=0;this.bot.setColorAt(0,new T.Color(1,1,1));this.bot.renderOrder=1;scene.add(this.bot);this.t=0
    // bóng tàu ngầm dưới mặt nước: thân tối, viền nhòe
    {const c=document.createElement('canvas');c.width=96;c.height=256;const x=c.getContext('2d');x.filter='blur(5px)';x.fillStyle='#fff';x.beginPath();x.ellipse(48,128,17,108,0,0,7);x.fill();x.fillRect(20,214,56,12);x.fillRect(30,104,36,10);const tx=new T.CanvasTexture(c);this.bong=w.tau.filter(s=>s.loai==='tn').map(s=>{const m=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,color:s.phe?0x2b0f0a:0x03121f}));m.renderOrder=0;m.visible=false;scene.add(m);return{m,id:s.id}})}
  }
  // vị trí một điểm trên tàu (tọa độ theo tàu) trong thế giới
  diem(id,x,y,z){const o=this.tt.get(id);if(!o)return null;return V(x,y,z).applyMatrix4(z>=(o.cat||0)?o.M:o.M2)}
  mieng(id,i,g){const o=this.tt.get(id);if(!o?.T[i])return null;const v=o.v,n=o.nang?.[i]||0,d=v.nongDai*v.nongC[i];return V(v.nongX[i][g],1.1+Math.sin(n)*d,1.5+Math.cos(n)*d).applyMatrix4(o.T[i])}
  // miệng cụm nòng phòng không thứ i, và chỗ ống khói nhả khói
  miengPK(id,i,x,z){const o=this.tt.get(id);if(o?.P?.[i])return V(0,0,2.3).applyMatrix4(o.P[i]);return this.diem(id,x,6.4,z)}
  ongKhoi(id){const v=this.tt.get(id)?.v||VE.kt;return this.diem(id,...v.khoi)}
  // cú giật: đẩy thân tàu nghiêng quanh trục dọc (l) và chúi quanh trục ngang (d), rồi lắc tắt dần như lò xo
  giat(id,l,d=0){const o=this.tt.get(id);if(o){o.vl=kep((o.vl||0)+l,-1.5,1.5);o.vd=kep((o.vd||0)+d,-.9,.9)}}
  ve(w,al,dt,thay){
    this.t+=dt;const t=this.t,K=this.k,M=new T.Matrix4(),N=new T.Matrix4(),Q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),tr=new T.Color(1,1,1),mau=new T.Color(),dat=(m,X,c)=>{m.setColorAt(m.count,c||tr);m.setMatrixAt(m.count++,X)};for(const k of this.tat)for(const n in k)if(k[n]?.isInstancedMesh)k[n].count=0;this.bot.count=0
    for(const s of w.tau){let o=this.tt.get(s.id);if(!o)this.tt.set(s.id,o={T:[],M:new T.Matrix4(),M2:new T.Matrix4(),r:0,p:0,vl:0});const g=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*al,k=s.lop==='ph'?this.kp[s.phe]:s.lop==='tl'?this.kt[s.phe]:s.lop==='tg'?this.kg[s.phe]:s.lop==='pkh'?this.kh[s.phe]:K[s.phe],sb=s.loai==='sb',L=LOAI[s.loai];o.x=s.px+(s.x-s.px)*al;o.z=s.pz+(s.z-s.pz)*al;o.a=g(s.pa,s.a);o.hien=thay(s);const chet=s.hp<=0,u=chet?w.t-s.chim:0,ch=sb?1.7:1
      if(chet&&u>20*ch){o.hien=false;o.het=1}if(!o.hien)continue
      if(s.loai==='tn'){this.veTN(w,s,o,al,dt,dat,mau,chet,u);continue}
      o.v=VE[s.lop];o.cat=o.v?.cat||0;if(s.K.nhip)this.nangNong(w,s,o,dt)
      {const c=sb?[9,2.4]:[15,2.6];o.vl+=(-c[0]*(o.lac||0)-c[1]*o.vl)*dt;o.lac=(o.lac||0)+o.vl*dt;o.vd=(o.vd||0)+(-c[0]*1.3*(o.chui||0)-c[1]*(o.vd||0))*dt;o.chui=(o.chui||0)+o.vd*dt}const ngh=-(s.png+(s.ngh-s.png)*al)*(sb?1.15:1.9);o.r+=(ngh+Math.sin(t*.8+s.id*2)*(sb?.006:.024)-o.r)*Math.min(1,dt*5);{const gt=dt>0?kep((s.v-(o.v0??s.v))/dt,-9,9):0;o.v0=s.v;o.gt=(o.gt||0)+(gt-(o.gt||0))*Math.min(1,dt*2)}o.p=Math.sin(t*.62+s.id)*(sb?.004:.017)-(sb?0:s.v*.0012+o.gt*.011)+(o.chui||0);const gio=(s.gioK||0)*(sb?.4:1);o.r+=(o.lac-(o.lac0||0));o.lac0=o.lac;o.p+=Math.sin(t*2.3+s.id)*gio*.07;let y=Math.sin(t*.7+s.id*1.7)*.18-(s.nuoc||0)*(sb?2.2:.9),r=o.r,p=o.p,p2=p,ta=0,y2
      if(chet){const v=u/ch;if(s.cachChim==='dut'&&!sb){p=p-em(v/8)*.85;p2=p2+em(v/7)*.7;ta=em(v/5)*5;r*=1-em(v/3);y-=Math.max(0,v-5)**1.55*1.05;y2=y-Math.max(0,v-3)*.5}else if(s.cachChim==='lat'){r+=(s.nghC||1)*-em(v/8)*1.95;y-=Math.max(0,v-5.5)**1.5*1.1;p=p2=p-em(v/9)*.12}else{p=p2=p-em(v/10)*(sb?.34:.62);r+=(s.nghC||1)*-em(v/7)*.35;y-=Math.max(0,v-3)**1.5*(sb?1.1:.95)}}
      e.set(p,o.a,r);const f=V(Math.sin(o.a),0,Math.cos(o.a));o.M.compose(V(o.x+f.x*ta,y,o.z+f.z*ta),Q.setFromEuler(e),V(1,1,1));if(p2!==p||ta){e.set(p2,o.a,r);o.M2.compose(V(o.x-f.x*ta,y2??y,o.z-f.z*ta),Q.setFromEuler(e),V(1,1,1))}else o.M2.copy(o.M);o.y=y
      const den=chet?kep(1-u*.5,.3,1):kep(.42+s.hp/L.hp*.9,.45,1);mau.setRGB(den,den*.985,den*.97);if(!chet||u<3*ch)if(Math.abs(s.v)>.6&&this.bot.count<26){const b=kep(Math.abs(s.v)/L.toc*(s.v<0?1.3:1),0,1)*(chet?1-u/3/ch:1);this.bot.setColorAt(this.bot.count,new T.Color(b*.5,b*.55,b*.55));this.bot.setMatrixAt(this.bot.count++,N.compose(V(o.x-f.x*L.L*.03,.32,o.z-f.z*L.L*.03),Q.setFromEuler(e.set(0,o.a+(s.v<0?Math.PI:0),0)),V(sb?17:6.3,1,L.L*1.09)))}
      if(sb){dat(k.sb,o.M,mau);if(k.sbr)dat(k.sbr,N.makeRotationY(t*1.3).setPosition(k.g0).premultiply(o.M),mau);continue}
      dat(k.truoc,o.M,mau);dat(k.sau,o.M2,mau);if(!chet||u<9)s.thap.forEach((q,i)=>{const v=o.v,[x,z]=s.K.thap[i],a=g(q.pa,q.a),X=(o.T[i]||=new T.Matrix4());o.gi||=s.thap.map(()=>0);const phu=i>=(v.phu??9);o.gi[i]*=Math.exp(-dt*5);o.gn||=new Float32Array(s.thap.length*3);const ty=v.an?this.phaoAn(w,o,k,dt,dat,mau):v.thapY[i];X.makeRotationY(v.an?Math.sin(t*.4)*1.7*o.xoay:a).setPosition(x-Math.sin(a)*o.gi[i],ty,z-Math.cos(a)*o.gi[i]).premultiply(z>v.cat?o.M:o.M2);const mt=q.hong?mau.clone().multiplyScalar(.35):mau;if(v.thapC[i]!==1)X.scale(V(v.thapC[i],v.thapC[i],v.thapC[i]));dat(phu?k.thap2:k.thap,X,mt);for(let j=0;j<s.K.nong[i];j++){const h=i*3+j;o.gn[h]*=Math.exp(-dt*3.4);dat(phu?k.nong2:k.nong,N.makeRotationX(q.hong?.13+j*.05:s.K.nhip?-o.nang[i]:-(v.nang||0)-(o.ngoc||0)).scale(W1.set(v.nongC[i],v.nongC[i],v.nongC[i])).setPosition(v.nongX[i][j],v.trucY??.95,(v.trucZ??1.5)-o.gn[h]).premultiply(X),mt);if(v.an&&w.bai?.s===s)this.nonQuet(o,N,t)}})
      if(k.ong)s.ong.forEach((q,i)=>dat(k.ong,N.makeRotationY(g(q.pa,q.a)).scale(W1.setScalar(o.v.ongC)).setPosition(0,o.v.ongY,s.K.ong[i][1]).premultiply(o.M2),mau));if(k.pkSung)this.vePK(w,s,o,k,dt,t,dat,mau);else s.K.pk.forEach(([x,z],i)=>dat(k.pk,N.makeRotationY(s.pk[i].a).setPosition(x,o.v.pkY[i],z).premultiply(z>o.cat?o.M:o.M2),mau));o.v.rada.forEach(([x,y,z,c,q],i)=>dat(k.rada,N.makeRotationY((q??(i?-1.3:2.1))*t+s.id).scale(W1.setScalar(c)).setPosition(x,y,z).premultiply(z>o.cat?o.M:o.M2),mau))}
    // ngư lôi vừa rời ống: bay một đoạn ngắn rồi chúi xuống nước
    for(const q of w.nl)if(q.t>0&&q.bay>0){const u=1-(q.bay-al*.1+.1)/.9,x=q.px+(q.x-q.px)*al,z=q.pz+(q.z-q.pz)*al,k=K[q.phe];if(k.nl.count<24)dat(k.nl,N.compose(V(x,4.6+2.6*u-7.2*u*u,z),Q.setFromEuler(e.set(kep(u*1.05-.25,-.2,.8),q.a,0)),V(1,1,1)))}
    for(const p of w.phao){let o=this.tt.get(p.id);if(!o)this.tt.set(p.id,o={gi:0});const g=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*al,k=K[p.phe],S=2.5;o.x=p.px+(p.x-p.px)*al;o.z=p.pz+(p.z-p.pz)*al;o.y=caoDao(o.x,o.z)+.1;o.a=g(p.pa,p.a);o.hien=thay(p);if(!o.hien)continue;o.gi*=Math.exp(-dt*4);const chet=p.hp<=0,den=chet?.2:kep(.4+p.hp/60*.6,.4,1),P=k.P;mau.setRGB(den,den,den);const ta=g(p.pta,p.ta)
      const h=2,n=V(caoDao(o.x-h,o.z)-caoDao(o.x+h,o.z),2*h,caoDao(o.x,o.z-h)-caoDao(o.x,o.z+h)).normalize(),B=new T.Matrix4().compose(V(o.x,o.y,o.z),new T.Quaternion().setFromUnitVectors(V(0,1,0),n).multiply(Q.setFromEuler(e.set(0,o.a,chet?.2:0))),V(S,S,S));dat(k.pt,B,mau);const X=N.makeRotationY(ta-o.a).setPosition(P.gocT).premultiply(B).clone();if(k.ptt)dat(k.ptt,X,mau);if(k.ptn){const Y=new T.Matrix4().makeRotationX(chet?.12:-p.nang).setPosition(P.gocN.x,P.gocN.y,P.gocN.z-o.gi).premultiply(X);dat(k.ptn,Y,mau);o.mieng=V(0,0,P.dai||2).applyMatrix4(Y)}}
    for(const k of this.tat)for(const n in k)if(k[n]?.isInstancedMesh){k[n].instanceMatrix.needsUpdate=true;if(k[n].instanceColor)k[n].instanceColor.needsUpdate=true}for(const b of this.bong){const s=w.tau[b.id],o=this.tt.get(b.id);b.m.visible=!!o?.hien&&(o.bongA||0)>.02;if(b.m.visible){b.m.position.set(o.x,.3,o.z);b.m.rotation.y=o.a;b.m.scale.set(8.4,1,21);b.m.material.opacity=o.bongA}}this.bot.instanceMatrix.needsUpdate=true;this.bot.instanceColor.needsUpdate=true
  }
  // vùng quét của đài vi ba: hình nón mờ và các vòng lục giác chạy ra xa. Chỉ để nhìn, chưa có luật
  nonQuet(o,M,t){
    const G=this.non||=(()=>{const g=new T.Group(),D=46,R=27,m=c=>({color:c,transparent:true,depthWrite:false,toneMapped:false,fog:false}),k=new T.CylinderGeometry(R,.8,D,6,1,true).rotateX(Math.PI/2).translate(0,0,D/2),p=k.attributes.position,c=new Float32Array(p.count*4).fill(1);for(let i=0;i<p.count;i++)c[i*4+3]=p.getZ(i)>1?.12:1;k.setAttribute('color',new T.BufferAttribute(c,4));g.add(new T.Mesh(k,new T.MeshBasicMaterial({...m(0x7a5cff),vertexColors:true,side:T.DoubleSide,opacity:.34})));const v=new T.BufferGeometry().setFromPoints([0,1,2,3,4,5].map(i=>V(Math.sin(i*Math.PI/3)*R,Math.cos(i*Math.PI/3)*R,D)));for(let i=0;i<5;i++)g.add(new T.LineLoop(v,new T.LineBasicMaterial(m(0x6a3dff))));g.matrixAutoUpdate=false;g.traverse(x=>{x.frustumCulled=false;x.renderOrder=7});this.scene.add(g);return g})()
    G.visible=o.mo>=1&&o.hien;if(!G.visible)return;G.matrix.copy(M);G.matrixWorldNeedsUpdate=true;for(let i=1;i<6;i++){const u=(t*.45+i/5)%1;G.children[i].scale.setScalar(Math.max(.03,u));G.children[i].material.opacity=(1-u)*.9}}
  // đài giấu trong giếng: nắp sáu cánh mở, cột nâng đài lên, lên hết rồi tấm phát mới ngửa ra trời. o.mo: 0 giấu kín, 1 sẵn sàng
  phaoAn(w,o,k,dt,dat,mau){
    const A=o.v.an,dich=w.bai?.mo&&o===this.tt.get(w.bai.s.id)?1:0;o.mo=kep((o.mo||0)+kep(dich-(o.mo||0),-dt/3.2,dt/3.2),0,1);const doan=(a,b)=>em((o.mo-a)/(b-a)),mo=doan(0,.3),len=doan(.2,.75);o.ngoc=doan(.7,1)*A.ngua;o.xoay=doan(.85,1);const y=A.day+(A.dinh-A.day)*len,X=new T.Matrix4()
    for(let i=0;i<6;i++){const a=i*Math.PI/3;dat(k.canh,X.makeRotationX(mo*1.75).premultiply(new T.Matrix4().makeRotationY(a).setPosition(Math.sin(a)*LO.r,LO.y,A.z+Math.cos(a)*LO.r)).premultiply(o.M2),mau)}
    if(y>2)dat(k.cot,X.makeScale(A.c||1,y-1.5,A.c||1).setPosition(0,1.5,A.z).premultiply(o.M2),mau);return y}
  // nòng ngóc theo tầm: mục tiêu càng xa nòng càng cao, đúng hướng quả đạn sẽ rời nòng
  nangNong(w,s,o,dt){const m=typeof s.muc==='number'?w.tau[s.muc]:s.vung,d=m?Math.hypot(m.x-s.x,m.z-s.z):0,a=m?gocBan(d)*(s.K.phang||1):.03;o.nang||=s.thap.map(()=>.03);for(let i=0;i<o.nang.length;i++)o.nang[i]+=((s.thap[i].ng??a)-o.nang[i])*Math.min(1,dt*(s.thap[i].ng===undefined?3:8))}
  // pháo phòng không nòng xoay: rảnh thì tự quét qua lại, có mục tiêu thì bám theo và ngóc nòng; nóng quá thì đỏ nòng và cụp xuống chờ nguội
  vePK(w,s,o,k,dt,t,dat,mau){
    const M=o.pkS||=s.K.pk.map(([x])=>({a:x>0?1.57:-1.57,n:.1,q:0,v:0}));o.P||=[];s.K.pk.forEach(([x,z,kep_],i)=>{const g=s.pk[i],m=M[i],g0=x>0?1.57:-1.57;let a=g0+Math.sin(t*.55+i*1.9+s.id)*1.15,n=.22+Math.sin(t*.8+i)*.14;const ban=g.muc!=null&&!g.qua
      if(ban){a=g.a;const q=typeof g.muc==='string'?w.tl.find(e=>'t'+e.id===g.muc):w.mb[g.muc];if(q)n=Math.atan2(q.y-5,Math.max(8,Math.hypot(q.x-s.x,q.z-s.z)))}else if(s.chanNL!=null){const q=w.nl.find(e=>e.id===s.chanNL);if(q){const h=Math.atan2(q.x-s.x,q.z-s.z)-s.a;if(Math.sin(h)*x>0){a=h;n=-.12}}}if(g.qua){a=m.a;n=-.1}
      const hn=ban&&o.pkH?.[i];if(hn){m.a=hn.a;m.n=hn.n;a=hn.a;n=hn.n} // có dòng đạn thì nòng chỉ đúng hướng dòng đạn
      const l=Math.atan2(Math.sin(a-m.a),Math.cos(a-m.a));m.a+=l*Math.min(1,dt*(ban?16:3));m.n+=(n-m.n)*Math.min(1,dt*(ban?14:3));m.v+=((ban?46:0)-m.v)*Math.min(1,dt*(ban?9:1.6));m.q+=m.v*dt
      const H=z>o.cat?o.M:o.M2,B=new T.Matrix4().makeRotationY(m.a).setPosition(x,o.v.pkY[i],z).premultiply(H);dat(kep_?k.pk2:k.pk,B,mau);const X=(o.P[i]||=new T.Matrix4()).makeRotationX(-m.n).setPosition(0,1.05,0).premultiply(B),nong=g.qua?1:Math.max(0,(g.nong||0)-.55)*1.4;dat(kep_?k.pkSung2:k.pkSung,X,nong>.02?new T.Color(mau.r*(1+nong*1.5),mau.g*(1-nong*.25),mau.b*(1-nong*.5)):mau)})}
  veTN(w,s,o,al,dt,dat,mau,chet,u){
    const k=this.k[s.phe],t=this.t,M=o.M,Q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ');o.sau=(o.sau??s.sau)+(s.sau-(o.sau??s.sau))*Math.min(1,dt*3);const chim=chet?kep(u/7,0,1):0,y=1-o.sau*7.6-chim*14+(1-o.sau)*Math.sin(t*.8+s.id)*.2;o.r+=(Math.sin(t*.9+s.id)*.05*(1-o.sau)-o.r)*Math.min(1,dt*3);e.set((s.lan&&o.sau<.95?.1:!s.lan&&o.sau>.05?-.12:0)-chim*.7,o.a,o.r+chim*.8);M.compose(V(o.x,y,o.z),Q.setFromEuler(e),V(1,1,1));o.M2.copy(M);o.y=chet?-6:0
    const d=kep(.45+s.hp/80*.6,.45,1);mau.setRGB(d,d,d);if(y>-6.5)dat(k.tn,M,mau);const lo=s.lan&&!chet&&(s.tt==='rinh'||s.xoay||s.tt==='di'&&Math.abs(s.v)<4);o.kinh=(o.kinh||0)+((lo||!s.lan&&!chet?1:0)-(o.kinh||0))*Math.min(1,dt*2.2);if(o.kinh>.03&&!chet)dat(k.kinh,new T.Matrix4().makeRotationY(o.a+Math.sin(t*.7+s.id)*1.2).setPosition(o.x+Math.sin(o.a)*2.6,(s.lan?-4.6+o.kinh*3.6:1+y+3.2),o.z+Math.cos(o.a)*2.6),mau)
    o.bongA=kep(o.sau*1.3-.1,0,1)*.74*(1-chim)}
}
