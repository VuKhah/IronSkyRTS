// TRANG NƯỚNG HÌNH: chạy trong Chrome không giao diện, dựng mọi mô hình bằng mã rồi trả về các khối số gọn cho game. Gọi từ art/bake.mjs.
import * as T from 'three'
import {MATS,matId} from '../src/view/matlist.ts'
import {Gom,M4} from './goc/goc-pho/khoi.js'
import {hat} from './goc/goc-pho/nha.js'
import {nuongAO} from './goc/goc-pho/van.js'
import {titan} from './goc/goc-pho/titan.js'
import {nuongXe} from './goc/tran-dau/xe.js'
import {dungTruc,dungCanh,dungDu} from './goc/tran-dau/bay.js'
import {dungKT,dungTN,nuongSB,dungPH,dungTL,dungTG,dungPKH,VE} from './goc/tran-bien/tau.js'
import {nuongLinhMoi} from './goc/chien-dia/linh.js'
import {KIEU,DO} from './ve/pho.js'
import {CONG,VAT} from './ve/cong-trinh.js'
import {XE} from './ve/phuong-tien.js'
import {nuongCay} from './cay.js'
const CO=Object.fromEntries(MATS.map(m=>[m.key,m.size]));Object.assign(CO,{bat:1.5,phe2:2,ton2:2.4,vua2:3,xecon:2})
const s01=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
// ---------- từ khối gom hay từ mô hình cũ về cùng một dạng: danh sách tam giác có vị trí, pháp tuyến, uv, màu, mòn, vật liệu ----------
const tuGom=G=>{const o={p:[],n:[],u:[],c:[],w:[],k:[]};for(const k in G.L){const l=G.L[k],id=matId(k);for(const x of l.p)o.p.push(x);for(const x of l.n)o.n.push(x);for(const x of l.u)o.u.push(x);for(const x of l.c)o.c.push(x);for(const x of l.m)o.w.push(x),o.k.push(id)}return o}
// mô hình cũ chỉ có màu đỉnh: màu xám / nâu là sơn xe, màu rực là màu phe, tối là xích và cao su
function tuMau(g,{nen='xe',co=1}={}){g=g.index?g.toNonIndexed():g;const P=g.attributes.position,N=g.attributes.normal,C=g.attributes.color,o={p:[],n:[],u:[],c:[],w:[],k:[]},c=new T.Color(),h={},size=MATS[matId(nen)].size/co
  for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),a=N.getX(i),b=N.getY(i),d=N.getZ(i);o.p.push(x,y,z);o.n.push(a,b,d);const j=i-i%3,na=Math.abs(N.getX(j)),nb=Math.abs(N.getY(j)),nc=Math.abs(N.getZ(j));o.u.push(...(nb>na&&nb>nc?[x/size,z/size]:na>nc?[z/size,y/size]:[x/size,y/size]))
    c.fromBufferAttribute(C,i);c.getHSL(h,T.SRGBColorSpace);let k=nen;if(nen==='xe'){if(h.s<.3||h.l<.2){const v=.12+h.l*h.l*3.4;if(h.l<.16){k='xich';c.setRGB(.16+h.l*.5,.155+h.l*.5,.14+h.l*.5)}else c.setRGB(v*.5,v*.5,v*.46)}else if(h.l<.8)k='phe';else k='den'}else{const q=(a,b)=>Math.abs(a-b)<.02;if(q(c.r,MP.r)&&q(c.g,MP.g)&&q(c.b,MP.b))k='phe';else c.multiplyScalar(.78)}
    o.c.push(c.r,c.g,c.b);o.w.push(0);o.k.push(matId(k))}
  return o}
