// BÃI THỬ CHIẾN HẠM: một con tàu đứng giữa biển trống, hai tàu bia (ngang mạn và trước mũi), một tàu sân bay ở xa để gọi không kích.
// Dùng đúng luật bắn của trận thật, chỉ bỏ phần tướng và phần lái, nên thấy gì ở đây thì trong trận cũng vậy.
import {W,H,toiBo,chan,xa} from './bien-do.mjs'
import {danhBai} from './khong.mjs'
import {choNap} from './luat-ham.mjs'
export function moBai(w,lop){
  // chỗ thoáng nhất: xa bờ và bắn thông cả ngang mạn lẫn trước mũi
  let b=null;for(let x=150;x<W-150;x+=25)for(let z=130;z<H-330;z+=25){const d=Math.min(toiBo(x,z),160);if(d<70||chan(x,z,x+200,z,1,30)||chan(x,z,x,z+200,1,30)||toiBo(x+200,z)<50||toiBo(x,z+200)<50)continue;if(!b||d>b.d)b={d,x,z}}
  const s=w.tau.find(s=>s.phe===0&&s.lop===lop),[ngang,mui]=w.sd[3].tau,cv=w.tau.find(s=>s.phe===1&&s.loai==='sb'),B=w.bai={s,ngang,mui,cv,kieu:'ngang',ban:!s.K.an},dat=(t,x,z,a)=>Object.assign(t,{x,z,px:x,pz:z,a,pa:a,v:0,lai:0,ga:0,duong:null})
  dat(s,b.x,b.z,0);dat(ngang,b.x+200,b.z,0);dat(mui,b.x,b.z+200,1.2);let xa=null;for(let g=0;g<6.28;g+=.2){const p={x:b.x+Math.sin(g)*560,z:b.z+Math.cos(g)*560};if(p.x<60||p.z<60||p.x>W-60||p.z>H-60)continue;const d=toiBo(p.x,p.z);if(!xa||d>xa.d)xa={d,...p}}dat(cv,xa.x,xa.z,0)
  s.nhieu=1;B.an=[];if(s.K.nhieu)for(const t of[w.tau.find(t=>t.phe===1&&t.loai==='tn'),w.sd[3].tau[2]]){const p=choNap(s,B.an);if(!p)continue;dat(t,p.x,p.z,.8);if(t.loai==='tn'){t.lan=true;t.sau=1}B.an.push(t)}
  for(const t of w.tau)if(![s,ngang,mui,cv,...B.an].includes(t)){t.hp=0;t.chim=-999}for(const g of w.phao)g.hp=0;for(const m of w.mb)if(m.phe===0)m.tt='mat';w.kq[1].tuong={...w.kq[1].tuong,lieu:9}
}
export function buocBai(w){
  const B=w.bai;for(const t of[B.s,B.ngang,B.mui,B.cv,...B.an]){Object.assign(t,{hp:LOAIHP(w,t),chay:0,nuoc:0,may:1,banh:1,v:0,ga:0,cl:[0,0,0],clT:w.t,muc:null,vung:null,chim:0});for(const q of t.thap)q.hong=0;t.khoi=0}
  B.s.muc=B.ban?B[B.kieu].id:null;B.s.kho=B.s.K.kho;const nl=w.nl.filter(t=>t.phe===1&&t.t>0&&t.bay<=0&&t.nghe&&!t.lac&&xa(t,B.s)<150);if(nl.some(t=>xa(t,B.s)<120))w.thaMoi(B.s,nl);else if(!w.nl.length)B.s.moi=B.s.K.moiNL||2;if(B.s.sam<=0&&!w.kq[1].dot)B.s.sam=B.s.K.sam;w.nghi[0].vung.length=w.nghi[1].vung.length=0
}
const LOAIHP=(w,t)=>t.hp0??=t.hp
export const goiKhongKich=w=>danhBai(w,w.kq[1],w.bai.s)
// ngư lôi địch lao tới từ mạn phải, để thấy mồi ngư lôi. Tàu trong bãi đứng yên nên mồi được thả xa hơn trong trận (trong trận thì tàu chạy bỏ mồi lại phía sau)
export function loiDich(w){const{s,ngang:e}=w.bai,gia={...e,K:{...e.K,ong:[[0,-4]]}};for(const t of[0,1.6])(w.hen||=[]).push({t:w.t+t,f:()=>w.phongNL(gia,{k:0},s)})}
export function phongLoi(w){const{s,ngang}=w.bai;if(!s.nlMuc)s.nlMuc={id:ngang.id,so:1,luc:w.t,het:w.t+8}}
