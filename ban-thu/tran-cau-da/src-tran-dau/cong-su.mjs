// CÔNG BINH: bộ binh kiêm công binh (04_luc-quan). Sư đoàn đứng giữ đất thì họ TỰ đào, không có nút bấm, không tốn tài nguyên.
//   hào  : đất lõm xuống, bờ đất phía trước. Lính trong hào không có sườn (05_giao-tranh).
//   ụ xe : vòng cung đất trước mũi xe tăng, chỉ che mặt trước.
//   kẽm  : dây thép gai trước hào, làm chậm bộ binh; xe tăng cán qua thì đứt.
// Đất được đắp THẬT vào bản đồ độ cao nên tầm nhìn, đường đạn, chỗ nấp tự đúng theo. Bom là thứ phá công sự nhanh nhất, rocket gần như vô ích.
import {W,H,O,NX,NZ,CAU,ganDuong,suoi} from './dia-hinh.mjs'
import {xa,kep,tamCua,DT} from './nao.mjs'
export const CS={hao:{cong:25,tho:3,dai:9},u:{cong:15,tho:2},gai:{cong:9,tho:2,dai:9}},BUOC=6
const V8=['bắc','đông bắc','đông','đông nam','nam','tây nam','tây','tây bắc'],huong=(x,z)=>V8[Math.round((Math.atan2(x,-z)*180/Math.PI+360)%360/45)%8]
const duoc=(w,x,z,duong=2.3)=>x>7&&z>7&&x<W-7&&z<H-7&&w.thoang(1,x,z)&&!w.dat.rung[w.o(x,z)]&&!w.vc[(z|0)*W+(x|0)]&&Math.abs(x-suoi(z))>7.5&&ganDuong(x,z)>duong&&!CAU.some(c=>Math.hypot(x-c.x,z-c.z)<14)
const diemCS=(C,u,n)=>({x:C.x+C.tx*u+C.hx*n,z:C.z+C.tz*u+C.hz*n})
// khoảng cách từ một điểm tới công sự (hào, kẽm là đoạn thẳng; ụ là vòng cung quanh xe)
export function toiCS(C,x,z){const dx=x-C.x,dz=z-C.z;if(C.loai==='u')return Math.abs(Math.hypot(dx,dz)-4.3);const u=kep(dx*C.tx+dz*C.tz,-C.dai/2,C.dai/2);return Math.hypot(dx-C.tx*u,dz-C.tz*u)}
function them(w,loai,b,x,z,hx,hz,xe){
  const L=Math.hypot(hx,hz)||1,C={id:w.cs.length,loai,phe:b.phe,b:b.id,x,z,hx:hx/L,hz:hz/L,tx:-hz/L,tz:hx/L,dai:CS[loai].dai||0,p:0,buoc:0,hp:100,hong:0,xe:xe?.id??null,vang:w.t,lo:0,d:[]};w.cs.push(C)
  // mỗi đỉnh lưới đất sẽ nâng / hạ bao nhiêu khi xong hẳn
  if(loai!=='gai'){const R=8;for(let j=Math.max(1,(z-R)/O|0);j<=Math.min(NZ-1,(z+R)/O+1);j++)for(let i=Math.max(1,(x-R)/O|0);i<=Math.min(NX-1,(x+R)/O+1);i++){const dx=i*O-x,dz=j*O-z,u=dx*C.tx+dz*C.tz,n=dx*C.hx+dz*C.hz;let k=0
    if(loai==='hao'){const A=kep((C.dai/2+1.3-Math.abs(u))/1.4,0,1);k=A*(-.6*Math.exp(-((n/1.25)**2))+.6*Math.exp(-(((n-2.3)/1.15)**2))+.18*Math.exp(-(((n+2.4)/1)**2)))}
    else{const r=Math.hypot(dx,dz),g=Math.abs(Math.atan2(u,n));k=1.05*Math.exp(-(((r-4.3)/1.1)**2))*kep((1.45-g)/.4,0,1)-.4*Math.exp(-((r/2.4)**2))}
    if(Math.abs(k)>.03)C.d.push([j*(NX+1)+i,k])}}
  if(xe)xe.u=C.id;return C}
