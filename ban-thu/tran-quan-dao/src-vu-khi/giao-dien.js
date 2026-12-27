// TAB VŨ KHÍ của xưởng: trái là danh sách súng, giữa là trường bắn, phải là chuỗi SÚNG -> ĐẠN -> KIỂU BAY. Nút "Bảng chung" mở toàn bộ bảng.
import {SUNG,DAN,KIEU,MUC,TAT} from './bang.mjs'
import {TruongBan,chupAnh} from './truong-ban.js'
const $=i=>document.getElementById(i),so=x=>x.toLocaleString('vi-VN',{maximumFractionDigits:2}),anh={},lay=(k,o,ma)=>anh[k+ma]||=chupAnh(k,o)
const G='fill="none" stroke="#e3b250" stroke-width="2" stroke-linecap="round"',B='<rect x="4" y="38" width="9" height="6" fill="#6ac3e6"/><rect x="107" y="36" width="9" height="8" fill="#e0604f"/><path d="M0 44.5 H120" stroke="#3a6660"/>',DOI='<path d="M48 44 Q60 20 72 44 Z" fill="#2b4d48"/>'
const HINH={
  thang:B+`<path d="M15 39 H104" ${G}/>`,dong:B+`<path d="M15 39 Q60 32 104 12" ${G} stroke-dasharray="5 3"/><path d="M100 8 l10 3 l-9 4 z" fill="#e0604f"/>`,cau:B+DOI+`<path d="M13 37 Q60 -22 110 35" ${G}/>`,
  rai:B+DOI+[0,1,2].map(i=>`<path d="M13 37 Q${56+i*5} ${-16+i*6} ${98+i*8} 37" ${G} stroke-width="1.4"/>`).join(''),duoi:B+`<path d="M15 38 C40 34 50 10 70 16 S92 30 104 14" ${G}/><path d="M102 8 l10 4 l-9 4 z" fill="#e0604f"/>`,
  dung:B+DOI+`<path d="M9 37 V16 Q9 8 18 8 H92 Q108 8 111 34" ${G}/>`,nuoc:`<path d="M0 22 Q10 18 20 22 T40 22 T60 22 T80 22 T100 22 T120 22" stroke="#4aa3b8" fill="none"/><path d="M3 20 h14 l-3 5 h-9 z" fill="#6ac3e6"/><path d="M102 20 h15 l-3 5 h-9 z" fill="#e0604f"/><path d="M15 32 H100" ${G} stroke-dasharray="7 4"/>`,
  roi:B+`<path d="M8 8 h14 l4 -3 v6 z" fill="#6ac3e6"/><path d="M26 9 Q88 9 108 35" ${G}/>`,song:B+`<path d="M12 38 L88 2 M12 38 L112 30" ${G} stroke="#b58cf0"/><path d="M50 20 Q56 26 55 34 M78 7 Q90 18 88 32" ${G} stroke="#b58cf0" stroke-width="1.4"/>`}
