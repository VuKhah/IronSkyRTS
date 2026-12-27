// TÀU TÊN LỬA X-24: dựng theo bản vẽ thứ hai của người dùng (27/12/2026). Mũi kim, hai cánh nhỏ ở mũi, hông phình rộng hơn mặt boong,
// sơn ngụy trang mảng gãy. Boong mũi và boong đuôi là các mảng ống phóng chìm; tên lửa hạng nặng nằm trong bốn hộp màu đồng nghiêng hai mạn.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {hop,tru,ong,khoi,cau,doi,vat,tam8,moiTL} from './khoi-dung.js'
const DONG=0xb08a45,DONGD=0x7d6130,CAM=0xb0683a,CAMD=0x74401f,THEP=0x4a5156,TOI=0x22272a,KINH=0x22323b,VLS=0x4d6a83,VLSD=0x2c3b48,TRANG=0xd9dcd4
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),L=o=>mergeGeometries(o.flat(9).map(g=>g.index?g.toNonIndexed():g))
export const VETL={cat:-4.5,thapY:[3.5,4.75],thapC:[.86,.6],nongX:[[0],[0]],nongC:[1,1],nongDai:4.4,ongY:0,ongC:1,pkY:[6.5,6.5],rada:[[0,11.25,1.5,.55]],khoi:[0,8,-1.7]}
// mảng ống phóng: [z, x giữa, rộng ngang, dài dọc, số ô ngang, số ô dọc]
const MANG=[[11.75,0,2.2,2.5,4,4],[8.85,0,2.2,2.5,4,4],...[1,-1].flatMap(f=>[[-10.7,f*1.75,2.7,2.4,4,4],[-13.5,f*1.75,2.7,2.4,4,4],[-16.3,f*1.45,2.05,2.4,3,4],[-19.1,f*1.45,2.05,2.4,3,4],[-21.9,f*1.45,2.05,2.4,3,4]])]
// mặt cắt: [z, nửa rộng mớn nước, nửa rộng gờ, cao gờ, nửa rộng boong, cao boong]
const CAT=[[-24.2,2.5,3.5,1.35,3.1,3.35],[-23.1,3.1,4.65,1.35,3.75,3.35],[-17.2,3.5,4.8,1.35,3.9,3.35],[-15.6,3.6,5.8,1.4,3.95,3.35],[-13.1,3.6,5.8,1.4,3.95,3.35],[-11.4,3.6,4.8,1.4,4,3.35],[-8,3.7,4.95,1.4,4.15,3.35],[-6,3.7,5.9,1.45,4.3,3.35],[.1,3.5,5.9,1.45,4.2,3.35],[6.2,2.5,3.35,1.7,2.95,3.35],[11.8,1.65,2.55,1.95,2.15,3.4],[13.1,1.45,3.6,2.1,1.98,3.42],[13.9,1.35,3.6,2.1,1.88,3.43],[16.6,.95,1.85,2.3,1.5,3.46],[21,.3,.75,2.8,.75,3.52],[24.6,.02,.05,3.3,.06,3.6]]
const mc=z=>{let i=1;while(i<CAT.length-1&&CAT[i][0]<z)i++;const a=CAT[i-1],b=CAT[i],u=Math.min(1,Math.max(0,(z-a[0])/(b[0]-a[0])));return a.map((v,k)=>v+(b[k]-v)*u)}
// nửa bề ngang của vỏ ở độ cao y, để dán chữ và cửa hông đúng lên mặt nghiêng
const hong=(z,y)=>{const[,w,k,ky,d,t]=mc(z);return y<ky?w+(k-w)*(y-.35)/(ky-.35):k+(d-k)*(y-ky)/(t-ky)}
const so=(a,b,c)=>{const s=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return s-Math.floor(s)}
// sơn ngụy trang: chẻ nhỏ mặt rồi tô theo mảng gần nhất. Mặt ngửa lên trời giữ màu boong, trừ khi ca = true
// co: mảng to nhỏ, tàu lớn dùng số lớn hơn
export function son(g,mau,lan=5,ca=false,co_=1){
  g=g.index?g.toNonIndexed():g;const p=g.attributes.position,c=g.attributes.color,P=[],C=[],v=i=>V().fromBufferAttribute(p,i),n=V(),t=V()
  const mang=q=>{let b=9e9,m=0;const x=(q.x/3.1+q.y/4)/co_,y=q.y/2.1/co_,z=q.z/3.4/co_;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const X=Math.floor(x)+i,Y=Math.floor(y)+j,Z=Math.floor(z)+k,d=Math.abs(X+so(X,Y,Z)-x)+Math.abs(Y+so(Y,Z,X)-y)+Math.abs(Z+so(Z,X,Y)-z);if(d<b)b=d,m=so(X+9,Y+5,Z+3)}return mau[m<.4?0:m<.74?1:2]}
  // chỉ chẻ tiếp khi ba góc, ba cạnh và tâm không cùng một mảng màu: mép mảng thì mịn mà con tàu vẫn nhẹ
  const mot=(a,b,d)=>{const m=mang(a);for(const[i,j,k]of[[0,1,0],[0,0,1],[.5,.5,0],[0,.5,.5],[.5,0,.5],[.34,.33,.33]])if(mang(t.set(0,0,0).addScaledVector(a,i).addScaledVector(b,j).addScaledVector(d,k))!==m)return false;return true}
  const che=(a,b,d,k,co)=>{const dai=Math.max(a.distanceTo(b),b.distanceTo(d),d.distanceTo(a));if(k&&dai>.42*co_&&(dai>2.2*co_||!mot(a,b,d))){const x=a.clone().lerp(b,.5),y=b.clone().lerp(d,.5),z=d.clone().lerp(a,.5);che(a,x,z,k-1,co);che(x,b,y,k-1,co);che(z,y,d,k-1,co);che(x,y,z,k-1,co);return}const m=co||mang(t.copy(a).add(b).add(d).divideScalar(3));for(const q of[a,b,d]){P.push(q.x,q.y,q.z);C.push(m.r,m.g,m.b)}}
  for(let i=0;i<p.count;i+=3){const a=v(i),b=v(i+1),d=v(i+2);n.copy(b).sub(a).cross(d.clone().sub(a)).normalize();const giu=!ca&&n.y>.93;che(a,b,d,giu?0:lan,giu?new T.Color(c.getX(i),c.getY(i),c.getZ(i)):null)}
  const r=new T.BufferGeometry();r.setAttribute('position',new T.Float32BufferAttribute(P,3));r.setAttribute('color',new T.Float32BufferAttribute(C,3));r.computeVertexNormals();return r}
