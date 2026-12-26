// TRÊN TRỜI: tướng không quân, tiêm kích Falcon, ném bom Valkyrie, trực thăng của sư đoàn, và phòng không SkyGuard dưới đất.
// Mỗi máy bay là một chiếc thật: cất cánh, bay, hết đạn thì về nạp, bị bắn rơi là mất hẳn. Không có "gọi bom từ trên trời xuống".
// Luật lấy từ 13_tuong (tướng không quân), 05_giao-tranh (bom, trực thăng), 07_vu-khi-dan (tên lửa trượt phải thấy lý do).
import {W,H} from './dia-hinh.mjs'
import {xa,kep,gocN,tamCua,DT,LOAI} from './nao.mjs'
import {chi,phao,thuaThang} from './tuong.mjs'
export const TUONGK={
  Kestrel:{ten:'Kestrel',nep:'Giữ trời',ta:'Luôn giữ hai tiêm kích canh trời, chỉ cho ném bom khi đường bay sạch.',lieu:.15,giu:2,mau:'#6fa8c9'},
  Thunderclap:{ten:'Thunderclap',nep:'Dọn đường',ta:'Dập phòng không trước, rồi dồn cả đội ném bom vào một chỗ.',lieu:.35,giu:1,mau:'#d8b13c'},
}
export const BAY={falcon:{hp:70,toc:64,quay:2,cao:27,moi:3,dan:2},valk:{hp:230,toc:46,quay:1.4,cao:23,moi:4,dan:7},truc:{hp:95,toc:24,quay:2.4,cao:6.5,moi:3,dan:6}}
// tên lửa: tốc độ, độ ngoặt, thời gian cháy, sát thương. Ngoặt có hạn nên máy bay lượn gấp thì tên lửa trượt thật
const TEN={kk:{v:140,quay:4.2,dai:1.15,st:62},dk:{v:128,quay:3.7,dai:1.2,st:50},rada:{v:125,quay:3.2,dai:1.9,st:75},tt:{v:80,quay:4.2,dai:1.6,st:0}}
const TAM_PK=80,SUNG_PK=46
const dao=(f,x,z)=>f?{x:W-x,z:H-z}:{x,z}
export const SAN=[0,1].map(f=>({...dao(f,-36,90),dau:dao(f,-36,130),a:f?0:Math.PI}))
export const choDau=(f,l,i)=>dao(f,-21,l==='valk'?[56,68,80][i]:[100,108.5,117,125.5][i]),baiTruc=(f,k,i)=>dao(f,12,(k?112:60)+i*10)
const nenDat=(w,x,z)=>x<0||x>W||z<0||z>H?0:w.y(x,z)
export const dangBay=m=>m.tt!=='dau'&&m.tt!=='nap'&&m.tt!=='mat'&&m.tt!=='lan'&&m.tt!=='roi'&&m.tt!=='lanve'
const song=m=>m.tt!=='mat'&&m.tt!=='roi',CON=['bay','phuc','nho','thut']

export const GBOM=26,DABOM=.8 // bom rơi nhanh dần theo trọng lực của sa bàn, giữ bốn phần năm đà tiến của máy bay
export function moKhong(w,phe,ten){
  const K={id:'k'+phe,phe,tuong:TUONGK[ten],dot:null,trinh:null,kh:null,pk:new Map(),nghiT:phe?24:19,tuanT:18,mat:0,kho:{falcon:3,valk:4,truc:2}};w.kq.push(K)
  for(let i=0;i<4;i++)them(w,'falcon',phe,i,choDau(phe,'falcon',i));for(let i=0;i<3;i++)them(w,'valk',phe,i,choDau(phe,'valk',i))
  for(const d of w.sd)if(d.phe===phe)d.TR=[0,1].map(i=>them(w,'truc',phe,i,baiTruc(phe,d.k,i),d))
}
function them(w,loai,phe,i,p,d){const L=BAY[loai],a=phe?Math.PI/2:-Math.PI/2,y=nenDat(w,p.x,p.z),m={id:w.mb.length,loai,phe,i,sd:d?.id??null,x:p.x,z:p.z,y,a:loai==='truc'?-a:a,b:0,n:0,v:0,vx:0,vz:0,hp:L.hp,tt:'dau',dan:L.dan,moi:L.moi,nap:0,viec:null,bai:p,muc:null,neT:0};for(const k of['x','y','z','a','b','n'])m['p'+k]=m[k];w.mb.push(m);return m}
const chiK=(w,K,c,uu=5,x,z)=>w.sk.push({k:'tuong',d:K.id,phe:K.phe,c,uu,x:x??SAN[K.phe].x,z:z??SAN[K.phe].z})
export function noiB(w,m,c,uu=3,cach=6){const k='b'+m.phe+c;if(w.t<(w.noiLuc[k]??-99)+cach)return;w.noiLuc[k]=w.t;w.sk.push({k:'noi',m:m.id,phe:m.phe,c,uu,x:m.x,z:m.z})}

