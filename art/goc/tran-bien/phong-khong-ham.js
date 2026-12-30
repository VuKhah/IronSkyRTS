// PHÒNG KHÔNG HẠM (bản 2): người dùng tả bằng chữ (27/12/2026), ảnh chỉ tham khảo nên khung do Claude nghĩ.
// Bản 1 (mũi chẻ đôi) bị bỏ: đài cầu đứng trước chắn hướng bắn của pháo, thân bè xấu.
// Bản 2, 3 (ba thân có phao rời, hai ống nối, pháo ẩn) cũng bị thay: phao không thực tế với chiến hạm nặng.
// Bản 4: MỘT THÂN liền khối, hai gờ hông giáp ở nửa sau ôm sát thân; đài Benzen và đài cầu nối nhau bằng khối thân tàu; giữa vòng Benzen là đài vi ba công suất cao (RFDEW).
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {to,hop,tru,ong,khoi,cau,doi,vat,moiTL,moiNL} from './khoi-dung.js'
import {thanh} from './thiet-giap.js'
const DONG=0xb8894a,DONGD=0x7d6130,THEP=0x4a5156,TOI=0x22272a,KINH=0x22323b,LAM=0x62b6c8,TRANG=0xe3e8e6
const L=o=>mergeGeometries(o.flat(9).map(g=>g.index?g.toNonIndexed():g)),hai=f=>[1,-1].map(f)
const son=g=>g // tàu này để mặt phẳng trơn cho ra khối pha lê, không sơn ngụy trang
const CATZ=-1,ZT=-8,ZB=8,YC=17.2,XP=3.6,G6=Math.PI/3 // ZT: tâm đài cầu, ZB: tâm vòng Benzen, YC: cao tâm cầu, XP: tâm hàng vũ khí trên gờ hông
export const LO={y:6.78,r:1.5} // miệng giếng pháo: cao, khoảng từ tâm tới cạnh
// thứ tự pkY khớp KHUNG.pkh.pk trong nao.mjs
export const VEPKH={cat:CATZ,nang:0,an:{z:ZB,day:1.75,dinh:8.1,c:.8,ngua:.75},trucY:2.2,trucZ:0,thapY:[8.1],thapC:[1],nongX:[[0]],nongC:[1],nongDai:0,ongY:0,ongC:1,rada:[[0,YC,ZT,.84,.55]],khoi:[0,10.2,-14.4],
  pkY:[6.7,6.7,6.6,6.6,3.85,3.85,...Array(6).fill(5.8),5.15,6.6,6.6,5.4,5.4,5.4,5.4,3.85,3.85,3.85,3.85]}
const luc=(r,z,x=0)=>[0,1,2,3,4,5].map(k=>[x+Math.sin((k+.5)*G6)*r,z+Math.cos((k+.5)*G6)*r])
// một điểm viền thân: [boong x, z, y], [gờ x, z], [mớn nước x, z]. Thân chính vát VÀO khi lên cao, mũi ở mớn nước chồm ra trước
const TRUOC=[[[.05,25.2,5.7],[.07,28.6],[.06,30.2]],[[1.15,21.5,5],[1.5,22.5],[1.2,23]],[[2.55,16,4.55],[3,16],[2.35,16]],[[3.95,9.6,4.3],[4.5,9.4],[3.3,9.4]],[[3.95,6.4,4.3],[4.5,6.6],[3.3,6.6]],[[3.05,1.2,4.2],[3.5,1.6],[2.75,1.6]]],
  EO=[[3,CATZ,4.2],[3.45,CATZ],[2.7,CATZ]],SAU=[[[3,-6,4.2],[3.4,-6],[2.75,-6]],[[2.9,-15,4.2],[3.3,-15],[2.7,-15]],[[2.55,-22,4.15],[2.85,-22],[2.4,-22]],[[2.05,-27.6,4.3],[2.3,-28],[2,-27.6]]]
