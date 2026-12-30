// KHU TRỤC PHÁO HẠM: dựng theo bản vẽ của người dùng (27/12/2026). Hai tháp mũi xếp bậc thang (3 nòng dưới, 1 nòng trên), một tháp 2 nòng ở đuôi,
// bốn bệ pháo phòng không nòng xoay màu vàng đồng, tháp radar hình chóp tám cạnh, hai khối ống khói vát. Bệ ngư lôi nằm trong khe giữa hai ống khói.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {hop,tru,ong,khoi,cau,doi,vat,tam8,moiTL,moiNL} from './khoi-dung.js'
const DONG=0xb08a45,DONGD=0x7d6130,THEP=0x43494d,TOI=0x24292c,KINH=0x22323b
const L=o=>mergeGeometries(o.map(g=>g.index?g.toNonIndexed():g))
// chỗ đặt của từng thứ, phần vẽ dùng chung với KHUNG.ph trong nao.mjs. cat: chỗ thân gãy đôi
export const VEPH={cat:-3.1,thapY:[3.62,4.55,2.62],thapC:[1,.94,1],nongX:[[-.78,0,.78],[0],[-.5,.5]],nongC:[1,1.32,1.08],nongDai:4.7,ongY:2.75,ongC:.8,pkY:[4.62,4.62,4.72,4.72],rada:[[0,7.75,4.35,.42],[0,6.55,-9.9,.42]],khoi:[0,7.2,-7.6]}
// mặt cắt vỏ: [z, nửa rộng ở mớn nước, nửa rộng ở gờ gãy, cao gờ gãy, nửa rộng boong, cao boong]
const CAT=[[-24.6,2,2.75,1.35,2.6,2.4],[-23.6,2.4,3.3,1.35,3.1,2.42],[-16.6,2.9,3.95,1.45,3.75,2.5],[-13.8,3,3.65,1.5,3.45,2.55],[-3.1,3.15,3.65,1.55,3.5,2.6],[-1,3.2,4.05,1.65,3.9,2.65],[1.5,3.15,4.1,1.75,3.95,2.7],[5.5,2.85,3.75,1.9,3.6,2.85],[11.4,2.05,2.95,2.2,3.15,3.15],[15.6,1.3,2.25,2.55,2.75,3.45],[19.6,.55,1.25,2.9,1.85,3.85],[22.8,.12,.42,3.3,.85,4.2],[24.6,.02,.05,3.7,.07,4.45]]
function vo(a,b,than,boong,phe){
  const S=CAT.filter(c=>c[0]>=a-1e-6&&c[0]<=b),P=[],C=[],m=new T.Color(than),duoi=m.clone().multiplyScalar(.8),day=m.clone().multiplyScalar(.3),mb=new T.Color(boong),vien=m.clone().multiplyScalar(1.12)
  const tg=(p,q,r,c)=>{P.push(...p,...q,...r);for(let i=0;i<3;i++)C.push(c.r,c.g,c.b)},tu=(p,q,r,s,c)=>{tg(p,q,r,c);tg(p,r,s,c)}
  // sống mũi xiên: càng xuống thấp càng lùi về sau
  const D=([z,w,k,ky,d,y],s)=>{const X=h=>z>19?19+(z-19)*(.3+.7*Math.max(0,(h-.35)/(y-.35))):z;return[[s*w*.6,-3],[s*w,.35],[s*k,ky],[s*(k+(d-k)*.6),ky+(y-ky)*.6],[s*d,y]].map(([x,h])=>[x,h,X(h)])},M=[day,duoi,m,phe]
  for(let i=1;i<S.length;i++)for(const s of[1,-1]){const A=D(S[i-1],s),B=D(S[i],s);for(let k=0;k<4;k++){const c=k===3&&S[i-1][0]>=15?m:M[k];s>0?tu(A[k],A[k+1],B[k+1],B[k],c):tu(A[k],B[k],B[k+1],A[k+1],c)}}
  for(let i=1;i<S.length;i++){const A=S[i-1],B=S[i],e=.24,f=(s,t)=>[s[0],s[5],t];tu([-A[4],A[5],A[0]],[-B[4],B[5],B[0]],[B[4],B[5],B[0]],[A[4],A[5],A[0]],mb);for(const s of[1,-1]){const p=[s*A[4],A[5]+.02,A[0]],q=[s*B[4],B[5]+.02,B[0]],r=[s*Math.max(0,B[4]-e),B[5]+.02,B[0]],t=[s*Math.max(0,A[4]-e),A[5]+.02,A[0]];s>0?tu(p,t,r,q,vien):tu(p,q,r,t,vien)}}
  for(const[c,dau]of[[S[0],0],[S[S.length-1],1]]){const A=D(c,-1),B=D(c,1);for(let k=0;k<4;k++)dau?tu(A[k],B[k],B[k+1],A[k+1],M[Math.min(k,2)]):tu(A[k],A[k+1],B[k+1],B[k],M[Math.min(k,2)])}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();return g}
