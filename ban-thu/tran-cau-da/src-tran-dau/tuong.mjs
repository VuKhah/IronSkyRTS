// TƯỚNG: đọc tình hình, chấm điểm các kế hoạch theo tính cách, giao vai cho từng tiểu đoàn, CHỜ NHAU rồi mới đánh, đổi ý khi hỏng.
// Người chơi chỉ nói "đánh chỗ này"; đánh thế nào là việc của tướng.
import {W,H,DIEM,CAN_CU} from './dia-hinh.mjs'
import {xa,kep,tamCua} from './nao.mjs'
import {soanDot,batDot} from './khong.mjs'
import {csDaThay} from './cong-su.mjs'
// thich: độ ưa từng kế hoạch; lieu: chịu mất bao nhiêu quân mới ngừng; duoi: có đuổi theo địch đang lùi không; phan: cách phản công khi thủ
export const TUONG={
  Sledgehammer:{ten:'Sledgehammer',nep:'Thọc sâu',ta:'Dồn hết xe tăng vào một chỗ, đâm thẳng, không dừng.',thich:{muidui:1.75,chinhdien:.8,gongkim:.7,nghien:.7,nhu:.3},lieu:.62,duoi:1,phan:'xung',mau:'#d9832b'},
  Pincer:{ten:'Pincer',nep:'Vây',ta:'Một cánh ghìm trước mặt, một cánh lặng lẽ vòng ra sườn.',thich:{gongkim:1.8,chinhdien:.7,muidui:.6,nghien:.7,nhu:.7},lieu:.5,duoi:.8,phan:'suon',mau:'#7f9f4a'},
  Grinder:{ten:'Grinder',nep:'Nghiền',ta:'Pháo cày trước từng lớp, quân đi bộ theo sau màn đạn.',thich:{nghien:1.9,chinhdien:.8,gongkim:.6,muidui:.4,nhu:.4},lieu:.45,duoi:.2,phan:'phao',mau:'#8d7f77'},
  'Old Fox':{ten:'Old Fox',nep:'Nhử',ta:'Đánh rồi giả thua, kéo địch vào ổ phục kích.',thich:{nhu:2.1,gongkim:1,chinhdien:.6,muidui:.3,nghien:.6},lieu:.4,duoi:.1,phan:'phuckich',mau:'#b5643c'},
  Bulwark:{ten:'Bulwark',nep:'Trụ',ta:'Giữ thế đất cao, luôn để một tiểu đoàn dự bị.',thich:{chinhdien:1.5,nghien:1.1,gongkim:.7,muidui:.3,nhu:.6},lieu:.38,duoi:0,phan:'suon',mau:'#5d7fa3'},
}
export const KE={muidui:'Mũi dùi',gongkim:'Gọng kìm',nghien:'Nghiền',nhu:'Nhử vào bẫy',chinhdien:'Ghìm rồi tiến',thu:'Giữ đất',phuckich:'Phục kích',ngung:'Dừng, gom quân'}
export function moSuDoan(w,phe,k,ten){
  const g=CAN_CU[phe],d={id:w.sd.length,phe,k,tuong:TUONG[ten],td:[],lenh:null,kh:null,trinh:null,nghi:[],canhLuc:0,phaoLuc:0,xongLuc:0},P=DIEM[phe?(k?4:3):(k?1:0)],s=phe?-1:1
  const mo=(loai,so,dx,dz,tenB)=>{const b={id:w.td.length,phe,loai,sd:d,us:[],ten:tenB,hang:[],viec:{k:'thu',x:P.x,z:P.z,hx:s,hz:0,xep:1}};w.td.push(b);for(let i=0;i<so;i++){const n=loai==='binh'?3:1,x=kep(P.x-s*dx-(i%n)*1.6*s,6,W-6),z=kep(P.z+dz+(i/n|0)*(loai==='binh'?1.6:8)-so/n*2,6,H-6),o=w.oTrong(loai==='binh'?1:0,x,z);b.us.push(w.them(loai,phe,b,i,loai==='binh'?x:(o%140+.5)*2,loai==='binh'?z:((o/140|0)+.5)*2))}return b}
  d.T1=mo('tang',3,9,-14,'Thép 1');d.T2=mo('tang',3,24,-4,'Thép 2');d.BB=mo('binh',12,14,8,'Bộ binh');d.PH=mo('phao',2,46,0,'Pháo');d.RK=mo('rk',2,54,16,'Rocket');d.PK=mo('pk',2,22,18,'Phòng không');d.td=[d.T1,d.T2,d.BB,d.PH,d.RK,d.PK];d.xeTd=mo('chihuy',1,30,16,'Chỉ huy');d.xe=d.xeTd.us[0];w.sd.push(d);d.lenh={k:'giu',p:P.id,t:0};return d
}
const giao=(w,b,v)=>{b.viec={...v,luc:w.t};b.den=false;b.lo=false;b.luotT=0;b.buocT=0;b.kep=0;if(b.loai!=='binh')for(const u of b.us){if(!u.thuong){u.duong=null;u.vt=null;u.dangLui=false}u.bac=0}else for(const u of b.us)if(u.viec.k==='di'&&u.viec.vi!=='cuu'||u.viec.k==='dao'){u.csId=null;w.tra(u);u.viec={k:'dung',t:0}}}
const sucTd=(w,b)=>w.suc(w.song(b));export const chi=(w,d,c,uu=5)=>w.sk.push({k:'tuong',d:d.id,phe:d.phe,c,uu,id:d.xe.id,x:d.xe.x,z:d.xe.z})
export const phao=(w,d,x,z,r,n,loai='no')=>{if(w.song(d.PH).length)d.PH.hang.push({x:kep(x,4,W-4),z:kep(z,4,H-4),r,n,loai})}
const rocket=(w,d,x,z,r=12)=>{const L=w.song(d.RK).filter(u=>u.nap<=0&&!u.gian);if(!L.length||d.RK.hang.length)return false;const m=cumRk(w,d,{x,z});if(!m)return false;({x,z}=m);r=12.5;d.RK.hang.push({x:kep(x,4,W-4),z:kep(z,4,H-4),r,n:L.length});d.rkLuc=w.t+20;return true}
// chỗ đáng oanh tạc nhất quanh q: đông lính, xe nhẹ, đang đứng yên; trong hào thì thôi vì rocket không phá nổi hào
export function cumRk(w,d,q,R=30){const ds=w.doe(d.phe,9).filter(e=>xa(e,q)<R+12),ta=w.dv.filter(u=>u.phe===d.phe&&u.hp>0),G={binh:.8,phao:2.6,rk:2.8,pk:2.4,chihuy:1.6,tang:1.5};let b=null
  for(const e of ds){if(xa(e,q)>R)continue;let p=0;const L=[];for(const f of ds)if(xa(e,f)<12){const u=w.dv[f.id];p+=(G[f.loai]||1)*(f.v>3?.45:1)*(u.cho?.cs!=null||w.trongU(u)?.25:1);const s=f.v>1?f.v*(f.lui?-2.2:2.2):0;L.push({x:kep(f.x+Math.sin(f.a)*s,3,W-3),z:kep(f.z+Math.cos(f.a)*s,3,H-3)})}const c=tamCua(L);if(p>=2.4&&(!b||p>b.p)&&!ta.some(u=>xa(u,c)<20))b={...c,p}}return b}
