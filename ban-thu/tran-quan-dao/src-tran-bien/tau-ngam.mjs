// TÀU NGẦM: sát thủ kiên nhẫn. Đoán đường con mồi, tới trước nằm im (sonar chỉ nghe được vật đang di chuyển), chờ vào tầm mới phóng, xong thì chuồn.
// Luật theo 09_hai-quan-khong-quan: đang lặn thì chỉ ngư lôi đánh được; phóng xong lộ 10 giây; đòn đầu khi chưa bị phát hiện mạnh hơn một nửa;
// hết ngư lôi phải nổi lên cạnh đảo nhà để nhận thêm, lúc nổi thì ai cũng thấy và bắn được.
import {W,H,DAO,kep,gocN,xa,huongToi,trenDao,chan} from './bien-do.mjs'
import {DT,TAM,NL,LOAI} from './nao.mjs'
import {daoGan} from './nghi-van.mjs'
const di=(p,a,r)=>({x:p.x+Math.sin(a)*r,z:p.z+Math.cos(a)*r}),trongBien=p=>p.x>34&&p.z>34&&p.x<W-34&&p.z<H-34&&!trenDao(p.x,p.z,28)
export function moNgam(w,dat){w.ngam=[];for(const f of[0,1]){const d={id:4+f,k:2,phe:f,loai:'tn',tuong:w.sd[f*2+1].tuong,tau:[],lenh:null,kh:null};w.ngam.push(d);[[330,250],[420,560]].forEach((p,i)=>{const s=w.themTau('tn',f,dat(f,...p),f?-Math.PI/2:Math.PI/2,8+i,d);Object.assign(s,{v:0,moi:1,khoi:0,ong:[],kho:0,nong:{dan:3,kho:2,nap:0},tt:'di',ttT:0,loT:0});d.tau.push(s)});d.co=d.tau[0]}}
const doan=(c,t)=>({x:c.x+Math.sin(c.a)*c.v*t,z:c.z+Math.cos(c.a)*c.v*t})
const doi=(w,s,tt)=>{s.tt=tt;s.ttT=w.t},dung=s=>{s.duong=null;s.mt=null;s.yeu={ga:0}}
export function nghiNgam(w,s){
  const f=s.phe,N=s.nong,t=w.t,D=w.doe(f,24,'tau').filter(c=>c.e.hp>0),tai=D.filter(c=>c.loai==='kt'&&t-c.t<14).map(c=>doan(c,t-c.t)),gan=tai.filter(p=>xa(p,s)<TAM.ngam+34&&!chan(p.x,p.z,s.x,s.z,.95)),lo=t-(w.biet[1-f].get(s.id)?.t??-99)<1.5
  // ngư lôi đang tìm tới: thôi giả chết, bẻ lái mà chạy
  if(w.nl.some(q=>q.phe!==f&&q.nghe&&!q.lac&&q.t>0&&(q.muc===s.id||xa(q,s)<190&&Math.cos(huongToi(q,s)-q.a)>.75))){if(s.tt!=='chay'){doi(w,s,'chay');w.noi(s,'Ngư lôi tìm tới! Hết máy, lách!',6,6);chuon(w,s,tai)}return}
  if(s.tt==='noi'){if(t-s.ttT>15||t-(s.trungL??-9)<1){if(t-s.ttT>15){N.kho=1;N.dan=3}s.lan=true;doi(w,s,'di');s.diT=0;w.noi(s,'Lặn!',5,5);w.sk.push({k:'lan',id:s.id,x:s.x,z:s.z})}return}
  if(!N.dan&&!N.kho){if(s.tt!=='nap'){doi(w,s,'nap');const L=w.tran.filter(G=>G.phe===f).sort((a,b)=>xa(a.dao,s)-xa(b.dao,s)),G=L[0].dao;s.P=null;for(let k=0;k<12&&!s.P;k++){const q=di(G,(f?1:-1)*Math.PI/2+(k%2?1:-1)*(k>>1)*.5,G.R+36);if(trongBien(q))s.P=q}s.P||={x:s.x,z:s.z};w.noi(s,`Hết ngư lôi. Về ${G.ten} nhận thêm!`,5,9)}
    if(xa(s,s.P)<42&&!gan.length){dung(s);if(Math.abs(s.v)<1){doi(w,s,'noi');s.lan=false;w.noi(s,'Nổi lên nhận ngư lôi. Canh chừng giúp tôi!',6,9);w.sk.push({k:'noilen',id:s.id,phe:f,x:s.x,z:s.z})}}else{w.diDen(s,s.P.x,s.P.z);s.yeu={ga:1}}return}
  // con mồi đáng nhất đang trong tầm phóng?
  if(N.dan&&s.tt!=='chay'||N.dan&&s.tt==='chay'&&t-s.ttT>12){let b=null;s.xoay=null;for(const c of D){if(t-c.t>3)continue;let P=c;for(let k=0;k<3;k++)P=doan(c,xa(s,P)/NL.v+(t-c.t));const d=xa(s,P),g=gocN(huongToi(s,P)-s.a);if(d>(c.loai==='sb'?290:235)||d<40||chan(s.x,s.z,P.x,P.z,1,9))continue;const p=(c.loai==='sb'?80:0)+(1-c.hp/LOAI[c.loai].hp)*20-d*.16-Math.abs(g)*9;if(!b||p>b.p)b={p,c,P,g,d}}
    if(b){if(Math.abs(b.g)<1.1)return phong(w,s,b.P,b.c,lo);s.xoay=Math.sign(b.g);if(s.tt==='rinh')return}}
  if(s.tt==='chay'){if(t-s.ttT>9&&!gan.length&&!lo||t-s.ttT>24||s.P&&xa(s,s.P)<30){dung(s);doi(w,s,'rinh');w.noi(s,'Tắt máy, nằm im!',4,12)}return}
  if(s.tt==='rinh'){dung(s);const toi=D.some(c=>t-c.t<8&&xa(c,s)<330);if(t-s.ttT>(toi?34:9)&&!gan.length){doi(w,s,'di');s.diT=0}else return}
  // đang đi tới chỗ phục mà khu trục địch vào tầm nghe: tắt máy ngay
  if(gan.length&&!lo){dung(s);doi(w,s,'rinh');w.noi(s,'Sonar địch! Tắt máy, nằm im!',5,14);w.sk.push({k:'nhinngam',id:s.id,phe:f,x:s.x,z:s.z});return}
  if(t>(s.diT||0)){s.diT=t+7;const M=D.filter(c=>t-c.t<20&&!(tai.some(p=>xa(p,c)>1&&xa(p,s)<390)&&xa(c,s)>420)).sort((a,b)=>(b.loai==='sb'?260:0)-xa(b,s)-(a.loai==='sb'?260:0)+xa(a,s))[0];let b=null;if(M){const Q=doan(M,t-M.t+kep(xa(M,s)/9,8,30));for(const r of[120,175])for(let k=0;k<14;k++){const P=di(Q,k*Math.PI/7,r);if(!trongBien(P))continue;const G=daoGan(P.x,P.z),kia=w.ngam[f].tau.find(o=>o!==s&&o.hp>0);let p=-xa(s,P)*.5+Math.cos(huongToi(M,P)-M.a)*34+(xa(G,P)<G.R+75?22:0);for(const q of tai)if(q!==M&&xa(q,P)<210)p-=46;if(kia&&xa(kia.P||kia,P)<150)p-=40;if(!b||p>b.p)b={p,P}}}
    if(!b&&!s.cua){let g=null;for(const G of DAO){if(G.phe===1-f)continue;const x=f?W-G.x:G.x,kia=w.ngam[f].tau.find(o=>o!==s);if(x<480||x>800||kia?.cua&&xa(kia.cua,G)<170)continue;const q=xa(G,s);if(!g||q<g.q)g={q,G}}if(g)for(let k=0;k<12&&!s.cua;k++){const q=di(g.G,(f?-1:1)*Math.PI/2+(k%2?1:-1)*(k>>1)*.45,g.G.R+34);if(trongBien(q))s.cua=q}}
    if(!b&&s.cua&&xa(s,s.cua)<34){dung(s);doi(w,s,'rinh');w.noi(s,'Nằm sẵn sau đảo. Tắt máy, chờ địch qua.',5,20);return}const P=b?.P||s.cua||{x:W/2,z:H/2};s.P={x:P.x,z:P.z};s.moc=M?.id??null;w.diDen(s,P.x,P.z);s.yeu={ga:1};if(M&&s.moiCu!==M.id){s.moiCu=M.id;w.noi(s,`Đón đầu ${M.e.ten}, nằm chờ sẵn trên đường nó đi.`,5,12)}}
  if(s.P&&xa(s,s.P)<32){dung(s);doi(w,s,'rinh');w.noi(s,'Tới chỗ phục. Tắt máy, chờ.',4,12)}
}
function chuon(w,s,tai){let b=null;for(let k=0;k<16;k++){const P=di(s,k*Math.PI/8,185);if(!trongBien(P))continue;let p=Math.cos(k*Math.PI/8-s.a)*16;for(const q of tai)p+=Math.min(300,xa(q,P))*.2+(chan(q.x,q.z,P.x,P.z,.95)?34:0);if(!b||p>b.p)b={p,P}}if(b){s.P=b.P;w.diDen(s,b.P.x,b.P.z);s.yeu={ga:1,luot:1}}}
function phong(w,s,P,c,lo){
  const N=s.nong,goc=huongToi(s,P),so=++w.soLoat,L=LOAI.tn.L,kin=!lo&&w.t-(w.biet[1-s.phe].get(s.id)?.t??-99)>10;for(let i=0;i<3;i++){const a=goc+(i-1)*.075;const q={id:so*10+i,loat:so,phe:s.phe,tu:s.id,x:s.x+Math.sin(s.a)*L+Math.cos(goc)*(i-1)*2,z:s.z+Math.cos(s.a)*L-Math.sin(goc)*(i-1)*2,a,t:-i*.35,bay:0,run:0,muc:null,lac:null,nghe:false,hp:2.6,dam:kin?1.5:1};q.px=q.x;q.pz=q.z;q.pa=a;w.nl.push(q)}
  N.dan=0;N.nap=20;s.loT=w.t+10;s.nlT=w.t;w.dem.nlNgam=(w.dem.nlNgam||0)+1;w.sk.push({k:'phongnl',id:s.id,phe:s.phe,x:s.x,z:s.z,a:goc,loat:so,ngam:1,kin});w.noi(s,kin?`${c.e.ten} không hay biết gì. Phóng!`:'Phóng! Chuồn ngay!',7,5)
  doi(w,s,'chay');chuon(w,s,w.doe(s.phe,14,'kt').map(c=>doan(c,w.t-c.t)))
}
export function lamNgam(w,s){const N=s.nong;s.sau=kep(s.sau+(s.lan?.3:-.4)*DT,0,1);if(N.dan<=0&&N.kho>0&&(N.nap-=DT)<=0){N.dan=3;N.kho--}if(s.xoay&&Math.abs(s.v)<1.2)s.a=gocN(s.a+s.xoay*.075*DT)} // nằm im vẫn xoay mũi được, rất chậm
// ---------- khu trục săn tàu ngầm: nghe thấy thì phóng ngư lôi; nó tắt máy thì phóng dò vào chỗ vừa mất tiếng ----------
export function sanNgam(w,f){
  const S=w.tau.filter(s=>s.phe===f&&s.hp>0&&s.loai==='kt'&&!s.nlMuc&&s.ong.some(o=>o.dan>0)),chon=(p,r)=>S.filter(s=>!s.nlMuc&&xa(s,p)<r&&xa(s,p)>30&&!chan(s.x,s.z,p.x,p.z,1,8)).sort((a,b)=>Math.abs(Math.cos(huongToi(a,p)-a.a))-Math.abs(Math.cos(huongToi(b,p)-b.a))+(xa(a,p)-xa(b,p))*.004)[0]
  for(const c of w.doe(f,2.5,'tn'))if(c.e.lan&&w.t>(c.e.sanT||0)){const s=chon(c,255);if(!s)continue;c.e.sanT=w.t+11;s.nlMuc={id:c.id,so:1,luc:w.t,het:w.t+9};w.noi(s,'Tàu ngầm! Phóng ngư lôi diệt nó!',7,6);w.sk.push({k:'sanngam',id:s.id,phe:f,x:c.x,z:c.z})}
  for(const v of w.nghi[f].vung)if(v.nguon==='ngam'&&!v.nl&&w.t-v.t0>1.5&&w.t-v.t0<15){const s=chon(v,235);if(!s)continue;v.nl=1;s.nlMuc={P:{x:v.x,z:v.z},so:1,luc:w.t,het:w.t+9};w.noi(s,'Nó vừa tắt máy quanh đây. Phóng dò!',6,8)}
}
