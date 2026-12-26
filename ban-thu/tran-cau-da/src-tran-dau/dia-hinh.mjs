// CHIẾN TRƯỜNG: dữ liệu thật dùng chung cho bộ não và phần vẽ. Tả nửa phía tây, nửa phía đông là phép quay 180 độ quanh tâm (công bằng hai phe).
export const W=280,H=180,O=2,NX=W/O,NZ=H/O
const kep=(x,a,b)=>x<a?a:x>b?b:x
export function hat(seed){let r=seed|0;return()=>{let t=r+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
export const DIEM=[{ten:'Làng Sậy',x:78,z:50},{ten:'Đồi Thông',x:98,z:138},{ten:'Cầu Đá',x:140,z:90},{ten:'Đồi Gió',x:182,z:42},{ten:'Làng Gạch',x:202,z:130}].map((p,i)=>({...p,id:i}))
export const CAN_CU=[{x:15,z:90},{x:265,z:90}]
export const suoi=z=>140+13*Math.sin((z-90)/27)
// CẦU: bộ não và phần vẽ dùng chung. Mặt cầu là đất thật (xe chạy TRÊN cầu), lan can là tường thật (không ai băng ngang được).
// g: góc xoay; hx,hz: hướng dọc cầu; dai, rong: nửa bề dài, nửa bề rộng tới lan can; y: cao mặt cầu; dau: dốc lên hai đầu dài bao nhiêu
export const CAU=[90,36,144].map(z=>{const g=z===90?0:.33;return{x:suoi(z),z,g,hx:Math.cos(g),hz:-Math.sin(g),dai:7.6,rong:4.8,y:0,dau:[0,0]}}),DOC=.17
export function trenCau(x,z,them=0){if(x<112||x>168)return null;const c=CAU[z<63?1:z<117?0:2],dz=z-c.z,dx=x-c.x;if(dz>14||dz<-14||dx>16||dx<-16)return null;const l=dx*c.hx+dz*c.hz,n=dz*c.hx-dx*c.hz;if(Math.abs(n)<c.rong+them&&Math.abs(l)<c.dai+c.dau[l>0?1:0]+them)return{c,l,n};return null}
const doi=L=>[...L,...L.map(a=>a.map((v,i)=>i<4?(i%2?H-v:W-v):v))] // cặp (x,z),(x,z) rồi tới số khác
// gờ đất: x1,z1,x2,z2,cao,rộng
const GO=doi([[112,56,120,80,4.6,6],[104,104,121,116,4.2,6],[92,34,95,60,3.6,5.5],[98,138,98,138,7.5,15],[116,128,122,140,3,6],[58,66,60,86,3.4,6],[52,112,60,128,3.2,6],[84,76,88,84,2.4,6],[74,20,96,18,3,7],[70,156,88,164,3,7],[34,60,36,74,2.6,7]])
const tron=L=>[...L,...L.map(([x,z,...c])=>[W-x,H-z,...c])]
export const RUNG=tron([[72,96,13],[120,160,13],[46,140,15],[122,20,13],[101,140,12],[52,34,11],[100,92,7],[82,122,8],[36,106,8],[146,44,8]])
const duong2=L=>[...L,...L.map(p=>p.map(([x,z])=>[W-x,H-z]))]
export const DUONG=duong2([[[-40,90],[15,90],[44,88],[66,78],[90,68],[104,84],[122,90],[140,90]],[[44,88],[58,64],[78,50],[106,46],[116.8,39.9],[139.6,32.1],[156,30],[182,42]],[[44,88],[60,104],[78,118],[92,126],[112,146],[126,150],[140.4,147.9],[163.2,140.1],[178,140],[202,130]]])
export const RUONG=tron([[58,46,20,16,0],[92,46,14,12,1],[62,58,16,8,2],[40,120,18,14,1],[126,104,12,10,0],[30,46,18,16,2],[84,104,14,10,2],[110,32,14,10,0],[64,140,10,18,0],[158,64,14,10,1]])
const N=(x,z,w,d,h)=>[x,z,w,d,h]
const VAT=[
  // làng Sậy
  ['nha',70,43,7,6,5],['nha',81,41,6,8,5.4],['nha',88,50,6,7,4.8],['nha',68,55,7,6,5],['nha',82,59,8,6,5.2],['nha',76,34,6,6,4.6],
  // thị trấn Cầu Đá, bờ tây
  ['nha',127,80,7,6,5.4],['nha',126,99,6,8,5.2],['nha',118,95,6,6,4.8],['nha',131,69,6,7,5],['nha',133,109,7,6,5],['nha',116,84,6,6,4.6],
  // trại dưới đồi Thông, nhà lẻ
  ['nha',86,146,7,6,4.8],['nha',108,150,6,6,4.6],['nha',46,76,6,7,4.6],['nha',38,100,7,6,4.6],
  ...[[94,56],[95,52],[76,62],[89,42],[63,48]].map(p=>['tuong',...p,.9,5,1.15]),...[[74,48],[84,54],[72,60],[80,47]].map(p=>['tuong',...p,5,.9,1.15]),
  ...[[121,89],[133,84],[134,97],[122,104],[112,90]].map(p=>['tuong',...p,.9,5,1.15]),...[[129,75],[130,103],[121,78],[136,79]].map(p=>['tuong',...p,5,.9,1.15]),
  ...[[104,132],[108,140],[104,146],[92,132]].map(p=>['bao',...p,1.2,5,1.1]),...[[98,127],[98,150]].map(p=>['bao',...p,5,1.2,1.1]),
  ...[[66,72,2.8],[100,72,2.4],[110,122,3],[90,96,2.6],[50,50,2.8],[128,130,3],[108,18,2.6],[132,52,2.6],[60,118,2.4],[84,20,2.6],[132,142,2.4]].map(([x,z,r])=>['da',x,z,r,r,1.7]),
  ...[[52,54],[60,38],[98,42],[88,108],[128,106],[34,116],[46,126]].map(p=>['rom',...p,2.2,2.2,1.6]),
  ...[[48,40],[48,48],[67,40],[67,48]].map(p=>['rao',...p,.5,7,.9]),...[[54,38],[62,54],[36,112],[44,112],[104,28],[112,38]].map(p=>['rao',...p,7,.5,.9]),
]
export function dungDat(){
  const n=(NX+1)*(NZ+1),cao=new Float32Array(n),I=(i,j)=>j*(NX+1)+i
  const goc=(x,z)=>{let y=.35*Math.sin(x*.07+1)*Math.sin(z*.09+.6)*Math.sin(x*.07+1)
    for(const[a,b,c,d,h,w]of GO){const dx=c-a,dz=d-b,L=dx*dx+dz*dz,u=L?kep(((x-a)*dx+(z-b)*dz)/L,0,1):0,q=((x-a-dx*u)**2+(z-b-dz*u)**2)/(w*w);if(q<9)y+=h*Math.exp(-q*1.1)}
    const s=Math.abs(x-suoi(z));if(s<9)y=y*Math.min(1,s/9)-1.7*Math.exp(-s*s/9);return y}
  // lấy trung bình với điểm quay 180 độ để hai nửa giống hệt nhau
  const cao0=(x,z)=>(goc(x,z)+goc(W-x,H-z))/2
  for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++)cao[I(i,j)]=cao0(i*O,j*O)
  const yd=(x,z)=>{const a=kep(x/O,0,NX-.001),b=kep(z/O,0,NZ-.001),i=a|0,j=b|0,u=a-i,v=b-j,k=I(i,j);return(cao[k]*(1-u)+cao[k+1]*u)*(1-v)+(cao[k+NX+1]*(1-u)+cao[k+NX+2]*u)*v}
  // mặt cầu cao hơn hai bờ một chút, hai đầu có dốc thoải xuống tới đất
  for(const c of CAU){const q=(l,n=0)=>yd(c.x+c.hx*l-c.hz*n,c.z+c.hz*l+c.hx*n);c.y=Math.max(...[-3.5,0,3.5].flatMap(n=>[q(-c.dai,n),q(c.dai,n)]))+.3;for(const s of[0,1]){let d=.5;while(d<9&&c.y-DOC*d>Math.min(...[-3.5,0,3.5].map(n=>q((s?1:-1)*(c.dai+d),n))))d+=.25;c.dau[s]=d}}
  const y=(x,z)=>{const g=yd(x,z),k=trenCau(x,z);return k?Math.max(g,c0(k)):g},c0=({c,l})=>c.y-Math.max(0,Math.abs(l)-c.dai)*DOC
  const vat=[];for(const[l,x,z,w,d,h]of VAT)for(const q of[0,1])vat.push({id:vat.length,loai:l,x:q?W-x:x,z:q?H-z:z,w,d,h,h0:h,hp:l==='nha'?160:l==='da'?1e9:40,vo:0,y:0});for(const v of vat)v.y=y(v.x,v.z)
  // rừng: mỗi ô 2x2 rậm bao nhiêu
  const rung=new Float32Array(NX*NZ),cay=[],r=hat(77)
  const cam=(x,z)=>vat.some(v=>Math.abs(x-v.x)<v.w/2+1.4&&Math.abs(z-v.z)<v.d/2+1.4)||Math.abs(x-suoi(z))<4||ganDuong(x,z)<3||x<19&&z>53&&z<130 // chừa sân bay và bãi trực thăng (nửa kia quay 180 độ từ nửa này)
  for(const[x,z,R]of RUNG.slice(0,RUNG.length/2)){for(let k=0;k<R*R*.42;k++){const a=r()*6.2832,q=Math.sqrt(r())*R,X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q;if(X<1||Z<1||X>W-1||Z>H-1||cam(X,Z)||cay.some(c=>(c.x-X)**2+(c.z-Z)**2<2.2))continue;const o={x:X,z:Z,k:r(),c:r()};cay.push(o,{...o,x:W-X,z:H-Z})}}
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=(i+.5)*O,z=(j+.5)*O;for(const[a,b,R]of RUNG)if((a-x)**2+(b-z)**2<(R-.5)**2&&ganDuong(x,z)>3)rung[j*NX+i]=1}
  // cây lẻ dọc đường, chỉ để đẹp
  for(let k=0;k<150;k++){const X=r()*W/2,Z=r()*H;if(cam(X,Z)||RUNG.some(([a,b,R])=>(a-X)**2+(b-Z)**2<(R+3)**2))continue;const o={x:X,z:Z,k:r(),c:r(),le:1};cay.push(o,{...o,x:W-X,z:H-Z})}
  return{cao,y,yd,vat,rung,cay}
}
const doanD=(x,z,a,b,c,d)=>{const dx=c-a,dz=d-b,L=dx*dx+dz*dz||1,u=kep(((x-a)*dx+(z-b)*dz)/L,0,1);return Math.hypot(x-a-dx*u,z-b-dz*u)}
export function ganDuong(x,z){let m=99;for(const p of DUONG)for(let i=1;i<p.length;i++)m=Math.min(m,doanD(x,z,p[i-1][0],p[i-1][1],p[i][0],p[i][1]));return m}
