// BỘ NÃO TRẬN BIỂN: tất định theo seed, 10 nhịp mỗi giây, chạy được bằng Node không cần hình.
// Từng tàu tự lái bằng cách THỬ TRƯỚC nhiều cách bẻ lái trong đầu rồi chọn cách ít nguy hiểm nhất. Lách ngư lôi, tránh đảo,
// tránh nhau, quay mạn để dồn pháo đều từ một phép chấm điểm đó, không có động tác dựng sẵn.
import {W,H,DAO,TRON,kep,gocN,xa,cd,huongToi,hat,trenDao,chan,toiBo,timDuong} from './bien-do.mjs'
import {NghiVan,lanNguoc} from './nghi-van.mjs'
import {nghiHam,nghiHoTong,chonMuc} from './do-doc.mjs'
import {moKhong,capKhong,phongHT} from './khong.mjs'
import {moLoc,buocLoc,gioLoc} from './loc.mjs'
import {moNgam,nghiNgam,sanNgam,lamNgam} from './tau-ngam.mjs'
import {moBai,buocBai} from './bai-thu.mjs'
import {luatHam,thapPhu} from './luat-ham.mjs'
export * from './bien-do.mjs'
export const DT=.1,NHIP=5.8,TAM={phao:300,phaoDao:390,nl:430,sonar:300,ngam:205}
export const LOAI={
  kt:{L:24,B:3.7,hp:170,toc:13.5,quay:.185,gia:2.6,ham:4.2,radar:275,ten:'Khu trục hạm'},
  sb:{L:54,B:11,hp:560,toc:8.8,quay:.075,gia:.85,ham:1.5,radar:320,ten:'Tàu sân bay'},
  tn:{L:17,B:2.4,hp:80,toc:8.6,quay:.21,gia:1.8,ham:2.8,radar:170,ten:'Tàu ngầm'},
}
// khung khu trục: 3 tháp pháo hạm, 2 bệ ngư lôi 3 ống, 3 bệ pháo phòng không, 1 giàn tên lửa. [x, z, hướng gốc, nửa cung bắn]
export const THAP=[[0,15.4,0,2.45],[0,10.4,0,2.35],[0,-16.6,Math.PI,2.4]],ONG=[[0,-3.6],[0,-7.6]],PK={kt:[[2.9,1.2],[-2.9,1.2],[0,-12.2]],sb:[[7,50],[-7,51],[11.5,9],[-18,14],[11.5,-37],[-12,-37]],tn:[]}
// KHUNG TÀU: mọi thứ riêng của từng lớp nằm ở đây, luật chơi chỉ đọc bảng này chứ không hỏi tên lớp.
// nong: số nòng từng tháp; nap: giây nạp một tháp; nhip: có thì tháp bắn nối nhau A, B, X cách chừng ấy giây; st: sức một viên theo tháp;
// vDan: tốc độ đạn trên mặt nước; pkS, pkR: sức và tầm một bệ phòng không; pkTL: hệ số sức và tầm khi bắn tên lửa; nhiet: [giây bắn liền tới lúc nòng quá nóng, giây chờ nguội]
export const KHUNG={
  kt:{ten:'Khu trục đa năng',thap:THAP,nong:[3,3,3],nap:5.2,ong:ONG,ongA:0,ongCung:.34,kho:2,pk:PK.kt,pkS:3.7,pkR:158,sam:8,vls:3},
  ph:{ten:'Khu trục pháo hạm',thap:[[0,14.6,0,2.4],[0,9.3,0,2.35],[0,-17.4,Math.PI,2.4]],nong:[3,1,2],nap:2.5,nhip:.85,st:[4.4,8.5,5.6],vDan:260,ong:[[0,-4.7]],ongA:Math.PI/2,ongCung:.72,kho:1,
    pk:[[2.45,-1.3],[-2.45,-1.3],[2.05,-12.3],[-2.05,-12.3]],pkS:5.4,pkR:132,pkTL:[1.15,128],nhiet:[2.6,2.2],sam:4,vls:0,khau:{decoy_pod:[[2.35,3.75,12.5,1.4,1.3,1.4],[-2.35,3.75,12.5,1.4,1.3,1.4],[1.55,2.65,-24.1,1.2,.8,1.3],[-1.55,2.65,-24.1,1.2,.8,1.3]]}},
  // Ba lớp dưới đây mới có luật trong BÃI THỬ (luat-ham.mjs), chưa vào trận. bia: lớp tàu làm bia trong bãi thử; moiTL, moiNL: số cụm mồi tên lửa, số lần thả mồi ngư lôi
  // Tàu tên lửa X-24. bay: [số quả rẻ bay trước dụ mồi, số quả rẻ đi kèm đợt nặng]; nang: số quả nặng
  // khau: chỗ gắn theo 5 loại (4 loại người dùng đặt tên, thêm gun_mount: hai pháo hạm mũi cũng là khâu lắp được); mỗi chỗ là một hộp [x, y, z, rộng, cao, dài]
  tl:{ten:'Tàu tên lửa X-24',bia:'tg',bay:[14,4],nang:4,vDan:260,thap:[[0,14.7,0,2.4],[0,6.75,0,2]],nong:[1,1],nap:3,ong:[],ongA:0,ongCung:.34,kho:0,pk:[[1.55,-7],[-1.55,-7]],pkS:5.4,pkR:132,sam:0,vls:0,
    khau:{gun_mount:[[0,4.4,14.9,2.5,2,3.2],[0,5.5,6.85,1.8,1.5,2.3]],vls_swarm:[[0,3.5,10.3,2.6,.8,5.6],[0,3.5,-16.3,6.5,.8,13.8]],heavy_bay:[[3.65,4.1,-5.75,1.9,1.7,1.5],[3.65,4.1,-7.45,1.9,1.7,1.5],[-3.65,4.1,-5.75,1.9,1.7,1.5],[-3.65,4.1,-7.45,1.9,1.7,1.5]],
      ciws_point:[[1.55,7.4,-7,2,2.4,2.2],[-1.55,7.4,-7,2,2.4,2.2]],decoy_pod:[[3.5,5.3,1.4,1.7,1.5,1.7],[-3.5,5.3,1.4,1.7,1.5,1.7],[2.3,3.6,-23.8,1.4,.9,1.5],[-2.3,3.6,-23.8,1.4,.9,1.5]]}},
  // Thiết giáp hạm. phu: từ tháp thứ mấy là tháp phụ (tự ngắm riêng); napT: giây nạp từng tháp; co: cỡ chớp lửa, nongR: cỡ vệt đạn. dai: nửa chiều dài thật (LOAI.kt là 24). pk có số thứ ba = 1: ụ pháo kép.
  // thap: ba tháp chính A, B, X rồi hai tháp phụ
  tg:{ten:'Thiết giáp hạm',bia:'kt',phu:3,nhip:1.3,napT:[7,7,7,3.2,3.2],st:[13,13,13,2,2],pkChia:16,dongLoat:1,lon:3,phang:.3,co:[1.6,1.6,1.6,.55,.55],nongR:[1,1,1,.5,.5],vDan:640,dai:38,thap:[[0,22.4,0,2.4],[0,14.4,0,2.3],[0,-26.8,Math.PI,2.4],[0,8.7,0,2],[0,-19.1,Math.PI,2]],nong:[3,3,3,2,2],nap:7,ong:[],ongA:0,ongCung:.34,kho:0,
    pk:[[3.35,-1.4],[-3.35,-1.4],[2.6,-11.5],[-2.6,-11.5],[3.1,-19.1],[-3.1,-19.1],[5.6,-1,1],[-5.6,-1,1],[5.4,-4.1,1],[-5.4,-4.1,1],[5.4,-9,1],[-5.4,-9,1],[2.75,-5.6,1],[-2.75,-5.6,1],[2.75,-7.9,1],[-2.75,-7.9,1],[4.05,5.2,1],[-4.05,5.2,1]],pkS:5.4,pkR:205,pkTL:[.62,140],nhiet:[5,1.8],sam:0,vls:0,
    khau:{decoy_pod:[[3.65,6,11.4,1.9,1.6,1.9],[-3.65,6,11.4,1.9,1.6,1.9],[1.75,4.35,-37.5,1.4,.9,1.5],[-1.75,4.35,-37.5,1.4,.9,1.5]],main_gun:[[0,5,22.4,5.8,2.2,6],[0,6.75,14.4,5.8,2.2,6],[0,5.05,-26.8,5.8,2.2,6]],gun_mount:[[0,8.15,8.7,2.8,1.5,2.9],[0,7.4,-19.1,2.8,1.5,2.9]],
      ciws_point:[[3.35,7.2,-1.4,2.2,2.2,2.2],[-3.35,7.2,-1.4,2.2,2.2,2.2],[2.6,7.2,-11.5,2.2,2.2,2.2],[-2.6,7.2,-11.5,2.2,2.2,2.2],[3.1,7.2,-19.1,2.2,2.2,2.2],[-3.1,7.2,-19.1,2.2,2.2,2.2]],
      flak_twin:[[5.6,-1,5.8],[5.4,-4.1,5.8],[5.4,-9,5.8],[2.75,-5.6,8.8],[2.75,-7.9,8.8],[4.05,5.2,6.4]].flatMap(([x,z,y])=>[[x,y,z,1.9,1.6,1.9],[-x,y,z,1.9,1.6,1.9]])}},
  // Phòng không hạm. an: đài vi ba giấu trong giếng, vẽ như một tháp nhưng CHƯA CÓ TÁC DỤNG; nhieu: vùng gây nhiễu [bán kính, xác suất một tên lửa mất định vị]; samN, samO: nhịp phóng và giàn phóng tên lửa phòng không
  pkh:{ten:'Phòng không hạm',bia:'kt',nang:4,nhieu:{R:240,p:.5},moiTL:4,moiNL:4,pkChia:16,samN:.3,samLoat:3,samDoi:3,samR:345,samO:'aa_hex',ngam:7.2,an:1,dai:29,thap:[[0,8,0,2.75]],nong:[1],nap:3.5,ong:[[3.8,-15.2],[-3.8,-15.2]],ongA:Math.PI/2,ongCung:.6,kho:2,
    pk:[[1.02,2.3],[-1.02,2.3],[1.75,-11.7],[-1.75,-11.7],[3.6,-9],[-3.6,-9],[2.55,12.6,1],[-2.55,12.6,1],[1.75,16.7,1],[-1.75,16.7,1],[.85,18.9,1],[-.85,18.9,1],[0,21.8,1],[1.75,-5.9,1],[-1.75,-5.9,1],[1.6,-19.2,1],[-1.6,-19.2,1],[1.5,-21.7,1],[-1.5,-21.7,1],[3.6,-12,1],[-3.6,-12,1],[3.6,-18.8,1],[-3.6,-18.8,1]],pkS:5.4,pkR:215,pkTL:[.8,150],nhiet:[6,1.6],sam:90,vls:0,
    khau:{radar_dome:[[0,17.2,-8,7.4,4.9,7.4]],aa_hex:[0,1,2,4,5].map(k=>[Math.sin(k*Math.PI/3)*3.15,7.7,8+Math.cos(k*Math.PI/3)*3.15,2.1,2.2,2.1]),jammer:[0,1,2,3,4,5].map(k=>[Math.sin(k*Math.PI/3)*1.3,11.5,-8+Math.cos(k*Math.PI/3)*1.3,1.05,1.25,1.05]),sonar:[[0,1.1,-29.2,2,1.8,2]],hpm:[[0,7.2,8,3,1.1,3]],heavy_bay:[[0,6.1,14.7,3.1,.7,3.1]],torpedo_bay:[[3.8,4.35,-15.2,2.8,1.3,3.2],[-3.8,4.35,-15.2,2.8,1.3,3.2]],
      ciws_point:[[1.02,2.3,7.9],[1.75,-11.7,7.8],[3.6,-9,5]].flatMap(([x,z,y])=>[[x,y,z,2.1,2.2,2.1],[-x,y,z,2.1,2.2,2.1]]),flak_twin:[[2.55,12.6,6.6],[1.75,16.7,6.6],[.85,18.9,6.6],[0,21.8,5.95],[1.75,-5.9,7.4],[1.6,-19.2,6.2],[1.5,-21.7,6.2],[3.6,-12,4.65],[3.6,-18.8,4.65]].flatMap(([x,z,y])=>x?[[x,y,z,1.7,1.5,1.7],[-x,y,z,1.7,1.5,1.7]]:[[x,y,z,1.7,1.5,1.7]]),
      decoy_pod:[[1.15,-2.3,7.1],[2.2,-16.6,4.8],[1.45,-27,4.6],[2.72,-25.1,3.95]].flatMap(([x,z,y],i)=>[1,-1].map(f=>i<2?[f*x,y,z,1.5,1.3,1.5]:[f*x,y,z,1.1,.8,1.3]))}},
  sb:{ten:'Tàu sân bay',thap:[],nong:[],ong:[],kho:2,pk:PK.sb,pkS:2.7,pkR:158,sam:0,vls:0},
  tn:{ten:'Tàu ngầm',thap:[],nong:[],ong:[],kho:2,pk:[],pkS:0,pkR:0,sam:0,vls:0},
}
// mắt máy bay: chiếc đi soi thì bật radar nhìn xa, chiếc canh trời nhìn vừa, chiếc đang đánh chỉ thấy trước mũi
const MAT={ts:270,soat:230,tuan:190}
const K3=[-.8,0,1],K2=[-.8,0,.95],K4=[.75,.5,.25,0],KV=[-.85,0,1]
export const NL={v:27,quay:.15,xa:600,do:112,st:50},tDan=d=>d/430+.05,tPhao=d=>d/175+.9 // pháo hạm bắn thẳng, là là mặt nước; pháo đảo bắn cầu vồng nên lâu hơn
const TENTAU=[['Đại Dương','Hải Âu','Cá Kiếm','Sao Biển','Sóng Thần','Gió Bấc','Mũi Lao','Bão Rơi','Cá Mập','Cá Đuối'],['Núi Lửa','Hổ Phách','Đá Ngầm','Răng Cưa','Sấm Rền','Than Hồng','Cát Lún','Mắt Bão','Bóng Đen','Lưỡi Câu']]
export const TUONG={
  Broadside:{ten:'Broadside',nep:'Kết đoàn',ta:'Giữ bốn tàu sát nhau thành một hàng, dồn mọi họng pháo vào một mục tiêu.',mau:'#8fb7d9',ua:{hang:1.4,kim:.8,phuc:.55,lo:.95},gian:62},
  Fathom:{ten:'Fathom',nep:'Phục kích',ta:'Nấp sau đảo, phóng ngư lôi khi chưa bị thấy, rồi đổi chỗ trước khi bị lần ra.',mau:'#5fc2b4',ua:{hang:.75,kim:1.3,phuc:1.7,lo:1.25},gian:88},
}
export class TranBien{
  constructor({seed=1,doi=['ph','kt','ph','kt'],bai=null,tuong=[['Kestrel','Broadside'],['Thunderclap','Fathom']]}={}){
    if(bai&&!doi.includes(bai))doi=[bai,'kt','kt','kt'];this.r=hat(seed*7919+13);this.t=0;this.tick=0;this.tau=[];this.phao=[];this.nl=[];this.dan=[];this.moi=[];this.khoi=[];this.sk=[];this.noiLuc={};this.biet=[new Map(),new Map()];this.don=[null,null];this.soVung=0;this.soLoat=0;this.thang=-1;this.tuDong=true;this.dem={};this.dieu=[0,0];this.sd=[]
    const dat=(f,x,z)=>f?{x:W-x,z:H-z}:{x,z}
    for(const f of[0,1]){const A=f?-Math.PI/2:Math.PI/2
      const d0={id:f*2,k:0,phe:f,tuong:tuong[f][0],loai:'sb'},d1={id:f*2+1,k:1,phe:f,tuong:TUONG[tuong[f][1]],loai:'kt'};this.sd.push(d0,d1)
      d0.tau=[this.themTau('sb',f,dat(f,96,560),A,0,d0),...[[196,498],[200,622],[52,470]].map((p,i)=>this.themTau('kt',f,dat(f,...p),A,i+1,d0))]
      d1.tau=[[262,214],[204,268],[204,164],[146,216]].map((p,i)=>this.themTau('kt',f,dat(f,...p),A,i+4,d1,bai&&f&&!i&&KHUNG[bai].bia||doi[i]));for(const d of[d0,d1]){d.co=d.tau[0];d.kh=null;d.trinh=null;d.lenh=null;d.nghiT=0;d.giai=null;d.nhip=2+f*.3+d.k*1.1;d.muc=null}
      for(const D of DAO)if(D.phe===f){const G={id:'p'+D.id,phe:f,dao:D,cho:this.choPhao(D),giai:null,nhip:3+D.id*.4,us:[],muc:null};for(let i=0;i<2;i++){const c=G.cho[(i*5+(f?6:0))%G.cho.length],g={id:'g'+this.phao.length,phe:f,loai:'phao',G,i,x:c.x,z:c.z,o:G.cho.indexOf(c),a:A,ta:A,nang:.3,hp:60,v:0,nap:2+i,ban:0,luc:-99,ten:'Pháo '+D.ten};g.px=g.x;g.pz=g.z;g.pa=g.a;g.pta=g.ta;G.us.push(g);this.phao.push(g)}(this.tran||=[]).push(G)}}
    this.nghi=[new NghiVan(this,0),new NghiVan(this,1)];moKhong(this,tuong);moNgam(this,dat);moLoc(this);if(bai)moBai(this,bai)
  }
  themTau(loai,phe,p,a,i,sd,lop=loai){const L=LOAI[loai],K=KHUNG[lop],s={lop,K,id:this.tau.length,loai,phe,sd,ten:TENTAU[phe][i],x:p.x,z:p.z,px:p.x,pz:p.z,a,pa:a,v:L.toc*.5,lai:0,ga:.7,hp:L.hp,may:1,banh:1,ngh:0,png:0,chay:0,nuoc:0,chim:0,muc:null,duong:null,mt:null,yeu:{},moi:K.moiNL||(loai==='kt'?2:3),sam:K.sam,vls:K.vls,vlsT:0,lan:loai==='tn',sau:loai==='tn'?1:0,samT:0,khoi:2,neT:-9,cl:[0,0,0],
    thap:K.thap.map(t=>({a:t[2],pa:t[2],hong:0,nap:1+this.r()})),ong:K.ong.map((_,k)=>({a:K.ongA,pa:K.ongA,dan:3,nap:0,k})),kho:K.kho,pk:K.pk.map(()=>({a:0,muc:null,nong:0,qua:0}))};this.tau.push(s);return s}
  // các bệ bắn quanh một đảo pháo: sát mép trong, đứng được, cách nhau đều
  choPhao(D){const L=[];for(let k=0;k<12;k++){const a=k*Math.PI/6;for(let r=D.R+4;r>6;r-=2){const x=D.x+Math.sin(a)*r,z=D.z+Math.cos(a)*r;if(toiBo(x,z)<-9.5){L.push({x,z,a});break}}}return L}
  tu(a,b){return a+this.r()*(b-a)}
  song(d){return d.tau.filter(s=>s.hp>0)}
  gan(f,p){let b=null,m=1e9;for(const s of this.tau)if(s.phe===f&&s.hp>0){const d=xa(s,p);if(d<m)m=d,b=s}return b}
  noi(s,c,uu=3,cach=7){if(!s)return;const k=s.phe+c;if(this.t<(this.noiLuc[k]??-99)+cach)return;this.noiLuc[k]=this.t;this.sk.push({k:'noi',id:s.id,phe:s.phe,c,uu,x:s.x,z:s.z})}
  chi(d,c,uu=5,x,z){this.sk.push({k:'tuong',d:d.id,phe:d.phe,ten:d.tuong.ten??d.tuong,c,uu,x:x??d.co.x,z:z??d.co.z})}
  // ---------- mắt và tai ----------
  camBien(f){if(this._cb?.t===this.tick)return this._cb[f];const o={t:this.tick};for(const q of[0,1])o[q]=[...this.tau.filter(s=>s.phe===q&&s.hp>0).map(s=>({x:s.x,z:s.z,R:LOAI[s.loai].radar})),...this.phao.filter(g=>g.phe===q&&g.hp>0).map(g=>({x:g.x,z:g.z,R:290,D:g.G.dao})),...this.mb.filter(m=>m.phe===q&&m.tt==='bay'&&m.y>12).map(m=>({x:m.x,z:m.z,R:MAT[m.viec?.k]??105,bay:1}))];this._cb=o;return o[f]}
  quet(f,x,z){for(const c of this.camBien(f)){const dx=x-c.x,dz=z-c.z;if(dx*dx+dz*dz>c.R*c.R)continue;if(c.bay)return true;const v=chan(c.x,c.z,x,z,.72);if(!v||v.d===c.D)return true}return false}
  thay(f,e){if(e.loai==='phao')return this.t-e.luc<9&&this.quet2(f,e,520)||this.quet2(f,e,165)||this.mb.some(m=>m.phe===f&&m.tt==='bay'&&xa(m,e)<115);if(e.lan)return this.ngheNgam(f,e);return this.quet(f,e.x,e.z)||this.t-(e.chopL??-9)<1.5&&this.quet2(f,e,470)}
  // sonar khu trục nghe được mọi thứ DI CHUYỂN dưới nước, đảo che thì điếc; tàu ngầm nằm im thì không ai nghe. Vừa phóng ngư lôi thì lộ
  ngheNgam(f,e){const lo=this.t<(e.loT||0);if(!lo&&Math.abs(e.v)<1.3)return false;return this.tau.some(s=>s.phe===f&&s.hp>0&&s.loai==='kt'&&xa(s,e)<(lo?340:TAM.ngam)&&!chan(s.x,s.z,e.x,e.z,.95))}
  quet2(f,e,R){return this.tau.some(s=>s.phe===f&&s.hp>0&&!s.lan&&xa(s,e)<R&&!TRON.some(v=>v.d!==e.G?.dao&&this._cat(s,e,v)))}
  _cat(a,b,v){const dx=b.x-a.x,dz=b.z-a.z,t=kep(((v.x-a.x)*dx+(v.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return cd(a.x+dx*t-v.x,a.z+dz*t-v.z)<v.r*.72}
  doe(f,tuoi=2,loai){const L=[];for(const c of this.biet[f].values())if(this.t-c.t<=tuoi&&(!loai||(loai==='tau'?c.loai!=='phao'&&!c.e.lan:c.loai===loai)))L.push(c);return L}
  nhin(){for(const f of[0,1]){const B=this.biet[f];for(const e of[...this.tau,...this.phao]){if(e.phe===f)continue;if(e.hp<=0){B.delete(e.id);continue}const cu=B.get(e.id);if(this.thay(f,e)){if(!cu||this.t-cu.t>12){const g=this.gan(f,e);if(g&&e.loai!=='phao')this.noi(g,e.loai==='sb'?`Thấy tàu sân bay ${e.ten}!`:e.lan?`Sonar bắt được tàu ngầm, ${huongChu(g,e)}!`:`Tàu địch, ${huongChu(g,e)}!`,e.loai==='sb'||e.lan?6:4,9);if(e.lan&&g)this.sk.push({k:'nghengam',phe:f,id:g.id,x:e.x,z:e.z});this.sk.push({k:'lo',phe:f,id:e.id,x:e.x,z:e.z})}
        B.set(e.id,{id:e.id,e,x:e.x,z:e.z,a:e.a,v:e.v,t:this.t,loai:e.loai,hp:e.hp})}
      else if(cu&&!cu.mat&&this.t-cu.t>2&&e.loai!=='phao'){cu.mat=1;if(!e.lan)this.nghi[f].gieo(cu.x+Math.sin(cu.a)*cu.v*3,cu.z+Math.cos(cu.a)*cu.v*3,34,1);this.nghi[f].matDau(cu)}}}}
  sonar(){for(const t of this.nl){if(t.t<0||t.bay>0)continue;if(t.nghe&&this.tick%5)continue;const f=1-t.phe,s=this.tau.find(s=>s.phe===f&&s.hp>0&&(s.loai==='kt'&&xa(s,t)<TAM.sonar||s.loai==='tn'&&xa(s,t)<170)&&!chan(s.x,s.z,t.x,t.z,.95));if(!s){if(this.t-(t.ngheL||0)>2.5)t.nghe=false;continue}t.ngheL=this.t
      if(!t.nghe){t.nghe=true;if(t.a0===undefined){t.a0=t.a;t.nhieu=this.tu(-.008,.008)}const N=this.nl.filter(q=>q.loat===t.loat).length,moi=!this.nghi[f].vung.some(v=>v.loat===t.loat)&&!t.bao;for(const q of this.nl)if(q.loat===t.loat)q.bao=1;if(moi){this.sk.push({k:'nghe',id:s.id,phe:f,x:t.x,z:t.z,loat:t.loat});this.noi(s,`Ngư lôi! ${N>1?(N===2?'Hai':N===3?'Ba':N===6?'Sáu':'Nhiều')+' vệt, ':''}${huongChu(s,t)}!`,6,4)}lanNguoc(this,f,t.loat)}}}
  // ---------- lái tàu ----------
  tien(q,L,lai,ga,dt){q.lai+=kep(lai-q.lai,-1.5*dt,1.5*dt);const vm=L.toc*ga*(ga<0?.62:1)*(1-.26*Math.abs(q.lai))*q.may;q.v+=kep(vm-q.v,-(q.v>0?L.ham:L.gia)*dt,(q.v<0?L.ham:L.gia)*dt);q.a+=q.lai*L.quay*kep(q.v/(L.toc*.62),-.6,1)*dt;q.x+=Math.sin(q.a)*q.v*dt;q.z+=Math.cos(q.a)*q.v*dt}
  diDen(s,x,z,gia){x=kep(x,28,W-28);z=kep(z,28,H-28);const cu=s.mt;if(cu&&cd(cu.x-x,cu.z-z)<18&&s.duong&&this.t-s.duongT<9){cu.x=x;cu.z=z;if(s.duong.length===1)s.duong[0]={x,z};return}s.mt={x,z};s.duong=timDuong(s,s.mt,s.loai==='sb'?44:25,gia);s.duongT=this.t}
  doaNL(s){const L=[];for(const t of this.nl)if(t.phe!==s.phe&&t.nghe&&!t.lac&&t.id!==s.chanD){const d=xa(t,s);if(d<330&&(d<70||Math.cos(huongToi(t,s)-t.a)>.55))L.push(t)}return L.sort((a,b)=>xa(a,s)-xa(b,s)).slice(0,6)}
  chonLai(s){
    const L=LOAI[s.loai],D=this.doaNL(s),doa=D.length>0,bom=s.bomDoa&&s.bomDoa.t>this.t?s.bomDoa:null,cang=doa||bom,Tk=cang?13:9.6,dt=cang?.65:.8,n=Math.round(Tk/dt),Y=s.yeu||{}
    while(s.duong?.length>1&&xa(s,s.duong[0])<(s.loai==='sb'?80:44))s.duong.shift();const m=s.duong?.[0]||null,cuoi=s.duong?.length===1,dm=m?xa(s,m):0,dich=Y.dich!=null?this.tau[Y.dich]:s.K.nhip&&typeof s.muc==='number'?this.tau[s.muc]:null,man=s.K.nhip&&dich?Math.max(Y.man||0,55):Y.man
    const gm=m?Math.abs(gocN(huongToi(s,m)-s.a)):0,lui=m&&(Y.lui||cuoi&&!Y.luot&&gm>2.15&&dm<100); // chỗ cần tới nằm ngay sau lái thì lùi, không vòng
    let ga0=m?(Y.ga??1)*(cuoi&&!Y.luot?dm<(s.loai==='sb'?40:20)?0:kep(dm/(s.loai==='sb'?90:42),.22,1):1):0;if(lui)ga0*=-1;const R=TRON.filter(v=>cd(v.x-s.x,v.z-s.z)<v.r+L.toc*Tk+L.L+26),B=this.tau.filter(o=>o!==s&&(o.hp>0||this.t-o.chim<9)&&xa(o,s)<L.L+LOAI[o.loai].L+110&&!!o.lan===!!s.lan).map(o=>({x:o.x,z:o.z,vx:Math.sin(o.a)*o.v,vz:Math.cos(o.a)*o.v,s:Math.sin(o.a),c:Math.cos(o.a),L:LOAI[o.loai].L,B:LOAI[o.loai].B,kc:o.loai==='sb'||s.loai==='sb'}))
    const CL=[];if(cang)for(const r1 of[-1,-.45,0,.45,1])for(const r2 of r1===0?[0,1,-1]:[r1,0,-Math.sign(r1)])for(const g of doa&&(r1===0||r2===r1)?[1,0]:[1])CL.push([r1,r2,g]);if(cang)for(const r of[-1,0,1])CL.push([r,r,-1]);else for(const r of[-1,-.55,-.22,0,.22,.55,1])CL.push([r,Math.abs(r)>.5?r*.35:r*.5,ga0]);CL.sort((p,q)=>Math.abs(p[0]-s.cl[0])+Math.abs(p[1]-s.cl[1])*.5-Math.abs(q[0]-s.cl[0])-Math.abs(q[1]-s.cl[1])*.5)
    // vướng thì lùi, và đã lùi thì lùi tới khi đường tiến thật sự thoáng, không nhấp nhổm
    const G=this.loc,vuong=!cang&&!lui&&((s.ketT||0)>1.5||s.vuongDen>this.t);if(vuong)for(const r of[-1,0,1])CL.push([r,r,-.8]);let b=null,bT=null
    for(const[r1,r2,g]of CL){const q={x:s.x,z:s.z,a:s.a,v:s.v,lai:s.lai,may:s.may};let J=vuong&&g>=0&&s.cl[2]<0?70:0,can=1e9;const T=D.map(t=>({x:t.x,z:t.z,a:t.a,m:1e9,con:NL.xa-t.run,tm:0}))
      for(let i=1;i<=n&&!(b&&J>b.J);i++){this.tien(q,L,s.banh<1?s.lai:i*dt<(cang?3.6:4)?r1:r2,g,dt);if(G.length){const F=gioLoc(this,q.x,q.z,i*dt);if(F.k>0){const h=s.lan?.3:s.loai==='sb'?.4:1;q.x+=F.x*h*dt;q.z+=F.z*h*dt;q.a+=F.k*F.k*.22*h*dt;J+=F.k*F.k*F.k*120*h*dt}}q.x=kep(q.x,12,W-12);q.z=kep(q.z,12,H-12);const S=Math.sin(q.a),C=Math.cos(q.a)
        for(const v of R){const vx=q.x-v.x,vz=q.z-v.z,vr=v.r+L.L+L.B+21;if(vx*vx+vz*vz>vr*vr)continue;let c=1e9;for(const k of K3)c=Math.min(c,cd(q.x+S*L.L*k-v.x,q.z+C*L.L*k-v.z)-v.r-L.B);if(i<7)can=Math.min(can,c);if(c<2)J+=5200*(1-i/n*.6);else if(c<20)J+=(20-c)*(20-c)*.32}
        const mep=Math.min(q.x,q.z,W-q.x,H-q.z);if(mep<30)J+=(30-mep)*26
        for(const o of B){const X=o.x+o.vx*i*dt,Z=o.z+o.vz*i*dt,ox=q.x-X,oz=q.z-Z,or=L.L+o.L+L.B+o.B+27;if(ox*ox+oz*oz>or*or)continue;let c=1e9;for(const k of K2)for(const h of K2)c=Math.min(c,cd(q.x+S*L.L*k-X-o.s*o.L*h,q.z+C*L.L*k-Z-o.c*o.L*h));c-=L.B+o.B;if(i<5)can=Math.min(can,c+3);if(c<3)J+=2600*(1-i/n*.7);else if(c<(o.kc?26:15))J+=((o.kc?26:15)-c)**2*.7}
        for(const t of T){if(t.con<=0)continue;t.con-=NL.v*dt;const ex=q.x-t.x,ez=q.z-t.z,d=cd(ex,ez),g=gocN(Math.atan2(ex,ez)-t.a);if(d<NL.do&&Math.abs(g)<.62)t.a+=kep(g,-NL.quay*dt,NL.quay*dt);t.x+=Math.sin(t.a)*NL.v*dt;t.z+=Math.cos(t.a)*NL.v*dt
          if(d<L.L+50)for(const lui of K4){const tx=t.x-Math.sin(t.a)*NL.v*dt*lui,tz=t.z-Math.cos(t.a)*NL.v*dt*lui,x=tx-q.x,z=tz-q.z,l=kep(x*S+z*C,-L.L,L.L),h=cd(x-S*l,z-C*l)-L.B;if(h<t.m){t.m=h;t.tm=i*dt}}if(t.m<2)t.con=0}
        if(bom&&Math.abs(this.t+i*dt-bom.luc)<dt*.6){const x=q.x-bom.x,z=q.z-bom.z,l=Math.abs(-x*bom.hz+z*bom.hx);J+=520*Math.exp(-l/12)}
      }
      if(b&&J>b.J)continue;for(const t of T)J+=t.m<2.5?2400-t.tm*40:420*Math.exp(-(t.m-2.5)/9)
      if(g<0&&!lui&&s.cl[2]>=0)J+=cang?10:26;if(m){const g=Math.abs(gocN(Math.atan2(m.x-q.x,m.z-q.z)-q.a+(lui?Math.PI:0))),dd=cd(m.x-q.x,m.z-q.z);J+=(cuoi&&dm<46?.25:1)*(g*34+(dd-dm)*.5)}
      if(dich&&man){const g=Math.abs(gocN(Math.atan2(dich.x-q.x,dich.z-q.z)-q.a)),nT=(g<2.4?2:0)+(g>.78?1:0);J+=(3-nT)*man}
      J+=Math.abs(r1-s.cl[0])*(cang?6:4)+Math.abs(r1)*2;if(g>=0&&(!bT||J<bT.J))bT={J,can};if(!b||J<b.J)b={J,r1,r2,g,T}}
    const lui0=s.cl[2]<0;s.cl=[b.r1,b.r2,b.g];s.clT=this.t;if(!cang&&!lui&&bT){if(vuong&&lui0&&bT.can>17&&this.t-s.luiT>2.5){s.vuongDen=0;s.nghiLui=this.t+10}else if(bT.can<6&&m&&ga0>0&&!(s.vuongDen>this.t)&&this.t>(s.nghiLui||0))s.vuongDen=this.t+9}if(b.g<0&&!lui0)s.luiT=this.t;if(b.g<0&&!lui0&&!lui&&!doa&&!s.lan)this.noi(s,'Vướng rồi, lùi hết máy!',3,14);s.thu=doa?CL.filter(c=>c[2]!==0&&(c[0]!==b.r1||c[1]!==b.r2)):null; // để phần vẽ cho thấy những đường đã cân nhắc
    s.ga=b.g;s.sapTrung=b.T.filter(t=>t.m<2.5).length
    if(doa){const gan=xa(D[0],s);if(this.t-s.neT>9){s.neT=this.t;const mt=b.r1>0?'trái':'phải';this.noi(s,b.g<0?'Lùi hết máy! Cho ngư lôi lướt qua trước mũi!':b.g===0?'Dừng máy! Cho ngư lôi lướt qua trước mũi!':Math.abs(b.r1)<.2?'Giữ lái, để ngư lôi lướt qua hai bên!':`Hết lái sang ${mt}, lách ngư lôi!`,5,3);this.sk.push({k:'lach',id:s.id,phe:s.phe,x:s.x,z:s.z})}s.neL=this.t
      if(s.sapTrung&&gan<120)this.thaMoi(s,D)}
  }
  thaMoi(s,D){const L=LOAI[s.loai];if(s.moi>0&&this.t>(s.moiT||0)){s.moi--;s.moiT=this.t+5;const xa_=L.L+(this.bai?34:8);this.moi.push({x:s.x-Math.sin(s.a)*xa_,z:s.z-Math.cos(s.a)*xa_,phe:s.phe,het:this.t+9});this.sk.push({k:'moi',id:s.id,phe:s.phe,x:s.x,z:s.z});this.noi(s,'Không lách kịp, thả mồi nhử!',5,4);for(const t of D)if(!t.lac&&xa(t,s)<150&&this.r()<.52)t.lac=this.moi[this.moi.length-1]}}
  // ---------- pháo hạm ----------
  loiGiai(d,muc,xaD){let g=d.giai;if(!g||g.id!==muc)g=d.giai={id:muc,n:0,dx:this.tu(-1,1),dn:(this.r()<.5?-1:1)*this.tu(.6,1),k:1,cho:0};return g}
  diemBan(c,tu,T){const a=c.a,v=c.v||0,tre=this.t-c.t;return{x:c.x+Math.sin(a)*v*(T+tre),z:c.z+Math.cos(a)*v*(T+tre)}}
  // giờ rơi chung: cả đội bắn lệch nhau để đạn chạm đích cùng một nhịp
  giaBan(d,s,T){let X=d.nhip;while(X-this.t<T-.12)X+=NHIP;if(this.t>d.nhip)d.nhip+=NHIP;return X}
  // đạn pháo hạm bay là là: đảo chắn giữa đường thì không bắn được (trận địa pháo nằm ngay trên đảo thì đảo đó không tính)
  thongNgam(s,P,c){const v=chan(s.x,s.z,P.x,P.z,.94);return !v||!!c&&v.d===c.e?.G?.dao}
  banTau(s){
    const K=s.K,THAP=K.thap,tDan_=K.vDan?d=>d/K.vDan+.05:tDan,d=s.sd,B=this.biet[s.phe],c=s.muc!=null?B.get(s.muc):null,tuoi=c?this.t-c.t:99,vu=!c||tuoi>7?s.vung:null;for(const t of s.thap){t.pa=t.a;t.nap-=DT}for(const o of s.ong){o.pa=o.a;if(o.dan<=0&&s.kho>0&&(o.nap-=DT)<=0){o.dan=3;s.kho--;}}
    let P=null,T=0;if(c&&tuoi<=7){T=tDan_(xa(s,c));P=this.diemBan(c,s,T);T=tDan_(xa(s,P))}else if(vu){T=tDan_(xa(s,vu));P=vu}
    const xo=[];if(P)s.thap.forEach((t,i)=>{if(t.hong||i>=K.phu)return;const g=gocN(huongToi(s,P)-s.a),lech=gocN(g-THAP[i][2]);const trong=Math.abs(lech)<THAP[i][3],muon=trong?g:gocN(THAP[i][2]+Math.sign(lech)*THAP[i][3]),hien=gocN(t.a-THAP[i][2]),dich=gocN(muon-THAP[i][2]);t.a=gocN(THAP[i][2]+hien+kep(dich-hien,-.85*DT,.85*DT));if(trong&&Math.abs(gocN(t.a-g))<.05)xo.push(i)});else s.thap.forEach((t,i)=>{if(!t.hong&&!(i>=K.phu))t.a=gocN(t.a+kep(gocN(THAP[i][2]-t.a),-.4*DT,.4*DT))})
    if(K.an)return;if(K.phu)thapPhu(this,s,P);if(!P||!xo.length||xa(s,P)>TAM.phao+(vu?26:14)||s.gioK>.6||!this.thongNgam(s,P,c))return;const tamX=xa(s,P)
    if(c&&tuoi<=7){const g=this.loiGiai(d,s.muc,tamX),dauTien=g.n===0,noi=K.nhip&&!dauTien;if(dauTien&&(g.cho>this.t||g.nguoi!=null&&g.nguoi!==s.id&&this.tau[g.nguoi].hp>0&&this.t-g.luc<6))return
      const X=dauTien||s.loBan||noi?this.t:this.giaBan(d,s,T);if(!dauTien&&!s.loBan&&!noi&&(X-this.t>T+.06||s.nhipDa===X))return;const sg=noi?this.luotBan(s,xo):xo.filter(i=>s.thap[i].nap<=0);if(!sg.length)return;s.nhipDa=X
      const sx=Math.sin(huongToi(s,P)),sz=Math.cos(huongToi(s,P)),ln=g.dn*tamX*.1*g.k,lx=g.dx*tamX*.045*g.k,che=this.khoi.some(k=>cd(k.x-P.x,k.z-P.z)<k.R+10)?1.9:1+(s.gioK||0)*2
      if(dauTien){g.nguoi=s.id;g.luc=this.t;g.cho=this.t+T+.5;this.noi(s,'Bắn thử, chỉnh tầm!',2,14)}
      this.loatDan(s,dauTien?sg.slice(0,1):sg,P.x+sx*ln+sz*lx,P.z+sz*ln-sx*lx,T,(3+tamX*.014)*che,4.7);if(!K.nhip||!s.gLoat)s.gLoat={g,luc:this.t+T,k:g.k,muc:s.muc}}
    else{if(vu.dem>46)return;const sg=xo.filter(i=>s.thap[i].nap<=0);if(sg.length<xo.length||this.t<(s.moT||0))return;s.moT=this.t+NHIP;const k=vu.dem++,r=vu.R*Math.sqrt((k%17+.5)/17),q=k*2.4;let x=vu.x+Math.sin(q)*r,z=vu.z+Math.cos(q)*r;if(trenDao(x,z,2)){x=vu.x+Math.sin(q+1.6)*r*.7;z=vu.z+Math.cos(q+1.6)*r*.7}if(!k)this.noi(s,'Dội vào vùng nghi vấn!',4,6);this.loatDan(s,sg,x,z,T,13,5)}
  }
  // bắn nối: A, B, X rồi lặp lại, nên lúc nào cũng có đạn đang bay. Vừa quay được mạn (cả ba tháp cùng thấy mục tiêu) thì mở bằng một loạt đồng thời,
  // rồi cứ bốn vòng lại dồn một loạt như vậy.
  luotBan(s,xo){
    const K=s.K,san=xo.filter(i=>s.thap[i].nap<=0),n=K.phu||K.thap.length,du=xo.length===n;if(du)s.duL=this.t;else if(this.t-(s.duL??-9)>3)s.daDon=0
    if(du&&(!s.daDon||s.vong>=4)){if(san.length<xo.length)return[];s.daDon=1;s.vong=0;s.luot=0;s.phatT=this.t+K.nhip*1.5;this.dem.donMan=(this.dem.donMan||0)+1;this.noi(s,'Đủ ba tháp, cả mạn cùng bắn!',4,16);return san}
    if(this.t<(s.phatT||0))return[];for(let k=0;k<n;k++){const i=((s.luot||0)+k)%n;if(!san.includes(i))continue;if(i<=(s.truoc_??9))s.vong=(s.vong||0)+1;s.truoc_=i;s.luot=i+1;s.phatT=this.t+K.nhip;return[i]}return[]}
  // ba nòng nhả lần lượt, tháp này nối tháp kia. Bắn thẳng nên đạn tản dọc theo đường bắn nhiều hơn tản ngang
  loatDan(s,sg,x,z,T,lech,st){const K=s.K;s.chopL=this.t;s.soLoatB=(s.soLoatB||0)+1;const L=[],g=huongToi(s,{x,z}),hx=Math.sin(g),hz=Math.cos(g);sg.forEach((i,j)=>{s.thap[i].nap=K.napT?K.napT[i]:K.nap;const D=[];for(let k=0;k<K.nong[i];k++){const a=this.r()*6.283,r=Math.sqrt(-2*Math.log(1-this.r()*.95))*lech*.62,d=Math.sin(a)*r*1.5,n=Math.cos(a)*r*.75,X=x+hx*d+hz*n,Z=z+hz*d-hx*n,tre=K.dongLoat?0:K.nhip?j*.03+k*.06:j*.17+k*.055;this.dan.push({x:X,z:Z,hx,hz,luc:this.t+T+tre,tu:s.id,phe:s.phe,st:K.st?K.st[i]:st,lon:i<K.lon});D.push([X,Z,T,tre])}L.push([i,D])});this.sk.push({k:'bp',id:s.id,phe:s.phe,L,x,z,mo:s.muc==null,du:K.nhip&&sg.length===3?1:0})}
  roiDan(){this.dan=this.dan.filter(p=>{if(this.t<p.luc)return true;let e=null;for(const lui of p.hx===undefined?[0]:[0,6,12]){const q={x:p.x-(p.hx||0)*lui,z:p.z-(p.hz||0)*lui};e=this.tau.find(e=>e.phe!==p.phe&&e.hp>0&&!e.lan&&this.trongTau(e,q,1.1));if(e){p.x=q.x;p.z=q.z;break}} // đạn bay thấp: hơi quá tầm vẫn xuyên vào thân tàu trên đường bay
      if(e){this.trungTau(e,p.st*this.tu(.8,1.2),p,'phao',p.tu);this.dem.trung=(this.dem.trung||0)+1;const f=p.phe;this.biet[f].set(e.id,{id:e.id,e,x:e.x,z:e.z,a:e.a,v:e.v,t:this.t,loai:e.loai,hp:e.hp});return false}
      if(trenDao(p.x,p.z,-1)){this.sk.push({k:'nodat',x:p.x,z:p.z,to:0});for(const g of this.phao)if(g.phe!==p.phe&&g.hp>0&&xa(g,p)<14){g.biPhao=this.t;if(xa(g,p)<7.5)this.trungPhao(g,24)}return false}
      const n=this.tau.find(e=>e.phe!==p.phe&&e.hp>0&&!e.lan&&this.trongTau(e,p,7));if(n){n.hp=Math.max(1,n.hp-.6);n.suytL=this.t}for(const t of this.nl)if(t.phe!==p.phe&&xa(t,p)<6)t.hp-=2;this.sk.push({k:'cot',x:p.x,z:p.z,to:1,hx:p.hx,hz:p.hz,lon:p.lon});return false})
    for(const s of this.tau){const q=s.gLoat;if(q&&this.t>=q.luc){s.gLoat=null;if(q.g===s.sd.giai&&this.biet[s.phe].get(q.muc)&&this.t-this.biet[s.phe].get(q.muc).t<1.5){q.g.n++;q.g.k=Math.max(.12,Math.min(q.g.k,q.k*.42));if(q.g.n===1){q.g.cho=0;this.noi(s,'Đã chỉnh! Cả đội, bắn hiệu lực!',3,12)}}else if(q.g.n===0)q.g.cho=0}}}
  trongTau(s,p,them=0){const L=LOAI[s.loai],x=p.x-s.x,z=p.z-s.z,S=Math.sin(s.a),C=Math.cos(s.a),l=x*S+z*C,n=x*C-z*S;return Math.abs(l)<L.L+them*.6&&Math.abs(n)<(L.B+them)*(l>L.L*.55?kep((L.L-l)/(L.L*.45)+.2,.2,1):1)}
  trungTau(s,st,p,cach,tu){
    if(s.hp<=0)return;const L=LOAI[s.loai],x=p.x-s.x,z=p.z-s.z,l=x*Math.sin(s.a)+z*Math.cos(s.a),n=x*Math.cos(s.a)-z*Math.sin(s.a);s.hp-=st;s.trungL=this.t;const to=cach==='nl'?3:cach==='bom'?2:cach==='tl'||p.lon?2:1;this.sk.push({k:'trung',id:s.id,phe:s.phe,x:p.x,z:p.z,l,n,to,cach,hx:p.hx,hz:p.hz});this.dem['st_'+cach]=(this.dem['st_'+cach]||0)+st
    if(s.loai==='kt'){s.thap.forEach((t,i)=>{if(!t.hong&&Math.abs(s.K.thap[i][1]-l)<5.5&&this.r()<st*.022){t.hong=1;this.sk.push({k:'hongthap',id:s.id,i});this.noi(s,`Tháp pháo ${i<2?'mũi':'đuôi'} hỏng rồi!`,3,5)}});if(l<-15&&this.r()<st*.012&&s.banh===1){s.banh=.5;s.banhT=this.t+7;this.noi(s,'Kẹt bánh lái!',5,6)}}
    else for(const m of this.mb)if(m.sb===s.id&&['dau','nap','nang','cho'].includes(m.tt)&&cd(m.lx-n,m.lz-l)<(to>1?11:6)&&this.r()<.6){m.tt='mat';this.sk.push({k:'chaybay',id:s.id,l:m.lz,n:m.lx,x:m.x,z:m.z});this.dem.matBoong=(this.dem.matBoong||0)+1}
    if(this.r()<st*.03)s.chay=Math.min(3,s.chay+1);if(cach==='nl'){s.nuoc+=st/L.hp;s.ngh+=(n>0?1:-1)*.1;s.may=Math.max(.35,s.may*(s.loai==='sb'?.9:.62));s.v*=.7}else if(st>14)s.may=Math.max(.45,s.may*.9)
    const nua=L.hp*.45;if(!this.bai&&s.hp<nua&&s.hp+st>=nua&&s.hp>0&&s.loai!=='tn')this.noi(s,s.loai==='sb'?'Boong cháy lớn! Dập lửa!':'Trúng nặng, thả khói lui ra!',5,9)
    if(s.hp<=0){s.hp=0;s.chim=this.t;s.cachChim=cach==='nl'?'dut':this.r()<.55?'no':'lat';s.nghC=(n>0?1:-1);const q=this.tau[tu];if(q)q.haL=this.t;this.sk.push({k:'chim',id:s.id,phe:s.phe,x:s.x,z:s.z,cach:s.cachChim});this.dem.chim=(this.dem.chim||0)+1;if(s.sd.co===s){const m=this.song(s.sd)[0];if(m&&s.loai!=='tn'){s.sd.co=m;this.noi(m,'Kỳ hạm chìm. Tàu tôi nhận chỉ huy!',6,3)}}}
  }
  trungPhao(g,st){if(g.hp<=0)return;g.hp-=st;if(g.hp<=0){g.hp=0;g.chetL=this.t;this.sk.push({k:'nophao',id:g.id,phe:g.phe,x:g.x,z:g.z})}}
  // ---------- ngư lôi ----------
  phongNL(s,o,P){const ONG=s.K.ong,goc=huongToi({x:s.x+Math.sin(s.a)*ONG[o.k][1],z:s.z+Math.cos(s.a)*ONG[o.k][1]},P),lo=++this.soLoat;for(let i=0;i<3;i++){const a=goc+(i-1)*.085;this.nl.push({id:lo*10+i,loat:lo,phe:s.phe,tu:s.id,x:s.x+Math.sin(s.a)*ONG[o.k][1]+Math.sin(goc)*6+Math.cos(goc)*(i-1)*1.6,z:s.z+Math.cos(s.a)*ONG[o.k][1]+Math.cos(goc)*6-Math.sin(goc)*(i-1)*1.6,a,t:-i*.3,bay:.9,run:0,muc:null,lac:null,nghe:false,hp:2.6})}for(const q of this.nl)if(q.loat===lo){q.px=q.x;q.pz=q.z;q.pa=q.a}o.dan=0;o.nap=34;s.nlT=this.t;this.dem.nl=(this.dem.nl||0)+1;this.sk.push({k:'phongnl',id:s.id,phe:s.phe,x:s.x,z:s.z,a:goc,loat:lo});this.noi(s,'Ngư lôi, phóng!',5,5)}
  banNL(s){ // đã được lệnh phóng: quay ống ra mạn, tính điểm đón đầu, đường phải thông (đảo chặn thì không phí đạn)
    const N=s.nlMuc;for(const o of s.ong)if(!N||o.dan<=0){const g=gocN(s.K.ongA-o.a);o.a=gocN(o.a+kep(g,-.5*DT,.5*DT))}if(!N)return;const c=N.P?{...N.P,a:0,v:0,t:this.t}:this.biet[s.phe].get(N.id);if(!c||this.t-c.t>3||this.t>N.het){s.nlMuc=null;return}
    let P={x:c.x,z:c.z};for(let k=0;k<4;k++){const T=xa(s,P)/NL.v;P={x:c.x+Math.sin(c.a)*c.v*T,z:c.z+Math.cos(c.a)*c.v*T}}const d=xa(s,P),g=gocN(huongToi(s,P)-s.a);if(d>NL.xa*.8||chan(s.x,s.z,P.x,P.z,1,17))return;let du=1;for(const o of s.ong)if(o.dan>0){const lech=gocN(g-o.a);o.a=gocN(o.a+kep(lech,-1.1*DT,1.1*DT));if(Math.abs(lech)>.06)du=0}
    if(!du||Math.abs(Math.sin(g))<s.K.ongCung||this.t<N.luc)return;const o=s.ong.find(o=>o.dan>0);if(!o){s.nlMuc=null;return}this.phongNL(s,o,P);if(--N.so<=0)s.nlMuc=null;else N.luc=this.t+1.1}
  chayNL(){this.moi=this.moi.filter(m=>this.t<m.het);this.nl=this.nl.filter(t=>{t.px=t.x;t.pz=t.z;t.pa=t.a;t.t+=DT;if(t.t<0)return true;if(t.bay>0){t.bay-=DT;t.x+=Math.sin(t.a)*29*DT;t.z+=Math.cos(t.a)*29*DT;if(t.bay<=0)this.sk.push({k:'nlroi',x:t.x,z:t.z,a:t.a,phe:t.phe});return true}const no=(to,k)=>{this.sk.push({k:'nonl',x:t.x,z:t.z,to,cach:k});return false};if(t.hp<=0){this.dem.nlChan=(this.dem.nlChan||0)+1;return no(1,'chan')}
      let P=null;if(t.lac){P=t.lac;if(this.t>P.het)t.lac=null;else if(xa(t,P)<9){this.dem.nlMoi=(this.dem.nlMoi||0)+1;return no(1,'moi')}}else if(t.run>75&&(this.tick%2===0||t.muc!=null)){const E=(t.muc!=null?[this.tau[t.muc]]:this.tau).filter(e=>e.phe!==t.phe&&e.hp>0&&(!e.lan||Math.abs(e.v)>1.3));let b=null;for(const e of E){const d=xa(t,e),L=LOAI[e.loai].L,g=Math.abs(gocN(huongToi(t,e)-t.a));if(d<NL.do+L*.5&&g<(t.muc!=null?1.15:.6)&&!chan(t.x,t.z,e.x,e.z,.95)&&(!b||d<b.d))b={d,e}}if(b){t.muc=b.e.id;const T=b.d/NL.v*.7;P={x:b.e.x+Math.sin(b.e.a)*b.e.v*T,z:b.e.z+Math.cos(b.e.a)*b.e.v*T}}else if(t.muc!=null){t.muc=null;if(!t.hut){t.hut=1;this.dem.nlLach=(this.dem.nlLach||0)+1;const e=E[0];if(e&&t.nghe){e.lachDuoc=(e.lachDuoc||0)+1;this.sk.push({k:'lachduoc',id:e.id,phe:e.phe,x:e.x,z:e.z});this.noi(e,'Lách được rồi!',4,5)}}}}
      if(P){const g=gocN(huongToi(t,P)-t.a),m=NL.quay*DT*(t.lac?1.8:1);t.a+=kep(g,-m,m);if(Math.abs(gocN(t.a-(t.a0??t.a)))>.1)t.queo=1}
      const v=NL.v*Math.min(1,.45+t.t*.5)*DT;if(this.loc.length){const F=gioLoc(this,t.x,t.z);if(F.k>0){t.x+=F.x*.7*DT;t.z+=F.z*.7*DT;t.a+=F.k*.5*DT;t.queo=1}}for(let k=0;k<2;k++){t.x+=Math.sin(t.a)*v/2;t.z+=Math.cos(t.a)*v/2;for(const e of this.tau)if(e.phe!==t.phe&&e.hp>0&&this.trongTau(e,t,.8)){this.trungTau(e,NL.st*(t.dam||1)*this.tu(.9,1.1),t,'nl',t.tu);this.dem.nlTrung=(this.dem.nlTrung||0)+1;return no(3,'tau')}}t.run+=v
      if(TRON.some(q=>cd(t.x-q.x,t.z-q.z)<q.r+1)){this.dem.nlDao=(this.dem.nlDao||0)+1;return no(2,'dao')}if(t.run>NL.xa||t.x<-20||t.z<-20||t.x>W+20||t.z>H+20){this.sk.push({k:'hetnl',x:t.x,z:t.z});return false}return true})
    // pháo nhỏ chúc nòng bắn xuống nước, phá ngư lôi khi nó đã sát mạn
    if(this.tick%2===0)for(const s of this.tau){if(s.hp<=0)continue;s.chanNL=null;const D=this.nl.filter(t=>t.phe!==s.phe&&t.nghe&&!t.lac&&t.t>0&&!s.lan&&xa(t,s)<92+(s.loai==='sb'?26:0));if(!D.length)continue;const t=D.reduce((a,b)=>xa(a,s)<xa(b,s)?a:b);s.chanNL=t.id;t.hp-=(s.loai==='sb'?.05:.075)*this.tu(0,2);if(this.tick%4===0)this.sk.push({k:'bannuoc',id:s.id,x:t.x+this.tu(-5,5),z:t.z+this.tu(-5,5)})}}
  // ---------- trận địa pháo trên đảo ----------
  nghiPhao(G){const us=G.us.filter(g=>g.hp>0);if(!us.length)return;const f=G.phe,D=this.doe(f,1.5,'tau').filter(c=>xa(c,G.dao)<TAM.phaoDao+10),chinh=this.don[f];let b=null;for(const c of D){const p=(c.id===chinh?34:0)+(1-c.hp/LOAI[c.loai].hp)*16+(c.loai==='sb'?14:0)-xa(c,G.dao)*.05+(G.muc===c.id?7:0);if(!b||p>b.p)b={p,c}}
    if(b?.c.id!==G.muc){G.muc=b?b.c.id:null;if(b)this.noiP(us[0],b.c.id===chinh?'Pháo đảo, dồn theo hạm đội!':'Pháo đảo, có tàu trong tầm!',4)}G.vung=this.nghi[f].vung.filter(v=>v.nguon!=='ngam'&&xa(v,G.dao)<TAM.phaoDao&&v.dem<40).sort((a,c)=>c.chac-a.chac)[0]||null}
  noiP(g,c,uu=3,cach=9){const k=g.phe+c;if(this.t<(this.noiLuc[k]??-99)+cach)return;this.noiLuc[k]=this.t;this.sk.push({k:'noi',g:g.id,phe:g.phe,c,uu,x:g.x,z:g.z})}
  lamPhao(g){g.px=g.x;g.pz=g.z;g.pa=g.a;g.pta=g.ta;if(g.hp<=0)return;const G=g.G,f=g.phe;g.nap-=DT
    if(g.den!=null){const n=G.cho.length,c=G.cho[g.den],s=((g.den-g.o)%n+n)%n,buoc=s>n/2?-1:1,q=G.cho[(g.o+buoc+n)%n],k=g.o===g.den?c:q,d=xa(g,k),v=8*DT;const a=huongToi(g,k);g.a=gocN(g.a+kep(gocN(a-g.a),-2.4*DT,2.4*DT));g.v=8;if(d<=v+.4){g.o=G.cho.indexOf(k);if(g.o===g.den){g.den=null;g.v=0;g.ban=0;g.nap=Math.max(g.nap,.8)}}else{g.x+=(k.x-g.x)/d*v;g.z+=(k.z-g.z)/d*v}return}
    const doi=(c)=>{const n=G.cho.length,kia=G.us.find(q=>q!==g&&q.hp>0);let o=(g.o+(this.r()<.5?3:-3)+n)%n;if(kia&&Math.abs(((o-(kia.den??kia.o))%n+n)%n)<2)o=(o+6)%n;g.den=o;this.noiP(g,c,3)}
    if(this.t-(g.biPhao??-9)<.3&&this.t>(g.doiT||0)){g.doiT=this.t+7;return doi('Chúng bắn trả! Đổi trận địa!')}if(g.ban>=4)return doi('Bắn xong bốn loạt, đổi chỗ!')
    const v=G.vung,us=G.us.filter(q=>q.hp>0),c=G.muc!=null&&!(v&&us.length>1&&g===us[1])?this.biet[f].get(G.muc):null;let P,T,l=0;if(c&&this.t-c.t<4){T=tPhao(xa(g,c));P=this.diemBan(c,g,T)}else if(v){P=v;T=tPhao(xa(g,v))}else{g.nang+=(.25-g.nang)*.05;return}
    const h=huongToi(g,P);g.ta=gocN(g.ta+kep(gocN(h-g.ta),-1.1*DT,1.1*DT));g.nang+=(.72-g.nang)*.08;if(Math.abs(gocN(h-g.ta))>.05||g.nap>0||xa(g,P)>TAM.phaoDao+20)return
    if(c){const s=this.loiGiai(G,G.muc,xa(g,P)),dau=s.n===0;if(dau&&s.cho>this.t)return;const X=dau?this.t:this.giaBan(G,g,T);if(!dau&&(X-this.t>T+.06||g.nhipDa===X))return;g.nhipDa=X;const d=xa(g,P),sx=Math.sin(h),sz=Math.cos(h),ln=s.dn*d*.1*s.k,lx=s.dx*d*.045*s.k;P={x:P.x+sx*ln+sz*lx,z:P.z+sz*ln-sx*lx};l=4+d*.014;if(dau)s.cho=this.t+T+.5;setTimeoutSim(this,T,()=>{if(G.giai===s){s.n++;s.k=Math.max(.14,s.k*.45);s.cho=0}})}
    else{const k=v.dem++,r=v.R*Math.sqrt((k%17+.5)/17);P={x:v.x+Math.sin(k*2.4)*r,z:v.z+Math.cos(k*2.4)*r};l=8;this.noiP(g,'Pháo đảo, dội vùng nghi vấn!',4)}
    const a=this.r()*6.283,r=Math.sqrt(this.r())*l,x=P.x+Math.sin(a)*r,z=P.z+Math.cos(a)*r;g.nap=5.2;g.ban++;g.luc=this.t;this.dan.push({x,z,luc:this.t+T,tu:null,phe:f,st:9});this.sk.push({k:'banphao',id:g.id,phe:f,x,z,T})}
  // ---------- một nhịp ----------
  buoc(){
    this.tick++;this.t=this.tick*DT;if(this.hen)this.hen=this.hen.filter(h=>this.t<h.t||(h.f(),false));if(this.bai)buocBai(this);else buocLoc(this);for(const s of this.tau){s.px=s.x;s.pz=s.z;s.pa=s.a;s.png=s.ngh}
    if(!this.bai&&this.t>=(this.tinT||=165)&&this.thang<0){this.tinT=this.t+20;for(const f of[0,1]){for(const e of this.tau)if(e.phe!==f&&e.hp>0&&!e.lan)this.biet[f].set(e.id,{id:e.id,e,x:e.x,z:e.z,a:e.a,v:e.v,t:this.t-3,loai:e.loai,hp:e.hp})}this.sk.push({k:'tin'})}
    if(this.tick%3===0)this.nhin();this.sonar();if(this.tick%10===3)this.nghi[0].buoc();if(this.tick%10===8)this.nghi[1].buoc()
    if(this.bai);else{if(this.tick%5===0)for(const f of[0,1]){chonMuc(this,f);phongHT(this,f)}if(this.tick%10===6)for(const f of[0,1])sanNgam(this,f);for(const s of this.tau)if(s.loai==='tn'&&s.hp>0&&(this.tick+s.id)%10===0)nghiNgam(this,s);for(const d of this.sd)if((this.tick+d.id*2)%10===0)(d.loai==='kt'?nghiHam:nghiHoTong)(this,d);for(const G of this.tran)if((this.tick+G.dao.id)%10===0)this.nghiPhao(G)}
    for(const s of this.tau){if(s.hp<=0){s.v*=.985;s.x+=Math.sin(s.a)*s.v*DT;s.z+=Math.cos(s.a)*s.v*DT;continue}if(!this.bai&&(this.tick+s.id)%(this.t-(s.neL??-9)<1||s.bomDoa&&s.bomDoa.t>this.t?3:5)===0)this.chonLai(s);const L=LOAI[s.loai],o={x:s.x,z:s.z};if(s.banh<1&&this.t>s.banhT)s.banh=1
      this.tien(s,L,s.banh<1?s.lai||.8:this.t-s.clT<3.6?s.cl[0]:s.cl[1],s.ga,DT);{const F=gioLoc(this,s.x,s.z),h=s.lan?.3:s.loai==='sb'?.4:1;s.gioK=F.k*h;if(F.k>0){s.x+=F.x*h*DT;s.z+=F.z*h*DT;s.a=gocN(s.a+F.k*F.k*.22*h*DT);if(F.k>.5&&!s.lan){const san=L.hp*.3;if(s.hp>san)s.hp=Math.max(san,s.hp-7*F.k*h*DT);s.ngh+=Math.sin(this.t*2.6+s.id)*.02*F.k;this.noi(s,'Lốc cuốn tàu! Hết máy thoát ra!',6,12);if(this.t>(s.locL||0)){s.locL=this.t+12;this.sk.push({k:'loccuon',id:s.id,phe:s.phe,x:s.x,z:s.z})}}}}const ngh=-s.lai*s.v/L.toc*(s.loai==='sb'?.045:.13)+(s.nuoc?(s.nghC||0)*s.nuoc*.1:0);s.ngh+=(ngh-s.ngh)*.07
      for(const v of TRON){const S=Math.sin(s.a),C=Math.cos(s.a);if(cd(s.x-v.x,s.z-v.z)>v.r+L.L+L.B)continue;for(const k of KV){const x=s.x+S*L.L*k-v.x,z=s.z+C*L.L*k-v.z,d=cd(x,z)||1,m=v.r+L.B*.7;if(d<m){s.x+=x/d*(m-d);s.z+=z/d*(m-d);s.v*=.9;this.dem.can=(this.dem.can||0)+1}}}
      for(const q of this.tau)if(q.id>s.id&&q.hp>0&&!!q.lan===!!s.lan&&xa(s,q)<L.L+LOAI[q.loai].L)this.vaTau(s,q);s.x=kep(s.x,12,W-12);s.z=kep(s.z,12,H-12);s.ketT=cd(s.x-o.x,s.z-o.z)<.12&&s.duong&&s.mt&&xa(s,s.mt)>60?(s.ketT||0)+DT:0
      if(s.chay>0){s.hp=Math.max(1,s.hp-s.chay*.32*DT);s.chay=Math.max(0,s.chay-.035*DT)}if(s.loai==='kt'){this.banTau(s);this.banNL(s)}else if(s.loai==='tn')lamNgam(this,s)
      if(s.hp<LOAI[s.loai].hp*.45&&s.khoi>0&&s.loai==='kt'&&this.t-(s.trungL??-9)<2&&this.t>(s.khoiT||0)){s.khoi--;s.khoiT=this.t+15;s.khoiL=this.t+6;this.sk.push({k:'khoi',id:s.id,x:s.x,z:s.z})}if(s.khoiL>this.t&&this.tick%5===0)this.khoi.push({x:s.x-Math.sin(s.a)*26,z:s.z-Math.cos(s.a)*26,R:8,t:0})}
    for(const k of this.khoi){k.t+=DT;k.R=Math.min(27,8+k.t*2.4)}this.khoi=this.khoi.filter(k=>k.t<22);for(const g of this.phao)this.lamPhao(g);this.chayNL();this.roiDan();capKhong(this);if(this.bai)luatHam(this)
    if(!this.bai&&this.thang<0&&this.tick%10===0)this.xetThang()
  }
  // Thua khi toàn quân bị diệt: hết tàu và hết pháo đảo. Hạm đội đã chìm hết thì pháo đảo chỉ cầm cự được một lúc rồi hạ súng.
  xetThang(){
    const tau=[0,1].map(f=>this.tau.filter(s=>s.phe===f&&s.hp>0&&s.loai!=='tn')),sung=[0,1].map(f=>this.phao.some(g=>g.phe===f&&g.hp>0)||this.tau.some(s=>s.phe===f&&s.hp>0&&s.loai==='tn')),bay=[0,1].map(f=>this.mb.some(m=>m.phe===f&&m.tt!=='mat'&&m.tt!=='roi')),het=(f,ly)=>{this.thang=f;this.lyDo=ly;this.sk.push({k:'thang',phe:f,ly})}
    this.matTau||=[null,null];for(const f of[0,1])if(!tau[f].length&&this.matTau[f]==null){this.matTau[f]=this.t;if(sung[f]&&tau[1-f].length)this.chi(this.sd[(1-f)*2],'Hạm đội địch chìm hết rồi. Còn pháo đảo và tàu ngầm, dập nốt!',8)}
    const conDanh=[0,1].map(f=>tau[f].some(s=>s.loai==='kt')||bay[f]&&tau[f].length>0),chet=[0,1].map(f=>!tau[f].length&&(!sung[f]||this.t-this.matTau[f]>(conDanh[1-f]?75:18)));if(chet[0]&&chet[1])return het(2,'Hai bên cùng mất cả hạm đội.');for(const f of[0,1])if(chet[f])return het(1-f,sung[f]?'Hạm đội chìm hết, phần còn lại hạ súng.':'Toàn quân bị diệt.')
    const danh=[0,1].map(f=>tau[f].some(s=>s.loai==='kt')||bay[f]&&tau[f].length>0),suc=f=>tau[f].reduce((a,s)=>a+s.hp,0)
    if(tau[0].length&&tau[1].length&&(!danh[0]&&!danh[1]||this.t>420)){const a=suc(0),b=suc(1);het(a>b*1.05?0:b>a*1.05?1:2,'Hai bên cạn sức, bên còn nhiều tàu hơn giữ được vùng biển.')}
  }
  vaTau(a,b){const A=LOAI[a.loai],B=LOAI[b.loai];let m=null;for(const k of[-.85,-.3,.3,.95])for(const h of[-.85,-.3,.3,.95]){const x=a.x+Math.sin(a.a)*A.L*k-b.x-Math.sin(b.a)*B.L*h,z=a.z+Math.cos(a.a)*A.L*k-b.z-Math.cos(b.a)*B.L*h,d=cd(x,z);if(!m||d<m.d)m={x,z,d}}const k=A.B+B.B;if(m.d<k){const q=(k-m.d)/(m.d||1),nb=b.loai==='sb'?.15:a.loai==='sb'?.85:.5;a.x+=m.x*q*(nb===.85?.15:1-nb*(nb<.5?0:1));a.z+=m.z*q*(nb===.85?.15:1-nb*(nb<.5?0:1));b.x-=m.x*q*nb;b.z-=m.z*q*nb;a.v*=.96;b.v*=.96;this.dem.va=(this.dem.va||0)+1}}
}
function setTimeoutSim(w,s,f){(w.hen||=[]).push({t:w.t+s,f})}
// hướng nói theo mũi tàu, như người trên đài chỉ huy: trước mũi, mạn phải, sau lái
export function huongChu(s,e){const g=gocN(huongToi(s,e)-s.a),a=Math.abs(g);return a<.5?'trước mũi':a>2.6?'sau lái':g>0?'mạn trái':'mạn phải'}
