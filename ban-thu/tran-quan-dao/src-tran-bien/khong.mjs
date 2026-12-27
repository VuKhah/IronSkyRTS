// KHÔNG QUÂN TRÊN TÀU: tướng của tàu sân bay điều phối tất cả. Mỗi máy bay là một chiếc thật, đậu trên boong, ra máy phóng, bay,
// hết đạn thì về hạ cánh, nạp lại. Mất là mất hẳn. Phòng không của hạm đội cũng ở đây: lưới pháo, tên lửa chia nhau mục tiêu.
import {W,H,kep,gocN,xa,cd,huongToi,trenDao,chan,caoDao} from './bien-do.mjs'
import {DT,LOAI,TAM} from './nao.mjs'
import {daoGan} from './nghi-van.mjs'
import {gioLoc} from './loc.mjs'
import {DAN} from '../src-vu-khi/bang.mjs'
export const TUONGK={
  Kestrel:{ten:'Kestrel',nep:'Giữ trời',ta:'Luôn giữ tiêm kích canh trời, soi kỹ rồi mới đánh, không nướng máy bay vào lưới lửa.',lieu:.24,giu:4,mau:'#6fa8c9'},
  Thunderclap:{ten:'Thunderclap',nep:'Đánh lớn',ta:'Dồn cả đội vào một con tàu, và ném bom luôn vào vùng nước nghi vấn.',lieu:.5,giu:1,mau:'#d8b13c'},
}
export const BAY={falcon:{hp:72,toc:92,quay:1.4,cao:50,moi:3},valk:{hp:175,toc:72,quay:1.05,cao:36,moi:3}}
const TEN={dk:{v:DAN.dk.v,quay:3.5,dai:2,st:44},kk:{v:DAN.kk.v,quay:3.9,dai:1.35,st:48},ch:{v:DAN.ch.v,quay:1.15,dai:6.5,st:21,hp:7,chan:1},ht:{v:DAN.ht.v,quay:2.1,dai:11,st:30,hp:11,chan:1,doc:54},
  // hai loại của tàu tên lửa: be = rẻ, bay bầy, đi trước dụ mồi; ng = nặng, đắt, sức công phá lớn, VẪN bị chặn được. doc: phóng thẳng đứng, bay ngang ở độ cao ấy
  be:{v:DAN.be.v,quay:2.3,dai:9,st:6,hp:4,chan:1,doc:30},ng:{v:DAN.ng.v,quay:2,dai:11,st:62,hp:13,chan:1,doc:42}}
export const chanDuoc=t=>!!TEN[t.l].chan&&(!TEN[t.l].doc||t.t>1)
export const BOONG=7,GBOM=30
// chỗ đậu trên boong (tọa độ theo tàu): [ngang, dọc, hướng]
const CHO_F=[[6.3,26,-.9],[6.3,18,-.9],[6.3,10,-.9],[6.3,2,-.9],[6.3,-6,-.9],[6.2,-37,-.7],[6.2,-45,-.7],[-8.2,-29,.7],[-8,-37,.7],[-7.4,-45,.7]],CHO_V=[[-11.6,21,1.5],[-11.6,11.6,1.5],[-11.4,2.2,1.5],[-10.6,-7.2,1.4]]
export const dangBay=m=>m.tt==='bay'||m.tt==='ve',conM=m=>m.tt!=='mat'&&m.tt!=='roi'
export function moKhong(w,tuong){w.mb=[];w.tl=[];w.bom=[];w.kq=[];w.troi=[new Map(),new Map()];for(const f of[0,1]){const sb=w.tau.find(s=>s.phe===f&&s.loai==='sb'),K={id:'k'+f,phe:f,sb:sb.id,tuong:TUONGK[tuong[f][0]],dot:null,trinh:null,mat:0,tsT:3+f*2,nghiT:26+f*4,tuanT:14,hang:[],hacCanh:null};w.kq.push(K);w.sd[f*2].tuong=K.tuong;w.sd[f*2].kq=K
    CHO_F.forEach((p,i)=>them(w,'falcon',f,i,p,sb));CHO_V.forEach((p,i)=>them(w,'valk',f,i,p,sb))}}