export const choTho=(C,k)=>C.loai==='hao'?{...diemCS(C,(k-1)*2.8,-.6),a:Math.atan2(C.hx,C.hz)}:C.loai==='gai'?{...diemCS(C,(k-.5)*4.4,-1.2),a:Math.atan2(C.hx,C.hz)}:(g=>({x:C.x+(C.hx*Math.cos(g)+C.tx*Math.sin(g))*6.4,z:C.z+(C.hz*Math.cos(g)+C.tz*Math.sin(g))*6.4,a:Math.atan2(-(C.hx*Math.cos(g)+C.tx*Math.sin(g)),-(C.hz*Math.cos(g)+C.tz*Math.sin(g)))}))((k-.5)*1.1)
const dangLam=(s,C)=>s.csId===C.id&&(s.viec.k==='dao'||s.viec.k==='di'&&s.viec.vi==='dao')
// ---------- tiểu đoàn trưởng bộ binh: nhìn thế đất, vạch tuyến ----------
function vachHao(w,b,v){
  const hx=v.hx,hz=v.hz,tx=-hz,tz=hx,ra=[];for(const s of[-1,1]){let t=null
    for(const n of[-5,-2,1,4,7,10,13,17])for(const q of[0,4.5,7,10,13,16,20]){const c=.24*s,x=v.x+hx*n+tx*q*s,z=v.z+hz*n+tz*q*s,ax=hx*Math.cos(c)+tx*Math.sin(c),az=hz*Math.cos(c)+tz*Math.sin(c),C={x,z,hx:ax,hz:az,tx:-az,tz:ax};let ok=Math.hypot(x-w.diem[b.sd.lenh.p].x,z-w.diem[b.sd.lenh.p].z)>4.5
      for(const u of[-4.6,-2.3,0,2.3,4.6]){if(!ok)break;for(const k of[-.8,2.6]){const p=diemCS(C,u,k);if(!duoc(w,p.x,p.z)){ok=false;break}}}if(!ok||ra.some(o=>xa(o,C)<10.5)||w.cs.some(o=>!o.hong&&xa(o,C)<10.5))continue
      let p=-Math.abs(n-7)*.45-Math.abs(q-8)*.5;for(const g of[-.55,0,.55])for(const R of[18,30,42]){const a=Math.atan2(ax,az)+g,X=x+Math.sin(a)*R,Z=z+Math.cos(a)*R;if(X>3&&Z>3&&X<W-3&&Z<H-3&&w.thayNhau(x,z,1.5,X,Z,1.2,8,true))p+=1.6}if(!t||p>t.p)t={...C,p}}
    if(t)ra.push(t)}
  return ra}
