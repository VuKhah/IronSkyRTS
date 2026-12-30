// TÀU VÀ PHÁO ĐẢO. Khu trục dựng mới bằng code cho dễ nhận từ xa: thân thon mũi loe, ba tháp pháo, hai bệ ngư lôi xoay được.
// Thân chia sẵn hai nửa để khi trúng ngư lôi thì gãy đôi thật. Tàu sân bay mượn mô hình đã duyệt của bản cũ (chỉ đọc).
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {buildCarrier} from '../../../src/render/models/units/carrier.ts'
import {nuongXe} from '../tran-dau/xe.js'
import {to,hop,tru,ong,khoi} from './khoi-dung.js'
import {dungPH,VEPH} from './phao-ham.js'
import {dungTL,VETL} from './tau-ten-lua.js'
import {dungTG,VETG} from './thiet-giap.js'
import {dungPKH,VEPKH,LO} from './phong-khong-ham.js'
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
export function dungKT(f){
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
export function dungTN(f){
  const n=new T.Color(f?0x5a4c42:0x3f4d55),t=n.clone().multiplyScalar(.6),ph=MAUP[f],L=o=>mergeGeometries(o.map(g=>g.index?g.toNonIndexed():g)),P=[[0,-17],[.55,-16],[1.35,-12],[2.1,-6],[2.4,1],[2.35,8],[1.9,13],[1.15,15.8],[0,17]].map(([r,z])=>new T.Vector2(r,z)),than=to(new T.LatheGeometry(P,16).rotateX(Math.PI/2).scale(1,.92,1),n)
  return{than:L([than,hop(1.5,.3,22,0,2.05,.5,t),khoi(1.9,6.4,1.5,5.2,3.1,0,1.9,2.4,n,-.2),hop(1.56,.5,5.2,0,4.3,2.2,ph),hop(5.6,.2,1.5,0,3.7,3.2,t),hop(7.4,.24,1.7,0,0,-14.2,t),hop(.26,4.6,1.9,0,.6,-14.6,t),hop(1.1,.08,3,0,2.24,10.5,ph),tru(.5,.62,.3,0,0,-17.2,0x8a7a3a,8)]),kinh:L([tru(.13,.16,5,0,2.4,0,0x2a3134,7),hop(.42,.62,.5,0,4.9,.08,0x2a3134),hop(.3,.26,.06,0,4.95,.36,0x9fd6e8)])}
}
// ngư lôi lúc còn trên không: thân dài, đầu đạn màu phe, chân vịt
export const dungNL=f=>mergeGeometries([to(new T.CylinderGeometry(.5,.5,5.4,10).rotateX(Math.PI/2),0x5d666a),to(new T.SphereGeometry(.5,10,6).scale(1,1,1.7).translate(0,0,2.7),MAUP[f]),to(new T.ConeGeometry(.5,1.2,10).rotateX(-Math.PI/2).translate(0,0,-3.2),0x3a4144),hop(1.7,.1,.7,0,0,-3.2,0x8a7a3a),hop(.1,1.7,.7,0,0,-3.2,0x8a7a3a)].map(g=>g.index?g.toNonIndexed():g))
export function nuongSB(f){
  const rig=buildCarrier(f?'do':'lam'),R=rig.root;for(let i=0;i<4;i++)rig.update(.05,i*.05,new Set());R.updateMatrixWorld(true);const L=[],Q=[];let goc=null;R.traverse(o=>{if(/^Radar quay/.test(o.userData.part||'')&&!goc)goc=o});const g0=goc?V().setFromMatrixPosition(goc.matrixWorld):V(),bo=/^(Mặt biển|Máy bay đậu|Valkyrie đậu|Máy bay trên máy phóng|Tấm chắn)|[Vv]ệt nước|[Bb]ọt|[Ss]óng/
  R.traverse(m=>{if(!m.isMesh)return;let r=false;for(let p=m;p;p=p.parent){if(!p.visible||bo.test(p.userData.part||''))return;if(p===goc)r=true}const v=m.material;if(v.transparent&&v.opacity<.5)return
    let g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrixWorld);for(const a in g.attributes)if(a!=='position'&&a!=='normal')g.deleteAttribute(a);g.computeBoundingBox();if(g.boundingBox.min.z<-62)return;if(m.matrixWorld.determinant()<0)for(const a of['position','normal']){const A=g.attributes[a].array;for(let i=0;i<A.length;i+=9)for(let c=0;c<3;c++){const t=A[i+3+c];A[i+3+c]=A[i+6+c];A[i+6+c]=t}}
    const n=g.attributes.position.count,c=(v.color||new T.Color(0x888888)).clone(),h={};c.getHSL(h,T.SRGBColorSpace);if(h.s<.28&&h.l<.8)c.lerp(new T.Color(h.l>.32?THANM[f]:BOONGM[f]).multiplyScalar(.55+h.l),.62);const C=new Float32Array(n*3);for(let i=0;i<n;i++)C.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new T.BufferAttribute(C,3));if(r)g.translate(-g0.x,-g0.y,-g0.z);(r?Q:L).push(g)})
  // cờ hiệu màu phe to ở đuôi boong, nhìn từ trên xuống biết ngay tàu ai
  L.push(hop(9,.06,5,2.2,7.09,-46.2,MAUP[f]),hop(7,.07,.7,2.2,7.1,-46.2,0xe8e4d6),hop(.7,.07,4,2.2,7.1,-46.2,0xe8e4d6));return{than:mergeGeometries(L),rada:Q.length?mergeGeometries(Q):null,g0}
}
// phần vẽ riêng của từng khung tàu: chỗ gãy đôi, độ cao từng tháp, khoảng cách nòng...
export const VE={ph:VEPH,tl:VETL,tg:VETG,pkh:VEPKH,kt:{cat:0,thapY:[4.05,4.9,3.1],thapC:[1,1,1],nongX:[[-.98,0,.98],[-.98,0,.98],[-.98,0,.98]],nongC:[1,1,1],nongDai:6.5,ongY:3.2,ongC:1,pkY:[4.35,4.35,4.8],rada:[[0,13.9,2.6,1]],khoi:[0,8.8,-1.2]}}
export {dungPH,dungTL,dungTG,dungPKH}
