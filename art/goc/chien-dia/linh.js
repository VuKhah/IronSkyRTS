// LÍNH CHIẾN ĐỊA: giữ khung xương và động tác của quan.js, làm lại phần nhìn thấy: thân gốc không gọt, áo giáp, túi đạn, ba lô, súng; vân vải, nếp, bùn tính theo chỗ trên người.
import * as T from 'three'
import {mergeGeometries,mergeVertices,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {napGlb,Linh} from '../tu-chu/linh.js'
import swat from '../tu-chu/nguon/Swat.glb'
import {nuongLinh} from '../tran-dau/quan.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI,VAI=['truong','may','at','yta','sung']
// loại bề mặt: 0 vải rằn, 1 vải bố, 2 da / cao su, 3 thép, 4 kính, 5 da người, 6 màu phe
const PHE=[{vai:0x66664c,bo:0x4b4937,mu:0x585840,balo:0x565340,phe:0x2c5c94},{vai:0x7d6a4c,bo:0x5a4835,mu:0x6b5a40,balo:0x66543c,phe:0xb5402c}],DEN=0x25231f,THEP=0x292b2b
const NAP=['position','normal','color','aSI','aSW','aR','aK']
function manh(g,mau,k,ghep,xuong,R=true){ // khối đặt theo mét ở tư thế gốc -> gắn cứng vào một xương
  g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,c=new T.Color(mau),o=new T.BufferGeometry(),d=(a,s)=>new T.BufferAttribute(new Float32Array(a),s),lap=(v)=>Array.from({length:n},()=>v).flat();o.setAttribute('aR',d(g.attributes.position.array,3));o.setAttribute('position',d(g.attributes.position.array,3));o.setAttribute('normal',d(g.attributes.normal.array,3));if(ghep)o.applyMatrix4(ghep)
  if(!R)for(let i=0;i<n;i++)o.attributes.aR.setY(i,o.attributes.aR.getY(i)+1.3);o.setAttribute('color',d(lap([c.r,c.g,c.b]),3));o.setAttribute('aSI',d(lap([xuong,0,0,0]),4));o.setAttribute('aSW',d(lap([1,0,0,0]),4));o.setAttribute('aK',d(lap([k]),1));return o}
const hop=(w,h,d,x,y,z,r=.012,rx=0,ry=0,rz=0)=>new RoundedBoxGeometry(w,h,d,1,Math.min(r,w*.45,h*.45,d*.45)).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z))
const tru=(r,l,x,y,z,truc='y',n=10,r2=r)=>{const g=new T.CylinderGeometry(r2,r,l,n);if(truc==='x')g.rotateZ(pi/2);if(truc==='z')g.rotateX(pi/2);return g.translate(x,y,z)}
function sung(may,nb,p){const L=[],a=(g,m=THEP,k=3)=>L.push(manh(g,m,k,null,nb,false)),om=p?0x59402a:0x3f3d31
  a(hop(.036,.125,.028,0,-.018,.012),DEN,2);a(tru(.014,.2,0,.012,.12,'z',8));a(hop(.032,.062,.13,0,-.012,.1,.01),om);a(hop(.04,.05,.25,0,.026,.32,.008));a(hop(.036,.045,.17,0,-.012,.33,.008),om);a(hop(.03,.1,.042,0,-.075,.268,.01,-.35),om)
  a(hop(.044,.05,.26,0,.02,.57,.01),om);for(const s of[-1,1])a(hop(.008,.014,.2,s*.026,.022,.57,.002));a(hop(.018,.012,.42,0,.055,.48,.003))
  a(tru(.0095,may?.34:.2,0,.022,may?.85:.77,'z',7));a(tru(.015,.06,0,.022,may?.99:.865,'z',8));a(hop(.008,.045,.012,0,.06,.685,.002))
  a(hop(.022,.03,.07,0,.07,.35,.004));a(tru(.021,.13,0,.1,.355,'z',12));a(tru(.027,.035,0,.1,.425,'z',12));a(tru(.018,.004,0,.1,.4435,'z',12),0x5a7a8c,4);a(tru(.024,.025,0,.1,.29,'z',12));a(hop(.028,.028,.06,.034,.04,.62,.005))
  if(may){a(hop(.1,.12,.12,.01,-.09,.38,.012),0x4b4a36,1);for(const s of[-1,1])a(tru(.006,.25,s*.035,-.09,.82,'y',5).applyMatrix4(new T.Matrix4()));a(hop(.09,.012,.03,.0,.0,.38,.003),0x8a6a34)}
  else{a(hop(.026,.075,.058,0,-.07,.392,.006,.1));a(hop(.026,.075,.056,0,-.128,.404,.006,.32));a(hop(.024,.06,.03,0,-.035,.61,.006),om)}
  // dây đeo
  let c=null;for(let i=0;i<=6;i++){const t=i/6,q=V(.024,-.02-.11*Math.sin(t*pi),.05+t*.55);if(c){const d=q.clone().sub(c),g=new T.BoxGeometry(.004,.026,d.length()+.01).applyMatrix4(new T.Matrix4().compose(c.clone().add(q).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(V(0,0,1),d.normalize()),V(1,1,1)));a(g,0x3d3a2c,1)}c=q}return L}
