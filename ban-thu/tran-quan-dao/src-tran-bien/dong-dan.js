// DÒNG ĐẠN VÀ VỆT KHÓI TÊN LỬA. Mỗi bệ phòng không nhả một dòng đạn liền: viên nào bay đường viên nấy theo hướng nòng LÚC RỜI NÒNG,
// nên khi nòng quét theo máy bay thì cả dòng uốn cong trên trời. Chỉ là phần vẽ: đọc trạng thái bệ (s.pk[i].muc), không đụng tới luật trúng.
import * as T from 'three'
import {DAN} from '../src-vu-khi/bang.mjs'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),MAX=7000,kep=T.MathUtils.clamp
// loại dòng đạn lấy từ bảng vũ khí chung, nên xưởng và trận vẽ y như nhau
const dong_=k=>({v:DAN[k].v,...DAN[k].ve}),LOAID={xoay:dong_('xoay'),kep:dong_('manhnho')},KHOI=Object.fromEntries(Object.entries(DAN).filter(([,d])=>d.ve.khoi).map(([k,d])=>[k,d.ve.khoi]))
class Dai{ // dải băng luôn quay mặt về máy quay, vẽ một lần cho tất cả
  constructor(scene,cong,thu){
    const G=new T.InstancedBufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,0,1,0,1,1,0,1,-1,0],3));G.setIndex([0,1,2,0,2,3]);this.o={};for(const n of['a','b','ca','cb']){const t=new T.InstancedBufferAttribute(new Float32Array(MAX*4),4);t.setUsage(T.DynamicDrawUsage);G.setAttribute(n,t);this.o[n]=t}
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,vertexShader:`attribute vec4 a,b,ca,cb;varying vec4 c;varying float k;void main(){vec3 A=(viewMatrix*vec4(a.xyz,1.)).xyz,B=(viewMatrix*vec4(b.xyz,1.)).xyz;vec3 P=mix(A,B,position.x);float r=max(mix(a.w,b.w,position.x),-P.z*${cong?'.0011':'.0008'});vec3 s=cross(B-A,P);s/=max(length(s),1e-4);P+=s*position.y*r;c=mix(ca,cb,position.x);k=position.y;gl_Position=projectionMatrix*vec4(P,1.);}`,fragmentShader:`varying vec4 c;varying float k;void main(){float q=1.-k*k;${cong?'float a=min(1.,c.a*q);vec3 m=c.rgb+vec3(.25,.42,.3)*pow(q,5.)*step(.7,c.a);gl_FragColor=vec4(m*a,a*.72);':'float a=c.a*q;gl_FragColor=vec4(c.rgb*a,a);'}}`})
    this.g=G;const M=new T.Mesh(G,m);M.frustumCulled=false;M.renderOrder=thu;scene.add(M);this.n=0}
  them(ax,ay,az,ar,bx,by,bz,br,c,aa,ab){const i=this.n;if(i>=MAX)return;this.n++;this.o.a.setXYZW(i,ax,ay,az,ar);this.o.b.setXYZW(i,bx,by,bz,br);this.o.ca.setXYZW(i,c[0],c[1],c[2],aa);this.o.cb.setXYZW(i,c[0],c[1],c[2],ab)}
  xong(){this.g.instanceCount=this.n;for(const n in this.o){const t=this.o[n];t.clearUpdateRanges();t.addUpdateRange(0,this.n*4);t.needsUpdate=true}this.n=0}
}
export class DongDan{
  constructor(scene){this.sang=new Dai(scene,true,6);this.khoi=new Dai(scene,false,4);this.d=[];this.p=[];this.be=new Map();this.vet=new Map();this.t=0}
  // một khung hình. vi(m|t): vị trí đang vẽ của mục tiêu và vận tốc; thayTau: có được thấy tàu này không
  ve(w,al,dt,tau,fx,thayTau){
    this.t+=dt;if(dt>0)for(const s of w.tau){if(s.hp<=0||!s.pk.length||!thayTau(s))continue;s.pk.forEach((g,i)=>{
      const k=s.id*64+i;let b=this.be.get(k);let q=null;if(g.muc!=null&&!g.qua)q=typeof g.muc==='string'?w.tl.find(t=>'t'+t.id===g.muc):w.mb[g.muc]
      const o=tau.tt.get(s.id);if(!q){if(b){b.ban=0;b.nghi=(b.nghi||0)+dt;if(o.pkH)o.pkH[i]=null}return}if(!b)this.be.set(k,b={du:0,so:0,h:null,nghi:9});const P=s.K.pk[i],L=P[3]||(P[2]||s.loai==='sb'?LOAID.kep:LOAID.xoay),a=s.loai==='sb'?tau.diem(s.id,P[0],8,P[1]):tau.miengPK(s.id,i,P[0],P[1]);if(!a)return
      const x=q.px+(q.x-q.px)*al,y=q.py+(q.y-q.py)*al,z=q.pz+(q.z-q.pz)*al,T_=Math.hypot(x-a.x,y-a.y,z-a.z)/L.v,dich=V(x+(q.x-q.px)*10*T_-a.x,y+(q.y-q.py)*10*T_+11*T_*T_-a.y,z+(q.z-q.pz)*10*T_-a.z).normalize();b.xa=T_
      // nòng bắt đầu từ hướng nó đang chỉ, quay tới mục tiêu rồi MỚI bắn; lệch quá (đổi mục tiêu) thì ngừng bắn cho tới khi quay xong
      if(!b.h||b.nghi>.3){const m=o.pkS?.[i];b.h=m?V(Math.sin(o.a+m.a)*Math.cos(m.n),Math.sin(m.n),Math.cos(o.a+m.a)*Math.cos(m.n)):dich.clone();b.cho=m?0:.25;b.ban=0}b.nghi=0;b.cho-=dt
      if(b.muc===g.muc&&b.dc&&b.dc.angleTo(dich)<3*dt)b.h.add(dich).sub(b.dc).normalize();b.muc=g.muc;b.dc=dich.clone() // quét cùng tốc độ với mục tiêu, nên không bị trễ phía sau nó
      const g_=b.h.angleTo(dich),m_=Math.min((b.ban?1.5:3.6)*dt,g_*(1-Math.exp(-18*dt)));if(g_>1e-4){if(g_>3)b.h.x+=.02;b.h.lerp(dich,m_/g_).normalize()}const con=g_-m_;b.ban=b.cho<=0&&con<(b.ban?.085:.04)?1:0
      if(o.pkS)(o.pkH||=[])[i]={a:Math.atan2(b.h.x,b.h.z)-o.a,n:Math.asin(kep(b.h.y,-1,1))};if(!b.ban){b.du=0;b.so+=3;return}
      // nòng rê nhẹ quanh mục tiêu: dòng đạn lượn sóng, rải thành lưới chứ không cắm một điểm
      const u=this.t*4.2+k*1.7,h=b.h.clone();const lo=L.no?.03:.018;h.x+=Math.sin(u)*lo*b.h.z;h.z-=Math.sin(u)*lo*b.h.x;h.y+=Math.sin(u*1.37)*lo*.8;h.normalize();b.du+=dt*L.nhip;while(b.du>=1){b.du--;const tre=b.du/L.nhip,f=()=>(Math.random()-.5)*.0035,d={b,so:b.so++,L,t:tre,dai:kep(b.xa*(.99+Math.random()*.08),.12,L.dai),x:a.x,y:a.y,z:a.z,vx:(h.x+f())*L.v,vy:(h.y+f())*L.v,vz:(h.z+f())*L.v};d.x+=d.vx*tre;d.y+=d.vy*tre;d.z+=d.vz*tre;if(L.no&&Math.random()<.17)d.no=b.xa*(.88+Math.random()*.18);if(this.d.length<3300)this.d.push(d)}
      if(Math.random()<dt*20)fx.hat({phu:1,x:a.x+h.x*.8,y:a.y+h.y*.8,z:a.z+h.z*.8,k:1,c:[1,.76,.38],r0:(L.no?3:2.4)*(L.lua||1),r1:L.lua||1,a:.95,dai:.06})})}
    const cuoi=new Map();this.d=this.d.filter(d=>{d.t+=dt;d.vy-=22*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;if(d.no&&d.t>d.no){fx.hat({phu:1,x:d.x,y:d.y,z:d.z,k:1,c:[1,.66,.3],r0:4.4,r1:1.4,a:1,dai:.09});fx.hat({phu:1,x:d.x,y:d.y,z:d.z,c:[.15,.145,.14],r0:1.4,r1:4.6+Math.random()*2.4,a:.66,dai:1.5+Math.random()*.9,ma:1});return false}
      if(d.t>d.dai)return false;if(d.y<.3){if(Math.random()<(fx.dat?.3:.05))fx.dat?fx.bui(d.x,.5,d.z,2,.9):fx.cot(d.x,d.z,0);return false}
      const L=d.L,m=1-(d.t/d.dai)**3,e=Math.min(L.dash,d.t);// viên liền nhau thì nối thành MỘT đường cong, cứ ba viên có một đoạn sáng hơn; viên lẻ mới vẽ thành vệt riêng
      const p=cuoi.get(d.b),noi=p&&d.so-p.so<=2&&(d.vx*p.vx+d.vy*p.vy+d.vz*p.vz)>.9985*Math.hypot(d.vx,d.vy,d.vz)*Math.hypot(p.vx,p.vy,p.vz),q=d.so%3?.8:1.35;if(noi)this.sang.them(d.x,d.y,d.z,L.r*(d.so%3?.75:1.1),p.x,p.y,p.z,L.r*.75,L.c,q*m,.8*p.m);else this.sang.them(d.x-d.vx*e,d.y-d.vy*e,d.z-d.vz*e,L.r*.5,d.x,d.y,d.z,L.r,L.c,.3*m,1.1*m);cuoi.set(d.b,{so:d.so,x:d.x,y:d.y,z:d.z,vx:d.vx,vy:d.vy,vz:d.vz,m});return true})
    this.sang.xong()
  }
  // đạn pháo hạm: vệt lửa thuôn đuôi nằm đúng trên đường bay, bỏ lại một vệt hơi mỏng
  phao(a,b,o){this.p.push({a,b,t:0,h:Math.hypot(b.x-a.x,b.z-a.z)*Math.tan(o.goc)/4,...o})}
  vePhao(dt){const A=V(),B=V(),q=(p,t,o)=>{const u=kep(t/p.T,0,1);o.lerpVectors(p.a,p.b,u);o.y+=4*p.h*u*(1-u);return o},N=7
    this.p=this.p.filter(p=>{p.t+=dt;const e=p.t;if(e<p.T+p.duoi)for(let i=0;i<N;i++){const t0=e-p.duoi*(i+1)/N,t1=e-p.duoi*i/N;if(t1<=0||t0>=p.T)continue;q(p,t0,A);q(p,t1,B);const k=1-i/N,l=1-(i+1)/N;this.sang.them(A.x,A.y,A.z,p.r*(.25+l),B.x,B.y,B.z,p.r*(.25+k),[1,.44+.26*k,.1+.2*k],l*1.5,k*1.5)}
      for(let i=0;i<8;i++){const t0=p.T*i/8,t1=Math.min(e,p.T*(i+1)/8);if(t0>=t1)break;const al=t=>.3*kep(1-(e-t)/1.1,0,1),x=al(t0),y=al(t1);if(y<=0)continue;q(p,t0,A);q(p,t1,B);const r=t=>p.r*(.5+(e-t)*2.2);this.khoi.them(A.x,A.y,A.z,r(t0),B.x,B.y,B.z,r(t1),[.92,.92,.9],x,y)}return e<p.T+1.2})}
  dangBan(id,i){return !!this.be.get(id*64+i)?.ban}
  // vệt khói liền sau mỗi tên lửa, ở lại trên trời vài giây nên thấy cả đợt phóng đan nhau
  veTen(w,al,dt){
    for(const t of w.tl){let v=this.vet.get(t.id);if(!v)this.vet.set(t.id,v={k:KHOI[t.l]||KHOI.dk,P:[],l:0});const x=t.px+(t.x-t.px)*al,y=t.py+(t.y-t.py)*al,z=t.pz+(t.z-t.pz)*al;v.x=x;v.y=y;v.z=z;v.song=this.t;v.l-=dt;if(dt>0&&v.l<=0){v.l=.045;v.P.push({x,y,z,t:0,vx:(Math.random()-.5)*1.6+.8,vy:(Math.random()-.3)*1.2,vz:(Math.random()-.5)*1.6})}const r=v.k[0]*1.5;this.sang.them(x-t.dx*9*v.k[0],y-t.dy*9*v.k[0],z-t.dz*9*v.k[0],.1,x-t.dx,y-t.dy,z-t.dz,r,[1,.6,.22],0,1.5)}
    for(const[id,v]of this.vet){const[r0,r1,dai,a0]=v.k;for(const p of v.P){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}while(v.P.length&&v.P[0].t>dai)v.P.shift();if(!v.P.length&&v.song<this.t-.2){this.vet.delete(id);continue}const R=p=>r0+(r1-r0)*Math.sqrt(p.t/dai),A=p=>a0*(1-(p.t/dai)**1.3);for(let i=1;i<v.P.length;i++){const p=v.P[i-1],q=v.P[i];this.khoi.them(p.x,p.y,p.z,R(p),q.x,q.y,q.z,R(q),[.93,.93,.91],A(p),A(q))}const p=v.P[v.P.length-1];if(p&&v.song===this.t)this.khoi.them(p.x,p.y,p.z,R(p),v.x,v.y,v.z,r0*.7,[.95,.94,.9],A(p),a0)}
    this.vePhao(dt);this.khoi.xong()
  }
}
