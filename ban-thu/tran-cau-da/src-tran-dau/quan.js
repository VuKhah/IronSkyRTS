// QUÂN: 48 lính và hơn 30 xe chỉ tốn vài chục lệnh vẽ.
// Lính: lấy nguyên người lính biết ngắm, thay đạn, ra hiệu của bãi thử trước, cho "đóng" từng tư thế rồi ghi lại vị trí xương (nướng).
// Trong trận, mỗi khung hình chỉ trộn hai tư thế đã ghi và gửi xương vào một tấm ảnh dữ liệu cho card đồ họa.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {napGlb,napClip,Linh} from '../src-tu-chu/linh.js'
import swat from '../src-tu-chu/nguon/Swat.glb';import ha from '../src-tu-chu/hoat-anh.json'
import {nuongXe} from './xe.js'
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
const CH=`attribute vec4 aSI;attribute vec4 aSW;attribute float aHang;uniform highp sampler2D uX;
mat4 layX(float i){int k=int(i+.5)*3,h=int(aHang+.5);vec4 a=texelFetch(uX,ivec2(k,h),0),b=texelFetch(uX,ivec2(k+1,h),0),c=texelFetch(uX,ivec2(k+2,h),0);return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
mat4 xuongX(){mat4 m=layX(aSI.x)*aSW.x;if(aSW.y>0.)m+=layX(aSI.y)*aSW.y;if(aSW.z>0.)m+=layX(aSI.z)*aSW.z;if(aSW.w>0.)m+=layX(aSI.w)*aSW.w;return m;}\n`
export class DamLinh{
  constructor(scene,N,toiDa=140){
    this.N=N;this.toiDa=toiDa;const w=N.nb*3;this.du=new Float32Array(w*toiDa*4);this.tex=new T.DataTexture(this.du,w,toiDa,T.RGBAFormat,T.FloatType);this.tex.needsUpdate=true
    const cay=(m,chuan)=>{m.onBeforeCompile=s=>{s.uniforms.uX={value:this.tex};s.vertexShader=CH+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=mat3(xuongX())*normal;').replace('#include <begin_vertex>','vec3 transformed=(xuongX()*vec4(position,1.)).xyz;')};m.customProgramCacheKey=()=>'linh'+chuan;return m}
    const vl=cay(new T.MeshStandardMaterial({vertexColors:true,roughness:.85}),1),bong=cay(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),2)
    this.nhom=N.hinh.map(h=>{const g=new T.InstancedBufferGeometry();for(const k in h.g.attributes)g.setAttribute(k,h.g.attributes[k]);g.setIndex(h.g.index);const a=new T.InstancedBufferAttribute(new Float32Array(toiDa),1);a.setUsage(T.DynamicDrawUsage);g.setAttribute('aHang',a);g.instanceCount=0;const m=new T.Mesh(g,vl);m.customDepthMaterial=bong;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return{...h,m,g,a}})
    this.tt=new Map();this.hang=0
  }
  clipCua(s,co){ // trạng thái của bộ não → tư thế
    const v=s.viec;if(v.k==='chet')return['nga',v.t];if(v.k==='guc')return v.t<2?['nga',v.t]:['nam',v.t];if(v.k==='day')return['day',v.t];if(v.k==='lan')return['lan',v.t];if(v.k==='nem')return['nem',v.t]
    if(v.k==='keo')return['keo',v.t];if(v.k==='bang')return['bang',v.t];if(v.k==='dao')return[v.kieu==='xep'?'bang':'dao',null,0];if(v.k==='di')return v.t<0?['quycanh',v.t+9]:s.v<2?['khom',null,1.7]:s.v<3.2?['di',null,1.7]:['chay',null,4.9]
    if(s.cu&&s.cu.t<1.5&&v.pha!=='ban')return[s.cu.k==='chi'?'chi':'tien',s.cu.t];if(v.k==='nap'){if(v.pha==='ban')return[s.dung>.8?'ngamdung':s.dung>.45?'ngamnua':'ngamquy',0];if(v.pha==='thay')return['thay',v.t];return co?[s.ap>.5?'ghim':'cui',null,0]:[s.id%3?'quycanh':'canh',null,0]}
    return[co?'ngamdung':'canh',null,0]
  }
  ve(ds,al,dt,w,thay){
    const{X,clip,nb}=this.N,B=nb*12,D=this.du;for(const n of this.nhom)n.dem=0;let h=0
    for(const s of ds){if(h>=this.toiDa)break;let o=this.tt.get(s.id);if(!o)this.tt.set(s.id,o={k:null,t:0,k0:null,t0:0,b:1,a:s.a,giat:0,x:s.x,z:s.z,th:0})
      if(s.hp<=0&&(o.th+=dt)>45)continue;const co=(s.td.dich||[]).length>0,[k,tt,vc]=this.clipCua(s,co);if(k!==o.k){if(o.k&&!(o.k==='nga'&&k==='nam')){o.k0=o.k;o.t0=o.t;o.b=0}o.k=k;o.t=tt??Math.random()*3}const c=clip[k];if(tt!=null)o.t=tt+al*.1;else o.t+=dt*(vc?kep(s.v*(1/TO)/vc,.5,1.5):1);o.b=Math.min(1,o.b+dt*(k==='nga'||k==='lan'||k==='nem'?9:5.5))
      let x=s.px+(s.x-s.px)*al,z=s.pz+(s.z-s.pz)*al;let lx=0,lz=0;if(s.cho&&!s.cho.thap&&s.viec.k==='nap'&&s.viec.pha==='ban'){lx=(s.cho.px-s.cho.x)*.8;lz=(s.cho.pz-s.cho.z)*.8}o.lx=(o.lx||0)+(lx-(o.lx||0))*Math.min(1,dt*9);o.lz=(o.lz||0)+(lz-(o.lz||0))*Math.min(1,dt*9);x+=o.lx;z+=o.lz
      let da=s.a-o.a;da=Math.atan2(Math.sin(da),Math.cos(da));o.a+=da*Math.min(1,dt*11);o.x=x;o.z=z;o.y=w.y(x,z);o.giat*=Math.exp(-20*dt);if(!thay(s))continue
      const f=c.lap?((o.t/c.dai%1+1)%1)*c.n:kep(o.t/c.dai,0,1)*(c.n-1),f0=Math.min(c.n-1,f|0),f1=c.lap?(f0+1)%c.n:Math.min(c.n-1,f0+1),u=f-f0,P=(c.off+f0)*B,Q=(c.off+f1)*B
      let R=-1;if(o.b<1&&o.k0){const c0=clip[o.k0],g=c0.lap?((o.t0/c0.dai%1+1)%1)*c0.n:kep(o.t0/c0.dai,0,1)*(c0.n-1);R=(c0.off+Math.min(c0.n-1,g|0))*B}const b=o.b*o.b*(3-2*o.b),sa=Math.sin(o.a)*TO,ca=Math.cos(o.a)*TO,off=h*nb*12
      for(let i=0;i<nb;i++){const p=P+i*12,q=Q+i*12,r=R+i*12,e=off+i*12;const M=this._m||=new Float32Array(12);for(let j=0;j<12;j++){let v=X[p+j]+(X[q+j]-X[p+j])*u;if(R>=0)v=X[r+j]+(v-X[r+j])*b;M[j]=v}if(i===nb-2&&o.giat>.02){M[3]-=M[2]*o.giat*.07;M[7]-=M[6]*o.giat*.07;M[11]-=M[10]*o.giat*.07}
        for(let j=0;j<4;j++){const X0=M[j],Y0=M[4+j],Z0=M[8+j];D[e+j]=X0*ca+Z0*sa+(j===3?x:0);D[e+4+j]=Y0*TO+(j===3?o.y:0);D[e+8+j]=-X0*sa+Z0*ca+(j===3?z:0)}}
      o.hang=h;const n=this.nhom[s.phe*5+VAI.indexOf(s.vai)];n.a.array[n.dem++]=h;h++}
    for(const n of this.nhom){n.g.instanceCount=n.dem;n.m.visible=n.dem>0;n.a.needsUpdate=true}this.tex.needsUpdate=true
  }
  nong(s){const o=this.tt.get(s.id),n=this.nhom[s.phe*5+VAI.indexOf(s.vai)];if(o?.hang===undefined)return V(s.x,1.4,s.z);const e=o.hang*this.N.nb*12+(this.N.nb-2)*12,D=this.du,p=n.nong;return V(D[e]*p.x+D[e+1]*p.y+D[e+2]*p.z+D[e+3],D[e+4]*p.x+D[e+5]*p.y+D[e+6]*p.z+D[e+7],D[e+8]*p.x+D[e+9]*p.y+D[e+10]*p.z+D[e+11])}
}
// ---------- XE ----------
const DS={tang:['titan',1.32],phao:['artillery',.98],chihuy:['lynx',1.05],rk:['rocket',1.12,{thap:/^Mâm xoay/,nong:/^Cụm nòng/}],pk:['skyguard',1.12,{thap:/^Mâm xoay/,nong:/^Giá phóng/,rada:/^Radar dò tìm/}]}
// SkyGuard của bản cũ chỉ có hộp tên lửa; bản này là mẫu hỗn hợp nên gắn thêm hai cặp nòng pháo cạnh hộp
const themPhao=(g,phe)=>{const L=[g];for(const s of[-1,1])for(const o of[0,.17]){const c=new T.CylinderGeometry(.045,.055,1.9,6).toNonIndexed().rotateX(Math.PI/2).translate(s*(1.02+o),-.1,1);c.deleteAttribute('uv');const n=c.attributes.position.count,a=new Float32Array(n*3).fill(.12);c.setAttribute('color',new T.BufferAttribute(a,3));L.push(c)}return mergeGeometries(L)}
export class DamXe{
  constructor(scene){
    this.vl=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.12});this.k={};this.tt=new Map();const NEN=[new T.Color(0x5d6b45),new T.Color(0x9a7748)]
    for(const l in DS)for(const phe of[0,1]){const x=nuongXe(DS[l][0],phe?'do':'lam',DS[l][2]);if(l==='pk')x.nong=themPhao(x.nong);for(const p of['than','thap','nong','rada'])if(x[p]){const C=x[p].attributes.color,c=new T.Color(),hsl={};for(let i=0;i<C.count;i++){c.fromBufferAttribute(C,i);c.getHSL(hsl,T.SRGBColorSpace);if(hsl.s<.3||hsl.l<.2){const s=hsl.l;c.copy(NEN[phe]).multiplyScalar(.12+s*s*3.6)}else if(hsl.l<.8)c.lerp(new T.Color(phe?0xb52a18:0x2668b8),.6);C.setXYZ(i,c.r,c.g,c.b)}
        if(p==='nong'&&l==='tang'){x[p].scale(.9,.9,1.75);x.dai*=1.75}const m=new T.InstancedMesh(x[p],this.vl,l==='tang'?40:16);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,new T.Color(1,1,1));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.count=0;scene.add(m);x['m'+p]=m}this.k[l+phe]=x}
  }
  ve(ds,al,dt,w,thay){
    for(const k in this.k)for(const p of['mthan','mthap','mnong','mrada'])if(this.k[k][p])this.k[k][p].dem=0
    const up=V(),f=V(),r=V(),M=new T.Matrix4(),M2=new T.Matrix4(),q=new T.Matrix4(),den=new T.Color(.13,.115,.1),trang=new T.Color(1,1,1)
    for(const u of ds){const X=this.k[u.loai+u.phe],tl=DS[u.loai][1];let o=this.tt.get(u.id);if(!o)this.tt.set(u.id,o={giat:0,ng:0,ngv:0,v:0,y:null,nx:0,nz:0,th:0,lat:Math.random()*2-1,moc:0});if(u.hp<=0&&(o.th+=dt)>150)continue
      const x=u.px+(u.x-u.px)*al,z=u.pz+(u.z-u.pz)*al,da=Math.atan2(Math.sin(u.a-u.pa),Math.cos(u.a-u.pa)),a=u.pa+da*al,dta=Math.atan2(Math.sin(u.ta-u.pta),Math.cos(u.ta-u.pta)),ta=u.pta+dta*al
      const y=(w.y(x+1.5,z)+w.y(x-1.5,z)+w.y(x,z+1.5)+w.y(x,z-1.5))/4,k=o.y==null?1:Math.min(1,dt*9);o.y=(o.y??y)+(y-(o.y??y))*k;o.nx+=((w.y(x-1.8,z)-w.y(x+1.8,z))/3.6-o.nx)*k;o.nz+=((w.y(x,z-1.8)-w.y(x,z+1.8))/3.6-o.nz)*k
      const gt=(u.v-o.v)/Math.max(dt,.001);if(dt>0)o.v+=(u.v-o.v)*Math.min(1,dt*7);o.ngv+=(-o.ng*70-o.ngv*8-kep(gt*.05,-.9,.9))*dt;o.ng+=o.ngv*dt;o.giat*=Math.exp(-7*dt);o.x=x;o.z=z;o.a=a;o.ta=ta;if(!thay(u))continue
      const chet=u.hp<=0,rung=!chet&&Math.abs(u.v)>.6?Math.sin(w.t*31+u.id)*.018:0;up.set(o.nx,1,o.nz).normalize();f.set(Math.sin(a),0,Math.cos(a));f.addScaledVector(up,-f.dot(up)).normalize();f.addScaledVector(up,kep(o.ng,-.12,.12)).normalize();r.crossVectors(up,f).normalize();up.crossVectors(f,r)
      M.makeBasis(r,up,f).setPosition(x,o.y+rung-(chet?.12:0),z).scale(V(tl,tl,tl));const dat=(p,m)=>{const I=X[p];I.setMatrixAt(I.dem,m);I.setColorAt(I.dem,chet?den:trang);I.dem++};dat('mthan',M)
      if(u.loai==='tang'&&!chet){const e=u.dich!=null?w.dv[u.dich]:null;let c=.03;if(e&&e.hp>0)c=Math.atan2(w.y(e.x,e.z)+1.4-(o.y+2.2),Math.hypot(e.x-x,e.z-z)||1)+Math.atan(o.nx*Math.sin(ta)+o.nz*Math.cos(ta));o.nc=(o.nc||0)+(kep(c,-.16,.34)-(o.nc||0))*Math.min(1,dt*6)}
      if(X.mthap){const tung=chet&&u.loai==='tang'&&u.id%5<3,s=tung?Math.min(1,o.th/1.5):0;M2.makeRotationY(ta-a+(chet?o.lat*.8:0));if(chet&&u.loai==='tang')M2.multiply(q.makeRotationX(.16*o.lat)).multiply(q.makeRotationZ(.2));if(tung)M2.multiply(q.makeRotationX(s*(6.283+2.7))).multiply(q.makeRotationZ(s*o.lat*2));M2.setPosition(X.gocT.x+(chet?o.lat*.5:0)+(tung?(o.lat<0?-1:1)*2.5*s:0),tung?X.gocT.y*(1-s)+.35*s+26*s*(1-s):X.gocT.y+(chet?.1:0),X.gocT.z-(tung?1.1*s:0));M2.premultiply(M);dat('mthap',M2);if(X.mnong){if(X.mrada){q.makeRotationY((o.quet=(o.quet||0)+(u.rada?dt*2.6:0))-(ta-a)).setPosition(X.gocR.x,X.gocR.y,X.gocR.z);dat('mrada',q.premultiply(M2))}const ng=u.loai==='phao'||u.loai==='rk'?-(u.nang||0)*(u.loai==='rk'?.8:.86):u.loai==='pk'?-(chet?.1:u.nang||0):chet?.14:-(o.nc||0);q.makeRotationX(ng).setPosition(X.gocN.x,X.gocN.y,X.gocN.z);M2.multiply(q).multiply(q.makeTranslation(0,0,-o.giat*(u.loai==='phao'?.9:.55)));dat('mnong',M2);o.mieng=V(0,0,X.dai).applyMatrix4(M2);o.huong=V(0,0,1).transformDirection(M2)}}
      if(!o.mieng||u.loai==='chihuy'){o.mieng=V(x+Math.sin(ta)*1.6,o.y+2,z+Math.cos(ta)*1.6);o.huong=V(Math.sin(ta),0,Math.cos(ta))}}
    for(const k in this.k)for(const p of['mthan','mthap','mnong','mrada']){const m=this.k[k][p];if(m){m.count=m.dem;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}
  }
}