export function dungPH(than,boong,mauPhe){
  const n=new T.Color(than),s=n.clone().multiplyScalar(1.14),t=n.clone().multiplyScalar(.68),bd=new T.Color(boong).multiplyScalar(1.05),ph=mauPhe,trang=0xd9dcd4,hai=f=>[1,-1].flatMap(f)
  // vòng kính đài chỉ huy: cùng đường viền với khối, nhô ra một chút
  const KH=[[1.35,6.35],[2.5,5],[2.75,3],[2,1]],no=(P,k)=>P.map(([x,z])=>[x*(1+k),z+(z-3.6)*k])
  const truoc=[vo(-3.1,30,n,bd,ph),
    // bậc nâng tháp B, tấm chắn sóng chữ V ở mũi
    vat(doi([[1.25,12.1],[2.15,11],[2.75,6.8]]),3,doi([[1.15,11.8],[1.95,10.8],[2.45,6.8]]),4.22,n,bd),tru(1.45,1.55,.4,0,3.5,14.6,t,16),tru(1.4,1.5,.4,0,4.35,9.3,t,16),
    ...hai(f=>[hop(2.5,.62,.12,f*1.12,3.95,17.55,t,0,f*.62),hop(.28,.24,.5,f*1.1,4.1,20.4,t),hop(.28,.24,.5,f*2.5,3.4,13.6,t),hop(.7,.14,.5,f*2.45,3.2,11.5,t)]),hop(.5,.3,.9,0,4.12,20.6,t),
    ...hai(f=>moiTL(f,2.35,3.17,12.5,s,t,.8)),
    // khối đài chỉ huy liền với vỏ, rồi tầng kính, rồi tháp radar
    vat(doi([[1.9,8],[3.5,5.6],[3.92,1.6],[3.85,-.2]]),2.72,doi([[1.6,7],[2.95,5],[3.15,1.6],[3.05,.1]]),5.5,n,bd),
    vat(doi(KH),5.5,doi(no(KH,-.06)),6.75,s,bd),vat(doi(no(KH,.035)),5.98,doi(no(KH,.01)),6.42,KINH),
    ...hai(f=>[hop(1.5,.14,1.3,f*3.05,5.55,3.6,t),khoi(.5,.7,.35,.5,.75,f*3.1,5.6,3.7,s),ong(.07,.9,f*3.1,6.1,3.9,TOI),cau(.46,f*1.85,7.55,1.9,s),tru(.3,.42,.75,f*1.85,7,1.9,t,8)]),
    vat(tam8(4,4.3,1.2,1.7),6.7,tam8(1.25,1.35,.38,1.5),11.4,n,t),vat(tam8(1.35,1.45,.4,1.5),11.4,tam8(.8,.85,.25,1.45),12.7,s,TOI),tru(.05,.08,2,0,13.6,1.4,TOI,5),hop(2.6,.1,.12,0,11.55,1.5,t),
    // bốn tấm radar phẳng áp vào bốn mặt vát của tháp
    ...[Math.PI/4,-Math.PI/4,Math.PI*.75,-Math.PI*.75].map(a=>hop(.95,1.25,.1,Math.sin(a)*1.3,8.95,1.62+Math.cos(a)*1.38,0xc3cbcd,-.27,a,0).applyMatrix4(new T.Matrix4())),
    khoi(1.7,1.5,1.2,1.1,.95,0,6.7,4.4,n),cau(.4,1.6,7.15,5,s),
    // sàn hai bệ phòng không trước, ống khói một
    vat(doi([[3.85,-.2],[3.6,-2],[3.2,-2.9]]),2.65,doi([[3.4,0],[3.15,-1.9],[2.8,-2.7]]),4.35,n,bd),...hai(f=>tru(.95,1.05,.3,f*2.45,4.45,-1.3,DONGD,8)),
    vat(tam8(2.9,2.9,.5,-1.4),4.35,tam8(2.05,1.9,.35,-1.75),7.15,n,ph),hop(1.55,.1,1.4,0,7.18,-1.75,TOI),hop(.12,.14,1.4,0,7.22,-1.75,t),hop(1.55,.14,.12,0,7.22,-1.75,t),
    ...hai(f=>[hop(.05,.6,.42,f*1.36,5.6,-1.2,KINH,0,0,f*.16),hop(.05,.6,.42,f*1.36,5.6,-1.8,KINH,0,0,f*.16),hop(.05,1.1,.8,f*3.62,4,4.2,t,0,0,f*.27),hop(.05,.9,.55,f*2.62,3.65,8.4,t,0,0,f*.2)])]
  const sau=[vo(-30,-3.1,n,bd,ph),tru(1.3,1.4,.3,0,2.68,-4.7,t,14),
    ...hai(f=>[hop(.7,.5,1.6,f*3.05,2.85,-4.7,t),hop(.55,.4,1.1,f*3.05,2.8,-7,t),hop(.8,.16,.55,f*2.95,2.7,-9.4,t),hop(.3,.24,.5,f*3.05,2.66,-15.2,t),hop(.3,.24,.5,f*2.75,2.55,-22.8,t)]),
    // ống khói hai: đầu vát xiên, bốn miệng xả; khối sau thấp hơn mang ăng ten đĩa
    vat(doi([[1.7,-6.6],[2.55,-7.4],[2.6,-11]]),2.55,doi([[1.6,-6.8],[2.4,-7.5],[2.45,-11]]),3.6,n,bd),
    vat(tam8(3.3,3.1,.55,-8.1),3.6,tam8(2.4,2.1,.4,-7.95),6.75,n,ph),hop(1.9,.12,1.65,0,6.78,-7.95,TOI),...hai(f=>[tru(.36,.36,.26,f*.45,6.9,-7.55,THEP,10),tru(.36,.36,.26,f*.45,6.9,-8.35,THEP,10),hop(.05,.6,1.1,f*1.45,5.3,-8,KINH,0,0,f*.14)]),
    vat(tam8(2.7,2.1,.4,-10.1),3.6,tam8(2,1.5,.3,-10.05),5.75,n,bd),tru(.22,.34,.6,0,6,-9.9,t,8),
    // khối thượng tầng sau: hai bệ phòng không, giữa là khay tên lửa phòng không bốn ống
    vat(doi([[2.9,-10.9],[3.3,-11.5],[3.3,-14]]),2.55,doi([[2.75,-11],[3.05,-11.5],[3,-13.6]]),4.45,n,bd),...hai(f=>[tru(.95,1.05,.3,f*2.05,4.55,-12.3,DONGD,8),hop(.05,.85,.5,f*3.2,3.5,-12.9,t,0,0,f*.13)]),
    khoi(1.5,2.1,1.4,1.9,.35,0,4.45,-12.3,t),...hai(f=>[-.42,.42].map(z=>hop(.58,.5,.76,f*.33,4.98,-12.3+z,s))).flat(),...hai(f=>[-.42,.42].map(z=>hop(.4,.06,.56,f*.33,5.25,-12.3+z,ph))).flat(),
    ...hai(f=>moiNL(f,1.55,2.4,-24.1,t,.85)),
    // boong đuôi: tháp X trong khung kẻ, khung màu phe để nhìn từ trên biết tàu ai
    tru(1.45,1.55,.3,0,2.6,-17.4,t,16),...hai(f=>hop(.16,.05,6.6,f*2.15,2.54,-17.6,trang)),hop(4.4,.05,.16,0,2.54,-20.9,trang),hop(4.4,.05,1.3,0,2.5,-22.1,ph),hop(.6,.1,.6,-1.5,2.58,-14.7,t)]
  const thap=L([tru(1.5,1.55,.34,0,-.05,0,t,16),vat(tam8(3.2,3.5,.75),.12,tam8(3.3,3.5,.8),.75,s),vat(tam8(3.3,3.5,.8),.75,tam8(2.45,2.4,.65,-.25),1.72,s,n),hop(2.3,.62,.5,0,.85,1.6,DONGD,-.25),hop(.7,.12,.6,.55,1.75,-.5,t),hop(.4,.16,.4,-.7,1.77,-.1,t),hop(.05,.45,.8,1.6,.95,-.5,t,0,0,.3),hop(.05,.45,.8,-1.6,.95,-.5,t,0,0,-.3)])
  // nòng: gốc và đầu nòng màu đồng như bản vẽ, thân nòng màu thép
  const nong=L([ong(.29,.95,0,0,0,DONG),ong(.19,3.5,0,0,.9,THEP),ong(.24,.9,0,0,1.6,0x596065),ong(.27,.42,0,0,4.28,DONG),ong(.13,.03,0,0,4.7,TOI)])
  // bệ phòng không: chân và hai tay đỡ quay ngang; cụm nòng xoay ngóc lên xuống riêng
  const pkDe=L([tru(.72,.82,.32,0,.16,0,DONG,8),hop(.2,1.05,.75,.66,.8,-.05,DONG),hop(.2,1.05,.75,-.66,.8,-.05,DONG),hop(1.3,.2,.6,0,.38,-.1,DONGD)])
  const pkSung=L([khoi(1.05,1.25,.85,.95,.85,0,-.38,-.2,s),cau(.36,0,.55,-.2,0xdfe4e2),tru(.34,.34,1,0,-.5,-.15,THEP,8).applyMatrix4(new T.Matrix4()),...[0,1,2,3,4,5].map(i=>ong(.065,1.75,Math.sin(i*1.047)*.17,Math.cos(i*1.047)*.17,.4,TOI)),ong(.27,.16,0,0,1.15,THEP),ong(.27,.12,0,0,2,DONG)])
  const ongNL=L([tru(1.1,1.2,.34,0,.15,0,t,12),...[-1,0,1].flatMap(i=>[ong(.38,6,i*.84,.72,-3,s),ong(.29,.1,i*.84,.72,2.96,TOI),hop(.8,.1,.28,i*.84,1.08,1.4,ph),hop(.8,.1,.28,i*.84,1.08,-1.4,t)]),khoi(2.6,1.3,2,.9,.6,0,.95,0,n)])
  const rada=L([hop(2.6,1.5,.18,0,1.1,.25,s,-.25),hop(1.8,.9,.2,0,1.1,.36,t,-.25),hop(.3,1,.3,0,.4,0,t),ong(.08,.9,0,1.1,.3,TOI)])
  return{truoc:L(truoc.flat()),sau:L(sau.flat()),thap,nong,pk:pkDe,pkSung,ong:ongNL,rada}
}
