// CÂY: thân và cành là khối, tán là vài trăm thẻ ảnh lá; pháp tuyến hướng ra ngoài tán nên cả tán bắt nắng như một khối tròn mềm.
import * as T from 'three'
import {V as VAN,DINH,AOF,AOCANH} from './van.js'
import {hat} from './nha.js'
const v3=(x,y,z)=>new T.Vector3(x,y,z)
export function vlThe(k,o={}){const m=new T.MeshStandardMaterial({map:VAN[k],alphaTest:o.at||.38,side:2,vertexColors:true,roughness:.9})
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,AOCANH);DINH(s);s.vertexShader='attribute float aGio;uniform float uGio;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position;{float g=uGio;
    #ifdef USE_INSTANCING
      vec3 q=instanceMatrix[3].xyz;
    #else
      vec3 q=modelMatrix[3].xyz;
    #endif
    float f=sin(g*1.1+q.x*.3+position.x*.6)+.5*sin(g*2.7+q.z+position.y*1.3);transformed.x+=f*.045*aGio;transformed.z+=f*.03*aGio;}`);s.uniforms.uGio=GIO
    s.fragmentShader='varying vec3 vWp,vWn,vLp,vLn;\n'+AOF+s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;').replace('#include <aomap_fragment>',`{float ao=aoCanh(vWp,vec3(0.,1.,0.));reflectedLight.indirectDiffuse*=mix(1.,ao,.7);}
      #if NUM_DIR_LIGHTS>0
        reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*.045*max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction)*.5+.6);
      #endif`)}
  m.customProgramCacheKey=()=>'the';return m}
export const GIO={value:0}
// một cây: trả hai hình học (thân, tán)
function dungCay(s,{cao=9,rong=3.6,than=3,the=230,c=1.9,rung=0}){
  const R=hat(s),P=[],N=[],U=[],C=[],G=[],TH=[],go=(a,b,r1,r2)=>{const d=v3().subVectors(b,a),g=new T.CylinderGeometry(r2,r1,d.length(),7,1,true).applyQuaternion(new T.Quaternion().setFromUnitVectors(v3(0,1,0),d.clone().normalize())).translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);TH.push(g.toNonIndexed())}
  const goc=v3(0,-.2,0),ng=v3((R()-.5)*.7,than,(R()-.5)*.7);go(goc,ng,.3*cao/9,.2*cao/9);const cum=[]
  for(let i=0;i<8;i++){const a=i/7*6.283+R()*.6,t=i===7?0:1,h=than+(cao-than)*(i===7?.82:.22+R()*.5),q=rong*(.42+R()*.22)*t,p=v3(Math.sin(a)*q,h,Math.cos(a)*q),g=ng.clone().lerp(v3(0,cao*.6,0),R()*.6);go(ng,g,.17*cao/9,.12*cao/9);go(g,p,.1*cao/9,.03);cum.push([p,rong*(.48+R()*.16)])}
  const tam=v3(0,than+(cao-than)*.45,0),A=v3(),B=v3(),Q=new T.Quaternion(),E=new T.Euler()
  for(let i=0;i<the;i++){const[p,r]=cum[i%8],d=v3(R()-.5,R()-.42,R()-.5).normalize(),k=Math.pow(R(),.4),o=p.clone().addScaledVector(d,r*k);if(o.y<than*.62)o.y=than*.62+R();const n=o.clone().sub(tam).multiply(v3(1/rong,1.5/(cao-than),1/rong)).normalize().lerp(d,.45).add(v3(0,.25,0)).normalize(),S=c*(.62+R()*.55);Q.setFromEuler(E.set((R()-.5)*1.9,R()*6.28,(R()-.5)*1.9));A.set(S/2,0,0).applyQuaternion(Q);B.set(0,S/2,0).applyQuaternion(Q)
    const sau=o.clone().sub(tam).length()/Math.max(rong,(cao-than)*.6),m=T.MathUtils.clamp(.4+sau*.62,.4,1)*(.82+R()*.34),x=.94+R()*.12;const q=[[-1,-1,0,0],[1,-1,1,0],[1,1,1,1],[-1,1,0,1]].map(([a,b,u,v])=>[o.clone().addScaledVector(A,a).addScaledVector(B,b),u,v]);for(const j of[0,1,2,0,2,3]){const[w,u,v]=q[j];P.push(w.x,w.y,w.z);N.push(n.x,n.y,n.z);U.push(u,v);C.push(m*x,m,m*.96);G.push(1)}}
  const tan=new T.BufferGeometry();for(const[k,a,n]of[['position',P,3],['normal',N,3],['uv',U,2],['color',C,3],['aGio',G,1]])tan.setAttribute(k,new T.Float32BufferAttribute(a,n))
  const tp=[],tn=[],tu=[];for(const g of TH){tp.push(...g.attributes.position.array);tn.push(...g.attributes.normal.array);tu.push(...g.attributes.uv.array)}const th=new T.BufferGeometry();th.setAttribute('position',new T.Float32BufferAttribute(tp,3));th.setAttribute('normal',new T.Float32BufferAttribute(tn,3));th.setAttribute('uv',new T.Float32BufferAttribute(tu,2));th.setAttribute('color',new T.Float32BufferAttribute(new Array(tp.length).fill(1),3))
  return{tan,th}}