// phe máy cho sư đoàn liều hơn đi đánh trước: sư đoàn đó sắp đi nên không đào, sư đoàn kia ở lại thì đào
export const diTruoc=(w,f)=>f===1||w.tuDong?w.sd.filter(d=>d.phe===f).reduce((a,d)=>d.tuong.lieu>a.tuong.lieu?d:a):null
export function xayCS(w,b,us,ds){
  const v=b.viec,d=b.sd;if(w.t<(b.csT??1.2)||us.length<3||!d.kh?.thu||w.t<30&&diTruoc(w,d.phe)===d)return;b.csT=w.t+.9
  if(ds.some(e=>xa(e,b.tam)<54)||us.filter(s=>xa(s,v)<26).length<us.length*.5)return
  const tr=us.find(u=>u.vai==='truong')||us[0],cua=()=>w.cs.filter(C=>C.phe===b.phe&&!C.hong)
  if(v.vach===undefined){v.vach=1;const cu=cua().filter(C=>C.loai==='hao'&&xa(C,v)<24&&C.hx*v.hx+C.hz*v.hz>.3),L=cu.length>1?[]:vachHao(w,b,v).slice(0,2-cu.length);for(const o of L)them(w,'hao',b,o.x,o.z,o.hx,o.hz)
    if(L.length){w.hieu(tr,'chi',v.x+v.hx*30,v.z+v.hz*30);w.noi(tr,`Địch sẽ tới từ phía ${huong(v.hx,v.hz)}. Đào hào ngay đây!`,6,3);w.sk.push({k:'daohao',phe:b.phe,x:L[0].x,z:L[0].z,b:b.id})}}
  // ụ đất cho từng xe tăng đang đứng giữ, rồi tới dây kẽm trước hào
  const hao=cua().filter(C=>C.loai==='hao'&&C.b===b.id&&xa(C,v)<34);if(hao.every(C=>C.p>.2)){
    for(const T of[d.T1,d.T2])if(['thu','ghim'].includes(T.viec.k)&&!T.viec.giau)for(const u of w.song(T)){if(u.duong||u.thuong||!u.vt||u.u!=null||xa(u,b.tam)>58||xa(u,u.vt)>3)continue;const hx=u.vt.hx,hz=u.vt.hz;let ok=true;for(const g of[-.8,0,.8]){const x=u.vt.x+(hx*Math.cos(g)-hz*Math.sin(g))*4.6,z=u.vt.z+(hz*Math.cos(g)+hx*Math.sin(g))*4.6;if(!duoc(w,x,z,1.8)||w.cs.some(C=>!C.hong&&toiCS(C,x,z)<3))ok=false}if(!ok){u.u=-1;continue}them(w,'u',b,u.vt.x,u.vt.z,hx,hz,u);w.noi(u,'Công binh, đắp cho tôi cái ụ!',4,14)}
    for(const h of hao)if(h.p>=1&&!h.kem){h.kem=1;const q=diemCS(h,0,8.5);if([-4.4,-2,2,4.4].every(u=>{const p=diemCS(h,u,8.5);return duoc(w,p.x,p.z,2.2)})&&!w.cs.some(C=>!C.hong&&toiCS(C,q.x,q.z)<4))them(w,'gai',b,q.x,q.z,h.hx,h.hz)}}
  // chia việc: xạ thủ súng máy và một tổ chống tăng canh gác, còn lại đào
  const viec=cua().filter(C=>C.p<1&&C.b===b.id);if(!viec.length)return;const canh=new Set(us.filter(s=>s.vai==='may'||s===tr||s.vai==='at'&&s.to===1&&s.i%6===2).slice(0,us.length>7?4:1)),ranh=us.filter(s=>!canh.has(s)&&(s.viec.k==='dung'||s.viec.k==='nap'||s.viec.k==='di'&&s.viec.vi===undefined&&xa(s,b.viec)<40)&&s.giup==null)
  for(const C of viec){const m=CS[C.loai].tho;for(let k=0;k<m&&ranh.length;k++){if(us.some(s=>dangLam(s,C)&&s.csK===k))continue;const q=choTho(C,k),s=ranh.reduce((a,c)=>xa(a,q)<xa(c,q)?a:c);if(xa(s,q)>62)break;if(w.linhToi(s,q.x,q.z,{toc:4.2,vi:'dao',K:0})){s.csId=C.id;s.csK=k;ranh.splice(ranh.indexOf(s),1)}}}
}
export function boXeng(w,b,us,ds){let n=0;for(const s of us)if(s.viec.k==='dao'||s.viec.k==='di'&&s.viec.vi==='dao'){s.csId=null;s.viec={k:'dung',t:0};n++;if(ds.length)w.raCho(s,w.timCho(s,ds,{tam:s,R:14,hx:b.viec.hx??1,hz:b.viec.hz??0}),{toc:5.4})}if(n&&ds.length)w.noi(us[0],'Địch tới! Bỏ xẻng, vào vị trí!',5,8)}
export function lamDao(w,s){ // một người, một nhịp xúc
  const C=w.cs[s.csId];if(!C||C.hong||C.p>=1){s.csId=null;s.viec={k:'dung',t:0};return}const q=choTho(C,s.csK);s.a+=kep(Math.atan2(Math.sin(q.a-s.a),Math.cos(q.a-s.a)),-.5,.5);s.v=0;s.dung=.9;s.nx=Math.sin(q.a);s.nz=Math.cos(q.a);s.viec.kieu=C.loai==='gai'?'xep':'xuc';C.vang=w.t;C.p=Math.min(1,C.p+DT/CS[C.loai].cong);nang(w,C);if(C.p>=1)xongCS(w,C)}
function nang(w,C){const D=w.dat,b=Math.min(BUOC,C.p*BUOC+1e-6|0);if(b<=C.buoc)return;D.goc||=D.cao.slice();const k=(b-C.buoc)/BUOC;C.buoc=b;for(const[i,h]of C.d)D.cao[i]+=h*k;w.sk.push({k:'cs',cs:C.id})}
function xongCS(w,C){
  w.sk.push({k:'xongcs',cs:C.id,x:C.x,z:C.z,phe:C.phe,loai:C.loai});const nguoi=w.dv.filter(s=>dangLam(s,C));for(const s of nguoi){s.csId=null;s.viec={k:'dung',t:0}}
  if(C.loai==='hao'){C.cho=[];for(let i=0;i<5;i++){const p=diemCS(C,(i-2)*1.95,-.1),c={x:p.x,z:p.z,px:p.x,pz:p.z,nx:C.hx,nz:C.hz,thap:true,v:null,ng:0,cs:C.id,ai:null};w.themCho(c);C.cho.push(c)}
    for(const o of oQuanh(w,C))w.gia[0][o]+=1.6;const b=w.td[C.b],L=w.song(b).filter(s=>['dung','nap'].includes(s.viec.k)&&!w.cs[s.cho?.cs]);for(const c of C.cho){if(c.ai!==null||!L.length)continue;const s=L.reduce((a,q)=>xa(a,c)<xa(q,c)?a:q);if(xa(s,c)>26)break;L.splice(L.indexOf(s),1);w.raCho(s,c,{toc:3.6})}w.noi(nguoi[0]||w.song(b)[0],'Hào xong! Vào vị trí!',5,4)}
  else if(C.loai==='u'){const u=w.dv[C.xe];if(u?.vt)u.vt.n=null;w.noi(u,'Ụ đất xong. Chỉ còn tháp pháo nhô lên!',4,9);for(const o of oQuanh(w,C))w.gia[0][o]+=2.4}
  else for(const o of oQuanh(w,C))w.gia[1][o]+=3}
