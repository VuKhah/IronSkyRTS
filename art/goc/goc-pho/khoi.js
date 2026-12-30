// GOM KHỐI: mọi tam giác cùng vật liệu gộp một lưới; vân dán theo mặt phẳng gần nhất, tính bằng mét nên cỡ vân đều khắp cảnh.
import * as T from 'three'
export const M4=(x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(s,s,s))
const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),N=new T.Vector3(),c0=new T.Color()
export class Gom{
  constructor(co={}){this.co=co;this.L={};this.M=[new T.Matrix4()]}
  trong(m,f){this.M.push(this.M.at(-1).clone().multiply(m));f();this.M.pop()}
  tg(k,a,b,c,mau,mon,uv,P,sm){ // một tam giác; uv tự tính nếu không đưa
    const l=this.L[k]??={p:[],n:[],u:[],c:[],m:[],P:[]},S=1/(this.co[k]||2.5),W=this.M.at(-1);N.subVectors(B.copy(b),a).cross(C.copy(c).sub(a)).normalize();const ax=Math.abs(N.x),ay=Math.abs(N.y),az=Math.abs(N.z);c0.set(mau??0xffffff)
    ;[a,b,c].forEach((v,i)=>{A.copy(v);let q=uv?.[i];if(!q){if(ay>.55){const d=Math.hypot(N.x,N.z);q=ay<.985&&d>0?[(v.x*N.z-v.z*N.x)/d*S,-(v.x*N.x+v.z*N.z)/d/ay*S]:[v.x*S,-v.z*S]}else q=ax>az?[v.z*S,v.y*S]:[v.x*S,v.y*S]}
      A.applyMatrix4(W);l.p.push(A.x,A.y,A.z);A.copy(sm?.[i]||N).transformDirection(W);l.n.push(A.x,A.y,A.z);l.u.push(q[0],q[1]);l.c.push(c0.r,c0.g,c0.b);l.m.push(Array.isArray(mon)?mon[i]:mon||0);const p=P?.[i];l.P.push(p?p[0]:-1,p?p[1]:-1)})}
  tu(k,a,b,c,d,mau,mon,uv,P){const q=v=>Array.isArray(v)?new T.Vector3(...v):v;a=q(a);b=q(b);c=q(c);d=q(d);this.tg(k,a,b,c,mau,mon,uv&&[uv[0],uv[1],uv[2]],P&&[P[0],P[1],P[2]]);this.tg(k,a,c,d,mau,mon,uv&&[uv[0],uv[2],uv[3]],P&&[P[0],P[2],P[3]])}
  hinh(k,g,m,mau,mon=0,min=false){g=g.index?g.toNonIndexed():g;const P=g.attributes.position,n=g.attributes.normal,v=i=>new T.Vector3().fromBufferAttribute(P,i),nn=i=>new T.Vector3().fromBufferAttribute(n,i);this.trong(m||new T.Matrix4(),()=>{for(let i=0;i<P.count;i+=3)this.tg(k,v(i),v(i+1),v(i+2),mau,mon,0,0,min&&[nn(i),nn(i+1),nn(i+2)])})}
  hop(k,w,h,d,m,mau,vat=0){ // hộp; vat = bề rộng cạnh vát, cạnh vát được đánh dấu "mòn"
    m=Array.isArray(m)?M4(...m):m||new T.Matrix4();if(!vat)return this.hinh(k,new T.BoxGeometry(w,h,d),m,mau)
    const H=[w/2,h/2,d/2],e=Math.min(vat,...H.map(x=>x*.9));this.trong(m,()=>{const p=(s,t)=>{const v=[0,1,2].map(i=>s[i]*(H[i]-(i===t?0:e)));return new T.Vector3(...v)},ng=(...q)=>{const c=q.reduce((a,b)=>a.clone().add(b)).divideScalar(q.length),n=new T.Vector3().subVectors(q[1],q[0]).cross(new T.Vector3().subVectors(q[2],q[0]));if(n.dot(c)<0)q.reverse();return q}
      for(let t=0;t<3;t++)for(const s of[-1,1]){const u=(t+1)%3,v=(t+2)%3,g=(a,b)=>{const S=[];S[t]=s;S[u]=a;S[v]=b;return p(S,t)};this.tu(k,...ng(g(-1,-1),g(1,-1),g(1,1),g(-1,1)),mau,.12)}
      for(let t=0;t<3;t++)for(const a of[-1,1])for(const b of[-1,1]){const u=(t+1)%3,v=(t+2)%3,S=x=>{const s=[];s[t]=x;s[u]=a;s[v]=b;return s};this.tu(k,...ng(p(S(-1),u),p(S(1),u),p(S(1),v),p(S(-1),v)),mau,1)}
      for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1])this.tg(k,...ng(p([x,y,z],0),p([x,y,z],1),p([x,y,z],2)),mau,1)})}
  tru(k,r1,r2,h,m,mau,n=12,mon=0){this.hinh(k,new T.CylinderGeometry(r1,r2,h,n),Array.isArray(m)?M4(...m):m,mau,mon,true)}
  // thân đùn: mặt cắt [z,y] đi vòng, rộng w theo x
  dun(k,ds,w,m,mau,vat=.03){const s=new T.Shape(ds.map(([z,y])=>new T.Vector2(z,y))),g=new T.ExtrudeGeometry(s,{depth:w-vat*2,bevelEnabled:vat>0,bevelSize:vat,bevelThickness:vat,bevelOffset:-vat,bevelSegments:1}).translate(0,0,-(w/2-vat)).rotateY(-Math.PI/2);const N=g.toNonIndexed();this.hinh(k,N,Array.isArray(m)?M4(...m):m||new T.Matrix4(),mau,.15)}
  thanh(k,a,b,r,mau,n=5){a=new T.Vector3(...a);b=new T.Vector3(...b);const d=b.clone().sub(a),m=new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()),new T.Vector3(1,1,1));this.hinh(k,new T.CylinderGeometry(r,r,d.length(),n,1),m,mau,0,true)}
  xong(vls,cha){const g=cha||new T.Group();for(const k in this.L){const l=this.L[k],b=new T.BufferGeometry();if(!vls[k])throw Error('thiếu vật liệu '+k);for(const[t,a,n]of[['position',l.p,3],['normal',l.n,3],['uv',l.u,2],['color',l.c,3],['aM',l.m,1],['aP',l.P,2]])b.setAttribute(t,new T.Float32BufferAttribute(a,n));const m=new T.Mesh(b,vls[k]);m.castShadow=m.receiveShadow=true;g.add(m)}return g}
}
