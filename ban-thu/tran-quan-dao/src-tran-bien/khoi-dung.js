// KHỐI DỰNG HÌNH dùng chung cho các tàu: mỗi hàm trả về một khối đã tô màu vào đỉnh, để cả con tàu gộp lại thành một lệnh vẽ.
import * as T from 'three'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const to=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,a=new Float32Array(n*3),k=new T.Color(c);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
export const hop=(w,h,d,x,y,z,c,rx=0,ry=0,rz=0)=>to(new T.BoxGeometry(w,h,d).applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(1,1,1))),c)
export const tru=(a,b,h,x,y,z,c,n=10,sz=1)=>to(new T.CylinderGeometry(a,b,h,n).scale(1,1,sz).translate(x,y,z),c),ong=(r,l,x,y,z,c,rx=0)=>to(new T.CylinderGeometry(r,r,l,8).rotateX(Math.PI/2).translate(0,0,l/2).rotateX(rx).translate(x,y,z),c)
// khối thang: đáy rộng w0 x d0, đỉnh w1 x d1, đỉnh lùi về sau s
export function khoi(w0,d0,w1,d1,h,x,y,z,c,s=0){const g=new T.BoxGeometry(1,1,1),P=g.attributes.position;for(let i=0;i<P.count;i++){const t=P.getY(i)>0;P.setXYZ(i,P.getX(i)*(t?w1:w0),t?h:0,P.getZ(i)*(t?d1:d0)+(t?s:0))}g.translate(x,y,z);g.computeVertexNormals();return to(g.toNonIndexed(),c)}
export const cau=(r,x,y,z,c)=>to(new T.SphereGeometry(r,10,7).translate(x,y,z),c)
// nửa đường viền (x >= 0, đi từ mũi về đuôi) soi gương thành đa giác đủ hai bên
export const doi=h=>[...h,...h.filter(p=>p[0]>1e-6).reverse().map(([x,z])=>[-x,z])]
// khối vát: nối đa giác đáy P0 (cao y0) với đa giác đỉnh P1 (cao y1), cùng số đỉnh. Mặt nào cũng phẳng nên bắt sáng từng mảng, đúng dáng tàu tàng hình
export function vat(P0,y0,P1,y1,c,cd=c){
  const P=[],C=[],a=new T.Color(c),b=new T.Color(cd),n=P0.length,tam=V();P0.forEach(([x,z],i)=>tam.add(V((x+P1[i][0])/2,(y0+y1)/2,(z+P1[i][1])/2)));tam.divideScalar(n)
  const tg=(p,q,r,k)=>{const N=q.clone().sub(p).cross(r.clone().sub(p)),ra=p.clone().add(q).add(r).divideScalar(3).sub(tam);if(N.dot(ra)<0)[q,r]=[r,q];for(const v of[p,q,r]){P.push(v.x,v.y,v.z);C.push(k.r,k.g,k.b)}}
  for(let i=0;i<n;i++){const j=(i+1)%n,p=V(P0[i][0],y0,P0[i][1]),q=V(P0[j][0],y0,P0[j][1]),r=V(P1[j][0],y1,P1[j][1]),s=V(P1[i][0],y1,P1[i][1]);tg(p,q,r,a);tg(p,r,s,a)}
  const o=V();P1.forEach(p=>o.add(V(p[0],y1,p[1])));o.divideScalar(n);for(let i=0;i<n;i++){const j=(i+1)%n;tg(V(P1[i][0],y1,P1[i][1]),V(P1[j][0],y1,P1[j][1]),o.clone(),b)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();return g}
// hình tám cạnh vát góc, dùng cho tháp pháo và nắp
export const tam8=(w,d,v,dz=0)=>{const x=w/2,z=d/2;return[[x-v,z+dz],[x,z-v+dz],[x,-z+v+dz],[x-v,-z+dz],[-x+v,-z+dz],[-x,-z+v+dz],[-x,z-v+dz],[-x+v,z+dz]]}
// MỒI DẪN, tàu chiến nào cũng có. Cụm mồi tên lửa: sáu ống ngắn chếch lên, ra ngoài mạn (f = 1 phải, -1 trái); y là mặt sàn; k là cỡ
export function moiTL(f,x,y,z,s,t,k=1){const M=new T.Matrix4().makeRotationY(f*.95).scale(V(k,k,k)).setPosition(f*x,y+.33*k,z),G=[hop(1.05,.3,.95,0,-.15,0,t),khoi(.95,.7,.85,.5,.5,0,0,-.1,s)];for(let i=0;i<3;i++)for(let j=0;j<2;j++)G.push(ong(.13,.95,(i-1)*.31,.25+j*.3,-.05-j*.12,j?0x4a5156:0x5d666b,-.75),ong(.09,.02,(i-1)*.31,.25+j*.3+.64,.64-j*.12,0x22272a,-.75));return G.map(g=>g.applyMatrix4(M))}
// khe thả mồi ngư lôi ở mép đuôi: máng, cửa thả, phao âm thanh màu đồng nằm sẵn
export function moiNL(f,x,y,z,t,k=1){const M=new T.Matrix4().makeScale(k,k,k).setPosition(f*x,y,z);return[hop(.95,.34,1.1,0,.15,0,0x4a5156),hop(.7,.2,.2,0,.17,-.53,0x22272a),ong(.17,.75,0,.37,-.48,0xb08a45),hop(.1,.2,1.2,-.52,.35,0,t),hop(.1,.2,1.2,.52,.35,0,t)].map(g=>g.applyMatrix4(M))}