function them(w,loai,phe,i,p,sb){const L=BAY[loai],m={id:w.mb.length,loai,phe,i,sb:sb.id,bai:p,lx:p[0],lz:p[1],la:p[2],x:0,y:BOONG,z:0,a:0,b:0,n:0,v:0,hp:L.hp,tt:'dau',vk:'kk',dan:2,moi:L.moi,viec:null,muc:null,neT:0};theoBoong(w,m);for(const k of['x','y','z','a','b','n'])m['p'+k]=m[k];w.mb.push(m)}
function theoBoong(w,m){const s=w.tau[m.sb],S=Math.sin(s.a),C=Math.cos(s.a);m.x=s.x+m.lx*C+m.lz*S;m.z=s.z-m.lx*S+m.lz*C;m.y=BOONG+(m.h||0);m.a=s.a+m.la;m.b=0;m.n=0}
const noiBay=(w,m,c,uu=3,cach=7)=>{const k='b'+m.phe+c;if(w.t<(w.noiLuc[k]??-99)+cach)return;w.noiLuc[k]=w.t;w.sk.push({k:'noi',m:m.id,phe:m.phe,c,uu,x:m.x,z:m.z})}
const chiK=(w,K,c,uu=5,x,z)=>{const s=w.tau[K.sb];w.sk.push({k:'tuong',d:K.phe*2,phe:K.phe,ten:K.tuong.ten,c,uu,x:x??s.x,z:z??s.z,bay:1})}
export function capKhong(w){
  for(const m of w.mb)for(const k of['x','y','z','a','b','n'])m['p'+k]=m[k];for(const t of w.tl){t.px=t.x;t.py=t.y;t.pz=t.z}
  if(w.tick%3===1)doTroi(w);for(const K of w.kq){if(!w.bai&&(w.tick+K.phe*5)%10===0)nghiKhong(w,K);for(const D of[K.dot,K.dot2])if(D)nghiDot(w,K,D)}
  for(const m of w.mb)if(m.tt!=='mat')(m.tt==='roi'?roi:lamBay)(w,m);if(w.loc.length)for(const m of w.mb)if(dangBay(m)){const F=gioLoc(w,m.x,m.z);if(F.k>.05){m.x+=F.x*1.5*DT;m.z+=F.z*1.5*DT;m.b+=F.k*.09;if(F.k>.6)trungBay(w,m,F.k*22*DT)}}phongKhong(w);bayTen(w);roiBom(w)
}
function doTroi(w){for(const f of[0,1])for(const m of w.mb){if(m.phe===f||!dangBay(m))continue;const s=w.tau.find(s=>s.phe===f&&s.hp>0&&!s.lan&&xa(s,m)<390)||w.mb.find(q=>q.phe===f&&dangBay(q)&&xa(q,m)<250);if(s)w.troi[f].set(m.id,{x:m.x,z:m.z,t:w.t})}}
const thayTroi=(w,f,tuoi=1.6)=>w.mb.filter(m=>m.phe!==f&&dangBay(m)&&w.t-(w.troi[f].get(m.id)?.t??-99)<tuoi)
// ==================== PHÒNG KHÔNG CỦA HẠM ĐỘI ====================
// Tên lửa: mỗi quả một mục tiêu, tàu nào cũng biết tàu kia đang nhắm ai nên không bắn trùng. Pháo: từng bệ tự chọn thứ nguy hiểm nhất trong cung của nó.
const them1=(M,k)=>M.set(k,(M.get(k)||0)+1)
function phongKhong(w){
  if(w.tick%2)return;for(const f of[0,1]){const T=thayTroi(w,f,1.2),X=w.tl.filter(t=>chanDuoc(t)&&t.phe!==f);if(!T.length&&!X.length){for(const s of w.tau)if(s.phe===f)for(const g of s.pk){g.muc=null;if(g.nong>0)nguoi(s,g)}continue}
    const nham=new Map();for(const t of w.tl)if(t.l==='dk'&&t.phe===f)them1(nham,t.dich.b??'t'+t.dich.t);for(const s of w.tau){if(s.phe!==f||s.hp<=0)continue
      // samLoat: số quả mỗi lần phóng; samDoi: tối đa mấy quả đuổi một mục tiêu; samR: tầm
      const doi=s.K.samDoi||1,sR=s.K.samR||230,ban=w.t>=s.samT;for(let v=0;v<(s.K.samLoat||1);v++)if(s.sam>0&&ban){let b=null;for(const m of T){const d=xa(m,s),c=nham.get(m.id)||0;if(d>sR||d<24||c>=doi)continue;const p=(m.loai==='valk'?40:22)+(m.viec?.vao?30:0)-d*.12-c*30;if(!b||p>b.p)b={p,b:m.id,o:m}}for(const t of X){const d=xa(t,s),c=nham.get('t'+t.id)||0;if(d>sR-40||d<34||c>=Math.min(2,doi))continue;const p=46-d*.12-c*30;if(!b||p>b.p)b={p,t:t.id,o:t}}
        if(b){s.sam--;s.samT=w.t+(s.K.samN||4.2);them1(nham,b.b??'t'+b.t);const a=huongToi(s,b.o);const[gx,gy,gz]=s.K.samO?s.K.khau[s.K.samO][s.sam%s.K.khau[s.K.samO].length]:[0,8,-12];phong(w,'dk',f,{x:s.x+Math.sin(s.a)*gz+Math.cos(s.a)*gx,y:gy,z:s.z+Math.cos(s.a)*gz-Math.sin(s.a)*gx,dx:Math.sin(a)*.5+(s.K.samO?w.tu(-.5,.5):0),dy:.85,dz:Math.cos(a)*.5+(s.K.samO?w.tu(-.5,.5):0)},b.b!=null?{b:b.b}:{t:b.t},s.id);w.noi(s,'Tên lửa phòng không, phóng!',3,10)}}
      const chia=new Map() // pkChia: các bệ trên tàu chia nhau mục tiêu thay vì dồn hết vào con gần nhất
      s.pk.forEach((g,i)=>{const K=s.K;if(g.qua){g.muc=null;return nguoi(s,g)}const[ox,oz]=K.pk[i],S=Math.sin(s.a),C=Math.cos(s.a),o={x:s.x+ox*C+oz*S,z:s.z-ox*S+oz*C},cung=Math.abs(ox)<1?Math.PI:1.9,g0=ox>0?Math.PI/2:-Math.PI/2;let b=null;for(const q of[...X,...T]){const d=xa(q,o);if(d>(q.l?K.pkTL?.[1]||105:K.pkR))continue;const h=gocN(huongToi(o,q)-s.a);if(cung<3&&Math.abs(gocN(h-g0))>cung)continue;const p=-d+(q.l?(q.muc===s.id?90:50):q.loai==='valk'?35:0)-(K.pkChia?(chia.get(q)||0)*K.pkChia-(g.muc===(q.l?'t'+q.id:q.id)?70:0):0);if(!b||p>b.p)b={p,q,d,h}}
        if(b&&K.pkChia)them1(chia,b.q)

        if(!b){g.muc=null;if(g.nong>0)nguoi(s,g);return}if(K.nhiet){g.nong+=DT*2/(K.nhiet[0]+i*.45);if(g.nong>=1&&s.pk.filter(q=>q.qua).length>1)g.nong=.99; // luôn còn ít nhất hai bệ giữ trời, nên lưới lửa thưa đi chứ không tắt hẳn
          if(g.nong>=1){g.nong=1;g.qua=1;w.dem.quaNong=(w.dem.quaNong||0)+1;w.sk.push({k:'quanong',id:s.id,g:i})}}g.muc=b.q.l?'t'+b.q.id:b.q.id;g.a=b.h;const k=K.pkS;if(b.q.l){b.q.hp-=k*(K.pkTL?.[0]||.42)*DT*2*(1.2-b.d/(K.pkTL?.[1]||105));if(b.q.hp<=0)w.dem.chanTL=(w.dem.chanTL||0)+1}else trungBay(w,b.q,k*DT*2*kep(1.15-b.d/K.pkR,.12,1)*(b.q.loai==='falcon'?.5:.78),s);if(w.tick%4===(i%2)*2)w.sk.push({k:'pk',id:s.id,g:i,o,m:b.q.l?null:b.q.id,t:b.q.l?b.q.id:null})})}}
}
// nòng quá nóng thì ngừng tới lúc nguội; bệ này nghỉ thì ba bệ kia vẫn bắn vì mỗi bệ nóng một nhịp khác nhau
function nguoi(s,g){g.nong=Math.max(0,g.nong-DT*2/(s.K.nhiet?.[1]||2));if(g.qua&&g.nong<=.12)g.qua=0}
export function phong(w,l,phe,q,dich,tu){const d=Math.hypot(q.dx,q.dy,q.dz)||1,t={id:w.tlSo=(w.tlSo||0)+1,l,phe,x:q.x,y:q.y,z:q.z,px:q.x,py:q.y,pz:q.z,dx:q.dx/d,dy:q.dy/d,dz:q.dz/d,t:0,dich,tu,hp:TEN[l].hp||99,muc:dich.s};w.tl.push(t);w.sk.push({k:'phongtl',l,x:q.x,y:q.y,z:q.z,phe,tu});return t}
function bayTen(w){w.tl=w.tl.filter(t=>{const S=TEN[t.l],D=t.dich;t.t+=DT;let p=null,e=null;if(t.hp<=0){w.sk.push({k:'notren',x:t.x,y:t.y,z:t.z,to:1});return false}
    if(D.b!==undefined){e=w.mb[D.b];if(!dangBay(e))D.b=undefined;else p=e}else if(D.t!==undefined){const q=w.tl.find(q=>q.id===D.t);if(q){p=q;e=q}else D.t=undefined}else if(D.s!==undefined){e=w.tau[D.s];if(e.hp<=0){const n=w.tau.filter(s=>s.phe!==t.phe&&s.hp>0&&!s.lan&&xa(s,t)<130).sort((a,b)=>xa(a,t)-xa(b,t))[0];D.s=n?.id;t.muc=D.s;e=n}if(e)p={x:e.x+Math.sin(e.a)*e.v*.4,y:t.t<.5?t.y:3.4,z:e.z+Math.cos(e.a)*e.v*.4}}else if(D.x!==undefined)p=D
    const v=S.v*Math.min(1,.4+t.t*2.4)*DT;if(p){let x=p.x-t.x,y=p.y-t.y,z=p.z-t.z;const l=Math.hypot(x,y,z)||1;if(t.l==='ch'&&l>16)y=(3.4-t.y)*2.6;if(S.doc){const n=cd(x,z)||1;if(t.t<.85){x=z=0;y=1}else if(n>86)y=kep((S.doc-t.y)*.05,-.7,.9)*n} // vọt thẳng lên, bay ngang trên mọi đỉnh đảo, tới nơi mới bổ xuống
      const l2=Math.hypot(x,y,z)||1;x/=l2;y/=l2;z/=l2;const g=Math.acos(kep(x*t.dx+y*t.dy+z*t.dz,-1,1)),m=S.quay*DT;if(g<=m){t.dx=x;t.dy=y;t.dz=z}else{const s=Math.sin(g)||1,A=Math.sin(g-m)/s,B=Math.sin(m)/s;t.dx=t.dx*A+x*B;t.dy=t.dy*A+y*B;t.dz=t.dz*A+z*B}}
    for(let k=0;k<3;k++){t.x+=t.dx*v/3;t.y+=t.dy*v/3;t.z+=t.dz*v/3;if(t.l==='ch'||S.doc&&t.t>1&&t.y<10){for(const s of w.tau)if(s.phe!==t.phe&&s.hp>0&&!s.lan&&w.trongTau(s,t,S.doc?2:1.2)){const st=S.st*w.tu(.85,1.15);t.trung=st;w.trungTau(s,st,t,'tl',null);w.dem.tlTrung=(w.dem.tlTrung||0)+1;return false}}else if(e&&p&&Math.hypot(t.x-p.x,t.y-p.y,t.z-p.z)<(D.t!==undefined?6:4.5)){w.sk.push({k:'notren',x:t.x,y:t.y,z:t.z,to:1});if(D.t!==undefined)e.hp-=w.r()<.75?99:0;else trungBay(w,e,S.st,null,t);return false}}
    if(trenDao(t.x,t.z,-3)&&(t.l==='ch'||S.doc&&t.y<caoDao(t.x,t.z))){w.sk.push({k:'nodat',x:t.x,z:t.z,to:1});return false}if(t.y<.4){t.y=.5;if(t.l==='ch')t.dy=Math.abs(t.dy);else{w.sk.push({k:'cot',x:t.x,z:t.z,to:t.l==='ht'||t.l==='ng'?2:t.l==='be'?1:0});return false}}if(t.t>S.dai){w.sk.push(t.l==='ch'?{k:'cot',x:t.x,z:t.z,to:1}:{k:'notren',x:t.x,y:t.y,z:t.z,to:0});return false}return true})}
