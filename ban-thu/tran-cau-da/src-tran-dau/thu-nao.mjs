// node thu-nao.mjs [số giây] [số seed] [seed đầu]: máy đánh máy, in diễn biến và kiểm lỗi
import {Tran,xa} from './nao.mjs'
const S=+process.argv[2]||240,N=+process.argv[3]||1,D=+process.argv[4]||1,in1=N===1,T=['Sledgehammer','Pincer','Grinder','Old Fox','Bulwark'],dem={}
for(let s=D;s<D+N;s++){const o={seed:s,tuong:[[T[s%5],T[(s+1)%5]],[T[(s+2)%5],T[(s+3)%5]]]},w=new Tran(o);w.tuDong=true;let mx=0,tong=0,ket=0,nan=0,chong=0;const t0=performance.now()
  for(let i=0;i<S*10&&w.thang<0;i++){const a=performance.now();w.buoc();const d=performance.now()-a;mx=Math.max(mx,d);tong+=d;for(const e of w.sk){dem[e.k]=(dem[e.k]||0)+1;if(in1&&['tuong','kehoach','chiem','thang','noxe','trinh','mattuong','bu'].includes(e.k))console.log(w.t.toFixed(0).padStart(4),e.phe?'ĐỎ ':'XANH',e.k,e.d!==undefined?(w.sd[e.d]||w.kq[+e.d[1]]).tuong.ten:'',e.c||e.ten||'',e.k==='chiem'?w.diem[e.id].ten:'')}w.sk.length=0
    for(const u of w.dv)if(u.hp>0){if(!(u.x>0&&u.x<280&&u.z>0&&u.z<180))nan++;if(u.xe&&u.duong&&u.ket>1.4)ket++}if(i%10===0){const X=w.dv.filter(u=>u.xe&&u.hp>0);for(let a=0;a<X.length;a++)for(let b=a+1;b<X.length;b++)if(xa(X[a],X[b])<2.6)chong++}}
  const lai=new Tran(o);lai.tuDong=true;if(N>1)while(lai.tick<w.tick)lai.buoc();console.log(`seed ${s} ${o.tuong.flat().join(',')} | t=${w.t.toFixed(0)} thắng=${w.thang} điểm=${w.diem.map(p=>p.chu)} mất=${w.mat.map(m=>m.toFixed(0))} | ms tb ${(tong/w.tick).toFixed(1)} max ${mx.toFixed(0)} | ra ngoài ${nan} kẹt ${ket} chồng ${chong} | ${N>1?'tất định '+(lai.bam()===w.bam()):''}`)}
console.log(dem)
