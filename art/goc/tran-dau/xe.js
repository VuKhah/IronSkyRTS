// XE: mượn mô hình đã duyệt của bản cũ (src/render/models, chỉ đọc), nướng thành 3 khối: thân, tháp, nòng, màu ghi vào đỉnh,
// để cả trận chỉ tốn vài lệnh vẽ.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {buildUnit} from '../../../src/render/models/units'
export function nuongXe(id,phe,phu={}){
  const rig=buildUnit(id,phe),R=rig.root;rig.setAim?.(0,false);rig.setFlight?.(true,0);const reT=phu.thap||/^(Tháp pháo|Bệ quay tháp|Tháp súng)/,reN=phu.nong||/^(Cụm nòng|Thân tháp \+ nòng|Giá súng)/;for(let i=0;i<60;i++)rig.update(.05,i*.05,new Set());R.updateMatrixWorld(true)
  let thap=null,nong=null,rada=null;R.traverse(o=>{const n=o.userData.part||'';if(!thap&&reT.test(n)&&o.isGroup)thap=o;if(!rada&&phu.rada?.test(n))rada=o;if(!nong&&reN.test(n))nong=o})
  if(phu.log){const L=[];R.traverse(o=>{if(o.userData.part)L.push(o.type+':'+o.userData.part)});console.log(id,[...new Set(L)].join(' | '))}
  const nhom={than:[],thap:[],nong:[],rada:[]},duoi=(o,g)=>{for(;o;o=o.parent)if(o===g)return true;return false}
  const gocT=thap?new T.Vector3().setFromMatrixPosition(thap.matrixWorld):new T.Vector3(),gocN=nong?new T.Vector3().setFromMatrixPosition(nong.matrixWorld):gocT,gocR=rada?new T.Vector3().setFromMatrixPosition(rada.matrixWorld):gocT
  R.traverse(m=>{if(!m.isMesh||!m.visible)return;for(let p=m;p;p=p.parent)if(!p.visible)return;const v=m.material;if(v.transparent&&v.opacity<.5)return
    const k=rada&&duoi(m,rada)?'rada':nong&&duoi(m,nong)?'nong':thap&&duoi(m,thap)?'thap':'than',g0=k==='than'?new T.Vector3():k==='thap'?gocT:k==='rada'?gocR:gocN
    let g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrixWorld).translate(-g0.x,-g0.y,-g0.z);for(const a in g.attributes)if(a!=='position'&&a!=='normal')g.deleteAttribute(a)
    if(m.matrixWorld.determinant()<0){for(const a of['position','normal']){const A=g.attributes[a].array;for(let i=0;i<A.length;i+=9)for(let c=0;c<3;c++){const t=A[i+3+c];A[i+3+c]=A[i+6+c];A[i+6+c]=t}}}
    const n=g.attributes.position.count,c=v.color||new T.Color(0x888888),C=new Float32Array(n*3);for(let i=0;i<n;i++)C.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new T.BufferAttribute(C,3));nhom[k].push(g)})
  const ra={gocT,gocN:gocN.clone().sub(gocT),gocR:gocR.clone().sub(gocT)};for(const k in nhom)ra[k]=nhom[k].length?mergeGeometries(nhom[k]):null
  if(ra.nong){ra.nong.computeBoundingBox();ra.dai=ra.nong.boundingBox.max.z}return ra
}
