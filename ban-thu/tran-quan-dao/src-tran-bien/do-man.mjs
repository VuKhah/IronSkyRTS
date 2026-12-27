// node do-man.mjs <seed>: trong trận thật, tàu pháo hạm bắn được mấy tháp, có mấy loạt đủ mạn, một nhịp tốn bao nhiêu
import {TranBien} from './nao.mjs'
import {gocN,huongToi} from './bien-do.mjs'
const TK=['Kestrel','Thunderclap'],TH=['Broadside','Fathom'],s=+process.argv[2],w=new TranBien({seed:s,tuong:[[TK[s%2],TH[(s>>1)%2]],[TK[(s+1)%2],TH[((s>>1)+1)%2]]]})
let ms=0,mx=0,loat=0,don=0,ngam=0;const goc=[0,0,0,0],song=[];for(const q of w.tau)if(q.lop==='ph')song.push(q)
while(w.tick<4500&&w.thang<0){const a=performance.now();w.buoc();const d=performance.now()-a;ms+=d;mx=Math.max(mx,d);for(const e of w.sk)if(e.k==='bp'&&w.tau[e.id].lop==='ph'){loat++;if(e.du)don++}w.sk.length=0
  for(const q of song)if(q.hp>0&&typeof q.muc==='number'){ngam++;const g=gocN(huongToi(q,w.tau[q.muc])-q.a);goc[q.K.thap.filter((t,i)=>!q.thap[i].hong&&Math.abs(gocN(g-t[2]))<t[3]).length]++}}
console.log('seed',s,'ms/nhịp',(ms/w.tick).toFixed(2),'max',mx.toFixed(0),'| lượt bắn',loat,'đủ mạn',don,'| giây có mục tiêu',(ngam/10).toFixed(0),'số tháp thấy bia 0..3:',goc.map(x=>(x/ngam*100).toFixed(0)+'%').join(' '),'| sống tới',song.map(q=>q.hp>0?'hết':q.chim.toFixed(0)).join(','))
