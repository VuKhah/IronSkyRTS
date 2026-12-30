// NHÀ CỬA: chung cư tấm lắp ghép cũ, nhà gỗ, nhà cháy mái, chòi, rào, cột điện, xe con, đống gạch vụn.
import * as T from 'three'
import {M4} from './khoi.js'
export const hat=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const oCua=(i,m=.01)=>{const x=(i%4)/4,y=1-(i/4|0)/4-.25;return[[x+m,y+m],[x+.25-m,y+m],[x+.25-m,y+.25-m],[x+m,y+.25-m]]}
const oTam=i=>{const x=i%2/2,y=(i/2|0)/2,m=.002;return(u,v)=>[x+m+u*(.5-2*m),y+m+v*(.5-2*m)]}
// một tấm tường có lỗ cửa, nằm trên mặt z=0 hướng +Z, gốc ở góc trái dưới
export function tamTuong(G,k,w,h,cua,sau,R,mau,tr){
  const p=oTam(R()*4|0),q=(x0,y0,x1,y1)=>x1-x0>.01&&y1-y0>.01&&G.tu(k,[x0,y0,0],[x1,y0,0],[x1,y1,0],[x0,y1,0],mau,0,null,[p(x0/w,y0/h),p(x1/w,y0/h),p(x1/w,y1/h),p(x0/w,y1/h)])
  if(!cua)return q(0,0,w,h);const[cx,cy,cw,ch]=cua,x1=cx+cw,y1=cy+ch;q(0,0,w,cy);q(0,y1,w,h);q(0,cy,cx,y1);q(x1,cy,w,y1);const s=-sau,t=0xb8b2a6
  G.tu(k,[cx,cy,0],[x1,cy,0],[x1,cy,s],[cx,cy,s].map(v=>v),t);G.tu(k,[cx,y1,s],[x1,y1,s],[x1,y1,0],[cx,y1,0],0x777068);G.tu(k,[cx,cy,s],[cx,y1,s],[cx,y1,0],[cx,cy,0],t);G.tu(k,[x1,cy,0],[x1,y1,0],[x1,y1,s],[x1,cy,s],t)
  if(tr!=null)G.tu('cua',[cx,cy,s],[x1,cy,s],[x1,y1,s],[cx,y1,s],0xffffff,0,oCua(tr))
}
export function chungCu(G,R){ // gốc ở giữa đáy, dài theo X
  const n=15,t=5,w=3,h=2.9,d=11,L=n*w,H=t*h+.5,vo=(i,j)=>(i<3&&j>=3&&!(i===2&&j===3))||(i===3&&j===4)
  G.hop('betong',L+.5,1.4,d+.5,[0,-.2,0],0x8d877c)
  const mat=(m,n,f)=>G.trong(m,()=>{for(let i=0;i<n;i++)for(let j=0;j<t;j++)f(i,j)})
  const c=[0xf4ecd9,0xeae0ca,0xfbf4e4,0xe0d6c2]
  for(const s of[1,-1])mat(M4(-s*L/2,.5,s*d/2,s>0?0:Math.PI),n,(i,j)=>{const I=s>0?i:n-1-i;if(vo(I,j))return;G.trong(M4(i*w,j*h),()=>{const thang=i%5===2;tamTuong(G,'tuong',w,h,thang?(j?[.95,1.5,1.1,.9]:[.8,0,1.4,2.2]):[.72,.85,1.56,1.5],.24,R,c[R()*4|0],j||!thang?R()*16|0:4)
      if(!thang)G.hop('betong',1.75,.07,.3,[1.5,.82,.1],0xa8a294)
      if(thang&&!j&&s>0){G.hop('betong',2.6,.16,1.7,[1.5,2.5,.8],0xa09a8d);G.hop('betong',2.4,.3,1.6,[1.5,-.3,.8],0x9a9488);for(const x of[.4,2.6])G.hop('betong',.14,2.6,.14,[x,1.2,1.5],0x8d877c)}
      if(s>0&&!thang&&(i%5===4||i%5===0)&&j&&R()<.8){G.hop('betong',2.5,.14,1.1,[1.5,.1,.55],0xa39c8e);const m=[0x8fa0a0,0xb49a72,0x9a7060,0xa9a79a][R()*4|0];if(R()<.85){G.hop('ton2',2.5,.95,.05,[1.5,.62,1.08],m);for(const x of[.27,2.73])G.hop('ton2',.05,.95,1.05,[x,.62,.55],m)}if(R()<.4){G.tu('cua',[.3,1.1,1.05],[2.7,1.1,1.05],[2.7,2.55,1.05],[.3,2.55,1.05],0xffffff,0,oCua([0,3,5,8,11][R()*5|0]));G.hop('betong',2.5,.08,1.15,[1.5,2.6,.55],0x8a8478)}}})})
  for(const s of[1,-1])mat(M4(s*L/2,.5,s*d/2,s*Math.PI/2),4,(i,j)=>{if(s<0&&j>=3)return;G.trong(M4(i*d/4,j*h),()=>tamTuong(G,'tuong',d/4,h,(i===1&&s>0&&R()<.8)?[.8,.95,1.1,1.3]:null,.24,R,c[R()*4|0],R()*16|0))})
  for(let j=0;j<=t;j++){const hu=j>=4?3.6*w-(j===5?0:.4):j===3?2.2*w:0;G.hop('betong',L-hu-.1,.22,d-.1,[hu/2,.5+j*h-.1,0],j===t?0x77706a:0x8d877c)} // sàn các tầng, chỗ sập thì cụt
  for(let i=1;i<n;i++)for(let j=0;j<t;j++)if(i<5)if(!vo(i-1,j)||!vo(i,j))G.hop('vua2',.16,h-.2,d-.5,[-L/2+i*w,.5+j*h+h/2,0],[0xa9b0a0,0xb9a58c,0x9fa9ac][i%3]);G.hop('vua2',L-7,H-1,.18,[3,H/2+.3,0],0x8f887c)
  {const x0=-L/2+3.7*w,W=L-3.7*w;G.hop('reu',W-.5,.2,d-.4,[x0+W/2,H+.12,0],0xffffff);for(const s of[1,-1])G.hop('betong',W+.2,.85,.28,[x0+W/2,H+.35,s*(d/2-.02)],0xcfc6b2,.04);G.hop('betong',.28,.85,d+.24,[L/2-.02,H+.35,0],0xcfc6b2,.04)
    for(let i=0;i<4;i++){G.hop('tuong',2.4,1.5,2.8,[-8+i*8.2,H+.95,-1.6],0xd8cfbd);G.hop('reu',2.8,.16,3.2,[-8+i*8.2,H+1.76,-1.6],0xcccccc)}
    for(let i=0;i<16;i++){const x=-8.5+i*1.95,z=(i%2?2.3:3.7)-(i%3===0?6.6:0);G.hop('xay',.6,.95,.6,[x,H+.6,z],0xb7a99a);G.hop('betong',.8,.1,.8,[x,H+1.12,z],0x9a9488)}
    for(const x of[-3,9.5]){G.thanh('sat',[x,H,1],[x,H+3.6,1],.035,0x55504a);for(let i=0;i<4;i++)G.thanh('sat',[x-.7+i*.1,H+2.4+i*.32,1],[x+.7-i*.1,H+2.4+i*.32,1],.018,0x55504a)}}
  for(let i=0;i<46;i++){const j=3+(R()*3|0),x=-L/2+(j===3?2.2:3.65)*w+(R()-.5)*.6,z=(R()-.5)*(d-1),y=.4+j*h;G.thanh('sat',[x,y,z],[x-.4-R()*1.1,y-R()*.9+.2,z+(R()-.5)*.8],.022,0x5a3a26,4)} // cốt thép thò ra
  G.trong(M4(-L/2-1,0,1),()=>gachVun(G,R,6.5,1.9,150));G.trong(M4(-L/2+4,0,d/2+2),()=>gachVun(G,R,4,1.1,70))
}
export function gachVun(G,R,r,cao,n){for(let i=0;i<n;i++){const a=R()*6.283,q=Math.pow(R(),.75)*r,h=cao*Math.pow(1-q/r,1.3),to=(R()<.16?1.5:.62)*(1-.4*q/r),y=h*R()*.95;G.hop(R()<.2?'xay':R()<.4?'tuong':'betong',(.35+R())*to,(.16+R()*.3)*to,(.3+R()*.8)*to,[Math.cos(a)*q,y+.05,Math.sin(a)*q,R()*6,(R()-.5)*1.3,(R()-.5)*1.3],[0xb9b1a2,0xa19a8c,0xcac1b0,0x8b8579][R()*4|0])}
  for(let i=0;i<n/14;i++){const a=R()*6.283,q=R()*r*.5;G.thanh('sat',[Math.cos(a)*q,.2,Math.sin(a)*q],[Math.cos(a)*q+(R()-.5)*2,cao*.6+R()*1.1,Math.sin(a)*q+(R()-.5)*2],.024,0x5e3c28,4)}
  G.hinh('betong',new T.ConeGeometry(r*.72,cao*.82,14,3),M4(0,cao*.3,0),0x8b8374)}
