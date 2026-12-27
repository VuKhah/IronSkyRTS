// TRƯỜNG BẮN: bắn thử một khẩu súng, vẽ bằng đúng lớp hiệu ứng và dòng đạn của trận, nên thấy ở đây thế nào thì trong trận thế ấy.
// Trục bắn là +Z (sang phải màn hình). Tốc độ đạn thật; chỉ quãng bắn và lúc nghỉ giữa hai loạt được rút ngắn cho dễ xem.
import * as T from 'three'
import {HieuUng} from '../src-tran-bien/hieu-ung.js'
import {DongDan} from '../src-tran-bien/dong-dan.js'
import {DAN} from './bang.mjs'
import {dungSung,dungDan,dungBia,VL} from './hinh.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),kep=T.MathUtils.clamp,rn=()=>Math.random()-.5
export class TruongBan{
  constructor(canvas){
    this.cv=canvas;const r=this.r=new T.WebGLRenderer({canvas,antialias:true});r.setPixelRatio(Math.min(2,devicePixelRatio));r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.15
    const s=this.s=new T.Scene();s.background=new T.Color(0x2a4d58);s.fog=new T.Fog(0x2a4d58,300,1500);this.cam=new T.PerspectiveCamera(26,1,1,3000)
    s.add(new T.HemisphereLight(0xdcf0f6,0x3a5650,2.4));const m=new T.DirectionalLight(0xfff0d8,2.8);m.position.set(-120,160,-60);s.add(m)
    this.nen=new T.Mesh(new T.PlaneGeometry(4000,4000).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x12302f}));this.nen.position.y=-.05;s.add(this.nen)
    this.luoi=new T.GridHelper(1600,80,0x2f6b66,0x1f4a48);this.luoi.material.transparent=true;this.luoi.material.opacity=.55;s.add(this.luoi)
    this.y0=0;this.fx=new HieuUng(s,()=>this.y0);this.dong=new DongDan(s);this.song=new T.Mesh(new T.ConeGeometry(1,1,40,1,true).translate(0,-.5,0).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x9a6bff,transparent:true,opacity:.14,side:2,depthWrite:false,blending:T.AdditiveBlending}));this.song.visible=false;s.add(this.song)
    this.toc=1;this.t=0;this.chay=false;this.bay=[];this.hen=[]
  }
  chon(sg){
    const d=this.d=DAN[sg.dan];this.sg=sg;for(const m of[this.sung?.g,this.bia,...this.bay.map(b=>b.m)])if(m)this.s.remove(m);this.bay=[];this.hen=[];this.dong.d=[];this.dong.p=[];this.dong.be.clear();this.dong.vet.clear();this.fx.h=[];this.fx.ds=[];this.fx.song=[];{this.fx.ms=[];const Z=new T.Matrix4().makeScale(0,0,0);for(let i=0;i<320;i++)this.fx.mm.setMatrixAt(i,Z);this.fx.mm.instanceMatrix.needsUpdate=true}
    this.bien=sg.nhom==='Tàu'||sg.nhom==='Phòng không'||sg.bia==='tau';this.y0=this.bien?0:.35;this.fx.dat=!this.bien;this.nen.material.color.set(this.bien?0x24505c:0x4a5e4c);this.luoi.material.opacity=this.bien?.22:.4;this.luoi.scale.set(sg.san/160,1,sg.san/160);this.s.fog.near=sg.san*2;this.s.fog.far=sg.san*9
    this.sung=dungSung(sg);this.s.add(this.sung.g);this.bia=sg.bia==='khong'?null:dungBia(sg.bia);if(this.bia)this.s.add(this.bia);this.L=sg.san;this.t=0;this.kick=0;this.song.visible=false
    this.dan_=sg.loat*sg.cach;this.vong=Math.max(2.2,Math.min(sg.nghi,4)+this.dan_);if(d.kieu==='duoi'||d.kieu==='dung')this.vong=Math.max(this.vong,sg.san*1.7/d.v+1.8+this.dan_);if(d.kieu==='nuoc')this.vong=sg.san/d.v+3;if(sg.bay)this.vong=sg.dan==='bom'?6.4:Math.max(5,this.vong);this.moc=.5;this.phat=0
    this.w={tau:[{id:0,hp:1,loai:'x',pk:[{muc:null}],K:{pk:[[0,0,0,d.kieu==='dong'?{v:d.v,...d.ve}:null]]}}],mb:[{}],tl:[]};this.tt={tt:new Map([[0,{a:0,pkS:[{a:0,n:0}],pkH:null}]]),miengPK:()=>this.mieng(0)};this.so=0
    this.datBia(0);if(this.sung)this.sung.quay(0,this.gocCao());this.co()
  }
  // súng có mục tiêu bay thì mục tiêu lượn vòng trước mặt; còn lại đứng yên cuối quãng
  viTri(t){const L=this.L,k=this.sg.bia;if(k==='khong')return V(0,L*.3,L*.7);if(k!=='maybay')return V(0,k==='tau'?0:this.y0,L);if(this.sg.bay){const h=this.sg.bay;return V(Math.sin(t*.9)*8,h+Math.sin(t*1.3)*4,L*.72+Math.sin(t*.7)*L*.08)}const a=t*.42;return V(Math.sin(a*2)*L*.12,L*.24+Math.sin(a*1.7)*L*.05,L*.68+Math.cos(a)*L*.27)}
  ngam(t){const p=this.viTri(t);if(this.sg.bia!=='maybay'&&this.sg.bia!=='khong')p.y+={tau:4,congsu:1.8,tang:1.5,radar:2,xenhe:1.1,linh:1.1}[this.sg.bia]||1;return p}
  datBia(t){if(!this.bia)return;const p=this.viTri(t);this.bia.position.copy(p);if(this.sg.bia==='maybay'){const q=this.viTri(t+.1);this.bia.lookAt(q);const m=this.w.mb[0],o=this.viTri(t-.1);Object.assign(m,{x:p.x,y:p.y,z:p.z,px:o.x,py:o.y,pz:o.z})}else{const a=this.ngam(t);Object.assign(this.w.mb[0],{x:a.x,y:a.y,z:a.z,px:a.x,py:a.y,pz:a.z})}}
  gocCao(){const k=this.d.kieu;if(k==='cau')return this.d.ve.goc;if(k==='rai')return this.d.ve.goc*.75;if(this.sg.hinh==='khay')return .55;if(this.sg.hinh==='viba')return .5;if(k==='duoi'&&this.sg.bia==='maybay')return .5;if(k==='duoi')return .12;return 0}
  mieng(i){this.sung.g.updateWorldMatrix(true,true);const M=this.sung.mieng;return V().setFromMatrixPosition(M[i%M.length].matrixWorld)}
  // máy quay cố định: thấy trọn súng, đường bay và mục tiêu
  co(){const c=this.cv,W=c.clientWidth||900,H=c.clientHeight||560;if(!this.sg)return;this.r.setSize(W,H,false);const L=this.L,a=W/H,k=this.d.kieu,them=this.sg.bia==='tau'?27:this.sg.bia==='maybay'?L*.06:L*.07,truoc=this.bien?9:Math.max(2.5,Math.min(7,L*.09)),rong=L+them+truoc,cao=k==='cau'?L*.4:k==='rai'?L*.32:k==='dung'?this.d.ve.doc*1.5:this.sg.bia==='maybay'?(this.sg.bay||L*.3)*1.2:this.sg.bay?this.sg.bay*1.25:L*.16;const v=26*Math.PI/360,D=Math.max(rong/2/(Math.tan(v)*a),(cao+8)/2/Math.tan(v)*1.25)*1.06,ty=Math.max(cao*.42,D*Math.tan(v)*.22),z=(L+them-truoc)/2
    this.cam.aspect=a;this.cam.position.set(-D*.955,ty+D*.2,z-D*.2);this.cam.lookAt(0,ty,z);this.cam.updateProjectionMatrix();this.xa=D}
  ban(i){
    const d=this.d,sg=this.sg,fx=this.fx,L=this.L,k=d.kieu;this.kick=1
    if(k==='dong'||k==='song')return
    const n=k==='cau'||d.ve.ten||k==='roi'?1:sg.nong;for(let j=0;j<n;j++){const a=this.mieng(sg.nong>1&&n===1?i:n>1?j:i),x=j-(n-1)/2
      if(!d.ve.ten&&k==='thang'){let b=this.ngam(this.t),T_=a.distanceTo(b)/d.v;if(d.ngoi==='gan'){b=this.ngam(this.t+T_);b.add(V(rn()*10,rn()*7,rn()*10))}else b.add(V(rn()*L*.02,rn()*1.2,(sg.bia==='tau'?x*9:rn()*2)+rn()*2));T_=a.distanceTo(b)/d.v
        const h=b.clone().sub(a).normalize();fx.chopNong(a,h,this.bien&&j===(n>>1),d.ve.co*(n>1&&j!==(n>>1)?.6:1));if(!this.bien){fx.chop(a.x,a.y,a.z,5,120);fx.bui(a.x+h.x*3,this.y0,a.z+3,5,1.8)}
        this.dong.phao(a,b,{T:T_,goc:d.ve.goc,duoi:d.ve.duoi,r:d.ve.r});this.sau(T_,()=>this.no(b,j));continue}
      if(k==='cau'){const b=this.ngam(this.t).setY(this.y0);b.x+=rn()*L*.03;b.z+=rn()*L*.05;const T_=L/d.v+(sg.id==='ld'?.1:.4);if(sg.id!=='ld'){const g=d.ve.goc,h=V(0,Math.sin(g),Math.cos(g));fx.chopNong(a,h,false,d.ve.co);fx.chop(a.x,a.y,a.z,7,160);fx.bui(a.x,this.y0,a.z,6,2.2);this.dong.phao(a,b,{T:T_,goc:g,duoi:d.ve.duoi,r:d.ve.r})}else this.phong(a,V(0,1,1).normalize(),{path:(u,p)=>{p.lerpVectors(a,b,u);p.y+=L*.26*4*u*(1-u)},T:T_,b,to:1.6,quayT:9});this.sau(T_,()=>this.no(b,0));continue}
      if(k==='nuoc'){const b=V(x*7,0,L);const p=V(a.x,-.55,a.z+9),T_=(L-p.z)/d.v;fx.hat({x:a.x,y:a.y,z:a.z,vz:9,c:[.9,.9,.86],r0:1,r1:4.5,a:.5,dai:1});this.phong(a,V(0,0,1),{path:(u,q)=>{const t=u*(T_+.7);if(t<.7){const e=t/.7;q.lerpVectors(a,p,e);q.y+=2*e*(1-e)}else{const e=(t-.7)/T_;q.set(p.x+(b.x-p.x)*e,-.55,p.z+(L-p.z)*e)}},T:T_+.7,b,to:1.5,nuoc:1});this.sau(.7,()=>fx.cot(p.x,p.z,0));this.sau(T_+.7,()=>{this.no(V(b.x,1,L),j);fx.cot(b.x-2,L,3);fx.songNo(b.x,.6,L,40,1.2,[.7,.78,.78])});continue}
      if(k==='thang'||k==='rai'){const b=this.ngam(this.t);if(k==='rai'){const q=i*2.4,r=Math.sqrt((i+.5)/sg.loat)*17;b.set(Math.sin(q)*r,this.y0,L+Math.cos(q)*r)}const D=a.distanceTo(b),T_=D/d.v,h=k==='rai'?L*.2:0,e=k==='rai'?V(0,Math.sin(this.gocCao()),Math.cos(this.gocCao())):V(0,0,1);this.phut(a,e,k==='rai'?1:.45);this.phong(a,e,{path:(u,p)=>{const q=u*.75+u*u*.25;p.lerpVectors(a,b,q);p.y+=4*h*q*(1-q)},T:T_,b,to:d.ve.to});this.sau(T_,()=>this.no(b,i));continue}
      if(k==='roi'){const v=d.v,p=a.clone();const h=p.y-this.y0,T_=Math.sqrt(h/13);const b=V(p.x+rn()*7,this.y0,p.z+v*T_*.8);this.phong(p,V(0,0,1),{path:(u,q)=>{q.set(p.x+(b.x-p.x)*u,p.y-h*u*u,p.z+(b.z-p.z)*u)},T:T_,b,to:d.ve.to,im:1});this.sau(T_,()=>this.no(b,i));continue}
      // đuổi theo, phóng đứng: tự lái như trong trận
      const h=V();k==='dung'&&sg.hinh!=='khay'?h.set(0,1,0):h.set(0,Math.sin(this.gocCao()),Math.cos(this.gocCao()));if(sg.bay)h.set(0,-.05,1).normalize();this.phut(a,h,this.bien?1.3:.5);this.phong(a,h,{lai:1,lech:sg.bia==='tau'?V(rn()*3,rn()*2,(i%5-2)*7+rn()*4):V(),to:d.ve.to,i})}
  }
  phut(a,h,k){const fx=this.fx;fx.chop(a.x,a.y,a.z,6*k,260*k);for(let i=0;i<7;i++)fx.hat({x:a.x,y:a.y,z:a.z,vx:rn()*9*k-h.x*7*k,vy:Math.abs(h.y)>.9?Math.random()*2:-h.y*5*k+Math.random()*2*k,vz:rn()*9*k-h.z*9*k,c:[.92,.9,.86],r0:1.3*k,r1:5.6*k,a:.5,dai:1.4,ma:1.6})}
  phong(a,h,o){const m=dungDan(this.d);m.scale.setScalar(o.to);this.s.add(m);const t={id:'d'+(this.so++),l:this.sg.dan,x:a.x,y:a.y,z:a.z,px:a.x,py:a.y,pz:a.z,dx:h.x,dy:h.y,dz:h.z,t:0,m,...o};this.bay.push(t);if(!o.im&&!o.nuoc&&this.d.ve.khoi)this.w.tl.push(t)}
  bayDan(dt){
    const q=V(),d=this.d;this.bay=this.bay.filter(t=>{t.t+=dt;let het=false;const o=V(t.x,t.y,t.z)
      if(t.path){t.path(Math.min(1,t.t/t.T),q);const h=q.clone().sub(o);if(h.lengthSq()>1e-6){h.normalize();t.dx=h.x;t.dy=h.y;t.dz=h.z}het=t.t>=t.T}
      else{const M=this.ngam(this.t).add(t.lech),h=V(t.dx,t.dy,t.dz),xa=M.distanceTo(o),ng=Math.hypot(M.x-t.x,M.z-t.z),Q=d.ve.quay,R=d.v/Q,v=d.v*kep(.35+t.t*1.6,0,1);let dich=M
        if(d.kieu==='dung'){if(!t.pha&&t.y>d.ve.doc*.55)t.pha=1;if(t.pha===1&&ng<Math.max(R*1.15,d.ve.doc*1.2))t.pha=2;dich=!t.pha?o.clone().add(V(0,1,this.sg.hinh==='khay'?.6:0)):t.pha===1?V(M.x,d.ve.doc,t.z+Math.min(60,ng)):M}
        const w=dich.clone().sub(o).normalize(),g=h.angleTo(w),m=Q*dt*(xa<R?2.6:1);if(g>1e-4)h.lerp(w,Math.min(1,m/g)).normalize();q.copy(o).addScaledVector(h,v*dt);t.dx=h.x;t.dy=h.y;t.dz=h.z;if(xa<Math.max(3.5,v*dt*1.6)||q.y<this.y0||t.t>9){het=true;this.no(xa<14?M:q,t.i||0)}}
      t.px=t.x=q.x;t.py=t.y=q.y;t.pz=t.z=q.z;if(het){this.s.remove(t.m);this.w.tl=this.w.tl.filter(x=>x!==t);return false}
      t.m.position.copy(q);if(t.quayT)t.m.rotation.set(t.t*t.quayT,0,t.t*3);else t.m.lookAt(q.x+t.dx,q.y+t.dy,q.z+t.dz)
      if(t.nuoc&&t.t>.7&&dt>0)for(let i=0;i<2;i++)this.fx.hat({phu:1,x:q.x+rn()*.9,y:.25,z:q.z-Math.random()*2.5,vy:.3,c:[.85,.95,.95],r0:.5,r1:2.6,a:.6,dai:1.9,ma:.3});return true})
  }
  sau(t,f){this.hen.push({t:this.t+t,f})}
  no(b,i){const fx=this.fx,d=this.d,k=this.sg.bia,n=d.no
    if(d.ngoi==='gan'){fx.chop(b.x,b.y,b.z,n>15?10:7,320);for(let j=0;j<12;j++)fx.hat({x:b.x,y:b.y,z:b.z,vx:rn()*n*1.3,vy:rn()*n,vz:rn()*n*1.3,c:j%4?[.15,.145,.14]:[1,.6,.25],k:j%4?0:1,r0:2.2,r1:j%4?7:2,a:.8,dai:j%4?2:.3,ma:2.3});return}
    if(k==='tau'){fx.trungTau(b.x,Math.max(2,b.y),b.z,d.st>=10?2:1,0,1);if(this.sg.dan==='hamlon'||d.st>=10)fx.songNo(b.x,2,b.z,26,.5,[.9,.72,.46]);if(this.sg.nong>1&&!i&&d.kieu==='thang')fx.cot(b.x-9,b.z+22,this.sg.dan==='hamlon'?2:1);return}
    fx.no(b.x,b.z,d.no>=20&&d.kieu!=='rai'?2:d.no>=5||d.kieu==='rai'?1:0,d.kieu==='rai');if(d.no<5)fx.chop(b.x,b.y,b.z,4,90)}
  buoc(dt){
    this.t+=dt;const sg=this.sg,d=this.d,fx=this.fx;this.datBia(this.t);const u=this.t-this.moc
    if(sg.bay){const v=sg.dan==='bom'?d.v*.8:22,z=sg.dan==='bom'?-20+v*Math.max(0,u):u*v*.5,q=Math.max(0,u-(sg.dan==='bom'?3.6:2.6)),y=sg.bay+(sg.dan==='bom'?0:q*q*9);this.sung.g.position.set(0,y,z);this.sung.g.rotation.x=sg.dan==='bom'?0:-Math.min(.9,q*.7);this.sung.g.visible=u<this.vong-.15&&y<sg.bay*4;if(sg.id==='sb'&&q>0)this.w.tau[0].pk[0].muc=null}
    // lịch bắn: máy bay ném bom phải bay tới gần mục tiêu mới thả
    const tre=sg.dan==='bom'?Math.max(.2,(this.L+20-d.v*.8*Math.sqrt(sg.bay/13))/(d.v*.8)-this.dan_/2-.05):sg.bay?.5:0;while(this.phat<sg.loat&&u>=tre+this.phat*sg.cach){this.ban(this.phat);this.phat++}
    if(u>=this.vong){this.moc=this.t;this.phat=0;if(sg.bay)this.dong.be.clear()}
    if(d.kieu==='dong'){const b=u>=0&&u<this.dan_+(sg.nhom==='Phòng không'?.6:.35);if(!sg.bay||u<2.6)this.w.tau[0].pk[0].muc=b?0:null
      const o=this.tt.tt.get(0),h=o.pkH?.[0];if(h){o.pkS[0]={a:h.a,n:h.n};this.sung.quay(h.a,h.n)}const bn=this.dong.dangBan(0,0);if(sg.bay&&!o.pkH)o.pkS[0]={a:0,n:0};if(bn){this.kick=Math.random()*.8;if(sg.bia!=='maybay'&&Math.random()<dt*9){const p=this.ngam(this.t);this.sau(this.L/d.v,()=>{fx.bui(p.x+rn()*4,this.y0+.1,p.z+rn()*5,2,1.1);if(sg.bia!=='linh')fx.chop(p.x+rn()*2,p.y+rn(),p.z-1,1.4,20)})}}}
    else if(sg.bia==='maybay'&&!sg.bay&&d.kieu==='thang'){const a=this.mieng(0),p=this.ngam(this.t+a.distanceTo(this.ngam(this.t))/d.v);this.sung.quay(Math.atan2(p.x,p.z),Math.atan2(p.y-a.y,Math.hypot(p.x,p.z)))}
    if(d.kieu==='song'){const g=.3+.35*Math.sin(this.t*.5),n=.62;this.sung.quay(g,n);const a=this.mieng(0),h=V(Math.sin(g)*Math.cos(n),Math.sin(n),Math.cos(g)*Math.cos(n)),x=(this.t*.8)%1;this.song.visible=true;this.song.position.copy(a);this.song.lookAt(a.clone().add(h));const R=this.L*.75;this.song.scale.set(R*.55,R*.55,R);this.song.material.opacity=.09+.07*Math.sin(x*6.28);if(Math.random()<dt*40){const e=Math.random()*6.28,c=Math.random()*.5,q=h.clone().add(V(Math.cos(e)*c,Math.sin(e)*c,0)).normalize();fx.hat({x:a.x,y:a.y,z:a.z,vx:q.x*90,vy:q.y*90,vz:q.z*90,k:1,ma:0,c:[.62,.4,1],r0:.8,r1:5,a:.5,dai:1.1})}}
    this.kick=Math.max(0,this.kick-dt*(sg.nong>1?2.2:3));this.sung.giat(this.kick**2)
    this.hen=this.hen.filter(h=>h.t>this.t||(h.f(),false));this.bayDan(dt)
  }
  khung(dtT){if(!this.sg)return;const dt=Math.min(.05,dtT)*this.toc;if(dt>0)this.buoc(dt);this.dong.veTen(this.w,1,dt);this.dong.ve(this.w,1,dt,this.tt,this.fx,()=>true);this.fx.ve(dt);this.r.render(this.s,this.cam)}
}
// ảnh chụp cận cảnh súng và viên đạn (nền trong suốt)
let R_;export function chupAnh(k,id,W=300,H=150){
  R_||=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});R_.setPixelRatio(2);R_.setSize(W,H,false);const s=new T.Scene(),c=new T.PerspectiveCamera(20,W/H,.1,2000);s.add(new T.HemisphereLight(0xe6f4f6,0x21403c,1.7));const m=new T.DirectionalLight(0xfff0d8,3);m.position.set(-3,5,3);s.add(m)
  const o=k==='sung'?dungSung(id,1).g:dungDan(id);if(k==='dan'&&id.kieu!=='song')o.rotation.y=.0;s.add(o);const b=new T.Box3().setFromObject(o),t=b.getCenter(V()),h=k==='sung'?V(-.72,.42,.52).normalize():id.kieu==='song'?V(-.8,.25,.5).normalize():V(-.93,.3,.22).normalize();c.position.copy(t).addScaledVector(h,100);c.lookAt(t);c.updateMatrixWorld()
  // khít khung: chiếu tám góc hộp bao rồi lùi máy quay cho vừa
  let x=0,y=0;const f=V(),i=c.matrixWorldInverse;for(let j=0;j<8;j++){f.set(j&1?b.max.x:b.min.x,j&2?b.max.y:b.min.y,j&4?b.max.z:b.min.z).applyMatrix4(i);x=Math.max(x,Math.abs(f.x));y=Math.max(y,Math.abs(f.y))}const tg=Math.tan(10*Math.PI/180),D=Math.max(y/tg,x/(tg*W/H))*1.04+b.getSize(V()).length()*.25;c.position.copy(t).addScaledVector(h,D);R_.render(s,c);return R_.domElement.toDataURL()
}