const MP=new T.Color(0x2f78c8)
// ---------- chẻ nhỏ tam giác lớn để bóng khe góc có chỗ mà đọng ----------
function che(o,max){const r={p:[],n:[],u:[],c:[],w:[],k:[]},V=(s,i)=>({p:s.p.slice(i*3,i*3+3),n:s.n.slice(i*3,i*3+3),u:s.u.slice(i*2,i*2+2),c:s.c.slice(i*3,i*3+3),w:s.w[i],k:s.k[i]}),mid=(a,b)=>({p:a.p.map((x,i)=>(x+b.p[i])/2),n:a.n.map((x,i)=>x+b.n[i]),u:a.u.map((x,i)=>(x+b.u[i])/2),c:a.c.map((x,i)=>(x+b.c[i])/2),w:(a.w+b.w)/2,k:a.k}),d=(a,b)=>Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1],a.p[2]-b.p[2]),day=v=>{r.p.push(...v.p);const l=Math.hypot(...v.n)||1;r.n.push(v.n[0]/l,v.n[1]/l,v.n[2]/l);r.u.push(...v.u);r.c.push(...v.c);r.w.push(v.w);r.k.push(v.k)}
  const chia=(a,b,c,s)=>{const x=d(a,b),y=d(b,c),z=d(c,a),m=Math.max(x,y,z);if(m<max||s>9){day(a);day(b);day(c);return}if(m===x){const q=mid(a,b);chia(a,q,c,s+1);chia(q,b,c,s+1)}else if(m===y){const q=mid(b,c);chia(a,b,q,s+1);chia(a,q,c,s+1)}else{const q=mid(c,a);chia(a,b,q,s+1);chia(q,b,c,s+1)}}
  for(let i=0;i<o.k.length;i+=3)chia(V(o,i),V(o,i+1),V(o,i+2),0);return r}
// ---------- bóng khe góc: hỏi khối mờ xem trước mặt có bị che không ----------
function luoi(o){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o.p,3));return new T.Mesh(g)}
function bong(o,nhom,oc,dat){const goc=new T.Group();for(const x of nhom)goc.add(luoi(x));const B=new T.Box3().setFromObject(goc);B.min.addScalar(-oc*6);B.max.addScalar(oc*6);if(dat)B.min.y=Math.min(B.min.y,-oc*4);const A=nuongAO(goc,B,oc,dat),D=A.t.image.data,nx=A.t.image.width,ny=A.t.image.height,nz=A.t.image.depth,lay=(x,y,z)=>{const a=(x-A.g.x)/oc-.5,b=(y-A.g.y)/oc-.5,c=(z-A.g.z)/oc-.5,i=Math.floor(a),j=Math.floor(b),k=Math.floor(c);if(i<0||j<0||k<0||i>=nx-1||j>=ny-1||k>=nz-1)return 0;const u=a-i,v=b-j,w=c-k,q=(I,J,K)=>D[I+nx*(J+ny*K)];return((q(i,j,k)*(1-u)+q(i+1,j,k)*u)*(1-v)+(q(i,j+1,k)*(1-u)+q(i+1,j+1,k)*u)*v)*(1-w)/255+((q(i,j,k+1)*(1-u)+q(i+1,j,k+1)*u)*(1-v)+(q(i,j+1,k+1)*(1-u)+q(i+1,j+1,k+1)*u)*v)*w/255}
  return o.k.map((_,i)=>{const P=o.p,N=o.n,f=s=>lay(P[i*3]+N[i*3]*oc*s,P[i*3+1]+N[i*3+1]*oc*s,P[i*3+2]+N[i*3+2]*oc*s);return Math.min(1,Math.max(.16,1-s01(.1,.62,f(2.2))*.55-s01(.02,.42,f(4.5))*.5))})}