const phaoSang=(w,d)=>w.sk.push({k:'phaosang',phe:d.phe,x:d.xe.x,z:d.xe.z,d:d.id})
const K=(x,z)=>({x:kep(x,8,W-8),z:kep(z,8,H-8)})
function truc(w,d,P){ // trục đánh: từ chỗ quân đang đứng tới mục tiêu
  const c=tamCua(w.song(d.T1).concat(w.song(d.T2),w.song(d.BB)).concat([d.xe])),g=CAN_CU[d.phe],c2=xa(c,P)<30?g:c,L=xa(c2,P)||1;return{c,a:{x:(P.x-c2.x)/L,z:(P.z-c2.z)/L}}
}
function huongVong(w,d,b,P,a){ // hai đường vòng sườn, chọn đường ít bị nhìn thấy hơn
  const c=tamCua(w.song(b)),l={x:-a.z,z:a.x};let tot=null;for(const s of[1,-1]){const q=K(P.x+l.x*s*50+a.x*2,P.z+l.z*s*50+a.z*2);if(xa(q,P)<30)continue;const p=w.timDuong(0,d.phe,c,q.x,q.z,7);if(p){const dich=w.doe(d.phe,30).filter(e=>xa(e,q)<34).length,g=p.gia+dich*40;if(!tot||g<tot.g)tot={g,s,q,p}}}return tot
}
export function danhGia(w,d,P){ // chấm điểm kế hoạch: tình thế x tính cách
  const ds=w.doe(d.phe,40).filter(e=>xa(e,P)<48),xe=ds.filter(e=>e.loai==='tang').length,bb=ds.filter(e=>e.loai==='binh').length,E=Math.max(3,xe*3+bb*.5),t1=w.song(d.T1).length,t2=w.song(d.T2).length,b=w.song(d.BB).length,A=(t1+t2)*3+b*.5,r=A/E,lang=P.id!==1&&P.id!==3,ph=w.song(d.PH).length,hao=Math.min(2,csDaThay(w,d.phe,P,34).length)
  const D={chinhdien:42+6*Math.min(r,3),gongkim:(t1&&t2||b>4&&(t1||t2)?46:8)+(ds.length>2?10:0)-(r>3?8:0)+hao*4,muidui:t1+t2>=3?32+11*Math.min(r,2.5)-(lang?bb*2.2:0)-hao*7:5,nghien:ph?34+Math.min(20,ds.length*3)+(lang?6:0)+hao*8:0,nhu:t1&&t2?28+(r<1.25?16:0)+(xe>=2?16:-8):0}
  return{E,A,r,ds,L:Object.entries(D).map(([k,v])=>({k,d:Math.round(Math.min(99,v*(d.tuong.thich[k]??1)))})).sort((a,b)=>b.d-a.d)}
}
function lapDanh(w,d,ep){
  const P=w.diem[d.lenh.p],G=danhGia(w,d,P);d.nghi=G.L;let k=ep||G.L[0].k;if(d.hongKe===k&&G.L[1]&&!ep&&G.L[1].d>25)k=G.L[1].k
  const{c,a}=truc(w,d,P),l={x:-a.z,z:a.x},T1=d.T1,T2=d.T2,BB=d.BB,PH=d.PH,so=b=>w.song(b).length,H0={hx:a.x,hz:a.z},tro=(n,s=0)=>K(P.x-a.x*n+l.x*s,P.z-a.z*n+l.z*s),F=tro(42),mt=[],pha=[],ve=(b,pts,loai)=>{if(so(b))mt.push({b:b.id,pts:pts.map(p=>[p.x??p[0],p.z??p[1]]),loai})}
  const tam=b=>so(b)?tamCua(w.song(b)):F,duong=(b,q,kin=0)=>w.timDuong(b.loai==='binh'?1:0,d.phe,tam(b),q.x,q.z,kin)||[[q.x,q.z]],kh={k,ten:KE[k],P,a,l,pha,mt,i:-1,t0:w.t,suc0:Math.max(3,sucTd(w,T1)+sucTd(w,T2)+sucTd(w,BB))}
  const toi=(b,q,sau,kin)=>{const p=duong(b,q,kin?7:1);giao(w,b,{k:'hanhquan',...q,...H0,p,sau,kin});return p},phaoVe=n=>{const q=tro(n);giao(w,PH,{k:'thu',...q,...H0});giao(w,d.RK,{k:'thu',...tro(n+9,20),...H0})}
  const xongHet=(...B)=>()=>B.every(b=>!so(b)||b.den||b.viec.k==='danh'),dichO=R=>w.doe(d.phe,8).filter(e=>xa(e,P)<R),chiem=()=>{for(const b of[T1,T2])giao(w,b,{k:'danh',x:P.x+a.x*4,z:P.z+a.z*4,...H0,manh:1});giao(w,BB,{k:'danh',x:P.x,z:P.z,...H0})}
  const hao=csDaThay(w,d.phe,P,34),dem=hao.length?tamCua(hao).x:P.x+a.x*2,nen=hao.length?tamCua(hao).z:P.z+a.z*2;if(hao.length)chi(w,d,'Chúng đã đào công sự ở '+P.ten+'. Pháo dọn trước rồi mới vào!',7)
  if(k==='gongkim'){
    const v=so(T2)?T2:T1,gh=v===T2?T1:T2,V=huongVong(w,d,v,P,a)||{q:tro(20,44),p:[[P.x,P.z]],s:1},f=tro(40,-V.s*8),fb=tro(27,-V.s*4)
    pha.push({ten:'Vào chỗ, chờ cánh vòng',max:52,vao(){const p1=toi(gh,f,'ghim'),p2=toi(BB,fb,'thu');giao(w,v,{k:'hanhquan',...V.q,hx:-V.s*l.x,hz:-V.s*l.z,p:V.p,sau:'thu',kin:1});phaoVe(74);ve(gh,[tam(gh),...p1],'ghim');ve(BB,[tam(BB),...p2],'ghim');ve(v,[tam(v),...V.p,[P.x+l.x*V.s*12,P.z+l.z*V.s*12]],'vong');chi(w,d,`${gh.ten} và bộ binh ghìm chính diện. ${v.ten} vòng ${V.s*(d.phe?-1:1)>0?'cánh phải':'cánh trái'}, đi kín, chưa được nổ súng.`,7)},
      xong:()=>(!so(v)||v.den||v.viec.k!=='hanhquan'||xa(v.tam||V.q,V.q)<14)&&(!so(gh)||gh.den||gh.viec.k!=='hanhquan')})
    pha.push({ten:'Pháo dập, thả khói',max:11,vao(){phaoSang(w,d);phao(w,d,dem,nen,9,5);rocket(w,d,dem,nen);phao(w,d,P.x-a.x*14,P.z-a.z*14,7,2,'khoi');chi(w,d,'Hai cánh đã vào chỗ. Pháo, bắn!',6)},xong:()=>!PH.hang.length})
    pha.push({ten:'Khép gọng kìm',max:60,vao(){phaoSang(w,d);giao(w,v,{k:'danh',x:P.x+l.x*V.s*5,z:P.z+l.z*V.s*5,hx:-V.s*l.x,hz:-V.s*l.z,manh:1});giao(w,gh,{k:'ghim',...tro(30,-V.s*8),...H0});giao(w,BB,{k:'danh',...tro(10),...H0});chi(w,d,`${v.ten} đánh vào sườn! Chính diện giữ chặt chúng lại!`,8)},xong:()=>so(v)&&xa(tamCua(w.song(v)),P)<24||dichO(26).length<2})
  }else if(k==='muidui'){
    const g=tro(66),q=K(P.x+a.x*13,P.z+a.z*13)
    pha.push({ten:'Gom quân một chỗ',max:42,vao(){const g1=K(g.x+l.x*13,g.z+l.z*13),g2=K(g.x-l.x*13,g.z-l.z*13),g3=K(g.x-a.x*13,g.z-a.z*13);const p=toi(T1,g1,'thu');const p2=toi(T2,g2,'thu');toi(BB,g3,'thu');phaoVe(88);ve(T1,[tam(T1),...p],'gom');ve(T2,[tam(T2),...p2],'gom');mt.push({b:T1.id,pts:[[g.x,g.z],[P.x,P.z],[q.x,q.z]],loai:'dam'});chi(w,d,'Tất cả xe tăng gom về một chỗ. Ta đâm thẳng.',7)},xong:xongHet(T1,T2)})
    pha.push({ten:'Pháo mở cửa',max:12,vao(){phao(w,d,P.x-a.x*4,P.z-a.z*4,9,6);rocket(w,d,P.x-a.x*2,P.z-a.z*2,13);phao(w,d,P.x+l.x*17-a.x*8,P.z+l.z*17-a.z*8,3,1,'khoi');phao(w,d,P.x-l.x*17-a.x*8,P.z-l.z*17-a.z*8,3,1,'khoi');chi(w,d,'Pháo mở cửa, khói che hai bên sườn!',6)},xong:()=>PH.hang.length<2})
    pha.push({ten:'Đâm xuyên',max:36,vao(){phaoSang(w,d);const g1=K(q.x+l.x*11,q.z+l.z*11),g2=K(q.x-l.x*11,q.z-l.z*11);giao(w,T1,{k:'xung',...g1,...H0});giao(w,T2,{k:'xung',...g2,...H0});giao(w,BB,{k:'theo',xe:T1.id,x:P.x,z:P.z,...H0});chi(w,d,'XUNG PHONG! Không dừng lại vì bất cứ thứ gì!',9)},xong:()=>[T1,T2].every(b=>!so(b)||b.viec.k!=='xung')})
  }else if(k==='nghien'){
    const s0=tro(56),f1=tro(44,11),f2=tro(44,-11);phaoVe;
    pha.push({ten:'Dàn hàng ngang',max:42,vao(){const p1=toi(T1,f1,'ghim'),p2=toi(T2,f2,'ghim');toi(BB,s0,'thu');phaoVe(84);ve(T1,[tam(T1),...p1],'gom');ve(T2,[tam(T2),...p2],'gom');mt.push({b:PH.id,pts:[[tro(24).x,tro(24).z],[P.x,P.z],[P.x+a.x*12,P.z+a.z*12]],loai:'phao'});chi(w,d,'Dàn hàng ngang sau màn pháo. Không ai vượt lên trước đạn của ta.',7)},xong:xongHet(T1,T2)})
    ;[[22,34,'Lớp pháo thứ nhất'],[9,24,'Lớp pháo thứ hai'],[-3,14,'Lớp pháo thứ ba']].forEach(([n,m,ten],i)=>pha.push({ten,max:22,vao(){const q=tro(n);phao(w,d,q.x+l.x*8,q.z+l.z*8,8,3);phao(w,d,q.x-l.x*8,q.z-l.z*8,8,3);if(i!==1)rocket(w,d,q.x-a.x*4,q.z-a.z*4,14);if(i){giao(w,T1,{k:'danh',...tro(m+4,10),...H0});giao(w,T2,{k:'danh',...tro(m+4,-10),...H0});giao(w,BB,{k:'theo',xe:T1.id,...tro(m),...H0})}chi(w,d,i?'Pháo chuyển làn lên trước. Tiến theo!':'Pháo, cày nát tuyến đầu cho ta!',6)},xong:()=>!PH.hang.length&&!w.phao.some(p=>p.phe===d.phe)}))
  }else if(k==='nhu'){
    const m=T1,B=tro(84),s=.6;let thay=0
    pha.push({ten:'Đặt bẫy',max:46,vao(){const k1=K(B.x+l.x*24,B.z+l.z*24),k2=K(B.x-l.x*22,B.z-l.z*22);const p2=duong(T2,k1,5),p3=duong(BB,k2,5);giao(w,T2,{k:'hanhquan',...k1,hx:-l.x*s+a.x*.5,hz:-l.z*s+a.z*.5,p:p2,sau:'thu',kin:1,giuLua:1,giau:1});giao(w,BB,{k:'hanhquan',...k2,hx:l.x*s+a.x*.5,hz:l.z*s+a.z*.5,p:p3,sau:'thu',kin:1,giuLua:1});const p1=toi(m,tro(58),'ghim');phaoVe(104);ve(T2,[tam(T2),...p2],'phuc');ve(BB,[tam(BB),...p3],'phuc');ve(m,[tam(m),...p1],'gom');mt.push({b:m.id,pts:[[tro(40).x,tro(40).z],[B.x,B.z]],loai:'lui'});chi(w,d,'Thép 2 và bộ binh nấp hai bên, giữ lửa. Thép 1 ra mặt cho chúng thấy.',7)},xong:xongHet(T2,BB)})
    pha.push({ten:'Thả mồi',max:30,vao(){giao(w,m,{k:'danh',...tro(32),...H0});chi(w,d,'Thép 1, chọc cho chúng tức rồi quay đầu!',6)},xong:()=>{if(w.song(m).some(u=>w.t-u.trungLuc<4||u.daBan>0&&w.t-u.banLuc<3))thay++;return thay>7||!so(m)}})
    pha.push({ten:'Giả thua, kéo địch vào bẫy',max:32,vao(){giao(w,m,{k:'lui',...tro(92),...H0,gia:1});phao(w,d,tro(48).x,tro(48).z,5,1,'khoi');chi(w,d,'Rút! Cứ để chúng tưởng ta thua.',7)},xong:()=>w.doe(d.phe,5).filter(e=>xa(e,B)<40).length>=2})
    pha.push({ten:'Sập bẫy',max:24,vao(){const co=w.doe(d.phe,6).filter(e=>xa(e,B)<46).length;phaoSang(w,d);for(const b of[T1,T2,BB])b.lo=true;giao(w,T1,{k:'ghim',...tro(84),...H0});T1.lo=true;if(co){phao(w,d,B.x+a.x*12,B.z+a.z*12,8,4);rocket(w,d,B.x+a.x*14,B.z+a.z*14,11)}chi(w,d,co?'Chúng vào bẫy rồi. KHAI HỎA!':'Chúng không cắn câu. Vậy ta đánh thật.',co?9:4)},xong:()=>!w.doe(d.phe,5).some(e=>xa(e,B)<46)})
  }else{
    const f=tro(36,9),f2=tro(48,-13)
    pha.push({ten:'Chiếm thế đất cao',max:40,vao(){const p1=toi(T1,f,'ghim'),p2=toi(T2,f2,'ghim'),p3=toi(BB,tro(40),'thu');phaoVe(78);ve(T1,[tam(T1),...p1],'ghim');ve(T2,[tam(T2),...p2],'gom');ve(BB,[tam(BB),...p3],'gom');mt.push({b:T2.id,pts:[[f2.x,f2.z],[P.x,P.z]],loai:'danh'});chi(w,d,'Lấy chỗ cao trước. Thép 1 ghìm, Thép 2 tiến từng nấc.',6)},xong:xongHet(T1,T2)})
    pha.push({ten:'Một nửa bắn, một nửa tiến',max:50,vao(){phao(w,d,dem,nen,9,4);rocket(w,d,dem,nen);giao(w,T2,{k:'danh',...tro(16,-9),...H0});giao(w,BB,{k:'theo',xe:T2.id,...tro(12),...H0});chi(w,d,'Thép 1 bắn che. Thép 2 và bộ binh, tiến!',6)},xong:()=>so(T2)&&xa(tamCua(w.song(T2)),P)<27||dichO(30).length<2})
  }
  pha.push({ten:'Chiếm mục tiêu',max:60,vao(){chiem();kh.mt=kh.mt.filter(m=>m.loai==='dam');mt.push({b:BB.id,pts:[[tam(BB).x,tam(BB).z],[P.x,P.z]],loai:'danh'});kh.mt=mt.slice(-1);chi(w,d,'Tất cả vào chiếm mục tiêu!',6)},xong:()=>false})
  d.kh=kh;kh.dau=c;w.sk.push({k:'kehoach',d:d.id,phe:d.phe,ten:kh.ten,x:d.xe.x,z:d.xe.z});tiep(w,d)
}
// Bom vừa dập xong, địch còn choáng: sư đoàn nào đang chờ trước mục tiêu đó thì bỏ các bước còn lại, đánh luôn
export function thuaThang(w,f,q){for(const d of w.sd){const h=d.kh;if(d.phe!==f||!h||h.thu||h.k==='ngung'||d.xe.hp<=0||xa(h.P,q)>40||!h.pha||h.i>=h.pha.length-1)continue;h.i=h.pha.length-2;tiep(w,d);chi(w,d,'Bom dập trúng rồi, chúng còn choáng. Vào ngay!',9)}}
function tiep(w,d){const h=d.kh;h.i++;h.ph=h.pha[h.i];h.phaT=w.t;h.ph?.vao()}
function huongDoa(w,d,P){const ds=w.doe(d.phe,30).filter(e=>xa(e,P)<95);let q=ds.length?tamCua(ds):null;if(!q){const L=w.diem.filter(p=>p.chu!==d.phe);q=L.length?L.reduce((a,b)=>xa(a,P)<xa(b,P)?a:b):CAN_CU[1-d.phe]}const L=xa(q,P)||1;return{x:(q.x-P.x)/L,z:(q.z-P.z)/L}}
function lapThu(w,d){
  const P=w.diem[d.lenh.p],a=huongDoa(w,d,P),l={x:-a.z,z:a.x},H0={hx:a.x,hz:a.z},fox=d.tuong.phan==='phuckich',tro=(n,s=0)=>K(P.x+a.x*n+l.x*s,P.z+a.z*n+l.z*s),s=((P.z>90)===(l.z>0))?-1:1,mt=[],o={sau:'thu'}
  const q1=tro(10,s*15),q2=fox?tro(6,-s*26):tro(-15,-s*9),q3=tro(3)
  const di=(b,q,them)=>{if(!w.song(b).length)return;const c=tamCua(w.song(b)),xaL=xa(c,q)>26;giao(w,b,xaL?{k:'hanhquan',...q,...H0,...o,...them}:{k:'thu',...q,...H0,...them});mt.push({b:b.id,pts:[[c.x,c.z],[q.x,q.z]],loai:'ghim'})}
  di(d.T1,q1,fox?{giuLua:1,giau:1}:{});di(d.T2,q2,fox?{giuLua:1,giau:1}:{giau:1});di(d.BB,q3,fox?{giuLua:1}:{});giao(w,d.PH,{k:'thu',...tro(-44),...H0});giao(w,d.RK,{k:'thu',...tro(-52,-s*18),...H0})
  d.kh={k:fox?'phuckich':'thu',ten:KE[fox?'phuckich':'thu'],P,a,l,s,mt,pha:[],i:0,ph:{ten:fox?'Nấp kín, giữ lửa':'Thép 2 làm dự bị'},t0:w.t,phaT:w.t,q2,thu:1,suc0:1};d.nghi=[]
}
export function lenhDanh(w,d,p){d.lenh={k:'danh',p,t:w.t};d.hongKe=null;d.trinh=null;lapDanh(w,d)}
export function lenhGiu(w,d,p){d.lenh={k:'giu',p,t:w.t};d.trinh=null;lapThu(w,d)}