function vo(a,b,mau,boong,phe){
  const Z=[a];for(const c of CAT)if(c[0]>a&&c[0]<b)Z.push(c[0]);Z.push(b);const N={s:[],d:[],b:[],v:[]},tu=(o,p,q,r,s)=>o.push(...p,...q,...r,...p,...r,...s)
  const D=(z,s)=>{const[,w,k,ky,d,y]=mc(z),X=h=>z>19?19+(z-19)*(.42+.58*Math.max(0,(h-.35)/(y-.35))):z;return[[w*.6,-3],[w,.35],[k,ky],[k+(d-k)*.86,ky+(y-ky)*.86],[d,y]].map(([x,h])=>[s*x,h,X(h)])}
  for(let i=1;i<Z.length;i++){const z0=Z[i-1],z1=Z[i];for(const s of[1,-1]){const A=D(z0,s),B=D(z1,s);for(let k=0;k<4;k++){const o=k===0?N.d:k===3&&z0<16?N.v:N.s;s>0?tu(o,A[k],A[k+1],B[k+1],B[k]):tu(o,A[k],B[k],B[k+1],A[k+1])}}const A=D(z0,1)[4],B=D(z1,1)[4];tu(N.b,[-A[0],A[1],A[2]],[-B[0],B[1],B[2]],B,A)}
  for(const[z,dau]of[[a,0],[b,1]]){const A=D(z,-1),B=D(z,1);for(let k=0;k<4;k++){const o=k?N.s:N.d;dau?tu(o,A[k],B[k],B[k+1],A[k+1]):tu(o,A[k],A[k+1],B[k+1],B[k])}}
  const kh=(P,c)=>{const g=new T.BufferGeometry(),C=new Float32Array(P.length);for(let i=0;i<P.length;i+=3)C.set([c.r,c.g,c.b],i);g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.computeVertexNormals();return g}
  return[son(kh(N.s,mau[0]),mau,6,true),kh(N.d,mau[0].clone().multiplyScalar(.28)),kh(N.b,boong),N.v.length?kh(N.v,phe):[]]}
