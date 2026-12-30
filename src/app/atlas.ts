/** Tấm bản đồ Biển Thiếc trên bàn Tư lệnh, vẽ bằng nét mực: 1000 x 640. Mười hai ghim do sảnh cắm lên. */
const INK = "#5b4a33";
const COAST = "M640 0L634 34 616 66 612 104 598 138 588 176 594 214 604 246 592 280 580 306 584 334 562 356 552 384 522 398 500 420 470 430 452 446 462 468 492 478 528 484 552 502 590 508 618 526 652 530 676 548 704 552 720 534 744 540 762 522 796 520 822 502 858 504 884 484 920 476 950 458 1000 446";
const ISLES: [number, number, number, number][] = [[764, 296, 17, 10], [800, 322, 22, 12], [776, 356, 13, 9], [838, 288, 14, 8], [850, 346, 19, 11], [728, 334, 9, 7], [816, 376, 10, 6], [880, 314, 8, 6], [746, 380, 7, 5], [700, 300, 6, 4], [866, 382, 6, 5], [902, 350, 11, 7]];

/** Số giả ngẫu nhiên cố định, để tấm bản đồ lần nào cũng giống nhau. */
function dice(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}
export function atlas(): string {
  const r = dice(7);
  const out: string[] = [];
  const peak = (x: number, y: number, s: number): string => `<path d="M${x - s} ${y + s * 0.7}L${x} ${y - s * 0.8}L${x + s * 0.9} ${y + s * 0.7}" fill="#d9cba6"/><path d="M${x} ${y - s * 0.8}L${x + s * 0.15} ${y - s * 0.1}L${x - s * 0.2} ${y + s * 0.4}M${x + s * 0.3} ${y - s * 0.1}L${x + s * 0.55} ${y + s * 0.6}" stroke-width=".9"/>`;
  const range = (pts: [number, number][], n: number, w: number, s: number): string => {
    const L: [number, number, number][] = [];
    for (let i = 0; i < n; i++) {
      const k = r() * (pts.length - 1);
      const a = pts[Math.floor(k)];
      const b = pts[Math.floor(k) + 1];
      const u = k % 1;
      L.push([a[0] + (b[0] - a[0]) * u + (r() - 0.5) * w, a[1] + (b[1] - a[1]) * u + (r() - 0.5) * w * 0.6, s * (0.7 + r() * 0.6)]);
    }
    return L.sort((a, b) => a[1] - b[1]).map((q) => peak(Math.round(q[0]), Math.round(q[1]), Math.round(q[2]))).join("");
  };
  const wood = (x: number, y: number, w: number, h: number, n: number): string => {
    let d = "";
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283;
      const q = Math.sqrt(r());
      const X = Math.round(x + Math.cos(a) * q * w);
      const Y = Math.round(y + Math.sin(a) * q * h);
      d += `M${X} ${Y}q-3 -1 -3 -4q0 -4 3 -4q3 0 3 4q0 3 -3 4v3`;
    }
    return `<path d="${d}" stroke-width=".9"/>`;
  };
  const town = (x: number, y: number, big = false): string => `<g fill="${INK}" stroke="none">${big ? `<path d="M${x - 9} ${y - 3}h6v8h-6zM${x - 1} ${y - 8}h5v13h-5zM${x + 6} ${y - 2}h6v7h-6z"/>` : `<path d="M${x - 5} ${y - 2}h4v5h-4zM${x + 1} ${y - 4}h4v7h-4z"/>`}</g>`;
  const rail = (d: string): string => `<path d="${d}" stroke-width="3.4" opacity=".8"/><path d="${d}" stroke="#efe6cd" stroke-width="1.8" stroke-dasharray="5 5"/>`;
  const t = (x: number, y: number, s: string, size: number, o = ""): string => `<text x="${x}" y="${y}" font-size="${size}" ${o}>${s}</text>`;
  out.push(`<path d="${COAST}V640H0V0Z" fill="#e4d9bb" stroke="none"/>`);
  // nét song song bờ, như bản đồ hải quân
  for (const [w, o] of [[34, 0.1], [22, 0.14], [11, 0.2]]) out.push(`<path d="${COAST}" stroke="#4f6e78" stroke-width="${w}" opacity="${o}"/>`);
  out.push(`<path d="${COAST}V640H0V0Z" fill="#e4d9bb" stroke="none"/><path d="M0 250C70 232 120 262 178 240S300 214 360 226 470 204 520 214 570 196 590 190" stroke="#a5402f" stroke-width="2" stroke-dasharray="9 4 2 4" opacity=".75"/><path d="M612 524C604 560 622 596 610 640" stroke="#5d4a83" stroke-width="2" stroke-dasharray="9 4 2 4" opacity=".75"/><path d="M0 304C60 300 120 312 146 344S158 420 120 446 40 470 0 462" stroke="#7d6a34" stroke-width="2" stroke-dasharray="9 4 2 4" opacity=".75"/>`);
  for (const [x, y, a, b] of ISLES) out.push(`<ellipse cx="${x}" cy="${y}" rx="${a + 7}" ry="${b + 6}" fill="#4f6e78" opacity=".14" stroke="none"/><path d="M${x - a} ${y + 1}q${a * 0.3} ${-b * 1.4} ${a} ${-b}t${a} ${b * 0.9}q${-a * 0.4} ${b * 1.1} ${-a} ${b}t${-a} ${-b * 0.9}z" fill="#e4d9bb"/>`);
  out.push(range([[120, 40], [220, 60], [250, 120], [210, 190], [150, 220]], 34, 90, 15), range([[300, 20], [420, 34], [540, 24], [600, 40]], 22, 60, 13), range([[24, 340], [70, 380], [60, 430]], 11, 60, 12), range([[690, 600], [780, 590], [900, 560]], 9, 40, 9));
  out.push('<path d="M262 96C284 130 296 158 322 190S352 240 372 264 404 306 408 344 430 410 452 446" stroke="#6f8f99" stroke-width="5"/><path d="M262 96C284 130 296 158 322 190S352 240 372 264 404 306 408 344 430 410 452 446" stroke="#c4d2cd" stroke-width="2.2"/><path d="M470 60C452 110 420 150 396 190S378 240 372 264" stroke="#8aa3a8" stroke-width="1.8"/>');
  out.push(wood(506, 240, 46, 24, 46), wood(300, 330, 34, 26, 30), wood(200, 480, 50, 30, 40), wood(520, 120, 30, 22, 20), wood(740, 590, 34, 14, 16));
  out.push(rail("M436 436L424 380 470 306 560 324"), rail("M424 380L330 390 230 430 140 420"), rail("M470 306L440 230 410 156 340 70"), rail("M718 556L790 570 850 512"));
  for (const [x, y, b] of [[436, 440, 1], [566, 330, 0], [474, 296, 0], [456, 336, 0], [410, 152, 1], [330, 66, 1], [718, 560, 0], [852, 512, 1], [80, 392, 0], [250, 432, 0], [340, 556, 0], [160, 560, 0], [940, 500, 0], [560, 80, 0]] as [number, number, number][]) out.push(town(x, y, !!b));
  // hoa gió
  out.push('<g transform="translate(934 86)" stroke-width="1.1"><circle r="30"/><circle r="24" stroke-dasharray="1 4"/><path d="M0 -40L6 -6 0 0-6 -6ZM40 0L6 6 0 0 6 -6ZM0 40L-6 6 0 0 6 6ZM-40 0L-6 -6 0 0-6 6Z" fill="#cdbf98"/></g>');
  out.push(t(934, 40, "B", 15, 'text-anchor="middle"'));
  const big = `font-style="italic" letter-spacing="6" opacity=".78" text-anchor="middle"`;
  out.push(t(700, 190, "BIỂN THIẾC", 30, `${big} fill="#3f5a63"`), t(330, 128, "KARVETH", 25, `${big} fill="#8c3629"`), t(420, 562, "LẠC HÀ", 27, `${big} fill="#2d5478"`), t(806, 622, "SORENNA", 22, `${big} fill="#57457c"`), t(66, 366, "THẠCH LĨNH", 14, 'font-style="italic" letter-spacing="2" text-anchor="middle" fill="#6d5a26"'), t(352, 316, "sông Trầm", 13, 'font-style="italic" fill="#4d6c75" transform="rotate(58 352 316)"'), t(806, 404, "quần đảo Chuông", 13, 'font-style="italic" text-anchor="middle" fill="#3f5a63"'));
  return `<svg class="atlas" viewBox="0 0 1000 640" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><rect width="1000" height="640" fill="#c3cdc4" stroke="none"/><g stroke="#6f8088" stroke-width=".6" opacity=".4"><path d="M0 128H1000M0 256H1000M0 384H1000M0 512H1000M200 0V640M400 0V640M600 0V640M800 0V640"/></g>${out.join("").replace(/<text /g, `<text font-family="IS Giay,Georgia,serif" stroke="none" fill-opacity="1" `)}<rect x="7" y="7" width="986" height="626" stroke-width="2.4"/><rect x="13" y="13" width="974" height="614" stroke-width=".8"/></svg>`;
}
/** Cây bút của Đại tướng Hoài. */
export const PEN = `<svg class="but" viewBox="0 0 420 60"><defs><linearGradient id="b1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b6268"/><stop offset=".28" stop-color="#23282c"/><stop offset="1" stop-color="#0a0c0e"/></linearGradient><linearGradient id="b2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3dfa6"/><stop offset=".4" stop-color="#b8923f"/><stop offset="1" stop-color="#5e4516"/></linearGradient></defs><ellipse cx="214" cy="50" rx="190" ry="6" fill="#000" opacity=".4"/><path d="M10 30L64 21V39Z" fill="url(#b2)"/><path d="M12 30H46" stroke="#4a3510" stroke-width="1.2"/><circle cx="46" cy="30" r="2.2" fill="#3b2a0c"/><path d="M62 19C80 15 96 14 110 14V46C96 46 80 45 62 41Z" fill="url(#b1)"/><rect x="108" y="13" width="9" height="34" fill="url(#b2)"/><path d="M117 13H372C392 15 402 22 404 30C402 38 392 45 372 47H117Z" fill="url(#b1)"/><rect x="238" y="12" width="14" height="36" fill="url(#b2)"/><path d="M252 10H352C358 10 360 14 354 16L252 17Z" fill="url(#b2)"/><path d="M122 19H232M258 21H380" stroke="#8d979d" stroke-width="1.6" opacity=".5"/></svg>`;