const oQuanh=(w,C)=>{const S=new Set();for(let k=-4;k<=4;k++){const g=k*.26,p=C.loai==='u'?{x:C.x+(C.hx*Math.cos(g)+C.tx*Math.sin(g))*4.3,z:C.z+(C.hz*Math.cos(g)+C.tz*Math.sin(g))*4.3}:diemCS(C,k*C.dai/8,C.loai==='hao'?1:0);S.add(w.o(p.x,p.z))}return S}
export function sapCS(w,C,im){if(C.hong)return;C.hong=1;if(!im&&w.dangLoat&&C.phe!==w.dangLoat.phe)w.dangLoat.cs=(w.dangLoat.cs||0)+1;for(const[i,h]of C.d)w.dat.cao[i]-=h*C.buoc/BUOC*.6;if(C.p>=1)for(const o of oQuanh(w,C)){if(C.loai==='gai')w.gia[1][o]-=3;else w.gia[0][o]-=C.loai==='u'?2.4:1.6}if(C.cho)for(const c of C.cho){c.hong=1;const s=c.ai!==null&&w.dv[c.ai];if(s&&s.cho===c)w.tra(s)}if(C.xe!=null&&w.dv[C.xe].u===C.id)w.dv[C.xe].u=null;w.sk.push({k:'sapcs',cs:C.id,x:C.x,z:C.z,im:im?1:0})}
export const noCS=(w,x,z,R,st)=>{for(const C of w.cs)if(!C.hong&&C.p>.15&&toiCS(C,x,z)<R){C.hp-=st;if(C.hp<=0)sapCS(w,C)}}
// ụ đất nuốt đạn bắn thẳng vào mặt trước: đủ 100% thì chặn một nửa (05_giao-tranh), bắn vào hông thì không
export function chanU(w,e,d){const C=e.u!=null&&e.u>=0?w.cs[e.u]:null;if(!C||C.hong||C.p<1||xa(e,C)>2.6)return false;const x=d.x-e.x,z=d.z-e.z,L=Math.hypot(x,z)||1;if((x*C.hx+z*C.hz)/L<.5||w.r()>.5)return false;C.hp-=11;const q={x:C.x+x/L*4.2,z:C.z+z/L*4.2};w.sk.push({k:'no',x:q.x,z:q.z,to:0},{k:'trungu',x:q.x,z:q.z});w.noi(e,'Trúng ụ đất, xe không sao!',4,7);e.trungLuc=w.t;if(C.hp<=0)sapCS(w,C);return true}
export function nhipCS(w){ // mỗi giây: ai đã nhìn thấy công sự nào; bỏ không thì sụt dần; xe cán đứt kẽm
  for(const C of w.cs){if(C.hong)continue
    if(!C.lo&&C.p>.3)C.lo=w.dv.some(u=>u.phe!==C.phe&&u.hp>0&&u.viec.k!=='guc'&&xa(u,C)<60&&w.thayNhau(u.x,u.z,u.xe?2.3:1.6,C.x+C.hx*2.3,C.z+C.hz*2.3,.9,9))?w.t:0
    if(C.loai==='gai'&&w.dv.some(u=>u.xe&&u.hp>0&&Math.abs(u.v)>1&&toiCS(C,u.x,u.z)<2.2)){sapCS(w,C);continue}
    if(C.loai==='u'){const u=w.dv[C.xe];if(u.hp<=0||xa(u,C)>7){if(C.p<1){sapCS(w,C,1);continue}if(u.u===C.id)u.u=null}}
    if(w.dv.some(u=>u.loai==='binh'&&u.hp>0&&u.phe===C.phe&&xa(u,C)<46))C.vang=w.t;else if(w.t-C.vang>45&&(C.hp-=2.5)<=0)sapCS(w,C,1)}
}
export const chamKem=(w,s)=>w.cs.some(C=>C.loai==='gai'&&C.p>=1&&!C.hong&&Math.abs(C.x-s.x)<6&&Math.abs(C.z-s.z)<6&&toiCS(C,s.x,s.z)<1.1)
export const csDaThay=(w,phe,q,R)=>w.cs.filter(C=>C.phe!==phe&&!C.hong&&C.lo&&C.loai!=='gai'&&xa(C,q)<R)
