// THIẾT GIÁP HẠM: dựng theo bản vẽ thứ ba của người dùng (27/12/2026). Tỉ lệ đo trên bản vẽ: z = (672 - điểm ảnh) / 15,46.
// Ba tháp chính 3 nòng, hai tháp phụ 2 nòng màu đồng trên trục giữa, đài chỉ huy nhiều tầng kiểu chùa, ống khói ngả sau.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {hop,tru,ong,khoi,cau,doi,vat,tam8,moiTL,moiNL} from './khoi-dung.js'
import {son} from './tau-ten-lua.js'
const DONG=0xb8894a,DONGD=0x7d6130,THEP=0x4a5156,TOI=0x22272a,KINH=0x22323b,LAM=0x5fa9bd,TRANG=0xd9dcd4
const L=o=>mergeGeometries(o.flat(9).map(g=>g.index?g.toNonIndexed():g)),hai=f=>[1,-1].map(f)
const CATZ=-2.6
export const VETG={cat:CATZ,phu:3,nang:.07,thapY:[4.1,5.85,4.15,7.5,6.75],thapC:[1,1,1,.55,.55],nongX:[[-1.25,0,1.25],[-1.25,0,1.25],[-1.25,0,1.25],[-.8,.8],[-.8,.8]],nongC:[1,1,1,1,1],nongDai:6.4,ongY:0,ongC:1,
  pkY:[6.15,6.15,6.15,6.15,6.15,6.15,5.05,5.05,5.05,5.05,5.05,5.05,8.05,8.05,8.05,8.05,5.65,5.65],rada:[[0,18.05,2.3,.5],[0,11.6,-14.2,.42]],khoi:[0,13.2,-7.6]}
// mặt cắt: [z, nửa rộng mớn nước, nửa rộng đai giáp, nửa rộng boong, cao boong]
const CAT=[[-38,2.5,2.9,3.1,4.05],[-32.2,3.9,4.4,4.55,4.05],[-21.5,4.9,5.5,5.45,4.1],[-4.1,5.05,5.75,5.55,4.1],[-1.5,5.3,6.1,6.2,5],[3.4,5.2,6.05,6.15,5],[8.5,4.7,5.5,5.5,4.3],[14.4,4.1,4.75,5.1,4],[22,3,3.55,4.25,4.05],[30.5,1.35,1.85,3,4.65],[35.6,.35,.6,1.45,5.05],[38,.03,.05,.12,5.3]]
const mc=z=>{let i=1;while(i<CAT.length-1&&CAT[i][0]<z)i++;const a=CAT[i-1],b=CAT[i],u=Math.min(1,Math.max(0,(z-a[0])/(b[0]-a[0])));return a.map((v,k)=>v+(b[k]-v)*u)}
// vỏ tàu: mũi và đuôi vát theo chiều cao; dải giữa thân (GIAP) là đai giáp tô sáng hơn
const GIAP=[-21.5,8.5]
function vo(a,b,mau,boong,phe){
  const Z=[a,...CAT.map(c=>c[0]).filter(z=>z>a&&z<b),b],N={s:[],d:[],b:[],v:[],g:[]},tu=(o,p,q,r,s)=>o.push(...p,...q,...r,...p,...r,...s)
  const D=(z,s)=>{const[,w,k,d,y]=mc(z),X=h=>{const u=1-Math.max(0,Math.min(1,(h-.35)/(y-.35)));return z>30?z-(z-30)*.38*u:z<-32.2?z+(-32.2-z)*.2*u:z};return[[w*.6,-3],[w,.35],[k,1.55],[k+(d-k)*.35,2.75],[d+(k-d)*.12,y-.22],[d,y]].map(([x,h])=>[s*x,h,X(h)])}
  for(let i=1;i<Z.length;i++){const z0=Z[i-1],z1=Z[i],g=z0>=GIAP[0]&&z1<=GIAP[1];for(const s of[1,-1]){const A=D(z0,s),B=D(z1,s);for(let k=0;k<5;k++){const o=k===0?N.d:k===4?N.v:k===2&&g?N.g:N.s;s>0?tu(o,A[k],A[k+1],B[k+1],B[k]):tu(o,A[k],B[k],B[k+1],A[k+1])}}const A=D(z0,1)[5],B=D(z1,1)[5];tu(N.b,[-A[0],A[1],A[2]],[-B[0],B[1],B[2]],B,A)}
  for(const[z,dau]of[[a,0],[b,1]]){const A=D(z,-1),B=D(z,1);for(let k=0;k<5;k++){const o=k?N.s:N.d;dau?tu(o,A[k],B[k],B[k+1],A[k+1]):tu(o,A[k],A[k+1],B[k+1],B[k])}}
  const kh=(P,c)=>{const g=new T.BufferGeometry(),C=new Float32Array(P.length);for(let i=0;i<P.length;i+=3)C.set([c.r,c.g,c.b],i);g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.computeVertexNormals();return g}
  return[son(kh(N.s,mau[0]),mau,5,true,2),kh(N.d,mau[0].clone().multiplyScalar(.28)),kh(N.b,boong),kh(N.v,phe),N.g.length?kh(N.g,mau[0].clone().multiplyScalar(1.28)):[]]}
