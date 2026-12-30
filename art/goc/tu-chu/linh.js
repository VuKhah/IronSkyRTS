// NGƯỜI LÍNH: hoạt ảnh có sẵn (CC0) làm nền; phần "thông minh nhìn thấy được" chồng lên bằng code:
// xoay thân + đầu theo thứ đang chú ý, súng có nhiều thế cầm, hai tay bám súng bằng IK, thay đạn, ra hiệu, kéo người.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
export const napGlb=s=>new Promise((r,l)=>new GLTFLoader().parse(b64(s).buffer,'',r,l))
export function napClip(ha){
  const A=new Int16Array(b64(ha.b64).buffer),nb=ha.xuong.length,buoc=nb*4+3,ra={}
  for(const ten in ha.clip){const {n,off}=ha.clip[ten],t=Float32Array.from({length:n},(_,i)=>i/ha.fps),p=new Float32Array(n*3),tr=[]
    for(let i=0;i<n;i++)for(let c=0;c<3;c++)p[i*3+c]=A[off+i*buoc+c]/1e6
    tr.push(new T.VectorKeyframeTrack('Hips.position',t,p))
    ha.xuong.forEach((x,b)=>{const q=new Float32Array(n*4);for(let i=0;i<n;i++)for(let c=0;c<4;c++)q[i*4+c]=A[off+i*buoc+3+b*4+c]/32767;tr.push(new T.QuaternionKeyframeTrack(x+'.quaternion',t,q))})
    ra[ten]=new T.AnimationClip(ten,(n-1)/ha.fps,tr)}
  return ra
}
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),mu=(k,dt)=>1-Math.exp(-k*dt),kep=T.MathUtils.clamp
const LEN=V(0,1,0),I=Q()
// ---------- súng và trang bị dựng bằng code: gốc ở báng, +Z là nòng ----------
const hop=(w,h,d,x,y,z,m,rx=0)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.x=rx;o.castShadow=true;return o}
const mDen=new T.MeshStandardMaterial({color:0x26282a,roughness:.55,metalness:.35}),mNau=new T.MeshStandardMaterial({color:0x6d4a2c,roughness:.8})
export function taoSung(may,phe){
  const g=new T.Group(),m2=phe?mNau:mDen
  g.add(hop(.038,.1,.2,0,-.015,.1,m2),hop(.045,.075,.27,0,.015,.32,mDen),hop(.03,.1,.04,0,-.075,.27,m2,-.35),hop(.05,.055,may?.26:.22,0,.015,.55,m2))
  g.add(hop(.018,.018,may?.34:.22,0,.022,may?.8:.74,mDen),hop(.02,.05,.02,0,.055,.62,mDen),hop(.03,.035,.08,0,.07,.33,mDen))
  const bang=may?hop(.11,.12,.11,0,-.085,.38,mDen):hop(.028,.15,.06,0,-.1,.39,mDen,.22);g.add(bang);g.bang=bang
  if(may){for(const s of[-1,1]){const c=hop(.012,.012,.26,s*.035,-.02,.8,mDen);g.add(c)}}
  const than=g.children.filter(o=>o!==bang),goc=gopKhoi(than);g.remove(...than);g.add(goc)
  g.nong=V(0,.022,may?.98:.86);return g
}
// Gộp nhiều khối thành MỘT lệnh vẽ, màu ghi vào đỉnh (máy yếu nghẽn ở số lệnh vẽ, không phải số tam giác)
const vlGop=new T.MeshStandardMaterial({vertexColors:true,roughness:.82})
const toMau=(g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
function gopKhoi(ds){const L=ds.map(o=>{o.updateMatrix();const g=o.geometry.clone().applyMatrix4(o.matrix);g.deleteAttribute('uv');return toMau(g,o.material.color)}),m=new T.Mesh(mergeGeometries(L),vlGop);m.castShadow=true;return m}
export function gopNguoi(scene,phe){
  const o=clone(scene),ds=[];o.updateMatrixWorld(true);o.traverse(m=>{if(m.isSkinnedMesh)ds.push(m)});const K=ds[0].skeleton,L=[]
  for(const m of ds){const S=m.skeleton,doi=S.bones.map(b=>K.bones.findIndex(k=>k.name===b.name));S.boneInverses.forEach((v,i)=>v.elements.forEach((e,j)=>{if(doi[i]<0||Math.abs(e-K.boneInverses[doi[i]].elements[j])>1e-2*Math.max(1,Math.abs(e)))throw Error('xương lệch '+S.bones[i].name)}))
    const g=new T.BufferGeometry(),G=m.geometry,n=G.attributes.position.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4),p=new Float32Array(n*3),nn=new Float32Array(n*3),v=new T.Vector3()
    for(let i=0;i<n;i++){for(let k=0;k<4;k++){si[i*4+k]=doi[G.attributes.skinIndex.getComponent(i,k)];sw[i*4+k]=G.attributes.skinWeight.getComponent(i,k)}v.fromBufferAttribute(G.attributes.position,i).applyMatrix4(m.bindMatrix).toArray(p,i*3);v.fromBufferAttribute(G.attributes.normal,i).toArray(nn,i*3)}
    g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(nn,3));g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4));g.setIndex(G.index.clone());L.push(toMau(g,new T.Color(MAU[phe][m.material.name]??0xc08a68)))}
  const M=new T.SkinnedMesh(mergeGeometries(L),vlGop),cha=ds[0].parent;for(const m of ds)m.removeFromParent();cha.add(M);M.bind(K,new T.Matrix4());M.castShadow=M.receiveShadow=true;M.frustumCulled=false;return o
}
const MAU=[{Swat:0x5d6b4a,Swat_Black:0x363c33,Visor:0x1d2a33,vai:0x3f8fd6},{Swat:0x8b7350,Swat_Black:0x4a3528,Visor:0x2b1a14,vai:0xd6523f}]
const TAY=['L','R']
export class Linh{
  constructor(kho,s,scene){
    this.s=s;this.scene=scene;this.g=new T.Group();this.o=clone(kho.nguoi[s.phe]??=gopNguoi(kho.swat.scene,s.phe));this.g.add(this.o);scene.add(this.g)
    const M=kho.vl[s.phe]??={Swat:new T.MeshStandardMaterial({color:MAU[s.phe].Swat}),Swat_Black:new T.MeshStandardMaterial({color:MAU[s.phe].Swat_Black})}
    this.x={};this.o.traverse(o=>{if(o.isBone)this.x[o.name]=o;})
    this.g.updateMatrixWorld(true);const R=this.goc={};for(const k in this.x)R[k]=this.x[k].getWorldQuaternion(Q())
    // ngón tay nắm lại một lần, không phải tính mỗi khung hình
    for(const t of TAY)for(const k in this.x){const m=k.match(/^(Index|Middle|Ring|Pinky)(\d)([LR])$/);if(m&&m[3]===t){const b=this.x[k],q=Q().setFromAxisAngle(V(0,0,t==='R'?1:-1),.75);b.quaternion.copy(R[b.parent.name].clone().invert().multiply(q).multiply(R[k]))}}
    this.g.updateMatrixWorld(true)
    // trang bị theo vai để nhìn dáng là biết ai
    const do1={},gan=(x,o,p)=>{o.position.copy(p);(do1[x]??=[]).push(o)}
    const vai=new T.MeshStandardMaterial({color:MAU[s.phe].vai,roughness:.8}),vai2=M.Swat_Black
    gan('UpperArmL',hop(.13,.115,.115,0,0,0,vai),V(.225,1.43,.06));gan('Head',hop(.05,.03,.012,0,0,0,vai),V(0,1.83,.165))
    if(s.vai==='yta'){const t=new T.MeshStandardMaterial({color:0xe9e6da,roughness:.9}),d=new T.MeshStandardMaterial({color:0xc02a22});gan('Chest',hop(.3,.34,.15,0,0,0,t),V(0,1.33,-.13));gan('Chest',hop(.16,.05,.01,0,0,0,d),V(0,1.34,-.21));gan('Chest',hop(.05,.16,.01,0,0,0,d),V(0,1.34,-.21));gan('Head',hop(.17,.045,.2,0,0,0,t),V(0,1.87,.05))}
    else if(s.vai==='truong'||s.vai==='pho'){gan('Chest',hop(.2,.26,.1,0,0,0,vai2),V(.02,1.34,-.1));gan('Chest',hop(.012,.62,.012,0,0,0,mDen),V(.1,1.72,-.13))}
    else gan('Chest',hop(.29,.36,.15,0,0,0,s.vai==='may'?vai2:M.Swat),V(0,1.3,-.12))
    for(const x in do1){const o=gopKhoi(do1[x]),b=this.x[x];o.applyMatrix4(b.matrixWorld.clone().invert());o.castShadow=x==='Chest';b.add(o)}
    this.sung=taoSung(s.vai==='may',s.phe);scene.add(this.sung)
    this.qua=hop(.06,.1,.06,0,0,0,mDen);this.qua.visible=false;scene.add(this.qua)
    this.mx=new T.AnimationMixer(this.o);this.ac={};for(const k in kho.clip){const a=this.mx.clipAction(kho.clip[k]);a.enabled=true;a.setEffectiveWeight(0);a.play();a.w=0;this.ac[k]=a}
    this.yaw=Math.atan2(s.hx,s.hz);this.gp=V(0,-.1,.2);this.gq=Q();this.wL=1;this.wR=1;this.nguc=0;this.giat=0;this.pha=Math.random()*9;this.dau=V(s.nx,0,s.nz);this.dung=s.dung;this.tg=0;this.ra=V();this.lk=V()
    this.chieuCao=1.8
  }
  bo(){this.scene.remove(this.g,this.sung,this.qua)}
  ban(){this.giat=1}
  clip(){ // trạng thái của bộ não → trộn hoạt ảnh nền nào, ở thời điểm nào
    const s=this.s,v=s.viec,c={},t=v.k==='nap'?0:v.t+this.tre,tt={}
    const mot=(k,x)=>{c[k]=1;tt[k]=x},toc=this.toc
    if(v.k==='guc'||v.k==='chet')mot('Death01',t*1.25)
    else if(v.k==='day')mot('LayToIdle',t)
    else if(v.k==='bang')mot(v.t<.35?'Crouch_Idle_Loop':'Fixing_Kneeling',(t*1.0)%5.2)
    else if(v.k==='lan'){if(t<1.02)mot('Roll',.1+t*1.3);else c.Crouch_Idle_Loop=1}
    else if(v.k==='nem')mot('OverhandThrow',t)
    else if(v.k==='truot')mot('Slide_Start',.1+t*1.05)
    else if(v.k==='keo'){c.Walk_Loop=.35;c.Crouch_Fwd_Loop=.65}
    else if(v.k==='di'&&toc>.3){if(v.kieu==='khom')c.Crouch_Fwd_Loop=1;else if(toc<2.1)c.Walk_Loop=1;else if(toc<4)c.Jog_Fwd_Loop=1;else c.Sprint_Loop=1}
    else{const d=this.dung;c.Idle_Loop=d;c.Crouch_Idle_Loop=1-d;if(toc>.5&&v.k==='nap'){c.Idle_Loop*=.4;c.Walk_Loop=d*.6;c.Crouch_Fwd_Loop=(1-d)*.6;c.Crouch_Idle_Loop*=.4}}
    return[c,tt]
  }
  // xoay một chuỗi xương sao cho hướng `tu` (thế giới) quay dần về hướng `den`
  huong(xs,tu,den,w){const d=Q().setFromUnitVectors(tu,den);for(let i=0;i<xs.length;i++){const b=this.x[xs[i]],f=Q().slerpQuaternions(I,d,w/xs.length),q=b.getWorldQuaternion(Q()).premultiply(f);b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(q));b.updateMatrixWorld(true)}}
  truoc(ten){return V(0,0,1).applyQuaternion(this.x[ten].getWorldQuaternion(Q()).multiply(this.goc[ten].clone().invert()))}
  ik(t,dich,cuc,w,f,p){ // tay hai khúc: đặt khuỷu theo hướng `cuc`, bàn tay hướng ngón f, lòng p
    if(w<.01)return;const U=this.x['UpperArm'+t],L=this.x['LowerArm'+t],H=this.x['Hand'+t],a=U.getWorldPosition(V()),b=L.getWorldPosition(V()),c=H.getWorldPosition(V())
    if(w<1)dich=c.clone().lerp(dich,w);const la=a.distanceTo(b),lb=b.distanceTo(c),D=dich.clone().sub(a);let d=D.length();const mx=(la+lb)*.995;if(d>mx){D.multiplyScalar(mx/d);d=mx;dich=a.clone().add(D)}if(d<.08)return
    const u=D.clone().normalize(),x=(la*la-lb*lb+d*d)/(2*d),y=Math.sqrt(Math.max(0,la*la-x*x)),n=cuc.clone().addScaledVector(u,-cuc.dot(u)).normalize(),e=a.clone().addScaledVector(u,x).addScaledVector(n,y)
    const dat=(B,tu,den)=>{const q=B.getWorldQuaternion(Q()).premultiply(Q().setFromUnitVectors(tu.normalize(),den.normalize()));B.quaternion.copy(B.parent.getWorldQuaternion(Q()).invert().multiply(q));B.updateMatrixWorld(true)}
    dat(U,b.clone().sub(a),e.clone().sub(a));dat(L,H.getWorldPosition(V()).sub(L.getWorldPosition(V())),dich.clone().sub(L.getWorldPosition(V())))
    if(f){const f0=V(t==='R'?-1:1,0,0),p0=V(0,-1,0),kh=(f,p)=>{p=p.clone().addScaledVector(f,-p.dot(f)).normalize();return new T.Matrix4().makeBasis(f,p,f.clone().cross(p))},R=Q().setFromRotationMatrix(kh(f.clone().normalize(),p).multiply(kh(f0,p0).invert())),q=R.multiply(this.goc['Hand'+t]);const cu=H.getWorldQuaternion(Q()).slerp(q,w);H.quaternion.copy(H.parent.getWorldQuaternion(Q()).invert().multiply(cu));H.updateMatrixWorld(true)}
  }
  ve(al,dt,tran,cac){
    const s=this.s,v=s.viec,x=T.MathUtils.lerp(s.px,s.x,al),z=T.MathUtils.lerp(s.pz,s.z,al);this.tre=al*.1-.1;this.tg+=dt
    const toc=Math.hypot(s.vx,s.vz);this.toc=(this.toc??0)+(toc-(this.toc??0))*mu(14,dt);this.dung+=(s.dung-this.dung)*mu(14,dt)
    const nam=v.k==='guc'||v.k==='chet'||v.k==='day',co=v.k==='nap',dich=tran.doe(s.phe).length>0
    // --- thân ---
    let yd=Math.atan2(s.hx,s.hz);if(v.k==='truot')yd=Math.atan2(v.cho.x-v.x0,v.cho.z-v.z0);let dy=yd-this.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));this.yaw+=dy*mu(nam&&v.k!=='day'?6:11,dt)
    this.g.position.set(x,0,z);this.g.rotation.y=this.yaw
    const[c,tt]=this.clip();let tong=0;const nhanh=['nem','lan','truot','day'].includes(v.k)?16:nam?14:9
    for(const k in this.ac){const a=this.ac[k];a.w+=((c[k]||0)-a.w)*mu(nhanh,dt);if(a.w<.004)a.w=0;tong+=a.w}
    const CH={Walk_Loop:1.45,Jog_Fwd_Loop:3.5,Sprint_Loop:5.4,Crouch_Fwd_Loop:1.35}
    for(const k in this.ac){const a=this.ac[k];a.setEffectiveWeight(a.w/tong);if(tt[k]!==undefined){a.time=kep(tt[k],0,a.getClip().duration-.02);a.setEffectiveTimeScale(0)}else a.setEffectiveTimeScale(CH[k]?kep(this.toc/CH[k],.3,1.6)*(v.k==='keo'?-1:1):c[k]?1:0)}
    this.mx.update(dt);this.g.updateMatrixWorld(true)
    // --- thân trên hướng về đâu ---
    const ng=V(s.nx,0,s.nz).normalize(),phai=V(-ng.z,0,ng.x) // bên phải của hướng ngắm
    const ngam=co&&(v.pha==='ban'||v.pha==='nho'),canh=co&&v.pha==='cui'&&!dich,cui=co&&!ngam&&dich,ghim=cui?kep((s.ap-.25)*1.6,0,1):0
    let nd=null,nw=0;if(ngam||canh){const l=canh?.45:.62;nd=ng.clone().multiplyScalar(Math.cos(l)).addScaledVector(phai,Math.sin(l));nd.y=-.12;nw=1}
    else if(v.k==='di'&&v.kieu==='di'){nd=ng.clone();nd.y=-.05;nw=.7}else if(v.k==='di'&&v.kieu==='khom'){nd=ng.clone();nd.y=-.45;nw=.7}
    else if(cui||v.k==='thay'){nd=V(s.hx,0,s.hz).multiplyScalar(1).addScaledVector(phai,.25);nd.y=-.45-ghim*.55;nw=.85}
    else if(v.k==='keo'){nd=V(s.hx,-1.1,s.hz);nw=1}else if(v.k==='nghi'){nd=ng.clone();nd.y=0;nw=.6}
    this.ngucW=(this.ngucW??0)+(nw-(this.ngucW??0))*mu(10,dt);if(nd){nd.normalize();this.nd=this.nd?this.nd.lerp(nd,mu(13,dt)).normalize():nd}
    if(this.nd&&this.ngucW>.02&&!nam)this.huong(['Abdomen','Torso','Chest'],this.truoc('Chest'),this.nd,this.ngucW)
    // nghiêng người ra khỏi góc tường
    const ngh=(ngam&&s.cho?s.cho.nghieng:0);this.ngh=(this.ngh??0)+(ngh-(this.ngh??0))*mu(9,dt);if(Math.abs(this.ngh)>.02&&!nam){const up=LEN.clone().addScaledVector(phai,this.ngh*.32).normalize();this.huong(['Abdomen','Torso'],LEN,up,1)}
    // --- đầu: nhìn thứ đang chú ý ---
    const D=this.x.Head.getWorldPosition(V());let nhin=null;if(s.nhin&&tran.t<s.nhin.het)nhin=V(s.nhin.x,1.3,s.nhin.z)
    const lu=tran.luu.find(l=>l.loai==='no'&&(l.x-x)**2+(l.z-z)**2<60);if(lu)nhin=V(lu.x,lu.y,lu.z)
    if(v.k==='thay'&&(v.t%1.6)<.9&&!nhin)nhin=D.clone().add(V(s.hx*.4,-.5,s.hz*.4))
    if(v.k==='bang'||v.k==='keo'&&(v.t%2.2)<1.5){const b=tran.linh[s.giup];if(b)nhin=V(b.x-b.hx*.6,.3,b.z-b.hz*.6)}
    if(v.k==='keo'&&!nhin)nhin=D.clone().addScaledVector(V(-s.hx,0,-s.hz),3).addScaledVector(phai,2.5)
    let hd=nhin&&nhin.distanceTo(D)>.4?nhin.clone().sub(D).normalize():ngam?ng.clone().setY(-.04):ghim>.4?V(s.hx,-1.1,s.hz):nam?null:ng.clone().setY(v.k==='di'?-.05:-.08)
    if(canh&&!nhin){const q=Math.sin(this.tg*.9+this.pha)*.5;hd.addScaledVector(phai,q)}
    if(v.k==='guc'){hd=V(Math.sin(this.tg*1.3+this.pha)*.7,1,Math.cos(this.tg*.9+this.pha)*.5)}
    if(hd&&v.k!=='chet'&&v.k!=='lan'&&v.k!=='day'){hd.normalize();this.dau.lerp(hd,mu(nhin?11:7,dt)).normalize();const f=this.truoc('Chest'),g=f.angleTo(this.dau),m=1.25,den=g>m?f.clone().lerp(this.dau,m/g).normalize():this.dau;this.huong(['Neck','Head'],this.truoc('Head'),den,v.k==='guc'?.6:.95)}
    // --- súng ---
    const N=this.x.Chest.getWorldPosition(V()),fN=this.truoc('Chest').setY(0).normalize(),pN=V(-fN.z,0,fN.x),F=new T.Matrix4().makeBasis(pN.clone().negate(),LEN,fN).setPosition(N),Fq=Q().setFromRotationMatrix(F),vaiP=this.x.UpperArmR.getWorldPosition(V())
    const the=(p,d,lan=0)=>{ // vị trí báng + hướng nòng trong khung ngực (trái, lên, trước)
      const dw=d.isW?d.clone().normalize():V(d.x,d.y,d.z).applyQuaternion(Fq).normalize(),r=dw.clone().cross(LEN).negate();if(r.lengthSq()<.01)r.copy(pN).negate();r.normalize();const u=dw.clone().cross(r);const m=new T.Matrix4().makeBasis(r,u,dw);return[p,Q().setFromRotationMatrix(m).multiply(Q().setFromAxisAngle(V(0,0,1),lan))]}
    let p,d,lan=0,wR=1,wL=1,toc2=12;const lung=['nem','keo','bang','lan'].includes(v.k)
    if(nam){wR=wL=0}
    else if(lung){p=V(.17,.24,-.2);d=V(-.45,-.9,-.02);wR=wL=0}
    else if(ngam){p=F.clone().invert().multiply(new T.Matrix4().setPosition(vaiP.clone().addScaledVector(ng,.05).addScaledVector(phai,-.045).add(V(0,.045,0))));p=V().setFromMatrixPosition(p);const m=v.m;d=ng.clone();if(m)d.y=kep((1.1-1.42)/Math.max(4,Math.hypot(m.x-x,m.z-z)),-.2,.1);d.isW=true;toc2=20}
    else if(v.k==='thay'){p=V(-.12,-.1,.1);d=V(.35,.35,.85);lan=-.5}
    else if(v.k==='di'&&v.kieu!=='di'&&v.kieu!=='khom'||v.k==='truot'){p=V(-.17,-.22,.12);d=V(.72,.5,.4)}
    else if(cui){p=ghim>.5?V(-.06,-.26,.17):V(-.13,-.16,.1);d=ghim>.5?V(.12,1,.1):V(.4,.75,.5)}
    else{p=V(-.13,.02,.06);d=V(.3,canh?-.12:-.5,.85)}
    this.wR+=(wR-this.wR)*mu(14,dt);const taiReload=v.k==='thay'
    if(!nam){const[tp,tq]=the(p,d,lan),lq=Fq.clone().invert().multiply(tq);this.giat*=Math.exp(-22*dt);this.gp.lerp(tp,mu(toc2,dt));this.gq.slerp(lq,mu(toc2,dt))
      this.sung.position.copy(this.gp).applyMatrix4(F);this.sung.quaternion.copy(Fq).multiply(this.gq);this.sung.position.addScaledVector(V(0,0,1).applyQuaternion(this.sung.quaternion),-this.giat*.035);this.roi=0}
    else if(v.k!=='day'){ // súng văng ra cạnh người
      this.roi=Math.min(1,(this.roi||0)+dt*2.4);const e=V(x+s.hz*.62-s.hx*.3,.05,z-s.hx*.62-s.hz*.3);if(v.k==='guc'||this.roi<1||!this.xacDat){this.sung.position.lerp(e,mu(7,dt));this.sung.quaternion.slerp(Q().setFromEuler(new T.Euler(0,this.yaw+.5,1.5)),mu(9,dt));this.xacDat=v.k==='chet'&&this.roi>=1}}
    this.sung.updateMatrixWorld(true);const gm=(a,b,c)=>V(a,b,c).applyMatrix4(this.sung.matrixWorld),gz=V(0,0,1).applyQuaternion(this.sung.quaternion),gy=V(0,1,0).applyQuaternion(this.sung.quaternion),gx=V(1,0,0).applyQuaternion(this.sung.quaternion)
    if(!nam&&this.wR>.02)this.ik('R',gm(-.03,-.085,.225),pN.clone().multiplyScalar(.8).add(V(0,-1,0)).addScaledVector(fN,-.3),this.wR,gz.clone().addScaledVector(gy,-.35),gx)
    // --- tay trái: ốp lót tay, thay băng đạn, hoặc ra hiệu ---
    let L=gm(.012,-.035,.5),fL=gz.clone().multiplyScalar(.75).addScaledVector(gx,-.6),pL=gy.clone(),cucL=V(0,-1,0).addScaledVector(pN,-.6);this.sung.bang.visible=true
    if(taiReload){const u=v.t/v.dai,bg=gm(0,-.17,.39),tui=this.x.Hips.getWorldPosition(V()).addScaledVector(pN,-.2).addScaledVector(fN,.12).add(V(0,.08,0)),len=gm(.05,.06,.3),m=(a,b,k)=>a.clone().lerp(b,T.MathUtils.smoothstep(k,0,1));L=u<.15?m(L,bg,u/.15):u<.4?m(bg,tui,(u-.15)/.25):u<.5?tui:u<.72?m(tui,bg,(u-.5)/.22):u<.85?m(bg,len,(u-.72)/.13):m(len,gm(.012,-.035,.5),(u-.85)/.15);fL=V(0,1,0).addScaledVector(gz,.3);pL=gx.clone().negate();this.sung.bang.visible=u<.17||u>.7}
    const cu=s.cu&&!ngam&&!nam&&!lung&&v.k!=='thay'?s.cu:null;this.wC=(this.wC??0)+((cu&&s.cu.t<1.25?1:0)-(this.wC??0))*mu(10,dt)
    if(cu){const S=this.x.UpperArmL.getWorldPosition(V()),h=V(cu.x-x,0,cu.z-z).normalize(),t=s.cu.t;let e;if(cu.k==='chi')e=S.clone().addScaledVector(h,.42).add(V(0,.03,0));else if(cu.k==='tien'){const k=T.MathUtils.smoothstep((t%.75)/.45,0,1);e=S.clone().add(V(0,.4*(1-k)+.06,0)).addScaledVector(h,.1+.32*k)}else{const g=t*9;e=S.clone().add(V(Math.cos(g)*.1,.4,Math.sin(g)*.1))}this.cL=e;this.cF=cu.k==='chi'||cu.k==='tien'?h:LEN.clone()}
    if(this.wC>.02&&this.cL){L.lerp(this.cL,this.wC);fL.lerp(this.cF,this.wC);cucL.lerp(V(0,-.6,0).addScaledVector(pN,-1),this.wC)}
    this.wL+=(wL-this.wL)*mu(14,dt);if(!nam&&this.wL>.02)this.ik('L',L,cucL,this.wL,fL,pL)
    // kéo thương binh: hai tay nắm vai áo
    if(v.k==='keo'){const b=cac[s.giup];if(b){const w=mu(1,1)*0+kep((v.t-.35)*3,0,1),C=b.x.Neck.getWorldPosition(V());for(const[t,k]of[['L',-1],['R',1]])this.ik(t,C.clone().addScaledVector(pN,k*.13).add(V(0,.08,0)),pN.clone().multiplyScalar(k).add(V(0,.2,0)),w,V(0,-1,0).addScaledVector(fN,.3),fN.clone().negate())}}
    // thương binh: một tay ôm vết thương, tay kia giơ lên gọi
    if(v.k==='guc'&&v.t>1.8){const b=this.x.Abdomen.getWorldPosition(V());this.ik('R',b.clone().add(V(0,.16,0)),pN.clone().add(V(0,.6,0)),.95,fN.clone().negate(),V(0,-1,0));const S=this.x.UpperArmL.getWorldPosition(V()),g=Math.sin(this.tg*2.1+this.pha);if(s.cuuBoi==null||s.keoLuc>tran.t-.3)this.ik('L',S.clone().add(V(g*.12,.36+.05*g,Math.cos(this.tg*1.7)*.1)),V(1,.2,0),kep(.55+Math.sin(this.tg*.7+this.pha)*.6,0,1),LEN,fN)}
    // quả ném trong tay
    this.qua.visible=v.k==='nem'&&!v.roi&&v.t>.1;if(this.qua.visible){this.qua.position.copy(this.x.Middle2R?.getWorldPosition(V())??N);this.qua.material=v.loai==='khoi'?mNau:mDen}
    this.x.Head.getWorldPosition(this.dinh??=V())
  }
}
