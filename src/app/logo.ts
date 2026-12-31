/** CHỮ IRON SKY: vẽ riêng, không dùng phông. Nét thép dập khuôn, có khe hở như chữ sơn trên vỏ xe. */
const G: [string, number][] = [
  ["M11 0V100", 32], // I
  ["M11 100V11H51L64 24V43L51 56H28M39 56L66 101", 80], // R
  ["M24 11H56L68 23V77L56 89H24L11 77V23Z", 90], // O
  ["M11 100V0M10 4L63 96M62 100V0", 112], // N
  ["M68 11H24L11 23V38L23 49H54L66 61V77L54 89H6", 84], // S
  ["M11 0V100M68 -3L26 46M30 38L70 103", 82], // K
  ["M4 -4L38 53V100M72 -4L38 53", 76] // Y
];
export function logo(): string {
  let x = 0;
  const L = G.map(([d, w]) => {
    const s = `<path d="${d}" transform="translate(${x} 0)"/>`;
    x += w;
    return s;
  }).join("");
  const all = `<g fill="none" stroke-width="22" stroke-miterlimit="3">${L}</g>`;
  return `<svg class="logo" viewBox="-8 -10 600 128" role="img" aria-label="Iron Sky"><defs>
    <linearGradient id="thep" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100"><stop offset="0" stop-color="#fffaf0"/><stop offset=".46" stop-color="#d9cfb2"/><stop offset=".5" stop-color="#8f8263"/><stop offset=".62" stop-color="#b9ac88"/><stop offset="1" stop-color="#f1e6c4"/></linearGradient>
    <mask id="khuon" maskUnits="userSpaceOnUse" x="-40" y="-30" width="700" height="170"><rect x="-40" y="-30" width="700" height="170" fill="#fff"/><g stroke="#000" stroke-width="5"><path d="M70 -20V48M151 -20V120M330 76V120M351 -20V28M446 44L500 60"/></g></mask>
    <clipPath id="trong-chu"><rect x="-40" y="-1" width="700" height="102"/></clipPath></defs>
    <g transform="skewX(-9) translate(14 2)"><g clip-path="url(#trong-chu)" transform="translate(4 8)" stroke="#120b06" mask="url(#khuon)">${all}</g><g clip-path="url(#trong-chu)" transform="translate(1.5 3)" stroke="#a8322a" mask="url(#khuon)">${all}</g><g clip-path="url(#trong-chu)" stroke="url(#thep)" mask="url(#khuon)">${all}</g></g></svg>`;
}
/** Vạch và ngôi sao dưới tên game. */
export const RULE = '<svg class="vach-sao" viewBox="0 0 340 16" aria-hidden="true"><path d="M0 8H146M194 8H340" stroke="#b98d3e" stroke-width="2"/><path d="M8 12H140M200 12H332" stroke="#b98d3e" stroke-width=".8" opacity=".6"/><path d="M170 0l2.6 5.6 6 .6-4.5 4.1 1.3 6-5.4-3-5.4 3 1.3-6-4.5-4.1 6-.6z" fill="#d6a849"/></svg>';