// ---------- nhập đỉnh trùng, và bản nhẹ cho lúc nhìn xa ----------
function han(o,a,cell){const m=new Map(),V=[],I=[],dem=[],hn=(x,y,z)=>{const A=Math.abs(x),B=Math.abs(y),C=Math.abs(z);return B>=A&&B>=C?(y>0?0:1):A>C?(x>0?2:3):(z>0?4:5)}
  for(let i=0;i<o.k.length;i+=3){const t=[0,1,2].map(q=>{const j=i+q,x=o.p[j*3],y=o.p[j*3+1],z=o.p[j*3+2],nx=o.n[j*3],ny=o.n[j*3+1],nz=o.n[j*3+2];const k=cell?`${Math.round(x/cell)},${Math.round(y/cell)},${Math.round(z/cell)},${o.k[j]},${hn(o.n[i*3],o.n[i*3+1],o.n[i*3+2])},${Math.round((o.c[j*3]+o.c[j*3+1]*2)*6)}`:`${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)},${nx.toFixed(2)},${ny.toFixed(2)},${nz.toFixed(2)},${o.u[j*2].toFixed(3)},${o.u[j*2+1].toFixed(3)},${o.k[j]},${o.c[j*3].toFixed(3)}`
      let s=m.get(k);if(s===undefined){s=V.length;m.set(k,s);V.push([0,0,0,0,0,0,0,0,0,0,0,0,0,o.k[j]]);dem.push(0)}const v=V[s];dem[s]++;[x,y,z,nx,ny,nz,o.u[j*2],o.u[j*2+1],o.c[j*3],o.c[j*3+1],o.c[j*3+2],o.w[j],a[j]].forEach((q,h)=>v[h]+=q);return s});if(t[0]!==t[1]&&t[1]!==t[2]&&t[0]!==t[2])I.push(...t)}
  V.forEach((v,i)=>{for(let h=0;h<13;h++)v[h]/=dem[i];const l=Math.hypot(v[3],v[4],v[5])||1;v[3]/=l;v[4]/=l;v[5]/=l});
  if(cell){const co=new Set(),J=[];for(let i=0;i<I.length;i+=3){const k=[I[i],I[i+1],I[i+2]].sort((a,b)=>a-b).join();if(co.has(k))continue;co.add(k);J.push(I[i],I[i+1],I[i+2])}return{V,I:J}}return{V,I}}
// ---------- gói một mô hình nhiều phần ----------
const KHO=[],BUF=[];let bytes=0
const ghiBuf=a=>{const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),off=bytes;BUF.push(b);bytes+=b.length;const d=(4-bytes%4)%4;if(d){BUF.push(new Uint8Array(d));bytes+=d}return off}
function goiLuoi({V,I}){const n=V.length;let m=1e-6;for(const v of V)m=Math.max(m,Math.abs(v[0]),Math.abs(v[1]),Math.abs(v[2]));const s=m/32700,P=new Int16Array(n*4),N=new Int8Array(n*4),C=new Uint8Array(n*4),A=new Uint8Array(n*4),k8=x=>Math.max(0,Math.min(255,Math.round(x*255)))
  let mu=1;for(const v of V)mu=Math.max(mu,Math.abs(v[6]),Math.abs(v[7]));const su=mu/32700,U=new Int16Array(n*2)
  V.forEach((v,i)=>{P[i*4]=Math.round(v[0]/s);P[i*4+1]=Math.round(v[1]/s);P[i*4+2]=Math.round(v[2]/s);for(let q=0;q<3;q++){N[i*4+q]=Math.round(v[3+q]*127);C[i*4+q]=k8(Math.sqrt(Math.max(0,Math.min(1,v[8+q]))))}A[i*4]=Math.round(v[13]);A[i*4+1]=k8(v[12]);A[i*4+2]=k8(v[11]);U[i*2]=Math.round(v[6]/su);U[i*2+1]=Math.round(v[7]/su)})
  const X=n>65535?new Uint32Array(I):new Uint16Array(I);return{n,i:I.length,big:n>65535?1:0,s,su,p:ghiBuf(P),nn:ghiBuf(N),c:ghiBuf(C),a:ghiBuf(A),u:ghiBuf(U),x:ghiBuf(X)}}
// phan: {tên:{o, goc:[x,y,z], cha}}; oc: cỡ ô bóng; cell: cỡ gộp đỉnh của bản nhẹ
function them(ten,phan,{oc=.2,max=1.4,cell=.3,dat=true,cell2=0,them={}}={}){const L=Object.entries(phan),M={};const the=(k)=>{const x=phan[k],g=x.goc||[0,0,0];if(!x.cha)return g;const c=the(x.cha);return[g[0]+c[0],g[1]+c[1],g[2]+c[2]]}
  const doi=L.map(([k,x])=>{const g=the(k),q=che(x.o,max);const w={...q,p:q.p.map((v,i)=>v+g[i%3])};return{k,q,w,g:x.goc||[0,0,0],cha:x.cha}});for(const d of doi){const a=bong(d.w,doi.map(x=>x.w),oc,dat);const r={goc:d.g,cha:d.cha||null,gan:goiLuoi(han(d.q,a,0))};const o0=phan[d.k].o,a0=bong({...o0,p:o0.p.map((v,i)=>v+the(d.k)[i%3])},doi.map(x=>x.w),oc,dat);r.xa=goiLuoi(han(o0,a0,cell));if(cell2)r.xa2=goiLuoi(han(o0,a0,cell2));M[d.k]=r}
  let b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const d of doi)for(let i=0;i<d.w.p.length;i++){const c=i%3;b[c]=Math.min(b[c],d.w.p[i]);b[c+3]=Math.max(b[c+3],d.w.p[i])}KHO.push({ten,phan:M,hop:b.map(x=>+x.toFixed(2)),...them});return M}
