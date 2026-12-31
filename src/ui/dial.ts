/** ĐỒNG HỒ TRỜI ở giữa thanh trên: khung lục giác nhìn ra bầu trời lúc này, theo ảnh mẫu art/nguon/mau-thanh-tren.webp. Mặt trời, mặt trăng chạy theo giờ, mây mưa tuyết theo thời tiết. */
import danUrl from "../assets/thanh/dan.svg?url";
import dauUrl from "../assets/thanh/dau.svg?url";
import gocUrl from "../assets/thanh/goc.svg?url";
import khungUrl from "../assets/thanh/khung.svg?url";
import tienUrl from "../assets/thanh/tien.svg?url";
import type { Wave } from "../sim/types";

const img = (u: string, c: string): string => `<img class="${c}" src="${u}" alt="" draggable="false">`;
/** Hình màu của ba thứ của cải, và miếng ốp góc của hai cánh. */
export const RES = { tien: img(tienUrl, "qui"), dau: img(dauUrl, "qui"), dan: img(danUrl, "qui") };
export const GOC = img(gocUrl, "op-goc");

const mix = (a: number[], b: number[], k: number): string => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(" ")})`;
const TOP = { night: [17, 26, 48], dusk: [74, 62, 96], day: [74, 128, 172] };
const LOW = { night: [44, 58, 88], dusk: [224, 136, 78], day: [176, 206, 214] };
/** 0 là đêm hẳn, 1 là chạng vạng, 2 là ngày hẳn */
function lightOf(h: number): number {
  const d = Math.min(Math.abs(h - 6), Math.abs(h - 18));
  const day = h > 6 && h < 18;
  return day ? 1 + Math.min(1, d / 2.2) : 1 - Math.min(1, d / 1.6);
}
const sky = (C: typeof TOP, k: number): string => (k < 1 ? mix(C.night, C.dusk, k) : mix(C.dusk, C.day, k - 1));

/** Tọa độ trong khung 118 x 98; khung vàng là tệp riêng đặt đè lên, nên cảnh chỉ cần lấp đầy lòng lục giác. */
export function dial(hour: number, wave: Wave, winter: boolean, rep: number): string {
  // đi từng nấc mười lăm phút để hình không phải vẽ lại liên tục
  const h = Math.round(hour * 4) / 4;
  const k = lightOf(h);
  const day = h >= 6 && h < 18;
  const t = day ? (h - 6) / 12 : ((h + 6) % 24) / 12;
  const at = `translate(${(20 + t * 78).toFixed(1)} ${(47 - Math.sin(t * Math.PI) * 29).toFixed(1)})`;
  const wet = wave !== "none" && wave !== "heat";
  let fall = "";
  let o = `<defs><linearGradient id="dh-t" x2="0" y2="1"><stop stop-color="${sky(TOP, k)}"/><stop offset=".7" stop-color="${sky(LOW, k)}"/></linearGradient><radialGradient id="dh-q"><stop stop-color="${day ? "#fff0b8" : "#cfe0ff"}" stop-opacity="${day ? 0.75 : 0.3}"/><stop offset="1" stop-color="${day ? "#ffe9a8" : "#cfe0ff"}" stop-opacity="0"/></radialGradient><clipPath id="dh-c"><path d="M30 6H88L111.500 46.500 98.500 74.500H19.500L6.500 46.500Z"/></clipPath></defs><g clip-path="url(#dh-c)"><rect width="118" height="98" fill="url(#dh-t)"/>`;
  if (k < 0.9) o += [[27, 17], [40, 11], [55, 18], [73, 12], [88, 20], [64, 29], [33, 31], [97, 35], [18, 38]].map(([a, b], i) => `<circle cx="${a}" cy="${b}" r="${i % 3 ? 0.7 : 1.1}" fill="#fff" opacity="${(0.85 * (0.9 - k)).toFixed(2)}"/>`).join("");
  o += `<g transform="${at}"><circle r="19" fill="url(#dh-q)"/>${day ? `<circle r="7.500" fill="${k > 1.5 ? "#fff3c4" : "#ffcf7a"}"/>` : '<path d="M3-7.500A8 8 0 1 0 7 4 6.500 6.500 0 0 1 3-7.500z" fill="#eef1e4"/>'}</g>`;
  if (wet) {
    const c = wave === "storm" ? "#3e4750" : k < 1 ? "#5a6675" : "#8d99a1";
    o += `<g transform="translate(9 -8)"><path d="M2 40c0-9 14-12 20-6 5-10 23-10 28 0 6-7 20-5 21 3 9-3 26 1 26 9H2z" fill="${c}" opacity=".95"/><path d="M8 46c6-8 15-7 20-3 7-7 20-6 25 0 7-5 17-4 21 3z" fill="#fff" opacity=".13"/></g>`;
    if (wave === "rain" || wave === "storm") fall = `<path class="roi" d="${[20, 31, 42, 53, 64, 75, 86, 97].map((a, i) => `M${a} ${40 + (i % 2) * 5}l-3 8M${a + 5} ${52 - (i % 2) * 4}l-3 8`).join("")}" stroke="#cfe6f4" stroke-width="1.500" opacity=".8"/>`;
    else fall = `<g class="roi" fill="#fff" opacity=".9">${[18, 29, 40, 51, 62, 73, 84, 95].map((a, i) => `<circle cx="${a}" cy="${42 + (i % 3) * 5}" r="1.500"/><circle cx="${a + 5}" cy="${56 - (i % 2) * 5}" r="1.200"/>`).join("")}</g>`;
    if (wave === "storm") fall += '<path d="M64 34l-9 13h6l-4 11 13-15h-6l5-9z" fill="#ffe48a"/>';
  }
  // ba lớp núi: xa nhạt, giữa có mặt nắng, gần đậm
  const [far, mid, lit, near, low] = winter
    ? k < 1 ? ["#4b5a6e", "#5c6b7e", "#8494a6", "#76869a", "#4a5768"] : ["#a9bccb", "#8fa3b3", "#eef3f5", "#c9d5dc", "#9aabb8"]
    : k < 1 ? ["#27344a", "#202c3a", "#2d3c4c", "#18222b", "#10181d"] : k < 1.6 ? ["#8d7a7c", "#5f6654", "#8a7d5c", "#465343", "#303d31"] : ["#86a5a6", "#567a68", "#7c9a78", "#3f6050", "#2c473d"];
  o += `<path d="M0 50L14 43 24 48 38 39 54 48 66 42 80 37 96 46 106 41 118 48V98H0z" fill="${far}"/><path d="M0 60L16 48 24 52 42 34 58 50 66 45 78 54 92 46 104 42 118 52V98H0z" fill="${mid}"/><path d="M42 34L45 43 41 47 49 55 58 50zM66 45L67 50 72 55 78 54zM104 42L101 49 108 54 118 52z" fill="${lit}"/><path d="M0 60L20 53 34 57 46 54 62 61 80 57 96 52 118 60V98H0z" fill="${near}"/><path d="M0 67C24 59 40 61 60 65S98 63 118 59V98H0z" fill="${low}"/>${fall}`;
  // danh tiếng: đầy bao nhiêu, màu gì
  const r = Math.max(0, Math.min(1, rep / 100)) * 72;
  o += `</g><path d="M20 63.500H98L100.500 66.500 98 69.500H20L17.500 66.500Z" fill="#121a1c" stroke="#c9ad6a" stroke-width="1.100"/><rect x="21" y="64.800" width="${(r + 4).toFixed(1)}" height="3.400" fill="var(--rep)"/><rect x="21" y="64.800" width="${(r + 4).toFixed(1)}" height="1.200" fill="#fff" opacity=".35"/><rect x="${(24.4 + r).toFixed(1)}" y="63.800" width="1.200" height="5.400" fill="#fff1c0"/>`;
  return `<svg viewBox="0 0 118 98" aria-hidden="true">${o}</svg>${img(khungUrl, "khung")}`;
}
