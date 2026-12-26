// CÔNG SỰ, phần nhìn: bao cát, ván gỗ, cọc và dây kẽm hiện dần theo tiến độ đào của bộ não; bị phá thì vỡ tung ra và nằm lại.
// Mọi công sự dùng chung bốn lệnh vẽ. Đất lõm, đất đắp là bản đồ độ cao thật (cong-su.mjs), ở đây chỉ thêm vật liệu.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rn=(a,b)=>a+Math.random()*(b-a)
const to=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,a=new Float32Array(n*3),P=g.attributes.position,k=new T.Color();let y0=1e9,y1=-1e9;for(let i=0;i<n;i++){y0=Math.min(y0,P.getY(i));y1=Math.max(y1,P.getY(i))}for(let i=0;i<n;i++){k.set(c).multiplyScalar(.72+.36*(P.getY(i)-y0)/((y1-y0)||1));a.set([k.r,k.g,k.b],i*3)}g.setAttribute('color',new T.BufferAttribute(a,3));return g}
const hop=(w,h,d,x,y,z,c,rx=0,rz=0)=>to(new T.BoxGeometry(w,h,d).applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,0,rz)),V(1,1,1))),c)
export class VeCS{
  constructor(scene,vl,yd){
    this.yd=yd;this.L=new Map();const g={bao:to(new T.SphereGeometry(.5,8,5).scale(1.14,.5,.74),0x9c8a5f),van:hop(1.5,.09,.42,0,0,0,0x8a6a42),coc:mergeGeometries([hop(.13,1.7,.13,0,.55,0,0x6e5233,.62),hop(.13,1.7,.13,0,.55,0,0x7a5c39,-.62)]),
      kem:mergeGeometries([0,1].map(i=>to(new T.TorusGeometry(.56,.032,3,11).rotateY(Math.PI/2+(i?.35:-.35)).translate(i*.32-.16,.5,0),0xa9aca6)))}
    this.m={};this.so={};for(const k in g){const N={bao:1500,van:420,coc:260,kem:420}[k],m=new T.InstancedMesh(g[k],vl,N);m.setColorAt(0,new T.Color(1,1,1));m.count=0;m.castShadow=k!=='kem';m.receiveShadow=true;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);this.m[k]=m;this.so[k]=0}
    this.M=new T.Matrix4();this.q=new T.Quaternion();this.e=new T.Euler();this.O=new T.Matrix4().makeScale(0,0,0)
  }
  // danh sách vật liệu của một công sự: [loại, dọc, ngang, cao so với đất, xoay, tiến độ hiện ra]
  lap(C){const r=[],them=(k,u,n,h,a,t,y0)=>r.push({k,u,n,h,a,t,y0,m:rn(.86,1.1),q:rn(-.12,.12)})
    if(C.loai==='hao'){for(let i=0;i<6;i++)them('van',(i-2.5)*1.5,-.15,.06,0,.14+i*.05);for(let i=0;i<6;i++)them('van',(i-2.5)*1.5,.92,.42,0,.36+i*.03,-.15)
      for(let i=0;i<10;i++)them('bao',(i-4.5)*.96,1.5,.2,0,.3+i*.03);for(let i=0;i<9;i++)them('bao',(i-4)*.96,1.62,.56,0,.6+i*.022);for(let i=0;i<10;i++)if(i%3!==1)them('bao',(i-4.5)*.96,1.56,.9,0,.82+i*.016);for(const s of[-1,1])for(let i=0;i<3;i++)them('bao',s*4.95,1-i*.72,.22,1.4,.5+i*.1);for(let i=0;i<8;i++)them('bao',(i-3.5)*1.16,-1.62,.14,0,.7+i*.03)}
    else if(C.loai==='u'){for(let k=0;k<3;k++){const n=[13,12,9][k];for(let i=0;i<n;i++){const g=(i-(n-1)/2)*.235,R=3.95+k*.05;them('bao',Math.sin(g)*R,Math.cos(g)*R,.16+k*.35,g,.25+k*.24+i*.017)}}}
    else{for(let i=0;i<5;i++)them('coc',(i-2)*2.2,0,0,Math.PI/2,i*.15);for(let i=0;i<14;i++)them('kem',(i-6.5)*.66,0,.02,0,.2+i*.055)}
    for(const o of r)o.i=this.so[o.k]<this.m[o.k].instanceMatrix.count?this.so[o.k]++:-1;for(const k in this.m)this.m[k].count=this.so[k];return{C,r,k:-1}}
  dat(C,o,x){const m=this.m[o.k];if(o.i<0)return;const X=C.x+C.tx*o.u+C.hx*o.n,Z=C.z+C.tz*o.u+C.hz*o.n,goc=Math.atan2(-C.tz,C.tx);this.e.set(x?x.rx:o.k==='van'&&o.y0!==undefined?Math.PI/2:0,goc+o.a+o.q*(o.k==='bao'?1:.2)+(x?x.ry:0),x?x.rz:0,'YXZ')
    m.setMatrixAt(o.i,this.M.compose(V(X+(x?.dx||0),(o.y0!==undefined?this.yd(C.x+C.tx*o.u,C.z+C.tz*o.u)+.05:this.yd(X,Z))+(x?.08:o.h),Z+(x?.dz||0)),this.q.setFromEuler(this.e),V(1,x&&o.k==='kem'?.3:1,1)));const c=o.m*(x?.52:1);m.setColorAt(o.i,new T.Color(c,c,c*(x?.9:1)))}
  ve(cs){let doi=0;for(const C of cs){let o=this.L.get(C.id);if(!o)this.L.set(C.id,o=this.lap(C));if(o.sap)continue;const k=C.p>=1?99:C.p*40|0;if(k===o.k&&!C.doi)continue;o.k=k;C.doi=0;doi=1;for(const v of o.r)if(C.p>=Math.min(.99,v.t))this.dat(C,v);else if(v.i>=0)this.m[v.k].setMatrixAt(v.i,this.O)}if(doi)this.gui()}
  sap(C){const o=this.L.get(C.id);if(!o||o.sap)return;o.sap=1;for(const v of o.r){if(v.i<0)continue;if(C.p<v.t||Math.random()<.3){this.m[v.k].setMatrixAt(v.i,this.O);continue}const a=rn(0,6.3),d=rn(.1,v.k==='kem'?.9:2.2);this.dat(C,v,{dx:Math.cos(a)*d,dz:Math.sin(a)*d,rx:rn(-.7,.7),ry:rn(-1.5,1.5),rz:rn(-.6,.6)})}this.gui()}
  gui(){for(const k in this.m){this.m[k].instanceMatrix.needsUpdate=true;this.m[k].instanceColor.needsUpdate=true}}
}