export function rung(ds,vlThan){ // ds: [x,z,loại 0 xanh / 1 vàng / 2 vàng nhỏ / 3 bụi, cỡ]
  const g=new T.Group(),L=[['la_xanh',{cao:10.5,rong:4,than:3.2,the:560,c:1.45}],['la_vang',{cao:9,rong:3.1,than:2.8,the:430,c:1.25}],['la_vang',{cao:5.4,rong:2.1,than:1.3,the:250,c:.95}],['la_xanh',{cao:2,rong:1.5,than:.2,the:130,c:.78}]];L.forEach(([k,o],l)=>{const D=ds.filter(d=>d[2]===l);if(!D.length)return
    for(const p of[0,1]){const E=D.filter((_,i)=>i%2===p);if(!E.length)continue;const{tan,th}=dungCay(11+l*7+p*3,o),vt=vlThe(k);for(const[h,m]of[[tan,vt],[th,vlThan]]){const I=new T.InstancedMesh(h,m,E.length);E.forEach(([x,z,,s=1],i)=>{I.setMatrixAt(i,new T.Matrix4().compose(v3(x,0,z),new T.Quaternion().setFromAxisAngle(v3(0,1,0),i*2.1+l),v3(s,s*(.94+i%3*.06),s)));I.setColorAt(i,new T.Color().setScalar(.88+(i*37%10)/40))});I.castShadow=I.receiveShadow=true;I.userData.khongAO=1;I.frustumCulled=false;g.add(I)}}});return g}
export function lacCo(ds){const g=new T.BufferGeometry(),P=[],N=[],U=[],C=[],G=[];for(let i=0;i<2;i++){const a=i*1.57+.5,x=Math.cos(a)*.5,z=Math.sin(a)*.5,q=[[-x,0,-z,0,0],[x,0,z,1,0],[x,1,z,1,1],[-x,1,-z,0,1]];for(const j of[0,1,2,0,2,3]){const[X,Y,Z,u,v]=q[j];P.push(X,Y,Z);N.push(0,1,0);U.push(u,v*.96+.02);const c=.8+.3*Y;C.push(c,c,c);G.push(Y*1.3)}}
  for(const[k,a,n]of[['position',P,3],['normal',N,3],['uv',U,2],['color',C,3],['aGio',G,1]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));const I=new T.InstancedMesh(g,vlThe('bui',{at:.35}),ds.length),M=new T.Matrix4(),q=new T.Quaternion(),c=new T.Color();ds.forEach(([x,y,z,s,r,m],i)=>{I.setMatrixAt(i,M.compose(v3(x,y-.04,z),q.setFromAxisAngle(v3(0,1,0),r),v3(s,s*.8,s)));I.setColorAt(i,c.setRGB(...m))});I.receiveShadow=true;I.userData.khongAO=1;I.frustumCulled=false;return I}