export function capKhong(w){
  for(const m of w.mb)for(const k of['x','y','z','a','b','n'])m['p'+k]=m[k];for(const t of w.tl){t.px=t.x;t.py=t.y;t.pz=t.z}
  if(w.tick%3===0)doTroi(w)
  for(const K of w.kq){if((w.tick+K.phe*5)%10===0)nghiKhong(w,K);if(K.dot)nghiDot(w,K)}
  for(const d of w.sd)if((w.tick+d.id*3+1)%10===0)nghiTruc(w,d)
  for(const m of w.mb)if(m.tt!=='mat')(m.tt==='roi'?roi:m.loai==='truc'?lamTruc:lamBay)(w,m)
  bayTen(w)
}
// ---------- ai thấy ai trên trời ----------
function doTroi(w){
  for(const f of[0,1]){const B=w.troi[f],ta=w.dv.filter(u=>u.phe===f&&u.hp>0&&u.viec.k!=='guc'),rd=ta.filter(u=>u.loai==='pk'&&u.rada),K=w.kq[f]
    for(const m of w.mb){if(m.phe===f||!dangBay(m)&&m.tt!=='roi')continue;const h=m.y-nenDat(w,m.x,m.z),thap=h<9,mat=(u,R,hu)=>{const d=xa(u,m);return d<R&&(!thap||d<12||w.thayNhau(u.x,u.z,hu,kep(m.x,1,W-1),kep(m.z,1,H-1),h,13,true))} // bay thấp thì núp được sau đồi, sau rừng
      const u=rd.find(u=>mat(u,96,3.4))||(h>8&&xa(m,SAN[f])<120?1:0)||ta.find(u=>mat(u,46,2));if(!u)continue;const cu=B.get(m.id)
      if(u!==1&&(!cu||w.t-cu.t>9))w.noi(u,m.loai==='truc'?'Trực thăng địch!':'Máy bay địch!',4,9);B.set(m.id,{x:m.x,z:m.z,t:w.t})}
    // máy bay ta đang bay thì nhìn thấy xe địch bên dưới (không thấy người, không thấy trong rừng)
    const bay=w.mb.filter(m=>m.phe===f&&dangBay(m));for(const m of bay)for(const e of w.dv)if(e.phe!==f&&e.xe&&e.hp>0&&xa(e,m)<38&&!w.trongR(e.x,e.z)&&(m.loai!=='truc'||m.tt==='nho'))w.biet[f].set(e.id,{id:e.id,x:e.x,z:e.z,t:w.t,loai:e.loai,a:e.a,hp:e.hp,v:Math.abs(e.v),lui:!!e.dangLui})
    // bản đồ phòng không địch của tướng không quân: thấy bằng mắt, hoặc bắt được sóng radar
    for(const e of w.dv)if(e.phe!==f&&e.loai==='pk'){if(e.hp<=0){K.pk.delete(e.id);continue}const b=w.biet[f].get(e.id);if(b&&w.t-b.t<2)K.pk.set(e.id,{id:e.id,x:b.x,z:b.z,t:b.t});else if(e.rada&&(bay.some(m=>xa(m,e)<125)||rd.some(u=>xa(u,e)<125)))K.pk.set(e.id,{id:e.id,x:e.x,z:e.z,t:w.t})}}
}
const thayTroi=(w,f,tuoi=1.6)=>w.mb.filter(m=>m.phe!==f&&song(m)&&dangBay(m)&&w.t-(w.troi[f].get(m.id)?.t??-99)<tuoi)
const dapRoi=(w,id)=>w.dv[id].tatDen>w.t+.5
export const pkBiet=(w,K)=>[...K.pk.values()].filter(p=>w.t-p.t<55)
// ==================== PHÒNG KHÔNG SKYGUARD ====================
// Xe 1 đi sau mũi tăng, xe 2 giữ trận địa pháo. Đứng chỗ xe tăng địch không nhìn thấy nhưng trời phải thoáng.
export function nghiPK(w,b,us){
  const d=b.sd,h=d.kh;b.tam=tamCua(us);if(!h)return;const a=h.a,manh=[d.T1,d.T2,d.BB].map(q=>w.song(q)).filter(l=>l.length>=(l[0]?.loai==='binh'?5:2)),L=manh.map(tamCua),ph=w.song(d.PH).concat(w.song(d.RK)),c=L.length?L.reduce((p,q)=>p.x*a.x+p.z*a.z>q.x*a.x+q.z*a.z?p:q):d.tam||h.P
  us.forEach((u,i)=>{if(w.t-(u.biPhao??-9)<.6&&!(u.tatDen>w.t)&&w.t>(u.phT??0)){u.phT=w.t+24;return tatMay(w,u,'Pháo tới! Tắt radar, dời trận địa!',7)}
    const mui=!i||!ph.length,t=mui?c:tamCua(ph),k=mui?-24:8,neo={x:kep(t.x+a.x*k,7,W-7),z:kep(t.z+a.z*k,7,H-7)},ds=w.doe(b.phe,6),gan=ds.find(e=>e.loai==='tang'&&xa(e,u)<46);if(u.tatDen>w.t)return
    if(gan&&w.t>(u.luiT??0)){u.luiT=w.t+6;const l=xa(gan,u)||1;w.xeToi(u,kep(u.x+(u.x-gan.x)/l*28,6,W-6),kep(u.z+(u.z-gan.z)/l*28,6,H-6),{kieu:'lui',K:3});w.noi(u,'Tăng địch tới gần, lùi lại!',3);return}
    if(ds.some(e=>e.loai==='tang'&&xa(e,neo)<34)&&!ds.some(e=>e.loai==='tang'&&xa(e,u)<46))return // chỗ định tới còn tăng địch thì đứng yên
    if(u.duong?xa(u.mt,neo)<30:xa(u,neo)<20||u.nham!=null)return;let tot=null;const D=ds.filter(e=>e.xe!==0&&xa(e,neo)<75).slice(0,4)
    for(let z=neo.z-14;z<=neo.z+14;z+=5.6)for(let x=neo.x-14;x<=neo.x+14;x+=5.6){if(!w.thoang(0,x,z)||w.trongR(x,z))continue;let p=-xa(neo,{x,z})-xa(u,{x,z})*.15;for(const e of D)if(w.thayNhau(e.x,e.z,2.1,x,z,1.9,9,true))p-=16;for(const o of w.dv)if(o!==u&&o.xe&&o.hp>0&&xa(o,{x,z})<7)p-=9;if(!tot||p>tot.p)tot={p,x,z}}
    if(tot)w.xeToi(u,tot.x,tot.z,{K:2.5})})
}
function tatMay(w,u,c,lau){u.rada=false;u.tatDen=w.t+lau;u.nham=null;w.noi(u,c,5,3);const g=w.r()*6.283;let q=null;for(let k=0;k<6&&!q;k++){const s=g+k*1.05,x=kep(u.x+Math.sin(s)*17,6,W-6),z=kep(u.z+Math.cos(s)*17,6,H-6);if(w.thoang(0,x,z))q={x,z}}if(q)w.xeToi(u,q.x,q.z,{K:1});if(u.khoi>0){u.khoi--;w.nemKhoi(u,u.x,u.z,7)}}
export function lamPK(w,u){
  const b=u.td,f=u.phe,kin=b.sd.tuong.phan==='phuckich';if(u.duong)w.theoDuong(u,LOAI.pk.toc);else w.dung(u,u.a)
  if(u.tatDen!==undefined&&w.t>=u.tatDen){u.tatDen=undefined;if(!kin)w.noi(u,'Bật lại radar!',2)}
  const tat=u.tatDen>w.t,L=thayTroi(w,f,1.2)
  if(kin&&!tat&&!(b.noT>w.t)&&L.some(m=>xa(m,u)<37)){b.noT=w.t+12;w.noi(u,'Chúng bay vào rồi. Bật radar, bắn!',5)} // Old Fox: tắt radar nằm im, chờ máy bay vào sát
  u.rada=!tat&&(!kin||b.noT>w.t);if(tat){u.nham=null;return}
  if((w.tick+u.id)%3===0){let m=null,mp=-1e9;const ban=b.us.find(q=>q!==u&&q.hp>0);for(const e of L){const d=xa(u,e);if(d>(u.rada?TAM_PK:SUNG_PK)||kin&&!u.rada)continue;let p=-d*.55+(e.loai==='valk'?30+(e.viec?.vao?25:0):e.loai==='truc'?20:8);if(ban?.nham===e.id)p-=24;if(u.nham===e.id)p+=8;if(p>mp)mp=p,m=e.id}if(m!==u.nham)u.khoa=0;u.nham=m}
  const e=u.nham!=null?w.mb[u.nham]:null;if(!e||!song(e)){u.nham=null;u.nang=Math.max(.12,(u.nang||0)-DT);u.ta=gocN(u.ta+.5*DT);return}
  const d=xa(u,e),tx=e.x+Math.sin(e.a)*e.v*d/300,tz=e.z+Math.cos(e.a)*e.v*d/300,g=gocN(Math.atan2(tx-u.x,tz-u.z)-u.ta),cao=Math.atan2(e.y-w.y(u.x,u.z)-2,d);u.ta=gocN(u.ta+kep(g,-3.4*DT,3.4*DT));u.nang=(u.nang||0)+kep(cao-(u.nang||0),-2.4*DT,2.4*DT)
  if(Math.abs(g)>.16)return;const h=e.y-nenDat(w,e.x,e.z);if(h<9&&!w.thayNhau(u.x,u.z,3.2,kep(e.x,1,W-1),kep(e.z,1,H-1),h,13,true))return
  u.loat=(u.loat||0)+1;if(u.loat>30)u.loat=0;if(d<SUNG_PK&&u.loat<22){u.banLuc=w.t;trungBay(w,e,3.1*kep(1.15-d/54,.15,1)*(e.loai==='falcon'?.4:e.loai==='truc'?.85:.8),u);if(w.tick%2===0)w.sk.push({k:'pkban',id:u.id,m:e.id})}
  u.khoa=(u.khoa||0)+DT;if(u.rada&&Math.abs(u.v)<1.5&&d>16&&u.khoa>(e.loai==='truc'?1.5:.5)&&w.t>(u.tlT??0)){u.tlDem=(u.tlDem||0)+1;u.tlT=w.t+(u.tlDem%2?.7:8.5);u.banLuc=w.t;const c=Math.max(.5,cao),q={x:u.x,z:u.z,y:w.y(u.x,u.z)+3,dx:Math.sin(u.ta)*Math.cos(c),dy:Math.sin(c),dz:Math.cos(u.ta)*Math.cos(c)};phong(w,'dk',f,q,{b:e.id},u.id);w.noi(u,'Tên lửa, phóng!',3,8);w.kq[1-f].pk.set(u.id,{id:u.id,x:u.x,z:u.z,t:w.t})}
}
// ==================== TÊN LỬA: bay thật, ngoặt có hạn ====================
function phong(w,l,phe,q,dich,tu){const d=Math.hypot(q.dx,q.dy,q.dz)||1,t={id:w.tlSo=(w.tlSo||0)+1,l,phe,x:q.x,y:q.y,z:q.z,px:q.x,py:q.y,pz:q.z,dx:q.dx/d,dy:q.dy/d,dz:q.dz/d,t:0,dich,tu,x0:q.x,z0:q.z};w.tl.push(t);w.sk.push({k:'phongtl',l,x:q.x,y:q.y,z:q.z,phe,tl:t.id,tu});return t}
function bayTen(w){
  w.tl=w.tl.filter(t=>{const S=TEN[t.l];t.t+=DT;let p=null,e=null;const D=t.dich
    if(D.b!==undefined){e=w.mb[D.b];if(!song(e))D.b=undefined;else{p=e;const h=e.y-nenDat(w,e.x,e.z);if(t.l==='dk'&&h<6&&!w.thayNhau(kep(t.x0,1,W-1),kep(t.z0,1,H-1),3.2,kep(e.x,1,W-1),kep(e.z,1,H-1),h,10,true)){D.b=undefined;D.x=e.x;D.y=e.y-2;D.z=e.z;noiB(w,e,'Cắt đuôi được rồi!',2)}}} // trực thăng lặn sau đồi: mất dấu
    else if(D.d!==undefined){const u=w.dv[D.d];e=u;if(t.l==='rada'){if(u.rada&&u.hp>0){D.x=u.x;D.z=u.z}D.y=w.y(u.x,u.z)+1;t.ph??=.15+w.r()*.5;if(t.t>t.ph&&!t.bao&&u.hp>0){t.bao=1;if(u.rada)tatMay(w,u,'Tên lửa chống radar! Tắt máy, chạy!',9)}p=D}
      else{if(u.hp<=0||w.tick%2===0&&!w.thayNhau(kep(t.x,1,W-1),kep(t.z,1,H-1),Math.max(1.2,t.y-nenDat(w,t.x,t.z)),u.x,u.z,1.7,14)){D.d=undefined;D.y=w.y(u.x,u.z);D.x=u.x+w.tu(-4,4);D.z=u.z+w.tu(-4,4)}p={x:u.x,y:w.y(u.x,u.z)+1.3,z:u.z}}}
    if(!p&&D.x!==undefined)p=D;if(p){let x=p.x-t.x,y=p.y-t.y,z=p.z-t.z;const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;const c=kep(x*t.dx+y*t.dy+z*t.dz,-1,1),g=Math.acos(c),m=S.quay*DT;if(g<=m){t.dx=x;t.dy=y;t.dz=z}else{const s=Math.sin(g)||1,A=Math.sin(g-m)/s,B=Math.sin(m)/s;t.dx=t.dx*A+x*B;t.dy=t.dy*A+y*B;t.dz=t.dz*A+z*B}}
    const v=S.v*Math.min(1,.4+t.t*3)*DT;if(p){const u=kep((p.x-t.x)*t.dx+(p.y-t.y)*t.dy+(p.z-t.z)*t.dz,0,v),k=Math.hypot(t.x+t.dx*u-p.x,t.y+t.dy*u-p.y,t.z+t.dz*u-p.z);if(k<(t.l==='rada'?1.6:2.7)){t.x=p.x;t.y=p.y;t.z=p.z
        if(D.b!==undefined){w.sk.push({k:'notren',x:t.x,y:t.y,z:t.z,to:1});trungBay(w,e,S.st,null,t)}
        else if(t.l==='tt'&&D.d!==undefined){const g=Math.cos(Math.atan2(t.x0-e.x,t.z0-e.z)-e.a),m=g>.5?'truoc':g<-.766?'sau':'suon';w.sk.push({k:'trungxe',id:e.id,m,x:e.x,z:e.z,rk:1,tr:1});w.trungXe(e,{truoc:24,suon:46,sau:90}[m],null,m)}
        else if(t.l==='rada'||t.l==='tt'){w.sk.push({k:'no',x:t.x,z:t.z,to:1});w.vuNo(t.x,t.z,5,34,null,t.l==='rada'?S.st:12)}else w.sk.push({k:'notren',x:t.x,y:t.y,z:t.z,to:0});return false}}
    t.x+=t.dx*v;t.y+=t.dy*v;t.z+=t.dz*v;if(t.y<nenDat(w,t.x,t.z)+.3){w.sk.push({k:'no',x:kep(t.x,1,W-1),z:kep(t.z,1,H-1),to:t.l==='rada'?1:0});if(t.l==='rada'||t.l==='tt')w.vuNo(t.x,t.z,5,34,null,t.l==='rada'?S.st:12);return false}
    if(t.t>S.dai){w.sk.push({k:'notren',x:t.x,y:t.y,z:t.z,to:0});return false}return true})
}
function trungBay(w,m,st,u,tl){if(!song(m))return;m.hp-=st;if(st>1.6)m.trungLuc=w.t;if(u)w.kq[m.phe].pk.set(u.id,{id:u.id,x:u.x,z:u.z,t:w.t});if(m.hp<=0){m.hp=0;m.tt='roi';m.quayR=w.r()<.5?-1:1;m.vyR=0;m.viec=null;w.kq[m.phe].mat++;w.demBay[tl?tl.l:u?'sungpk':'sung']=(w.demBay[tl?tl.l:u?'sungpk':'sung']||0)+1;w.sk.push({k:'roi',m:m.id,phe:m.phe,x:m.x,y:m.y,z:m.z,loai:m.loai})}}
function roi(w,m){m.vyR-=17*DT;m.a=gocN(m.a+m.quayR*(m.loai==='truc'?4.5:.7)*DT);m.b+=m.quayR*(m.loai==='truc'?.1:1.6)*DT;m.n-=.35*DT;const v=m.loai==='truc'?Math.hypot(m.vx,m.vz)*.8+2:m.v;m.v=v;m.x+=Math.sin(m.a)*v*DT;m.z+=Math.cos(m.a)*v*DT;m.y+=m.vyR*DT;const y=nenDat(w,m.x,m.z);if(m.y<=y+.4){m.y=y;m.tt='mat';w.sk.push({k:'no',x:m.x,z:m.z,to:1});w.sk.push({k:'xacbay',x:m.x,z:m.z});if(m.x>0&&m.x<W&&m.z>0&&m.z<H)w.vuNo(m.x,m.z,4.5,40,null,16)}}

