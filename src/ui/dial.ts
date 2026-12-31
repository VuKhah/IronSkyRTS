/** ĐỒNG HỒ TRỜI ở giữa thanh trên: khung cửa tròn nhìn ra bầu trời lúc này. Mặt trời, mặt trăng chạy theo giờ, mây mưa tuyết theo thời tiết. */
import type { Wave } from "../sim/types";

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

export function dial(hour: number, wave: Wave, winter: boolean): string {
  // đi từng nấc mười lăm phút để hình không phải vẽ lại liên tục
  const h = Math.round(hour * 4) / 4;
  const k = lightOf(h);
  const day = h >= 6 && h < 18;
  const t = day ? (h - 6) / 12 : ((h + 6) % 24) / 12;
  const x = 16 + t * 68;
  const y = 58 - Math.sin(t * Math.PI) * 36;
  const wet = wave !== "none" && wave !== "heat";
  let o = `<defs><linearGradient id="dh-t" x2="0" y2="1"><stop stop-color="${sky(TOP, k)}"/><stop offset=".78" stop-color="${sky(LOW, k)}"/></linearGradient><linearGradient id="dh-v" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="#efdca4"/><stop offset=".5" stop-color="#9b8650"/><stop offset="1" stop-color="#5a4d2f"/></linearGradient><clipPath id="dh-c"><circle cx="50" cy="50" r="39"/></clipPath></defs>`;
  o += `<circle cx="50" cy="50" r="48" fill="#14191a"/><circle cx="50" cy="50" r="45.500" fill="none" stroke="url(#dh-v)" stroke-width="5"/><g clip-path="url(#dh-c)"><rect width="100" height="100" fill="url(#dh-t)"/>`;
  if (k < 0.9) o += [[24, 30], [36, 20], [50, 27], [66, 19], [76, 33], [58, 40], [31, 43], [70, 46]].map(([a, b], i) => `<circle cx="${a}" cy="${b}" r="${i % 3 ? 0.8 : 1.2}" fill="#fff" opacity="${(0.85 * (0.9 - k)).toFixed(2)}"/>`).join("");
  o += day
    ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="14" fill="#ffe9a8" opacity=".3"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8" fill="${k > 1.5 ? "#fff3c4" : "#ffcf7a"}"/>`
    : `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="12" fill="#cfe0ff" opacity=".14"/><path d="M3-7.500A8 8 0 1 0 7 4 6.500 6.500 0 0 1 3-7.500z" fill="#eef1e4"/></g>`;
  if (wet) {
    const c = wave === "storm" ? "#3e4750" : k < 1 ? "#5a6675" : "#8d99a1";
    o += `<path d="M8 40c0-9 12-12 17-6 4-10 20-10 24 0 5-7 17-5 18 3 8-3 17 1 17 9v3H8z" fill="${c}" opacity=".94"/><path d="M12 44c6-6 14-5 18-1 6-7 17-6 21 0 6-5 14-4 18 1v5H12z" fill="#fff" opacity=".12"/>`;
    if (wave === "rain" || wave === "storm") o += `<path class="roi" d="${[18, 28, 38, 48, 58, 68, 78].map((a, i) => `M${a} ${50 + (i % 2) * 5}l-3 9M${a + 4} ${64 - (i % 2) * 4}l-3 9`).join("")}" stroke="#bcd8ea" stroke-width="1.500" opacity=".8"/>`;
    else o += `<g class="roi" fill="#fff" opacity=".9">${[18, 27, 37, 47, 57, 66, 77].map((a, i) => `<circle cx="${a}" cy="${53 + (i % 3) * 5}" r="1.500"/><circle cx="${a + 4}" cy="${66 - (i % 2) * 5}" r="1.200"/>`).join("")}</g>`;
    if (wave === "storm") o += `<path d="M54 44l-8 13h6l-4 11 12-15h-6l5-9z" fill="#ffe48a"/>`;
  }
  const far = winter ? "#a9b7c2" : k < 1 ? "#26303a" : "#55694f";
  const near = winter ? "#dde4e8" : k < 1 ? "#151c1f" : "#364634";
  o += `<path d="M5 72l16-13 13 9 17-14 16 13 12-8 16 12v30H5z" fill="${far}"/><path d="M5 80c15-10 30-6 45-3s30-5 45 1v25H5z" fill="${near}"/></g>`;
  o += `<circle cx="50" cy="50" r="40.500" fill="none" stroke="var(--rep)" stroke-width="2.500"/><path d="M16 38A36 36 0 0 1 50 14" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".28"/>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${o}</svg>`;
}