// thanh nối hai điểm, dùng cho cột buồm
export const thanh=(p,q,r,c)=>{const a=new T.Vector3(...p),b=new T.Vector3(...q),d=b.clone().sub(a),h=d.length();return tru(r*.7,r,h,0,0,0,c,6).applyMatrix4(new T.Matrix4().compose(a.add(b).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),new T.Vector3(1,1,1)))}
export function dungTG(than,boong,mauPhe){
  const n=new T.Color(than),s=n.clone().multiplyScalar(1.16),t=n.clone().multiplyScalar(.66),bd=new T.Color(boong),bs=bd.clone().multiplyScalar(1.22),ph=new T.Color(mauPhe),mau=[n,n.clone().multiplyScalar(.66),n.clone().multiplyScalar(1.2)]
  const nha=(P,y0,Q,y1,m=bd)=>vat(doi(P),y0,doi(Q),y1,n,m),co=(P,k)=>{const zt=P.reduce((a,p)=>a+p[1],0)/P.length;return P.map(([x,z])=>[Math.max(0,x-k),z+Math.sign(zt-z)*k])}
  const cua=(x,y,z,d=.5,h=.26)=>hop(.06,h,d,x,y,z,KINH)
  // sàn nhô: tấm mỏng loe ra, viền sáng, tạo từng tầng của đài chỉ huy
  const san=(P,y,h=.34)=>[nha(co(P,.4),y-h,P,y,bs),nha(P,y,P,y+.13,bs)]
  // đài chỉ huy: mỗi tầng [đa giác nửa, y đáy, y đỉnh, thóp]
  const T1=[[1.3,6.4],[2.7,5],[3.3,2.8],[3.1,.4],[2,-.6]],T2=[[1,5.6],[2,4.6],[2.35,2.8],[2.2,.8],[1.3,.1]],T3=[[.95,5.4],[1.8,4.4],[2.1,2.8],[1.95,1],[1.2,.3]],T4=[[1,5.2],[1.8,4.2],[2,2.7],[1.7,1.2],[1,.7]]
  const loe=(P,k)=>co(P,-k)
  const vong=(P,y,h=.34)=>nha(loe(P,.04),y,loe(P,.04),y+h,KINH)
  const truoc=[vo(CATZ,38,mau,bd,ph),
    // boong mũi: cửa neo, xích, gờ chắn sóng chữ V, cọc buộc
    hop(.9,.12,.8,0,4.87,32.3,t),hai(f=>[hop(.09,.09,5,f*.55,4.66,30.6,THEP,.055,f*.05),tru(.3,.34,.35,f*.75,4.62,27.8,t,8),hop(2.7,.5,.1,f*1.3,4.55,25.9,s,0,f*.55),hop(.25,.2,.6,f*2.1,4.72,30,t),hop(.25,.2,.6,f*3.15,4.42,25.2,t),hop(.25,.2,.6,f*4.1,4.15,20.2,t),hop(.12,.55,.5,f*1.02,3.6,33.6,TOI,0,f*.32,-f*.3),hop(1.1,.08,.6,f*2.6,4.2,18.6,t)]),thanh([0,5.3,37.6],[0,6.5,37.7],.05,TOI),
    // bệ quay tháp A, tháp B
    tru(2.35,2.45,.35,0,4.1,22.4,t,18),tru(2.5,2.95,1.95,0,4.9,14.4,n,18),tru(2.56,2.56,.12,0,5.75,14.4,s,18),
    // nền tám cạnh ôm chân tháp B và đài chỉ huy
    son(nha([[2,17.2],[3.5,15.8],[4.6,12.4],[4.9,8.2],[5.1,3],[5.1,CATZ]],3.95,[[1.8,16.8],[3.2,15.4],[4.3,12.2],[4.6,8.1],[4.9,3],[4.9,CATZ]],5.3),mau,4,false,2),
    hai(f=>[hop(.12,.35,7,f*4.75,5.45,-.1+2.8,s),hop(1.7,.14,2,f*3.6,5.34,9.6,bs,0,f*.12),hop(.06,.7,.45,f*4.83,4.75,9.6,TOI,0,0,f*.2)]),
    hai(f=>moiTL(f,3.65,5.3,11.4,s,t,1.1)),
    // bệ tháp phụ trước
    son(nha([[1.5,10.7],[2.7,9.6],[3.4,6.4]],5.3,[[1.3,10.2],[2.1,9.4],[2.6,6.4]],7.4),mau,4,false,2),tru(1.15,1.25,.2,0,7.45,8.7,DONGD,14),hai(f=>[cua(f*2.72,6.3,8.2,.6,.4),cua(f*2.86,6.3,7.2,.6,.4)]),
    // đài chỉ huy: thân từng tầng, xen sàn nhô và vòng kính
    son(nha(T1,5.3,co(T1,.35),8.6),mau,4,false,2),san(loe(T1,.05),8.75,.25),hai(f=>[cua(f*3.12,7.2,3.6),cua(f*3.12,7.2,2.5),cua(f*3.05,7.2,1.4),khoi(1.1,1.3,1.7,1.9,1.1,f*3.7,6.5,3,s),hop(1.8,.12,2,f*3.7,7.66,3,bs),tru(.35,.42,.7,f*3.8,8.05,3,s,8),ong(.07,1.3,f*3.8,8.1,3.2,TOI,-.2)]),
    son(nha(T2,8.75,co(T2,.12),11.2),mau,4,false,2),vong(T2,9.75),san([[.9,6.3],[2.2,5.2],[2.8,3.2],[2.3,1.2],[1.3,.2]],11.35,.3),hai(f=>[khoi(.8,.9,1.2,1.3,.7,f*2.4,9.2,1.6,s),tru(.32,.4,.75,f*2.5,10.2,1.6,t,8)]),
    son(nha(T3,11.35,co(T3,.08),13.4),mau,4,false,2),vong(T3,12.3),san([[.9,5.7],[1.95,4.6],[2.25,2.8],[2,1],[1.2,.3]],13.55,.22),hop(.9,1.9,.6,0,10.3,5.55,s),hop(.8,.7,.5,0,12.9,5.45,s),hai(f=>[khoi(.5,1,.8,1.5,.8,f*2.15,11.9,1.9,s),hop(.14,4.6,.5,f*2.12,11.3,.7,t),hop(.5,.5,.6,f*1.95,14,4.2,s)]),
    nha(T4,13.55,co(T4,.08),15),vong(T4,14.05,.42),san([[1.1,5.7],[2.1,4.6],[2.35,2.8],[1.9,1.1],[1,.6]],15.15,.2),
    // máy đo xa: thanh ngang to, hai đầu tròn; chỏm và cột ăng ten
    tru(1,1.15,.8,0,15.65,2.6,s,12),hop(5.4,.5,.6,0,15.75,2.6,s),hai(f=>[tru(.42,.42,.75,f*2.7,15.75,2.6,t,10),hop(.5,.22,.1,f*2.7,15.8,2.98,KINH)]),tru(.75,.9,.95,0,16.5,2.5,n,10),tru(.55,.72,.45,0,17.2,2.4,s,10),tru(.16,.2,.5,0,17.6,2.3,t,6),
    thanh([0,15.2,1.1],[0,19.3,.4],.09,TOI),thanh([0,17.6,.7],[.7,19.1,.2],.05,TOI),thanh([-2.5,15.1,.4],[2.5,15.1,.4],.07,t),hai(f=>[thanh([f*2.3,15.1,.4],[f*1.6,9,-.6],.02,TOI),tru(.14,.14,.35,f*2.3,15.3,.4,s,6)]),
    // sườn sau đài: hai chỏm radar nhỏ, tháp dẫn bắn giữa đài và ống khói
    hai(f=>[tru(.35,.45,.8,f*2.3,9.2,-.1,t,8),cau(.48,f*2.3,9.9,-.1,s)]),nha([[3.7,-.6],[3.7,CATZ]],5.3,[[3.4,-.7],[3.4,CATZ]],6.1),tru(.5,.7,1.9,0,7,-1.7,n,10),tru(.62,.5,.5,0,8.2,-1.7,s,10),cau(.4,0,8.6,-1.7,s),
    // ụ pháo kép ở mạn trước
    khoi(1.4,1.8,2.1,2.4,1,5.55,4,-1,s),khoi(1.4,1.8,2.1,2.4,1,-5.55,4,-1,s),hai(f=>[khoi(1.1,1.4,1.4,1.7,.3,f*4.05,5.3,5.2,t),tru(1.15,1.25,.2,f*3.35,6.08,-1.4,t,12)])]
  const sau=[vo(-38,CATZ,mau,bd,ph),
    // nhà boong hai tầng chạy tới sát tháp đuôi, cuối vát xuống
    son(nha([[4.9,CATZ],[4.9,-20.6],[4.4,-22]],4,[[4.75,CATZ],[4.75,-19.6],[4.2,-20.8]],5.3),mau,4,false,2),son(nha([[3.7,CATZ],[3.7,-17.6],[4.1,-18],[4.1,-20.4],[3.6,-21]],5.3,[[3.4,CATZ],[3.4,-17.5],[3.8,-18],[3.8,-20.2],[3.4,-20.7]],6.1),mau,4,false,2),
    tru(1.7,2,.6,0,6.35,-19.1,s,14),tru(1.2,1.3,.14,0,6.7,-19.1,DONGD,14),hai(f=>[hop(.1,.3,9,f*4.65,5.45,-13.6,s),[-12.5,-14,-15.5,-17,-18.5].map(z=>cua(f*4.86,4.75,z,.5,.34)),tru(1.15,1.25,.2,f*3.1,6.08,-19.1,t,12),tru(1.15,1.25,.2,f*2.6,6.08,-11.5,t,12),khoi(1.2,1.6,1,1.3,.5,f*4.1,5.3,-15.4,s),hop(.5,.35,2.6,f*4.35,5.6,-10.7,TRANG),hop(.36,.2,2,f*4.35,5.82,-10.7,DONG)]),
    // ụ pháo kép dọc mạn
    hai(f=>[-4.1,-9].map(z=>khoi(1.3,1.8,2,2.4,1,f*5.3,4,z,s))),
    // nhà ống khói, sàn đặt bốn ụ kép trên cao
    son(nha([[2,-2.8],[2.8,-3.8],[2.8,-9],[2,-9.8]],6.1,[[1.8,-3.1],[2.5,-4],[2.5,-8.9],[1.8,-9.5]],7.7),mau,4,false,2),nha([[2,-3.8],[3.3,-5],[3.3,-8.6],[2,-9.5]],7.7,[[2,-3.8],[3.4,-5],[3.4,-8.6],[2,-9.5]],7.95,bs),hai(f=>[-3.8,-5.2,-6.6].map(z=>cua(f*2.72,6.9,z-1,.7,.4))),
    // ống khói ngả sau: thân, vòng màu phe, miệng đen có lưới, ô kính lam ở sườn
    vat(doi([[.8,-4],[1.6,-4.9],[1.6,-7.6],[.8,-8.5]]),7.95,doi([[.75,-5.5],[1.42,-6.2],[1.42,-8.4],[.75,-9.1]]),11.7,s),vat(doi([[.78,-5.43],[1.46,-6.15],[1.46,-8.43],[.78,-9.15]]),11.35,doi([[.78,-5.55],[1.46,-6.27],[1.46,-8.55],[.78,-9.27]]),11.75,ph),vat(doi([[.85,-5.5],[1.55,-6.2],[1.55,-8.6],[.85,-9.35]]),11.75,doi([[.8,-5.85],[1.45,-6.5],[1.45,-8.8],[.8,-9.45]]),12.6,TOI),
    hai(f=>[hop(.07,1.6,.75,f*1.5,10.2,-6.35,LAM,.38,0,f*.045),hop(.1,3.2,.12,f*1.54,9.8,-7.5,t,.38,0,f*.045),hop(.1,2.4,.3,f*.8,9.3,-8.75,t,.38)]),[-.8,-.27,.27,.8].map(x=>hop(.07,.08,2.9,x,12.63,-7.65,0x5d666b)),[-6.7,-7.65,-8.6].map(z=>hop(2.3,.08,.07,0,12.63,z,0x5d666b)),
    // cột buồm chữ V ngả sau
    thanh([1,6.1,-9.9],[0,15.8,-11.6],.13,TOI),thanh([-1,6.1,-9.9],[0,15.8,-11.6],.13,TOI),thanh([0,9.4,-10.5],[0,14.5,-14.2],.11,TOI),thanh([0,13.2,-11.2],[0,13.2,-13.2],.06,TOI),thanh([0,11.2,-10.9],[0,13.2,-13.2],.06,TOI),thanh([-1.6,14.2,-11.4],[1.6,14.2,-11.4],.06,TOI),
    // đài sau: chân, sàn hình sao, máy ngắm tròn
    son(nha([[1.2,-11.8],[2.1,-12.8],[2.1,-15.8],[1.2,-16.9]],6.1,[[1,-12.1],[1.8,-13],[1.8,-15.6],[1,-16.5]],8.3),mau,4,false,2),san([[1,-11.6],[2,-12.6],[3.1,-13.4],[3.1,-15],[2,-15.8],[1,-17]],8.6),tru(1.25,1.4,.9,0,9.15,-14.2,n,12),tru(1.4,1.25,.22,0,9.7,-14.2,bs,12),tru(.95,1.05,.9,0,10.25,-14.2,s,12),hop(2.9,.36,.42,0,10.3,-14.2,s),hai(f=>[tru(.27,.27,.5,f*1.45,10.3,-14.2,t,8),cau(.42,f*2.5,9,-14.2,s),cua(f*2,7.3,-13.7),cua(f*2,7.3,-14.9)]),tru(.45,.6,.4,0,10.85,-14.2,t,8),tru(.14,.18,.5,0,11.2,-14.2,t,6),
    hai(f=>moiNL(f,1.75,4.05,-37.5,t)),
    // boong đuôi: bệ tháp X, vạch trắng, cọc buộc
    tru(2.35,2.45,.35,0,4.15,-26.8,t,18),hai(f=>[hop(.09,.05,8.8,f*3.15,4.12,-26.4,TRANG),hop(.25,.2,.6,f*3.7,4.2,-33.2,t),hop(.25,.2,.6,f*2.75,4.2,-36.6,t),tru(.16,.16,.35,f*1.3,4.2,-35.4,t,8),hop(.08,.5,.5,f*4.75,3.2,-29.5,TOI,0,0,-f*.08)]),hop(6.3,.05,.09,0,4.12,-30.8,TRANG),hop(1.5,.1,1,0,4.12,-34,t),thanh([0,4.1,-37.6],[0,6,-38],.05,TOI)]
  // tháp chính: bệ tròn, thân tám cạnh vát mũi, hai tai đo xa
  const thapC=(m,md,rong,dai,cao)=>[tru(rong*.4,rong*.42,.35,0,0,0,md,16),vat([[-rong*.3,dai/2],[rong*.3,dai/2],[rong/2,dai*.22],[rong/2,-dai*.36],[rong*.36,-dai/2],[-rong*.36,-dai/2],[-rong/2,-dai*.36],[-rong/2,dai*.22]],.16,[[-rong*.27,dai*.3],[rong*.27,dai*.3],[rong*.42,dai*.12],[rong*.44,-dai*.34],[rong*.32,-dai*.45],[-rong*.32,-dai*.45],[-rong*.44,-dai*.34],[-rong*.42,dai*.12]],cao,m)]
  const thap=L([thapC(s,t,5.4,5.7,1.72),[-1.25,0,1.25].map(x=>khoi(.86,1.1,.7,.7,.85,x,.5,2.35,DONG)),hai(f=>[hop(.75,.5,.8,f*2.65,1.15,-1,t),hop(.12,.3,.34,f*3.03,1.2,-.75,KINH),tru(.26,.3,.26,f*.95,1.8,.3,t,8),hop(.7,.08,.8,f*1.2,1.75,-1.5,n)]),hop(.5,.06,2.2,0,1.75,-1,ph)])
  const nong=L([ong(.36,1.5,0,0,.6,DONG),ong(.27,2.6,0,0,1.5,THEP),ong(.2,4.6,0,0,1.6,0x79848a),ong(.26,.55,0,0,5.85,DONG),ong(.15,.04,0,0,6.38,TOI)])
  const thap2=L([thapC(DONG,DONGD,4.6,4.8,2.2),hai(f=>[hop(.5,.5,.8,f*2.25,1.4,-.8,DONGD),hop(.7,.12,1,f*1,2.22,-.9,0xd0a262)]),hop(2.9,.8,.3,0,1,1.75,DONGD)]),nong2=L([ong(.3,1.2,0,0,.4,DONGD),ong(.19,4.7,0,0,.4,THEP),ong(.25,.5,0,0,4.7,TOI)])
  const pk=L([tru(.95,1.02,.3,0,.15,0,DONG,12),hop(.24,1.15,.95,.72,.85,-.05,DONG),hop(.24,1.15,.95,-.72,.85,-.05,DONG),hop(1.4,.22,.8,0,.42,-.1,DONGD)])
  const pkSung=L([khoi(1.1,1.35,.9,1.05,.9,0,-.4,-.2,s),hop(.5,.3,.5,0,.62,-.3,t),...[0,1,2,3,4,5].map(i=>ong(.07,2,Math.sin(i*1.047)*.18,Math.cos(i*1.047)*.18,.45,TOI)),ong(.28,.16,0,0,1.25,THEP),ong(.28,.12,0,0,2.2,DONG)])
  // ụ pháo kép: hộp thép kín hai nòng
  const pk2=L([tru(.8,.85,.25,0,.12,0,t,12),khoi(1.5,1.5,1.15,1,1.25,0,.2,-.1,n,-.12),hop(.9,.06,.6,0,1.47,-.25,s)]),pkSung2=L([hai(f=>[ong(.15,.6,f*.33,-.15,.35,t),ong(.08,1.75,f*.33,-.15,.5,TOI)])])
  return{truoc:L(truoc),sau:L(sau),thap,nong,thap2,nong2,pk,pkSung,pk2,pkSung2,rada:L([hop(3.4,.75,.4,0,.55,0,s),hop(3.5,.1,.5,0,.95,0,t),hop(.3,.5,.3,0,.15,0,t)])}
}