// ==================== TƯỚNG KHÔNG QUÂN ====================
const sanSang=(w,K,l)=>w.mb.filter(m=>m.phe===K.phe&&m.loai===l&&m.tt==='dau'&&m.hp>BAY[l].hp*.6)
const tamBay=(p,q)=>{let r=[];for(let i=1;i<p.length;i++){const L=xa(p[i-1],p[i]),n=Math.ceil(L/6);for(let k=0;k<n;k++)r.push({x:p[i-1].x+(p[i].x-p[i-1].x)*k/n,z:p[i-1].z+(p[i].z-p[i-1].z)*k/n,l:L/n})}return r}
function phoi(w,duong,pk){const lo=pk.map(()=>0);for(const q of duong)pk.forEach((p,i)=>{const d=xa(q,p);if(d<54)lo[i]+=(1-d/54)*q.l/BAY.valk.toc});return lo} // số giây nằm trong lưới lửa của từng xe phòng không
// Dải bom là một hình chữ nhật dọc hướng bay (chiếc dẫn đầu ở giữa, chiếc 2 bên phải, chiếc 3 bên trái): đếm quân ta nằm trong đó
const duoiBom=(w,f,q,hx,hz,n,them=0)=>w.dv.filter(u=>{if(u.phe!==f||u.hp<=0)return false;const x=u.x-q.x,z=u.z-q.z,l=-x*hz+z*hx;return Math.abs(x*hx+z*hz)<25+them&&l>-(n>2?20:9)-them&&l<(n>1?20:9)+them})
function chinhDai(w,K,D,n){ // trượt dải bom sang bên, tới, lui: phủ nhiều địch nhất mà không đè lên quân ta; trả về số quân ta còn nằm dưới
  const f=K.phe,G={tang:3,phao:3.4,rk:3.6,pk:2.4,chihuy:2,binh:.7},ds=w.doe(f,7).filter(e=>xa(e,D.q)<60),diem=q=>{let p=0;for(const e of ds){const x=e.x-q.x,z=e.z-q.z,l=-x*D.hz+z*D.hx;if(Math.abs(x*D.hx+z*D.hz)<22&&l>-(n>2?17:7)&&l<(n>1?17:7))p+=G[e.loai]||1}return p},ta=q=>duoiBom(w,f,q,D.hx,D.hz,n,-1).length
  let b={q:D.q,t:ta(D.q)};b.p=diem(D.q)+1-b.t*5;for(const p of[-18,-12,-6,0,6,12,18])for(const a of[-14,0,14]){if(!p&&!a)continue;const q={x:kep(D.q.x-D.hz*p+D.hx*a,8,W-8),z:kep(D.q.z+D.hx*p+D.hz*a,8,H-8)},e=diem(q);if(e<2)continue;const t=ta(q),d=e-t*5-Math.abs(p)*.04-Math.abs(a)*.03;if(d>b.p)b={q,t,p:d}}
  if(b.q!==D.q)Object.assign(D.q,b.q);return duoiBom(w,f,D.q,D.hx,D.hz,n,-3).length
}
function luiRa(w,K,D,n){ // báo quân ta lùi khỏi dải bom trước khi máy bay tới
  for(const u of duoiBom(w,K.phe,D.q,D.hx,D.hz,n,5)){if(u.luiBom===D.t0+(D.doi||0))continue;u.luiBom=D.t0+(D.doi||0);const l=-(u.x-D.q.x)*D.hz+(u.z-D.q.z)*D.hx,b=(l>=0?1:-1)*((l>=0?n>1:n>2)?27:16)-l,x=kep(u.x-D.hz*b,5,W-5),z=kep(u.z+D.hx*b,5,H-5);if(u.xe)w.xeToi(u,x,z,{K:0,kieu:'lui'});else if(!['keo','bang','lan','guc'].includes(u.viec.k))w.linhToi(u,x,z,{toc:5.4});w.noi(u,'Bom của ta sắp xuống! Lùi ra!',5,9)}}