const guong=H=>[...H,...H.slice().reverse().map(([a,b,c])=>[[-a[0],a[1],a[2]],[-b[0],b[1]],[-c[0],c[1]]])]
// gờ hông: cạnh trong chìm hẳn vào thân chính, cạnh ngoài vuốt từ eo ra rồi thu về đuôi. [x ngoài, z boong, z gờ, z mớn nước]
const PHU=f=>{const Q=[[2.95,-3.4,-1.9,-.9],[4.55,-8.2,-7.9,-7.6],[4.6,-20.4,-20.6,-20.8],[2.7,-25.8,-26.2,-25.8]],R=[...Q.map(([x,a,b,c])=>[[x,a,a>-5?4.15:3.7],[x+.2,b],[x-.35,c]]),...Q.slice().reverse().map(([x,a,b,c])=>[[1.7,a,a>-5?4.15:3.7],[1.7,b],[1.7,c]])];return f>0?R:R.slice().reverse().map(([a,b,c])=>[[-a[0],a[1],a[2]],[-b[0],b[1]],[-c[0],c[1]]])}
function vo(V0,mau,boong,phe){
  const R=V0.map(([d,g,w])=>{const u=.84;return[[w[0],-3,w[1]*.97],[w[0],.35,w[1]],[g[0],1.75,g[1]],[g[0]+(d[0]-g[0])*.12,1.75+(d[2]-1.75)*.45,g[1]+(d[1]-g[1])*.45],[g[0]+(d[0]-g[0])*u,1.75+(d[2]-1.75)*u,g[1]+(d[1]-g[1])*u],[d[0],d[2],d[1]]]}),N=[[],[],[],[],[],[]],n=R.length // hông gấp hai mặt: nửa dưới dựng đứng, nửa trên ngả vào nên sáng hơn
  for(let i=0;i<n;i++){const a=R[i],b=R[(i+1)%n];for(let k=0;k<5;k++)N[k].push(...a[k],...b[k],...b[k+1],...a[k],...b[k+1],...a[k+1])}
  const P=R.map(p=>new T.Vector2(p[5][0],p[5][2]));for(let[a,b,c]of T.ShapeUtils.triangulateShape(P,[])){const u=P[b].clone().sub(P[a]),v=P[c].clone().sub(P[a]);if(u.y*v.x-u.x*v.y<0)[b,c]=[c,b];N[5].push(...R[a][5],...R[b][5],...R[c][5])}
  const kh=(A,c)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(A,3));g.computeVertexNormals();return to(g,c)}
  return[kh(N[0],mau[0].clone().multiplyScalar(.28)),kh(N[1],mau[1]),kh(N[2],mau[0].clone().multiplyScalar(.88)),kh(N[3],mau[2]),kh(N[4],phe),kh(N[5],boong)]}