const gom=()=>new Gom(CO)
function dung(ten,f,seed,o){const G=gom(),P={than:{o:null}},R=hat(seed);f({G,R,phan(k,goc,v,cha){const g=gom();v(g);P[k]={o:tuGom(g),goc,cha}}});P.than.o=tuGom(G);if(!P.than.o.k.length)delete P.than;them(ten,P,o)}
// ---------- danh sách ----------
const VIEC=[]
KIEU.forEach((K,i)=>VIEC.push(()=>dung('nha'+i,({G,R})=>K.f(G,R),31+i*7,{oc:.22,max:1.5,cell:.42,them:{co:[K.w,K.d,K.h],cao:K.cao||0}})))
DO.forEach((K,i)=>VIEC.push(()=>dung('do'+i,({G,R})=>K.f(G,R),91+i*7,{oc:.22,max:1.8,cell:.45,them:{co:[K.w,K.d,K.h]}})))
Object.entries(CONG).forEach(([k,K],i)=>VIEC.push(()=>dung('ct_'+k,K.f,201+i*13,{oc:.32,max:2.2,cell:.5,them:{co:[K.w,K.d,K.h]}})))
Object.entries(VAT).forEach(([k,K],i)=>VIEC.push(()=>dung(k,K.f,401+i*13,{oc:.12,max:1.6,cell:.2,them:{co:[K.w||0,K.d||0,1]}})))
Object.entries(XE).forEach(([k,K],i)=>VIEC.push(()=>dung(k,K.f,601+i*13,{oc:.2,max:1.6,cell:.3,dat:!['tructai','vantai','trinhsat','tenlua','hanhtrinh','nhiethach','bom','ngulo'].includes(k)})))
VIEC.push(()=>{ // Titan tả thực: đổi tên vật liệu 'son' thành 'xe' để nhuộm màu theo nước
  const G0=Gom.prototype.xong;let L=[];Gom.prototype.xong=function(){const o=tuGom(this);o.k=o.k.map(k=>k===matId('son')?matId('xe'):k);for(let i=0;i<o.k.length;i++)if(o.k[i]===matId('xe')){const l=(o.c[i*3]+o.c[i*3+1]+o.c[i*3+2])/3;for(let q=0;q<3;q++)o.c[i*3+q]=l*2.35}L.push(o);return new T.Group()};titan({},0);Gom.prototype.xong=G0
  them('tank',{than:{o:L[0]},thap:{o:L[1],goc:[0,1.62,.05]},nong:{o:L[2],goc:[0,.36,1.12],cha:'thap'}},{oc:.11,max:1.2,cell:.2,them:{dai:4.75}})})