// Soạn một đợt đánh: thử 16 hướng vào, chọn đường ít bị bắn nhất; còn xe phòng không nào chắn đường thì cử tiêm kích đi dập trước
export function soanDot(w,K,q){
  const T=K.tuong,V=sanSang(w,K,'valk'),F=sanSang(w,K,'falcon'),pk=pkBiet(w,K),f=K.phe,nha=SAN[f];if(!V.length)return{ok:0,ly:'Máy bay ném bom chưa sẵn sàng.'}
  const tap=dao(f,16,q.z<90===!f?28:152),ds=w.doe(f,10).filter(e=>xa(e,q)<20);let tot=null
  for(let i=0;i<16;i++){const g=i*Math.PI/8,hx=Math.sin(g),hz=Math.cos(g),ip={x:q.x-hx*115,z:q.z-hz*115},ra={x:q.x+hx*70,z:q.z+hz*70};if(ip.x<-56||ip.x>W+56||ip.z<-56||ip.z>H+56)continue
    const p=[tap,ip,q,ra,{x:(ra.x+nha.x)/2,z:ra.z<90?-10:H+10},nha],lo=phoi(w,tamBay(p),pk);let doc=0;for(const e of ds)doc+=Math.abs((e.x-q.x)*hx+(e.z-q.z)*hz)-Math.abs((e.x-q.x)*hz-(e.z-q.z)*hx) // rải bom dọc theo hàng quân địch
    let dai=0;for(let k=1;k<p.length;k++)dai+=xa(p[k-1],p[k]);const gan=duoiBom(w,f,q,hx,hz,V.length,-3).length,d=lo.reduce((a,b)=>a+b,0)*30+dai*.05-doc*.12+gan*14;if(!tot||d<tot.d)tot={gan,d,hx,hz,ip,ra,lo}}
  if(!tot)return{ok:0,ly:'Không có đường bay.'};if(tot.gan>3)return{ok:0,ly:'Quân ta đang bám sát chúng, ném lúc này là trúng cả ta.'};const gay=pk.map((p,i)=>({p,lo:tot.lo[i]})).filter(o=>o.lo>.22).sort((a,b)=>b.lo-a.lo),ranh=Math.max(0,F.length-T.giu),canDap=gay.slice(0,2),dap=canDap.slice(0,Math.max(ranh,canDap.length&&F.length>2?1:0)).map((o,i)=>({m:F[i].id,pk:o.p.id}))
  const lo=gay.reduce((s,o)=>s+o.lo*(dap.some(d=>d.pk===o.p.id)?.15:1),0),ho=F.slice(dap.length,dap.length+Math.max(0,ranh-dap.length)).map(m=>m.id),mat=V.length*(1-Math.exp(-lo*.42))+dap.length*.1,n=V.length+dap.length+ho.length
  return{ok:mat/n<=T.lieu,ly:'Phòng không quá dày.',q,tap,...tot,valk:V.map(m=>m.id),dap,ho,mat,n,gay:gay.map(o=>o.p)}
}
export function batDot(w,K,P){
  if(K.dot||!P.ok)return false;const D={...P,k:'bay',ten:'Không kích',i:0,t0:w.t,ph:{ten:'Cất cánh, tập hợp'},P:{x:P.q.x,z:P.q.z,ten:P.q.ten},tha:0,mt:[{pts:[[P.tap.x,P.tap.z],[P.ip.x,P.ip.z],[P.q.x,P.q.z],[P.ra.x,P.ra.z]],loai:'bay'}]};D.ms=[...P.dap.map(d=>d.m),...P.valk,...P.ho];K.dot=K.kh=D;K.trinh=null
  D.ms.forEach((id,i)=>{const m=w.mb[id],d=P.dap.find(d=>d.m===id);m.tt='lan';m.cho=i*.65;m.tha=m.vong=m.qua=0;m.dan=BAY[m.loai].dan;m.vk=d?'rada':'kk';m.viec=m.loai==='valk'?{k:'bom',j:P.valk.indexOf(id)}:d?{k:'dap',pk:d.pk}:{k:'ho'}})
  for(const d of P.dap){const p=w.kq[K.phe].pk.get(d.pk);if(p)D.mt.push({pts:[[P.tap.x,P.tap.z],[p.x,p.z]],loai:'dap'})}
  w.sk.push({k:'kehoach',d:K.id,phe:K.phe,ten:'Không kích',x:P.q.x,z:P.q.z});chiK(w,K,P.dap.length?`${P.dap.length} Falcon dập phòng không trước. ${P.valk.length} Valkyrie chờ ngoài tầm, vào sau.`:P.gay.length||pkBiet(w,K).length?`Bay vòng ngoài tầm phòng không, vào từ ${huong(P)}.`:`${P.valk.length} Valkyrie cất cánh, vào từ ${huong(P)}.`,7);return true
}
const huong=P=>{const g=Math.atan2(-P.hx,P.hz)*180/Math.PI;return['phía bắc','phía đông bắc','phía đông','phía đông nam','phía nam','phía tây nam','phía tây','phía tây bắc'][Math.round(((Math.atan2(-P.hx,P.hz)*180/Math.PI)+360)%360/45)%8]}
export function mucBay(w,f,tru){ // chỗ địch dồn cục, ưu tiên quân đứng yên và trận địa pháo; không có quân ta ở gần
  const ds=w.doe(f,9),ta=w.dv.filter(u=>u.phe===f&&u.hp>0),G={tang:3,phao:3.4,rk:3.6,pk:2.4,chihuy:2,binh:.7};let b=null
  for(const e of ds){if(tru&&xa(e,tru)<24||ta.filter(u=>xa(u,e)<(u.v>2&&(e.x-u.x)*Math.sin(u.a)+(e.z-u.z)*Math.cos(u.a)>0?28:20)).length>1)continue; // xe ta đang chạy tới đó thì chừa rộng hơn
    let p=0,n=0,cs=0;const L=[];for(const q of ds)if(xa(q,e)<14){const hao=w.dv[q.id].cho?.cs!=null||w.trongU(w.dv[q.id]);p+=(G[q.loai]||1)*(q.v>3?.55:1)+(hao?.9:0);if(hao)cs++;n++;L.push(q)}if(p>=4.2&&(!b||p>b.p))b={p,n,cs,...tamCua(L),L}}
  if(b){const D=w.diem.reduce((a,p)=>xa(a,b)<xa(p,b)?a:p),pb=b.L.filter(e=>e.loai==='phao'||e.loai==='rk').length;b.ten=pb>=1&&pb*2>=b.n?'trận địa pháo gần '+D.ten:b.cs>=3?'tuyến hào ở '+D.ten:'cụm quân ở '+D.ten;b.xe=b.L.filter(e=>e.loai!=='binh').length}return b
}
function buBay(w,K){ // máy bay dự bị có hạn: bay tới sân sau một lúc
  if(w.t<(K.buT||0))return;const B=K.kho,cu=w.mb.find(m=>m.phe===K.phe&&m.tt==='mat'&&!m.thay&&B[m.loai]>0);if(!cu)return;if(K.buCho!==cu.id){K.buCho=cu.id;K.buT=w.t+13;return}B[cu.loai]--;cu.thay=1;const d=cu.sd!=null?w.sd[cu.sd]:null,m=them(w,cu.loai,K.phe,cu.i,cu.bai,d);if(d)d.TR[d.TR.indexOf(cu)]=m;K.buT=w.t+8
}
function nghiKhong(w,K){
  buBay(w,K)
  const f=K.phe,may=f===1||w.tuDong,F=sanSang(w,K,'falcon'),T=thayTroi(w,f,2.5),ta=w.dv.filter(u=>u.phe===f&&u.hp>0&&u.xe)
  // máy bay địch vào vùng của ta: cho tiêm kích trực chiến lên chặn
  const pkA=pkBiet(w,K).filter(p=>!dapRoi(w,p.id)),vao=T.filter(m=>pkA.some(p=>xa(p,m)<46)?0:m.loai!=='falcon'||m.viec?.k==='dap'?ta.some(u=>xa(u,m)<62):0),dangCh=w.mb.filter(m=>m.phe===f&&m.loai==='falcon'&&song(m)&&(m.viec?.k==='chan'||m.viec?.k==='tuan'));for(const m of dangCh)if(vao.length&&m.viec.k==='tuan')m.viec={k:'chan',t:w.t}
  if(vao.length&&F.length&&dangCh.length<Math.min(2,vao.length)&&w.t>(K.chanT||0)){K.chanT=w.t+16;const n=Math.min(2,F.length,vao.length+1);for(let i=0;i<n;i++)cho(F[i],i*1.4,{k:'chan',t:w.t});chiK(w,K,`${vao[0].loai==='truc'?'Trực thăng':'Máy bay'} địch vào! Trực chiến cất cánh!`,6)}
  else if(K.tuong.giu>1&&!K.dot&&w.t>K.tuanT&&F.length>=2&&!dangCh.length){K.tuanT=w.t+75;for(let i=0;i<2;i++)cho(F[i],i*1.4,{k:'tuan',c:dao(f,104,90),het:w.t+44,s:i?1:-1});chiK(w,K,'Hai Falcon lên tuần tra, giữ trời cho quân bộ.',5)}
  const T0=K.trinh;if(T0){T0.t++;const q=mucMoi(w,f,T0.q);if(!q&&T0.t>3||T0.t>40){K.trinh=null;K.nghiT=w.t+10}return}
  if(K.dot||w.t<K.nghiT||sanSang(w,K,'valk').length<2)return;const q=mucBay(w,f);if(!q)return;const P=soanDot(w,K,q)
  if(!P.ok){K.nghiT=w.t+6;const p=P.gay?.[0],d=p&&w.sd.filter(d=>d.phe===f&&w.song(d.PH).length&&!d.PH.hang.length&&!(d.kh?.k==='phuckich'&&!d.kh.no)).sort((a,b)=>xa(a.tam||p,p)-xa(b.tam||p,p))[0];if(d&&w.t-p.t<20&&w.t>(K.dapT||0)){K.dapT=w.t+26;d.ban=null;d.phaoLuc=w.t+14;phao(w,d,p.x,p.z,6,5);chiK(w,K,`Phòng không quá dày, ta không nướng máy bay. Xin pháo dập trước.`,7,p.x,p.z);chi(w,d,'Pháo, dập xe phòng không, mở đường cho máy bay!',6)}return}
  if(may)batDot(w,K,P);else if(w.t>(K.trinhT||0)){K.trinhT=w.t+24;K.trinh=toTrinh(w,K,P,q)}
}
const toTrinh=(w,K,P,q)=>({id:++w.trinhSo,t:0,loai:'bay',ten:`Ném bom ${q.ten}`,lam:P.dap.length?`${P.dap.length} Falcon dập phòng không, rồi ${P.valk.length} Valkyrie vào`:`${P.valk.length} Valkyrie, vào từ ${huong(P)}`,duoc:`Khoảng ${q.n||''} mục tiêu đang dồn một chỗ`,gia:P.mat<.4?'Ít khả năng mất máy bay':`Có thể mất ${Math.max(1,Math.round(P.mat))} trên ${P.n} máy bay`,chac:P.mat<.4?'Chắc':P.mat/P.n<.2?'Khá chắc':'Liều',q})
export function kyBay(w,K){const T=K.trinh;if(!T)return;K.trinh=null;danhVao(w,K,T.q)}
export function boBay(w,K){K.trinh=null;K.nghiT=w.t+28}
export function danhVao(w,K,q){ // Tư lệnh đã đồng ý, hoặc chỉ thẳng một điểm: tướng tính lại theo tình hình lúc này
  if(K.dot){chiK(w,K,'Đang có một đợt trên trời. Chờ họ về đã.',5);return false}const m=mucMoi(w,K.phe,q,30);if(!m){chiK(w,K,'Chưa thấy địch ở đó. Ta không thả bom mò.',6);return false}const P=soanDot(w,K,{...m,ten:q.ten});if(!P.ok){chiK(w,K,P.ly+' Bay vào lúc này là mất cả đội.',7);K.nghiT=w.t+6;return false}return batDot(w,K,P)
}
function mucMoi(w,f,q,R=26){const L=w.doe(f,7).filter(e=>xa(e,q)<R);if(!L.length)return null;let b=null;for(const e of L){const N=L.filter(o=>xa(o,e)<13);if(!b||N.length>b.length)b=N}return{...tamCua(b),n:b.length}}
const cho=(m,tre,viec)=>{m.tt='lan';m.cho=tre;m.dan=BAY[m.loai].dan;m.vk='kk';m.viec=viec;m.muc=null}
const veNha=m=>{if(m.tt==='bay'){m.tt='ve';m.doan=0;m.viec={k:'ve'}}else if(m.tt==='lan'){m.tt='lanve';m.viec=null}}
// Mục tiêu cũ hỏng (địch chạy mất, quân ta đã vào sát): tìm ngay mục tiêu khác trong lúc còn mang bom, chỉ về tay không khi hết chỗ đáng đánh
function doiMuc(w,K,D,V,ly){
  if((D.doi||0)>=2||!V.length)return false;const q=mucBay(w,K.phe,D.q);if(!q)return false;const b=V[0],pk=pkBiet(w,K).filter(p=>!dapRoi(w,p.id));let tot=null
  for(let i=0;i<16;i++){const g=i*Math.PI/8,hx=Math.sin(g),hz=Math.cos(g),ip={x:q.x-hx*95,z:q.z-hz*95},ra={x:q.x+hx*70,z:q.z+hz*70};if(ip.x<-58||ip.x>W+58||ip.z<-58||ip.z>H+58)continue;const lo=phoi(w,tamBay([b,ip,q,ra]),pk).reduce((a,c)=>a+c,0),d=lo*40+xa(b,ip)*.5+duoiBom(w,K.phe,q,hx,hz,V.length,-3).length*14;if(!tot||d<tot.d)tot={d,lo,hx,hz,ip,ra}}
  if(!tot||tot.lo>1.6)return false;D.doi=(D.doi||0)+1;D.q=q;D.hx=tot.hx;D.hz=tot.hz;D.ip=tot.ip;D.ra=tot.ra;D.huy=0;D.P={x:q.x,z:q.z,ten:q.ten};D.mt.push({pts:[[b.x,b.z],[tot.ip.x,tot.ip.z],[q.x,q.z]],loai:'bay'});for(const m of V)m.vong=m.qua=0
  chiK(w,K,`${ly} Đổi mục tiêu: ${q.ten}!`,8,q.x,q.z);return true
}
function nghiDot(w,K){
  const D=K.dot,S=D.ms.map(i=>w.mb[i]),V=S.filter(m=>m.loai==='valk'&&(m.tt==='bay'||m.tt==='lan'||m.tt==='cat')),rot=S.filter(m=>!song(m)).length,f=K.phe,pha=(i,ten)=>{D.i=i;D.ph={ten};D.phaT=w.t}
  if(D.i<3){const ve=c=>{chiK(w,K,c,7,V[0]?.x,V[0]?.z);for(const m of S)if(song(m))veNha(m);pha(3,'Quay về')}
    if(!V.length)return ve(S.some(m=>m.loai==='valk'&&song(m))?'Đội ném bom trúng đạn, phải quay về. Cả đội rút!':'Mất cả đội ném bom. Những chiếc còn lại, về ngay!');if(w.t-D.t0>48&&!D.tha)return ve('Chờ quá lâu rồi. Bỏ đợt này, quay về!');if(!D.tha&&rot/S.length>K.tuong.lieu)return ve(`Mất ${rot} máy bay rồi. Bỏ đợt đánh, quay về!`)
    if(D.i===0){if(S.every(m=>!song(m)||m.tt==='bay')||w.t-D.t0>16){pha(1,D.dap.length?'Dập phòng không':'Tới điểm vào');}}
    else if(D.i===1){const gan=xa(V[0],D.ip)<40,xongDap=D.dap.every(d=>!song(w.mb[d.m])||w.mb[d.m].daPhong>D.t0)||w.t-D.phaT>16;D.san=gan;if(gan&&(xongDap||!D.dap.length)){const q=mucMoi(w,f,D.q);if(!q){if(doiMuc(w,K,D,V,'Chúng chạy mất rồi.')){pha(1,'Đổi mục tiêu');return}return ve('Mục tiêu đã chạy mất. Mang bom về.')};Object.assign(D.q,{x:q.x,z:q.z});if(chinhDai(w,K,D,V.length)>5){if(doiMuc(w,K,D,V,'Quân ta đã vào sát chỗ đó.')){pha(1,'Đổi mục tiêu');return}return ve('Quân ta ở quá gần mục tiêu. Không thả!')}
        luiRa(w,K,D,V.length);const l=xa(V[0],D.q)||1;pha(2,'Vào bom');for(const m of V)m.viec.vao=1;chiK(w,K,D.dap.length?'Radar địch tắt rồi. Valkyrie, vào!':'Vào bom!',8,D.q.x,D.q.z);w.sk.push({k:'vaobom',m:V[0].id,x:D.q.x,z:D.q.z,phe:f})}}
    else if(D.i===2){if(!D.tha){const q=mucMoi(w,f,D.q,20);if(q){D.q.x+=kep(q.x-D.q.x,-1.5,1.5);D.q.z+=kep(q.z-D.q.z,-1.5,1.5)}if(w.tick%3===0){D.con=chinhDai(w,K,D,V.length);luiRa(w,K,D,V.length)}if(!D.huy&&V.some(m=>xa(m,D.q)<80&&!m.vong)&&D.con>0){if(doiMuc(w,K,D,V,'Quân ta đang ở dưới!')){pha(1,'Đổi mục tiêu');return}D.huy=1;chiK(w,K,'Quân ta đang ở dưới! Giữ bom, bay qua!',8,D.q.x,D.q.z)}}canhBao(w,D,V,f);if(V.every(m=>m.dan<=0||m.qua)||w.t-D.phaT>16){if(D.tha>5)D.boiT=w.t+1.2;for(const m of S)if(song(m)&&m.tt==='bay'&&m.viec?.k!=='dap'){m.viec={k:'ra',x:D.ra.x,z:D.ra.z,het:w.t+1.6};m.qua=0}else if(song(m))veNha(m);pha(3,'Quay về')}}
  }else if(D.boiT){if(w.t>=D.boiT){D.boiT=0;thuaThang(w,f,D.q)}}
  else if(S.every(m=>!song(m)||m.tt==='nap'||m.tt==='dau'||m.tt==='lanve')){chiK(w,K,rot?`Về ${S.length-rot} chiếc, mất ${rot}.`:D.tha?'Đánh xong, về đủ cả đội.':'Về đủ, chưa thả quả nào.',5);K.dot=K.kh=null;K.nghiT=w.t+4}
}
function canhBao(w,D,V,f){ // quân dưới đất THẤY máy bay lao tới thì tản ra; không thấy thì chịu
  const m=V.find(m=>xa(m,D.q)<84&&w.t-(w.troi[1-f].get(m.id)?.t??-9)<1);if(!m)return;const dx=Math.sin(m.a),dz=Math.cos(m.a);for(const u of w.dv){if(u.phe===f||u.hp<=0||u.neBom===D.t0||u.viec.k==='guc'||xa(u,D.q)>19)continue;u.neBom=D.t0;if(w.r()<.12)continue;const l=(u.x-D.q.x)*dz-(u.z-D.q.z)*dx,s=l>=0?1:-1
    if(u.xe){if(u.loai!=='phao'&&u.loai!=='pk'||u.loai==='phao'&&!u.duong)w.xeToi(u,kep(u.x+dz*s*17,5,W-5),kep(u.z-dx*s*17,5,H-5),{K:0});w.noi(u,'MÁY BAY! Tản ra!',5,8)}else if(!['keo','bang','lan'].includes(u.viec.k)){w.tra(u);u.viec={k:'lan',t:-w.r()*.4,hx:dz*s,hz:-dx*s};w.noi(u,'Máy bay! Nằm xuống!',4,8)}}
}
// ==================== TỪNG CHIẾC MÁY BAY CÁNH CỐ ĐỊNH ====================
function lai(w,m,tx,tz,o={}){const L=BAY[m.loai],d=gocN(Math.atan2(tx-m.x,tz-m.z)-m.a),q=L.quay*(o.gap||1)*DT;m.a=gocN(m.a+kep(d,-q,q));m.b+=(kep(d*2.2,-1,1)*(o.gap?1.3:.95)-m.b)*.24;m.v+=kep((o.v||L.toc)-m.v,-34*DT,30*DT);const vy=kep(((o.y??L.cao)-m.y)*1.9,-20,20);m.y+=vy*DT;m.n+=(vy/Math.max(10,m.v)-m.n)*.3;m.x+=Math.sin(m.a)*m.v*DT;m.z+=Math.cos(m.a)*m.v*DT}
function luon(w,m,c,R,s=1,o={}){const g=Math.atan2(m.x-c.x,m.z-c.z)+.75*s;lai(w,m,c.x+Math.sin(g)*R,c.z+Math.cos(g)*R,o)}
function neTen(w,m){ // thấy tên lửa bám theo: thả mồi, bẻ gấp vuông góc với đường tên lửa tới
  let t=null,td=95;for(const q of w.tl)if(q.dich.b===m.id){const d=Math.hypot(q.x-m.x,q.z-m.z);if(d<td)td=d,t=q}if(!t)return;if(m.moi>0&&!t.moi&&td<68){t.moi=1;m.moi--;w.sk.push({k:'moi',m:m.id,x:m.x,y:m.y,z:m.z,a:m.a});noiB(w,m,'Tên lửa! Thả mồi!',4);if(w.r()<.42){t.dich={x:m.x,y:m.y-5,z:m.z}}}
  if(!t.ne&&td<80){t.ne=1;const g=Math.atan2(t.dx,t.dz),p=gocN(g+Math.PI/2-m.a),q=gocN(g-Math.PI/2-m.a);m.neA=g+(Math.abs(p)<Math.abs(q)?1:-1)*Math.PI/2;m.neT=w.t+.8}}
