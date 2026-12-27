// node thu-bai.mjs: đo nhịp bắn của tàu pháo hạm trong bãi thử
import {TranBien} from './nao.mjs'
import {goiKhongKich,phongLoi} from './bai-thu.mjs'
const w=new TranBien({seed:4,bai:'ph'}),B=w.bai;console.log('tàu',B.s.ten,B.s.x,B.s.z);const L=[],Q=[];let pk=0,lo=0,trung=0
const chay=(s,f)=>{for(let i=0;i<s*10;i++){w.buoc();f?.();for(const e of w.sk){if(e.k==='bp'&&e.id===B.s.id)L.push(w.t.toFixed(1)+':'+e.L.map(q=>'ABX'[q[0]]).join(''));if(e.k==='pk'&&!globalThis.dau&&e.id===B.s.id){globalThis.dau=1;console.log('bệ phòng không nổ súng lúc',w.t.toFixed(1))}if(e.k==='quanong')Q.push(w.t.toFixed(1)+' bệ '+e.g);if(e.k==='pk'&&e.id===B.s.id)pk++;if(e.k==='phongnl'||e.k==='phongtl'&&e.tu===B.s.id)lo++;if(e.k==='trung'&&e.id!==B.s.id)trung++}w.sk.length=0}}
chay(25);console.log('NGANG MẠN',L.join(' '));L.length=0;B.kieu='mui';chay(14);console.log('TRƯỚC MŨI',L.join(' '),'| trúng bia',trung)
B.kieu='ngang';const so=w.nl.length;phongLoi(w);chay(4);console.log('ngư lôi',lo);lo=0;console.log('lúc',w.t.toFixed(1),'gọi không kích',goiKhongKich(w));let nong=0;chay(60,()=>{nong=Math.max(nong,B.s.pk.filter(g=>g.qua).length)});console.log('phát PK',pk,'tên lửa PK',lo,'quá nóng',Q.join(', '),'| cùng lúc nghỉ nhiều nhất',nong,'| đếm',JSON.stringify(w.dem));console.log('đợt 2',goiKhongKich(w),w.kq[1].dot?.ph)
