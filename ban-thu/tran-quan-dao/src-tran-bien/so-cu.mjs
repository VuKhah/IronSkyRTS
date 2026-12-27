// so với trận mẫu trước khi thêm lớp tàu: cả đội là khu trục cũ thì phải ra y hệt
import {TranBien} from './nao.mjs'
const TK=['Kestrel','Thunderclap'],TH=['Broadside','Fathom'],s=+process.argv[2],w=new TranBien({seed:s,doi:['kt','kt','kt','kt'],tuong:[[TK[s%2],TH[(s>>1)%2]],[TK[(s+1)%2],TH[((s>>1)+1)%2]]]})
while(w.tick<6000&&w.thang<0){w.buoc();w.sk.length=0}let h=0;for(const s of w.tau)h=(h*31+Math.round((s.x+s.z*3+s.hp*7)*1000))|0
const cu={1:-1232849313,2:-1255052525,3:653980577}[s];console.log(s,h,h===cu?'Y HỆT':'KHÁC')
