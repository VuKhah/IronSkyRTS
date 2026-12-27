// node thu-bang.mjs : kiểm bảng vũ khí
import{kiemBang,TAT,DAN,KIEU}from'./bang.mjs'
const L=kiemBang();console.log(L.length?'HỎNG\n'+L.join('\n'):`ổn: ${TAT.length} súng, ${Object.keys(DAN).length} loại đạn, ${Object.keys(KIEU).length} kiểu bay`);process.exit(L.length?1:0)
