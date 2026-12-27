// LUẬT CỦA BỐN CHIẾN HẠM (mồi dẫn, tên lửa hai đợt, tháp phụ, gây nhiễu, quét toàn lực). Mới chạy trong bãi thử, chưa vào trận.
// Mọi con số là số tạm, nằm ở KHUNG (theo lớp tàu) và LUAT (chung).
import {DAN} from '../src-vu-khi/bang.mjs'
import {W,H,DAO,kep,gocN,xa,huongToi,chan,toiBo} from './bien-do.mjs'
import {DT,LOAI} from './nao.mjs'
import {phong,trungBay,dangBay,chanDuoc} from './khong.mjs'
// hoi: giây nạp lại một cụm mồi; cach: hai cụm cách nhau; song: đám mồi trôi được bao lâu; suc: một đám kéo lệch tối đa mấy quả; p: xác suất từng quả bị kéo
export const LUAT={moi:{tam:125,hoi:16,cach:1.6,song:4.5,suc:4,p:.75},quet:{R:460,dai:8,hoi:24}}
const hen=(w,s,f)=>(w.hen||=[]).push({t:w.t+s,f}),diem=(s,x,z)=>({x:s.x+x*Math.cos(s.a)+z*Math.sin(s.a),z:s.z-x*Math.sin(s.a)+z*Math.cos(s.a)})
export const hetMoi=(w,s)=>!!s.mtl&&s.mtl.every(t=>t>w.t)