function lamBay(w,m){
  const f=m.phe,L=BAY[m.loai],S=SAN[f],K=w.kq[f],D=K.dot
  if(m.tt==='dau'){m.v=0;return}if(m.tt==='nap'){m.hp=Math.min(L.hp,m.hp+L.hp/12*DT);if(w.t>m.nap){m.tt='dau';m.dan=L.dan;m.moi=L.moi;m.nap=0}return}
  if(m.tt==='lan'){if((m.cho-=DT)>0)return;const p=S.dau,d=xa(m,p);m.v=Math.min(26,m.v+24*DT);const g=gocN(Math.atan2(p.x-m.x,p.z-m.z)-m.a);m.a=gocN(m.a+kep(g,-3*DT,3*DT));if(Math.abs(g)>1)m.v=Math.min(m.v,4);m.x+=Math.sin(m.a)*m.v*DT;m.z+=Math.cos(m.a)*m.v*DT;m.y+=(0-m.y)*.3;if(d<4){m.tt='cat';m.v=4;w.sk.push({k:'cat',m:m.id,x:m.x,z:m.z,phe:f})}return}
  if(m.tt==='cat'){m.a=gocN(m.a+kep(gocN(S.a-m.a),-3*DT,3*DT));m.x+=(S.dau.x-m.x)*.3;m.v+=34*DT;m.z+=Math.cos(m.a)*m.v*DT;if(m.v>30){m.y+=17*DT;m.n+=(.36-m.n)*.25}if(m.y>9)m.tt='bay';return}
  if(m.tt==='ve'){neTen(w,m);if(w.t<m.neT)return lai(w,m,m.x+Math.sin(m.neA)*40,m.z+Math.cos(m.neA)*40,{gap:1.6});const A=dao(f,6,186),B=dao(f,-36,196);if(m.doan===0){lai(w,m,A.x,A.z);if(xa(m,A)<30)m.doan=1}else if(m.doan===1){lai(w,m,B.x,B.z,{v:34});if(xa(m,B)<20||(f?m.z<B.z:m.z>B.z)&&Math.abs(m.x-B.x)<10)m.doan=2}
    else{const s=f?1:-1,con=(S.dau.z-m.z)*s,truoc=w.mb.some(o=>o!==m&&o.phe===f&&o.tt==='ve'&&o.doan===2&&(o.z-m.z)*s>0&&(o.z-m.z)*s<13);lai(w,m,S.x,m.z+s*20,{v:truoc?18:28,y:kep(con/52*18,.0,L.cao)});if(con<2&&m.y<1.4){m.tt='dap';m.y=0}else if(con<-34){m.doan=0}}return}
  if(m.tt==='dap'){m.y=0;m.n*=.7;m.b*=.7;m.v=Math.max(9,m.v-20*DT);m.a=gocN(m.a+kep(gocN(Math.atan2(S.x-m.x,(f?1:-1)*20)-m.a),-2*DT,2*DT));m.x+=Math.sin(m.a)*m.v*DT;m.z+=Math.cos(m.a)*m.v*DT;if(m.v<=9.1)m.tt='lanve';return}
  if(m.tt==='lanve'){const p=m.bai,d=xa(m,p);if(d<1.4){const g=gocN((f?Math.PI/2:-Math.PI/2)-m.a);m.v=0;m.a=gocN(m.a+kep(g,-2*DT,2*DT));if(Math.abs(g)<.08){m.tt='nap';m.nap=w.t+(m.loai==='valk'?12:9);m.viec=null}}else{const g=gocN(Math.atan2(p.x-m.x,p.z-m.z)-m.a);m.v+=kep(Math.min(20,1.5+d*1.4)*(Math.abs(g)>.9?.25:1)-m.v,-20*DT,10*DT);m.a=gocN(m.a+kep(g,-3*DT,3*DT));m.x+=Math.sin(m.a)*m.v*DT;m.z+=Math.cos(m.a)*m.v*DT}m.y=0;m.b*=.7;m.n*=.7;return}
  // ---- đang bay, có việc ----
  const v=m.viec;if(!v)return veNha(m);neTen(w,m);if(w.t<m.neT&&!v.vao)return lai(w,m,m.x+Math.sin(m.neA)*40,m.z+Math.cos(m.neA)*40,{gap:1.9});if(m.hp<L.hp*.4&&!v.vao){noiB(w,m,'Trúng đạn, tôi về!',3);return veNha(m)}
  if(v.k==='ra'){lai(w,m,v.x,v.z,{v:L.toc*1.35});if(w.t>v.het||xa(m,v)<12)veNha(m);return}
  if(v.k==='chan'||v.k==='tuan'){if(danhNhau(w,m,K)){v.t=w.t;v.k='chan';return}if(v.k==='tuan'){luon(w,m,v.c,40,v.s);if(w.t>v.het)veNha(m);return}if(w.t-v.t>5)return veNha(m);luon(w,m,dao(f,92,90),40,m.i%2?1:-1);return}
  if(!D)return veNha(m)
  if(v.k==='ho'){const V=D.valk.map(i=>w.mb[i]).filter(song),b=V[0];if(!b)return veNha(m);if(thayTroi(w,f,2).some(e=>e.loai==='falcon'&&xa(e,b)<62)&&danhNhau(w,m,K))return;const s=m.i%2?1:-1,tx=b.x+Math.cos(b.a)*15*s+Math.sin(b.a)*12,tz=b.z-Math.sin(b.a)*15*s+Math.cos(b.a)*12;if(b.tt!=='bay'){luon(w,m,D.tap,40,s);return}lai(w,m,tx,tz,{v:kep(b.v+xa(m,{x:tx,z:tz})*.5-3,34,74),y:29});return}
  if(v.k==='dap'){const p=K.pk.get(v.pk),u=w.dv[v.pk];if(!p||u.hp<=0||m.dan<=0){m.daPhong??=0;if(m.dan<=0||!p||u.hp<=0){m.daPhong=Math.max(m.daPhong,w.t);m.vk='kk';v.k='ho';if(m.dan<=0)m.dan=0}return luon(w,m,D.tap,40)}
    const d=xa(m,p),g=Math.abs(gocN(Math.atan2(p.x-m.x,p.z-m.z)-m.a)),l=xa(D.tap,p)||1,c={x:p.x+(D.tap.x-p.x)/l*96,z:p.z+(D.tap.z-p.z)/l*96};if(D.i===0||!D.san&&D.i===1){luon(w,m,D.i?c:D.tap,38);return}
    if(m.daPhong>D.t0&&w.t-m.daPhong<3||d<54){lai(w,m,c.x,c.z,{gap:1.5,v:72});return}lai(w,m,p.x,p.z,{v:72,gap:1.3});if(d<96&&g<.25&&w.t>m.nap&&(u.rada||w.t-p.t<4)){m.nap=w.t+2.4;m.dan--;m.daPhong=w.t;phong(w,'rada',f,{x:m.x,y:m.y-1,z:m.z,dx:Math.sin(m.a),dy:-.1,dz:Math.cos(m.a)},{d:v.pk,x:p.x,y:2,z:p.z},null);noiB(w,m,'Phóng tên lửa chống radar!',5);w.sk.push({k:'dap',m:m.id,x:(m.x+p.x)/2,z:(m.z+p.z)/2})}return}
  if(v.k==='bom'){const V=D.valk.map(i=>w.mb[i]).filter(o=>song(o)&&o.tt==='bay'),j=Math.max(0,V.indexOf(m)),b=V[0],lech=j?(j%2?1:-1)*11:0
    if(D.i<2){const c=D.i===0?D.tap:D.ip;if(j&&b){const tx=b.x+Math.cos(b.a)*lech-Math.sin(b.a)*8,tz=b.z-Math.sin(b.a)*lech-Math.cos(b.a)*8,q={x:tx+Math.sin(b.a)*14,z:tz+Math.cos(b.a)*14};lai(w,m,q.x,q.z,{v:kep(b.v+((tx-m.x)*Math.sin(b.a)+(tz-m.z)*Math.cos(b.a))*.9,26,64)});return}if(xa(m,c)>40)lai(w,m,c.x,c.z,{v:56});else luon(w,m,c,34);return}
    // Lượt ném: bám đúng đường thẳng đã chọn, hạ thấp, tăng tốc, thả cả dải bom một lần rồi vọt ra. Bom giữ đà của máy bay nên phải thả TỪ TRƯỚC mục tiêu
    const hx=D.hx,hz=D.hz,q={x:D.q.x-hz*lech,z:D.q.z+hx*lech},s=(m.x-q.x)*hx+(m.z-q.z)*hz,l=(m.x-q.x)*-hz+(m.z-q.z)*hx,lg=Math.abs(gocN(Math.atan2(hx,hz)-m.a)),nen=nenDat(w,m.x,m.z),roiT=Math.sqrt(2*Math.max(4,m.y-nen)/GBOM),off=m.v*DABOM*roiT
    if(!m.tha&&s>-off-22&&(lg>.3||Math.abs(l)>9)&&s<20&&!m.vong){m.vong=1;w.demBay.vong=(w.demBay.vong||0)+1}if(m.vong){const e={x:q.x-hx*150,z:q.z-hz*150};lai(w,m,e.x,e.z,{gap:1.5});if(s<-off-62)m.vong=0;return}
    lai(w,m,q.x+hx*(s+30),q.z+hz*(s+30),{v:lg>.5?44:68,gap:lg>.3?1.8:1.2,y:s<8?Math.max(15,nen+12):L.cao});if(D.huy){m.qua=1;return}
    if(m.dan>0&&lg<.3&&s+off>-20&&s<12){m.dan--;m.tha=1;D.tha++;const x=m.x+Math.sin(m.a)*off+w.tu(-1.6,1.6),z=m.z+Math.cos(m.a)*off+w.tu(-1.6,1.6);if(!D.loat)w.loat.push(D.loat={phe:m.phe,bom:1,x,z,con:0,het:w.t+9,xe:0,linh:0});D.loat.con++;w.bom.push({x,z,luc:w.t+roiT,loat:D.loat});w.sk.push({k:'thabom',x0:m.x,y0:m.y-1,z0:m.z,x,z,dai:roiT})}if(s>4||!m.dan)m.qua=1;return}
  veNha(m)
}
function danhNhau(w,m,K){ // không chiến: bám đuôi, bắn tên lửa khi mũi đã chĩa trúng, không đuổi vào lưới phòng không
  const f=m.phe,T=thayTroi(w,f,2.5),pk=pkBiet(w,K).filter(p=>!dapRoi(w,p.id)),lo=e=>pk.some(p=>xa(p,e)<44);let e=null,bp=-1e9,bo=0;for(const q of T){if(lo(q)){bo=1;continue}let p=-xa(m,q)*.35+(q.loai==='valk'?30:q.loai==='truc'?16:14);if(w.mb.some(o=>o!==m&&o.phe===f&&o.muc===q.id&&song(o)))p-=12;if(m.muc===q.id)p+=9;if(p>bp)bp=p,e=q}
  if(!e||xa(m,e)>150){if(bo&&m.muc!=null)noiB(w,m,'Không đuổi vào lưới phòng không!',4);m.muc=null;return false}m.muc=e.id;const d=xa(m,e),tx=e.x+Math.sin(e.a)*e.v*d/150,tz=e.z+Math.cos(e.a)*e.v*d/150,g=Math.abs(gocN(Math.atan2(tx-m.x,tz-m.z)-m.a))
  if(w.t<(m.vuotT||0)){lai(w,m,m.x+Math.sin(m.a)*30,m.z+Math.cos(m.a)*30,{v:74});return true}if(d<17){m.vuotT=w.t+.9;return danhNhau.length&&lai(w,m,m.x+Math.sin(m.a)*30,m.z+Math.cos(m.a)*30,{v:74}),true}
  lai(w,m,tx,tz,{v:e.loai==='truc'?44:d>45?74:58,y:e.y+(e.loai==='truc'?9:1),gap:1.35});if(m.dan>0&&m.vk==='kk'&&w.t>m.nap&&d>20&&d<88&&g<.3){m.nap=w.t+1.8;m.dan--;phong(w,'kk',f,{x:m.x,y:m.y-.6,z:m.z,dx:Math.sin(m.a),dy:(e.y-m.y)/d,dz:Math.cos(m.a)},{b:e.id},null);noiB(w,m,'Khóa mục tiêu, bắn!',4);w.sk.push({k:'khongchien',m:m.id,x:(m.x+e.x)/2,z:(m.z+e.z)/2})}
  else if(d<34&&g<.24){trungBay(w,e,2.3*(e.loai==='falcon'?.7:1),null);if(w.tick%2===0)w.sk.push({k:'sungbay',m:m.id,e:e.id})}return true
}

