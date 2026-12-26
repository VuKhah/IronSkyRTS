// node thu-ke.mjs <seed đầu> <số trận>: mỗi kế hoạch của từng tướng đi tới pha nào, kết thúc ra sao
import {Tran} from './nao.mjs'
const A=+process.argv[2]||1,N=+process.argv[3]||3,T=['Sledgehammer','Pincer','Grinder','Old Fox','Bulwark'],K={};let gio=''
for(let s=A;s<A+N;s++){const w=new Tran({seed:s,tuong:[[T[s%5],T[(s+1)%5]],[T[(s+2)%5],T[(s+3)%5]]]});w.tuDong=true;const cu=new Map(),dem={banxe:0,suon:0,sau:0,truoc:0,noxe:0,rocket:0,cuu:0,nem:0}
  const xong=(o,kq)=>{const k=o.t+' '+o.h.ten;(K[k]||=[]).push(o.p.map(([i,t])=>i+':'+t.toFixed(0)).join(' ')+' → '+kq+(o.h.lo?' LỘ':''))}
  for(let i=0;i<3600&&w.thang<0;i++){w.buoc();for(const e of w.sk){if(e.k in dem)dem[e.k]++;if(e.k==='trungxe')dem[e.m]++}w.sk.length=0;for(const d of w.sd){const h=d.kh,o=cu.get(d.id);if(o&&o.h!==h){if(!o.h.thu&&o.h.k!=='ngung')xong(o,h?.thu?(w.diem[o.h.P.id].chu===d.phe?'CHIẾM':'bỏ về giữ'):h?.k==='ngung'?'dừng':'đổi cách');cu.delete(d.id)}if(h&&!cu.has(d.id))cu.set(d.id,{h,t:d.tuong.ten,p:[],i:-1,t0:w.t});const q=cu.get(d.id);if(q&&q.i!==h.i){q.i=h.i;q.p.push([h.i,w.t-q.t0])}}}
  gio+=`seed ${s} t=${w.t.toFixed(0)} thắng=${w.thang} ${JSON.stringify(dem)}\n`}
console.log(gio);for(const k of Object.keys(K).sort()){console.log(k);for(const v of K[k])console.log('   ',v)}
