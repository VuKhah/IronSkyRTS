// QUÂN: 48 lính và hơn 30 xe chỉ tốn vài chục lệnh vẽ.
// Lính: lấy nguyên người lính biết ngắm, thay đạn, ra hiệu của bãi thử trước, cho "đóng" từng tư thế rồi ghi lại vị trí xương (nướng).
// Trong trận, mỗi khung hình chỉ trộn hai tư thế đã ghi và gửi xương vào một tấm ảnh dữ liệu cho card đồ họa.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {napGlb,napClip,Linh} from '../tu-chu/linh.js'
import swat from '../tu-chu/nguon/Swat.glb';import ha from '../tu-chu/hoat-anh.json'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),kep=T.MathUtils.clamp
export const DAIXUC=1.7,HAT=.6 // một nhịp xúc dài bao lâu, hất đất ở đoạn nào của nhịp
const VAI=['truong','may','at','yta','sung'],TO=1.42 // lính phóng to hơn xe một chút để nhìn rõ
const mau=(g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
function ongPhong(phe){const L=[],t=(r,l,z,c,r2=r)=>{const g=new T.CylinderGeometry(r,r2,l,8).rotateX(Math.PI/2).translate(0,.06,z);g.deleteAttribute('uv');L.push(mau(g,new T.Color(c)))},b=(w,h,d,x,y,z,c)=>{const g=new T.BoxGeometry(w,h,d).translate(x,y,z);g.deleteAttribute('uv');L.push(mau(g,new T.Color(c)))}
  t(.055,1.15,.25,phe?0x6b4a35:0x4c5638);t(.09,.3,-.38,0x33352c,.06);t(.1,.34,.98,phe?0x8a3b2a:0x59633f,.055);b(.03,.13,.04,0,-.05,.27,0x26282a);b(.05,.08,.12,-.07,.1,.3,0x26282a);return mergeGeometries(L)}
// Gọn lưới: đỉnh gần nhau (vài cm, cùng màu) nhập làm một, tam giác bẹp thì bỏ. Nhìn từ trên cao không thấy khác, card đồ họa nhẹ đi mấy lần.
function gonLuoi(g,nb){const P=g.attributes.position,C=g.attributes.color,I=g.attributes.aSI,Wt=g.attributes.aSW,Nn=g.attributes.normal,m=new Map(),idx=[],p=[],c=[],si=[],sw=[],n=[],dem=[];let y0=1e9,y1=-1e9;for(let i=0;i<P.count;i++)if(I.getX(i)<nb){for(const v of[P.getX(i),P.getY(i),P.getZ(i)]){y0=Math.min(y0,v);y1=Math.max(y1,v)}}const oN=(y1-y0)/1.85*.034;const lay=i=>{const o=I.getX(i)<nb?oN:.03;let mb=0;for(let k=1;k<4;k++)if(Wt.getComponent(i,k)>Wt.getComponent(i,mb))mb=k;const k=[P.getX(i),P.getY(i),P.getZ(i)].map(v=>Math.round(v/o)).join()+'|'+Math.round(C.getX(i)*30)+','+Math.round(C.getY(i)*30)+'|'+(Nn.getY(i)>.5?1:0)+(I.getX(i)<nb?'n':'s');let j=m.get(k);if(j===undefined){j=dem.length;m.set(k,j);dem.push(0);p.push(0,0,0);n.push(0,0,0);c.push(C.getX(i),C.getY(i),C.getZ(i));for(let q=0;q<4;q++){si.push(I.getComponent(i,q));sw.push(Wt.getComponent(i,q))}}dem[j]++;p[j*3]+=P.getX(i);p[j*3+1]+=P.getY(i);p[j*3+2]+=P.getZ(i);n[j*3]+=Nn.getX(i);n[j*3+1]+=Nn.getY(i);n[j*3+2]+=Nn.getZ(i);return j}
  for(let i=0;i<P.count;i+=3){const a=lay(i),b=lay(i+1),d=lay(i+2);if(a!==b&&b!==d&&a!==d)idx.push(a,b,d)}for(let j=0;j<dem.length;j++){for(let q=0;q<3;q++)p[j*3+q]/=dem[j];const L=Math.hypot(n[j*3],n[j*3+1],n[j*3+2])||1;for(let q=0;q<3;q++)n[j*3+q]/=L}
  const r=new T.BufferGeometry();r.setAttribute('position',new T.Float32BufferAttribute(p,3));r.setAttribute('normal',new T.Float32BufferAttribute(n,3));r.setAttribute('color',new T.Float32BufferAttribute(c,3));r.setAttribute('aSI',new T.Float32BufferAttribute(si,4));r.setAttribute('aSW',new T.Float32BufferAttribute(sw,4));r.setIndex(idx);return r}
export async function nuongLinh(){
  const kho={swat:await napGlb(swat),clip:napClip(ha),vl:[],nguoi:[]},tam=new T.Scene(),S=(vai,phe)=>({phe,vai,x:0,z:0,px:0,pz:0,vx:0,vz:0,hx:0,hz:1,nx:0,nz:1,dung:1,ap:0,viec:{k:'nghi',t:0},cu:null,nhin:null,cho:null,giup:1,id:0,cuuBoi:null})
  // --- hình của từng vai: người + ba lô, mũ... gắn cứng vào xương, súng là "xương" cuối cùng ---
  const hinh=[],xeng=()=>{const L=[],b=(w,h,d,x,y,z,c)=>{const g=new T.BoxGeometry(w,h,d).translate(x,y,z);g.deleteAttribute('uv');L.push(mau(g,new T.Color(c)))};b(.055,.055,.95,0,0,.5,0x94703f);b(.2,.05,.05,0,0,.02,0x94703f);b(.27,.03,.36,0,0,1.12,0x8d9498);b(.16,.03,.1,0,0,1.33,0x8d9498);return mergeGeometries(L)};let nb=0;for(const phe of[0,1])for(const vai of VAI){
    const l=new Linh(kho,S(vai==='at'?'sung':vai,phe),tam);let M=null;l.o.traverse(o=>{if(o.isSkinnedMesh)M=o});const B=M.skeleton.bones,L=[];nb=B.length
    const dong=(g,b)=>{g=g.index?g.toNonIndexed():g;for(const k in g.attributes)if(!['position','normal','color'].includes(k))g.deleteAttribute(k);const n=g.attributes.position.count,i=new Float32Array(n*4),w=new Float32Array(n*4);for(let k=0;k<n;k++){i[k*4]=b;w[k*4]=1}g.setAttribute('aSI',new T.BufferAttribute(i,4));g.setAttribute('aSW',new T.BufferAttribute(w,4));return g}
    {const g=M.geometry.toNonIndexed(),n=g.attributes.position.count,h=dong(g.clone(),0),i=h.attributes.aSI.array,w=h.attributes.aSW.array;for(let k=0;k<n;k++)for(let c=0;c<4;c++){i[k*4+c]=g.attributes.skinIndex.getComponent(k,c);w[k*4+c]=g.attributes.skinWeight.getComponent(k,c)}L.push(h)}
    B.forEach((b,i)=>{for(const o of b.children)if(o.isMesh){o.updateMatrix();L.push(dong(o.geometry.clone().applyMatrix4(o.matrix).applyMatrix4(M.skeleton.boneInverses[i].clone().invert()),i))}})
    if(vai==='at')L.push(dong(ongPhong(phe),nb));else l.sung.children.forEach(o=>{o.updateMatrix();const g=o.geometry.clone().applyMatrix4(o.matrix);if(!g.attributes.color)mau(g,o.material.color);L.push(dong(g,nb))});L.push(dong(xeng(),nb+1))
    hinh.push({phe,vai,g:gonLuoi(mergeGeometries(L),nb),nong:l.sung.nong.clone()});l.bo()}
  // --- ghi tư thế ---
  const s=S('sung',0),A=new Linh(kho,s,tam),bn=S('sung',0),Bn=new Linh(kho,bn,tam);let M=null;A.o.traverse(o=>{if(o.isSkinnedMesh)M=o});const sk=M.skeleton,kq=[],clip={},m=new T.Matrix4()
  const tr={t:0,co:false,doe(){return this.co?[1]:[]},luu:[],linh:[s,bn]}
  let mXeng=null;const KHONG=new T.Matrix4().makeScale(0,0,0);const ghiKhung=()=>{A.g.updateMatrixWorld(true);A.sung.updateMatrixWorld(true);for(let i=0;i<=nb+1;i++){if(i<nb)m.multiplyMatrices(sk.bones[i].matrixWorld,sk.boneInverses[i]);else m.copy(i>nb?mXeng||KHONG:A.sung.matrixWorld);const e=m.elements;kq.push(e[0],e[4],e[8],e[12],e[1],e[5],e[9],e[13],e[2],e[6],e[10],e[14])}}
  const quay=(dt,n)=>{for(let i=0;i<n;i++){tr.t+=dt;if(s.cu)s.cu.t+=0;A.ve(1,dt,tr,[A,Bn])}}
  const dat=(o)=>{Object.assign(s,{vx:0,vz:0,dung:1,ap:0,cu:null,nhin:null,viec:{k:'nap',t:0,pha:'cui'}},o)}
  const ghi=(ten,o,{dai=1,n=1,lap=false,co=true,am=40,theoT=false,cuT=false}={})=>{tr.co=co;dat(o);const off=kq.length/((nb+2)*12);if(theoT||cuT){const v=s.viec,c=s.cu;s.viec={k:'nap',t:0,pha:'cui'};s.cu=null;quay(1/30,25);s.viec=v;s.cu=c}else quay(1/30,am)
    for(let i=0;i<n;i++){const buoc=dai/n,q=Math.max(1,Math.round(buoc*30));if(i||theoT||cuT)for(let k=0;k<q;k++){if(theoT)s.viec.t+=buoc/q;if(cuT)s.cu.t+=buoc/q;quay(buoc/q,1)}ghiKhung()}clip[ten]={off,n,dai,lap}}
  const D=k=>kho.clip[k].duration,nap=(pha,o={})=>({viec:{k:'nap',t:1,pha,m:{x:0,z:20}},...o})
  ghi('canh',nap('cui'),{co:false,n:12,dai:4.2,lap:true});ghi('quycanh',nap('cui',{dung:0}),{co:false,n:10,dai:4,lap:true})
  ghi('ngamdung',nap('ban'),{n:1});ghi('ngamquy',nap('ban',{dung:0}),{n:1});ghi('ngamnua',nap('ban',{dung:.6}),{n:1});ghi('cui',nap('cui',{dung:0}),{n:4,dai:3,lap:true});ghi('ghim',nap('cui',{dung:0,ap:1}),{n:4,dai:1.2,lap:true})
  const di=(kieu,v)=>({viec:{k:'di',t:1,kieu,p:[]},vz:v});ghi('chay',di('chay',4.9),{n:16,dai:D('Sprint_Loop')/(4.9/5.4),lap:true});ghi('di',di('di',1.7),{n:14,dai:D('Walk_Loop')/(1.7/1.45),lap:true});ghi('khom',di('khom',1.7),{n:14,dai:D('Crouch_Fwd_Loop')/(1.7/1.35),lap:true})
  ghi('thay',{dung:0,viec:{k:'thay',t:0,dai:1.9}},{n:16,dai:1.9,theoT:true});ghi('nem',{viec:{k:'nem',t:0,loai:'khoi'}},{n:14,dai:1.25,theoT:true});ghi('lan',{dung:0,viec:{k:'lan',t:0}},{n:18,dai:1.9,theoT:true})
  ghi('nga',{viec:{k:'chet',t:0}},{n:18,dai:2.1,theoT:true});ghi('day',{viec:{k:'day',t:0}},{n:14,dai:1.5,theoT:true})
  s.viec={k:'guc',t:0};for(let i=0;i<70;i++){s.viec.t+=1/30;quay(1/30,1)}ghi('nam',{viec:{k:'guc',t:3}},{n:12,dai:3.6,lap:true})
  bn.viec={k:'guc',t:4};bn.z=bn.pz=1.1;bn.hz=1;for(let i=0;i<60;i++)Bn.ve(1,1/30,tr,[A,Bn]);ghi('keo',{viec:{k:'keo',t:3},vz:-1.5,hz:1},{n:12,dai:D('Crouch_Fwd_Loop')/(1.5/1.35),lap:true});ghi('bang',{viec:{k:'bang',t:0}},{n:14,dai:4.6,lap:true,theoT:true})
  ghi('chi',nap('cui',{dung:.8,cu:{k:'chi',t:0,x:0,z:20}}),{n:10,dai:1.25,cuT:true});ghi('tien',nap('cui',{dung:.8,cu:{k:'tien',t:0,x:0,z:20}}),{n:14,dai:1.5,cuT:true})
  // --- xúc đất: quỹ đạo cái xẻng (đầu cán, mũi xẻng) đặt trước, thân gập theo, hai tay bám cán bằng IK ---
  {const KX=[[0,-.15,1.12,.25,-.05,.22,.85,.55],[.17,-.1,.92,.34,0,-.16,.72,.95],[.34,-.08,.7,.02,.02,-.1,.86,.85],[.5,-.15,.66,-.06,.05,.42,.95,.6],[.63,-.16,.92,.2,.12,1.02,1.2,.22],[.76,-.14,1.05,.24,.06,.72,1.1,.3],[1,-.15,1.12,.25,-.05,.22,.85,.55]],n=20,clipCu=A.clip,off=kq.length/((nb+2)*12)
   const lay=u=>{let i=0;while(i<KX.length-2&&KX[i+1][0]<=u)i++;const a=KX[i],b=KX[i+1],k=T.MathUtils.smoothstep((u-a[0])/(b[0]-a[0]),0,1);return a.map((v,j)=>v+(b[j]-v)*k)}
   tr.co=false;dat({dung:.45,viec:{k:'bang',t:2},giup:null});const giupCu=s.giup;A.clip=()=>[{Idle_Loop:.4,Crouch_Idle_Loop:.6},{}];quay(1/30,60)
   for(let i=0;i<n;i++){const q=lay(i/n);s.nhin={x:.02,z:.9,het:1e9};quay(1/30,3);A.g.updateMatrixWorld(true);A.huong(['Abdomen','Torso','Chest'],A.truoc('Chest'),V(0,-Math.sin(q[7]),Math.cos(q[7])),1);const H=V(q[1],q[2],q[3]),z=V(q[4],q[5],q[6]).sub(H).normalize(),x=V(1,0,0).addScaledVector(z,-z.x).normalize(),y=z.clone().cross(x);mXeng=new T.Matrix4().makeBasis(x,y,z).setPosition(H)
     const tay=k=>H.clone().addScaledVector(z,k);A.ik('R',tay(.04),V(-.8,-.2,-.5),1,V(.6,-.5,.3).normalize(),z.clone().negate());A.ik('L',tay(.58),V(.9,-.3,-.2),1,V(-.7,-.2,.4).normalize(),V(0,1,0));ghiKhung()}
   mXeng=null;A.clip=clipCu;s.nhin=null;s.giup=giupCu;clip.dao={off,n,dai:DAIXUC,lap:true}}
  A.bo();Bn.bo();return{hinh,nb:nb+2,X:new Float32Array(kq),clip}
}