const DS={arty:['artillery'],hq:['lynx'],ifv:['lynx'],rocket:['rocket',{thap:/^Mâm xoay/,nong:/^Cụm nòng/}],aa:['skyguard',{thap:/^Mâm xoay/,nong:/^Giá phóng/,rada:/^Radar dò tìm/}]}
for(const k in DS)VIEC.push(()=>{const x=nuongXe(DS[k][0],'lam',DS[k][1]),v=a=>[a.x,a.y,a.z],P={than:{o:tuMau(x.than)}};if(x.thap)P.thap={o:tuMau(x.thap),goc:v(x.gocT)};if(x.nong)P.nong={o:tuMau(x.nong),goc:v(x.gocN),cha:x.thap?'thap':undefined};if(x.rada)P.rada={o:tuMau(x.rada),goc:v(x.gocR),cha:'thap'}
  if(k==='aa'){const G=gom();for(const s of[-1,1])for(const o of[0,.17])G.tru('sat',.05,.06,1.9,[s*(1.02+o),-.1,1,0,Math.PI/2],0x34363a,8);const q=tuGom(G);for(const a in q)P.nong.o[a]=P.nong.o[a].concat(q[a])}
  if(k==='hq'){const G=gom();G.hop('xe',1.3,.8,1.6,[0,2.1,-1],0x9a9c88,.08);for(const s of[-.5,.5])G.thanh('sat',[s,2.4,-1.6],[s*1.1,5.2,-1.8],.03,0x26282a,4);G.tru('thep',.5,.5,.12,[0,2.6,-.9],0x9aa2a2,14);const q=tuGom(G);for(const a in q)P.than.o[a]=P.than.o[a].concat(q[a])}
  them(k,P,{oc:.11,max:1.4,cell:.2,them:{dai:x.dai||1.6}})})
