/** Biểu tượng: chỉ là đường vẽ trong ô 24 x 24, dùng chung cho nút bấm (SVG) và bàn chiến lược (canvas). */
import type { StructKind } from "../sim/mapdef";
import type { Wave } from "../sim/types";

const ring = (x: number, y: number, r: number): string => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0-${r * 2} 0`;
export const ICON: Record<string, string> = {
  duong: "M9 3C9 10 6 14 3 21M16 3c0 7 3 11 6 18M12.5 4v3M12.500 10.500v3M12.500 17v3.500",
  khoi: "M4 7.500l8-4.500 8 4.500v9L12 21l-8-4.500zM4 7.500l8 4.500 8-4.500M12 12v9",
  thu: "M3 6h18v12H3zM3 6.500l9 7 9-7",
  ray: "M7 3v18M17 3v18M7 7h10M7 12h10M7 17h10",
  quan: "M3 6h18v12H3zM3 6l18 12M21 6L3 18",
  mat: `M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z${ring(12, 12, 3)}`,
  ky: "M5 3h14v18H5zM9 8h6M9 12h6M9 17c2-2 3 1 6-1",
  tuong: `${ring(12, 9, 4)}M4 21c1-6 15-6 16 0M7 6h10`,
  nuoc: `${ring(12, 12, 9)}M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18`,
  xay: "M3 21h18M5 21V10l7-5 7 5v11M10 21v-6h4v6",
  tien: "M4 7a8 3 0 1 0 16 0a8 3 0 1 0-16 0M4 7v10c0 4 16 4 16 0V7M4 12c0 4 16 4 16 0",
  dau: "M12 3c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12z",
  dan: "M9 21V9c0-3 1-5 3-6 2 1 3 3 3 6v12zM9 17h6",
  tenlua: "M12 2c2 2 3 5 3 8v7H9v-7c0-3 1-6 3-8zM9 13l-3 4v3l3-2M15 13l3 4v3l-3-2M12 20v2",
  luong: "M3 11h18c0 5-4 8-9 8s-9-3-9-8zM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4",
  nang: `${ring(12, 12, 4)}M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2`,
  nong: `${ring(12, 9, 4)}M12 1v2M4 9h2M18 9h2M6.5 3.5L8 5M17.5 3.5L16 5M4 17c2-2 4 2 6 0s4 2 6 0 3 1 4 0M4 21c2-2 4 2 6 0s4 2 6 0 3 1 4 0`,
  mua: "M6 14a4 4 0 0 1 0-8 6 6 0 0 1 11 1 4 4 0 0 1 1 7zM8 18l-1 3M13 18l-1 3M18 18l-1 3",
  dong: "M6 13a4 4 0 0 1 0-8 6 6 0 0 1 11 1 4 4 0 0 1 1 7M13 10l-4 6h4l-2 6",
  tuyet: "M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17M9 3l3 3 3-3M9 21l3-3 3 3",
  bao: "M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h8a3 3 0 1 1-3 3",
  trang: "M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z",
  dung: "M8 5v14M16 5v14",
  chay: "M7 4l13 8-13 8z",
  nhanh: "M4 5l8 7-8 7zM12 5l8 7-8 7z",
  menu: "M4 6h16M4 12h16M4 18h16",
  goc: "M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5",
  may: "M12 2c1 1 1.5 3 1.5 5v3l8 5v2l-8-2.5V19l2.5 2v1.5l-4-1-4 1V21l2.5-2v-4.5L2.5 17v-2l8-5V7c0-2 .5-4 1.5-5z",
  tau: "M2 14h20l-3 6H6zM7 14v-4h10v4M10 10V6h4v4M12 6V3",
  ngam: "M3 14c0-3 3-4 8-4h4c4 0 6 2 6 4s-2 4-6 4H9c-4 0-6-1-6-4zM10 10V6h4v4",
  truc: "M3 5h18M12 5v4M7 9h8c3 0 5 2 5 5H9c-3 0-4-2-4-5M9 14l-1 4M15 14l1 4M5 18h14",
  sua: "M14.5 5.5a4 4 0 0 1 5-2l-3 3 1 2 2 1 3-3a4 4 0 0 1-5.5 5L8 20.5a2.3 2.3 0 0 1-3.5-3.5l9-8.5a4 4 0 0 1 1-3z",
  khien: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z",
  chieu: "M13 2L5 14h6l-1 8 8-12h-6z",
  anten: "M4 10a10 10 0 0 0 10 10zM11 13l6-6M15 4a5 5 0 0 1 5 5M7 19l-2 3h8",
  hatnhan: `${ring(12, 12, 1.6)}M10.5 9.4L7.5 4.2A9 9 0 0 1 16.5 4.2L13.5 9.4A3 3 0 0 0 10.5 9.4zM15 12h6A9 9 0 0 1 16.5 19.8L13.5 14.6A3 3 0 0 0 15 12zM10.5 14.6L7.5 19.8A9 9 0 0 1 3 12h6A3 3 0 0 0 10.5 14.6z`,
  co: "M6 22V3M6 4h13l-3 4 3 4H6",
  sao: "M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2-5.6-3.1-5.6 3.1 1.3-6.2L3 9.5l6.3-.7z",
  neo: `${ring(12, 6, 3)}M12 9v12M5 13c0 5 4 8 7 8s7-3 7-8M8 12h8`,
  ga: "M4 21h16M6 21V8h12v13M4 8h16l-3-4H7zM10 21v-5h4v5",
  kho: "M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9",
  nhamay: "M3 21V10l5 3v-3l5 3v-3l5 3V4h3v17z",
  thap: "M6 21l1-11h10l1 11zM5 10V6h3v2h3V6h2v2h3V6h3v4z",
  phaobo: "M3 19h18M5 19c0-5 3-7 7-7s7 2 7 7M12 12l8-7",
  mo: "M4 9c5-6 11-6 16 0M12 5v16",
  ongnhom: `${ring(6, 17, 3)}${ring(18, 17, 3)}M4 15l2-9h4v11M20 15l-2-9h-4v11M10 11h4`,
  vetinh: "M9.5 9.5l5 5M13 6l5 5-3 3-5-5zM6 13l5 5-3 3-5-5zM14 10l3-7 4 4-7 3M4 20l3-3",
  thambao: `M3 11h18M7 11l2-6h6l2 6${ring(8, 17, 2.6)}${ring(16, 17, 2.6)}M10.6 17h2.8`,
  can: "M6 21V5h13M6 5l5 5M15 5v5M13 10h4v3h-4zM3 21h7",
  dien: "M13 2L5 14h6l-1 8 8-12h-6z",
  thapdo: "M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z",
  dai: `M12 10v12M9 22h6M8 5a5.5 5.5 0 0 0 0 9M16 5a5.5 5.5 0 0 1 0 9${ring(12, 9, 1)}`,
  hoi: "M9 8a3 3 0 1 1 4.5 2.6c-1.2.7-1.5 1.3-1.5 2.9M12 17v.6",
  nhay: "M3 11a9 8 0 0 1 18 0zM3 11l9 10 9-10M9 11l3 10 3-10",
  loa: "M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6a8 8 0 0 1 0 12",
  so: "M5 3h12l2 2v16H5zM8 8h8M8 12h8M8 16h5",
  bay: "M3 13l18-8-6 16-3-6z",
  nhap: "M4 5h7v6H4zM13 13h7v6h-7zM8 11v5h5M10 14l3 2-3 2",
  tach: "M3 4h8v6H3zM13 14h8v6h-8zM16 4h4v4M20 4l-6 6",
  doi: "M4 8h14l-4-4M20 16H6l4 4",
  dich: "M12 3l9 9-9 9-9-9zM12 8v5M12 16v.5",
  khoa: "M6 11h12v10H6zM8 11V8a4 4 0 0 1 8 0v3",
  xong: "M4 12l5 6L20 5",
  hong: "M5 5l14 14M19 5L5 19",
  thoat: "M10 4H4v16h6M9 12h12M17 8l4 4-4 4",
  lai: "M4 12a8 8 0 1 0 3-6M4 4v5h5",
  cai: `${ring(12, 12, 3)}M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M5.6 18.4l2.2-2.2M16.2 7.8l2.2-2.2`,
  danh: `${ring(12, 12, 6)}M12 2v7M12 15v7M2 12h7M15 12h7`,
  toi: "M4 20L18 6M9 5h10v10",
  rut: "M9 5L4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3",
  chuong: "M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4M12 3v2",
  lop: "M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5",
  cong: "M12 4v16M4 12h16",
  linh: `${ring(12, 6, 3.4)}M5 21c0-9 14-9 14 0`,
  dongho: `${ring(12, 12, 9)}M12 6v6l4 3`
};
export const STRUCT_ICON: Record<StructKind, string> = {
  hq: "sao", port: "neo", airbase: "may", station: "ga", depot: "kho", fuel: "dau", mine: "mo", radar: "anten", sam: "tenlua", flak: "dan", tower: "thap", coast: "phaobo",
  tech: "nhamay", energy: "hatnhan", recon: "ongnhom", arsenal: "tenlua", crane: "can", power: "dien", hospital: "thapdo", radio: "dai", decoy: "hoi"
};
export const WAVE_ICON: Record<Wave, string> = { none: "nang", heat: "nong", rain: "mua", storm: "dong", snow: "tuyet", blizzard: "bao" };
export const CARGO_ICON = ["dau", "dan", "tenlua", "luong"] as const;

const kept = new Map<string, Path2D>();
/** Vẽ một biểu tượng lên canvas, tâm (x, y), cạnh s điểm ảnh. */
export function stamp(g: CanvasRenderingContext2D, name: string, x: number, y: number, s: number, color: string, width = 2.2): void {
  let p = kept.get(name);
  if (!p) kept.set(name, (p = new Path2D(ICON[name] ?? ICON.hoi)));
  g.save();
  g.translate(x - s / 2, y - s / 2);
  g.scale(s / 24, s / 24);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = g.lineJoin = "round";
  g.stroke(p);
  if (name === "hatnhan" || name === "may" || name === "sao") {
    g.fillStyle = color;
    g.fill(p);
  }
  g.restore();
}