function trangBi(vai,p){ // [xương, khối, màu, loại]
  const M=PHE[p],L=[],a=(x,g,m=M.bo,k=1)=>L.push([x,g,m,k]),day=0x393628
  // mũ: kính bảo hộ đẩy lên trán, đế gắn ống nhòm đêm, tai nghe, quai
  a('Head',hop(.19,.055,.05,0,1.795,.142,.02,-.35),0x23231f,2);a('Head',hop(.155,.036,.02,0,1.797,.166,.012,-.35),0x3a4a50,4);for(const s of[-1,1]){a('Head',hop(.012,.026,.13,s*.112,1.772,.065,.004,-.1),day);a('Head',hop(.04,.085,.07,s*.13,1.675,.035,.016),0x34342b,2);a('Head',hop(.01,.02,.13,s*.136,1.735,.05,.003),DEN,3)}
  a('Head',hop(.045,.05,.02,0,1.845,.12,.005,-.75),DEN,3);a('Head',hop(.1,.06,.035,0,1.72,-.095,.012),M.bo);if(vai==='truong')a('Head',tru(.005,.09,-.115,1.62,.12,'z',5),DEN,2)
  // áo giáp: tấm trước, ba túi đạn có nắp, túi ngực, bộ đàm, đai vai
  a('Chest',hop(.27,.2,.05,0,1.345,.165,.02,-.06));a('Chest',hop(.15,.085,.03,-.02,1.385,.195,.01,-.06),M.balo);for(const x of[-.09,0,.09]){a('Torso',hop(.078,.135,.052,x,1.185,.185,.012));a('Torso',hop(.082,.05,.058,x,1.238,.187,.012),M.balo);a('Torso',hop(.018,.06,.006,x,1.2,.216,.002),day)}
  a('Chest',hop(.05,.115,.036,.105,1.39,.19,.008,-.05),DEN,2);a('Chest',tru(.004,.17,.122,1.52,.185,'y',5),DEN,2);for(const s of[-1,1]){a('Chest',hop(.06,.03,.23,s*.088,1.487,.05,.012));a('Torso',hop(.05,.15,.13,s*.168,1.175,.055,.016));a('ShoulderL'.replace('L',s>0?'L':'R'),hop(.09,.035,.125,s*.165,1.5,.06,.014,0,0,-s*.3),M.vai,0)}
  // đai lưng
  a('Hips',tru(1,.055,0,0,0,'y',18).applyMatrix4(new T.Matrix4().compose(V(0,1.0,.05),new T.Quaternion(),V(.178,1,.138))),day);for(const[x,z,w,h]of[[.15,-.045,.08,.12],[-.15,-.045,.08,.12],[.0,-.1,.13,.09],[-.185,.07,.05,.1],[.185,.08,.05,.11]])a('Hips',hop(w,h,.07,x,.975,z,.014,0,Math.atan2(x,z)));a('UpperLegR',hop(.045,.16,.085,-.205,.8,.05,.012),0x35332a,2);a('UpperLegR',hop(.03,.05,.04,-.212,.895,.03,.006),DEN,3)
  // ba lô theo vai
  const y=vai==='yta',B=y?0x8f8a78:M.balo;if(vai==='truong'){a('Chest',hop(.22,.28,.1,0,1.31,-.13,.03),B);a('Chest',hop(.11,.16,.05,.03,1.3,-.2,.01),0x34362c,2);a('Chest',tru(.005,.75,.09,1.78,-.15,'y',5),DEN,2)}
  else{a('Chest',hop(.29,.34,.15,0,1.27,-.155,.045),B);a('Chest',hop(.28,.075,.175,0,1.455,-.155,.032,.06),B);a('Chest',hop(.2,.17,.06,0,1.19,-.25,.022),B);for(const s of[-1,1]){a('Chest',hop(.06,.19,.1,s*.17,1.2,-.155,.022),B);a('Chest',hop(.018,.36,.008,s*.075,1.31,-.236,.003),day)}
    a('Chest',tru(.058,.33,0,1.06,-.16,'x',12),y?0x7a7664:0x4a4c3a);for(const s of[-1,1])a('Chest',tru(.061,.016,s*.1,1.06,-.16,'x',12),day);if(vai==='may')a('Chest',hop(.2,.14,.09,.0,1.31,-.27,.01),0x43452f,3)}
  if(y){a('Chest',hop(.11,.032,.006,0,1.2,-.283,.001),0x9c2a22,6);a('Chest',hop(.032,.11,.006,0,1.2,-.283,.001),0x9c2a22,6);a('Head',hop(.1,.004,.03,0,1.853,.03,.001),0x9c2a22,6);a('Head',hop(.03,.004,.1,0,1.853,.03,.001),0x9c2a22,6)}
  // dấu phe: băng tay hai bên và mảnh vải trên nắp ba lô, nhìn từ trên xuống là thấy
  for(const s of[-1,1])a(s>0?'UpperArmL':'UpperArmR',tru(.073,.062,s*.245,1.432,.06,'x',12),M.phe,6);a('Chest',vai==='truong'?hop(.14,.01,.07,0,1.456,-.13,.003):hop(.17,.012,.12,0,1.497,-.158,.003,.06),M.phe,6);return L}
