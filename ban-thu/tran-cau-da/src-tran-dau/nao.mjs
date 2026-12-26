// BỘ NÃO BA TẦNG, 10 nhịp / giây, tất định theo seed, không đụng DOM. Không có kịch bản trận đánh.
//   TƯỚNG (tuong.mjs)  : chấm điểm các kế hoạch, giao vai cho tiểu đoàn, chờ nhau, đổi ý khi tình hình đổi.
//   TIỂU ĐOÀN (file này): chọn thế đất, ai tiến ai yểm trợ, khi nào xòe ra, khi nào lùi.
//   TỪNG XE, TỪNG LÍNH (file này): nhô lên bắn rồi thụt xuống, quay giáp trước về phía địch, tìm chỗ nấp, kéo thương binh.
// Mọi quyết định chỉ dựa trên địch ĐÃ THẤY.
import {W,H,O,NX,NZ,DIEM,CAN_CU,CAU,trenCau,dungDat,ganDuong,suoi,hat} from './dia-hinh.mjs'
import {TUONG,nghiTuong,tuLenh,moSuDoan} from './tuong.mjs'
import {moKhong,capKhong,nghiPK,lamPK,TUONGK} from './khong.mjs'
import {xayCS,boXeng,lamDao,noCS,chanU,nhipCS,chamKem} from './cong-su.mjs'
export {W,H,DIEM,CAN_CU,TUONG,TUONGK};export const DT=.1
export const kep=(x,a,b)=>x<a?a:x>b?b:x,xa=(a,b)=>Math.sqrt((a.x-b.x)**2+(a.z-b.z)**2),gocN=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a}
export const tamCua=L=>{let x=0,z=0;for(const u of L){x+=u.x;z+=u.z}return{x:x/(L.length||1),z:z/(L.length||1)}}
export const LOAI={tang:{hp:100,toc:7.4,quay:1.7,nap:3.5,tam:62,mat:64},phao:{hp:70,toc:5.4,quay:1.2,nap:3.1,tam:170,mat:40},rk:{hp:60,toc:6.8,quay:1.5,nap:32,tam:230,mat:40},pk:{hp:75,toc:7,quay:1.7,nap:1,tam:46,mat:50},chihuy:{hp:60,toc:9,quay:2.2,nap:.5,tam:36,mat:58},binh:{hp:100,mat:54}}
const VAI=['truong','may','at','yta','sung','at'],GOC={truoc:17,suon:34,sau:85}
export const HET_GIO=540
// tốc độ đạn (đơn vị / giây): đạn tăng gần như tức thì, tên lửa vác vai chậm đủ để mắt theo kịp; pháo bay vòng cung nên lâu hơn
export const VDAN={dai:260,rk:82},bayPhao=L=>.9+L/125,bayRk=L=>1+L/150
export const NRK=16 // số quả mỗi xe oanh tạc phóng trong một loạt
const GN=8,GX=Math.ceil(W/GN),GZ=Math.ceil(H/GN)

