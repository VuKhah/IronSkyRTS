// VẬT LIỆU: vân ảnh + bụi bẩn theo chiều cao + mòn cạnh + bóng khe góc (AO) đọc từ một khối mờ 3 chiều nướng lúc nạp trang.
import * as T from 'three'
export const V={}
// ---------- khối AO: đánh dấu ô có vật, làm mờ, rồi mỗi điểm ảnh hỏi "phía trước mặt mình có bị che không" ----------
export function nuongAO(goc,hop,o,datDay=true){
  const s=hop.getSize(new T.Vector3()),nx=Math.ceil(s.x/o),ny=Math.ceil(s.y/o),nz=Math.ceil(s.z/o),A=new Float32Array(nx*ny*nz),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),p=new T.Vector3(),M=new T.Matrix4()
  const cham=q=>{const i=(q.x-hop.min.x)/o|0,j=(q.y-hop.min.y)/o|0,k=(q.z-hop.min.z)/o|0;if(i>=0&&j>=0&&k>=0&&i<nx&&j<ny&&k<nz)A[i+nx*(j+ny*k)]=1}
  goc.updateMatrixWorld(true);goc.traverse(m=>{if(!m.isMesh||m.userData.khongAO)return;const P=m.geometry.attributes.position,I=m.geometry.index,n=I?I.count:P.count
    for(let i=0;i<n;i+=3){const f=(v,k)=>v.fromBufferAttribute(P,I?I.getX(i+k):i+k).applyMatrix4(m.matrixWorld);f(a,0);f(b,1);f(c,2);const h=Math.max(1,Math.ceil(Math.max(a.distanceTo(b),b.distanceTo(c),a.distanceTo(c))/o/.8));if(h>400)continue
      for(let u=0;u<=h;u++)for(let v=0;v<=h-u;v++){const x=u/h,y=v/h;p.set(a.x+(b.x-a.x)*x+(c.x-a.x)*y,a.y+(b.y-a.y)*x+(c.y-a.y)*y,a.z+(b.z-a.z)*x+(c.z-a.z)*y);cham(p)}}})
  if(datDay){const j1=Math.min(ny,Math.floor((0-hop.min.y)/o));for(let k=0;k<nz;k++)for(let j=0;j<j1;j++)A.fill(1,nx*(j+ny*k),nx*(j+ny*k)+nx)}
  let S=A,D=new Float32Array(A.length);const mo=(b,n,B1,N1,B2,N2)=>{for(let u=0;u<N1;u++)for(let v=0;v<N2;v++){const q=u*B1+v*B2;let t=S[q]*3+S[q+b]+S[q+2*b];for(let i=0;i<n;i++){D[q+i*b]=t/5;t+=S[q+Math.min(n-1,i+3)*b]-S[q+Math.max(0,i-2)*b]}}[S,D]=[D,S]}
  for(let l=0;l<2;l++){mo(1,nx,nx,ny,nx*ny,nz);mo(nx,ny,1,nx,nx*ny,nz);mo(nx*ny,nz,1,nx,nx,ny)}
  const U=new Uint8Array(S.length);for(let i=0;i<U.length;i++)U[i]=S[i]*255
  const t=new T.Data3DTexture(U,nx,ny,nz);t.format=T.RedFormat;t.type=T.UnsignedByteType;t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return{t,g:hop.min.clone(),s:new T.Vector3(nx*o,ny*o,nz*o),o}
}
const trang=new T.Data3DTexture(new Uint8Array(1),1,1,1);trang.format=T.RedFormat;trang.needsUpdate=true
export const taoAO=()=>({uAO:{value:trang},uAOg:{value:new T.Vector3()},uAOs:{value:new T.Vector3(1,1,1)},uAOo:{value:1},uAOm:{value:1}})
export const ganAO=(u,a)=>{u.uAO.value=a.t;u.uAOg.value.copy(a.g);u.uAOs.value.copy(a.s);u.uAOo.value=a.o}
export const AOCANH=taoAO()
const DAU=`varying vec3 vWp,vWn,vLp,vLn;`
export const DINH=s=>{s.vertexShader='varying vec3 vWp,vWn,vLp,vLn;attribute float aM;varying float vM;attribute vec2 aP;varying vec2 vP;\n'+s.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
  {vec4 q=vec4(transformed,1.);vec3 nn=objectNormal;vLp=q.xyz;vLn=nn;
  #ifdef USE_INSTANCING
    q=instanceMatrix*q;nn=mat3(instanceMatrix)*nn;
  #endif
  vWp=(modelMatrix*q).xyz;vWn=mat3(modelMatrix)*nn;vM=aM;vP=aP;}`)}
export const AOF=`uniform highp sampler3D uAO;uniform vec3 uAOg,uAOs;uniform float uAOo,uAOm;
float occ(vec3 p){vec3 q=(p-uAOg)/uAOs;if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return 0.;return texture(uAO,q).r;}
float aoCanh(vec3 p,vec3 n){n=normalize(n);float a=occ(p+n*uAOo*2.2),b=occ(p+n*uAOo*4.5);return mix(1.,clamp(1.-smoothstep(.1,.62,a)*.55-smoothstep(.02,.42,b)*.5,.16,1.),uAOm);}\n`
export const AOANH=`{float ao=aoCanh(vWp,vWn);reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(1.,ao,.42);}`
// ban: độ bẩn chân tường, buiTren: bụi / rêu mặt trên, mon: mòn cạnh
export function vl(k,o={}){
  const{ban=.6,buiTren=0,mauBui=[.36,.31,.22],mauBan=[.17,.135,.09],mon=0,tamT=0,loang=.32,ao=AOCANH,cao=1.1,gi=0,mauGi=[.3,.13,.05],ns=1,...ts}=o
  const m=new T.MeshStandardMaterial({map:V[k],normalMap:V[k+'_n']||null,vertexColors:true,roughness:.94,metalness:0,...ts});if(m.normalMap)m.normalScale.setScalar(ns)
  const u={uN:{value:V.nhieu},uT:{value:V.tam},uG:{value:V.gi},...ao}
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);DINH(s);const f=x=>Number(x).toFixed(4),v3=a=>`vec3(${a.map(f)})`
    s.fragmentShader=DAU+'varying float vM;varying vec2 vP;uniform sampler2D uN,uT,uG;\n'+AOF+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {vec3 L=vLp;vec3 an=abs(vLn);vec2 nu=an.y>.6?L.xz:(an.x>an.z?L.zy:L.xy);vec3 n1=texture2D(uN,nu*.045).rgb,n2=texture2D(uN,nu*.31+.37).rgb;
      diffuseColor.rgb*=1.+(n1.r-.5)*${f(loang*2)}+(n2.g-.5)*${f(loang)};
      ${tamT?'if(vP.x>=0.)diffuseColor.rgb*=mix(vec3(1.),texture2D(uT,vP).rgb,'+f(tamT)+');':''}
      ${gi?`{float g=smoothstep(.52,.72,n2.r*.6+n1.g*.4+vM*.12);diffuseColor.rgb=mix(diffuseColor.rgb,${v3(mauGi)}*(.6+n2.b),g*${f(gi)});}`:''}
      ${mon?`{float w=clamp(vM*1.5+n2.b*.9-1.02,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.7+.05,min(1.,w*2.4)*${f(mon)});}`:''}
      ${ban?`{float b=smoothstep(${f(cao)},0.,vWp.y+(n2.r-.5)*1.5*${f(cao)});diffuseColor.rgb=mix(diffuseColor.rgb,${v3(mauBan)}*(.7+n2.g*.7),b*${f(ban)});}`:''}
      ${buiTren?`{float t=smoothstep(.45,.95,normalize(vWn).y)*smoothstep(.34,.62,n2.r*.55+n1.r*.45);diffuseColor.rgb=mix(diffuseColor.rgb,${v3(mauBui)}*(.7+n2.b*.6),t*${f(buiTren)});}`:''}}`).replace('#include <aomap_fragment>',AOANH)}
  m.customProgramCacheKey=()=>'gp'+[ban,buiTren,mauBui,mauBan,mon,tamT,loang,cao,gi,mauGi,ao===AOCANH].join('|');return m}
