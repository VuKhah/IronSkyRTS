// NGHI VẤN: mỗi bên giữ một tấm bản đồ "địch có thể đang ở đâu". Chỗ nào ta đang nhìn thấy mà trống thì xóa; chỗ khuất thì
// nghi ngờ loang ra theo tốc độ tàu. Ngư lôi từ đâu tới, tàu địch biến mất ở đâu: dồn nghi ngờ vào đó.
// Nhờ vậy cả hạm đội lùng, dội pháo, ném bom vào chỗ có lý do, không cần biết trước địch ở đâu (không ăn gian).
import {W,H,DAO,trenDao,chan,xa,kep,gocN} from './bien-do.mjs'
const O=30,NX=50,NZ=32,NUOC=new Uint8Array(NX*NZ)
for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)NUOC[j*NX+i]=trenDao(i*O+15,j*O+15,10)||j*O+15>H?0:1
export const daoGan=(x,z)=>DAO.reduce((a,b)=>Math.hypot(x-a.x,z-a.z)-a.R<Math.hypot(x-b.x,z-b.z)-b.R?a:b)
export class NghiVan{
  constructor(w,f){this.w=w;this.f=f;this.g=new Float32Array(NX*NZ);this.h=new Float32Array(NX*NZ);this.vung=[];this.so=0;for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=f?W-i*O:i*O;this.g[j*NX+i]=NUOC[j*NX+i]*kep((x-820)/500,0,1)**2}}
  gieo(x,z,R,m){const n=Math.ceil(R/O)+1,ci=x/O|0,cj=z/O|0,L=[];let s=0;for(let j=cj-n;j<=cj+n;j++)for(let i=ci-n;i<=ci+n;i++){if(i<0||j<0||i>=NX||j>=NZ||!NUOC[j*NX+i])continue;const d=Math.hypot(i*O+15-x,j*O+15-z),k=Math.exp(-((d/R)**2)*1.5);L.push([j*NX+i,k]);s+=k}if(s)for(const[k,v]of L)this.g[k]+=v/s*m}
  buoc(){ // mỗi giây một lần
    const{g,h,w,f}=this,an=w.tau.filter(s=>s.phe!==f&&s.hp>0&&s.loai!=='tn'&&w.t-(w.biet[f].get(s.id)?.t??-99)>3).length;let s=0
    for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i;if(!NUOC[k]){h[k]=0;continue}const q=(a,b)=>a<0||b<0||a>=NX||b>=NZ||!NUOC[b*NX+a]?g[k]:g[b*NX+a];let v=g[k]*.68+.08*(q(i-1,j)+q(i+1,j)+q(i,j-1)+q(i,j+1));if(v>1e-5&&w.quet(f,i*O+15,j*O+15))v=0;h[k]=v;s+=v}
    this.g=h;this.h=g;if(an&&s<.02*an){for(let k=0;k<NX*NZ;k++)if(NUOC[k]&&!w.quet(f,(k%NX)*O+15,(k/NX|0)*O+15))this.g[k]+=.01;s=0;for(const v of this.g)s+=v}if(s>0){const m=an/s;for(let k=0;k<NX*NZ;k++)this.g[k]*=m}
    // vùng nghi vấn khoanh trên mặt nước
    for(const v of this.vung){v.R=Math.min(v.R+(v.nguon==='nl'?4.6:3.2),v.Rm);if(v.nguon!=='nl'){if(w.t-v.t0<14&&!trenDao(v.x+v.tx,v.z+v.tz,8)){v.x=kep(v.x+v.tx,20,W-20);v.z=kep(v.z+v.tz,20,H-20)}const b=w.biet[f].get(v.ai);if(!b||w.t-b.t<1.2&&xa(b,v)>v.R+30){v.het=1;continue}}const c=w.tau.find(s=>s.phe!==f&&s.hp>0&&(v.nguon==='ngam'?s.id===v.ai:!s.lan)&&xa(s,v)<v.R+30&&w.t-(w.biet[f].get(s.id)?.t??-9)<1.2);if(c){v.het=1;w.sk.push({k:'vungtrung',phe:f,v:v.id,id:c.id,x:c.x,z:c.z});if(v.nguon==='nl')w.noi(w.gan(f,v)||w.tau[0],`Đúng là ${c.ten}, nấp ${daoGan(c.x,c.z).R+60>xa(daoGan(c.x,c.z),c)?'sau '+daoGan(c.x,c.z).ten:'ngoài tầm radar'}!`,5,6);continue}
      let n=0,m=0;for(let k=0;k<13;k++){const a=k*2.4,r=v.R*Math.sqrt(k/13),x=v.x+Math.sin(a)*r,z=v.z+Math.cos(a)*r;if(x<0||z<0||x>W||z>H||trenDao(x,z))continue;m++;if(w.quet(f,x,z))n++}if(v.nguon!=='ngam'&&m&&n>=m-1||w.t-v.t0>(v.bom?48:v.nguon==='ngam'?24:34)){v.het=1;w.sk.push({k:'vungsach',phe:f,v:v.id,x:v.x,z:v.z})}}
    this.vung=this.vung.filter(v=>!v.het)
  }
  // tàu địch vừa lọt vào chỗ khuất: khoanh chỗ nó có thể đang ở, vùng trôi theo hướng nó đang chạy
  matDau(c){const w=this.w,ng=c.loai==='tn'&&c.e.lan,x=kep(c.x+Math.sin(c.a)*c.v*3,20,W-20),z=kep(c.z+Math.cos(c.a)*c.v*3,20,H-20);if(this.vung.some(v=>xa(v,{x,z})<110)||this.vung.filter(v=>v.nguon===(ng?'ngam':'mat')).length>=2)return
    const v={id:++w.soVung,loat:null,nguon:ng?'ngam':'mat',ai:c.id,t0:w.t,phe:this.f,x,z,R:ng?26:38,Rm:ng?70:105,chac:.5,dem:0,tx:Math.sin(c.a)*c.v*(ng?.1:.6),tz:Math.cos(c.a)*c.v*(ng?.1:.6)};this.vung.push(v);w.sk.push({k:'vung',phe:this.f,v:v.id,x,z,moi:1,mat:1});w.noi(w.gan(this.f,v),ng?'Tàu ngầm tắt máy rồi! Nó còn quanh đây.':`Mất dấu ${c.e.ten}! Khoanh vùng đó lại!`,4,12)}
  // chỗ đáng tới nhất: nhiều nghi ngờ, không quá xa
  dinh(tu,phat=500,tranh=[]){let b=null;for(let j=1;j<NZ-1;j++)for(let i=1;i<NX-1;i++){let m=0;for(let q=-1;q<=1;q++)for(let r=-1;r<=1;r++)m+=this.g[(j+q)*NX+i+r];if(m<.004)continue;const p={x:i*O+15,z:j*O+15},d=xa(p,tu);if(tranh.some(t=>xa(t,p)<190))continue;const s=m/(1+d/phat);if(!b||s>b.s)b={...p,m,s}}return b}
}
// Nghe được một loạt ngư lôi: lần ngược đường chạy của từng quả. Hai vệt trở lên thì các đường cắt nhau ngay chỗ nó được phóng.
export function lanNguoc(w,f,loat){
  const N=w.nghi[f],T=w.nl.filter(t=>t.loat===loat&&t.nghe&&t.a0!==undefined&&!t.queo);if(!T.length)return;const L=T.map(t=>({x:t.x,z:t.z,a:t.a0+t.nhieu,run:t.run}));let x,z,R,chac=0
  if(L.length>1){let bp=null;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const g=Math.abs(gocN(L[i].a-L[j].a));if(!bp||g>bp.g)bp={g,p:L[i],q:L[j]}}const{p,q}=bp,px=Math.sin(p.a),pz=Math.cos(p.a),qx=Math.sin(q.a),qz=Math.cos(q.a),D=px*qz-pz*qx;if(Math.abs(D)>.03){const s=((q.x-p.x)*qz-(q.z-p.z)*qx)/D;if(s<0&&s>-640){x=p.x+px*s;z=p.z+pz*s;R=22-s*.11;chac=1}}}
  if(!chac){const p=L[0],sx=-Math.sin(p.a),sz=-Math.cos(p.a);let m=0,mx=0,mz=0,m2=0;for(let s=60;s<600;s+=20){const X=p.x+sx*s,Z=p.z+sz*s;if(X<0||Z<0||X>W||Z>H||trenDao(X,Z))break;if(w.quet(f,X,Z))continue;const k=chan(p.x,p.z,X+sx*60,Z+sz*60,.8)?2:1;m+=k;mx+=X*k;mz+=Z*k;m2+=s*s*k}if(!m){x=p.x+sx*260;z=p.z+sz*260}else{x=mx/m;z=mz/m}R=75}
  x=kep(x,20,W-20);z=kep(z,20,H-20);if([...w.biet[f].values()].some(c=>c.loai==='kt'&&w.t-c.t<4&&xa(c,{x,z})<R+45)){const v=N.vung.find(v=>v.loat===loat);if(v)v.het=1;return} // đang thấy kẻ bắn rồi thì khỏi đoán
  const cu=N.vung.find(v=>v.loat===loat);if(cu&&cu.chac>=chac)return cu;const v=cu||{id:++w.soVung,loat,nguon:'nl',t0:w.t,phe:f};Object.assign(v,{x,z,R,Rm:R+75,chac,tia:L.map(l=>({x:l.x,z:l.z})),dem:0});if(!cu)N.vung.push(v);N.gieo(x,z,R+20,chac?1.6:.8);w.sk.push({k:'vung',phe:f,v:v.id,x,z,moi:!cu});return v
}