const svg=(k,w=120)=>`<svg viewBox="0 0 120 46" width="${w}" height="${w*46/120}">${HINH[k]}</svg>`
let tb=null,cur=TAT[0],nhom=cur.nhom,mo=false,bang=false,tr=0
const nghiHien=s=>s.nghi>4
function trai(){
  $('vkTabs').innerHTML=Object.keys(SUNG).map(n=>`<button class="tab${n===nhom?' on':''}" data-n="${n}">${n}</button>`).join('');for(const b of $('vkTabs').children)b.onclick=()=>{nhom=b.dataset.n;cur={...SUNG[nhom][0],nhom};chon(cur.id)}
  $('vkList').innerHTML=SUNG[nhom].map(s=>`<button class="unit${s.id===cur.id?' on':''}" data-s="${s.id}"><img src="${lay('sung',s,s.id)}" alt=""><span><b>${s.ten}</b><i>${DAN[s.dan].ten}</i></span></button>`).join('');for(const b of $('vkList').children)b.onclick=()=>chon(b.dataset.s)
}
function phai(){
  const s=cur,d=DAN[s.dan],k=KIEU[d.kieu],chung=TAT.filter(x=>x.dan===s.dan&&x.id!==s.id),kv=L=>`<dl>${L.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`
  $('vkPhai').innerHTML=`<div class="box"><div class="bh"><span>SÚNG</span><span>${s.nhom}</span></div><h2>${s.ten}</h2><img class="to" src="${lay('sung',s,s.id)}" alt="${s.ten}">${kv([['Mỗi phát',s.nong>1&&d.kieu!=='dong'?s.nong+' viên cùng lúc':d.kieu==='dong'?'dòng liên tục':d.kieu==='song'?'phủ cả vùng':'1 viên'],['Mỗi loạt',d.kieu==='dong'?so(s.loat*s.cach)+' giây':d.kieu==='song'?'-':s.loat+' phát'],['Nghỉ',so(s.nghi)+' giây'],['Tầm',s.tam?so(s.tam)+' m':'-']])}${s.cho?`<p class="cho">${s.cho}</p>`:''}</div>
  <div class="noi">chỉ bắn một loại đạn</div>
  <div class="box"><div class="bh"><span>ĐẠN</span><span>${d.kho==='-'?'':'Kho '+d.kho}</span></div><h2>${d.ten}</h2><img class="to dan" src="${lay('dan',d,s.dan)}" alt="${d.ten}">${kv([['Tốc độ',d.v?so(d.v)+' m/s':'-'],['Sát thương',d.st?so(d.st)+(d.kieu==='dong'?' mỗi viên':''):'-'],['Nổ',d.no?`rộng ${d.no} m`:'không nổ'],['Ngòi',{cham:'chạm là nổ',gan:'nổ khi tới gần','-':'-'}[d.no||d.ngoi==='-'?d.ngoi:'-']]])}
  <div class="muc">${MUC.map((m,i)=>`<span class="m${d.hq[i]}">${m}<u>${[1,2,3].map(q=>`<i class="${q<=d.hq[i]?'on':''}"></i>`).join('')}</u></span>`).join('')}</div><p>${d.chan?'Bị bắn hạ được trên đường bay.':d.kieu==='dong'||d.kieu==='song'?'':'Không gì chặn được trên đường bay.'}${chung.length?` Dùng chung với: ${chung.map(x=>x.ten).join(', ')}.`:''}</p></div>
  <div class="noi">bay theo kiểu</div>
  <div class="box kb"><div class="bh"><span>KIỂU BAY</span><span>${k.che==='Bay qua'?'Bay qua vật chắn':'Bị vật chắn cản'}</span></div><div class="kbh">${svg(d.kieu,112)}<h2>${k.ten}</h2></div><p>${k.luat}</p></div>`
  $('vkCap').textContent=`${s.ten} · ${d.ten} · ${k.ten.toLowerCase()}`+(nghiHien(s)?` · nghỉ thật ${so(s.nghi)} giây, ở đây rút ngắn`:'')
}
function veBang(){$('vkBang').innerHTML=Object.entries(KIEU).map(([k,x])=>`<section><header>${svg(k,84)}<div><b>${x.ten}</b><span>${x.che==='Bay qua'?'Bay qua vật chắn':'Bị vật chắn cản'}</span></div></header>${Object.entries(DAN).filter(([,d])=>d.kieu===k).map(([m,d])=>`<div class="hd"><em>${d.ten}</em><span>${TAT.filter(s=>s.dan===m).map(s=>`<button data-s="${s.id}">${s.ten}</button>`).join('')}</span></div>`).join('')}</section>`).join('');for(const b of $('vkBang').querySelectorAll('[data-s]'))b.onclick=()=>{moBang(false);chon(b.dataset.s)}}
function moBang(b){bang=b;$('vkGiua').classList.toggle('bang',b);$('vkMoBang').textContent=b?'Về trường bắn':'Bảng chung';if(b)veBang()}
export function chon(id){cur=TAT.find(s=>s.id===id);nhom=cur.nhom;trai();phai();tb.chon(cur)}
function vong(n){if(!mo)return;const dt=(n-tr)/1000;tr=n;if(!bang)tb.khung(dt);requestAnimationFrame(vong)}
export function moVuKhi(b){if(b===mo)return;mo=b;document.body.classList.toggle('vk',b);if(!b)return;if(!tb){tb=new TruongBan($('vkCv'));for(const x of document.querySelectorAll('[data-toc]'))x.onclick=()=>{tb.toc=+x.dataset.toc;for(const y of document.querySelectorAll('[data-toc]'))y.classList.toggle('on',y===x)};$('vkMoBang').onclick=()=>moBang(!bang);addEventListener('resize',()=>mo&&tb.co())}chon(cur.id);tr=performance.now();requestAnimationFrame(vong)}
window.__vk={chon,get tb(){return tb},chay(s){for(let i=0;i<s*60;i++)tb.khung(1/60)}}
