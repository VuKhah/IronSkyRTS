// node thu-cau.mjs <seed> [giây]: có ai chìm dưới mặt cầu, băng ngang lan can, kẹt trên cầu không; bao nhiêu đơn vị qua cầu, bao nhiêu lội suối
import {Tran} from './nao.mjs'
import {CAU,suoi} from './dia-hinh.mjs'
const s=+process.argv[2]||2,G=+process.argv[3]||200,T=['Sledgehammer','Pincer','Grinder','Old Fox','Bulwark'],w=new Tran({seed:s,tuong:[[T[s%5],T[(s+1)%5]],[T[(s+2)%5],T[(s+3)%5]]]});w.tuDong=true
const tr=(c,x,z)=>{const a=x-c.x,b=z-c.z;return[a*c.hx+b*c.hz,b*c.hx-a*c.hz]};let chim=0,lan=0,ket=0,qua=new Set(),loi=new Set(),xeCau=0;const vd=[],lau=new Map()
while(w.t<G&&w.thang<0){w.buoc();for(const u of w.dv)if(u.hp>0){let tren=0
    for(const c of CAU){const[l,n]=tr(c,u.x,u.z),[l0,n0]=tr(c,u.px,u.pz);if(Math.abs(l)<c.dai){if(Math.abs(n)<c.rong){tren=1;if(c.y-w.y(u.x,u.z)>.05)chim++;qua.add(u.id);if(u.xe)xeCau++}if(Math.abs(l0)<c.dai&&(Math.abs(n)<c.rong)!==(Math.abs(n0)<c.rong)){lan++;vd.push([w.t.toFixed(1),u.loai,u.viec.k,n0.toFixed(2),n.toFixed(2),l.toFixed(1)].join(' '))}}}
    if(!tren&&Math.abs(u.x-suoi(u.z))<1.5)loi.add(u.id)
    const di=u.xe?!!u.duong:u.viec.k==='di'&&u.viec.vi!=='theo'&&u.viec.t>0,k=lau.get(u.id);if(tren&&di){if(!k||Math.hypot(u.x-k.x,u.z-k.z)>1.5)lau.set(u.id,{x:u.x,z:u.z,t:w.t});else if(w.t-k.t>4){ket++;if(ket%10===1)vd.push('KẸT '+[w.t.toFixed(1),u.id,u.loai,u.kieu,u.x.toFixed(1),u.z.toFixed(1),u.v.toFixed(1)].join(' '))}}else lau.delete(u.id)}w.sk.length=0}
console.log(`seed ${s}, ${w.t.toFixed(0)} giây: chìm ${chim} nhịp | băng lan can ${lan} lần | kẹt trên cầu ${ket} nhịp | ${qua.size} đơn vị qua cầu, ${loi.size} đơn vị lội suối | cao mặt cầu ${CAU.map(c=>c.y.toFixed(2)+' dốc '+c.dau).join(' ; ')}`);if(vd.length)console.log('  '+vd.slice(0,8).join('\n  '))