// nhà một tầng mái dốc: dài w theo X, sâu d; chay = mái cháy sập, thấy bên trong
export function nha(G,R,{w=10,d=8,h=3,doc=3,vach='go',mau=0x9a8a78,mai='ngoi',mauMai=0xffffff,chay=false}){
  G.hop('xay',w+.3,.8,d+.3,[0,.1,0],0x9a8878);const n=Math.round(w/2.5),m=Math.round(d/2.7),y=.45
  const ben=(M,W,n,cua)=>G.trong(M,()=>{for(let i=0;i<n;i++){const u=W/n,c=cua===i?[u/2-.5,0,1,2.1]:R()<.72?[u/2-.55,.95,1.1,1.25]:null;G.trong(M4(i*u),()=>{tamTuong(G,vach,u,h,c,.16,R,mau,chay?(R()<.5?4:12):cua===i?7:R()*16|0);if(c){const T=chay?0x3a342e:0xd9d2c2,[a,b,e,f]=c;for(const[X,Y,A,B]of[[a+e/2,b-.05,e+.3,.1],[a+e/2,b+f+.05,e+.3,.12],[a-.06,b+f/2,.12,f],[a+e+.06,b+f/2,.12,f]])G.hop('sat',A,B,.12,[X,Y,.05],T)}})}})
  ben(M4(-w/2,y,d/2),w,n,1);ben(M4(w/2,y,-d/2,Math.PI),w,n,-1);ben(M4(w/2,y,d/2,Math.PI/2),d,m,-1);ben(M4(-w/2,y,-d/2,-Math.PI/2),d,m,-1)
  const H=y+h,o=.55,dm=doc/(d/2),D=d/2+o,S=Math.hypot(D,D*dm),g=Math.atan(dm)
  if(chay){ // trong nhà: sàn, vách trắng cáu, đồ đạc; vài kèo còn sót
    for(const[a,b,x,z]of[[w-.3,.1,0,d/2-.17],[w-.3,.1,0,-d/2+.17],[.1,d-.3,w/2-.17,0],[.1,d-.3,-w/2+.17,0]])G.hop('vua2',a,h,b,[x,y+h/2,z],0xe8e2d4);G.hop('go',w-.3,.1,d-.3,[0,y,0],0x8a6a4c)
    G.hop('vua2',.16,h,d*.58,[w*.08,y+h/2,-d*.2],0xe2dccc);G.hop('vua2',w*.42,h,.16,[-w*.28,y+h/2,d*.06],0xd6d2c6);for(const[a,b,c,x,z,m]of[[1.9,.5,.9,-3.4,-2.6,0x5f7a58],[.8,.8,.8,-1,-2.9,0x8a6844],[1.8,.75,.8,3.2,2.3,0x6e4a34],[.5,1.7,1.2,4.2,-2.6,0x7a5a3c]])G.hop('go',a,b,c,[x,y+b/2,z,R()*.4],m,.03)
    G.hop('xay',.8,doc+3.2,.8,[w*.2,H+.6-1,-.6],0xb08a78);G.hop('sat',w+.2,.14,.2,[0,H,d/2],0x201c19);G.hop('sat',w+.2,.14,.2,[0,H,-d/2],0x201c19);for(let i=0;i<6;i++){const x=-w/2+.4+i*w/5.6;if(i===2||i===3)continue;for(const s of[1,-1])if(R()<.85){const k=.45+R()*.55;G.thanh('sat',[x,H,s*d/2],[x,H+doc*k,s*d/2*(1-k)],.075,0x1d1916,4)}}
    for(let i=0;i<26;i++)G.hop('sat',.12,.1,1.2+R()*2,[(R()-.5)*w*.8,y+.2+R()*.5,(R()-.5)*d*.8,R()*6,R()*.5],0x231e1a)
    G.trong(M4(-w/2-.8,0,d/2-1),()=>gachVun(G,R,2.3,.7,34));return}
  for(const s of[1,-1]){G.trong(M4(0,H+doc+.06,0,s>0?0:Math.PI,g),()=>{G.hop(mai,w+o*2,.14,S,[0,0,S/2],mauMai);if(s>0)for(let i=0;i<5;i++)G.hop('ton',1+R(),.05,1.3+R(),[(R()-.5)*w*.8,.1,S*(.25+R()*.5),R()*.12],[0x9a8a80,0x77655a,0xb9aea2][i%3])});G.hop('sat',w+o*2+.1,.2,.06,[0,H+doc-S*Math.sin(g),s*D],0x4c443b)}
  G.hop('ngoi',w+o*2+.1,.12,.5,[0,H+doc+.13,0],0x8a8a8a);for(const s of[1,-1]){const a=new T.Vector3(s*w/2,H,s*-d/2),b=new T.Vector3(s*w/2,H,s*d/2),c=new T.Vector3(s*w/2,H+doc,0);G.tg('go',s>0?b:b,s>0?a:a,c,mau*1);G.tu('cua',...[[s*(w/2+.02),H+.5,s*.5],[s*(w/2+.02),H+.5,-s*.5],[s*(w/2+.02),H+1.5,-s*.5],[s*(w/2+.02),H+1.5,s*.5]],0xffffff,0,oCua(8));for(const t of[1,-1])G.thanh('sat',[s*(w/2+o),H+doc+.03,0],[s*(w/2+o),H-o*dm,t*D],.09,0x8d8474,4)}
  G.hop('xay',.75,2.3,.75,[w*.22,H+doc+.1,-1],0xb98a76);G.hop('betong',.95,.14,.95,[w*.22,H+doc+1.28,-1],0x8a8478);G.hop('betong',1.8,.28,1.1,[-w/2+w/n*1.5,.2,d/2+.6],0x9a9488)
}
export function rao(G,R,x0,z0,x1,z1,k='go'){const L=Math.hypot(x1-x0,z1-z0),n=L/.19|0;G.trong(M4(x0,0,z0,-Math.atan2(z1-z0,x1-x0)),()=>{for(let i=0;i<n;i++){if(R()<.07)continue;G.hop(k,.16,1.35+R()*.18,.035,[i*.19,.68,0,0,(R()-.5)*.09,(R()-.5)*.08],[0xb0a698,0x968c7e,0xc6bcaa][R()*3|0])}for(const y of[.4,1.1])G.hop(k,L,.09,.07,[L/2,y,-.06],0x8a8072);for(let i=0;i<=L/2.4;i++)G.hop(k,.13,1.6,.13,[i*2.4,.75,-.1],0x7a7064)})}
export function tuongBT(G,R,x0,z0,x1,z1){const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/2.6);G.trong(M4(x0,0,z0,-Math.atan2(z1-z0,x1-x0)),()=>{for(let i=0;i<n;i++){const g=R()<.14;G.hop('tuong',2.5,g?1:2.1,.14,[i*2.6+1.3,g?.4:1,0,0,(R()-.5)*.07,g?.12:0],[0xe8e0d0,0xd6cdbb,0xc6bdac][i%3],.03);for(const y of[.5,1.2])if(!g)G.hop('tuong',2.1,.5,.18,[i*2.6+1.3,y,0],0xcfc6b4,.05);G.hop('betong',.24,2.35,.26,[i*2.6,1.1,0],0xa8a193,.03)}})}
export function cotDien(G,ds){ds.forEach(([x,z])=>{G.tru('go',.12,.17,8.6,[x,4.2,z],0xb8a890,8);G.hop('go',1.9,.13,.13,[x,7.7,z,.5],0x7a6a58);for(const s of[-.8,0,.8])G.tru('betong',.05,.06,.22,[x+s*Math.cos(.5),7.9,z-s*Math.sin(.5)],0xd9e0dc,6)})
  for(let i=0;i<ds.length-1;i++)for(const s of[-.8,.8]){const[a,b]=[ds[i],ds[i+1]],P=k=>[a[0]+(b[0]-a[0])*k+s*.87,8-3.6*k*(1-k),a[1]+(b[1]-a[1])*k-s*.48];for(let j=0;j<9;j++)G.thanh('sat',P(j/9),P((j+1)/9),.013,0x1c1a18,3)}}