function than(M,W,phe,B){ // thân gốc: thu đầu và ủng cho bớt vẻ hoạt hình, gán loại bề mặt theo màu gốc
  const C=PHE[phe],G=M.geometry.toNonIndexed(),n=G.attributes.position.count,g=new T.BufferGeometry(),v=V(),k=new Float32Array(n),c=new Float32Array(n*3),col=new T.Color(),vw=new T.Matrix4().copy(W).invert(),R=new Float32Array(n*3),p=new Float32Array(n*3);const dau=B.findIndex(b=>b.name==='Head')
  const si=new Float32Array(n*4),sw=new Float32Array(n*4);for(let i=0;i<n;i++){let hd=0;for(let q=0;q<4;q++){si[i*4+q]=G.attributes.skinIndex.getComponent(i,q);sw[i*4+q]=G.attributes.skinWeight.getComponent(i,q);if(si[i*4+q]===dau)hd+=sw[i*4+q]}
    v.fromBufferAttribute(G.attributes.position,i).applyMatrix4(vw);col.fromBufferAttribute(G.attributes.color,i);const h=col.getHexString();let m,l
    if(h==='c08a68'||h==='c08a67'){m=0xa07a5e;l=5}else if(col.b>col.r*1.6&&col.r<.02){m=0x1c2224;l=4}else if(col.r>.09){m=C.vai;l=0}else if(v.y>1.57){m=C.mu;l=1}else if(v.y<.27){m=0x2b2620;l=2}else if(Math.abs(v.x)>.5){m=0x34322a;l=2}else if(v.y>1.0){m=C.bo;l=1}else{m=0x403e31;l=2}
    if(v.y<.2&&v.z>.1)v.z=.1+(v.z-.1)*.82;if(hd>.4)v.sub(TD).multiplyScalar(.92).add(TD);k[i]=l;col.set(m).toArray(c,i*3);v.toArray(R,i*3);v.applyMatrix4(W).toArray(p,i*3)}
  g.setAttribute('position',new T.BufferAttribute(p,3));for(const[a,b,s]of[['color',c,3],['aSI',si,4],['aSW',sw,4],['aR',R,3],['aK',k,1]])g.setAttribute(a,new T.BufferAttribute(b,s));const r=toCreasedNormals(g,.95);return r}
