// VẼ MÁY BAY, TRỰC THĂNG, TÊN LỬA. Falcon và Valkyrie nướng từ mô hình đã duyệt của bản cũ; trực thăng dựng mới bằng code.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),NEN=[new T.Color(0x66756a),new T.Color(0x9c7c50)],MAUP=[new T.Color(0x2f78c8),new T.Color(0xc0341f)]
const to=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,a=new Float32Array(n*3),k=new T.Color(c);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
const hop=(w,h,d,x,y,z,c,rx=0,ry=0,rz=0)=>to(new T.BoxGeometry(w,h,d).applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(1,1,1))),c)
// thân thuôn: nối các mặt cắt tám cạnh [z, nửa rộng, đáy, đỉnh]
function thuon(S,c){const P=[],vong=([z,w,a,b])=>{const m=(b-a)*.3,k=w*.55;return[[k,a],[w,a+m],[w,b-m],[k,b],[-k,b],[-w,b-m],[-w,a+m],[-k,a]].map(([x,y])=>[x,y,z])};for(let i=1;i<S.length;i++){const A=vong(S[i-1]),B=vong(S[i]);for(let k=0;k<8;k++){const n=(k+1)%8;P.push(...A[k],...A[n],...B[k],...A[n],...B[n],...B[k])}}for(const[q,dao]of[[vong(S[0]),1],[vong(S[S.length-1]),0]])for(let k=1;k<7;k++)P.push(...q[0],...(dao?q[k+1]:q[k]),...(dao?q[k]:q[k+1]));const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();return to(g,c)}
export function dungTruc(f){ // trực thăng tác chiến: hai buồng lái so le, cánh cụt treo hộp tên lửa, đuôi dài
  const n=NEN[f].clone().multiplyScalar(.62),t=n.clone().multiplyScalar(.5),s=MAUP[f],k=0x2b3a3e,L=[thuon([[-1.1,.55,.55,1.75],[-.2,.72,.3,1.95],[1.2,.66,.28,1.6],[2.2,.44,.4,1.15],[2.85,.16,.6,.92]],n),thuon([[-4.6,.11,1.35,1.72],[-2.4,.2,1.1,1.7],[-1,.45,.75,1.8]],n),
    thuon([[.35,.4,1.5,2.05],[1,.36,1.4,1.95],[1.35,.2,1.35,1.6]],k),thuon([[1.35,.36,1.05,1.62],[2,.28,.95,1.4],[2.4,.12,.95,1.1]],k),hop(1,.55,1.7,0,2.05,-.3,t),hop(.3,.4,.3,0,2.45,-.15,t),
    hop(3.7,.1,.7,0,1.05,-.05,n),hop(.5,.12,.72,1.62,1.06,-.05,s),hop(.5,.12,.72,-1.62,1.06,-.05,s),hop(.1,1.35,.62,0,2.15,-4.5,s,-.35),hop(1.5,.07,.42,0,1.5,-4,n),hop(.16,.16,1.1,0,.2,2.1,0x1b1d1c),hop(.3,.25,.35,0,.32,1.75,t)]
  for(const q of[-1,1]){L.push(hop(.42,.42,1.15,q*1.55,.78,.05,t),hop(.3,.3,1,q*1.02,.8,.05,t),hop(.07,.75,.07,q*.62,.15,.7,t,0,0,q*.35),hop(.07,.75,.07,q*.62,.15,-.6,t,0,0,q*.35),hop(.1,.08,2.4,q*.78,-.18,.1,t));for(const a of[-.1,.1])for(const b of[-.1,.1])L.push(hop(.11,.11,.06,q*1.55+a,.78+b,.64,0xc9c4b4))}
  return mergeGeometries(L)
}
export const dungCanh=()=>mergeGeometries([0,1,2,3].map(i=>hop(.24,.04,4.1,0,0,2.1,0x23262a).rotateY(i*Math.PI/2)).concat(hop(.5,.16,.5,0,0,0,0x3a3d3e)))
export const dungDuoi=()=>mergeGeometries([0,1].map(i=>hop(.05,.12,1.5,0,0,0,0x23262a).rotateX(i*Math.PI/2)))
export const dungDu=()=>{const g=new T.SphereGeometry(1.5,10,5,0,Math.PI*2,0,Math.PI*.45);return mergeGeometries([to(g,0xe8e0cc),hop(.03,2.1,.03,.55,.1,0,0x777060,0,0,.45),hop(.03,2.1,.03,-.55,.1,0,0x777060,0,0,-.45),hop(.34,.8,.3,0,-1.2,0,0x3b4634)])}