export function trungBay(w,m,st,s,tl){if(!dangBay(m))return;m.hp-=st;if(st>1)m.trungL=w.t;if(m.hp<=0){m.hp=0;m.tt='roi';m.quayR=w.r()<.5?-1:1;m.vyR=0;m.viec=null;w.kq[m.phe].mat++;const k=tl?'roi_'+tl.l:'roi_pk';w.dem[k]=(w.dem[k]||0)+1;w.sk.push({k:'roi',m:m.id,phe:m.phe,x:m.x,y:m.y,z:m.z,loai:m.loai})}}
function roi(w,m){m.vyR-=16*DT;m.a=gocN(m.a+m.quayR*.6*DT);m.b+=m.quayR*1.7*DT;m.n-=.3*DT;m.x+=Math.sin(m.a)*m.v*DT;m.z+=Math.cos(m.a)*m.v*DT;m.y+=m.vyR*DT;if(m.y<=.5){m.y=0;m.tt='mat';w.sk.push(trenDao(m.x,m.z)?{k:'nodat',x:m.x,z:m.z,to:1}:{k:'cot',x:m.x,z:m.z,to:2})}}
function roiBom(w){w.bom=w.bom.filter(b=>{if(w.t<b.luc)return true;const e=w.tau.find(e=>e.phe!==b.phe&&e.hp>0&&!e.lan&&w.trongTau(e,b,1.6));if(e){w.trungTau(e,34*w.tu(.85,1.15),b,'bom',null);if(b.D){b.D.trung=(b.D.trung||0)+1}return false}if(trenDao(b.x,b.z,-1)){w.sk.push({k:'nodat',x:b.x,z:b.z,to:2});for(const g of w.phao)if(g.phe!==b.phe&&xa(g,b)<13)w.trungPhao(g,44*(1.2-xa(g,b)/13));return false}
    for(const s of w.tau)if(s.phe!==b.phe&&s.hp>0&&!s.lan&&w.trongTau(s,b,9)){s.hp=Math.max(1,s.hp-5);s.ngh+=.05;s.suytL=w.t}w.sk.push({k:'cot',x:b.x,z:b.z,to:2});return false})}

// ==================== TÊN LỬA PHÓNG THẲNG ĐỨNG TRÊN KHU TRỤC ====================
// Pháo bắn thẳng bị đảo che thì dùng thứ này: cả đội phóng nối nhau vào một mục tiêu cho lưới phòng không không kịp chặn hết.
export function phongHT(w,f){
  if(w.t<((w.htT||=[18,18])[f]))return;const S=w.tau.filter(s=>s.phe===f&&s.hp>0&&s.vls>0&&w.t>=s.vlsT&&!s.sd.giuLua&&!(s.gioK>.5));if(!S.length)return;let b=null
  for(const c of w.doe(f,1.5,'tau')){const L=S.filter(s=>{const d=xa(s,c);return d>105&&d<540});if(!L.length)continue;const che=L.filter(s=>xa(s,c)<TAM.phao+60&&chan(s.x,s.z,c.x,c.z,.94));if(!che.length&&(c.loai!=='sb'||L.length<2))continue;const p=(c.loai==='sb'?18:6)+che.length*5+(w.don[f]===c.id?6:0)+(1-c.hp/LOAI[c.loai].hp)*12-luoi(w,f,c)*2;if(!b||p>b.p)b={p,c,che,L}}
  if(!b)return;const X=[...b.che,...b.L.filter(s=>!b.che.includes(s))].sort((p,q)=>(b.che.includes(q)-b.che.includes(p))||xa(p,b.c)-xa(q,b.c)).slice(0,b.c.loai==='sb'?4:3);w.htT[f]=w.t+15
  X.forEach((s,i)=>{s.vls--;s.vlsT=w.t+10;w.hen=[...(w.hen||[]),{t:w.t+i*.4+(i+1)*.05,f:()=>{if(s.hp<=0)return;phong(w,'ht',f,{x:s.x-Math.sin(s.a)*12,y:5.5,z:s.z-Math.cos(s.a)*12,dx:0,dy:1,dz:0},{s:b.c.id},s.id);w.dem.ht=(w.dem.ht||0)+1}}]});const v=b.che.length?chan(b.che[0].x,b.che[0].z,b.c.x,b.c.z,.94):null
  w.noi(X[0],v?`${v.d.ten} che mất rồi. Phóng tên lửa vượt qua đảo!`:`Phóng thẳng đứng, dồn vào ${b.c.e.ten}!`,6,8);w.sk.push({k:'loatht',phe:f,id:b.c.id,ds:X.map(s=>s.id),x:X[0].x,z:X[0].z})}
