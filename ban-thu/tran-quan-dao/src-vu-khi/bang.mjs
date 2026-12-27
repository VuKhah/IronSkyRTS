// BẢNG VŨ KHÍ CHUNG (người dùng 27/12/2026: "mỗi loại súng mỗi loại đạn, không còn chọn đạn"). Mọi con số là số tạm.
//   SÚNG  -> trỏ tới ĐÚNG MỘT loại đạn (trường `dan` là một mã, không bao giờ là danh sách)
//   ĐẠN   -> trỏ tới ĐÚNG MỘT kiểu bay, giữ tốc độ, sát thương, ngòi nổ, hiệu quả theo mục tiêu, cách vẽ
//   KIỂU BAY -> luật chung: bay ra sao, đảo / nhà có chắn không, trượt thì đi đâu
// Thêm vũ khí mới = thêm một dòng ở SUNG; chỉ khi đạn bay kiểu chưa từng có mới phải viết thêm code vẽ.
export const MUC=['Lính','Xe nhẹ','Xe nặng','Công sự','Tàu','Tàu ngầm','Máy bay','Tên lửa']
export const KIEU={
  thang:{ten:'Bắn thẳng',luat:'Từng phát, đi gần thẳng tới điểm ngắm. Đồi, nhà, đảo chắn được. Trượt thì cày xuống phía sau mục tiêu.',che:'Bị chắn'},
  dong:{ten:'Dòng đạn',luat:'Nòng quay tới mục tiêu rồi mới nhả một dòng liên tục. Nòng rê theo thì cả dòng uốn cong.',che:'Bị chắn'},
  cau:{ten:'Cầu vồng',luat:'Bắn vọt lên rồi rơi xuống một điểm. Qua được đồi, nhà. Không đuổi theo, xe chạy thì né được.',che:'Bay qua'},
  rai:{ten:'Rải thảm',luat:'Cả loạt phóng nối nhau, rơi rải quanh một vùng. Không khóa mục tiêu.',che:'Bay qua'},
  duoi:{ten:'Đuổi theo',luat:'Tự lái bám mục tiêu. Mồi dẫn và gây nhiễu làm nó lạc.',che:'Bị chắn'},
  dung:{ten:'Phóng vọt',luat:'Vọt lên cao, ngả ngang bay qua chướng ngại rồi chúi xuống mục tiêu.',che:'Bay qua'},
  nuoc:{ten:'Dưới nước',luat:'Chạy ngầm, tự dò mục tiêu. Đảo chắn được, mồi âm thanh kéo lệch được.',che:'Bị chắn'},
  roi:{ten:'Rơi tự do',luat:'Rời máy bay, giữ đà tiến rồi rơi. Máy bay phải bay ngang qua đầu mục tiêu.',che:'Bay qua'},
  song:{ten:'Chùm sóng',luat:'Không có viên đạn: phủ cả một hình nón cùng lúc.',che:'Bị chắn'},
}
// hq: hiệu quả 0..3 theo thứ tự MUC. st: sát thương, đạn pháo tăng = 1. no: bán kính nổ (m). ngoi: cham | gan (nổ khi tới gần) | -
// chan: bắn hạ được không. v: tốc độ bay trong bản thử (m/s). ve: thông số vẽ (dòng đạn: nhip viên/giây, dai giây sống, r bề rộng, dash phần sáng)
export const DAN={
  sung:   {ten:'Đạn súng',kieu:'dong',kho:'Đạn',v:330,st:.03,no:0,ngoi:'cham',hq:[3,1,0,0,0,0,1,0],hinh:'vien',ve:{nhip:11,dai:.9,r:.09,dash:.026,lua:.5,c:[1,.74,.36]}},
  tudong: {ten:'Đạn xuyên cỡ nhỏ',kieu:'dong',kho:'Đạn',v:330,st:.25,no:0,ngoi:'cham',hq:[1,3,1,1,1,0,1,0],hinh:'vien',ve:{nhip:5,dai:1.1,r:.2,dash:.05,lua:1,c:[1,.62,.2]}},
  xoay:   {ten:'Đạn vonfram',kieu:'dong',kho:'Đạn',v:330,st:.04,no:0,ngoi:'cham',hq:[1,1,0,0,0,0,3,3],hinh:'vien',ve:{nhip:30,dai:1.8,r:.34,dash:.031,c:[1,.56,.1]}},
  manhnho:{ten:'Đạn nổ mảnh cỡ nhỏ',kieu:'dong',kho:'Đạn',v:270,st:.08,no:6,ngoi:'gan',hq:[2,1,0,0,0,0,3,1],hinh:'dan',ve:{nhip:17,dai:1.6,r:.5,dash:.046,c:[1,.27,.06],no:1}},
  xuyen:  {ten:'Đạn xuyên giáp',kieu:'thang',kho:'Đạn',v:260,st:1,no:0,ngoi:'cham',hq:[0,2,3,1,1,0,0,0],hinh:'muiten',ve:{r:.2,duoi:.07,goc:.01,co:.24}},
  nopha:  {ten:'Đạn nổ phá',kieu:'thang',kho:'Đạn',v:240,st:1.6,no:9,ngoi:'cham',hq:[3,2,1,3,1,0,0,0],hinh:'dan',ve:{r:.28,duoi:.08,goc:.03,co:.32}},
  ham:    {ten:'Đạn pháo hạm',kieu:'thang',kho:'Đạn',v:260,st:1.2,no:8,ngoi:'cham',hq:[2,2,2,2,2,0,0,0],hinh:'dan',ve:{r:.62,duoi:.12,goc:.2,co:.55}},
  hamlon: {ten:'Đạn chủ lực hạng nặng',kieu:'thang',kho:'Đạn',v:640,st:4,no:20,ngoi:'cham',hq:[2,3,3,3,3,0,0,0],hinh:'dan',ve:{r:1,duoi:.075,goc:.06,co:1.2}},
  manhlon:{ten:'Đạn nổ mảnh cỡ trung',kieu:'thang',kho:'Đạn',v:420,st:.6,no:22,ngoi:'gan',hq:[2,1,0,0,1,0,3,1],hinh:'dan',ve:{r:.5,duoi:.075,goc:0,co:.5}},
  luudan: {ten:'Lựu đạn',kieu:'cau',kho:'Đạn',v:16,st:.6,no:5,ngoi:'cham',hq:[3,1,1,2,0,0,0,0],hinh:'luudan',ve:{r:.28,duoi:.05,goc:.9,to:0}},
  phaobinh:{ten:'Đạn nổ pháo binh',kieu:'cau',kho:'Đạn',v:62,st:2,no:14,ngoi:'cham',hq:[3,2,1,3,1,0,0,0],hinh:'dan',ve:{r:.42,duoi:.12,goc:.95,to:1,co:.4}},
  phongluu:{ten:'Đạn lõm phản lực',kieu:'thang',kho:'Tên lửa',v:82,st:1.4,no:2,ngoi:'cham',hq:[1,3,3,2,0,0,0,0],hinh:'phong',ve:{ten:1,khoi:[.22,.95,1.3,.6],to:.9}},
  rocket: {ten:'Rocket',kieu:'rai',kho:'Tên lửa',v:110,st:2,no:40,ngoi:'cham',hq:[3,3,1,2,1,0,0,0],hinh:'rocket',ve:{ten:1,khoi:[.4,2,2.6,.6],to:1.2,goc:.8}},
  chongtang:{ten:'Tên lửa chống tăng',kieu:'duoi',kho:'Tên lửa',v:80,st:3,no:3,ngoi:'cham',hq:[0,3,3,2,1,0,0,0],hinh:'tenlua',ve:{ten:1,khoi:[.26,1.2,1.7,.6],to:1,quay:4.2}},
  dk:     {ten:'Tên lửa phòng không',kieu:'duoi',kho:'Tên lửa',v:170,st:4,no:12,ngoi:'gan',hq:[0,0,0,0,0,0,3,2],hinh:'tenlua',ve:{ten:1,khoi:[.6,2.9,4,.82],to:1.25,quay:3.5}},
  kk:     {ten:'Tên lửa không đối không',kieu:'duoi',kho:'Tên lửa',v:175,st:4,no:8,ngoi:'gan',hq:[0,0,0,0,0,0,3,0],hinh:'tenlua',ve:{ten:1,khoi:[.6,2.9,4,.82],to:1.25,quay:3.9}},
  rada:   {ten:'Tên lửa chống radar',kieu:'duoi',kho:'Tên lửa',v:125,st:5,no:8,ngoi:'cham',hq:[0,2,2,3,1,0,0,0],hinh:'tenlua',ve:{ten:1,khoi:[.5,2.2,3,.7],to:1.5,quay:3.2}},
  ch:     {ten:'Tên lửa chống hạm',kieu:'duoi',kho:'Tên lửa',v:88,st:8,no:10,ngoi:'cham',chan:1,hq:[0,0,0,2,3,0,0,0],hinh:'lon',ve:{ten:1,khoi:[.6,2.2,2.6,.5],to:1.7,quay:1.15}},
  be:     {ten:'Tên lửa bầy',kieu:'dung',kho:'Tên lửa',v:125,st:1.5,no:6,ngoi:'cham',chan:1,hq:[0,1,1,1,2,0,0,0],hinh:'tenlua',ve:{ten:1,khoi:[.5,1.9,2.8,.5],to:1.35,quay:2.3,doc:30}},
  ng:     {ten:'Tên lửa hạng nặng',kieu:'dung',kho:'Đặc biệt',v:98,st:16,no:18,ngoi:'cham',chan:1,hq:[0,1,2,3,3,0,0,0],hinh:'lon',ve:{ten:1,khoi:[1.3,5,4,.62],to:3.4,quay:2,doc:42}},
  ht:     {ten:'Tên lửa hành trình',kieu:'dung',kho:'Đặc biệt',v:108,st:25,no:60,ngoi:'cham',chan:1,hq:[1,2,2,3,3,0,0,0],hinh:'lon',ve:{ten:1,khoi:[1.2,4.6,3.8,.6],to:2.7,quay:2.1,doc:54}},
  loi:    {ten:'Ngư lôi',kieu:'nuoc',kho:'Tên lửa',v:40,st:40,no:12,ngoi:'cham',chan:1,hq:[0,0,0,0,3,3,0,0],hinh:'nguloi',ve:{to:1}},
  bom:    {ten:'Bom',kieu:'roi',kho:'Tên lửa',v:72,st:12,no:24,ngoi:'cham',hq:[3,3,2,3,2,0,0,0],hinh:'bom',ve:{ten:1,to:1.3}},
  viba:   {ten:'Sóng vi ba',kieu:'song',kho:'-',v:0,st:0,no:0,ngoi:'-',hq:[0,0,0,0,0,0,0,0],hinh:'song',ve:{}},
}
// nong: số nòng nổ CÙNG LÚC; loat x cach: mấy phát liền, cách nhau bao nhiêu giây; nghi: nghỉ giữa hai loạt (giây); tam: tầm (m)
// hinh: mô hình ở xưởng; san: quãng trưng bày (m); bia: mục tiêu trưng bày
export const SUNG={
  'Bộ binh':[
    {id:'st',ten:'Súng trường',dan:'sung',nong:1,loat:4,cach:.24,nghi:1.4,tam:300,hinh:'st',san:24,bia:'linh'},
    {id:'smb',ten:'Súng máy bộ binh',dan:'sung',nong:1,loat:18,cach:.09,nghi:1.6,tam:500,hinh:'smb',san:26,bia:'linh'},
    {id:'vv',ten:'Súng chống tăng vác vai',dan:'phongluu',nong:1,loat:1,cach:0,nghi:8.5,tam:300,hinh:'vv',san:32,bia:'tang'},
    {id:'ld',ten:'Lựu đạn',dan:'luudan',nong:1,loat:1,cach:0,nghi:6,tam:30,hinh:'ld',san:15,bia:'linh'}],
  'Xe, pháo':[
    {id:'pt',ten:'Pháo tăng 120 mm',dan:'xuyen',nong:1,loat:1,cach:0,nghi:6,tam:2000,hinh:'titan',san:42,bia:'tang'},
    {id:'pn',ten:'Pháo nặng 152 mm',dan:'nopha',nong:1,loat:1,cach:0,nghi:12,tam:2500,hinh:'pn',san:46,bia:'congsu'},
    {id:'td',ten:'Pháo tự động 40 mm',dan:'tudong',nong:1,loat:6,cach:.2,nghi:1.8,tam:1500,hinh:'lynx',san:38,bia:'xenhe'},
    {id:'sm',ten:'Súng máy 12,7 mm',dan:'sung',nong:1,loat:18,cach:.09,nghi:1.6,tam:1000,hinh:'sm',san:28,bia:'linh'},
    {id:'ct',ten:'Bệ tên lửa chống tăng',dan:'chongtang',nong:1,loat:1,cach:0,nghi:8,tam:3500,hinh:'ct',san:54,bia:'tang'},
    {id:'lp',ten:'Pháo nòng tự hành',dan:'phaobinh',nong:1,loat:1,cach:0,nghi:7,tam:3000,hinh:'artillery',san:78,bia:'congsu'},
    {id:'rk',ten:'Pháo rocket',dan:'rocket',nong:1,loat:12,cach:.22,nghi:40,tam:4000,hinh:'rocket',san:96,bia:'xenhe'}],
  'Phòng không':[
    {id:'xo',ten:'Pháo nòng xoay',dan:'xoay',nong:6,loat:75,cach:.033,nghi:1.3,tam:1500,hinh:'xoay',san:120,bia:'maybay'},
    {id:'ke',ten:'Ụ pháo kép',dan:'manhnho',nong:2,loat:50,cach:.06,nghi:1.3,tam:1200,hinh:'kep',san:120,bia:'maybay'},
    {id:'tp',ten:'Tháp phụ 2 nòng',dan:'manhlon',nong:2,loat:1,cach:0,nghi:1.5,tam:2500,hinh:'phu',san:130,bia:'maybay'},
    {id:'sa',ten:'Giàn tên lửa phòng không',dan:'dk',nong:3,loat:3,cach:.3,nghi:5,tam:4000,hinh:'gian',san:160,bia:'maybay'}],
  'Máy bay':[
    {id:'sb',ten:'Súng máy bay',dan:'xoay',nong:1,loat:26,cach:.04,nghi:2,tam:500,hinh:'falcon',san:90,bia:'maybay',bay:26},
    {id:'ak',ten:'Tên lửa tiêm kích',dan:'kk',nong:1,loat:2,cach:.6,nghi:5,tam:1500,hinh:'falcon',san:150,bia:'maybay',bay:34},
    {id:'ar',ten:'Tên lửa chống radar',dan:'rada',nong:1,loat:1,cach:0,nghi:6,tam:5000,hinh:'falcon',san:120,bia:'radar',bay:44},
    {id:'ah',ten:'Tên lửa chống hạm',dan:'ch',nong:1,loat:1,cach:0,nghi:8,tam:3000,hinh:'falcon',san:160,bia:'tau',bay:34},
    {id:'bo',ten:'Khoang bom',dan:'bom',nong:1,loat:7,cach:.19,nghi:10,tam:0,hinh:'valkyrie',san:130,bia:'congsu',bay:46}],
  'Tàu':[
    {id:'hc',ten:'Tháp chính 3 nòng cỡ lớn',dan:'hamlon',nong:3,loat:1,cach:0,nghi:7,tam:9000,hinh:'chinh',san:180,bia:'tau'},
    {id:'h1',ten:'Pháo hạm khu trục',dan:'ham',nong:3,loat:1,cach:0,nghi:2.5,tam:5000,hinh:'ham',san:150,bia:'tau'},
    {id:'vb',ten:'Ống phóng chìm',dan:'be',nong:1,loat:10,cach:.13,nghi:12,tam:6000,hinh:'vls',san:215,bia:'tau'},
    {id:'vn',ten:'Khay tên lửa hạng nặng',dan:'ng',nong:1,loat:2,cach:.5,nghi:16,tam:6000,hinh:'khay',san:215,bia:'tau'},
    {id:'vh',ten:'Ống phóng hành trình',dan:'ht',nong:1,loat:1,cach:0,nghi:20,tam:6000,hinh:'vls1',san:230,bia:'tau'},
    {id:'ol',ten:'Ống phóng ngư lôi',dan:'loi',nong:3,loat:1,cach:0,nghi:60,tam:2500,hinh:'loi',san:105,bia:'tau'},
    {id:'vi',ten:'Đài vi ba RFDEW',dan:'viba',nong:1,loat:1,cach:0,nghi:4,tam:0,hinh:'viba',san:90,bia:'khong',cho:'Chưa có luật, mới để hình'}],
}
export const TAT=Object.entries(SUNG).flatMap(([nhom,L])=>L.map(s=>({...s,nhom})))
// kiểm bảng: súng nào cũng trỏ tới đúng một loại đạn có thật, đạn nào cũng có kiểu bay thật và có súng dùng
export function kiemBang(){const L=[],ma=new Set();for(const s of TAT){if(ma.has(s.id))L.push('trùng mã súng '+s.id);ma.add(s.id);if(typeof s.dan!=='string'||!DAN[s.dan])L.push(`${s.ten}: phải có đúng một loại đạn`)}for(const k in DAN){const d=DAN[k];if(!KIEU[d.kieu])L.push(d.ten+': kiểu bay lạ');if(d.hq.length!==MUC.length)L.push(d.ten+': thiếu mục tiêu');if(!TAT.some(s=>s.dan===k))L.push(d.ten+': không súng nào dùng')}for(const k in KIEU)if(!Object.values(DAN).some(d=>d.kieu===k))L.push(KIEU[k].ten+': không đạn nào dùng');return L}