// chữ X-24 ở hai bên mũi, ghép từ ô vuông
const CHU={X:['101','101','010','101','101'],'-':['000','000','111','000','000'],2:['111','001','111','100','111'],4:['101','101','111','001','001']}
function chu(c,z0,y0,o){const R=[];for(const f of[1,-1])[...c].forEach((k,i)=>CHU[k].forEach((h,j)=>[...h].forEach((b,q)=>{if(b!=='1')return;const cot=i*4+q,z=f>0?z0-cot*o:z0-(c.length*4-2-cot)*o,y=y0-j*o*1.1,[,,k2,ky,d,t]=mc(z),e=.02;R.push(hop(.05,o*1.2,o*1.04,f*(hong(z,y)+.02),y,z,TRANG,0,f*Math.atan2(hong(z-e,y)-hong(z+e,y),2*e),f*Math.atan2(k2-d,t-ky)))})));return R}
export function dungTL(than,boong,mauPhe){
  const n=new T.Color(than),s=n.clone().multiplyScalar(1.13),t=n.clone().multiplyScalar(.62),bd=new T.Color(boong),mau=[n,n.clone().multiplyScalar(.52),n.clone().multiplyScalar(1.3)],ph=mauPhe,hai=f=>[1,-1].map(f)
  const mang=([z,x,w,d,a,b])=>{const R=[hop(w+.14,.1,d+.14,x,3.4,z,VLSD)],p=w/a,q=d/b;for(let i=0;i<a;i++)for(let j=0;j<b;j++){const X=x+(i-(a-1)/2)*p,Z=z+(j-(b-1)/2)*q;R.push(hop(p*.84,.12,q*.84,X,3.47,Z,VLS),hop(p*.5,.03,q*.5,X,3.54,Z,0x64839c))}return R}
  const den=(x,z,c)=>hop(.2,.1,.2,x,3.42,z,c)
  // hộp tên lửa hạng nặng: ngả ra ngoài mạn, hai nắp ở mặt ngoài
  const hopNang=(f,z)=>{const M=new T.Matrix4().makeRotationZ(-f*.42).setPosition(f*3.62,4.05,z),G=[hop(1.35,.95,1.3,0,0,0,CAM),hop(1.42,.14,.16,0,.42,.45,CAMD),hop(1.42,.14,.16,0,.42,-.45,CAMD),hop(.06,.8,.56,f*.69,0,.32,CAMD),hop(.06,.8,.56,f*.69,0,-.32,CAMD),hop(.05,.5,.34,f*.73,0,.32,0xd58a55),hop(.05,.5,.34,f*.73,0,-.32,0xd58a55)];return G.map(g=>g.applyMatrix4(M)).concat(hop(.9,.35,1.4,f*3.5,3.5,z,t))}
  // khoang ngư lôi hông: hốc tối, ba ống nằm dọc, hơi chếch như bản vẽ
  const khoang=f=>[hop(.1,1.7,3.7,f*2.62,4.25,-2.5,TOI),hop(1.6,.08,3.7,f*3.35,3.4,-2.5,TOI),...[0,1,2].map(i=>ong(.27,3.1,f*(3.0+i*.1),3.75+i*.46,-4.05,i===1?s:0x8f989c,-.05)),...[0,1,2].flatMap(i=>[-3.2,-1.8].map(z=>hop(.62,.1,.16,f*(3.0+i*.1),3.75+i*.46+.24,z,THEP))),hop(.12,.7,.12,f*4,3.7,-.8,t),hop(.12,.7,.12,f*4,3.7,-4.2,t),hop(.07,.07,3.4,f*4,4.05,-2.5,t)]
  const KH=[[1.15,5.05],[2.35,3.5],[2.75,1.6],[2.75,-.6]],no=(P,k)=>P.map(([x,z])=>[x*(1+k),z+(z-1.5)*k])
  const truoc=[vo(-4.5,24.6,mau,bd,ph),MANG.slice(0,2).map(mang),chu('X-24',18.7,3.14,.155),
    // boong mũi: cửa neo, gờ chắn sóng, cọc buộc, nắp hầm
    tru(1.05,1.12,.2,0,3.5,14.7,t,14),hop(.8,.08,.7,0,3.52,18.9,t),hop(.7,.08,.6,0,3.48,16.9,t),hai(f=>[hop(.2,.2,.45,f*.95,3.55,18.6,t),hop(.2,.2,.45,f*1.45,3.52,15.6,t),hop(.2,.18,.45,f*1.95,3.48,10.3,t),hop(.12,.08,5.6,f*1.4,3.46,10.3,TRANG),hop(.06,.5,.4,f*(hong(18.3,1.6)+.01),1.6,18.3,TOI,0,f*.25,-f*.3)]),
    // bậc nâng khẩu pháo nhỏ trước đài chỉ huy
    son(vat(doi([[.9,7.8],[1.9,6.7],[2.8,5.2]]),3.35,doi([[.75,7.5],[1.45,6.5],[2.2,5.2]]),4.55,n,bd),mau),tru(.75,.82,.25,0,4.62,6.75,t,12),
    // thân đài chỉ huy, hai vai thấp hai bên mang mồi dẫn tên lửa
    son(vat(doi([[1.5,6],[2.95,4.7],[3.3,2.6],[2.9,-.6]]),3.35,doi([[1.25,5.3],[2.5,3.9],[2.85,1.9],[2.85,-.6]]),6.2,n,bd),mau),
    hai(f=>son(vat([[f*2.4,3.4],[f*3.5,2.7],[f*4.1,1],[f*4.15,-.6],[f*2.4,-.6]],3.35,[[f*2.4,3.1],[f*3.3,2.5],[f*3.85,1],[f*3.9,-.6],[f*2.4,-.6]],4.62,n,bd),mau)),
    // vòng kính cầu tàu
    vat(doi(no(KH,.05)),5.42,doi(no(KH,.02)),5.86,KINH),hai(f=>[0,1,2,3].map(i=>hop(.05,.3,.34,f*2.92,5.62,1-i*.5,0x3d5663))),
    // tầng giữa: phòng hẹp thon về sau, hai chỏm cầu radar
    son(vat(doi([[1,4.2],[2.05,2.8],[2.25,.4],[2.1,-.6]]),6.2,doi([[.8,3.5],[1.65,2.4],[1.8,.4],[1.8,-.6]]),7.45,n,bd),mau),
    hai(f=>[tru(.42,.55,.5,f*2.05,6.5,1.35,t,10),cau(.6,f*2.05,7.1,1.35,s)]),cau(.32,0,6.75,4.35,s),tru(.2,.3,.4,0,6.4,4.35,t,8),
    // cột buồm: chân chóp kín, trên là giàn thanh, tầng xà mang ăng ten
    son(vat(tam8(2.9,3,.8,1.5),7.45,tam8(1.05,1.1,.3,1.35),10,n,t),mau),hop(1.2,1.2,.1,0,8.7,2.62,0xb9c2c5,-.32),cau(.42,0,8.65,2.4,s),
    hop(3.6,.12,.16,0,9.7,1.4,t),hop(2.7,.12,.16,0,10.45,1.3,t),hai(f=>[hop(.09,1.5,.09,f*.38,10.6,1.65,t,-.1,0,f*.16),hop(.09,1.5,.09,f*.38,10.6,.95,t,.1,0,f*.16),tru(.12,.12,.4,f*1.7,9.95,1.4,s,6),tru(.1,.1,.34,f*1.25,10.7,1.3,s,6)]),tru(.42,.42,.12,0,11.2,1.4,t,10),
    tru(.06,.1,2.6,0,12.2,.55,t,6),hop(1.3,.07,.07,0,12.5,.55,t),hop(.9,.07,.07,0,13,.55,t),tru(.02,.04,4.2,1.6,8.7,-.45,TOI,5),
    // khoang ngư lôi giữa tàu: thân thắt lại chừa hốc, trên có mái
    vat(doi([[2.6,-.6],[2.6,-4.5]]),3.35,doi([[2.6,-.6],[2.6,-4.5]]),5.1,n,bd),son(vat(doi([[4.05,-.6],[4,-4.5]]),5.1,doi([[2.9,-.6],[3,-4.5]]),6.2,n,bd),mau),hai(khoang),
    // hộp ống khói: bốn miệng xả chìm, vành màu phe
    vat(doi([[1.45,-.6],[1.45,-4.2]]),6.2,doi([[1.25,-.6],[1.25,-3.8]]),7.4,n,ph),hop(2.1,.06,2.8,0,7.42,-2.2,TOI),hai(f=>[tru(.36,.36,.2,f*.5,7.48,-1.35,THEP,10),khoi(.8,1.1,.7,1,.16,f*.5,7.42,-2.75,THEP),hop(.05,.4,1.7,f*1.38,6.8,-2.2,KINH,0,0,f*.16)]),hai(f=>moiTL(f,3.35,4.62,1.35,s,t))]
  const sau=[vo(-24.2,-4.5,mau,bd,ph),MANG.slice(2).map(mang),
    son(vat(doi([[2.75,-4.5],[2.75,-8],[2.45,-9]]),3.35,doi([[2.6,-4.5],[2.6,-7.7],[2.3,-8.5]]),6.2,n,bd),mau),vat(doi([[3,-4.5],[2.95,-4.9]]),5.1,doi([[2.95,-4.5],[2.7,-4.9]]),6.2,n,bd),
    hai(f=>[hopNang(f,-5.75),hopNang(f,-7.45),tru(.78,.9,.5,f*1.55,6.4,-7,DONGD,8),hop(.05,.36,.3,f*2.7,5.3,-6.2,KINH),hop(.05,.36,.3,f*2.7,5.3,-6.8,KINH),hop(.1,.1,3.6,f*2.5,6.3,-6.6,t)]),hop(1.1,.12,1.6,0,6.24,-5.6,t),cau(.3,.8,6.45,-4.9,s),tru(.02,.04,4.2,-1.2,8.2,-5.6,TOI,5).applyMatrix4(new T.Matrix4()),hop(2.2,1.6,.06,0,4.3,-8.86,t,.18),
    // boong đuôi: viền trắng, vạch đứt, đèn boong
    hai(f=>[hop(.1,.05,14.2,f*3.45,3.39,-16.3,TRANG),den(f*3.1,-9.7,0xf2c84b),den(f*3.1,-12.6,0xe05038),den(f*3.1,-17.9,0xf2c84b),den(f*3.05,-23,0xe05038)]),hop(6.9,.05,.1,0,3.39,-23.4,TRANG),hop(6.9,.05,.1,0,3.39,-9.25,TRANG),Array.from({length:12},(_,i)=>hop(.34,.05,.1,(i-5.5)*.58,3.39,-17.7,TRANG)),
    // cửa xuồng hai hông, mỗi bên một chiếc xuồng nằm trong hốc
    hai(f=>[hop(.12,1.25,3,f*(hong(-19.3,2.35)-.02),2.35,-19.3,TOI,0,0,f*.4),hop(.5,.34,2.3,f*(hong(-19.3,2.2)+.05),2.15,-19.3,0xa9b1b3),hop(.34,.3,.6,f*(hong(-19.3,2.2)),2.45,-19.6,s),hop(.08,.5,2.6,f*(hong(-12.4,2.5)+.01),2.5,-12.4,t,0,0,f*.7),hop(.3,.2,.6,f*3.72,3.44,-14.8,t),hop(.3,.2,.6,f*3.72,3.44,-21.2,t)]),
    // hai khe thả mồi dẫn ngư lôi ở mép đuôi
    hai(f=>[hop(.95,.34,1.1,f*2.3,3.5,-23.75,THEP),hop(.7,.2,.2,f*2.3,3.52,-24.28,TOI),tru(.17,.17,.75,0,0,0,DONG,8).applyMatrix4(new T.Matrix4().makeRotationX(Math.PI/2).setPosition(f*2.3,3.72,-23.85)),hop(.1,.2,1.2,f*1.78,3.7,-23.75,t),hop(.1,.2,1.2,f*2.82,3.7,-23.75,t)]),Array.from({length:3},(_,i)=>hop(.9,.12,.4,(i-1)*1.05,3.36,-24.1,t))]
  const thap=L([tru(1.15,1.2,.25,0,0,0,t,14),vat(tam8(2.2,2.9,.35,-.1),.1,tam8(2.35,2.7,.4,-.15),.62,s),vat(tam8(2.35,2.7,.4,-.15),.62,tam8(1.35,1.5,.3,-.5),1.65,s,n),hop(.6,.6,.45,0,.85,1.25,THEP),hop(.5,.1,.5,0,1.7,-.55,t)])
  const nong=L([ong(.24,.7,0,0,0,THEP),ong(.13,3.4,0,0,.6,TOI),ong(.18,.7,0,0,1.2,0x5b6367),ong(.18,.36,0,0,4.04,THEP)])
  const pk=L([tru(.72,.82,.32,0,.16,0,DONG,8),hop(.2,1.05,.75,.66,.8,-.05,DONG),hop(.2,1.05,.75,-.66,.8,-.05,DONG),hop(1.3,.2,.6,0,.38,-.1,DONGD)])
  const pkSung=L([khoi(1.05,1.25,.85,.95,.85,0,-.38,-.2,s),cau(.36,0,.55,-.2,0xdfe4e2),tru(.34,.34,1,0,-.5,-.15,THEP,8),...[0,1,2,3,4,5].map(i=>ong(.065,1.75,Math.sin(i*1.047)*.17,Math.cos(i*1.047)*.17,.4,TOI)),ong(.27,.16,0,0,1.15,THEP),ong(.27,.12,0,0,2,DONG)])
  return{truoc:L(truoc),sau:L(sau),thap,nong,pk,pkSung,rada:L([hop(3.4,.75,.4,0,.55,0,s),hop(3.5,.1,.5,0,.95,0,t),hop(.3,.5,.3,0,.15,0,t)])}
}