export function nghiTuong(w,d){
  const x=d.xe;if(x.hp<=0){if(!d.mat){d.mat=1;w.sk.push({k:'mattuong',d:d.id,phe:d.phe,x:x.x,z:x.z})}return}d.mat=0
  const L=[d.T1,d.T2,d.BB].flatMap(b=>w.song(b));d.quan=L.length;if(!d.kh)lapThu(w,d)
  const h=d.kh,P=h.P,ds=w.doe(d.phe,10),c=L.length?tamCua(L):P;d.tam=c
  // xe chỉ huy đi sau quân, tránh chỗ địch nhìn thấy
  const cc=L.length?c:CAN_CU[d.phe],sau=K(cc.x-h.a.x*(h.thu?-(-24):30)*(h.thu?1:1),cc.z-h.a.z*(h.thu?24:30));if(!x.duong&&xa(x,sau)>15||x.duong&&xa(x.mt,sau)>26)w.xeToi(x,sau.x,sau.z,{K:6})
  if(ds.some(e=>xa(e,x)<34)&&!x.duong)w.xeToi(x,kep(x.x-h.a.x*30,6,W-6),kep(x.z-h.a.z*30,6,H-6),{K:6,kieu:'lui'})
  const ganP=ds.filter(e=>xa(e,P)<50),E=w.suc(ganP),A=w.suc(L);d.A=A;d.E=E
  phaoTuDong(w,d,ds,P,h);trinh(w,d,ganP,A,E,P,h)
  if(!L.length)return
  if(h.thu){giuDat(w,d,h,P,ds,ganP);return}
  // đã chiếm và yên
  if(w.diem[P.id].chu===d.phe&&!ds.some(e=>xa(e,P)<34)){d.xongLuc+=1;if(d.xongLuc>4){d.xongLuc=0;chi(w,d,`Đã chiếm ${P.ten}. Chuyển sang giữ.`,7);d.lenh={k:'giu',p:P.id,t:w.t};lapThu(w,d)}return}d.xongLuc=0
  if(h.k==='ngung'){if(w.t-h.t0>h.cho||A>=h.can){chi(w,d,'Đủ quân rồi. Đánh lại, lần này cách khác.',6);lapDanh(w,d)}return}
  // mất quá mức chịu đựng: ngừng tấn công, kéo về gom quân
  if(A<h.suc0*(1-d.tuong.lieu)&&E>A*.7){d.hongKe=h.k;const g=CAN_CU[d.phe],q=K(P.x-h.a.x*76,P.z-h.a.z*76),H0={hx:h.a.x,hz:h.a.z};d.T1.lo=d.T2.lo=d.BB.lo=1;for(const[b,s]of[[d.T1,12],[d.T2,-12],[d.BB,0]])giao(w,b,{k:'lui',x:kep(q.x+h.l.x*s,8,W-8),z:kep(q.z+h.l.z*s,8,H-8),...H0});phao(w,d,c.x+h.a.x*16,c.z+h.a.z*16,7,2,'khoi');chi(w,d,`Mất quá nhiều. Dừng ${h.ten}, lùi về gom quân!`,8);d.kh={...h,k:'ngung',ten:KE.ngung,pha:[],ph:{ten:'Lùi, chờ quân bù'},mt:[{b:d.T1.id,pts:[[c.x,c.z],[q.x,q.z]],loai:'lui'}],t0:w.t,phaT:w.t,cho:42,can:h.suc0*.85};return}
  // kế hoạch lộ hoặc tình thế đổi: đổi vai ngay
  if(h.k==='gongkim'&&h.i===0&&w.t-h.phaT>4){const v=[d.T1,d.T2].find(b=>b.viec.kin||b.viec.k==='danh'&&b.xoe>h.t0);if(v&&v.xoe>h.t0&&!h.lo){h.lo=1;chi(w,d,`${v.ten} bị lộ! Đánh luôn, không chờ nữa!`,8);h.i=1;tiep(w,d);return}}
  const ph=h.ph;if(ph&&(w.t-h.phaT>1.5&&ph.xong()||w.t-h.phaT>ph.max)){if(h.i<h.pha.length-1)tiep(w,d);else if(w.t-h.phaT>ph.max){d.hongKe=h.k;chi(w,d,'Giằng co quá lâu. Đổi cách đánh.',6);lapDanh(w,d)}}
}
function giuDat(w,d,h,P,ds,ganP){
  const a=huongDoa(w,d,P),quay=a.x*h.a.x+a.z*h.a.z;if(quay<.35&&ds.some(e=>xa(e,P)<70)&&w.t-h.t0>9){chi(w,d,'Địch tới từ hướng khác! Xoay cả trận địa!',7);lapThu(w,d);return}
  // giữ lửa: đợi địch vào thật gần rồi cả sư đoàn cùng bắn
  if(h.k==='phuckich'&&!h.no){const B=[d.T1,d.T2,d.BB].filter(b=>w.song(b).length);if(B.some(b=>b.tam&&ds.some(e=>xa(e,b.tam)<31)||w.song(b).some(u=>w.t-u.trungLuc<1.5))){h.no=1;for(const b of B)b.lo=true;phaoSang(w,d);chi(w,d,'KHAI HỎA!',9);h.ph={ten:'Sập bẫy'}}return}
  const xe=ganP.filter(e=>e.loai==='tang'),T=d.T2,n=w.song(T).length,g=d.tuong
  if(h.pc){const con=ds.filter(e=>xa(e,P)<78).length;if(!con||w.t-h.pc>26||!n){h.pc=0;h.ph={ten:'Thép 2 về lại dự bị'};h.nghiPC=w.t+10;if(n)giao(w,T,{k:'hanhquan',...h.q2,hx:h.a.x,hz:h.a.z,sau:'thu'});h.mt=[]}return}
  if(xe.length&&n>=2&&w.t>(h.nghiPC||0)&&w.t-h.t0>5){const q=tamCua(xe),lui=xe.every(e=>e.lui);let v,c,loai='vong'
    if(lui){if(g.duoi<.5||w.t<(h.duoiL||0))return;h.duoiL=w.t+40;v={k:'danh',...K(q.x+h.a.x*8,q.z+h.a.z*8),hx:h.a.x,hz:h.a.z,manh:1};c='Chúng đang lùi. Thép 2, đuổi theo!';loai='danh'}
    else if(xe.length>=2||ganP.length>4){if(g.phan==='xung'){v={k:'xung',...K(q.x+h.a.x*6,q.z+h.a.z*6),hx:h.a.x,hz:h.a.z};c='Dự bị, đâm thẳng vào giữa chúng!';loai='dam'}else if(g.phan==='phao'){phao(w,d,q.x,q.z,9,5);v={k:'ghim',...K(P.x+h.a.x*6-h.l.x*h.s*14,P.z+h.a.z*6-h.l.z*h.s*14),hx:h.a.x,hz:h.a.z};c='Pháo dập vào chỗ chúng dồn cục. Thép 2 lên bịt cửa!'}
      else{const s=(q.x-P.x)*h.l.x+(q.z-P.z)*h.l.z>0?1:-1,t=K(q.x+h.l.x*-h.s*36-h.a.x*8,q.z+h.l.z*-h.s*36-h.a.z*8);v={k:'hanhquan',...t,hx:h.l.x*h.s,hz:h.l.z*h.s,sau:'ghim',kin:1};c='Dự bị vòng ra, đánh vào sườn chúng!'}}
    if(v){h.pc=w.t;const o=tamCua(w.song(T));giao(w,T,v);h.ph={ten:'Dự bị phản công'};h.mt=[{b:T.id,pts:[[o.x,o.z],[v.x,v.z]],loai}];phaoSang(w,d);chi(w,d,c,8)}}
}
const matNhin=(w,d,q)=>{const L=w.dv.filter(u=>u.phe===d.phe&&u.hp>0&&u.viec.k!=='guc'&&u.thay.some(i=>xa(w.dv[i],q)<16));return L.sort((a,b)=>(a.vai==='truong'?0:a.xe?30:12)+xa(a,q)*.2-(b.vai==='truong'?0:b.xe?30:12)-xa(b,q)*.2)[0]}
function phaoTuDong(w,d,ds,P,h){ // pháo tự tìm chỗ địch dồn cục: bắn thử MỘT quả, người quan sát chỉnh lại, rồi mới bắn hiệu lực
  if(h.k==='phuckich'&&!h.no)return;const ta=w.dv.filter(u=>u.phe===d.phe&&u.hp>0),an=(q,R=13)=>!ta.some(u=>xa(u,q)<R),B=d.ban
  if(B){if(B.no?w.t<B.no.t+3:w.t-B.t0<15)return;d.ban=null;if(!B.no)return;const con=ds.filter(e=>w.t-e.t<4&&xa(e,B)<22),u=matNhin(w,d,con[0]||B);if(!con.length){d.phaoLuc=w.t+6;if(u)w.noi(u,'Chúng chạy rồi. Ngừng bắn!',4);return}const q=tamCua(con);if(!an(q)){d.phaoLuc=w.t+6;if(u)w.noi(u,'Quân ta ở gần quá. Ngừng bắn!',4);return}
    if(u){w.hieu(u,'chi',q.x,q.z);w.noi(u,`Lệch ${Math.max(3,Math.round(xa(q,B.no)))} mét. Chỉnh lại, bắn hiệu lực!`,5)}phao(w,d,q.x,q.z,5,6);return}
  // thấy pháo, rocket địch vừa bắn: phản pháo vào đúng chỗ khói bốc lên (nó khôn thì đã chạy rồi)
  const pb=w.dv.find(u=>u.phe!==d.phe&&(u.loai==='phao'||u.loai==='rk')&&u.hp>0&&w.t-u.banLuc<3&&!u.duong);if(pb&&!d.PH.hang.length&&w.t>=d.phaoLuc&&w.song(d.PH).length&&w.r()<(pb.loai==='rk'?.45:.22)){d.phaoLuc=w.t+20;phao(w,d,pb.x+w.tu(-4,4),pb.z+w.tu(-4,4),6,4);chi(w,d,pb.loai==='rk'?'Thấy khói rocket địch. Phản pháo!':'Thấy chớp pháo địch. Phản pháo!',4);return}
  let b=null,bp=1.9;for(const e of ds){if(xa(e,P)>85||!an(e))continue;let p=0;const L=[];for(const f of ds)if(xa(e,f)<11){p+=(f.loai==='binh'?.6:1.3)*(f.v>3?.7:1);L.push(f)}if(p>bp)bp=p,b={...tamCua(L),p}}if(!b)return
  if(b.p>2.6&&w.t>=(d.rkLuc||0)&&rocket(w,d,b.x,b.z)){chi(w,d,'Chúng dồn cục rồi. Xe oanh tạc, phủ kín chỗ đó!',7);return}
  if(d.PH.hang.length||w.t<d.phaoLuc||!w.song(d.PH).length)return;d.phaoLuc=w.t+(d.tuong.nep==='Nghiền'?9:15);const T=d.ban={x:b.x,z:b.z,t0:w.t,no:null},u=matNhin(w,d,b);if(u){w.hieu(u,'chi',b.x,b.z);w.noi(u,'Gọi pháo! Bắn thử một quả!',4)}d.PH.hang.push({x:b.x,z:b.z,r:9,n:1,loai:'no',thu:(x,z)=>{T.no={x,z,t:w.t}}})
}
// ---------- TỜ TRÌNH: chỉ khi cần thứ của Tư lệnh ----------
function trinh(w,d,ganP,A,E,P,h){
  const T=d.trinh;if(T){T.t+=1;if(T.loai==='khongkich'&&!ganP.length&&T.t>3||T.loai==='danh'&&(w.diem[T.p].chu===d.phe||d.lenh.k==='danh')||T.t>45){d.trinh=null;return}if((d.phe===1||w.tuDong)&&T.t>=2)ky(w,d);return}
  if(w.t<(d.trinhLuc||6))return;const K0=w.kq[d.phe];const de=(o,cho)=>{d.trinh={id:++w.trinhSo,t:0,...o};d.trinhLuc=w.t+cho;w.sk.push({k:'trinh',d:d.id,phe:d.phe,x:d.xe.x,z:d.xe.z})}
  const cum=ganP.filter(e=>ganP.filter(f=>xa(e,f)<17).length>=4),yen=!w.dv.some(u=>u.phe===d.phe&&u.hp>0&&cum.length&&xa(u,tamCua(cum))<19)
  if(!K0.dot&&!K0.trinh&&w.t>K0.nghiT-12&&cum.length>=4&&E>A*.65&&yen){const q={...tamCua(cum),ten:'cụm quân cạnh '+P.ten},S=soanDot(w,K0,q);if(S.ok){de({loai:'khongkich',ten:'Xin không kích',lam:`${K0.tuong.ten} cho ${S.valk.length} Valkyrie ném bom cạnh ${P.ten}${S.dap.length?', Falcon dập phòng không trước':''}`,duoc:`Khoảng ${cum.length} mục tiêu đang dồn một chỗ`,gia:S.mat<.4?'Ít khả năng mất máy bay':`Có thể mất ${Math.max(1,Math.round(S.mat))} trên ${S.n} máy bay`,chac:S.mat<.4?'Chắc':'Liều',q},26);return}}
  if(h.thu&&E>A*2.2&&A<5&&w.diem.filter(p=>p.chu===d.phe).length>1){const q=w.diem.filter(p=>p.chu===d.phe&&p.id!==P.id).sort((a,b)=>xa(a,d.tam)-xa(b,d.tam))[0];if(q){de({loai:'rut',ten:'Xin rút quân',lam:`Bỏ ${P.ten}, lùi về ${q.ten}`,duoc:'Giữ được phần quân còn lại',gia:`Mất ${P.ten}`,chac:'Ngang ngửa',p:q.id},35);return}}
}
export function chonMuc(w,d){let b=null;const ban=w.sd.filter(q=>q.phe===d.phe&&q!==d);for(const p of w.diem){if(p.chu===d.phe)continue;const e=w.suc(w.doe(d.phe,40).filter(e=>xa(e,p)<45));let s=60+(p.chu>=0?6:12)-xa(d.tam||p,p)*.42-e*1.3+(p.id===2?8:0);if(ban.some(q=>q.lenh?.p===p.id&&q.lenh.k==='danh'||q.trinh?.loai==='danh'&&q.trinh.p===p.id))s-=34;if(!b||s>b.s)b={s,p}}return b}
export function tuLenh(w,phe){ // tổng chỉ huy máy (phe đỏ, hoặc phe xanh khi để máy đánh); với người chơi thì tướng gửi tờ trình
  const S=w.sd.filter(d=>d.phe===phe&&d.kh&&d.xe.hp>0),may=phe===1||w.tuDong
  S.sort((a,b)=>b.tuong.lieu-a.tuong.lieu)
  for(const d of S){const canh=d.lenh.k==='giu'?w.t-d.lenh.t:0;if(d.lenh.k!=='giu'||canh<(may?(phe?16:12):3)||w.t<(phe?22:2)||d.kh.pc||(d.A||0)<8||w.doe(phe,8).some(e=>xa(e,d.kh.P)<50))continue
    const mat=w.diem.find(p=>p.chu===phe&&w.doe(phe,8).filter(e=>xa(e,p)<34).length>3&&!S.some(q=>q.lenh.p===p.id));if(mat&&may){lenhGiu(w,d,mat.id);chi(w,d,`${mat.ten} đang bị đánh. Ta về cứu!`,7);continue}
    const m=chonMuc(w,d);if(!m||m.s<8)continue;if(may){if(S.some(q=>q!==d&&q.lenh.k==='danh')&&canh<(d.tuong.ten==='Bulwark'?75:50))continue;lenhDanh(w,d,m.p.id);continue}
    if(!d.trinh&&w.t>(d.trinhLuc||0)){const G=danhGia(w,d,m.p);d.trinh={id:++w.trinhSo,t:0,loai:'danh',ten:`Đánh ${m.p.ten}`,lam:`${KE[G.L[0].k]}: ${{gongkim:'một cánh ghìm, một cánh vòng sườn',muidui:'dồn xe tăng đâm thẳng',nghien:'pháo cày trước, quân theo sau',nhu:'giả thua, kéo địch vào bẫy',chinhdien:'một nửa bắn che, một nửa tiến'}[G.L[0].k]}`,duoc:`Thêm một điểm (cần 4 để thắng)`,gia:`Bỏ trống ${d.kh.P.ten}`,chac:G.ds.length?G.r>1.6?'Chắc':G.r>.9?'Ngang ngửa':'Liều':'Chưa rõ địch',p:m.p.id};d.trinhLuc=w.t+20;w.sk.push({k:'trinh',d:d.id,phe,x:d.xe.x,z:d.xe.z})}}
}
export function ky(w,d){const T=d.trinh;if(!T)return;d.trinh=null;if(T.loai==='danh')lenhDanh(w,d,T.p);else if(T.loai==='rut'){lenhGiu(w,d,T.p);for(const b of[d.T1,d.T2,d.BB])if(w.song(b).length)giao(w,b,{...b.viec,k:'lui'})}else{const K1=w.kq[d.phe],S=soanDot(w,K1,T.q);if(S.ok&&batDot(w,K1,S))chi(w,d,'Không quân nhận lời. Tránh xa mục tiêu!',6)}}
export function boTrinh(w,d){d.trinh=null;d.trinhLuc=w.t+25}