export function xeCon(G,R,m,mau,chay=false){G.trong(m,()=>{const s=chay?'sat':'xecon',c=chay?0x3a2a20:mau,k=chay?0x0c0b0a:0x1b2226
  G.dun(s,[[-2.05,.38],[-2.1,.72],[-1.95,.9],[-1.15,.95],[1,.97],[1.95,.84],[2.1,.66],[2.05,.36]],1.62,[0,0,0],c,.07);G.dun(s,[[-1.45,.93],[-1.05,1.42],[.35,1.44],[1.02,.93]],1.36,[0,0,0],c,.08);G.dun('kinh',[[-1.2,.97],[-.98,1.35],[.28,1.36],[.72,.97]],1.42,[0,0,0],k,.01);G.trong(M4(0,1.19,.72,0,.94),()=>G.hop('kinh',1.12,.62,.04,[0,0,0],k));G.trong(M4(0,1.19,-1.3,0,-.68),()=>G.hop('kinh',1.12,.55,.04,[0,0,0],k))
  for(const z of[-1.3,1.3])for(const x of[-.72,.72]){if(chay&&x*z>0)continue;G.tru('sat',.31,.31,.2,[x,.31,z,0,0,Math.PI/2],0x191817,14);G.tru('sat',.17,.17,.22,[x,.31,z,0,0,Math.PI/2],chay?0x4a3224:0x8d8d88,10)}
  if(!chay){G.hop('sat',1.6,.12,.14,[0,.5,2.1],0x9a9a94);G.hop('sat',1.6,.12,.14,[0,.5,-2.12],0x9a9a94);for(const x of[-.58,.58]){G.hop('sat',.26,.16,.05,[x,.7,2.09],0xe6e2d0);G.hop('sat',.26,.14,.05,[x,.74,-2.09],0x8a2418)}}})}
export function thungPhuy(G,x,z,mau,nam){const m=nam?M4(x,.3,z,.6,0,Math.PI/2):M4(x,.45,z);G.trong(m,()=>{G.tru('xecon',.29,.29,.88,[0,0,0],mau,16);for(const y of[-.42,-.14,.14,.42])G.tru('xecon',.305,.305,.035,[0,y,0],mau,16,.8)})}
