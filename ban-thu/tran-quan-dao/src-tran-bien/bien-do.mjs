// BIỂN ĐỒ của Trận Quần Đảo: mặt nước rộng, đảo nhỏ rải rác. Bản đồ đối xứng qua tâm (xoay 180 độ) nên hai bên công bằng.
// Hệ trục: x sang phải, z xuống dưới; hướng a: 0 là +z, đi theo (sin a, cos a).
export const W=1500,H=940
export const kep=(v,a,b)=>v<a?a:v>b?b:v
export const gocN=a=>{a%=Math.PI*2;return a>Math.PI?a-Math.PI*2:a<-Math.PI?a+Math.PI*2:a}
export const cd=(x,z)=>Math.sqrt(x*x+z*z)
export const xa=(a,b)=>cd(a.x-b.x,a.z-b.z)
export const huongToi=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export function hat(s){let a=s>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// Mỗi đảo là vài hình tròn chồng nhau. pho: đảo có pháo tự hành (0 = nửa xanh, nửa kia thành của đỏ)
const NUA=[
  {ten:'Đảo Mỏ Neo',x:560,z:232,V:[[0,0,36],[30,16,25],[-26,12,22]],cao:26},
  {ten:'Đảo Lưng Rùa',x:612,z:706,V:[[0,0,40],[-32,-12,26],[24,26,20]],cao:24},
  {ten:'Đảo Tiền Tiêu',x:372,z:404,V:[[0,0,38],[24,22,27],[-8,-24,24]],cao:20,phao:1},
  {ten:'Đảo Cổ Cò',x:262,z:742,V:[[0,0,34],[26,-14,24]],cao:19,phao:1},
  {ten:'Hòn Kim',x:742,z:120,V:[[0,0,23],[14,15,16]],cao:22},
  {ten:'Hòn Lẻ',x:398,z:96,V:[[0,0,22],[-16,8,15]],cao:15},
]
const GIUA={ten:'Đảo Yên Ngựa',x:W/2,z:H/2,V:[[-22,-14,36],[22,14,36]],cao:30}
export const DAO=[]
for(const d of NUA)for(const f of[0,1]){const s=f?-1:1;DAO.push({id:DAO.length,ten:f?{'Đảo Mỏ Neo':'Đảo Càng Cua','Đảo Lưng Rùa':'Đảo Vây Cá','Đảo Tiền Tiêu':'Đảo Than','Đảo Cổ Cò':'Đảo Đồng','Hòn Kim':'Hòn Chỉ','Hòn Lẻ':'Hòn Cụt'}[d.ten]:d.ten,x:f?W-d.x:d.x,z:f?H-d.z:d.z,cao:d.cao,phe:d.phao?f:-1,V:d.V.map(([x,z,r])=>({x:(f?W-d.x:d.x)+x*s,z:(f?H-d.z:d.z)+z*s,r}))})}
DAO.push({id:DAO.length,ten:GIUA.ten,x:GIUA.x,z:GIUA.z,cao:GIUA.cao,phe:-1,V:GIUA.V.map(([x,z,r])=>({x:GIUA.x+x,z:GIUA.z+z,r}))})
for(const d of DAO)d.R=Math.max(...d.V.map(v=>cd(v.x-d.x,v.z-d.z)+v.r))
export const TRON=DAO.flatMap(d=>d.V.map(v=>({...v,d})))
// khoảng cách tới bờ gần nhất (âm là trên đảo), hòa mượt chỗ hai vòng tròn giao nhau
export function toiBo(x,z){let m=1e9;for(const d of DAO){if(Math.abs(x-d.x)>d.R+140||Math.abs(z-d.z)>d.R+140){m=Math.min(m,Math.max(Math.abs(x-d.x),Math.abs(z-d.z))-d.R);continue}let s=0;for(const v of d.V)s+=Math.exp(-(cd(x-v.x,z-v.z)-v.r)/7);m=Math.min(m,-Math.log(s)*7)}return m}
export const trenDao=(x,z,p=0)=>TRON.some(v=>(x-v.x)**2+(z-v.z)**2<(v.r+p)**2)
// đoạn thẳng có cắt đảo không. k: phần lõi cao (radar, mắt nhìn bị che bởi lõi; ngư lôi, sóng âm bị cả đảo che)
export function chan(ax,az,bx,bz,k=1,them=0){const dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz||1;for(const v of TRON){const t=kep(((v.x-ax)*dx+(v.z-az)*dz)/L,0,1),ex=ax+dx*t-v.x,ez=az+dz*t-v.z,r=v.r*k+them;if(ex*ex+ez*ez<r*r)return v}return null}
const nhieu=(x,z)=>Math.sin(x*.11+z*.07)*.5+Math.sin(x*.043-z*.13+2)*.5
// độ cao mặt đảo (bộ não cần để biết pháo đứng cao bao nhiêu, phần vẽ dùng đúng hàm này)
export function caoDao(x,z){const s=toiBo(x,z);if(s>8)return -6;const d=DAO.reduce((a,b)=>cd(x-a.x,z-a.z)-a.R<cd(x-b.x,z-b.z)-b.R?a:b),u=-s;if(u<0)return u*.55;const k=kep((u-7)/(26),0,1);return Math.min(u*.42,3.2)+k*k*(3-2*k)*d.cao*(.82+.24*nhieu(x,z))*(d.phe>=0?.7:1)}
// ---------- tìm đường trên biển: ô 20, chừa khoảng cách an toàn quanh đảo ----------
const O=20,NX=W/O|0,NZ=H/O|0,CAM={};
function luoi(p){if(CAM[p])return CAM[p];const g=new Uint8Array(NX*NZ);for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)g[j*NX+i]=trenDao(i*O+10,j*O+10,p)?1:0;return CAM[p]=g}
const thongO=(a,b,p)=>!chan(a.x,a.z,b.x,b.z,1,p)
// gia(x,z): cộng thêm chi phí (vùng pháo đảo địch, vùng dễ bị nhìn thấy)
export function timDuong(a,b,p,gia){
  if(!gia&&thongO(a,b,p-2))return[{x:b.x,z:b.z}];const g=luoi(p),o=v=>{let i=kep(v.x/O|0,0,NX-1),j=kep(v.z/O|0,0,NZ-1);if(!g[j*NX+i])return j*NX+i;let t=null;for(let q=-4;q<=4;q++)for(let r=-4;r<=4;r++){const y=j+q,x=i+r;if(x<0||y<0||x>=NX||y>=NZ||g[y*NX+x])continue;const d=q*q+r*r;if(!t||d<t.d)t={d,k:y*NX+x}}return t?t.k:j*NX+i}
  const s=o(a),e=o(b),ex=e%NX,ez=e/NX|0,G=new Float32Array(NX*NZ).fill(1e9),cha=new Int32Array(NX*NZ).fill(-1),xong=new Uint8Array(NX*NZ),Q=[[0,s]];G[s]=0
  const day=(f,k)=>{let i=Q.length;Q.push([f,k]);while(i){const c=i-1>>1;if(Q[c][0]<=f)break;Q[i]=Q[c];i=c}Q[i]=[f,k]},lay=()=>{const r=Q[0],l=Q.pop();if(Q.length){let i=0;for(;;){let c=i*2+1;if(c>=Q.length)break;if(c+1<Q.length&&Q[c+1][0]<Q[c][0])c++;if(Q[c][0]>=l[0])break;Q[i]=Q[c];i=c}Q[i]=l}return r}
  while(Q.length){const k=lay()[1];if(xong[k])continue;xong[k]=1;if(k===e)break;const x=k%NX,z=k/NX|0;for(let q=-1;q<=1;q++)for(let r=-1;r<=1;r++){if(!q&&!r)continue;const X=x+r,Z=z+q;if(X<0||Z<0||X>=NX||Z>=NZ)continue;const n=Z*NX+X;if(g[n]||xong[n])continue;const c=G[k]+(q&&r?1.414:1)*(1+(gia?gia(X*O+10,Z*O+10):0));if(c<G[n]){G[n]=c;cha[n]=k;day(c+cd(X-ex,Z-ez),n)}}}
  if(cha[e]<0&&e!==s)return[{x:b.x,z:b.z}];const P=[];for(let k=e;k>=0&&k!==s;k=cha[k])P.push({x:k%NX*O+10,z:(k/NX|0)*O+10});P.reverse();if(!trenDao(b.x,b.z,p-4))P.push({x:b.x,z:b.z})
  const R=[];let c=a,i=0;while(i<P.length){let j=i;if(!gia)for(let k=P.length-1;k>i;k--)if(thongO(c,P[k],p-3)){j=k;break}if(gia)for(let k=Math.min(P.length-1,i+4);k>i;k--)if(thongO(c,P[k],p-3)){j=k;break}R.push(P[j]);c=P[j];i=j+1}return R
}
