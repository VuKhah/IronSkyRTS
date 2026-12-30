// NHÀ PHỐ: sáu kiểu nhà thấp, ba kiểu nhà cao, hai kiểu đổ nát. Mỗi kiểu dựng ở cỡ chuẩn, trong game kéo giãn theo ô đất.
import * as T from 'three'
import {M4} from '../goc/goc-pho/khoi.js'
import {hat,gachVun,nha,tamTuong} from '../goc/goc-pho/nha.js'
// một dãy tường có cửa sổ thật (khoét sâu), quay về +Z của khung hiện tại
function day(G,R,k,W,h,o,mau,{cua=-1,y0=.9,cao=1.35,rong=1.1,go=0xd6cfbf,phan=1}={}){const n=Math.max(1,Math.round(W/o)),u=W/n;for(let i=0;i<n;i++){const d=i===cua,c=d?[u/2-.6,0,1.2,2.15]:R()<phan?[u/2-rong/2,y0,rong,cao]:null;G.trong(M4(i*u),()=>{tamTuong(G,k,u,h,c,.2,R,mau,d?7:R()*16|0);if(c){const[a,b,e,f]=c;G.hop('sat',e+.3,.09,.16,[a+e/2,b-.04,.06],go);G.hop('sat',e+.24,.1,.1,[a+e/2,b+f+.05,.04],go);for(const s of[a-.05,a+e+.05])G.hop('sat',.09,f,.09,[s,b+f/2,.04],go)}})}}
const quanh=(w,d,y,f)=>{for(const[x,z,a,l,i]of[[-w/2,d/2,0,w,0],[w/2,d/2,Math.PI/2,d,1],[w/2,-d/2,Math.PI,w,2],[-w/2,-d/2,-Math.PI/2,d,3]])f(M4(x,y,z,a),l,i)}
// mái bằng có bờ chắn, bể nước, cục nóng
function maiBang(G,R,w,d,H,mau,be=1){G.hop('reu',w-.3,.16,d-.3,[0,H+.06,0],0xb9b4a6);for(const s of[-1,1]){G.hop('betong',w+.3,.62,.26,[0,H+.26,s*d/2],mau,.04);G.hop('betong',.26,.62,d+.3,[s*w/2,H+.26,0],mau,.04)}
  if(be){G.hop('tuong',2.2,1.5,2.4,[-w*.2,H+.8,-d*.16],0xcfc6b4);G.hop('ton',2.6,.1,2.8,[-w*.2,H+1.6,-d*.16],0x8d877c);G.tru('thep',.6,.6,1.3,[w*.24,H+1.2,-d*.2],0x9aa0a0,14);for(const a of[-.4,.4])for(const b of[-.4,.4])G.thanh('sat',[w*.24+a,H+.1,-d*.2+b],[w*.24+a,H+.6,-d*.2+b],.05,0x4c4a44,4);G.hop('thep',1,.7,.8,[w*.18,H+.5,d*.22],0xa9adaa,.04);G.thanh('sat',[-w*.3,H+1.6,d*.1],[-w*.3,H+3.6,d*.1],.03,0x3a3833,4)}}
