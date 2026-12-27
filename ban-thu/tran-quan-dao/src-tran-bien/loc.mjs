// LỐC XOÁY TRÊN BIỂN: sinh ngẫu nhiên giữa hai hạm đội, chạy theo đường cong, hút tàu vào và xoay chúng đi, hất ngư lôi và máy bay lệch hướng.
// Đường đi có báo trước nên tàu tính được trong đầu mà tránh. Lốc làm hư nhưng không tự tay diệt gọn con tàu nào. Vào tới đảo thì yếu dần.
import {W,H,kep,cd,xa,trenDao} from './bien-do.mjs'
const DT=.1,B=10
export const RLOC=190
const cho=(L,t)=>{const u=kep(t*L.v/B,0,L.P.length-1.001),i=u|0,k=u-i,a=L.P[i],b=L.P[i+1];return{x:a[0]+(b[0]-a[0])*k,z:a[1]+(b[1]-a[1])*k}}
const suc=(L,t)=>kep(t/4,0,1)*kep((L.dai-t)/5,0,1)*kep(1-L.can/4,0,1)
export function moLoc(w){w.loc=[];w.locT=34+w.r()*22}
export function buocLoc(w){
  if(w.t>w.locT&&!w.loc.length&&w.thang<0){let b=null;for(let i=0;i<9;i++){const p={x:W*(.3+w.r()*.4),z:H*(.15+w.r()*.7)};if(trenDao(p.x,p.z,30))continue;const g=[0,1].map(f=>Math.min(...w.tau.filter(s=>s.phe===f&&s.hp>0&&!s.lan).map(s=>xa(s,p)),1200)),m=Math.min(...g);const q=Math.abs(g[0]-g[1])+(m<95?300:0)+m*.6;if(!b||q<b.q)b={q,p}} // chỗ hai bên cách gần bằng nhau
    if(b){let a=w.r()*6.283,x=b.p.x,z=b.p.z,c=(w.r()-.5)*.1;const P=[[x,z]];for(let i=0;i<40;i++){if(x<120||z<120||x>W-120||z>H-120)a+=.22;c=kep(c+(w.r()-.5)*.06,-.12,.12);a+=c;x+=Math.sin(a)*B;z+=Math.cos(a)*B;P.push([x,z])}w.loc.push({id:++w.soVung,P,v:11,t:0,dai:42,can:0,x:b.p.x,z:b.p.z,px:b.p.x,pz:b.p.z,k:0});w.sk.push({k:'locden',x:b.p.x,z:b.p.z})}w.locT=w.t+(b?72+w.r()*34:4)}
  w.loc=w.loc.filter(L=>{L.t+=DT;L.px=L.x;L.pz=L.z;Object.assign(L,cho(L,L.t));if(trenDao(L.x,L.z,-4)){L.can+=DT;if(w.tick%4===0)w.sk.push({k:'loccay',x:L.x,z:L.z})}L.k=suc(L,L.t);if(L.t>L.dai||L.can>4){w.sk.push({k:'loctan',x:L.x,z:L.z});return false}return true})
}
// sức gió tại một điểm, tre giây nữa: hút vào tâm và cuốn vòng quanh. k từ 0 (rìa) tới 1 (tâm)
const F0={x:0,z:0,k:0}
export function gioLoc(w,x,z,tre=0){if(!w.loc.length)return F0;let fx=0,fz=0,K=0;for(const L of w.loc){const c=tre?cho(L,L.t+tre):L,dx=c.x-x,dz=c.z-z,d=cd(dx,dz);if(d>=RLOC)continue;const k=(1-d/RLOC)**1.25*suc(L,L.t+tre),u=dx/(d||1),v=dz/(d||1),hut=20*k*kep(d/22,0,1),cuon=18*k*kep(d/14,0,1);fx+=u*hut+v*cuon;fz+=v*hut-u*cuon;K=Math.max(K,k)}return{x:fx,z:fz,k:K}}