export function luatHam(w){
  w.may=(w.may||[]).filter(m=>w.t<m.het&&m.con>0)
  for(const s of w.tau)if(s.hp>0&&s.loai==='kt'){moiTen(w,s);if(s.K.nhieu&&s.nhieu)gayNhieu(w,s);if(w.t<(s.quetT||0))quet(w,s)}
  haiDot(w);dem(w)
}
// ---------- mồi tên lửa: tung ra khi tên lửa đã gần. Mồi kéo lệch CẢ quả rẻ lẫn quả đắt, nên quả rẻ bay trước là để vét sạch mồi ----------
function moiTen(w,s){
  const M=LUAT.moi,P=s.mtl||=Array(s.K.moiTL||2).fill(0),D=w.tl.filter(t=>t.phe!==s.phe&&chanDuoc(t)&&!t.lac&&t.dich.s===s.id&&xa(t,s)<M.tam);if(!D.length)return
  const con=w.may.some(m=>m.tau===s.id);if(!con&&w.t>=(s.mtlT||0)){const i=P.findIndex(t=>w.t>=t)
    if(i<0)w.noi(s,'Hết mồi rồi, trông vào phòng không!',5,8)
    else{P[i]=w.t+M.hoi;s.mtlT=w.t+M.cach;const q=D.reduce((a,b)=>xa(a,s)<xa(b,s)?a:b),g=huongToi(s,q)+(i%2?-.95:.95);w.may.push({id:w.mayS=(w.mayS||0)+1,tau:s.id,phe:s.phe,x:s.x+Math.sin(g)*50,z:s.z+Math.cos(g)*50,het:w.t+M.song,con:M.suc});w.sk.push({k:'moitl',id:s.id,i,x:s.x+Math.sin(g)*50,z:s.z+Math.cos(g)*50,phe:s.phe});w.noi(s,'Tung mồi tên lửa!',4,5)}}
  for(const m of w.may)if(m.tau===s.id)for(const t of D)if(m.con>0&&!t.lac&&t.thu!==m.id){t.thu=m.id;if(w.r()<M.p){m.con--;lac(t,'moi',m.x+w.tu(-8,8),m.z+w.tu(-8,8))}}
}
const lac=(t,ly,x,z)=>{t.lac=ly;t.muc=null;t.dich={x,y:.2,z}}
// ---------- gây nhiễu: tên lửa địch lọt vào vùng thì có thể mất định vị, bay lạc. Không đụng tới pháo và lệnh của người chơi ----------
function gayNhieu(w,s){const N=s.K.nhieu;for(const t of w.tl)if(t.phe!==s.phe&&chanDuoc(t)&&!t.lac&&!t.nhieu&&xa(t,s)<N.R){t.nhieu=1;if(w.r()<N.p){const g=w.tu(0,6.283),r=w.tu(70,130);lac(t,'nhieu',s.x+Math.sin(g)*r,s.z+Math.cos(g)*r);w.sk.push({k:'mattin',x:t.x,y:t.y,z:t.z})}}}
// ---------- quét toàn lực: thấy xuyên đảo và dưới nước trong chốc lát, đổi lại địch biết ngay ta ở đâu ----------
export function moQuet(w,s){if(w.t<(s.quetHoi||0))return false;const Q=LUAT.quet;s.quetT=w.t+Q.dai;s.quetHoi=w.t+Q.hoi;s.daThay=new Set();w.noi(s,'Quét toàn lực!',6,2);w.sk.push({k:'moquet',id:s.id,R:Q.R,dai:Q.dai});return true}
function quet(w,s){
  const R=LUAT.quet.R*kep((LUAT.quet.dai-(s.quetT-w.t))/2.5,0,1) // vùng quét lan dần ra
  for(const e of w.tau)if(e.phe!==s.phe&&e.hp>0&&xa(e,s)<R){w.biet[s.phe].set(e.id,{id:e.id,e,x:e.x,z:e.z,a:e.a,v:e.v,t:w.t,loai:e.loai,hp:e.hp});if(!s.daThay.has(e.id)){s.daThay.add(e.id);const v=chan(s.x,s.z,e.x,e.z,.72);if(v||e.lan)w.sk.push({k:'quetthay',id:e.id,phe:s.phe,x:e.x,z:e.z,dao:v?v.d.ten:null,ngam:!!e.lan})}}
  w.biet[1-s.phe].set(s.id,{id:s.id,e:s,x:s.x,z:s.z,a:s.a,v:s.v,t:w.t,loai:s.loai,hp:s.hp})
}
// ---------- tháp phụ: chỉ một loại đạn, nổ mảnh cỡ trung. Ưu tiên máy bay; rảnh thì cũng viên ấy bắn tàu, sức yếu. Tự ngắm riêng, không đợi tháp chính ----------
export function thapPhu(w,s,P){
  const K=s.K;let m=null;for(const q of w.mb)if(q.phe!==s.phe&&dangBay(q)){const d=xa(q,s);if(d<250&&d>30&&(!m||d<m.d))m={q,d}}
  for(let i=K.phu;i<K.thap.length;i++){const t=s.thap[i],[tx,tz,g0,cung]=K.thap[i];if(t.hong)continue;let D=null
    if(m){const q=m.q,T=m.d/DAN.manhlon.v+.05,X=q.x+(q.x-q.px)/DT*T,Y=q.y+(q.y-q.py)/DT*T,Z=q.z+(q.z-q.pz)/DT*T;D={x:X,z:Z,y:Y,T,bay:1}}
    if(!D||Math.abs(gocN(huongToi(s,D)-s.a-g0))>cung)D=P&&xa(s,P)<310?P:null;t.ng=D?.bay?Math.atan2(D.y-9,xa(s,D)):undefined
    const g=D?gocN(huongToi(s,D)-s.a):g0,l=gocN(g-g0),dich=kep(l,-cung,cung),h=gocN(t.a-g0);t.a=gocN(g0+h+kep(dich-h,-1.5*DT,1.5*DT));if(!D||t.nap>0||Math.abs(l)>cung||Math.abs(gocN(t.a-g))>.07)continue
    if(D.bay){t.nap=K.napT[i]*.45;const n={x:D.x+w.tu(-9,9),y:Math.max(6,D.y+w.tu(-6,6)),z:D.z+w.tu(-9,9)};w.sk.push({k:'bpmanh',id:s.id,i,...n,T:D.T});hen(w,D.T,()=>{for(const q of w.mb)if(q.phe!==s.phe&&dangBay(q)){const d=Math.sqrt((q.x-n.x)**2+(q.y-n.y)**2+(q.z-n.z)**2);if(d<22)trungBay(w,q,15*(1-d/26),s)}})}
    else{const d=xa(s,P);w.loatDan(s,[i],P.x,P.z,d/DAN.manhlon.v+.05,3+d*.014,K.st[i])}}
}
// ---------- tên lửa đối hạm: rẻ bay trước, đắt bay sau ----------
const so=(w,ten)=>w.bai.kq={ten,luc:w.t,phong:{be:0,ng:0},chan:{be:0,ng:0},moi:{be:0,ng:0},trung:{be:0,ng:0},st:0,L:[]}
function qua(w,s,l,muc,p,d,K){if(s.hp<=0)return;const o=diem(s,p[0],p[2]),h=diem({x:0,z:0,a:s.a},d[0],d[2]),t=phong(w,l,s.phe,{x:o.x,y:p[1],z:o.z,dx:h.x,dy:d[1],dz:h.z},{s:muc},s.id);if(K){K.phong[l]++;K.L.push(t)}}
function loatBay(w,s,muc,n,K){const O=s.K.khau.vls_swarm;for(let i=0;i<n;i++)hen(w,i*.13,()=>{const[x,y,z,r,,d]=O[i%O.length];qua(w,s,'be',muc,[x+w.tu(-.4,.4)*r,y+.6,z+w.tu(-.42,.42)*d],[0,1,0],K)})}
function loatNang(w,s,muc,K){const O=s.K.khau.heavy_bay,n=s.K.nang;for(let i=0;i<n;i++)hen(w,i*.3,()=>{const[x,y,z]=O[(i*2+(i>>1))%O.length],m=Math.sign(x);qua(w,s,'ng',muc,[x+m*.6,y+.9,z],[m*.6,.8,0],K)})}
export function chiNang(w,s,muc){w.noi(s,'Tên lửa nặng, phóng!',6,2);loatNang(w,s,muc,so(w,'Chỉ bắn nặng'))}
export function duMoi(w,s,muc){const K=so(w,'Dụ mồi rồi bắn nặng');w.noi(s,'Phóng bầy rẻ trước, vét mồi của nó!',6,2);loatBay(w,s,muc,s.K.bay[0],K);s.dot={muc,K,luc:w.t}}
function haiDot(w){for(const s of w.tau){const D=s.dot;if(!D)continue;const e=w.tau[D.muc],het=hetMoi(w,e);if(!het&&w.t-D.luc<7)continue;s.dot=null;w.noi(s,het?'Nó hết mồi rồi. Tên lửa nặng, phóng!':'Không chờ nữa. Tên lửa nặng, phóng!',7,2);loatNang(w,s,D.muc,D.K);loatBay(w,s,D.muc,s.K.bay[1],D.K)}}
// địch bắn thử một loạt vào tàu đang xem
export function loatDich(w,s){const e=w.bai.ngang;for(let i=0;i<8;i++)hen(w,i*.22,()=>{const o=diem(e,0,-12);phong(w,'be',e.phe,{x:o.x,y:6,z:o.z,dx:0,dy:1,dz:0},{s:s.id},e.id)})}
function dem(w){const K=w.bai?.kq;if(!K)return;const song=new Set(w.tl);K.L=K.L.filter(t=>{if(song.has(t))return true;if(t.trung){K.trung[t.l]++;K.st+=t.trung}else if(t.hp<=0)K.chan[t.l]++;else if(t.lac)K.moi[t.l]++;return false})}
// ---------- chỗ nấp cho bãi thử của Phòng không hạm: một tàu ngầm và một khu trục nằm khuất sau đảo ----------
export function choNap(s,tranh){let b=null;for(let r=230;r<=430;r+=20)for(let g=0;g<6.283;g+=.13){const p={x:s.x+Math.sin(g)*r,z:s.z+Math.cos(g)*r};if(p.x<40||p.z<40||p.x>W-40||p.z>H-40||toiBo(p.x,p.z)<30||!chan(s.x,s.z,p.x,p.z,.72)||tranh.some(q=>xa(q,p)<90))continue;const d=-r+Math.min(60,toiBo(p.x,p.z));if(!b||d>b.d)b={d,...p}}return b}