export const KIEU=[
  {w:7,d:5.8,h:5,f(G,R){G.trong(M4(0,0,0,0,0,0,.7),()=>nha(G,R,{w:10,d:8,h:3,doc:2.7,vach:'go',mau:0xa09280,mai:'ngoi',mauMai:0xc9a08a}))}},
  {w:7,d:5.8,h:5,f(G,R){G.trong(M4(0,0,0,0,0,0,.7),()=>nha(G,R,{w:10,d:8,h:3.2,doc:2.3,vach:'tuong',mau:0xd8ccb4,mai:'ngoi',mauMai:0xa8705c}))}},
  {w:6.6,d:5.6,h:4.8,f(G,R){G.trong(M4(0,0,0,0,0,0,.68),()=>nha(G,R,{w:9.6,d:8,h:3,doc:1.7,vach:'xay',mau:0xc4a894,mai:'ton',mauMai:0x9a9c96}))}},
  {w:7,d:6.6,h:5.2,f(G,R){ // nhà hai tầng mái bằng, ban công
    const w=7,d=6.6;G.hop('xay',w+.3,.7,d+.3,[0,.05,0],0x8f8474);for(const j of[0,1]){quanh(w,d,.4+j*2.35,(m,l,i)=>G.trong(m,()=>day(G,R,'tuong',l,2.35,2.2,[0xcdbf9f,0xbfae8e][j],{cua:!j&&i===0?1:-1,phan:.8,y0:.7,cao:1.2})));G.hop('betong',w+.16,.2,d+.16,[0,2.75+j*2.35,0],0x9f988a)}
    G.hop('betong',3,.14,1.2,[.4,2.78,d/2+.5],0xa39c8e);for(const x of[-1.05,1.85])G.hop('sat',.05,.8,1.1,[x,3.2,d/2+.55],0x5a5750);G.hop('ton',2.9,.75,.05,[.4,3.2,d/2+1.08],0x7f8f8c);maiBang(G,R,w,d,5,0xb5ad9c)}},
  {w:7.4,d:6.4,h:5,f(G,R){ // nhà chữ L có gian phụ mái tôn
    G.trong(M4(-1.1,0,-.3,0,0,0,.62),()=>nha(G,R,{w:8.4,d:8,h:3.4,doc:2.6,vach:'tuong',mau:0xb9b59c,mai:'ngoi',mauMai:0x8d6a5a}));G.trong(M4(2.5,0,.5),()=>{G.hop('xay',2.4,2.5,4.6,[0,1.25,0],0xb29a86);G.trong(M4(0,2.75,0,0,0,-.12),()=>G.hop('ton',3,.08,5.2,[0,0,0],0x8f8a80));G.hop('go',1.5,1.9,.08,[0,.95,2.33],0x6d5a48);G.hop('sat',.1,.9,1.2,[1.22,1.5,-.6],0x23282a)});for(let i=0;i<3;i++)G.hop('go',.8,.5,.6,[3+(i%2)*.3,.25+(i>1?.5:0),3.1-i*.7,R()],0x8a7355)}},
  {w:7.6,d:6,h:5.4,f(G,R){ // dãy cửa hàng hai tầng, mái hiên vải
    const w=7.6,d=6;G.hop('betong',w+.4,.5,d+.6,[0,.05,.1],0x8d877a);quanh(w,d,.3,(m,l,i)=>G.trong(m,()=>day(G,R,i?'xay':'tuong',l,2.6,i?2.6:2.53,i?0xb8a190:0x9fa79c,i?{phan:.5}:{y0:.5,cao:1.7,rong:1.9})));quanh(w,d,2.9,(m,l)=>G.trong(m,()=>day(G,R,'xay',l,2.3,1.9,0xc2a792,{y0:.6,cao:1.2,rong:.9})));G.hop('betong',w+.2,.22,d+.2,[0,2.9,0],0xa59e90)
    for(let i=0;i<3;i++)G.trong(M4(-2.53+i*2.53,2.62,d/2+.55,0,.42),()=>G.hop('vai',2.35,.05,1.25,[0,0,0],[0x8c4a3c,0x5c6b52,0x9a8458][i]));maiBang(G,R,w,d,5.2,0xa89c8a,R()<2)}},
  {w:7.8,d:7,h:9,cao:1,f(G,R){caoTang(G,R,7.8,7,4,2.1,'tuong',[0xc8bda4,0xbfb296],0)}},
  {w:7.6,d:7.4,h:9.4,cao:1,f(G,R){caoTang(G,R,7.6,7.4,4,2.2,'xay',[0xb59a86,0xb59a86],1)}},
  {w:8,d:7.2,h:10.4,cao:1,f(G,R){caoTang(G,R,8,7.2,5,1.95,'betong',[0xa9a89e,0x9c9b92],2)}}
]
function caoTang(G,R,w,d,t,h,k,m,kieu){G.hop('betong',w+.5,.8,d+.5,[0,0,0],0x8b857a);for(let j=0;j<t;j++){quanh(w,d,.35+j*h,(M,l,i)=>G.trong(M,()=>day(G,R,k,l,h,1.95,m[j%2],{cua:!j&&!i?1:-1,y0:.62,cao:1.1,rong:kieu===2?1.35:1,phan:.92})));G.hop('betong',w+(kieu===1?.3:.12),.16,d+(kieu===1?.3:.12),[0,.35+(j+1)*h,0],0x97907f)
    if(j&&kieu!==1)for(const x of[-w/2+1.95,w/2-1.95]){G.hop('betong',1.8,.12,.95,[x,.38+j*h,d/2+.42],0xa39c8e);G.hop('ton',1.8,.62,.05,[x,.75+j*h,d/2+.88],[0x8f9b98,0xa58f70,0x8d6a5a][(R()*3)|0])}}
  maiBang(G,R,w,d,.4+t*h,0xa9a294);if(kieu===2)for(const s of[-1,1])G.hop('betong',.5,t*h,.5,[s*w/2,.35+t*h/2,d/2],0x8f8d84,.05)}
// nhà sập: tường cụt răng cưa, sàn nghiêng, đống gạch, xà cháy
export const DO=[
  {w:7,d:6,h:2.4,f(G,R){doNat(G,R,7,6,1.9,'tuong',0xc6b99e)}},{w:7,d:6,h:2.4,f(G,R){doNat(G,R,7,6,2.2,'xay',0xb39a88)}},{w:7.8,d:7.2,h:4,f(G,R){doNat(G,R,7.8,7.2,4.2,'betong',0xaaa598);for(let i=0;i<3;i++)G.trong(M4(-1.6+i*1.2,1+i*.7,-.8,.2,.5-i*.2,.35),()=>G.hop('betong',3.6,.22,3.2,[0,0,0],0x97907f));for(let i=0;i<9;i++)G.thanh('sat',[R()*5-2.5,1+R(),R()*4-2],[R()*5-2.5,2.4+R()*2,R()*4-2],.03,0x5a3d2a,4)}}
]
function doNat(G,R,w,d,H,k,mau){G.hop('xay',w+.2,.5,d+.2,[0,0,0],0x867b6c);quanh(w,d,.2,(m,l)=>G.trong(m,()=>{const n=Math.round(l/.75);let h=H*(.4+R()*.6);for(let i=0;i<n;i++){h=T.MathUtils.clamp(h+(R()-.5)*H*.75,.25,H);if(R()<.16)h*=.35;G.hop(k,l/n+.01,h,.32,[(i+.5)*l/n,h/2,-.16],mau)}}));G.trong(M4(.4,0,.2),()=>gachVun(G,R,Math.min(w,d)*.46,H*.62,90));for(let i=0;i<8;i++)G.trong(M4((R()-.5)*w*.6,.7+R()*.7,(R()-.5)*d*.6,R()*6,(R()-.5)*.9),()=>G.hop('sat',.2,.16,2+R()*2,[0,0,0],0x241d18));for(let i=0;i<12;i++)G.hop(k,.5+R()*.5,.2+R()*.2,.4+R()*.4,[(R()-.5)*(w+2.6),.15,(R()-.5)*(d+2.6),R()*6,(R()-.5)*.5],mau)}
export const dungNha=(K,s)=>G=>K.f(G,hat(s))