export class Tran{
  constructor({seed=1,tuong=[['Sledgehammer','Pincer'],['Bulwark','Old Fox']],khong=['Kestrel','Thunderclap'],nguoi=true}={}){
    this.seed=seed;this.r=hat(seed*7919+13);this.t=0;this.tick=0;this.nguoi=nguoi;this.dat=dungDat();this.y=this.dat.y;this.vat=this.dat.vat
    this.dv=[];this.td=[];this.sd=[];this.dan=[];this.khoi=[];this.phao=[];this.bom=[];this.sk=[];this.noiLuc={};this.trinhSo=0;this.mb=[];this.tl=[];this.kq=[];this.troi=[new Map(),new Map()];this.demBay={};this.cs=[];this.loat=[]
    this.biet=[new Map(),new Map()];this.nguy=[new Float32Array(GX*GZ),new Float32Array(GX*GZ)];this.kho=[0,1].map(()=>({tang:12,binh:18,phao:2,rk:1,pk:2}))
    this.diem=DIEM.map((p,i)=>({...p,chu:i<2?0:i>2?1:-1,tien:0,dang:-1}));this.dem=[0,0];this.kiet=[0,0];this.thang=-1;this.mat=[0,0]
    this.dungLuoi();this.dungCho()
    for(const phe of[0,1])for(let k=0;k<2;k++)moSuDoan(this,phe,k,tuong[phe][k]);for(const phe of[0,1])moKhong(this,phe,khong[phe])
  }
  tu(a,b){return a+this.r()*(b-a)}
  xong(f,ly){this.thang=f;this.lyDo=ly;this.sk.push({k:'thang',phe:f,ly})}
  // ---------- LƯỚI: đi được không, tốn bao nhiêu, cao bao nhiêu ----------
  dungLuoi(){
    this.vc=new Float32Array(W*H);for(const v of this.vat)this.khacVat(v)
    this.chan=[new Uint8Array(NX*NZ),new Uint8Array(NX*NZ)];this.gia=[new Float32Array(NX*NZ),new Float32Array(NX*NZ)] // [xe, lính]
    for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=(i+.5)*O,z=(j+.5)*O,k=j*NX+i,rg=this.dat.rung[k],dg=ganDuong(x,z)<2.4,sg=Math.abs(x-suoi(z))<3.4,d=Math.abs(this.y(x+1.5,z)-this.y(x-1.5,z))+Math.abs(this.y(x,z+1.5)-this.y(x,z-1.5))
      this.gia[0][k]=dg?.62:1+(rg?1.7:0)+(sg?1.8:0)+d*.5;this.gia[1][k]=dg?.9:1+(rg?.05:0)+(sg?.7:0)+d*.2;if(x<3||z<3||x>W-3||z>H-3)this.chan[0][k]=this.chan[1][k]=1
      for(const v of this.vat){const a=Math.abs(x-v.x)-v.w/2,b=Math.abs(z-v.z)-v.d/2;if(v.loai==='nha'||v.loai==='da'){if(a<1.7&&b<1.7)this.chan[0][k]=1;if(a<.35&&b<.35)this.chan[1][k]=1}else if(a<1.2&&b<1.2)this.gia[0][k]+=1.6}
      // cầu: giữa lòng thì đi tốt, dọc hai lan can thì cấm (xe chừa rộng hơn lính), nên quân phải lên cầu từ hai đầu
      const q=trenCau(x,z,2.2);if(q){const n=Math.abs(q.n),l=Math.abs(q.l);if(n<3.4){this.gia[0][k]=.62;this.gia[1][k]=.9;this.chan[0][k]=this.chan[1][k]=0}if(l<q.c.dai+.8){if(n>=3.4&&n<6.6)this.chan[0][k]=1;if(n>=4.1&&n<6.2)this.chan[1][k]=1}}}
  }
  khacVat(v){for(let z=v.z-v.d/2-.3|0;z<=v.z+v.d/2+.3;z++)for(let x=v.x-v.w/2-.3|0;x<=v.x+v.w/2+.3;x++)if(x>=0&&z>=0&&x<W&&z<H&&Math.abs(x+.5-v.x)<v.w/2+.35&&Math.abs(z+.5-v.z)<v.d/2+.35)this.vc[z*W+x]=v.h}
  o(x,z){return kep(z/O|0,0,NZ-1)*NX+kep(x/O|0,0,NX-1)}
  trongR(x,z){return this.dat.rung[this.o(x,z)]>0}
  thoang(l,x,z){return x>3&&z>3&&x<W-3&&z<H-3&&!this.chan[l][this.o(x,z)]}
  oTrong(l,x,z){const I=kep(x/O|0,0,NX-1),J=kep(z/O|0,0,NZ-1);let b=-1,bd=1e9;for(let r=0;r<9;r++){for(let j=J-r;j<=J+r;j++)for(let i=I-r;i<=I+r;i++){if(Math.max(Math.abs(i-I),Math.abs(j-J))!==r||i<0||j<0||i>=NX||j>=NZ||this.chan[l][j*NX+i])continue;const d=((i+.5)*O-x)**2+((j+.5)*O-z)**2;if(d<bd)bd=d,b=j*NX+i}if(b>=0)return b}return b}
  // nhìn thấy nhau không: tia đi trên mặt đất nhấp nhô, vướng nhà, tường, rừng sâu, khói
  thayNhau(x1,z1,h1,x2,z2,h2,rungMax=11,boKhoi){
    const dx=x2-x1,dz=z2-z1,L=Math.sqrt(dx*dx+dz*dz);if(L<2)return true;const n=Math.ceil(L/1.3),ya=this.y(x1,z1)+h1,yb=this.y(x2,z2)+h2;let rg=0
    for(let i=1;i<n;i++){const u=i/n,x=x1+dx*u,z=z1+dz*u,y=ya+(yb-ya)*u,g=this.y(x,z);if(g>y)return false;const v=this.vc[(z|0)*W+(x|0)];if(v&&g+v>y&&u*L>.7&&(1-u)*L>.7)return false;if(this.dat.rung[this.o(x,z)]&&y-g<7&&(rg+=L/n)>rungMax)return false}
    if(!boKhoi)for(const k of this.khoi)if(k.r>1.5){const u=kep(((k.x-x1)*dx+(k.z-z1)*dz)/(L*L),0,1);if((x1+dx*u-k.x)**2+(z1+dz*u-k.z)**2<(k.r*.8)**2)return false}
    return true
  }
  nguyTai(phe,x,z){return this.nguy[phe][kep(z/GN|0,0,GZ-1)*GX+kep(x/GN|0,0,GX-1)]}
  timDuong(l,phe,s,tx,tz,K=0){ // A*: ngắn, hợp địa hình, và NÉ chỗ địch nhìn thấy (K = ngại lộ tới mức nào)
    const a=this.oTrong(l,s.x,s.z),b=this.oTrong(l,tx,tz);if(a<0||b<0)return null;const ch=this.chan[l],gi=this.gia[l],gia=i=>gi[i]+(K?K*this.nguy[phe][((i/NX|0)*O/GN|0)*GX+((i%NX)*O/GN|0)]:0)
    const thang=(x1,z1,x2,z2)=>{const L=Math.hypot(x2-x1,z2-z1),n=Math.ceil(L/1.1);let v=0;for(let k=0;k<=n;k++){const o=this.o(x1+(x2-x1)*k/n,z1+(z2-z1)*k/n);if(ch[o])return 1e9;v+=gia(o)}return v/(n+1)*L}
    const N=NX*NZ,g=this._g||=new Float32Array(N),cha=this._c||=new Int32Array(N),dong=this._d||=new Uint8Array(N);g.fill(1e9);dong.fill(0)
    const bx=b%NX,bz=b/NX|0,H1=i=>{const x=Math.abs(i%NX-bx),z=Math.abs((i/NX|0)-bz);return(x>z?x+.414*z:z+.414*x)*O*.62},hp=[[H1(a),a]];g[a]=0;cha[a]=-1
    const day=v=>{hp.push(v);let i=hp.length-1;while(i){const p=i-1>>1;if(hp[p][0]<=hp[i][0])break;[hp[p],hp[i]]=[hp[i],hp[p]];i=p}},lay=()=>{const r=hp[0],e=hp.pop();if(hp.length){hp[0]=e;let i=0;for(;;){let c=2*i+1;if(c>=hp.length)break;if(c+1<hp.length&&hp[c+1][0]<hp[c][0])c++;if(hp[i][0]<=hp[c][0])break;[hp[i],hp[c]]=[hp[c],hp[i]];i=c}}return r}
    while(hp.length){const[,c]=lay();if(dong[c])continue;dong[c]=1;if(c===b)break;const x=c%NX,z=c/NX|0
      for(let dz=-1;dz<2;dz++)for(let dx=-1;dx<2;dx++){if(!dx&&!dz)continue;const X=x+dx,Z=z+dz;if(X<0||Z<0||X>=NX||Z>=NZ)continue;const n=Z*NX+X;if(dong[n]||ch[n]||dx&&dz&&(ch[z*NX+X]||ch[Z*NX+x]))continue;const v=g[c]+(dx&&dz?1.4142:1)*O*gia(n);if(v<g[n]){g[n]=v;cha[n]=c;day([v+H1(n),n])}}}
    if(!dong[b])return null;const P=[];for(let c=b;c>=0;c=cha[c])P.push([(c%NX+.5)*O,((c/NX|0)+.5)*O,g[c]]);P.reverse();P[0]=[s.x,s.z,0]
    const R=[];let i=0;while(i<P.length-1){let j=Math.min(P.length-1,i+14);for(;j>i+1;j--)if(thang(P[i][0],P[i][1],P[j][0],P[j][1])<=(P[j][2]-P[i][2])*1.03+.6)break;R.push([P[j][0],P[j][1]]);i=j}
    if(this.thoang(l,tx,tz)||l)R.length?R[R.length-1]=[tx,tz]:R.push([tx,tz]);if(!R.length)R.push([(b%NX+.5)*O,((b/NX|0)+.5)*O]);R.gia=g[b];return R
  }
  capNguy(){ // bản đồ nguy hiểm: ô nào đang nằm trong tầm mắt bao nhiêu địch đã biết
    const phe=this.tick%30===0?0:this.tick%30===15?1:-1;if(phe<0)return;const N=this.nguy[phe];N.fill(0);const D=this.doe(phe,25).filter(e=>e.loai==='tang'||e.id%3===0).slice(0,14);for(const p of this.diem)if(p.chu===1-phe)D.push({x:p.x,z:p.z,loai:'tang',ngo:1}) // điểm địch giữ: ngờ là có mắt nhìn dù chưa thấy ai
    for(const e of D)for(let j=0;j<GZ;j++)for(let i=0;i<GX;i++){const x=(i+.5)*GN,z=(j+.5)*GN,d=Math.hypot(x-e.x,z-e.z),R=e.loai==='tang'?62:42;if(d<R&&this.thayNhau(e.x,e.z,2,x,z,1.6,11,true))N[j*GX+i]+=e.loai==='tang'?1:.5}
  }
  // ---------- chỗ nấp cho lính ----------
  dungCho(){
    this.cho=[];this.xoCho=new Map();const them=c=>{if(c.x<2||c.z<2||c.x>W-2||c.z>H-2||!this.thoang(1,c.x,c.z)&&this.chan[1][this.o(c.x,c.z)]&&this.vat.some(v=>(v.loai==='nha'||v.loai==='da')&&Math.abs(c.x-v.x)<v.w/2+.3&&Math.abs(c.z-v.z)<v.d/2+.3))return;c.id=this.cho.length;c.ai=null;this.cho.push(c);const k=(c.z/GN|0)*GX+(c.x/GN|0);(this.xoCho.get(k)||this.xoCho.set(k,[]).get(k)).push(c)}
    for(const v of this.vat)for(const[nx,nz]of[[1,0],[-1,0],[0,1],[0,-1]]){const L=nx?v.d:v.w,nua=nx?v.w/2:v.d/2,cx=v.x-nx*(nua+.65),cz=v.z-nz*(nua+.65),tx=nx?0:1,tz=nx?1:0,thap=v.h<1.8;if(L<1.4)continue
      if(thap){const n=Math.max(1,L/1.7|0);for(let i=0;i<n;i++){const o=(i-(n-1)/2)*1.7;them({x:cx+tx*o,z:cz+tz*o,px:cx+tx*o,pz:cz+tz*o,nx,nz,thap,v,ng:0})}}
      else for(const s of[1,-1]){const o=s*(L/2-.35);them({x:cx+tx*o,z:cz+tz*o,px:cx+tx*(o+s*1.1),pz:cz+tz*(o+s*1.1),nx,nz,thap,v,ng:(tx*s*-nz+tz*s*nx)>0?1:-1})}}
    let i=0;for(const c of this.dat.cay)if(!c.le&&i++%2===0)for(const[nx,nz]of[[1,0],[-1,0]])them({x:c.x-nx*.85,z:c.z-nz*.85,px:c.x-nx*.85,pz:c.z-nz*.85+.5,nx,nz,thap:false,v:null,ng:1,cay:1})
  }
  themCho(c){c.id=this.cho.length;c.ai=null;this.cho.push(c);const k=(c.z/GN|0)*GX+(c.x/GN|0);(this.xoCho.get(k)||this.xoCho.set(k,[]).get(k)).push(c)}
  choQuanh(x,z,R){const r=[];for(let j=(z-R)/GN|0;j<=(z+R)/GN;j++)for(let i=(x-R)/GN|0;i<=(x+R)/GN;i++){const L=this.xoCho.get(j*GX+i);if(L)for(const c of L)if((c.x-x)**2+(c.z-z)**2<R*R)r.push(c)}return r}
  tra(s){if(s.cho){if(s.cho.ai===s.id)s.cho.ai=null;s.cho=null}}
  // ---------- quân ----------
  them(loai,phe,td,i,x,z){const L=LOAI[loai],a=phe?-Math.PI/2:Math.PI/2,u={id:this.dv.length,loai,phe,td,i,x,z,px:x,pz:z,a,pa:a,v:0,ta:a,pta:a,hp:L.hp,thay:[],nap:this.tu(0,1),xe:loai!=='binh',mt:null,duong:null,di:0,vt:null,trungLuc:-9,banLuc:-9,khoi:2,ket:0,viec:{k:'dung',t:0},nghiLuc:this.tu(0,.5),kill:0}
    if(loai==='binh')Object.assign(u,{vai:VAI[i%6],to:i/6|0,ap:0,dung:1,dan:30,nx:phe?-1:1,nz:0,cho:null,cu:null,khoi:1,cuuBoi:null,giup:null})
    this.dv.push(u);return u}
  song(b){return b.us.filter(u=>u.hp>0&&u.viec.k!=='guc')}
  suc(L){let s=0;for(const u of L)s+=u.loai==='tang'?3*(.4+.6*u.hp/100):u.loai==='binh'?.5:.5;return s}
  doe(phe,tuoi=9){const r=[];for(const[id,b]of this.biet[phe])if(this.t-b.t<tuoi&&this.dv[id].hp>0&&this.dv[id].viec.k!=='guc')r.push(b);return r}
  noi(u,c,uu=0,cach=5){if(!u)return;const k=u.phe+c;if(this.t<(this.noiLuc[k]??-99)+cach)return;this.noiLuc[k]=this.t;this.sk.push({k:'noi',id:u.id,phe:u.phe,c,uu,x:u.x,z:u.z})}
  hieu(s,k,x,z){if(s.loai==='binh')s.cu={k,t:0,x,z}}
  nemKhoi(u,x,z,r=6){this.khoi.push({x,z,r:0,R:r,t:0,dai:15});this.sk.push({k:'khoi',x,z,tu:u?.id})}
  xinKhoi(u,ds){if(u.khoi<=0||!ds.length)return false;u.khoi--;const e=ds.reduce((a,b)=>xa(a,u)<xa(b,u)?a:b),d=xa(e,u)||1;for(const s of[-1,1])this.nemKhoi(u,u.x+(e.x-u.x)/d*8+(e.z-u.z)/d*3.6*s,u.z+(e.z-u.z)/d*8-(e.x-u.x)/d*3.6*s,5.5);return true}

  // ---------- NHỊP CHÍNH ----------
  buoc(){
    this.t=++this.tick*DT;const T=this.tick
    for(const u of this.dv){u.px=u.x;u.pz=u.z;u.pa=u.a;u.pta=u.ta}
    this.capNguy();this.datBay()
    for(const u of this.dv)if(u.hp>0&&u.viec.k!=='guc'&&(T+u.id)%5===0)this.quanSat(u)
    for(const d of this.sd)if((T+d.id*3)%10===0)nghiTuong(this,d)
    for(const phe of[0,1])if((T+phe*20)%40===0)tuLenh(this,phe)
    for(const b of this.td)if((T+b.id)%5===0){const us=this.song(b);if(us.length){if(b.loai==='pk')nghiPK(this,b,us);else if(b.loai!=='chihuy')(b.loai==='tang'?this.nghiTang:b.loai==='binh'?this.nghiBinh:this.nghiPhao).call(this,b,us)}} // xe chỉ huy do chính tướng lái
    for(const u of this.dv)if(u.hp>0)u.xe?this.lamXe(u):this.lamLinh(u)
    capKhong(this)
    this.xoGian();this.giuCau();if(T%10===0){this.chiemDiem();this.buQuan();nhipCS(this);this.baoLoat()}
  }
  quanSat(u){ // mắt từng người: thấy gì thì cả phe biết
    const L=LOAI[u.loai],B=this.biet[u.phe],h=u.xe?2.3:u.cho?.cs!=null?1.9:u.dung>.5?1.6:1.2;u.thay=[]
    for(const e of this.dv){if(e.phe===u.phe||e.hp<=0||e.viec.k==='guc')continue;const d=xa(u,e),ban=this.t-e.banLuc<2;let R=L.mat*(e.xe||ban?1:.78);if(d>R)continue
      if(!this.thayNhau(u.x,u.z,h,e.x,e.z,e.xe?2.1:1.4,ban?16:d<20?11:6))continue
      const cu=B.get(e.id);if(!cu||this.t-cu.t>14){const nong=this.doe(u.phe,14).some(k=>xa(k,e)<40);if(!nong){this.sk.push({k:'thay',id:u.id,phe:u.phe,x:e.x,z:e.z});if(u.loai==='binh'){this.hieu(u,'chi',e.x,e.z)}this.noi(u,e.xe?'Thiết giáp địch!':'Bộ binh địch!',2,9)}}
      B.set(e.id,{id:e.id,x:e.x,z:e.z,t:this.t,loai:e.loai,a:e.a,hp:e.hp,v:Math.abs(e.v||0),lui:!!e.dangLui});u.thay.push(e.id)}
  }

  // ==================== TIỂU ĐOÀN XE TĂNG ====================
  // Chọn chỗ bắn: ưu tiên chỗ thấy địch mà thân xe khuất sau gờ đất
  timBan(u,o){
    const ds=(o.ds.length?o.ds:[-.45,0,.45].map(g=>{const a=Math.atan2(o.hx,o.hz)+g;return{x:kep(o.tam.x+Math.sin(a)*48,4,W-4),z:kep(o.tam.z+Math.cos(a)*48,4,H-4),ao:1}})).slice().sort((a,b)=>xa(a,u)-xa(b,u)).slice(0,5),R=o.R,tam=o.tam;let tot=null
    const ban=this.dv.filter(a=>a!==u&&a.phe===u.phe&&a.xe&&a.hp>0&&xa(a,tam)<R+16).map(a=>a.vt||a.mt||a)
    for(let z=tam.z-R;z<=tam.z+R;z+=4)for(let x=tam.x-R;x<=tam.x+R;x+=4){const q={x:x+(this.r()-.5)*2,z:z+(this.r()-.5)*2};if((q.x-tam.x)**2+(q.z-tam.z)**2>R*R||!this.thoang(0,q.x,q.z)||trenCau(q.x,q.z,1))continue
      let p=-xa(u,q)*(o.di??.5)-(this.gia[0][this.o(q.x,q.z)]-1)*3;if(o.tien){const tb=xa(u,o.tien)-xa(q,o.tien);if(tb<5)continue;p+=Math.min(tb,22)*1.1}
      if(ban.some(a=>xa(a,q)<6.5))continue;for(const a of ban){const d=xa(a,q);if(d<10)p-=(10-d)*3}
      let thay=0,ho=0,hd=0;for(const e of ds){const d=xa(q,e),t=d<62&&this.thayNhau(q.x,q.z,2.1,e.x,e.z,1.3,8,true),l=this.thayNhau(e.x,e.z,2.1,q.x,q.z,.7,11,true);if(t){thay++;if(!l)hd++;p+=e.x===o.mx?6:0}if(l){ho++}if(d<16&&!e.ao)p-=22;if(o.suon&&e.a!==undefined&&Math.cos(Math.atan2(q.x-e.x,q.z-e.z)-e.a)<.4)p+=9}
      const n=ds.length;p+=thay/n*(o.giau?6:26)-ho/n*(o.giau?26:15)+hd/n*24+(o.giau&&this.trongR(q.x,q.z)?16:0);if(!tot||p>tot.p)tot={p,x:q.x,z:q.z,thay,ho,hd}}
    if(!tot)return null;const e=tamCua(ds),d=xa(tot,e)||1;tot.hx=(e.x-tot.x)/d;tot.hz=(e.z-tot.z)/d
    // chỗ thụt vào để nạp đạn: lùi sau gờ đất, hoặc nép sau góc nhà, bìa rừng, xác xe; càng gần càng tốt
    if(tot.thay){let nd=1e9;for(const g of[Math.PI,Math.PI*.78,-Math.PI*.78,Math.PI*.55,-Math.PI*.55])for(let k=3;k<=9.5;k+=1.3){const f=Math.atan2(tot.hx,tot.hz)+g,x=tot.x+Math.sin(f)*k,z=tot.z+Math.cos(f)*k,p=k+(g===Math.PI?0:1.6);if(p>=nd||!this.thoang(0,x,z))break;if(!ds.some(e=>this.thayNhau(e.x,e.z,2.1,x,z,1.7,8,true))){tot.n={x,z};nd=p;break}}}
    return tot
  }
  xeToi(u,x,z,o={}){const p=o.p||this.timDuong(0,u.phe,u,x,z,o.K??1.2);if(!p)return false;u.duong=p;u.di=0;u.kieu=o.kieu||'tien';u.vt=o.vt||null;u.mt={x:p[p.length-1][0],z:p[p.length-1][1]};u.dangLui=o.kieu==='lui';u.tocMax=o.toc||1;u.diLuc=this.t;return true}
  vaoViTri(u,v,o={}){if(!v)return false;return this.xeToi(u,v.x,v.z,{...o,vt:v})}
  dungXe(u){u.duong=null;u.dangLui=false}
  nghiTang(b,us){
    const v=b.viec,c=tamCua(us),ds=this.doe(b.phe,11).filter(e=>xa(e,c)<86),thay=us.some(u=>u.thay.length),trung=us.some(u=>this.t-u.trungLuc<2.5),nong=thay&&ds.length>0||trung;b.dich=ds;b.tam=c;b.nong=nong;if(nong)b.nongLuc=this.t
    const den={x:v.x,z:v.z},hx=v.hx??(b.phe?-1:1),hz=v.hz??0
    // xe trọng thương tự lui ra sau, xe khác ở lại che
    for(const u of us)if(u.hp<36&&!u.thuong&&v.k!=='xung'&&us.length>1&&ds.length){u.thuong=this.t;const e=tamCua(ds),d=xa(u,e)||1;let t=null;for(const k of[34,26,18]){const x=kep(u.x+(u.x-e.x)/d*k,5,W-5),z=kep(u.z+(u.z-e.z)/d*k,5,H-5);if(this.thoang(0,x,z)){t={x,z};break}}
      if(t){this.xinKhoi(u,ds);this.xeToi(u,t.x,t.z,{kieu:'lui',K:3});this.noi(u,'Trúng nặng, lùi ra sau!',4);const g=us.find(a=>a!==u&&!a.thuong);if(g)this.noi(g,'Để tôi che!',2)}}
    const ok=us.filter(u=>!u.thuong);const L=ok.length?ok:us
    // bị bắn từ hông: quay giáp trước về phía đó và đổi thế đứng
    for(const u of L)if(u.hoSuon&&this.t-u.hoSuon<1&&this.t>(u.doiLuc??0)&&v.k!=='xung'){u.doiLuc=this.t+7;this.noi(u,'Địch bên hông! Quay giáp trước!',4,4);if(!u.duong||u.kieu==='cot'){if(this.r()<.6)this.xinKhoi(u,ds);this.vaoViTri(u,this.timBan(u,{tam:u,R:14,ds,hx,hz,di:.8}),{K:2})}}
    const toi=L.filter(u=>xa(u,den)<15).length>=L.length*.6;b.den=toi&&!L.some(u=>u.duong)
    if(ds.length&&!['xung','lui','hanhquan'].includes(v.k))for(const u of L)if(!u.duong&&!u.vt&&this.t>(u.choLuc??0)){u.choLuc=this.t+3;this.vaoViTri(u,this.timBan(u,{tam:u,R:15,ds,hx,hz,di:.6}),{K:1.5});break} // đang chạm địch thì không ai đứng ì giữa bãi trống
    if(v.k==='hanhquan'){
      if(v.kin&&trung&&ds.length&&this.t>(b.khoiT??0)){b.khoiT=this.t+9;const u=L.find(u=>u.khoi>0);if(u&&this.xinKhoi(u,ds))this.noi(u,'Thả khói, lách tiếp!',4)}
      if(nong&&!(v.kin&&ds.every(e=>xa(e,c)>(trung?35:25)))){ // chạm địch: đang hàng dọc thì xòe ra
        v.k=v.sau||'danh';b.xoe=this.t;this.noi(L[0],v.kin?'Lộ rồi! Triển khai!':'Chạm địch! Xòe đội hình!',5);if(trung)this.xinKhoi(L[0],ds);for(const u of L)this.vaoViTri(u,this.timBan(u,{tam:u,R:15,ds,hx,hz,di:.7}),{K:1});b.luotT=this.t+2.5;return}
      if(!v.ra){const p=v.p||this.timDuong(0,b.phe,c,v.x,v.z,v.kin?6:.8);if(!p){v.k='danh';return}v.p=p;v.ra=1;const f=p[Math.min(1,p.length-1)];L.sort((a,b)=>xa(a,{x:f[0],z:f[1]})-xa(b,{x:f[0],z:f[1]}));L.forEach((u,i)=>{u.cot=i;u.truoc=i?L[i-1].id:null;const q=p.map(a=>[...a]);if(i){const e=q[q.length-1],k=q.length>1?q[q.length-2]:[u.x,u.z],d=Math.hypot(e[0]-k[0],e[1]-k[1])||1;q[q.length-1]=[kep(e[0]-(e[0]-k[0])/d*4*i+(e[1]-k[1])/d*(i%2?7:-7),4,W-4),kep(e[1]-(e[1]-k[1])/d*4*i-(e[0]-k[0])/d*(i%2?7:-7),4,H-4)]}this.xeToi(u,0,0,{p:q,kieu:'cot'})})}
      else if(b.den||!L.some(u=>u.duong)){v.k=v.sau||'thu';v.xep=0}
      return}
    if(v.k==='xung'){ // mũi dùi: không dừng, vừa chạy vừa bắn, cả hàng tiến cùng nhau
      if(!v.ra){v.ra=1;const n=L.length;L.sort((a,b)=>(a.x*-hz+a.z*hx)-(b.x*-hz+b.z*hx));L.forEach((u,i)=>{const s=(i-(n-1)/2)*8.5;u.truoc=null;this.xeToi(u,kep(v.x-hz*s,5,W-5),kep(v.z+hx*s,5,H-5),{kieu:'xung',K:0,toc:1})});this.noi(L[0],'Mũi dùi, xung phong! Không dừng lại!',5)}
      const xaN=Math.max(...L.map(u=>xa(u,den)));for(const u of L)u.tocMax=xa(u,den)<xaN-9?.62:1
      if(!L.some(u=>u.duong)){v.k='thu';v.xep=0}return}
    if(v.k==='lui'){ // lùi thay nhau: xe yếu đi trước, một xe ở lại bắn che
      if(!v.ra){v.ra=1;this.noi(L[0],v.gia?'Rút! Kéo chúng theo!':'Lùi từng xe, giữ mặt trước về phía địch!',5);this.xinKhoi(L[0],ds)}
      const S=us.slice().sort((a,b)=>a.hp-b.hp);S.forEach((u,i)=>{if(u.luiXong===v||u.duong&&u.kieu==='lui')return;const sau=S.slice(0,i).every(a=>xa(a,u)>13||a.luiXong===v);if(i&&!sau&&this.t-(v.t0??=this.t)<7)return;u.luiXong=v;const s=(i-1)*9,gan=ds.some(e=>xa(e,u)<66);this.xeToi(u,kep(v.x-hz*s,5,W-5),kep(v.z+hx*s,5,H-5),{kieu:gan?'lui':'tien',K:2})})
      if(!us.some(u=>u.duong)&&S.every(u=>u.luiXong===v)){v.k='thu';v.xep=0}return}
    if(v.k==='danh'){ // tiến từng nấc: một xe nhảy lên thế đất mới, hai xe đứng bắn che
      const gan=ds.filter(e=>xa(e,den)<34||xa(e,c)<60);if(b.den&&!ds.some(e=>xa(e,den)<30)){v.k='thu';v.xep=0;return}
      if(!gan.length&&!nong){if(this.t-(b.nongLuc??-9)>3&&!L.some(u=>u.duong)&&!toi){L.forEach((u,i)=>{const s=(i-(L.length-1)/2)*9;this.xeToi(u,kep(v.x-hz*s-hx*Math.abs(s)*.4,5,W-5),kep(v.z+hx*s-hz*Math.abs(s)*.4,5,H-5),{kieu:'tien',K:1.5,toc:.8})})}return}
      const dang=L.filter(u=>u.duong&&u.bac);if(dang.length&&this.t-b.luotT<9){return}
      if(L.some(u=>u.duong&&!u.bac&&xa(u,den)>14)&&nong)for(const u of L)if(u.duong&&!u.bac&&this.t-u.diLuc>1){this.dungXe(u);this.vaoViTri(u,this.timBan(u,{tam:u,R:11,ds:gan,hx,hz,di:.9}))}
      for(const u of L)u.bac=0;if(this.t<(b.luotT??0)+(v.manh?1.2:2.6))return;b.luotT=this.t
      const xep=L.filter(u=>this.t-u.trungLuc>1.2).sort((a,z)=>xa(z,den)-xa(a,den)),n=v.manh&&L.length>2?2:1;let di=0
      for(const u of xep){if(di>=n)break;const t=this.timBan(u,{tam:u,R:28,ds:gan.length?gan:ds,hx,hz,tien:den,di:.25,suon:1});if(t&&this.vaoViTri(u,t,{K:1.5})){u.bac=1;di++}}
      if(di){const u=L.find(u=>u.bac),y=L.find(u=>!u.bac);if(u&&y&&gan.length)this.noi(y,`Xe ${u.i+1} vọt lên, chúng tôi bắn che!`,3,6)}
      else if(xep[0]&&!toi){const u=xep[0],d=xa(u,den)||1;this.xeToi(u,kep(u.x+(den.x-u.x)/d*15,5,W-5),kep(u.z+(den.z-u.z)/d*15,5,H-5),{K:1.5});u.bac=1}
      return}
    // thu / ghim: chiếm thế đất tốt nhất quanh chỗ được giao, đổi chỗ khi hướng đe dọa đổi
    const e=ds.length?tamCua(ds):null,g=e?Math.atan2(e.x-c.x,e.z-c.z):Math.atan2(hx,hz),doiH=v.g!==undefined&&Math.abs(gocN(g-v.g))>.8&&this.t-(v.xepT??0)>7
    if(!v.xep||doiH||v.k==='ghim'&&ds.length&&!thay&&this.t-v.xepT>10){if(v.xep&&doiH)this.noi(L[0],'Địch đổi hướng, xoay trận địa!',4);v.xep=1;v.g=g;v.xepT=this.t;const O=L.filter(u=>!this.giuU(u,g));for(const u of O){u.vt=null;u.mt=null}for(const u of O){const t=this.timBan(u,{tam:den,R:v.R||18,ds:v.k==='ghim'&&ds.length?ds:ds.filter(q=>xa(q,den)<80),hx,hz,di:.3,giau:v.giau});if(t)this.vaoViTri(u,t,{K:v.kin||v.giau?4:1.2})}}
    if(v.xep)b.den=!L.some(u=>u.duong)
  }

  giuU(u,g){const C=u.u!=null&&u.u>=0?this.cs[u.u]:null;return!!C&&!C.hong&&!u.thuong&&xa(u,C)<3.2&&C.hx*Math.sin(g)+C.hz*Math.cos(g)>.2} // ụ đang đắp hoặc đã xong mà địch vẫn ở phía trước: ở yên trong ụ
  trongU(u,g){const C=u.u!=null&&u.u>=0?this.cs[u.u]:null;return!!C&&!C.hong&&C.p>=1&&xa(u,C)<2.6&&(g===undefined||C.hx*Math.sin(g)+C.hz*Math.cos(g)>.4)}
  // ==================== TỪNG CHIẾC XE ====================
  lamXe(u){
    const L=LOAI[u.loai],b=u.td;u.nap-=DT;if(this.t<(u.choang||0)){u.nap=Math.max(u.nap,.8);if(!u.keuC||this.t>u.keuC){u.keuC=this.t+12;this.noi(u,'Choáng quá! Không nghe thấy gì!',4,6)}this.dung(u,u.a);return}if(u.loai==='phao')return this.lamPhao(u);if(u.loai==='rk')return this.lamRocket(u);if(u.loai==='pk')return lamPK(this,u)
    // 1. chọn mục tiêu: xe đang hở sườn, sắp hỏng, gần; cả tiểu đoàn dồn hỏa lực
    if((this.tick+u.id)%4===0){let m=null,mp=-1e9;for(const id of u.thay){const e=this.dv[id];if(e.hp<=0||e.viec.k==='guc')continue;const d=xa(u,e);if(d>L.tam||u.loai==='chihuy'&&e.xe)continue;let p=-d*.5;if(e.xe){p+=40+(100-e.hp)*.35;const g=Math.cos(Math.atan2(u.x-e.x,u.z-e.z)-e.a);p+=g<.5?26:0;if(e.dich===u.id)p+=10;if(b.mucTieu===id)p+=12}else p+=e.vai==='at'?34:d<30?26:8;if(u.dich===id)p+=9;if(p>mp)mp=p,m=id}
      if(m!==u.dich&&m!==null&&u.loai==='tang')b.mucTieu=m;u.dich=m}
    const giu=b.viec?.giuLua&&!b.lo;let e=u.dich!=null?this.dv[u.dich]:null;if(e&&(e.hp<=0||e.viec.k==='guc'))e=u.dich=null
    // 2. tháp pháo: bám mục tiêu, không có thì chia nhau canh các hướng
    let ga;if(e)ga=Math.atan2(e.x-u.x,e.z-u.z);else{const k=u.duong?[0,-.95,.95][u.cot??u.i]??0:[0,-.7,.7][u.i]??0;let g=u.a;if(!u.duong&&b.dich?.length){const c=tamCua(b.dich);g=Math.atan2(c.x-u.x,c.z-u.z)}ga=(u.dangLui&&u.duong?u.a:g)+k*(b.dich?.length?.4:1)+Math.sin(this.t*.55+u.id*2)*.28}
    const dq=gocN(ga-u.ta);u.ta=gocN(u.ta+kep(dq,-1.9*DT,1.9*DT)*(e?1:.6))
    // 3. bắn
    if(e&&Math.abs(dq)<.06&&u.nap<=0&&!giu&&u.loai==='tang'&&(e.xe||u.nap<-.2)){const d=xa(u,e);let vuong=false;for(const a of this.dv)if(a!==u&&a.xe&&a.hp>0&&a.phe===u.phe){const f=(a.x-u.x)*Math.sin(u.ta)+(a.z-u.z)*Math.cos(u.ta),l=Math.abs((a.x-u.x)*Math.cos(u.ta)-(a.z-u.z)*Math.sin(u.ta));if(f>2&&f<d-3&&l<2){vuong=true;break}}
      if(!vuong&&this.thayNhau(u.x,u.z,2.2,e.x,e.z,e.xe?1.9:1,14)){u.nap=L.nap*this.tu(.92,1.12);u.banLuc=this.t;u.daBan=(u.daBan||0)+1;const trung=this.r()<(Math.abs(u.v)>1.5?.7:.9),R=this.roi(u,e,trung,d);this.dan.push({tu:u.id,phe:u.phe,dich:e.id,x:u.x,z:u.z,tx:R.x,tz:R.z,t:0,bay:Math.max(.1,d/VDAN.dai),trung,l:'dai'});this.sk.push({k:'banxe',id:u.id,dich:e.id,x:R.x,z:R.z,d,trung})}}
    if(!giu&&this.t>(u.mgLuc??0)){let q=null,qd=u.loai==='chihuy'?36:44;for(const id of u.thay){const a=this.dv[id];if(!a.xe&&a.hp>0&&a.viec.k!=='guc'){const d=xa(a,u);if(d<qd)qd=d,q=a}}u.mgLuc=this.t+(q?.3:.6);if(q&&this.r()<.75){u.banLuc=this.t;this.sk.push({k:'mg',id:u.id,x:q.x+this.tu(-1,1),z:q.z+this.tu(-1,1)});this.banLinh(q,u,.05,30,.1)}}
    // 4. đi
    const v0=L.toc*(u.tocMax||1);if(u.duong){this.theoDuong(u,v0);return}
    const vt=u.vt;if(vt&&vt.n&&b.dich?.length&&b.viec.k!=='xung'){ // nhô lên bắn, thụt xuống nạp đạn
      const len=u.nap<1.15&&!(this.t-u.trungLuc<1.6&&u.nap>.2),d=len?vt:vt.n,k=xa(u,d);if(k>1.1)this.lai(u,d.x,d.z,5.2,!len,Math.atan2(vt.hx,vt.hz));else this.dung(u,Math.atan2(vt.hx,vt.hz));if(!len&&u.nhip!==0){u.nhip=0}else if(len)u.nhip=1;return}
    let g=vt?Math.atan2(vt.hx,vt.hz):b.viec?Math.atan2(b.viec.hx??(u.phe?-1:1),b.viec.hz??0):u.a;const md=this.t-u.trungLuc<5&&u.bi!=null?this.dv[u.bi]:e;if(md&&md.xe)g=Math.atan2(md.x-u.x,md.z-u.z);this.dung(u,g)
    if(u.thuong&&this.t-u.trungLuc>7&&!u.duong){u.hp=Math.min(62,u.hp+1.6*DT);u.sua=this.t;if(u.hp>=60){u.thuong=0;this.noi(u,'Sửa xong, trở lại hàng!',3)}}
  }
  dung(u,g){u.v*=.7;u.x+=Math.sin(u.a)*u.v*DT;u.z+=Math.cos(u.a)*u.v*DT;const d=gocN(g-u.a);if(Math.abs(d)>.07)u.a=gocN(u.a+kep(d,-1.2*DT,1.2*DT))}
  theoDuong(u,vmax){
    const p=u.duong;let q=p[u.di];while(u.di<p.length-1&&Math.hypot(q[0]-u.x,q[1]-u.z)<3.4)q=p[++u.di];const cuoi=u.di===p.length-1,d=Math.hypot(q[0]-u.x,q[1]-u.z)
    if(cuoi&&d<(u.vt?1.3:2.4)){this.dungXe(u);if(u.vt)u.nhip=1;return}
    if(cuoi)vmax=Math.min(vmax,1.5+d*1.3);if(u.kieu==='cot'&&u.truoc!=null){const t=this.dv[u.truoc];if(t.hp>0){const k=xa(t,u);vmax*=k<7.5?.25:k>13?1.12:.98}}else if(u.kieu==='cot')vmax*=.86
    let i=0;if(!u.moc||this.t>=u.moc.t){const m=u.moc;i=m&&m.p===p&&Math.hypot(u.x-m.x,u.z-m.z)<.9;u.moc={x:u.x,z:u.z,t:this.t+1.8,p}}if(i)u.ket=2 // bánh quay mà xe không nhích: cũng là kẹt
    if((Math.abs(u.v)<.5||i)&&this.t-u.diLuc>1.5){if((u.ket+=DT)>1.6){u.ket=0;u.soKet=(u.soKet||0)+1;const n=this.timDuong(0,u.phe,{x:u.x+this.tu(-3,3),z:u.z+this.tu(-3,3)},p[p.length-1][0],p[p.length-1][1],0);if(u.soKet>3||!n){u.soKet=0;this.dungXe(u);return}u.duong=n;u.di=0;u.xuyen=this.t+1.6}}else{u.ket=0;if(Math.abs(u.v)>3)u.soKet=0}
    this.lai(u,q[0],q[1],vmax,u.kieu==='lui')
  }
  // bắn trượt thì đạn đi hụt (đâm xuống trước mặt) hoặc vượt qua (cắm xuống phía sau), lệch ngang ít hơn nhiều
  roi(u,e,trung,d){if(trung)return{x:e.x,z:e.z};const hx=(e.x-u.x)/d,hz=(e.z-u.z)/d,q=this.r()<.45?this.tu(-8,-4):this.tu(5,14),l=this.tu(-2.6,2.6);return{x:kep(e.x+hx*q-hz*l,2,W-2),z:kep(e.z+hz*q+hx*l,2,H-2)}}
  // ---------- MẶT ĐẤT BỊ PHÁ THẬT: hố bom làm đổi độ cao (xe chồm qua, lính nấp được), rừng bị san phẳng thì hết chỗ trốn ----------
  haoHo(x,z,R,sau,lon){
    if(Math.abs(x-suoi(z))<R+4)return;const D=this.dat,goc=D.goc||=D.cao.slice(),n=NX+1;for(let j=Math.max(0,(z-R*1.5)/O|0);j<=Math.min(NZ,(z+R*1.5)/O+1);j++)for(let i=Math.max(0,(x-R*1.5)/O|0);i<=Math.min(NX,(x+R*1.5)/O+1);i++){const u=Math.hypot(i*O-x,j*O-z)/R*(1+(((i*7+j*13+(x|0)*3)%5)-2)*.075),k=j*n+i,h=kep((goc[k]-D.cao[k])/1.5,0,1);if(u<1.5)D.cao[k]=kep(D.cao[k]+(u<1?-sau*(1-u*u)*(1-h*.8):0)+sau*.3*Math.exp(-(((u-1.1)/.22)**2)),goc[k]-1.5,goc[k]+.7)}
    this.sk.push({k:'ho',x,z,R});if(!lon)return
    for(let j=Math.max(0,(z-R*1.7)/O|0);j<=Math.min(NZ-1,(z+R*1.7)/O);j++)for(let i=Math.max(0,(x-R*1.7)/O|0);i<=Math.min(NX-1,(x+R*1.7)/O);i++){const d=Math.hypot((i+.5)*O-x,(j+.5)*O-z),k=j*NX+i;if(d<R*1.6&&D.rung[k]){D.rung[k]=0;this.gia[0][k]=Math.max(1,this.gia[0][k]-1.2)}if(d<R)this.gia[0][k]+=.9}
    for(const c of this.choQuanh(x,z,R*1.5))if(c.cay&&!c.hong){c.hong=1;const s=c.ai!==null&&this.dv[c.ai];if(s&&s.cho===c)this.tra(s)}
    if((this.dsHo||=[]).some(h=>xa(h,{x,z})<R*1.15))return;this.dsHo.push({x,z});for(const[nx,nz]of[[1,0],[-1,0],[0,1],[0,-1]]){const c={x:x+nx*R*.6,z:z+nz*R*.6,nx,nz,thap:true,v:null,ng:0,ho:1,ai:null,id:this.cho.length};c.px=c.x;c.pz=c.z;if(c.x<3||c.z<3||c.x>W-3||c.z>H-3||!this.thoang(1,c.x,c.z))continue;this.cho.push(c);const k=(c.z/GN|0)*GX+(c.x/GN|0);(this.xoCho.get(k)||this.xoCho.set(k,[]).get(k)).push(c)}
  }
  lai(u,tx,tz,vmax,lui,giuH){
    const L=LOAI[u.loai],q=this.cuaCau(u,tx,tz);if(q)[tx,tz]=q;let g=Math.atan2(tx-u.x,tz-u.z);const fx=Math.sin(g),fz=Math.cos(g)
    for(const a of this.dv)if(a.xe&&a!==u&&a.hp>0){const dx=a.x-u.x,dz=a.z-u.z;if(dx*dx+dz*dz>81)continue;const f=dx*fx+dz*fz,l=dx*fz-dz*fx;if(f<.5||Math.abs(l)>3.7)continue;const cung=(Math.sin(a.a)*fx+Math.cos(a.a)*fz)*a.v;if(cung>1.5&&a.phe===u.phe)vmax=Math.min(vmax,f<6?cung*.8:cung+1);else{g+=(l>=0?-1:1)*(f<6?.85:.45);if(f<5)vmax*=.6}}
    const k=this.gia[0][this.o(u.x,u.z)];vmax*=k<.8?1.18:k>2?.62:1
    const h=lui?g+Math.PI:g,d=gocN(h-u.a),e=Math.abs(d);if(!(giuH!=null&&e>1.2))u.a=gocN(u.a+kep(d,-L.quay*DT,L.quay*DT));let v=e>1?.0:vmax*(1-e*.65);if(lui)v=-v*.8;u.v+=kep(v-u.v,-13*DT,7.5*DT);u.x+=Math.sin(u.a)*u.v*DT;u.z+=Math.cos(u.a)*u.v*DT
    if(Math.abs(u.v)>1)for(const w of this.vat)if(!w.vo&&w.loai!=='nha'&&w.loai!=='da'&&Math.abs(u.x-w.x)<w.w/2+1.3&&Math.abs(u.z-w.z)<w.d/2+1.3)this.sapVat(w,u)
  }
  sapVat(w){w.vo=1;w.h=w.loai==='nha'?1.4:.3;this.khacVat(w);if(w.loai==='nha'&&this.dangLoat)this.dangLoat.nha=(this.dangLoat.nha||0)+1;this.sk.push({k:'sap',id:w.id,x:w.x,z:w.z,loai:w.loai});for(const c of this.cho)if(c.v===w){if(w.loai==='nha'){c.thap=true;c.px=c.x;c.pz=c.z}else c.hong=1}for(const s of this.dv)if(s.cho?.hong)this.tra(s)}
  // ---------- pháo binh ----------
  // Pháo không tự vệ được trước xe tăng: biết địch đang áp sát là gập càng rút, chưa yên thì chưa quay lại
  rutPhao(b,us){
    const c=b.tam,f=b.phe,gan=this.doe(f,7).filter(e=>xa(e,c)<(e.loai==='tang'?52:e.loai==='binh'?27:0));if(gan.length){b.yenT=this.t+12;if(this.t<(b.rutT??0))return true;b.rutT=this.t+5;const e=tamCua(gan),d=xa(e,c)||1,nha=CAN_CU[f],dn=xa(nha,c)||1;let hx=(c.x-e.x)/d+(nha.x-c.x)/dn*.8,hz=(c.z-e.z)/d+(nha.z-c.z)/dn*.8;const l=Math.hypot(hx,hz);if(l<.3){hx=-(c.z-e.z)/d;hz=(c.x-e.x)/d}else{hx/=l;hz/=l}
      let di=0;for(const u of us){u.gian=null;for(const k of[30,22,14]){const x=kep(u.x+hx*k-hz*(u.i-.5)*4,6,W-6),z=kep(u.z+hz*k+hx*(u.i-.5)*4,6,H-6);if(xa(u,{x,z})>7&&this.thoang(0,x,z)&&this.xeToi(u,x,z,{K:4})){di=1;break}}}
      if(di&&this.t>(b.keuT??0)){b.keuT=this.t+18;b.hang.length=0;this.noi(us[0],gan[0].loai==='tang'?'Tăng địch tới gần! Gập càng, rút pháo!':'Bộ binh địch áp sát! Rút pháo!',6);this.sk.push({k:'rutphao',id:us[0].id,x:us[0].x,z:us[0].z})}return true}
    return this.t<(b.yenT??0)
  }
  nghiPhao(b,us){const v=b.viec;b.tam=tamCua(us);b.den=!us.some(u=>u.duong);if(this.rutPhao(b,us))return;for(const u of us){const m={x:kep(v.x-(v.hz??0)*(u.i-.5)*11+(u.lx||0),5,W-5),z:kep(v.z+(v.hx??1)*(u.i-.5)*11+(u.lz||0),5,H-5)};if(xa(u,m)>8&&!u.duong&&!(b.hang.length&&xa(u,m)<26))this.xeToi(u,m.x,m.z,{K:2})}}
  lamPhao(u){
    const b=u.td,h=b.hang;if(u.duong){u.nang=0;this.theoDuong(u,LOAI.phao.toc);u.ta=gocN(u.ta+kep(gocN(u.a-u.ta),-.1,.1));return}this.dung(u,u.a);const m=h[0];if(!m){u.nang=Math.max(0,(u.nang||0)-DT);return}
    const g=gocN(Math.atan2(m.x-u.x,m.z-u.z)-u.ta);u.ta=gocN(u.ta+kep(g,-1.3*DT,1.3*DT));u.nang=Math.min(1,(u.nang||0)+DT*1.2);if(Math.abs(g)>.08||u.nang<1||u.nap>0)return
    const a=this.r()*6.2832,q=Math.sqrt(this.r())*m.r,x=kep(m.x+Math.cos(a)*q,2,W-2),z=kep(m.z+Math.sin(a)*q,2,H-2);u.nap=LOAI.phao.nap*(m.loai==='khoi'?.6:1);u.banLuc=this.t;if(m.thu)m.thu(x,z);this.phao.push({id:this.phaoId=(this.phaoId||0)+1,x,z,x0:u.x,z0:u.z,t:0,bay:bayPhao(xa(u,{x,z})),loai:m.loai,phe:u.phe,tu:u.id});this.sk.push({k:'banphao',id:u.id,x,z});m.n--;if(m.n<=0)h.shift()
    if((u.dem=(u.dem||0)+1)>=5){u.dem=0;u.lx=this.tu(-13,13);u.lz=this.tu(-13,13);const x=kep(u.x+(this.r()<.5?-1:1)*this.tu(9,14),6,W-6),z=kep(u.z+(this.r()<.5?-1:1)*this.tu(9,14),6,H-6);if(this.thoang(0,x,z)&&this.xeToi(u,x,z,{K:2}))this.noi(u,'Bắn xong, dời trận địa!',2,12)}
  }
  // Pháo hàng loạt: phóng cả giàn trong hai giây rồi CHẠY NGAY, vì khói lửa đã chỉ chỗ cho pháo địch
  lamRocket(u){
    const b=u.td,m=b.hang[0];if(u.duong){u.nang=Math.max(0,(u.nang||0)-DT);this.theoDuong(u,LOAI.rk.toc);u.ta=gocN(u.ta+kep(gocN(u.a-u.ta),-.12,.12));return}this.dung(u,u.a);if(!u.gian&&(!m||u.nap>0||m.xong?.includes(u.id))){u.nang=Math.max(0,(u.nang||0)-DT*.7);return}
    if(!u.gian){if(!m.loat)this.loat.push(m.loat={sd:b.sd.id,phe:u.phe,x:m.x,z:m.z,con:0,het:this.t+9,xe:0,linh:0});u.gian={m,n:NRK,t:0};(m.xong||=[]).push(u.id);if(m.xong.length>=Math.min(m.n,this.song(b).length))b.hang.shift()}const G=u.gian,g=gocN(Math.atan2(G.m.x-u.x,G.m.z-u.z)-u.ta);u.ta=gocN(u.ta+kep(g,-1.6*DT,1.6*DT));u.nang=Math.min(1,(u.nang||0)+DT*1.3);if(Math.abs(g)>.08||u.nang<1||(G.t-=DT)>0)return
    G.t=.1;G.n--;const i=NRK-1-G.n,Lm=xa(u,G.m)||1,fx=(G.m.x-u.x)/Lm,fz=(G.m.z-u.z)/Lm,q=(i/(NRK-1)*2-1)*G.m.r+this.tu(-1.5,1.5),l=(((i*7+u.i*3)%NRK)/(NRK-1)*2-1)*G.m.r*.82+this.tu(-1.3,1.3),x=kep(G.m.x+fx*q-fz*l,2,W-2),z=kep(G.m.z+fz*q+fx*l,2,H-2);G.m.loat.con++;u.banLuc=this.t;this.phao.push({id:this.phaoId=(this.phaoId||0)+1,x,z,x0:u.x,z0:u.z,t:0,bay:bayRk(xa(u,{x,z})),loai:'rk',phe:u.phe,tu:u.id,loat:G.m.loat});this.sk.push({k:'phongrk',id:u.id,x,z,mx:G.m.x,mz:G.m.z,dau:i===0})
    if(G.n<=0){u.gian=null;u.nap=LOAI.rk.nap;for(let k=0;k<8;k++){const c=this.r()*6.2832,X=kep(u.x+Math.sin(c)*25,6,W-6),Z=kep(u.z+Math.cos(c)*25,6,H-6);if(this.thoang(0,X,Z)&&this.xeToi(u,X,Z,{K:2})){u.lx=X-(b.viec.x-(b.viec.hz??0)*(u.i-.5)*11);u.lz=Z-(b.viec.z+(b.viec.hx??1)*(u.i-.5)*11);break}}this.noi(u,'Phóng xong, chạy ngay!',4,8)}
  }
  // Một loạt oanh tạc / một dải bom xong thì đếm lại: cháy mấy xe, gục mấy lính, sập mấy công sự
  baoLoat(){this.loat=this.loat.filter(L=>{if(L.con>0||this.t<L.het)return true;const c=[L.xe&&`cháy ${L.xe} xe`,L.linh&&`gục ${L.linh} lính`,L.cs&&`sập ${L.cs} công sự`,L.nha&&`đổ ${L.nha} nhà`].filter(Boolean).join(', ');if(!c)return false;this.sk.push({k:'ketqua',phe:L.phe,x:L.x,z:L.z,c:c[0].toUpperCase()+c.slice(1),bom:!!L.bom,n:L.xe*2+L.linh});return false})}
  // ---------- đạn đang bay, khói, bom ----------
  datBay(){
    for(const k of this.khoi){k.t+=DT;k.r=k.R*Math.min(1,k.t/1.6)*(k.t>k.dai-4?Math.max(0,(k.dai-k.t)/4):1)}this.khoi=this.khoi.filter(k=>k.t<k.dai)
    this.dan=this.dan.filter(d=>{d.t+=DT;if(d.t<d.bay)return true;const e=this.dv[d.dich],u=this.dv[d.tu];let x=e.x,z=e.z;if(xa(e,{x:d.tx,z:d.tz})>5)d.trung=false;if(!d.trung){x=d.tx;z=d.tz}
      if(e.xe&&d.trung&&e.hp>0&&chanU(this,e,d))return false;if(e.xe&&d.trung&&e.hp>0){const g=Math.cos(Math.atan2(d.x-e.x,d.z-e.z)-e.a),m=g>.5?'truoc':g<-.766?'sau':'suon';this.sk.push({k:'trungxe',id:e.id,tu:d.tu,m,x,z,rk:d.l==='rk'});this.trungXe(e,GOC[m]*(d.l==='rk'?1.45:1)*(e.loai==='tang'?1:2),u,m)}
      else{this.sk.push({k:'no',x,z,to:0});this.vuNo(x,z,d.l==='rk'?1.8:3,d.l==='rk'?25:44,u);}return false})
    this.phao=this.phao.filter(p=>{p.t+=DT;if(p.t<p.bay)return true;if(p.loai==='khoi')this.nemKhoi(null,p.x,p.z,7);else if(p.loai==='rk'){this.sk.push({k:'no',x:p.x,z:p.z,to:0,rk:1});this.sk[this.sk.length-1].ro=1;this.dangLoat=p.loat;this.vuNo(p.x,p.z,5.4,78,this.dv[p.tu],34,2);this.dangLoat=null;p.loat.con--;p.loat.het=this.t+1.1;this.ho5=(this.ho5||0)+1;if(this.ho5%3===0)this.haoHo(p.x,p.z,1.9,.3)}else{this.sk.push({k:'no',x:p.x,z:p.z,to:1});this.vuNo(p.x,p.z,6,76,this.dv[p.tu],38);this.haoHo(p.x,p.z,2.3,.42)}return false})
    this.bom=this.bom.filter(p=>{if(this.t<p.luc)return true;this.sk.push({k:'no',x:p.x,z:p.z,to:2});const L=p.loat;this.dangLoat=L;this.vuNo(p.x,p.z,9.5,170,null,118,1);this.dangLoat=null;if(L){L.con--;L.het=this.t+1.3;L.x+=(p.x-L.x)*.25;L.z+=(p.z-L.z)*.25}this.haoHo(p.x,p.z,4.5,1.25,1);return false}) // quân đang chạy chỉ chịu một nửa
  }
  vuNo(x,z,R,st,tu,xe=0,bom=0){
    for(const u of this.dv){if(u.hp<=0)continue;const d=Math.hypot(u.x-x,u.z-z);if(d>R*1.6)continue;const k=kep(1.25-d/R,0,1);if(u.xe){if(bom===1&&d<13)u.choang=this.t+this.tu(2.6,4.6);if(bom===2&&d<9)u.choang=Math.max(u.choang||0,this.t+this.tu(1.2,2.4));if(xe&&k>0)this.trungXe(u,xe*k*k*(bom===1&&Math.abs(u.v)>3?.5:1)*(bom===2&&u.loai==='tang'?.62:1)*(this.trongU(u)?[.75,1,.45][bom]:1),tu,'noc');if(xe)u.biPhao=this.t}else{const c=u.cho?.cs!=null&&xa(u,u.cho)<1.5?[.3,.85,.12][bom]:u.cho&&u.dung<.5?[.38,.5,.62][bom]:u.viec.k==='lan'?.4:1;if(bom===2&&k>0)u.ap=1;u.ap=Math.min(1,u.ap+.5);if(k>0)this.trungLinh(u,st*k*c*this.tu(.6,1.2),tu)}}
    noCS(this,x,z,bom===1?8:xe?4.6:2.4,bom===1?130:bom===2?4:xe?21:6)
    for(const w of this.vat)if(w.loai==='nha'&&!w.vo){const d=Math.max(Math.abs(w.x-x)-w.w/2,Math.abs(w.z-z)-w.d/2);if(d<R*.45){w.hp-=st*(bom===1?1.15:bom===2?.2:xe?.7:.5);if(w.hp<=0)this.sapVat(w);else if(w.hp<100&&!w.hu){w.hu=1;this.sk.push({k:'hu',id:w.id,x:w.x,z:w.z})}}}
      else if(!w.vo&&w.loai!=='da'&&w.loai!=='nha'&&xe){const d=Math.max(Math.abs(w.x-x)-w.w/2,Math.abs(w.z-z)-w.d/2);if(d<R*(bom===1?.75:.3)&&(w.hp-=bom===1?99:bom===2?16:30)<=0)this.sapVat(w)} // tường, bao cát, rào, đống rơm
  }
  trungXe(e,st,u,m){
    if(e.hp<=0)return;e.hp-=st;e.trungLuc=this.t;if(u){e.bi=u.id;if(m==='suon'||m==='sau')e.hoSuon=this.t;if(!this.biet[e.phe].has(u.id)||this.t-this.biet[e.phe].get(u.id).t>3)this.biet[e.phe].set(u.id,{id:u.id,x:u.x+this.tu(-3,3),z:u.z+this.tu(-3,3),t:this.t,loai:u.loai,a:u.a,hp:u.hp})}
    if(e.hp<=0){e.hp=0;this.mat[e.phe]+=e.loai==='tang'?3:2;if(this.dangLoat&&e.phe!==this.dangLoat.phe)this.dangLoat.xe++;if(u)u.kill++;this.sk.push({k:'noxe',id:e.id,x:e.x,z:e.z,phe:e.phe});this.vuNo(e.x,e.z,2.6,30,null);const o=this.o(e.x,e.z);e.oXac=o;this.gia[0][o]+=8;this.xac=this.xac||[];this.xac.push(e);if(e.loai==='chihuy')e.td.sd.matTuong=this.t
      if(this.r()<.55&&e.loai==='tang')this.sk.push({k:'kip',x:e.x,z:e.z,phe:e.phe})
      const b=e.td.us.find(a=>a.hp>0);if(b&&u&&e.loai==='tang')this.noi(b,m==='sau'||m==='suon'?'Mất một xe, địch ở bên sườn!':'Mất một xe rồi!',4)}
  }
  // đang ở trên cầu mà đích nằm ngoài cầu: ra tới hẳn đầu cầu rồi mới cua, không tì vào lan can
  cuaCau(u,x,z){const k=trenCau(u.x,u.z);if(!k||Math.abs(k.l)>k.c.dai+1)return null;const c=k.c,dx=x-c.x,dz=z-c.z,l=dx*c.hx+dz*c.hz,n=dz*c.hx-dx*c.hz,h=c.rong-(u.xe?1.8:.7);if(Math.abs(l)<=c.dai&&Math.abs(n)<=h)return null
    const s=l<0?-1:1,L=s*(c.dai+(u.xe?3.2:1.8)),N=kep(Math.abs(l)>c.dai?n:k.n,-h+.4,h-.4),m=kep(k.n+(N-k.n)*.6,-h+.4,h-.4);return[c.x+c.hx*L-c.hz*m,c.z+c.hz*L+c.hx*m]}
  // Lan can là thật: đang ở trên cầu thì không lọt ra ngoài, đang lội suối thì không trồi lên qua lan can
  giuCau(){for(const c of CAU)for(const u of this.dv){if(u.hp<=0)continue;const dx=u.x-c.x,dz=u.z-c.z;if(dx*dx+dz*dz>200)continue;const l=dx*c.hx+dz*c.hz;if(Math.abs(l)>c.dai+.4)continue;let n=dz*c.hx-dx*c.hz;const n0=(u.pz-c.z)*c.hx-(u.px-c.x)*c.hz,m=u.xe?1.75:.5,g=n0<0?-1:1;let a=n*g
      if(Math.abs(n0)<c.rong){const h=c.rong-m;if(Math.abs(n)<=h)continue;n=Math.sign(n)*Math.min(c.rong-.3,Math.max(h,Math.abs(n)-.45))}else{const h=c.rong+m+.2;if(a>=h)continue;n=g*Math.max(c.rong+.3,Math.min(h,a+.45))}
      u.x=c.x+c.hx*l-c.hz*n;u.z=c.z+c.hz*l+c.hx*n}
    // xác xe nằm giữa cầu: xe sống tới gần thì ủi nó sát vào lan can, cầu không bao giờ tắc hẳn
    for(const w of this.xac||[]){const k=trenCau(w.x,w.z);if(!k||Math.abs(k.n)>=k.c.rong-1.8||!this.dv.some(u=>u.xe&&u.hp>0&&xa(u,w)<5.2))continue;const s=(k.n||(w.id%2?1:-1))<0?-1:1,n=Math.min(k.c.rong-1.75,Math.abs(k.n)+1.5*DT)*s-k.n;w.x-=k.c.hz*n;w.z+=k.c.hx*n;w.px=w.x;w.pz=w.z}}
  xoGian(){
    const X=this.dv.filter(u=>u.xe&&u.hp>0);for(let i=0;i<X.length;i++)for(let j=i+1;j<X.length;j++){const a=X[i],b=X[j],dx=b.x-a.x,dz=b.z-a.z,q=dx*dx+dz*dz;if(q>25||q<1e-6)continue;const d=Math.sqrt(q),l=(5-d)*(d>3.1&&(this.t<(a.xuyen??0)||this.t<(b.xuyen??0))?.12:.4),ka=a.duong?.6:.4;a.x-=dx/d*l*ka;a.z-=dz/d*l*ka;b.x+=dx/d*l*(1-ka);b.z+=dz/d*l*(1-ka)}
    for(const u of X){for(const w of this.xac||[]){const d=xa(u,w);if(d<3.9&&d>.01){u.x+=(u.x-w.x)/d*(3.9-d)*.35;u.z+=(u.z-w.z)/d*(3.9-d)*.35}}if(!this.thoang(0,u.x,u.z)){const o=this.oTrong(0,u.x,u.z);if(o>=0){const x=(o%NX+.5)*O,z=((o/NX|0)+.5)*O,d=Math.hypot(x-u.x,z-u.z)||1;u.x+=(x-u.x)/d*Math.min(d,.35);u.z+=(z-u.z)/d*Math.min(d,.35)}}}
    for(const s of this.dv)if(!s.xe&&s.hp>0){for(const u of X){const dx=s.x-u.x,dz=s.z-u.z,q=dx*dx+dz*dz;if(q<7.3&&q>1e-4){const d=Math.sqrt(q);s.x+=dx/d*(2.7-d)*.5;s.z+=dz/d*(2.7-d)*.5}}}
    const S=this.dv.filter(u=>!u.xe&&u.hp>0&&u.viec.k==='di');for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++){const a=S[i],b=S[j],dx=b.x-a.x,dz=b.z-a.z,q=dx*dx+dz*dz;if(q<1&&q>1e-6){const d=Math.sqrt(q),l=(1-d)*.25;a.x-=dx/d*l;a.z-=dz/d*l;b.x+=dx/d*l;b.z+=dz/d*l}}
  }

  // ==================== TIỂU ĐOÀN BỘ BINH: hai tiểu đội thay nhau ====================
  timCho(s,ds,o){
    const D=(ds.length?ds:[-.4,0,.4].map(g=>{const a=Math.atan2(o.hx,o.hz)+g;return{x:o.tam.x+Math.sin(a)*32,z:o.tam.z+Math.cos(a)*32,ao:1}})).slice().sort((a,b)=>xa(a,s)-xa(b,s)).slice(0,4),L=this.choQuanh(o.tam.x,o.tam.z,o.R),at=s.vai==='at';let tot=null
    for(const c of L){if(c.hong||c.ai!==null&&c.ai!==s.id)continue;let p=-xa(s,c)*(o.di??.6);if(o.tien){const tb=xa(s,o.tien)-xa(c,o.tien);if(tb<2)continue;p+=Math.min(tb,14)*1.6}if(o.neo)p-=xa(c,o.neo)*.7
      for(const e of D){const d=xa(c,e)||1,k=((e.x-c.x)*c.nx+(e.z-c.z)*c.nz)/d,xe=e.loai==='tang';p+=k>.4?12:-16;if(d<48&&this.thayNhau(c.px,c.pz,1.5,e.x,e.z,1.4,9,true))p+=at===xe?16:7;if(d<(xe?13:7)&&!e.ao)p-=24}
      if(c.cs!=null)p+=this.cs[c.cs].phe===s.phe?26:4;if(c.v?.loai==='nha')p+=5;if(c.ho)p+=7;if(c.cay)p-=4;for(const a of s.td.us)if(a!==s&&a.hp>0&&a.cho){const d=xa(a.cho,c);if(d<1.2)p-=14;else if(d<2.6)p-=3}p+=this.r()*2;if(!tot||p>tot.p)tot={p,c}}
    return tot?.c||null
  }
  thongThang(s,x,z){const n=Math.ceil(Math.hypot(x-s.x,z-s.z)/.9);for(let i=1;i<n;i++)if(this.chan[1][this.o(s.x+(x-s.x)*i/n,s.z+(z-s.z)*i/n)])return false;return true}
  linhToi(s,x,z,o={}){let p=null;const d=Math.hypot(x-s.x,z-s.z);if(d<7&&this.thongThang(s,x,z))p=[[x,z]];else p=this.timDuong(1,s.phe,s,x,z,o.K??1);if(!p)return false;this.tra(s);if(o.cho){s.cho=o.cho;o.cho.ai=s.id;if(o.cho.ho)this.noi(s,'Xuống hố bom, nấp vào đó!',3,8)}s.viec={k:'di',t:0,p,i:0,toc:o.toc??4.4,vi:o.vi};return true}
  raCho(s,c,o={}){return c&&this.linhToi(s,c.x,c.z,{...o,cho:c})}
  danRa(s,b,ds,hx,hz,toi=0){const us=this.song(b).filter(a=>a.to===s.to),n=us.indexOf(s)-(us.length-1)/2,c=tamCua(us),e=ds.length?tamCua(ds):null;if(e){const d=xa(e,c)||1;hx=(e.x-c.x)/d;hz=(e.z-c.z)/d}const x=kep(c.x-hz*n*3.4+hx*toi+this.tu(-.6,.6),3,W-3),z=kep(c.z+hx*n*3.4+hz*toi+this.tu(-.6,.6),3,H-3);return Math.hypot(x-s.x,z-s.z)>1.5&&this.linhToi(s,x,z,{toc:4.8})}
  nghiBinh(b,us){
    const v=b.viec,c=tamCua(us),ds=this.doe(b.phe,9).filter(e=>xa(e,c)<62),nong=us.some(u=>u.thay.length)||us.some(u=>u.ap>.3);b.dich=ds;b.tam=c;b.nong=nong;if(nong)b.nongLuc=this.t;const den={x:v.x,z:v.z},hx=v.hx??(b.phe?-1:1),hz=v.hz??0,tr=us.find(u=>u.vai==='truong')||us[0]
    const ranh=s=>s.viec.k==='dung'||s.viec.k==='nap'||s.viec.k==='di'&&s.viec.vi!=='cuu',to=[us.filter(s=>s.to===0),us.filter(s=>s.to===1)],toi=us.filter(u=>xa(u,den)<13).length>=us.length*.6;b.den=toi&&!us.some(s=>s.viec.k==='di')
    if(v.k==='hanhquan'){
      if(nong&&ds.some(e=>xa(e,c)<52)){v.k=v.sau||'danh';b.buocT=0;this.noi(tr,'Có địch! Tản ra, tìm chỗ nấp!',4);for(const s of us)if(ranh(s))this.raCho(s,this.timCho(s,ds,{tam:s,R:13,hx,hz}),{toc:5})||this.danRa(s,b,ds,hx,hz);return}
      if(!v.ra){v.ra=1;v.p=v.p||this.timDuong(1,b.phe,c,v.x,v.z,v.kin?5:.8);if(!v.p){v.k='danh';return}us.forEach((s,i)=>{const p=v.p.map((q,k)=>{const a=k?v.p[k-1]:[c.x,c.z],d=Math.hypot(q[0]-a[0],q[1]-a[1])||1,l=(s.to?1.7:-1.7);const c2=k===v.p.length-1?Math.min((i%6)*1.7,Math.max(0,d-1)):0;const X=q[0]-(q[1]-a[1])/d*l-(q[0]-a[0])/d*c2,Z=q[1]+(q[0]-a[0])/d*l-(q[1]-a[1])/d*c2;return this.thoang(1,X,Z)?[X,Z]:[q[0],q[1]]});this.tra(s);s.viec={k:'di',t:-(i%6)*.38,p,i:0,toc:3.9,vi:'hq'}})}
      else if(!us.some(s=>s.viec.k==='di')){v.k=v.sau||'thu';v.xep=0}return}
    if(v.k==='theo'){ // đi sau lưng xe tăng, lấy thân xe làm lá chắn
      const xe=this.td[v.xe]?.us.filter(u=>u.hp>0&&!u.thuong)||[];if(!xe.length||ds.some(e=>!e.xe&&e.loai==='binh'&&xa(e,c)<24)||xe.every(u=>!u.duong&&xa(u,den)<22)){v.k='danh';this.noi(tr,'Tản ra khỏi xe, vào vị trí!',3);return}
      us.forEach((s,i)=>{if(!ranh(s))return;const x=xe[i%xe.length],n=i/xe.length|0,l=(n%2?1:-1)*.75,q=3.5+(n>>1)*1.35,m={x:x.x-Math.sin(x.a)*q+Math.cos(x.a)*l,z:x.z-Math.cos(x.a)*q-Math.sin(x.a)*l},d=xa(s,m);if(d>1.2){this.tra(s);s.viec={k:'di',t:0,p:d>14||!this.thongThang(s,m.x,m.z)?this.timDuong(1,s.phe,s,m.x,m.z,1)||[[m.x,m.z]]:[[m.x,m.z]],i:0,toc:d>5?5.2:kep(d*1.6,1.6,4),vi:'theo'}}else if(s.viec.k!=='nap'){s.viec={k:'nap',t:1,pha:'cui'};s.dung=0}});return}
    if(v.k==='danh'){
      const gan=ds.filter(e=>xa(e,den)<30||xa(e,c)<46);if(toi&&!gan.some(e=>xa(e,den)<24)){v.k='thu';v.xep=0;return}
      if(!gan.length){if(!us.some(s=>s.viec.k==='di')&&!toi)us.forEach((s,i)=>{const n=i%6-2.5;if(ranh(s))this.linhToi(s,kep(v.x-hz*n*2.2+(s.to?3:-3)*hx,3,W-3),kep(v.z+hx*n*2.2+(s.to?3:-3)*hz,3,H-3),{toc:3.6,K:1})});return}
      const D=to[b.luot||0],Y=to[1-(b.luot||0)];if(D.some(s=>s.viec.k==='di'&&s.viec.vi==='tien')&&this.t-b.buocT<8)return;if(this.t<(b.buocT||0)+4.2)return
      for(const s of us)if(ranh(s)&&!(s.viec.k==='di')&&(s.viec.k!=='nap'||!s.cho&&this.t>(s.danLuc??0))){s.danLuc=this.t+6;this.raCho(s,this.timCho(s,gan,{tam:s,R:11,hx,hz}),{toc:5})||this.danRa(s,b,gan,hx,hz)}
      b.luot=D.length&&Y.length?1-(b.luot||0):D.length?b.luot||0:1-(b.luot||0);const M=to[b.luot],ap=M.reduce((a,s)=>a+s.ap,0)/(M.length||1);if(ap>.55&&this.t-b.buocT<10)return;b.buocT=this.t
      const m=tamCua(M),e=gan.reduce((a,q)=>xa(a,m)<xa(q,m)?a:q),ho=M.some(s=>this.thayNhau(e.x,e.z,1.8,s.x,s.z,1.4)),kh=us.find(s=>s.khoi>0&&s.viec.k==='nap');if(ho&&kh&&xa(e,m)<48&&this.t>(b.khoiT??0)){b.khoiT=this.t+17;kh.khoi--;const d=xa(m,e)||1,q=Math.min(11,d*.45);kh.viec={k:'nem',t:0,x:m.x+(e.x-m.x)/d*q,z:m.z+(e.z-m.z)/d*q};this.noi(kh,'Ném khói!',3)}
      let n=0;for(const s of M)if(ranh(s)){const q=this.timCho(s,gan,{tam:s,R:17,hx,hz,tien:den,di:.3});if(q&&this.raCho(s,q,{toc:5.2,vi:'tien',K:2})||this.danRa(s,b,[{x:den.x,z:den.z}],hx,hz,Math.min(11,xa(s,den)*.5))){s.viec.vi='tien';s.viec.t=-n*.3-.5;n++}}
      if(n){this.hieu(tr,'tien',den.x,den.z);this.noi(tr,`Tiểu đội ${b.luot+1} vọt lên! Tiểu đội ${2-b.luot} bắn che!`,4,7)}return}
    if(v.k==='lui'){if(!v.ra){v.ra=1;this.noi(tr,'Lùi từng tiểu đội!',4);v.t0=this.t}for(const t of[0,1])if(this.t-v.t0>t*4&&!v['r'+t]){v['r'+t]=1;for(const s of to[t])if(ranh(s))this.raCho(s,this.timCho(s,ds,{tam:den,R:16,hx,hz}),{toc:5,K:2})||this.linhToi(s,den.x+this.tu(-6,6),den.z+this.tu(-6,6),{toc:5})}if(v.r1&&!us.some(s=>s.viec.k==='di')){v.k='thu';v.xep=0}return}
    // thu / ghim: yên thì đào công sự, địch tới thì bỏ xẻng vào vị trí
    if(ds.some(e=>xa(e,c)<50))boXeng(this,b,us,ds)
    const e=ds.length?tamCua(ds):null,g=e?Math.atan2(e.x-c.x,e.z-c.z):Math.atan2(hx,hz),doiH=v.g!==undefined&&Math.abs(gocN(g-v.g))>.9&&this.t-(v.xepT??0)>9
    if(!v.xep||doiH){if(doiH&&v.xep&&e){this.hieu(tr,'chi',e.x,e.z);this.noi(tr,'Chúng vòng sang bên! Đổi hướng!',4)}v.xep=1;v.g=g;v.xepT=this.t;const H1={hx:Math.sin(g),hz:Math.cos(g)};for(const s of us)if(ranh(s)){this.tra(s)}us.forEach((s,i)=>{if(ranh(s)){const q=this.timCho(s,ds,{tam:den,R:v.R||16,...H1,di:.15,neo:den});if(this.raCho(s,q,{toc:xa(s,den)>30?4:3.4,K:1.5}))s.viec.t=-(i%6)*.25;else this.linhToi(s,den.x+this.tu(-5,5),den.z+this.tu(-5,5))}})}
    if(v.k==='thu')xayCS(this,b,us,ds)
  }

  // ==================== TỪNG NGƯỜI LÍNH ====================
  lamLinh(s){
    const v=s.viec;v.t+=DT;if(s.cu&&(s.cu.t+=DT)>1.7)s.cu=null;s.ap=Math.max(0,s.ap-(v.k==='nap'&&v.pha==='cui'?.03:.017));s.nap-=DT
    if(v.k==='guc'){s.chay-=DT;if(s.chay<=0){s.hp=0;s.viec={k:'chet',t:9};this.mat[s.phe]+=.5}return}
    if(v.k==='day'){if(v.t>1.5){s.viec={k:'dung',t:0}}return}
    // tránh pháo: nghe tiếng rít là lăn ra xa rồi nằm xuống
    if(v.k!=='lan'&&v.k!=='keo'&&v.k!=='bang')for(const p of this.phao)if(p.loai!=='khoi'&&p.bay-p.t<1.15&&s['ne']!==p.id&&(p.x-s.x)**2+(p.z-s.z)**2<34){s.ne=p.id;const d=Math.hypot(s.x-p.x,s.z-p.z)||1,x=(s.x-p.x)/d,z=(s.z-p.z)/d;this.tra(s);s.viec={k:'lan',t:0,hx:x,hz:z};this.noi(s,'PHÁO! Nấp mau!',3,4);return}
    if(v.k==='lan'){s.a=Math.atan2(v.hx,v.hz);if(v.t<.85){const x=s.x+v.hx*4.6*DT,z=s.z+v.hz*4.6*DT;if(this.thoang(1,x,z)){s.x=x;s.z=z}s.dung=0}else if(v.t>1.9){const c=this.timCho(s,s.td.dich||[],{tam:s,R:12,hx:s.nx,hz:s.nz});if(!this.raCho(s,c,{toc:5}))s.viec={k:'dung',t:0}}return}
    if(v.k==='nem'){s.a=Math.atan2(v.x-s.x,v.z-s.z);s.dung=1;if(v.t>.62&&!v.roi){v.roi=1;this.sk.push({k:'nem',id:s.id,x:v.x,z:v.z});this.phao.push({id:-1,x:v.x,z:v.z,x0:s.x,z0:s.z,t:1.6,bay:2.5,loai:'khoi',phe:s.phe,nho:1})}if(v.t>1.25)s.viec={k:'nap',t:.5,pha:'cui'};return}
    if(v.k==='keo'||v.k==='bang')return this.cuu(s,v)
    if(v.k==='dao')return lamDao(this,s)
    // cứu người: cứu thương đi trước, không có thì người gần nhất
    if(this.t>s.nghiLuc){s.nghiLuc=this.t+.5;for(const b of s.td.us)if(b.viec.k==='guc'&&b.cuuBoi==null){const d=xa(s,b);if(d>(s.vai==='yta'?34:11)||s.ap>.6)continue;if(s.vai!=='yta'&&s.td.us.some(a=>a.vai==='yta'&&a.hp>0&&a.viec.k!=='guc'&&a.giup==null&&xa(a,b)<30))continue;b.cuuBoi=s.id;s.giup=b.id;if(this.linhToi(s,b.x,b.z,{toc:5.4,K:1,vi:'cuu'})){this.noi(s,'Giữ chặt lấy tôi!',5,6);this.sk.push({k:'cuu',id:s.id,x:b.x,z:b.z,phe:s.phe});return}b.cuuBoi=null;s.giup=null}}
    if(v.k==='di'){if(v.t<0){return}const p=v.p
      if(!v.moc||v.t>=v.moc.t){const m=v.moc;v.moc={x:s.x,z:s.z,t:v.t+1.6};if(m&&v.vi!=='theo'&&Math.hypot(s.x-m.x,s.z-m.z)<.8){const e=p[p.length-1],n=(v.soK=(v.soK||0)+1)<3?this.timDuong(1,s.phe,s,e[0],e[1],0):null;if(n){v.p=n;v.i=0;return}if(v.vi==='cuu'&&s.giup!=null){this.dv[s.giup].cuuBoi=null;s.giup=null}this.tra(s);s.viec={k:'dung',t:0};return}}
      let q=p[v.i],dx=q[0]-s.x,dz=q[1]-s.z,d=Math.hypot(dx,dz);const cc=d>.7&&this.cuaCau(s,q[0],q[1]);if(cc){dx=cc[0]-s.x;dz=cc[1]-s.z;d=Math.hypot(dx,dz)||1}else if(d<.7||d<1.6&&v.i<p.length-1){if(++v.i>=p.length){if(v.vi==='cuu'&&s.giup!=null)return this.toiCuu(s);if(v.vi==='dao'){s.viec={k:'dao',t:this.tu(0,.8)};return}s.viec=s.cho?{k:'nap',t:this.tu(.1,.7),pha:'cui'}:{k:'dung',t:0};if(s.cho){s.nx=s.cho.nx;s.nz=s.cho.nz}return}return}
      let toc=v.toc*(1-.25*s.ap);const rg=this.gia[1][this.o(s.x,s.z)];if(rg>1.5)toc*=.65;if(rg>2.5&&chamKem(this,s)){toc*=.32;this.noi(s,'Vướng kẽm gai!',4,12)};s.a=gocN(s.a+kep(gocN(Math.atan2(dx,dz)-s.a),-7*DT,7*DT));s.x+=dx/d*Math.min(d,toc*DT);s.z+=dz/d*Math.min(d,toc*DT);s.v=toc;s.dung=1;s.nx=dx/d;s.nz=dz/d
      if(v.vi==='cuu'){const b=this.dv[s.giup];if(!b||b.hp<=0||b.viec.k!=='guc'){s.giup=null;s.viec={k:'dung',t:0}}}
      if(toc<4&&s.thay.length&&this.r()<.05)this.banSung(s,.3);return}
    s.v=0;const ds=s.td.dich||[];if(v.k==='dung'&&ds.length&&v.t>.4){s.viec={k:'nap',t:0,pha:'cui'};return}if(v.k==='dung'){s.dung+=(.99-s.dung)*.2;const m=s.thay.length?this.dv[s.thay[0]]:null;if(m){s.a=Math.atan2(m.x-s.x,m.z-s.z);this.banSung(s,.6);if(this.t>(s.timLuc??0)){s.timLuc=this.t+2;this.raCho(s,this.timCho(s,ds,{tam:s,R:13,hx:s.nx,hz:s.nz}),{toc:5})}}return}
    // nấp: cúi, nhô lên bắn, thụt xuống; bị bắn rát thì cúi lâu hơn
    const c=s.cho,giu=s.td.viec.giuLua&&!s.td.lo;if(v.pha==='thay'){s.dung=0;if(v.t>1.9){s.dan=s.vai==='may'?70:30;s.viec={k:'nap',t:.3,pha:'cui'}}return}
    let m=null,mp=-1e9;if((this.tick+s.id)%3===0||v.pha==='ban'){for(const e of ds){const E=this.dv[e.id],d=xa(s,e);if(d>(s.vai==='at'?46:50))continue;let p=-d;if(E.xe){if(s.vai!=='at'||s.nap>0)continue;p+=60;const g=Math.cos(Math.atan2(s.x-E.x,s.z-E.z)-E.a);p+=g<.5?25:-12}else if(s.vai==='at')p-=10;if(s.mt===e.id)p+=8;if(p>mp)mp=p,m=e}}
    if(m)s.mt=m.id;const M=s.mt!=null?this.biet[s.phe].get(s.mt):null,hop=M&&this.t-M.t<9&&this.dv[M.id].hp>0&&ds.length;if(hop){const d=xa(s,M)||1;s.nx=(M.x-s.x)/d;s.nz=(M.z-s.z)/d}s.a=Math.atan2(s.nx,s.nz)
    if(v.pha==='cui'){s.dung+=(0-s.dung)*.35;if(!hop&&!ds.length){s.dung+=(.6-s.dung)*.1}if(s.dan<=0){v.pha='thay';v.t=0;return}if(hop&&!giu&&v.t>.5+s.ap*3.2){const d=xa(s,M),dx=c?c.px:s.x,dz=c?c.pz:s.z;if(d<50&&this.thayNhau(dx,dz,c?.cs!=null?2.1:1.55,M.x,M.z,1.3,16)){s.viec={k:'nap',t:0,pha:'ban',dai:this.tu(1.6,3.2)+(s.vai==='may'?1.5:0)};}else if(v.t>5&&this.t>(s.timLuc??0)){s.timLuc=this.t+7;const n=this.timCho(s,ds,{tam:s,R:10,hx:s.nx,hz:s.nz});if(n&&n!==c)this.raCho(s,n,{toc:4.8})}else v.t=Math.min(v.t,4.9+this.r()*.3)}return}
    if(v.pha==='ban'){const cao=c&&!c.thap?1:.25;s.dung+=((c?.thap||!c?.v?.h)?.62-s.dung:cao-s.dung)*.4;if(c&&!c.thap){s.lech=Math.min(1,(s.lech||0)+.25)}if(v.t>v.dai||s.ap>.8||s.dan<=0||!hop){s.viec={k:'nap',t:0,pha:s.dan<=0?'thay':'cui'};s.lech=0;return}
      if(v.t>.45){const E=this.dv[M.id];if(E.xe){if(s.vai==='at'&&s.nap<=0&&v.t>1.1){s.nap=8.5;s.banLuc=this.t;const d=xa(s,E),trung=this.r()<.82-(Math.abs(E.v)>3?.2:0),R=this.roi(s,E,trung,d);this.dan.push({tu:s.id,phe:s.phe,dich:E.id,x:s.x,z:s.z,tx:R.x,tz:R.z,t:0,bay:d/VDAN.rk,trung,l:'rk'});this.sk.push({k:'rocket',id:s.id,dich:E.id,x:R.x,z:R.z,d,trung});v.dai=v.t+.7}}else this.banSung(s,1,E)}}
  }
  banSung(s,k,E){if(!E){E=this.dv[s.thay[0]];if(!E||E.xe)return}if(this.t<(s.nhipB??0))return;const may=s.vai==='may';s.nhipB=this.t+(may?.13:.24)+(this.r()<.25?.45:0);s.dan--;s.banLuc=this.t;this.sk.push({k:'ban',id:s.id,x:E.x+this.tu(-.6,.6),z:E.z+this.tu(-.6,.6),may});this.banLinh(E,s,.1*k,34,may?.13:.075)}
  banLinh(e,u,p,st,ap){const d=xa(e,u);p*=kep(1.35-d/55,.15,1.1);if(e.cho){const h=e.cho.cs!=null&&this.cs[e.cho.cs].phe===e.phe,k=h?1:((u.x-e.x)*e.cho.nx+(u.z-e.z)*e.cho.nz)/(d||1);if(k>.3)p*=e.dung<.35?.04:h?.2:.32}else if(e.v>3)p*=.55;for(const a of e.td.us)if(a.hp>0&&a.viec.k!=='guc'&&xa(a,e)<2.6)a.ap=Math.min(1,a.ap+ap);if(this.r()<p)this.trungLinh(e,st,u)}
  trungLinh(s,st,u){if(s.hp<=0||s.viec.k==='guc')return;s.hp-=st;s.trungLuc=this.t;if(u&&!this.biet[s.phe].has(u.id))this.biet[s.phe].set(u.id,{id:u.id,x:u.x+this.tu(-4,4),z:u.z+this.tu(-4,4),t:this.t,loai:u.loai,a:u.a,hp:u.hp});if(s.hp>0)return
    this.tra(s);if(this.dangLoat&&s.phe!==this.dangLoat.phe)this.dangLoat.linh++;if(s.giup!=null){const b=this.dv[s.giup];if(b)b.cuuBoi=null;s.giup=null}if(u)u.kill++;if(s.gucLan||this.r()<.45||st>60){s.hp=0;s.viec={k:'chet',t:0};this.mat[s.phe]+=.5;return}s.gucLan=1;s.hp=1;s.chay=42;s.cuuBoi=null;s.viec={k:'guc',t:0};this.noi(s,'Tôi trúng rồi!',3,5)}
  toiCuu(s){const b=this.dv[s.giup];if(!b||b.viec.k!=='guc'){s.giup=null;s.viec={k:'dung',t:0};return}const ds=s.td.dich||[];let c=null,bd=1e9;for(const q of this.choQuanh(b.x,b.z,14)){if(q.hong||q.ai!==null)continue;let p=xa(q,b);for(const e of ds)if(((e.x-q.x)*q.nx+(e.z-q.z)*q.nz)/(xa(q,e)||1)<.4)p+=8;if(p<bd)bd=p,c=q}
    if(!c||xa(c,b)<2||!ds.length)s.viec={k:'bang',t:0};else{s.viec={k:'keo',t:0,cho:c};s.cho=c;c.ai=s.id}}
  cuu(s,v){const b=this.dv[s.giup];if(!b||b.hp<=0||b.viec.k!=='guc'){s.giup=null;s.viec={k:'dung',t:0};return}s.dung=.4
    if(v.k==='keo'){const dx=v.cho.x-s.x,dz=v.cho.z-s.z,d=Math.hypot(dx,dz);if(v.t<.5){s.a=Math.atan2(b.x-s.x,b.z-s.z);return}if(d<.5||v.t>16){s.viec={k:'bang',t:0};return}s.x+=dx/d*1.5*DT;s.z+=dz/d*1.5*DT;s.a=Math.atan2(-dx,-dz);const k=Math.hypot(b.x-s.x,b.z-s.z)||1;b.a=Math.atan2(b.x-s.x,b.z-s.z);if(k>1){b.x=s.x+(b.x-s.x)/k;b.z=s.z+(b.z-s.z)/k}b.keoLuc=this.t}
    else{s.a=Math.atan2(b.x-s.x,b.z-s.z);if(v.t>3.4){b.hp=62;b.viec={k:'day',t:0};b.cuuBoi=null;s.giup=null;s.viec=s.cho?{k:'nap',t:0,pha:'cui'}:{k:'dung',t:0};this.noi(b,'Tôi đánh tiếp được!',4)}}}

  // ---------- ĐIỂM, QUÂN BÙ ----------
  chiemDiem(){
    for(const p of this.diem){const n=[0,0];for(const u of this.dv)if(u.hp>0&&u.viec.k!=='guc'&&(u.loai==='tang'||u.loai==='binh')&&xa(u,p)<17)n[u.phe]+=u.xe?1:.5;p.tranh=n[0]>0&&n[1]>0;const ai=n[0]>=1&&!n[1]?0:n[1]>=1&&!n[0]?1:-1
      if(ai>=0&&ai!==p.chu){if(p.dang!==ai){p.dang=ai;p.tien=0}p.tien+=1/8;if(p.tien>=1){p.chu=ai;p.tien=0;p.dang=-1;this.sk.push({k:'chiem',id:p.id,phe:ai,x:p.x,z:p.z})}}else if(!p.tranh){p.tien=Math.max(0,p.tien-.1);if(!p.tien)p.dang=-1}}
    for(const f of[0,1]){const n=this.diem.filter(p=>p.chu===f).length;if(n>=4)this.dem[f]++;else this.dem[f]=0;if(this.dem[f]>=60&&this.thang<0)this.xong(f,'diem')}
    // kiệt quân: hết xe, hết bù mà địch còn hơn hẳn thì bỏ trận; quá giờ thì bên giữ nhiều điểm hơn thắng
    if(this.thang<0){const S=[0,1].map(f=>this.kho[f].tang*3+this.kho[f].binh+this.dv.reduce((a,u)=>a+(u.phe===f&&u.hp>0?u.loai==='tang'?3:u.loai==='binh'?1:u.loai==='chihuy'?0:1.5:0),0));for(const f of[0,1]){this.kiet[f]=S[1-f]<=14&&S[f]>=Math.max(9,S[1-f]*1.7)?this.kiet[f]+1:0;if(this.kiet[f]>=15&&this.thang<0)this.xong(f,'kiet')}
      if(this.t>=HET_GIO&&this.thang<0){const n=[0,1].map(f=>this.diem.filter(p=>p.chu===f).length);this.xong(n[0]!==n[1]?+(n[1]>n[0]):+(S[1]>S[0]),'gio')}}
  }
  buQuan(){for(const b of this.td){const K=this.kho[b.phe];if(this.t<(b.buLuc??0)||(K[b.loai]??0)<=0||b.loai==='chihuy')continue;const can={tang:3,binh:12,phao:2,rk:2,pk:2}[b.loai],s=b.us.filter(u=>u.hp>0);if(s.length>=can||s.length&&(b.nong||this.t-(b.nongLuc??-99)<9))continue
      b.buLuc=this.t+(b.loai==='binh'?16:20);const g=CAN_CU[b.phe],n=b.loai==='binh'?Math.min(6,can-s.length,K.binh):1;for(let i=0;i<n;i++){K[b.loai]--;const co=new Set(s.map(u=>u.i));let k=0;while(co.has(k))k++;const u=this.them(b.loai,b.phe,b,k,g.x+(i%3)*1.6,g.z+(i/3|0)*1.6-8+b.id*2);b.us.push(u);s.push(u);const c=b.tam&&s.length>n?b.tam:b.viec;if(u.xe)this.xeToi(u,c.x+this.tu(-5,5),c.z+this.tu(-5,5),{K:3});else{this.linhToi(u,c.x+this.tu(-4,4),c.z+this.tu(-4,4),{toc:5,K:2});if(u.viec.k==='di')u.viec.t=-i*.4}}b.viec.xep=0;this.sk.push({k:'bu',phe:b.phe,b:b.id,x:g.x,z:g.z})}
    for(const d of this.sd)if(d.xe.hp<=0&&this.t-d.matTuong>16){const g=CAN_CU[d.phe],u=this.them('chihuy',d.phe,d.xeTd,0,g.x,g.z);d.xe=u;d.xeTd.us=[u];this.noi(u,`${d.tuong.ten} đã lên xe chỉ huy khác.`,3)}}
  bam(){let h=2166136261;const f=v=>{h=Math.imul(h^(v*100|0),16777619)};for(const u of this.dv.concat(this.mb)){f(u.x);f(u.z);f(u.hp)}return h>>>0}
}