// nâng cả nhóm lên d
const up=(d,...G)=>G.flat(9).map(g=>g.translate(0,d,0))
export function dungPKH(than,boong,mauPhe){
  const n=new T.Color(than),s=n.clone().multiplyScalar(1.18),t=n.clone().multiplyScalar(.64),bd=new T.Color(boong),bs=bd.clone().multiplyScalar(1.25),ph=new T.Color(mauPhe),mau=[n,n.clone().multiplyScalar(.72),n.clone().multiplyScalar(1.18)]
  const quay=(G,a,x,y,z,k=1)=>{const M=new T.Matrix4().makeRotationY(a).scale(new T.Vector3(k,k,k)).setPosition(x,y,z);return G.flat(9).map(g=>g.applyMatrix4(M))}
  const tam=(r,c,d=.12)=>to(new T.CylinderGeometry(r,r,d,6).rotateX(Math.PI/2),c)
  // giàn tên lửa phòng không: 12 ống, ngóc 38 độ, giá đỡ hai bên
  const gian=()=>{const M=new T.Matrix4().makeRotationX(-.66).setPosition(0,1,0),R=[hop(2.2,.18,1.7,0,.08,-.65,t),hop(2.2,.18,1.7,0,1.72,-.65,s),...hai(f=>hop(.12,1.8,1.7,f*1.1,.9,-.65,n))];for(let i=0;i<4;i++)for(let j=0;j<3;j++){const x=(i-1.5)*.51,y=.38+j*.52;R.push(ong(.23,2.5,x,y,-1.35,j%2?s:TRANG),ong(.175,.03,x,y,1.15,TOI),ong(.09,.05,x,y,1.16,ph))}return[...R.map(g=>g.applyMatrix4(M)),...hai(f=>khoi(.2,2,.2,.8,1.7,f*1.27,0,0,t,-.2)),hop(2.7,.2,2,0,.1,0,THEP)]}
  // cụm ngư lôi ba ống trên thân phụ, chếch ra ngoài
  const loi=()=>[tru(.85,.95,.25,0,.12,0,t,6),hop(1.5,.35,1.5,0,.4,0,n),...[-1,0,1].flatMap(i=>[ong(.27,3,i*.56,.78,-1.4,s),ong(.2,.03,i*.56,.78,1.6,TOI),ong(.285,.2,i*.56,.78,.9,ph)])]
  const qua=(r,y,z)=>{const g=new T.IcosahedronGeometry(r,2);g.deleteAttribute('normal');g.computeVertexNormals();const k=to(g,TRANG),c=k.attributes.color,m=[new T.Color(0xe6ecea),new T.Color(0xc9d6d8),new T.Color(0xaec3c9)];for(let i=0;i<c.count;i++){const q=m[(Math.floor(i/3)*7)%3];c.setXYZ(i,q.r,q.g,q.b)}return k.translate(0,y,z)}
  const de=(x,z,y,r=1.1)=>tru(r,r+.12,.24,x,y,z,t,6),vong=[0,1,2,3,4,5]
  const truoc=[vo(guong([...TRUOC,EO]),mau,bd,ph),
    // mũi vểnh, sống giữa, neo; bậc cao cho dãy ụ pháo và khay tên lửa đối hạm ba nắp lục giác
    vat([[.02,24.4],[.5,22.9],[-.5,22.9],[-.02,24.4]],5.1,[[.01,24.2],[.2,22.9],[-.2,22.9],[-.01,24.2]],5.75,s,bs),thanh([0,5.7,24.8],[0,8,24.2],.05,TOI),
    vat(doi([[.5,20.7],[1.65,19.2],[2.4,16.4],[3.3,12],[3.3,9]]),4.2,doi([[.4,20.2],[1.5,18.9],[2.2,16.3],[3.05,12],[3.05,9]]),5.7,n,bd),hai(f=>[hop(.2,.2,.5,f*2.95,4.6,15,t)]),
    up(2.5,vat(luc(1.75,14.7),3.2,luc(1.6,14.7),3.62,t,bs),[[0,1],[-.87,-.5],[.87,-.5]].map(([x,z])=>[to(new T.CylinderGeometry(.62,.66,.16,6).translate(x*.76,3.7,14.7+z*.76),n),to(new T.CylinderGeometry(.27,.27,.06,6).translate(x*.76,3.81,14.7+z*.76),ph)])),
    // đài Benzen trên bệ loe như chiếc cốc: chân thắt, miệng xòe, sáu gân đỡ
    vat(luc(3.5,ZB),4.1,luc(3,ZB),4.7,t),vat(luc(3,ZB),4.7,luc(4.35,ZB),5.75,n),vong.map(k=>{const a=(k+.5)*G6,S=Math.sin(a),C=Math.cos(a);return thanh([S*3.45,4.3,ZB+C*3.45],[S*4.35,5.9,ZB+C*4.35],.13,s)}),
    up(2.1,vat(luc(4.4,ZB),3.65,luc(4.25,ZB),4.5,n,bd),vong.map(k=>quay([hop(4.1,.12,.18,0,0,0,ph)],k*G6,Math.sin(k*G6)*3.58,4.53,ZB+Math.cos(k*G6)*3.58)),vong.map(k=>quay([hop(1.85,.26,.2,0,0,0,DONG)],k*G6,Math.sin(k*G6)*(LO.r+.1),4.58,ZB+Math.cos(k*G6)*(LO.r+.1))),to(new T.CylinderGeometry(LO.r*1.12,LO.r*1.12,.04,6).rotateY(Math.PI/6).translate(0,4.53,ZB),TOI),
      [0,1,2,4,5].map(k=>quay(gian(),k*G6,Math.sin(k*G6)*3.12,4.5,ZB+Math.cos(k*G6)*3.12,.72)),
      hop(2,.5,.3,0,4.62,6.1,s)),
    // khối thân nối liền đài Benzen với đài cầu: hông vát, dải cửa kính, nóc mang hai bệ phòng không
    vat([[2.65,6.2],[2.65,CATZ],[-2.65,CATZ],[-2.65,6.2]],4.1,[[1.95,6.2],[1.95,CATZ],[-1.95,CATZ],[-1.95,6.2]],6.5,n,bd),hai(f=>[hop(.06,.3,4.2,f*2.27,5.45,1.9,KINH,0,0,f*.285),hop(.12,.16,7,f*1.9,6.55,2.4,s),de(f*1.02,2.3,6.55,.92)]),hop(.7,.35,1.5,0,6.65,.1,t)]
  const sau=[vo(guong([EO,...SAU]),mau,bd,ph),hai(f=>vo(PHU(f),mau,bd,ph)),
    vat([[2.65,CATZ],[2.65,-3.6],[1.9,-5],[-1.9,-5],[-2.65,-3.6],[-2.65,CATZ]],4.1,[[1.95,CATZ],[1.95,-3.8],[1.5,-4.8],[-1.5,-4.8],[-1.95,-3.8],[-1.95,CATZ]],6.5,n,bd),
    // bệ đài ba bậc: mũi nhọn, nóc trước thấp, nóc sau cao mang ống khói
    vat(doi([[.9,-2.4],[2.35,-5],[2.5,-11],[1.6,-16.6]]),4.1,doi([[.6,-3.4],[1.95,-5.4],[2.1,-11.4],[1.3,-15.4]]),6.45,n,bd),hai(f=>[hop(.06,.32,4.4,f*2.26,5.6,-8.4,KINH,0,0,f*.17),de(f*1.75,-11.7,6.5,.95),de(f*1.75,-5.9,6.5,.8)]),
    // ống khói vát ngả sau, vòng màu phe; hai cột ăng ten chữ V cao ngả sau
    vat(doi([[.75,-12.6],[.85,-14.8]]),6.4,doi([[.55,-13.5],[.62,-15.1]]),9.3,s),vat(doi([[.6,-13.35],[.67,-15.12]]),8.7,doi([[.6,-13.5],[.67,-15.27]]),9.15,ph),vat(doi([[.62,-13.45],[.7,-15.2]]),9.3,doi([[.58,-13.65],[.65,-15.35]]),9.85,TOI),
    hai(f=>[thanh([f*1.05,6.4,-13],[f*1.9,15.2,-15.6],.13,t),thanh([f*1.2,8,-13.5],[f*.55,8.6,-14.4],.08,t),thanh([f*1.2,12.8,-14.9],[f*2.3,12.8,-14.9],.05,TOI),thanh([f*1.45,14,-15.25],[f*2.25,14,-15.25],.04,TOI),tru(.16,.16,.5,f*1.95,15.4,-15.7,TRANG,6)]),thanh([-1.62,12,-14.65],[1.62,12,-14.65],.07,t),hop(.9,.5,.12,0,12.3,-14.6,s,-.2),
    // thân đài cao: hai khúc lục giác, vòng kính, hai sàn, sáu tấm phát nhiễu, sáu lá đỡ quả cầu
    vat(luc(2.1,ZT),6.4,luc(1.6,ZT),9.6,n,bd),vat(luc(1.92,ZT),8.35,luc(1.82,ZT),8.95,KINH),vat(luc(2.12,ZT),7.35,luc(2.12,ZT),7.5,s,bs),vat(luc(1.8,ZT),9.6,luc(2.35,ZT),9.9,s,bs),vat(luc(2.35,ZT),9.9,luc(2.35,ZT),10.02,s,bs),vat(luc(1.55,ZT),10,luc(.9,ZT),14.4,n,t),
    vong.map(k=>quay([tam(.74,THEP,.14),tam(.59,LAM,.2),tam(.22,TRANG,.27)],k*G6,Math.sin(k*G6)*1.26,11.5,ZT+Math.cos(k*G6)*1.26)),vong.map(k=>quay([tam(.4,THEP,.12),tam(.3,LAM,.18)],k*G6,Math.sin(k*G6)*1,13.1,ZT+Math.cos(k*G6)*1)),
    up(3.9,vong.map(k=>{const a=(k+.5)*G6,S=Math.sin(a),C=Math.cos(a);return[thanh([S*.9,10.1,ZT+C*.9],[S*2.2,11.8,ZT+C*2.2],.11,s),thanh([S*2.2,11.8,ZT+C*2.2],[S*2.5,13.1,ZT+C*2.5],.05,DONG)]}),tru(1.3,.95,.45,0,10.7,ZT,s,6),tru(1.55,1.3,.22,0,11.02,ZT,DONG,12)),qua(2.25,YC,ZT),thanh([0,YC+2.1,ZT],[0,YC+4.2,ZT],.06,TOI),
    // gờ hông, nóc, đuôi: ngư lôi, mồi dẫn; bậc cao đuôi mang bốn ụ pháo
    hai(f=>[quay(loi(),f*.55,f*XP,3.7,-15.2,.95),de(f*XP,-9,3.75,.95),moiTL(f,1.15,6.5,-2.3,s,t,.85),moiTL(f,2.2,4.2,-16.6,s,t,.8),moiNL(f,1.45,4.28,-27,t,.85),moiNL(f,2.72,3.75,-25.1,t,.7)]),
    vat(doi([[1.4,-17.4],[2.5,-18.4],[2.35,-22.4],[1.6,-23.2]]),4.1,doi([[1.3,-17.8],[2.3,-18.6],[2.2,-22.2],[1.5,-22.8]]),5.3,n,bd),up(2.1,vong.map(k=>quay([hop(.95,.05,.18,0,0,0,ph)],k*G6,Math.sin(k*G6)*.8,3.23,-20.5+Math.cos(k*G6)*.8))),
    // khung chữ A cao thả cầu dò dưới nước
    hai(f=>[thanh([f*1,4.2,-25.4],[f*.5,8,-29],.16,s),thanh([f*1,4.2,-27.2],[f*.75,6.2,-27.3],.1,t)]),hop(1.3,.22,.26,0,8,-29,s),thanh([0,8,-29],[0,1.8,-29.2],.05,TOI),cau(.8,0,1.1,-29.2,LAM),to(new T.TorusGeometry(.92,.08,5,12).rotateX(Math.PI/2).translate(0,1.1,-29.2),DONG),to(new T.CylinderGeometry(.45,.45,1.1,10).rotateZ(Math.PI/2).translate(0,4.7,-24.8),DONGD)]
  // đài vi ba công suất cao: bệ xoay, hai tay đỡ; tấm phát lục giác kéo dài ghép từ các ô nhỏ, lưng là lá tản nhiệt. Tấm đứng thẳng khi nằm trong giếng, lên hết mới ngửa ra trời
  const thap=L([vat(luc(1.4,0),0,luc(1.25,0),.55,s,n),hai(f=>[khoi(.2,.9,.2,.5,1.95,f*1.14,.5,0,t),tru(.2,.2,.3,0,0,0,DONG,8).applyMatrix4(new T.Matrix4().makeRotationZ(Math.PI/2).setPosition(f*1.14,2.2,0))]),tru(.5,.6,.5,0,.75,0,THEP,8)])
  const V6=k=>[[-1*k,.95*k],[0,1.6*k],[1*k,.95*k],[1*k,-.95*k],[0,-1.6*k],[-1*k,-.95*k]].map(([x,y])=>[x,-y]),tamP=(k,z0,z1,c,cd)=>vat(V6(k),z0,V6(k*.97),z1,c,cd).applyMatrix4(new T.Matrix4().makeRotationX(Math.PI/2)),o6=[]
  for(let j=-3;j<=3;j++)for(let i=-2;i<=2;i++){const x=(i+(j&1?.5:0))*.42,y=j*.365;if(Math.abs(x)<.82&&Math.abs(y)+Math.abs(x)*.65<1.4)o6.push(tam(.215,0xa98bff,.08).translate(x,y,.25),tam(.09,TRANG,.1).translate(x,y,.26))}
  const nong=L([tamP(1,-.14,.18,s,THEP),tamP(.92,.1,.2,THEP,TOI),o6,[-.6,-.2,.2,.6].map(x=>hop(.07,1.9,.3,x,0,-.25,t)),hop(1.7,.12,.12,0,0,-.35,DONG)])
  const cot=L([to(new T.CylinderGeometry(1,1.1,1,12).translate(0,.5,0),THEP),...[.2,.4,.6,.8].map(y=>to(new T.CylinderGeometry(1.14,1.14,.03,12).translate(0,y,0),DONG))])
  const r=LO.r,w=r*Math.tan(Math.PI/6),canh=L([vat([[-w,0],[w,0],[.03,-r],[-.03,-r]],-.07,[[-w,0],[w,0],[.03,-r],[-.03,-r]],.07,s,n),vat([[-w,0],[w,0],[.03,-r],[-.03,-r]],.07,[[-w,0],[w,0],[.03,-r],[-.03,-r]],-.07,s,DONG),hop(w*1.1,.05,.16,0,.09,-.42,ph)])
  const pk=L([tru(.95,1.02,.3,0,.15,0,DONG,6),hop(.24,1.15,.95,.72,.85,-.05,DONG),hop(.24,1.15,.95,-.72,.85,-.05,DONG),hop(1.4,.22,.8,0,.42,-.1,DONGD)])
  const pkSung=L([khoi(1.1,1.35,.9,1.05,.9,0,-.4,-.2,s),cau(.36,0,.62,-.25,TRANG),...vong.map(i=>ong(.07,2,Math.sin(i*G6)*.18,Math.cos(i*G6)*.18,.45,TOI)),ong(.28,.16,0,0,1.25,THEP),ong(.28,.12,0,0,2.2,DONG)])
  const pk2=L([tru(.8,.86,.25,0,.12,0,t,6),khoi(1.45,1.45,1,.95,1.2,0,.2,-.1,s,-.12)]),pkSung2=L([hai(f=>[ong(.14,.6,f*.3,-.15,.3,THEP),ong(.075,1.8,f*.3,-.15,.45,TOI),ong(.11,.2,f*.3,-.15,2.1,DONG)])])
  // vành radar nghiêng quay quanh quả cầu, hai đầu có búp thu
  const V=new T.Matrix4().makeRotationX(.3),rada=L([to(new T.RingGeometry(3.45,4.3,36).rotateX(-Math.PI/2).translate(0,.1,0),s),to(new T.RingGeometry(3.45,4.3,36).rotateX(Math.PI/2).translate(0,-.1,0),t),to(new T.CylinderGeometry(4.3,4.3,.2,36,1,true),ph),to(new T.CylinderGeometry(3.45,3.45,.2,36,1,true).scale(-1,1,1),n),hai(f=>[hop(1.1,.5,.7,0,0,f*3.9,DONG),hop(.5,.34,.5,f*3.9,0,0,LAM)])]).applyMatrix4(V)
  return{truoc:L(truoc),sau:L(sau),thap,nong,cot,canh,pk,pkSung,pk2,pkSung2,rada}
}
