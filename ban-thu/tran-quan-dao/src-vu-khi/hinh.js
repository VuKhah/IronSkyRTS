// MÔ HÌNH CHO TRƯỜNG BẮN: súng (mượn mô hình thật của tàu và xe), viên đạn, mục tiêu. Mặt trước luôn là +Z.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {to,hop,tru,ong,khoi,cau} from '../src-tran-bien/khoi-dung.js'
import {dungTG,VETG} from '../src-tran-bien/thiet-giap.js'
import {dungPH,VEPH} from '../src-tran-bien/phao-ham.js'
import {nuongXe} from '../src-tran-dau/xe.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),L=o=>!o.flat().length?null:mergeGeometries(o.flat().map(g=>{g=g.index?g.toNonIndexed():g;for(const a in g.attributes)if(!['position','normal','color'].includes(a))g.deleteAttribute(a);return g}))
export const VL=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.16,side:2})
const khoiVe=g=>{const m=new T.Mesh(g,VL);m.castShadow=true;return m}
const S=0x8d9ba1,TO=0x3a4449,THEP=0x23292c,DONG=0xb0843c,GO=0x6d4e30,XANH=new T.Color(0x2f78c8),DO=new T.Color(0xc8402a)
let _tg,_ph;const nho={},TG=()=>_tg||=dungTG(0x93a1a8,0x47535a,XANH),PH=f=>nho['ph'+f]||=dungPH(f?0x9c9388:0x8d999f,f?0x5a5249:0x4a565e,f?DO:XANH)
const CO_XE=1.3 // xe trong Trận Cầu Đá cũng phóng cỡ này
const PHU={rocket:{thap:/^Mâm xoay/,nong:/^Cụm/},skyguard:{thap:/^Mâm xoay/,nong:/^Giá phóng/,rada:/^Radar dò tìm/}}
const xe=(id,p='lam',phu)=>nho[id+p]||=nuongXe(id,p,phu)
// ---- súng: trả về {g, mieng:[Object3D], quay(a,n), giat(k)} ----
function rap(than,thap,yT,nongs,o={}){ // nongs: [[hình, x, y, z, xa miệng]]
  const g=new T.Group(),q=new T.Group(),mieng=[],N=[];if(than)g.add(khoiVe(than));q.position.set(o.xT||0,yT,o.zT||0);g.add(q);if(thap)q.add(khoiVe(thap))
  for(const[h,x,y,z,d,c]of nongs){const n=new T.Group(),t=new T.Group();n.position.set(x,y,z);n.rotation.order='YXZ';q.add(n);n.add(t);if(h){const m=khoiVe(h);if(c)m.scale.z=c;t.add(m)}const e=new T.Object3D();e.position.z=d;n.add(e);mieng.push(e);N.push([n,t])}
  return{g,mieng,quay(a,n){q.rotation.y=o.dung?0:a;for(const[x]of N)x.rotation.x=o.dung?0:-n},giat(k){for(const[,t]of N)t.position.z=-k*(o.giat??.5)}}
}
const be=(r,h,c=TO)=>[tru(r*.92,r,h,0,h/2,0,c,16),tru(r*.96,r*.96,.08,0,h+.02,0,S,16)]
const gia=()=>[hop(1.5,.14,2.2,0,.07,0,TO),khoi(.5,.7,.24,.3,1,0,.14,-.1,S)] // giá thử cho vũ khí cầm tay
let ANH=0;const tau_=(r,h)=>ANH?[]:[tru(r,r*1.06,h,0,h/2-.6,0,0x55626a,24),tru(r*.98,r*.98,.12,0,h-.55,0,0x47535a,24)] // bệ nổi thay cho boong tàu
const TAY={
  st:()=>[[ong(.035,.62,0,.02,.62,THEP),hop(.075,.13,.6,0,0,.36,0x3b4236),hop(.06,.12,.42,0,-.05,-.2,GO),hop(.05,.24,.1,0,-.17,.3,THEP,.25),hop(.045,.16,.07,0,-.14,.05,GO,-.3),hop(.03,.05,.16,0,.1,.3,THEP)],1.25],
  smb:()=>[[ong(.045,.85,0,.02,.7,THEP),hop(.12,.17,.72,0,0,.36,0x3b4236),hop(.07,.14,.44,0,-.04,-.22,THEP),hop(.2,.2,.24,.13,-.12,.35,0x4c5440),ong(.018,.5,.1,-.36,1.15,THEP,-.9),ong(.018,.5,-.1,-.36,1.15,THEP,-.9)],1.6],
  vv:()=>[[ong(.085,1.5,0,0,-.55,0x4c5440),ong(.13,.28,0,0,-.75,THEP),hop(.05,.22,.08,0,-.17,.2,GO),hop(.05,.18,.07,0,-.15,.5,GO),hop(.04,.14,.1,.1,.12,.35,THEP),to(new T.ConeGeometry(.12,.42,10).rotateX(Math.PI/2).translate(0,0,1.18),0x5a6a3a)],1.2],
  ld:()=>[[cau(.16,0,0,0,0x4a5a38),tru(.05,.06,.12,0,.18,0,S,8),hop(.03,.2,.07,.07,.12,0,S,0,0,-.3)],.2],
}
export function dungSung(s,anh){
  const h=s.hinh;ANH=anh
  if(TAY[h]){const[g,d]=TAY[h](),k=1.9;const r=rap(anh?null:L(gia()),null,1.35,[[L(g).scale(k,k,k),0,0,0,d*k]],{giat:.12});return r}
  if(h==='sm')return rap(L([be(.9,.5),khoi(.5,.6,.3,.4,.7,0,.5,0,S)]),null,1.35,[[L([ong(.06,1.5,0,0,.55,THEP),ong(.1,.7,0,0,.5,TO),hop(.24,.28,1.1,0,0,0,TO),hop(.36,.32,.42,.32,-.02,.05,0x4c5440),hop(.9,.62,.06,0,.12,.42,S,-.15)]),0,0,0,2.1]],{giat:.15})
  if(h==='pn')return rap(L([be(2.1,.7),hop(5.2,.3,5.2,0,.15,0,0x4d5a50)]),L([khoi(3,4,2.3,2.8,1.5,0,0,-.4,0x66756a,-.2),hop(2.1,.12,1.8,0,1.55,-.6,XANH),tru(.4,.45,.3,.6,1.7,-.4,TO,10)]),.72,[[L([ong(.24,5.4,0,0,0,TO),ong(.34,1.5,0,0,0,0x66756a),ong(.3,.42,0,0,3,0x66756a),hop(.78,.42,.7,0,0,5.3,THEP)]),0,.8,1.4,5.8]],{giat:.9})
  if(h==='ct')return rap(L([be(1,.6),khoi(.7,.7,.5,.5,.6,0,.6,0,S)]),null,1.55,[-1,1].map(f=>[L([hop(.5,.52,2.2,0,0,.1,0x66756a),hop(.52,.1,.4,0,.2,.5,XANH),ong(.18,.06,0,0,1.2,THEP)]),f*.42,.05,0,1.3]),{giat:.1})
  if(h==='xoay'||h==='kep'){const q=TG(),k=h==='kep';return rap(L([tau_(4,2.4)]),k?q.pk2:q.pk,1.9,[[k?q.pkSung2:q.pkSung,0,1.05,0,2.3]],{giat:.08})}
  if(h==='chinh'||h==='phu'){const q=TG(),p=h==='phu',i=p?3:0;return rap(L([tau_(p?4.6:8,2.6)]),p?q.thap2:q.thap,2.2,VETG.nongX[i].map(x=>[p?q.nong2:q.nong,x,1.1,1.5,VETG.nongDai,1]),{giat:p?.7:1.5})}
  if(h==='ham'){const q=PH(0);return rap(L([tau_(5,2.6)]),q.thap,2.2,VEPH.nongX[0].map(x=>[q.nong,x,1.1,1.5,VEPH.nongDai,1]),{giat:.9})}
  if(h==='gian')return rap(L([tau_(4.4,2.4),tru(1,1.3,1.2,0,2.3,0,S,12)]),null,3.6,[-1,0,1].map(f=>[L([hop(1,1,3.6,0,0,.2,S),hop(.8,.8,.08,0,0,2.02,DONG),hop(1.02,.3,.4,0,.36,.9,XANH)]),f*1.08,0,0,2.2]),{giat:0})
  if(h==='vls'||h==='vls1'){const mot=h==='vls1',nx=mot?1:2,nz=mot?1:5,cx=mot?2.4:1.3,P=[];const G=[tau_(mot?4.2:5.6,2.6),khoi(nx*cx+1,nz*cx+1,nx*cx+.6,nz*cx+.6,.5,0,2.1,0,S)];for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=(i-(nx-1)/2)*cx,z=(j-(nz-1)/2)*cx;P.push([null,x,.7,z,0]);G.push(hop(cx*.84,.12,cx*.84,x,2.64,z,TO),hop(cx*.74,.1,.12,x,2.72,z,DONG))}return rap(L(G),null,2,P,{dung:1})}
  if(h==='khay')return rap(L([tau_(6,2.6)]),L([khoi(5,4.4,4.2,3.8,.9,0,0,0,TO)]),2.2,[-1,1].map(f=>[L([hop(1.9,1.8,6.6,0,0,.4,DONG),hop(1.6,1.5,.1,0,0,3.75,0x6d4a24),hop(1.94,.3,.5,0,.76,1.6,S),hop(1.94,.3,.5,0,.76,-1.4,S)]),f*1.15,1.9,0,3.9]),{giat:0})
  if(h==='loi'){const q=PH(0);return rap(L([tau_(4.6,2.2)]),q.ong,1.7,[-1,0,1].map(i=>[null,i*.92,.82,0,3.6]),{giat:0})}
  if(h==='viba')return rap(L([tau_(4.6,2.6),tru(1.5,1.8,1.4,0,2.8,0,S,6)]),null,4.6,[[L([tru(1.9,1.7,.5,0,0,0,TO,6).applyMatrix4(new T.Matrix4().makeRotationX(Math.PI/2)),...[0,1,2,3,4,5].map(i=>tru(.5,.5,.16,Math.sin(i*1.047)*1.05,.33,Math.cos(i*1.047)*1.05,0x9a6bd8,6).applyMatrix4(new T.Matrix4().makeRotationX(Math.PI/2))),tru(.5,.5,.16,0,.33,0,0xb58cf0,6).applyMatrix4(new T.Matrix4().makeRotationX(Math.PI/2))]),0,0,.2,.6]],{giat:0})
  // xe và máy bay có sẵn
  const m=xe(h,'lam',PHU[h]);if(s.bay){const g=new T.Group(),k=1.5,b=khoiVe(m.than);b.scale.setScalar(k);g.add(b);const e=[-1,1].map(f=>{const o=new T.Object3D();o.position.set(f*(s.id==='sb'?.5:1.9),-.3,s.id==='sb'?4.4:1.4);g.add(o);return o});return{g,mieng:e,quay(){},giat(){}}}
  const r=rap(m.than,m.thap,m.gocT.y,[[m.nong,m.gocN.x,m.gocN.y,m.gocN.z,m.dai||3]],{xT:m.gocT.x,zT:m.gocT.z,giat:h==='rocket'?.1:.6});r.g.scale.setScalar(CO_XE);return r
}
// ---- viên đạn, dài khoảng 1 đến 3 đơn vị, mũi +Z ----
const non=(r,l,z,c,n=12)=>to(new T.ConeGeometry(r,l,n).rotateX(Math.PI/2).translate(0,0,z+l/2),c),canh=(w,h,d,z,c)=>[hop(w,h,d,0,0,z,c),hop(h,w,d,0,0,z,c)]
const mui=(r,l,z,c)=>to(new T.LatheGeometry([0,.25,.5,.72,.88,1].map(u=>new T.Vector2(Math.max(.001,r*Math.sqrt(1-u**1.7)),u*l)),14).rotateX(Math.PI/2).translate(0,0,z),c)
const VIEN={
  vien:()=>[ong(.2,1.1,0,0,-.9,0xc39a4a),ong(.23,.1,0,0,-.95,0x8f6d2e),mui(.17,.75,.2,0xb8683a)],
  dan:()=>[ong(.34,1.3,0,0,-.95,0x4c5a48),ong(.365,.14,0,0,-.75,0xc08a3c),ong(.35,.12,0,0,.15,0xd9b13c),mui(.34,1.05,.35,0x4c5a48),ong(.1,.12,0,0,1.3,S)],
  muiten:()=>[ong(.09,2.6,0,0,-1.2,0xaeb6b8),non(.09,.5,1.4,0xd9dee0),...canh(.62,.04,.5,-1,0x8a9498),ong(.24,.5,0,0,-.1,0x55606a),ong(.27,.1,0,0,.05,0xc08a3c)],
  luudan:()=>TAY.ld()[0],
  phong:()=>[ong(.11,1.3,0,0,-1.1,0x6b7355),ong(.26,.45,0,0,.15,0x5a6a3a),non(.26,.55,.6,0x5a6a3a),non(.26,.3,-.12,0x5a6a3a),...canh(.7,.03,.3,-1,THEP)],
  rocket:()=>[ong(.17,2.3,0,0,-1.3,0xd6d2c2),non(.17,.55,1,0xb23a26),ong(.18,.12,0,0,.6,0xd9b13c),...canh(.72,.04,.4,-1.1,0x6b6b66)],
  tenlua:()=>[ong(.15,2,0,0,-1.1,0xe9e4d6),non(.15,.5,.9,0x8c2f20),...canh(.78,.04,.4,-.95,0x6b6b66),...canh(.5,.03,.24,.45,0x6b6b66)],
  lon:()=>[ong(.27,2.6,0,0,-1.4,0xdedbd0),mui(.27,.7,1.2,0xb23a26),hop(1.9,.05,.6,0,0,-.1,0x7c8488),...canh(1.05,.05,.4,-1.2,0x7c8488),hop(.26,.2,.9,0,-.32,-.5,0x9aa2a4),ong(.28,.12,0,0,.75,0xd9b13c)],
  nguloi:()=>[ong(.26,3,0,0,-1.6,0x5d666a),cau(.26,0,0,1.4,0xc8402a),non(.26,.5,-2.1,0x3a4144).applyMatrix4(new T.Matrix4().makeTranslation(0,0,0)),...canh(.8,.05,.35,-1.75,0x8a7a3a),ong(.27,.1,0,0,.9,0xd9b13c)],
  bom:()=>[ong(.36,1.1,0,0,-.55,0x3d4436),mui(.36,.7,.55,0x3d4436),non(.36,.8,-1.35,0x2c3129),...canh(.95,.05,.42,-1.15,0x59604c),ong(.37,.1,0,0,.3,0xc9a63c)],
  song:()=>[0,1,2].map(i=>to(new T.TorusGeometry(.45+i*.42,.05,6,24).translate(0,0,-.8+i*.8),[0xd8bcff,0xb58cf0,0x8a5fd0][i])),
}
export const dungDan=d=>khoiVe(nho['d'+d.hinh]||=L(VIEN[d.hinh]()))
// ---- mục tiêu ----
export function dungBia(k){
  const g=new T.Group(),v=(m,x=0,y=0,z=0,a=0)=>{const o=khoiVe(m);o.position.set(x,y,z);o.rotation.y=a;g.add(o);return o},xe_=id=>{const m=xe(id,'do',PHU[id]);v(m.than);if(m.thap){const t=v(m.thap,m.gocT.x,m.gocT.y,m.gocT.z);if(m.nong){const n=khoiVe(m.nong);n.position.copy(m.gocN);t.add(n)}}if(m.rada&&m.gocR){const r=khoiVe(m.rada);r.position.copy(m.gocT).add(m.gocR);g.add(r)}}
  if(k==='tang'){xe_('titan');g.rotation.y=-Math.PI*.62}
  else if(k==='xenhe')for(const[x,z]of[[0,0],[-7,5],[6,7]]){const o=dungBia('_nhe');o.position.set(x,0,z);g.add(o)}
  else if(k==='_nhe'){xe_('lynx');g.rotation.y=-Math.PI*.6}
  else if(k==='radar'){xe_('skyguard');g.rotation.y=-Math.PI*.6}
  else if(k==='linh')for(const[x,z,c]of[[0,0,1],[-1.6,1.4,.7],[1.7,1.1,1],[-.4,2.8,.7],[2.6,3.2,1]])v(L([hop(.46,.62*c,.3,0,.72*c+.3,0,0x8a5a44),cau(.17,0,1.2*c+.3,0,0x6b4a3a),hop(.17,.7*c,.2,.12,.34*c,0,0x4f3d33),hop(.17,.7*c,.2,-.12,.34*c,0,0x4f3d33),ong(.04,.8,.1,.85*c+.2,.1,THEP)]).scale(1.35,1.35,1.35),x,0,z,Math.PI)
  else if(k==='congsu')v(L([khoi(11,8,8.6,6,3,0,0,0,0x7d7566),khoi(8,5.6,7,4.8,1.2,0,3,0,0x6a6355),hop(5.6,.6,.3,0,2,-3.6,0x15181a),...[-6,-3,0,3,6].map(x=>cau(1,x,.4,-5,0x8d7f60))]))
  else if(k==='maybay'){const o=v(xe('falcon','do').than);o.scale.setScalar(1.7)}
  else if(k==='tau'){const q=PH(1);v(q.truoc);v(q.sau);[[0,14.6,VEPH.thapY[0],0],[0,9.3,VEPH.thapY[1],1],[0,-17.4,VEPH.thapY[2],2]].forEach(([x,z,y,i])=>{const t=v(q.thap,x,y,z,i===2?Math.PI:0);for(const nx of VEPH.nongX[i]){const n=khoiVe(q.nong);n.position.set(nx,1.1,1.5);t.add(n)}});g.rotation.y=Math.PI}
  if(['tang','_nhe','radar'].includes(k))g.scale.setScalar(CO_XE);return g
}