const TD=V(0,1.587,.043)
// bản nhẹ cho lúc nhìn xa: nhập đỉnh gần nhau
function nhe(g,o){const m=new Map(),A=NAP.map(k=>g.attributes[k]),K=A.map(()=>[]),dem=[],idx=[],P=g.attributes.aR,N=g.attributes.normal,L=g.attributes.aK,S=g.attributes.aSI,lay=i=>{const nb=S.getX(i),f=L.getX(i)===3?.02:o,k=[P.getX(i),P.getY(i),P.getZ(i)].map(v=>Math.round(v/f)).join()+'|'+L.getX(i)+'|'+Math.round(g.attributes.color.getX(i)*60)+'|'+(N.getY(i)>.55?1:0)+(P.getY(i)>1.0&&N.getZ(i)>0?1:0);let j=m.get(k);if(j===undefined){j=dem.length;m.set(k,j);dem.push(0);A.forEach((a,q)=>{for(let c=0;c<a.itemSize;c++)K[q].push(q<2||q===5?0:a.getComponent(i,c))})}dem[j]++;for(const q of[0,1,5])for(let c=0;c<3;c++)K[q][j*3+c]+=A[q].getComponent(i,c);return j}
  const I=g.index;for(let i=0;i<I.count;i+=3){const a=lay(I.getX(i)),b=lay(I.getX(i+1)),c=lay(I.getX(i+2));if(a!==b&&b!==c&&a!==c)idx.push(a,b,c)}dem.forEach((d,j)=>{for(const q of[0,5])for(let c=0;c<3;c++)K[q][j*3+c]/=d;const l=Math.hypot(K[1][j*3],K[1][j*3+1],K[1][j*3+2])||1;for(let c=0;c<3;c++)K[1][j*3+c]/=l});const r=new T.BufferGeometry();NAP.forEach((k,q)=>r.setAttribute(k,new T.Float32BufferAttribute(K[q],A[q].itemSize)));r.setIndex(idx);return r}
export async function nuongLinhMoi(){
  const N=await nuongLinh(),nb=N.nb-2,kho={swat:await napGlb(swat),clip:{},vl:[],nguoi:[]},tam=new T.Scene(),chuan=g=>{for(const k in g.attributes)if(!NAP.includes(k))g.deleteAttribute(k);if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));return g};let TH=null;N.hinh=N.hinh.map(h=>{
    if(h.phe)return h // cảnh này chỉ có lính phe xanh; phe đỏ giữ bản cũ để khỏi nướng thừa
    const s={phe:h.phe,vai:h.vai==='at'?'sung':h.vai,x:0,z:0,px:0,pz:0,hx:0,hz:1,nx:0,nz:1,dung:1},l=new Linh(kho,s,tam);let M=null;l.o.traverse(o=>{if(o.isSkinnedMesh)M=o});l.g.updateMatrixWorld(true);const B=M.skeleton.bones,GH=B.map((b,i)=>M.skeleton.boneInverses[i].clone().invert().multiply(b.matrixWorld.clone().invert()))
    if(!TH){const g=mergeVertices(chuan(than(M,GH[B.findIndex(b=>b.name==='Hips')],h.phe,B)),1e-4);TH=[g,nhe(g,.034)]} // thân giống nhau ở mọi vai: nướng một lần
    const L=[];for(const[x,g,m,k]of trangBi(h.vai,h.phe)){const i=B.findIndex(b=>b.name===x);if(x==='Head')g.translate(-TD.x,-TD.y,-TD.z).scale(.92,.92,.92).translate(TD.x,TD.y,TD.z);L.push(manh(g,m,k,GH[i],i))}L.push(...sung(h.vai==='may',nb,h.phe))
    const do1=chuan(mergeGeometries(L.map(g=>{for(const k in g.attributes)if(!NAP.includes(k))g.deleteAttribute(k);return g})));l.bo();return{...h,g:mergeGeometries([TH[0],do1]),xa:mergeGeometries([TH[1],nhe(do1,.034)])}});return N}