// ==================== TRỰC THĂNG CỦA SƯ ĐOÀN ====================
// Bay sát đất, nấp sau đồi hay rìa rừng, nhô lên bắn vào sườn xe tăng rồi lặn xuống, đổi chỗ. Hai chiếc thay nhau nhô.
function choTruc(w,m,e,pk){
  const ds=w.doe(m.phe,8).filter(q=>xa(q,e)<48).slice(0,5),ban=w.sd[m.sd].TR.find(o=>o!==m&&song(o)),bv=ban?.vt||ban;let t=null,vuong=0
  for(let i=0;i<20;i++)for(const R of[37,45,53]){const g=i*Math.PI/10+.1,x=e.x+Math.sin(g)*R,z=e.z+Math.cos(g)*R;if(x<6||z<6||x>W-6||z>H-6||!w.thoang(1,x,z)||w.trongR(x,z))continue;const q={x,z};if(pk.some(p=>xa(p,q)<49)){vuong=1;continue}if(!w.thayNhau(x,z,11,e.x,e.z,1.6,9,true))continue
    let p=-xa(m,q)*.2;p+=w.thayNhau(e.x,e.z,2.2,x,z,3.4,9,true)?-6:26;for(const o of ds)if(o.id!==e.id){const d=xa(o,q);if(o.loai==='binh'&&d<34)p-=9;if(d<28)p-=12;if(w.thayNhau(o.x,o.z,2,x,z,3.4,9,true))p-=5}if(e.a!==undefined&&Math.cos(g-e.a)<.5)p+=14;if(bv&&xa(bv,q)<13)p-=24;if(m.vt&&xa(m.vt,q)<10)p-=14;p+=w.r()*3;if(!t||p>t.p)t={p,x,z}}
  return t?t:{vuong}
}
function nghiTruc(w,d){
  const L=d.TR.filter(song),h=d.kh;if(!L.length||!h)return;const K=w.kq[d.phe],pk=pkBiet(w,K).filter(p=>!dapRoi(w,p.id)),P=h.P,D=w.doe(d.phe,8),ds=D.filter(e=>e.loai!=='binh'&&(xa(e,P)<72||d.tam&&xa(e,d.tam)<72)&&!w.trongR(e.x,e.z)&&D.filter(b=>b.loai==='binh'&&xa(b,e)<13).length<5)
  const chon=m=>{let b=null;for(const e of ds){const p=(e.loai==='tang'?20:e.loai==='chihuy'?6:14)-xa(e,d.tam||P)*.25-(e.v>4?4:0)+(m.muc===e.id?8:0)-(w.doe(d.phe,8).length>8?0:0);if(!b||p>b.p)b={p,e}}return b?.e}
  const bay=L.filter(m=>CON.includes(m.tt)),san=L.filter(m=>m.tt==='dau'&&m.hp>60)
  if(!bay.length){if(!san.length||w.t<(d.trucT??24)||h.k==='phuckich'&&!h.no||!ds.length)return;const gap=h.thu?ds.some(e=>e.loai==='tang'&&xa(e,P)<64):h.i>=1||(d.E||0)>(d.A||0)*.7;if(!gap)return;let n=0,vuong=0
    for(const m of san){const e=chon(m),c=e&&choTruc(w,m,e,pk);if(!c?.x){vuong|=c?.vuong;continue}datDuong(w,m,c);m.tt='bay';m.muc=e.id;m.cho=n*1.2;n++}
    if(n)chi(w,d,h.thu?'Trực thăng, ra chặn xe tăng của chúng!':'Trực thăng, bay thấp, vòng sang sườn chúng!',7);else{d.trucT=w.t+7;if(vuong&&w.t>(d.trucNoi||0)){d.trucNoi=w.t+30;chi(w,d,'Phòng không địch còn đó. Trực thăng chờ đã.',5)}}return}
  for(const m of bay){const cu=m.muc!=null?w.biet[m.phe].get(m.muc):null;if(!cu||w.dv[m.muc].hp<=0||w.t-cu.t>11){const e=chon(m);if(!e){if(w.t-(m.hetT??=w.t)>4){m.hetT=undefined;noiB(w,m,'Hết mục tiêu, về bãi.',2);veBai(w,m)}continue}m.hetT=undefined;m.muc=e.id;if(m.tt!=='bay')doiCho(w,m,pk)}else m.hetT=undefined
    if(m.vt&&pk.some(p=>xa(p,m.vt)<47&&w.t-p.t<4)&&w.t>(m.tranhT??0)){m.tranhT=w.t+5;noiB(w,m,'Phòng không! Tránh ra!',4);doiCho(w,m,pk)}}
}
function datDuong(w,m,c){m.vt={x:c.x,z:c.z};m.p=w.timDuong(1,m.phe,{x:kep(m.x,4,W-4),z:kep(m.z,4,H-4)},c.x,c.z,4)||[[c.x,c.z]];m.pi=0}
function doiCho(w,m,pk){const e=w.biet[m.phe].get(m.muc),c=e&&choTruc(w,m,e,pk||pkBiet(w,w.kq[m.phe]).filter(p=>!dapRoi(w,p.id)));if(!c?.x)return veBai(w,m);datDuong(w,m,c);m.tt='bay';m.lan=0}
function veBai(w,m){m.tt='ve';m.muc=null;datDuong(w,m,m.bai);m.sd!=null&&(w.sd[m.sd].trucT=Math.max(w.sd[m.sd].trucT||0,w.t+8))}
function luonT(w,m,tx,tz,h,o={}){ // bay kiểu trực thăng: trôi được mọi hướng, chúi mũi khi tăng tốc
  const dx=tx-m.x,dz=tz-m.z,d=Math.hypot(dx,dz)||1,v=Math.min((o.v||1)*BAY.truc.toc,d*1.15),ax=kep(dx/d*v-m.vx,-19*DT,19*DT),az=kep(dz/d*v-m.vz,-19*DT,19*DT);m.vx+=ax;m.vz+=az;m.x+=m.vx*DT;m.z+=m.vz*DT;const s=Math.hypot(m.vx,m.vz);m.v=s
  let nen=-9;for(const k of[0,4,8]){const x=m.x+(s>1?m.vx/s*k:0),z=m.z+(s>1?m.vz/s*k:0),inn=x>0&&x<W&&z>0&&z<H;nen=Math.max(nen,nenDat(w,x,z)+(inn?w.trongR(x,z)?4.6:w.vc[(z|0)*W+(x|0)]*.95:0));if(s<=1)break}const vy=kep((nen+h-m.y)*2,-(o.nhanh||6),o.nhanh||6);m.y+=vy*DT
  const g=o.nhin?Math.atan2(o.nhin.x-m.x,o.nhin.z-m.z):s>2.5?Math.atan2(m.vx,m.vz):m.a,q=gocN(g-m.a);m.a=gocN(m.a+kep(q,-2.4*DT,2.4*DT));const fx=Math.sin(m.a),fz=Math.cos(m.a);m.n+=(-(m.vx*fx+m.vz*fz)/24*.34-(ax*fx+az*fz)*.12-m.n)*.2;m.b+=((m.vx*fz-m.vz*fx)/24*.4+kep(q,-1,1)*s/24*.55-m.b)*.2;return d
}
const ban2=(w,m,u,s)=>{m.dan--;phong(w,'tt',m.phe,{x:m.x+Math.cos(m.a)*1.7*s,y:m.y-.8,z:m.z-Math.sin(m.a)*1.7*s,dx:Math.sin(m.a),dy:-.1,dz:Math.cos(m.a)},{d:u.id},null)}
function lamTruc(w,m){
  const f=m.phe,L=BAY.truc,t=w.t;if(m.tt==='dau'){m.v=m.vx=m.vz=0;m.b*=.8;m.n*=.8;return}if(m.tt==='nap'){m.hp=Math.min(L.hp,m.hp+L.hp/24*DT);if(t>m.nap){m.tt='dau';m.dan=L.dan;m.moi=L.moi}return}if(m.cho>0){m.cho-=DT;return}
  // súng máy dưới đất bắn lên khi nó ở gần và thấy được
  if(w.tick%4===m.id%4){let n=0;const h=m.y-nenDat(w,m.x,m.z);for(const u of w.dv){if(u.phe===f||u.hp<=0||n>2||!(u.vai==='may'||u.loai==='tang'||u.loai==='chihuy')||u.viec.k==='guc'||u.td.viec.giuLua&&!u.td.lo)continue;if(xa(u,m)<29&&w.thayNhau(u.x,u.z,2,kep(m.x,1,W-1),kep(m.z,1,H-1),h,10)){n++;u.banLuc=t;trungBay(w,m,1.5,null);w.sk.push({k:'bantroi',id:u.id,m:m.id})}}if(m.tt==='roi')return}
  const ten=w.tl.find(q=>q.dich.b===m.id);if(ten&&!ten.ne){ten.ne=1;if(m.moi>0){m.moi--;w.sk.push({k:'moi',m:m.id,x:m.x,y:m.y,z:m.z,a:m.a});if(w.r()<.35)ten.dich={x:m.x,y:m.y+4,z:m.z}}noiB(w,m,'Tên lửa! Lặn xuống!',5);m.lanT=t+2.2;if(m.tt==='nho')m.tt='thut',m.tT=t}
  if(m.tt!=='ve'&&(m.hp<L.hp*.42||m.dan<=0)){noiB(w,m,m.dan<=0?'Hết tên lửa, về nạp.':'Trúng nặng, tôi về!',3);veBai(w,m)}
  const thap=t<(m.lanT||0);if(m.tt==='bay'||m.tt==='ve'){let q=m.p[m.pi];while(m.pi<m.p.length-1&&Math.hypot(q[0]-m.x,q[1]-m.z)<9)q=m.p[++m.pi];const cuoi=m.pi===m.p.length-1,d=luonT(w,m,q[0],q[1],cuoi&&Math.hypot(q[0]-m.x,q[1]-m.z)<(m.tt==='ve'?3:9)?(m.tt==='ve'?0:3.2):thap?2.2:4.6,{nhanh:thap?10:6});if(!cuoi||d>1.6)return;if(m.tt==='ve'){if(m.y<nenDat(w,m.x,m.z)+.35){m.tt='nap';m.nap=t+16;m.vx=m.vz=0}}else{m.tt='phuc';m.tT=t}return}
  const e=m.muc!=null?w.biet[f].get(m.muc):null,vt=m.vt||m,u=m.muc!=null?w.dv[m.muc]:null
  if(m.tt==='phuc'){luonT(w,m,vt.x,vt.z,3.1,{nhin:e});const ban=w.sd[m.sd].TR.find(o=>o!==m);if(e&&t-m.tT>1.1&&t>m.nap&&!(ban&&ban.tt==='nho')){m.tt='nho';m.tT=t;m.ngam=0;w.sk.push({k:'nho',m:m.id,x:(m.x*2+e.x)/3,z:(m.z*2+e.z)/3})}return}
  if(m.tt==='nho'&&m.loatT){luonT(w,m,vt.x,vt.z,11,{nhin:u,nhanh:8});if(t<m.loatT)return;m.loatT=0;if(m.dan>0&&u.hp>0)ban2(w,m,u,-1);m.tt='thut';m.tT=t;return}
  if(m.tt==='nho'){luonT(w,m,vt.x,vt.z,11,{nhin:e,nhanh:8});if(!e||t-m.tT>4.5||t-(m.trungLuc??-9)<.4&&t-m.tT>1.6){m.tt='thut';m.tT=t;m.hut=(m.hut||0)+1;return}const h=m.y-nenDat(w,m.x,m.z);if(h>9.4&&w.thayNhau(kep(m.x,1,W-1),kep(m.z,1,H-1),h,u.x,u.z,1.7,12)){w.biet[f].set(u.id,{...e,x:u.x,z:u.z,t,a:u.a});m.ngam+=DT;if(m.ngam>.8&&Math.abs(gocN(Math.atan2(u.x-m.x,u.z-m.z)-m.a))<.15){m.nap=t+2;m.lan=(m.lan||0)+1;m.hut=0;ban2(w,m,u,1);m.loatT=t+.4;noiB(w,m,'Phóng!',2);if(u.loai==='tang'&&u.khoi>0&&w.t-(w.troi[1-f].get(m.id)?.t??-9)<2&&w.r()<.65){w.xinKhoi(u,[{x:m.x,z:m.z}]);w.noi(u,'Tên lửa trực thăng! Thả khói!',5)}}}return}
  if(m.tt==='thut'){const d=luonT(w,m,vt.x,vt.z,2.8,{nhin:e,nhanh:10});if(t-m.tT>1.5){if(m.lan>=2||m.hut>=2||t-(m.trungLuc??-9)<3){m.hut=0;doiCho(w,m)}else{m.tt='phuc';m.tT=t}}}
}