for(const[k,id]of[['falcon','falcon'],['valk','valkyrie']])VIEC.push(()=>{const x=nuongXe(id,'lam');them(k,{than:{o:tuMau(x.than)}},{oc:.14,max:1.8,cell:.24,dat:false})})
VIEC.push(()=>them('truc',{than:{o:tuMau(dungTruc(0))},canh:{o:tuMau(dungCanh()),goc:[0,2.75,-.15]}},{oc:.12,max:1.4,cell:.18,dat:false}))
VIEC.push(()=>them('canhquat',{than:{o:tuMau(dungCanh())}},{oc:.2,max:3,cell:.2,dat:false}))
VIEC.push(()=>them('du',{than:{o:tuMau(dungDu())}},{oc:.2,max:1.4,cell:.2,dat:false}))
// tàu chiến: màu đỉnh giữ nguyên, sơn 'tau'
const MPT=new T.Color(0x2f78c8),tau=(ten,f,ve,max=2.8)=>VIEC.push(()=>{const g=f(),P={};for(const k in g)if(g[k]?.isBufferGeometry)P[k]={o:tuMau(g[k],{nen:'tau'})};them(ten,P,{oc:.34,max,cell:.42,cell2:.8,dat:false,them:{ve}})})
tau('kt',()=>dungKT(0),VE.kt);tau('ph',()=>dungPH(0x8d999f,0x4a565e,MPT),VE.ph);tau('tl',()=>dungTL(0x93a1a8,0x4a565e,MPT),VE.tl);tau('tg',()=>dungTG(0x93a1a8,0x47535a,MPT),VE.tg);tau('pkh',()=>dungPKH(0x93a1a8,0x47535a,MPT),VE.pkh);tau('tn',()=>dungTN(0),{});tau('sb',()=>{const s=nuongSB(0);return{than:s.than,rada:s.rada}},{},9)
// ---------- chạy ----------
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}
window.RA={};window.nuong=async(chon)=>{const nhat=[];const t0=performance.now()
  for(const v of VIEC){try{v()}catch(e){nhat.push('HỎNG '+e.stack)}}
  {const dau=new TextEncoder().encode(JSON.stringify(KHO)),n=4+dau.length,p=(4-n%4)%4,u=new Uint8Array(n+p+bytes);new DataView(u.buffer).setUint32(0,dau.length+p,true);u.set(dau,4);u.fill(32,n,n+p);let o=n+p;for(const b of BUF){u.set(b,o);o+=b.length}RA['models.bin']=u;nhat.push('mô hình '+KHO.length+', '+(u.length/1048576).toFixed(1)+' MB, '+Math.round(performance.now()-t0)+' ms');for(const k of KHO)nhat.push(k.ten+' '+Object.entries(k.phan).map(([a,x])=>a+':'+x.gan.i/3+'/'+x.xa.i/3+(x.xa2?'/'+x.xa2.i/3:'')).join(' '))}
  if(chon!=='nhanh'){const N=await nuongLinhMoi();const L=[],B=[];let by=0;const ghi=a=>{const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),o=by;B.push(b);by+=b.length;const d=(4-by%4)%4;if(d){B.push(new Uint8Array(d));by+=d}return o}
    const g1=g=>{const P=g.attributes.position,n=P.count,q=(a,s,C,f)=>{const A=new C(n*s);for(let i=0;i<n;i++)for(let c=0;c<s;c++)A[i*s+c]=f(c<g.attributes[a].itemSize?g.attributes[a].getComponent(i,c):0);return ghi(A)};return{n,i:g.index.count,p:q('position',3,Float32Array,x=>x),nn:q('normal',4,Int8Array,x=>Math.round(x*127)),c:q('color',4,Uint8Array,x=>Math.round(Math.sqrt(Math.max(0,Math.min(1,x)))*255)),si:q('aSI',4,Uint8Array,x=>x),sw:q('aSW',4,Uint8Array,x=>Math.round(x*255)),r:q('aR',3,Float32Array,x=>x),k:q('aK',1,Uint8Array,x=>x),x:ghi(n>65535?new Uint32Array(g.index.array):new Uint16Array(g.index.array)),big:n>65535?1:0}}
    const nhe2=(g,o)=>{const A=g.attributes,m=new Map(),T0=[],I=[],lay=i=>{const f=A.aK.getX(i)===3?.09:o,k=[0,1,2].map(c=>Math.round(A.aR.getComponent(i,c)/f)).join()+'|'+A.aSI.getX(i)+'|'+(A.aK.getX(i)===3?1:0)+(A.color.getZ(i)>A.color.getX(i)*1.5?2:0);let j=m.get(k);if(j===undefined){j=T0.length;m.set(k,j);T0.push({n:0,v:{}});for(const q in A)T0[j].v[q]=new Array(A[q].itemSize).fill(0)}const t=T0[j];t.n++;for(const q in A)for(let c=0;c<A[q].itemSize;c++){if(q==='aSI'||q==='aSW'||q==='aK'){if(t.n===1)t.v[q][c]=A[q].getComponent(i,c)}else t.v[q][c]+=A[q].getComponent(i,c)}return j};const co=new Set();for(let i=0;i<g.index.count;i+=3){const a=lay(g.index.getX(i)),b=lay(g.index.getX(i+1)),c=lay(g.index.getX(i+2));if(a===b||b===c||a===c)continue;const k=[a,b,c].sort((x,y)=>x-y).join();if(co.has(k))continue;co.add(k);I.push(a,b,c)}
      const r=new T.BufferGeometry();for(const q in A){const s=A[q].itemSize,d=[];for(const t of T0){const v=t.v[q].slice();if(!['aSI','aSW','aK'].includes(q))for(let c=0;c<s;c++)v[c]/=t.n;if(q==='normal'){const l=Math.hypot(...v)||1;for(let c=0;c<3;c++)v[c]/=l}d.push(...v)}r.setAttribute(q,new T.Float32BufferAttribute(d,s))}r.setIndex(I);return r}
    for(const h of N.hinh)if(!h.phe)L.push({vai:h.vai,gan:g1(h.g),xa:g1(h.xa),xa2:g1(nhe2(h.g,.105)),nong:h.nong.toArray()});const X=new Float32Array(N.X),dau={nb:N.nb,khung:X.length/(N.nb*12),clip:N.clip,x:ghi(X),L};const j=new TextEncoder().encode(JSON.stringify(dau)),n=4+j.length,p=(4-n%4)%4,u=new Uint8Array(n+p+by);new DataView(u.buffer).setUint32(0,j.length+p,true);u.set(j,4);u.fill(32,n,n+p);let o=n+p;for(const b of B){u.set(b,o);o+=b.length}RA['soldiers.bin']=u;nhat.push('lính '+L.map(x=>x.vai+':'+x.gan.i/3+'/'+x.xa.i/3+'/'+x.xa2.i/3).join(' ')+', '+(u.length/1048576).toFixed(1)+' MB, '+N.nb+' xương, '+dau.khung+' khung')
    const C=await nuongCay();for(const k in C)RA[k]=C[k];nhat.push('cây xong '+Math.round(performance.now()-t0)+' ms')}
  return nhat.join('\n')}
window.layFile=k=>b64(RA[k]);window.san=true