// ==================== TƯỚNG TÀU SÂN BAY ĐIỀU PHỐI ====================
const sanSang=(w,K,l)=>w.mb.filter(m=>m.phe===K.phe&&m.loai===l&&m.tt==='dau'&&m.hp>BAY[l].hp*.6)
const luoi=(w,f,p,tuoi=14)=>w.doe(f,tuoi,'kt').filter(c=>xa(c,p)<150).reduce((a,c)=>a+.4+.6*c.hp/LOAI.kt.hp,0)+w.doe(f,tuoi,'sb').filter(c=>xa(c,p)<130).length*.7
const uocMat=(A,n)=>kep(A*.15*(9/Math.max(2,n))**.75,0,.95)
const cho=(w,K,m,viec,vk='kk')=>{m.tt='cho';m.viec=viec;m.vk=vk;m.dan=vk==='bom'?6:2;m.muc=null;m.moi=BAY[m.loai].moi;K.hang.push(m.id)}
function mucDanh(w,K,n,chiMuc){const cv=w.tau[K.sb],L=[];for(const c of w.doe(K.phe,w.t>150?26:12,'tau')){if(chiMuc!=null&&c.id!==chiMuc||xa(c,cv)>900)continue;const A=luoi(w,K.phe,c);L.push({c,A,mat:uocMat(A,n),p:(c.loai==='sb'?30:13)+(1-c.hp/LOAI[c.loai].hp)*15-A*6.5-xa(c,cv)*.012+(w.don[K.phe]===c.id?5:0)})}return L.sort((a,b)=>b.p-a.p)}
function nghiKhong(w,K){
  const f=K.phe,cv=w.tau[K.sb],nguoi=f===0&&!w.tuDong;if(cv.hp<=0){for(const k of['dot','dot2'])if(K[k]?.i>=3)K[k]=null;K.trinh=null;return}
  K.hang=K.hang.filter(i=>w.mb[i].tt==='cho'||['nang','may','phong'].includes(w.mb[i].tt));if(cv.chay>=2){if(K.hang.length)w.noi(cv,'Boong đang cháy, chưa phóng máy bay được!',4,14);return}
  const F=sanSang(w,K,'falcon'),V=sanSang(w,K,'valk'),T=thayTroi(w,f,2.5),ta=w.tau.filter(s=>s.phe===f&&s.hp>0&&s.loai!=='tn'),bay=w.mb.filter(m=>m.phe===f&&(m.tt==='bay'||m.tt==='cho'||m.tt==='nang'||m.tt==='may'||m.tt==='phong'))
  // 1. máy bay địch vào gần tàu ta: tiêm kích lên chặn, nhưng không đuổi vào lưới lửa của hạm đội địch
  const vao=T.filter(m=>ta.some(s=>xa(s,m)<430)&&luoi(w,f,m)<1.2),ch=bay.filter(m=>['chan','tuan'].includes(m.viec?.k));if(vao.length)for(const m of ch)if(m.viec.k==='tuan')m.viec={k:'chan',t:w.t}
  if(vao.length&&F.length&&ch.length<Math.min(4,Math.ceil(vao.length*.7))&&w.t>(K.chanT||0)){K.chanT=w.t+9;const n=Math.min(2,F.length);for(let i=0;i<n;i++)cho(w,K,F[i],{k:'chan',t:w.t});if(w.t>(K.chanN||0)){K.chanN=w.t+32;chiK(w,K,`${vao.length>1?vao.length+' máy bay':'Máy bay'} địch vào! Tiêm kích lên chặn!`,6)}}
  // 2. trinh sát: quét theo bản đồ nghi vấn, ưu tiên nơi khuất
  const ts=bay.filter(m=>m.viec?.k==='ts'),mu=!w.doe(f,18,'sb').length;if(!ts.length&&w.t>K.tsT&&F.length>(vao.length?2:0)&&(mu||w.t-(K.tsL||-99)>45)){K.tsL=w.t;K.tsT=w.t+16;const m=F[F.length-1],P=[];let tu=cv;for(let i=0;i<4;i++){const q=w.nghi[f].dinh(tu,620,P);if(!q)break;P.push({x:q.x,z:q.z});tu=q}if(P.length){cho(w,K,m,{k:'ts',P,i:0});if(w.t>(K.tsN||0)){K.tsN=w.t+55;chiK(w,K,`Một Falcon đi soi những chỗ khuất, trước hết là ${tenGan(P[0])}.`,5,P[0].x,P[0].z)}w.sk.push({k:'dgbay',phe:f,pts:[[cv.x,cv.z],...P.map(p=>[p.x,p.z])],loai:'ts'})}}
  // 3. vùng nước nghi vấn: máy bay đang trên trời rẽ qua soi ngay; đội ném bom sẵn sàng thì lên đánh luôn
  const N=w.nghi[f].vung.filter(v=>v.nguon!=='ngam'&&xa(v,cv)<760&&w.t-v.t0<18&&uocMat(luoi(w,f,v),3)<.55).sort((a,b)=>(b.chac-a.chac)||b.t0-a.t0),v0=N[0];if(v0&&!v0.soi){const m=bay.filter(m=>m.tt==='bay'&&m.loai==='falcon'&&['ts','tuan'].includes(m.viec?.k)&&xa(m,v0)<520).sort((a,b)=>xa(a,v0)-xa(b,v0))[0];if(m){v0.soi=1;m.viec={k:'soat',v:v0.id,x:v0.x,z:v0.z,t:w.t,cu:m.viec};noiBay(w,m,'Rẽ qua soi vùng nghi vấn!',5)}}
  if(v0&&!K.dot2&&w.t>40&&w.t>(K.nghi2T||0)&&w.t-v0.t0>2.4&&V.length&&!v0.bom&&(K.tuong.giu<3||v0.chac)){const n=Math.min(V.length,2);if(!nguoi){v0.bom=1;return batDot(w,K,{k:'nghi',q:{x:v0.x,z:v0.z,v:v0.id},V:V.slice(-n),F:[]},'dot2')}
    if(!K.trinh&&w.t>(K.trinhT||0)){K.trinhT=w.t+22;v0.bom=1;K.trinh={id:++w.soVung,t:0,vung:v0.id,q:{x:v0.x,z:v0.z},ten:'Oanh tạc vùng nghi vấn',lam:`${n} Valkyrie rải bom ${tenGan(v0)}, chỗ ${v0.nguon==='nl'?'ngư lôi vừa phóng ra':'tàu địch vừa mất dấu'}`,duoc:'Đánh con tàu đang nấp trước khi nó phóng loạt nữa',gia:'Vùng rộng, có thể chỉ trúng nước',chac:v0.chac>=1?'Khá chắc':'Liều',muc:null}}}
  // hạm đội địch hết tàu: quay sang ném bom trận địa pháo trên đảo. Chỉ còn tàu mẹ với nhau: tung hết những gì còn bay được
  const hetTau=!w.tau.some(s=>s.phe!==f&&s.hp>0&&s.loai!=='tn'),tung=w.t>150&&!ta.some(s=>s.loai==='kt');if(hetTau&&!K.dot&&V.length){const G=w.phao.filter(g=>g.phe!==f&&g.hp>0).sort((a,b)=>xa(a,cv)-xa(b,cv))[0];if(G)return batDot(w,K,{k:'nghi',q:{x:G.x,z:G.z,g:G.id},V:V.slice(0,2),F:[]})}
  // 4. đánh lớn: chọn con tàu ít được che nhất
  if(!K.dot&&w.t>K.nghiT){if(V.length>3&&w.t>60)V.length=2 // giữ lại một cặp cho vùng nước nghi vấn
    const fF=F.slice(0,Math.max(0,F.length-(tung?0:K.tuong.giu))),n=fF.length+V.length;if(V.length>=2&&n>=4||V.length>=3||fF.length>=5||w.t>200&&n>=2||tung&&n>=1){const L=mucDanh(w,K,n),b=L[0];if(b){const lieu=tung?1:K.tuong.lieu*(1+Math.max(0,w.t-140)/170)
        if(b.mat<=lieu){if(nguoi){if(!K.trinh&&w.t>(K.trinhT||0)){K.trinhT=w.t+22;K.trinh={id:++w.soVung,t:0,ten:`Không kích ${b.c.e.ten}`,lam:`${fF.length} Falcon bắn tên lửa từ hai phía, ${V.length} Valkyrie vào ném bom`,duoc:b.c.loai==='sb'?'Đánh thẳng vào tàu sân bay địch':b.A<1.3?'Con tàu này đang đi lẻ, ít phòng không':w.don[f]===b.c.id?'Hạm đội đang bắn nó, nó khó vừa đánh vừa lách':'Mục tiêu đáng giá nhất đang thấy',gia:`Có thể mất ${Math.max(1,Math.round(b.mat*n))} trên ${n} máy bay`,chac:b.mat<.15?'Chắc':b.mat<.3?'Khá chắc':'Liều',muc:b.c.id}}}else return batDot(w,K,{k:'danh',q:{id:b.c.id,x:b.c.x,z:b.c.z},V,F:fF})}
        else if(w.t>(K.cheT||0)){K.cheT=w.t+30;K.nghiT=w.t+5;chiK(w,K,`Lưới lửa quanh ${b.c.e.ten} quá dày, vào là mất cả đội. Chờ con đi lẻ.`,6,b.c.x,b.c.z)}}}}
  if(K.trinh?.vung){if(++K.trinh.t>24||K.dot2||K.trinh.t>14&&!w.nghi[f].vung.some(v=>v.id===K.trinh.vung))K.trinh=null}else if(K.trinh){K.trinh.t++;const c=w.biet[f].get(K.trinh.muc);if(!c||c.e.hp<=0||w.t-c.t>6&&K.trinh.t>14||K.trinh.t>36||K.dot)K.trinh=null}
  // 5. canh trời
  if(K.tuong.giu>2&&w.t>K.tuanT&&F.length>=3&&!ch.length&&!K.dot){K.tuanT=w.t+60;for(let i=0;i<2;i++)cho(w,K,F[i],{k:'tuan',het:w.t+42,s:i?1:-1});chiK(w,K,'Hai Falcon canh trời cho hạm đội.',4)}
}
const tenGan=p=>{const d=daoGan(p.x,p.z);return xa(d,p)<220?'gần '+d.ten:'giữa biển'}
export function kyBay(w,K){const T=K.trinh;if(!T)return;K.trinh=null;const F=sanSang(w,K,'falcon'),V=sanSang(w,K,'valk'),c=w.biet[K.phe].get(T.muc);if(T.vung){const v=w.nghi[K.phe].vung.find(v=>v.id===T.vung)||T.q;if(v&&V.length&&!K.dot2)batDot(w,K,{k:'nghi',q:{x:v.x,z:v.z,v:v.id},V:V.slice(-2),F:[]},'dot2');return}if(c)batDot(w,K,{k:'danh',q:{id:c.id,x:c.x,z:c.z},V,F:F.slice(0,Math.max(2,F.length-K.tuong.giu))})}
export function boBay(w,K){K.trinh=null;K.trinhT=w.t+34}
export function lenhBay(w,K,p){ // Tư lệnh chỉ một chỗ trên mặt nước: có tàu thì đánh tàu, không thấy gì thì oanh tạc cả vùng
  const cv=w.tau[K.sb];if(cv.hp<=0)return false;if(K.dot){chiK(w,K,'Đang có một đợt trên trời. Chờ họ về đã.',5);return false}const F=sanSang(w,K,'falcon'),V=sanSang(w,K,'valk');if(V.length<2&&F.length<4){chiK(w,K,'Máy bay đang nạp đạn, chưa đủ một đợt.',5);return false}
  const c=w.doe(K.phe,8,'tau').filter(c=>xa(c,p)<95).sort((a,b)=>xa(a,p)-xa(b,p))[0];if(!c){batDot(w,K,{k:'nghi',q:{x:p.x,z:p.z},V:V.length?V:[],F:V.length?[]:F.slice(0,2)});return true}const n=V.length+F.length,m=uocMat(luoi(w,K.phe,c),n);if(m>.72){chiK(w,K,`Quanh ${c.e.ten} toàn phòng không. Bay vào lúc này là mất cả đội.`,7,c.x,c.z);return false}batDot(w,K,{k:'danh',q:{id:c.id,x:c.x,z:c.z},V,F:F.slice(0,Math.max(2,F.length-K.tuong.giu))});return true
}
function batDot(w,K,P,cho2='dot'){
  const cv=w.tau[K.sb],D={...P,ten:P.k==='nghi'?'Oanh tạc vùng nghi vấn':'Không kích',i:0,t0:w.t,phT:w.t,ph:'Cất cánh',tha:0,V:P.V.map(m=>m.id),F:P.F.map(m=>m.id)};D.ms=[...D.V,...D.F];K[cho2]=D;for(const i of D.ms)w.mb[i].D=D;K.trinh=null;const g=huongToi(cv,P.q);D.tap={x:kep(cv.x+Math.sin(g)*150,40,W-40),z:kep(cv.z+Math.cos(g)*150,40,H-40)}
  P.V.forEach((m,j)=>cho(w,K,m,{k:'bom',j},'bom'));P.F.forEach((m,j)=>cho(w,K,m,{k:'tl',j},'tl'));huongDanh(w,K,D);chiK(w,K,P.q.g?`${P.V.length} Valkyrie lên ném bom pháo trên ${daoGan(P.q.x,P.q.z).ten}!`:P.k==='nghi'?`${P.V.length||P.F.length} chiếc lên oanh tạc vùng nước nghi vấn ${tenGan(P.q)}!`:`Dồn vào ${w.tau[P.q.id].ten}: Falcon bắn trước cho phòng không bận, Valkyrie vào ngay sau.`,8,P.q.x,P.q.z)
  w.sk.push({k:'dgbay',phe:K.phe,pts:[[cv.x,cv.z],[D.ip.x,D.ip.z],[P.q.x,P.q.z]],loai:'bom'})
}
// bãi thử: cả đội máy bay của tàu sân bay lên đánh một con tàu; chiếc nào đã mất thì được bù
export function danhBai(w,K,s){if(K.dot)return false;w.mb.forEach(m=>{if(m.phe===K.phe&&m.tt==='mat')Object.assign(m,{tt:'dau',hp:BAY[m.loai].hp,viec:null,D:null,lx:m.bai[0],lz:m.bai[1],la:m.bai[2],h:0,tha:0,vong:0,xong:0,matMe:null,muc:null,neT:0})});const F=sanSang(w,K,'falcon').slice(0,6),V=sanSang(w,K,'valk').slice(0,3);if(F.length+V.length<4)return false;batDot(w,K,{k:'danh',q:{id:s.id,x:s.x,z:s.z},V,F});const cv=w.tau[K.sb],g=huongToi(cv,s);K.hang=[];[...V,...F].forEach((m,i)=>Object.assign(m,{tt:'bay',cd:w.t-9,x:cv.x+Math.cos(g)*(i-4)*16,z:cv.z-Math.sin(g)*(i-4)*16,y:36,a:g,v:BAY[m.loai].toc}));return true}
function huongDanh(w,K,D){ // dải bom chạy dọc thân tàu thì trúng nhiều quả nhất; trong hai chiều, chọn chiều ít phòng không hơn
  const c=D.q.id!=null?w.biet[K.phe].get(D.q.id):null,cv=w.tau[K.sb],a=c?c.a:huongToi(cv,D.q)+.6;let b=null;for(const g of c?[a,a+Math.PI,a+.35,a-.35,a+Math.PI+.35,a+Math.PI-.35]:[0,1,2,3,4,5,6,7].map(i=>i*Math.PI/4)){const ip={x:D.q.x-Math.sin(g)*320,z:D.q.z-Math.cos(g)*320};let p=xa(cv,ip)*.03;for(const k of[60,130,200,260])p+=luoi(w,K.phe,{x:D.q.x-Math.sin(g)*k,z:D.q.z-Math.cos(g)*k})*5;if(ip.x<-60||ip.z<-60||ip.x>W+60||ip.z>H+60)p+=30;if(!b||p<b.p)b={p,g:gocN(g),ip}}
  D.g=b.g;D.ip=b.ip;D.gf=[gocN(b.g+Math.PI-1.25),gocN(b.g+Math.PI+1.25)]
}
function nghiDot(w,K,D){
  const f=K.phe,S=D.ms.map(i=>w.mb[i]),con=S.filter(m=>conM(m)&&m.tt==='bay'),V=D.V.map(i=>w.mb[i]).filter(m=>m.tt==='bay'&&m.viec?.k==='bom'),F=D.F.map(i=>w.mb[i]).filter(m=>m.tt==='bay'&&m.viec?.k==='tl'),pha=(i,t)=>{D.i=i;D.ph=t;D.phT=w.t},ve=c=>{if(c)chiK(w,K,c,6,D.q.x,D.q.z);for(const m of S){if(m.tt==='bay')veNha(m);else if(m.tt==='cho'){m.tt='dau';m.viec=null}}pha(3,'Quay về')}
  if(D.i<3){let c=D.q.id!=null?w.biet[f].get(D.q.id):null
    if(D.q.id!=null&&w.tau[D.q.id].hp<=0){const n=w.doe(f,5,'tau').filter(c=>c.e.hp>0&&xa(c,D.q)<230&&uocMat(luoi(w,f,c),con.length)<.6).sort((a,b)=>xa(a,D.q)-xa(b,D.q))[0];if(n&&!D.tha){D.q={id:n.id,x:n.x,z:n.z};huongDanh(w,K,D);chiK(w,K,`Mục tiêu chìm rồi. Chuyển sang ${n.e.ten}!`,7,n.x,n.z);c=n}else if(!D.tha)return ve('Mục tiêu đã chìm. Về.')}
    // đi oanh tạc vùng nghi vấn mà bắt gặp tàu thật thì đánh ngay con tàu đó
    if(D.k==='nghi'&&D.q.id==null){const n=w.doe(f,1.5,'tau').filter(c=>xa(c,D.q)<150&&con.some(m=>xa(m,c)<260)).sort((a,b)=>xa(a,D.q)-xa(b,D.q))[0];if(n){D.q={id:n.id,x:n.x,z:n.z,v:D.q.v};huongDanh(w,K,D);if(D.i===2)for(const m of V)if(!m.tha)m.vong=1;chiK(w,K,`Thấy rồi: ${n.e.ten}! Đánh!`,8,n.x,n.z);c=n}else{const v=w.nghi[f].vung.find(v=>v.id===D.q.v);if(v){D.q.x=v.x;D.q.z=v.z}else if(D.q.v&&D.i<2){K.nghi2T=w.t+13;return ve('Vùng đó soi ra trống không. Giữ bom, quay về.')}}}
    if(c){D.q.x=c.x;D.q.z=c.z;D.q.a=c.a;D.q.v0=c.v;if(w.t-c.t<=30){const tre=w.t-c.t;D.q.x=kep(c.x+Math.sin(c.a)*c.v*tre*.8,20,W-20);D.q.z=kep(c.z+Math.cos(c.a)*c.v*tre*.8,20,H-20)}if(w.t-c.t>12&&!D.tha&&con.some(m=>xa(m,D.q)<200)){if(D.k==='nghi'||K.tuong.giu<3){D.q={x:c.x+Math.sin(c.a)*c.v*8,z:c.z+Math.cos(c.a)*c.v*8};D.k='nghi'}else return ve('Mất dấu mục tiêu. Mang bom về, không ném mò.')}}
    const mat=S.filter(m=>!conM(m)).length;if(!D.tha&&mat/S.length>K.tuong.lieu+.15+Math.max(0,w.t-140)/400&&D.i>0&&!V.some(m=>xa(m,D.q)<130))return ve(`Mất ${mat} chiếc rồi. Bỏ đợt này, quay về!`);if(D.i>0&&!con.length)return pha(3,'Quay về')
    if(D.i===0){const doi=S.some(m=>['cho','nang','may','phong'].includes(m.tt));if(!doi||w.t-D.t0>34){for(const m of S)if(m.tt==='cho'){m.tt='dau';m.viec=null}huongDanh(w,K,D);pha(1,'Tới điểm vào');const F2=S.filter(m=>m.tt==='bay').length;if(!F2)return ve()}}
    else if(D.i===1){if(w.tick%20===0&&D.q.id!=null&&V.every(m=>xa(m,D.ip)>170))huongDanh(w,K,D);if(V.length?V.some(m=>xa(m,D.ip)<75):F.every(m=>xa(m,D.q)<430)){pha(2,'Vào đánh');for(const m of[...V,...F])m.viec.vao=1;w.sk.push({k:'vaobom',phe:f,m:(V[0]||F[0])?.id,x:D.q.x,z:D.q.z,nghi:D.q.id==null?1:0,D});if(V.length)noiBay(w,V[0],D.q.id==null?'Tới vùng nghi vấn, rải bom!':'Vào bom!',6)}else if(w.t-D.phT>40)return ve('Chờ quá lâu. Quay về!')}
    else{ // tàu bị nhắm thấy máy bay lao tới: tính chỗ bom rơi để bẻ lái ra ngoài
      if(V.length&&D.q.id!=null){const e=w.tau[D.q.id],m=V.find(m=>!m.tha&&!m.vong&&xa(m,e)<300&&w.t-(w.troi[1-f].get(m.id)?.t??-9)<1);if(m&&e.hp>0&&!(e.bomDoa&&e.bomDoa.D===D)){const T=xa(m,e)/82+1;e.bomDoa={D,x:e.x+Math.sin(e.a)*e.v*T,z:e.z+Math.cos(e.a)*e.v*T,hx:Math.sin(D.g),hz:Math.cos(D.g),luc:w.t+T,t:w.t+T+1};w.noi(e,'Máy bay ném bom! Hết lái, tránh dải bom!',6,4);w.sk.push({k:'nebom',id:e.id,phe:e.phe,x:e.x,z:e.z})}}
      if(w.t-D.phT>20||[...V,...F].every(m=>m.xong)){for(const m of[...V,...F])if(m.tt==='bay')m.viec={k:'ra',het:w.t+1.4};pha(3,'Quay về')}}
  }else if(S.every(m=>!conM(m)||['dau','nap','lanve','dap'].includes(m.tt)||m.viec?.k==='chan')||w.t-D.phT>50){const mat=S.filter(m=>!conM(m)).length;chiK(w,K,D.trung?`Trúng ${D.trung} quả bom. ${mat?`Mất ${mat} máy bay.`:'Về đủ cả đội.'}`:mat?`Đợt đánh xong, mất ${mat} máy bay.`:'Đợt đánh xong, về đủ.',5);if(K.dot2===D){K.dot2=null;K.nghi2T=Math.max(K.nghi2T||0,w.t+5)}else{K.dot=null;K.nghiT=w.t+9}}
}
// ==================== TỪNG CHIẾC MÁY BAY ====================
const veNha=m=>{m.tt='ve';m.doan=0;m.viec={k:'ve'};m.muc=null;m.xong=0;m.tha=0;m.vong=0}
function lai(w,m,tx,tz,o={}){const L=BAY[m.loai],d=gocN(Math.atan2(tx-m.x,tz-m.z)-m.a),q=L.quay*(o.gap||1)*DT;m.a=gocN(m.a+kep(d,-q,q));m.b+=(kep(d*2.4,-1.05,1.05)*(o.gap?1.2:.95)-m.b)*.22;m.v+=kep((o.v||L.toc)-m.v,-40*DT,36*DT);const vy=kep(((o.y??L.cao)-m.y)*1.8,-24,24);m.y+=vy*DT;m.n+=(vy/Math.max(16,m.v)-m.n)*.3;m.x+=Math.sin(m.a)*m.v*DT;m.z+=Math.cos(m.a)*m.v*DT}
function luon(w,m,c,R,s=1,o={}){const g=Math.atan2(m.x-c.x,m.z-c.z)+.75*s;lai(w,m,c.x+Math.sin(g)*R,c.z+Math.cos(g)*R,o)}
function neTen(w,m){let t=null,td=150;for(const q of w.tl)if(q.dich.b===m.id){const d=xa(q,m);if(d<td)td=d,t=q}if(!t)return;if(m.moi>0&&!t.moi&&td<95){t.moi=1;m.moi--;w.sk.push({k:'moibay',m:m.id,x:m.x,y:m.y,z:m.z,a:m.a});if(w.r()<.45)t.dich={x:m.x,y:m.y-8,z:m.z}}if(!t.ne&&td<120&&!(m.viec?.vao&&m.loai==='valk')){t.ne=1;const g=Math.atan2(t.dx,t.dz),p=gocN(g+Math.PI/2-m.a),q=gocN(g-Math.PI/2-m.a);m.neA=g+(Math.abs(p)<Math.abs(q)?1:-1)*Math.PI/2;m.neT=w.t+.7}}
const taxi=(m,x,z,v)=>{const d=Math.hypot(x-m.lx,z-m.lz),g=Math.atan2(x-m.lx,z-m.lz),q=gocN(g-m.la);if(d<v*DT+.3){m.lx=x;m.lz=z;return true}m.la=gocN(m.la+kep(q,-3.4*DT,3.4*DT));if(Math.abs(q)<.9){m.lx+=Math.sin(m.la)*v*DT;m.lz+=Math.cos(m.la)*v*DT}if(Math.abs(q)<.9&&d<4){m.lx+=(x-m.lx)*.2;m.lz+=(z-m.lz)*.2}return false}
function lamBay(w,m){
  const f=m.phe,L=BAY[m.loai],K=w.kq[f],cv=w.tau[m.sb],D=m.D
  if(['dau','cho','nang','may','phong','dap','lanve','nap'].includes(m.tt)&&cv.hp<=0){if(w.t-cv.chim>4){m.tt='mat';return}theoBoong(w,m);return}
  if(m.tt==='dau'){theoBoong(w,m);return}if(m.tt==='nap'){m.hp=Math.min(L.hp,m.hp+L.hp/14*DT);if(w.t>m.napT){m.tt='dau';m.viec=null}theoBoong(w,m);return}
  if(m.tt==='cho'){if(K.hang[0]===m.id&&cv.chay<2&&!w.mb.some(o=>o.sb===m.sb&&(o.tt==='dap'||o.tt==='lanve'&&o.lz>-8)))m.tt='nang';theoBoong(w,m);return}
  if(m.tt==='nang'){m.doan2??=0;if(m.doan2===0){if(taxi(m,.5,m.lz<8&&m.lx>0?Math.max(m.lz+3,-6):Math.min(16,Math.max(m.lz,-4)),13))m.doan2=1}else if(taxi(m,.5,20,15)){m.tt='may';m.mayT=w.t+.55;m.doan2=undefined}theoBoong(w,m);return}
  if(m.tt==='may'){m.la+=gocN(-m.la)*.4;if(w.t>m.mayT){m.tt='phong';m.vb=6;m.la=0;w.sk.push({k:'phongbay',m:m.id,x:m.x,z:m.z,id:cv.id})}theoBoong(w,m);return}
  if(m.tt==='phong'){m.vb+=95*DT;m.lz+=m.vb*DT;theoBoong(w,m);if(m.lz>40&&K.hang[0]===m.id)K.hang.shift();if(m.lz>55){m.tt='bay';m.v=m.vb+cv.v;m.y=BOONG+1;m.cd=w.t}return}
  if(m.tt==='dap'){m.vb=Math.max(0,m.vb-30*DT);const g=-.13;m.lx+=Math.sin(g)*m.vb*DT;m.lz+=Math.cos(g)*m.vb*DT;m.h=Math.max(0,(m.h||0)-5*DT);theoBoong(w,m);if(m.vb<=0){m.tt='lanve';m.doan2=0;if(K.hacCanh===m.id)K.hacCanh=null}return}
  if(m.tt==='lanve'){const[x,z,a]=m.bai;if(taxi(m,x,z,11)){m.la=gocN(m.la+kep(gocN(a-m.la),-2.6*DT,2.6*DT));if(Math.abs(gocN(a-m.la))<.06){m.tt='nap';m.napT=w.t+(m.loai==='valk'?13:8)}}theoBoong(w,m);return}
  // ---- trên trời ----
  if(m.y<14&&w.t-(m.cd||0)<1.6)return lai(w,m,m.x+Math.sin(m.a)*60,m.z+Math.cos(m.a)*60,{v:L.toc,y:26});neTen(w,m)
  if(cv.hp<=0){m.matMe??=w.t;if(w.t-m.matMe>34+m.id%7){m.hp=0;m.tt='roi';m.quayR=1;m.vyR=0;noiBay(w,m,'Hết dầu, không còn chỗ đáp...',5);K.mat++;return}if(m.tt==='ve'||m.viec?.k==='ve'){m.tt='bay';m.viec={k:'chan',t:w.t+30};noiBay(w,m,'Tàu mẹ chìm rồi! Bay tiếp tới hết dầu!',5)}}
  if(m.tt==='ve')return hacCanh(w,m,K,cv);if(w.t<m.neT)return lai(w,m,m.x+Math.sin(m.neA)*60,m.z+Math.cos(m.neA)*60,{gap:1.8});const v=m.viec;if(!v)return veNha(m);if(m.hp<L.hp*.36&&!v.vao&&cv.hp>0){noiBay(w,m,'Trúng đạn, tôi về!',2);return veNha(m)}
  if(v.k==='ra'){lai(w,m,m.x+Math.sin(m.a)*80,m.z+Math.cos(m.a)*80,{v:L.toc*1.25,y:26});if(w.t>v.het)veNha(m);return}
  if(v.k==='ts'){const p=v.P[v.i];if(!p)return veNha(m);const cg=w.doe(f,3,'tau').some(c=>xa(c,m)<258);if(cg&&w.t>(m.lanhT||0)){m.lanhT=w.t+24;const c=w.doe(f,3,'tau').sort((a,b)=>xa(a,m)-xa(b,m))[0];if(c&&xa(c,m)<262){noiBay(w,m,'Thấy tàu địch, lượn ngoài tầm bắn!',4);v.tranh={x:c.x,z:c.z,het:w.t+13}}}if(v.tranh&&w.t<v.tranh.het)return luon(w,m,v.tranh,262,m.i%2?1:-1);if(xa(m,p)<70)v.i++;lai(w,m,p.x,p.z);return}
  if(v.k==='soat'){const g=w.nghi[f].vung.find(q=>q.id===v.v);if(g){v.x=g.x;v.z=g.z}if(xa(m,v)>90)lai(w,m,v.x,v.z,{v:104});else luon(w,m,v,62);if(!g||w.t-v.t>16)m.viec=v.cu?.k==='ts'?v.cu:null;return}
  if(v.k==='chan'||v.k==='tuan'){if(danhNhau(w,m,K)){if(v.k==='chan')v.t=w.t;return}if(v.k==='tuan'){luon(w,m,cv,120,v.s);if(w.t>v.het)veNha(m);return}if(w.t-v.t>5&&cv.hp>0)return veNha(m);luon(w,m,cv,130,m.i%2?1:-1);return}
  if(!D)return veNha(m)
  if(D.i===0){luon(w,m,D.tap,58,1,{y:m.loai==='valk'?36:48});return}
  if(v.k==='tl'){const g=D.gf[v.j%2]+(v.j>>1)*.12*(v.j%2?1:-1),d=xa(m,D.q),q={x:D.q.x+Math.sin(g)*375,z:D.q.z+Math.cos(g)*375};if(thayTroi(w,f,2).some(e=>e.loai==='falcon'&&xa(e,m)<90)&&!v.vao&&m.i%3===0&&danhNhau(w,m,K))return
    if(D.i===1){if(xa(m,q)<60)luon(w,m,q,40);else lai(w,m,q.x,q.z,{v:98,y:30});return}lai(w,m,D.q.x,D.q.z,{v:100,y:16});const h=Math.abs(gocN(huongToi(m,D.q)-m.a));if(m.dan>0&&d<342&&h<.3&&D.q.id!=null&&w.t>(m.banT||0)){m.dan--;m.banT=w.t+.35;D.tha++;phong(w,'ch',f,{x:m.x+(m.dan?1.6:-1.6)*Math.cos(m.a),y:m.y-1,z:m.z,dx:Math.sin(m.a),dy:-.05,dz:Math.cos(m.a)},{s:D.q.id},m.id);noiBay(w,m,'Tên lửa chống hạm, phóng!',4,6)}if(m.dan<=0||d<200){m.xong=1;m.viec={k:'ra',het:w.t+.2}}return}
  if(v.k==='bom'){const j=v.j,lech=[0,9,-9,18][j%4],hx=Math.sin(D.g),hz=Math.cos(D.g)
    if(D.i===1){const lead=w.mb[D.V.find(i=>w.mb[i].tt==='bay')];if(lead&&lead!==m){const tx=lead.x+Math.cos(lead.a)*lech-Math.sin(lead.a)*10,tz=lead.z-Math.sin(lead.a)*lech-Math.cos(lead.a)*10;lai(w,m,tx+Math.sin(lead.a)*22,tz+Math.cos(lead.a)*22,{v:kep(lead.v+((tx-m.x)*Math.sin(lead.a)+(tz-m.z)*Math.cos(lead.a))*.8,40,96)});return}lai(w,m,D.ip.x,D.ip.z,{v:76});return}
    const roiT=Math.sqrt(2*Math.max(6,m.y-2)/GBOM),off=m.v*.82*roiT,e=D.q.id!=null?w.tau[D.q.id]:null,Tt=Math.max(0,(xa(m,D.q)-off)/Math.max(40,m.v))+roiT,q0=e&&w.t-(w.biet[f].get(e.id)?.t??-9)<2?{x:D.q.x+Math.sin(D.q.a)*D.q.v0*Tt,z:D.q.z+Math.cos(D.q.a)*D.q.v0*Tt}:D.q,q={x:q0.x+hz*lech*(e?.7:2.2),z:q0.z-hx*lech*(e?.7:2.2)},s=(m.x-q.x)*hx+(m.z-q.z)*hz,l=(m.x-q.x)*hz-(m.z-q.z)*hx,lg=Math.abs(gocN(D.g-m.a)),dai=e?LOAI[e.loai].L*.8:46
    if(!m.tha&&!m.vong&&s>-off-dai-26&&(lg>.3||Math.abs(l)>14))m.vong=1;if(m.vong){lai(w,m,q.x-hx*330,q.z-hz*330,{gap:1.35});if(s<-off-150)m.vong=0;return}
    lai(w,m,q.x+hx*(s+52),q.z+hz*(s+52),{v:lg>.5?64:88,gap:lg>.3?1.7:1.25,y:s<20?22:30});if(m.dan>0&&lg<.34&&s+off>-dai&&w.t>(m.thaT||0)){m.dan--;m.tha=1;D.tha++;m.thaT=w.t+Math.max(.1,dai*2/6/m.v);const x=m.x+Math.sin(m.a)*off+w.tu(-2,2),z=m.z+Math.cos(m.a)*off+w.tu(-2,2);w.bom.push({x,z,luc:w.t+roiT,phe:f,D});w.dem.bom=(w.dem.bom||0)+1;w.sk.push({k:'thabom',x0:m.x,y0:m.y-1,z0:m.z,x,z,dai:roiT,phe:f})}if(m.dan<=0||s>40){m.xong=1;m.viec={k:'ra',het:w.t+1.5}}return}
  veNha(m)
}
function hacCanh(w,m,K,cv){ // xếp hàng quanh tàu mẹ, từng chiếc một vào đường băng xiên từ phía sau lái
  const g=cv.a-.13,hx=Math.sin(g),hz=Math.cos(g),S=Math.sin(cv.a),C=Math.cos(cv.a),tx=cv.x+2.2*C-40*S,tz=cv.z-2.2*S-40*C;if(m.doan===2&&K.hacCanh!==m.id)m.doan=0
  if(m.doan===0){if((K.hacCanh==null||!dangBay(w.mb[K.hacCanh]))&&xa(m,cv)<330&&!K.hang.some(i=>['nang','may','phong'].includes(w.mb[i].tt))){K.hacCanh=m.id;m.doan=1}else{if(xa(m,cv)>190)lai(w,m,cv.x,cv.z);else luon(w,m,cv,118+(m.id%4)*12,1,{y:40+(m.id%4)*5});return}}
  if(K.hacCanh!==m.id){m.doan=0;return}const s=(m.x-tx)*hx+(m.z-tz)*hz,l=(m.x-tx)*hz-(m.z-tz)*hx
  if(m.doan===1){const q={x:tx-hx*215,z:tz-hz*215};lai(w,m,q.x,q.z,{v:74,gap:1.3});if(xa(m,q)<48)m.doan=2;return}
  lai(w,m,tx+hx*(s+34)-0,tz+hz*(s+34),{v:s>-90?46+cv.v:62,gap:1.7,y:BOONG+.6+kep(-s/200*26,0,30)});if(s>-4){if(Math.abs(l)<4.5&&m.y<BOONG+4){m.tt='dap';const x=m.x-cv.x,z=m.z-cv.z;m.lx=x*C-z*S;m.lz=x*S+z*C;m.la=-.13;m.vb=m.v-cv.v;m.h=Math.max(0,m.y-BOONG);w.sk.push({k:'cham',m:m.id,x:m.x,z:m.z})}else{m.doan=1;m.x+=0}}
}
function danhNhau(w,m,K){const f=m.phe,T=thayTroi(w,f,2.5);let e=null,bp=-1e9;for(const q of T){if(luoi(w,f,q)>1.1)continue;let p=-xa(m,q)*.22+(q.loai==='valk'?34:14);if(w.mb.some(o=>o!==m&&o.phe===f&&o.muc===q.id&&dangBay(o)))p-=14;if(m.muc===q.id)p+=9;if(p>bp)bp=p,e=q}if(!e||xa(m,e)>330){m.muc=null;return false}
  m.muc=e.id;const d=xa(m,e),tx=e.x+Math.sin(e.a)*e.v*d/170,tz=e.z+Math.cos(e.a)*e.v*d/170,g=Math.abs(gocN(Math.atan2(tx-m.x,tz-m.z)-m.a));if(w.t<(m.vuotT||0)){lai(w,m,m.x+Math.sin(m.a)*60,m.z+Math.cos(m.a)*60,{v:106});return true}if(d<24){m.vuotT=w.t+.9;return true}
  lai(w,m,tx,tz,{v:d>80?108:84,y:e.y+1,gap:1.3});if(m.vk==='kk'&&m.dan>0&&w.t>(m.banT||0)&&d>30&&d<150&&g<.3){m.banT=w.t+1.7;m.dan--;phong(w,'kk',f,{x:m.x,y:m.y-.6,z:m.z,dx:Math.sin(m.a),dy:(e.y-m.y)/d,dz:Math.cos(m.a)},{b:e.id},null);noiBay(w,m,'Khóa mục tiêu, bắn!',3);w.sk.push({k:'khongchien',m:m.id,x:(m.x+e.x)/2,z:(m.z+e.z)/2})}
  else if(d<60&&g<.22){trungBay(w,e,1.5,null);if(w.tick%2===0)w.sk.push({k:'sungbay',m:m.id,e:e.id})}if(m.dan<=0&&d>90&&w.tau[m.sb].hp>0){veNha(m)}return true}
