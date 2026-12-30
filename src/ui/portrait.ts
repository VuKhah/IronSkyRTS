/** CHÂN DUNG: mỗi nhân vật là một dòng tham số (dáng đầu, mũ, tóc, râu, mắt), máy vẽ ra SVG. Ánh sáng luôn từ bên trái, nửa mặt phải tối. */
type Hat = "cap" | "beret" | "helmet" | "fur" | "side" | "soft" | "pilot" | "leather" | "phones" | "none";
type Hair = "none" | "short" | "side" | "bob" | "bun" | "back" | "streak";
type Beard = "none" | "stubble" | "full" | "point" | "stache" | "thin" | "bar" | "trim";
interface Face {
  skin: string;
  /** nửa bề ngang đầu, độ vuông của hàm (0..1), cằm */
  w: number;
  jaw: number;
  chin?: number;
  hat: Hat;
  hatC?: string;
  band?: string;
  hair: Hair;
  hairC: string;
  beard: Beard;
  /** mắt: mở bao nhiêu, mày nghiêng bao nhiêu (dương là dữ), miệng cong lên */
  eye?: number;
  brow?: number;
  browW?: number;
  smile?: number;
  glasses?: 1 | 2;
  scar?: 1 | 2;
  old?: number;
  coat: string;
  collar?: "high" | "open" | "neck" | "suit" | "scarf";
  back: string;
  ribbon?: boolean;
}
const LAND = "#4d5a4c";
const AIR = "#4b5a6b";
const SEA = "#2f3b49";
const IRON = "#5c463d";
const SOR = "#4c4560";
const F: Record<string, Face> = {
  Sledgehammer: { skin: "#c29273", w: 19, jaw: 1, hat: "leather", hatC: "#3b3127", hair: "none", hairC: "#3b2b1f", beard: "bar", brow: 0.7, browW: 2.6, scar: 1, coat: LAND, back: "#8a5a2c" },
  Pincer: { skin: "#d2a886", w: 16, jaw: 0.25, hat: "side", hatC: "#4a5a3a", hair: "short", hairC: "#2b241d", beard: "thin", eye: 0.7, brow: 0.45, smile: 0.4, coat: LAND, collar: "open", back: "#5f7440" },
  Grinder: { skin: "#c99f84", w: 19, jaw: 0.7, hat: "cap", hatC: "#4a4a42", hair: "side", hairC: "#9a948a", beard: "full", eye: 0.6, brow: 0.1, browW: 2.4, glasses: 1, old: 1, coat: LAND, collar: "high", back: "#6b6058" },
  "Old Fox": { skin: "#c58f6d", w: 16, jaw: 0.15, chin: 2, hat: "beret", hatC: "#5a3226", hair: "side", hairC: "#a8612f", beard: "point", eye: 0.55, brow: -0.2, smile: 0.9, old: 1, coat: LAND, collar: "open", back: "#8a4c2f" },
  "Alley Cat": { skin: "#b98461", w: 15.5, jaw: 0.2, hat: "soft", hatC: "#3b3a44", hair: "bob", hairC: "#1f1b1d", beard: "none", eye: 0.9, brow: 0.35, smile: 0.35, scar: 2, coat: "#454a4c", collar: "scarf", back: "#5d5275" },
  Canopy: { skin: "#a87455", w: 15.5, jaw: 0.25, hat: "phones", hatC: "#22282a", hair: "bun", hairC: "#241d1a", beard: "none", eye: 0.85, brow: -0.1, smile: 0.2, coat: LAND, collar: "open", back: "#3f7079" },
  Bulwark: { skin: "#ba8767", w: 19.5, jaw: 0.95, hat: "helmet", hatC: "#4c5545", hair: "none", hairC: "#3b3028", beard: "stubble", eye: 0.65, brow: 0.25, browW: 2.5, smile: -0.3, coat: LAND, collar: "high", back: "#43607d" },
  Quartermaster: { skin: "#dcb898", w: 15.5, jaw: 0.3, hat: "none", hair: "side", hairC: "#6d6255", beard: "none", eye: 0.75, brow: -0.35, glasses: 2, old: 1, coat: "#5a5745", collar: "open", back: "#7a693f" },
  Beachhead: { skin: "#9d6a49", w: 18, jaw: 0.7, hat: "beret", hatC: "#24465a", hair: "short", hairC: "#1d1815", beard: "stubble", eye: 0.8, brow: 0.3, smile: 0.5, coat: "#4b5a5c", collar: "scarf", back: "#3a7090" },
  Whiteout: { skin: "#e2c4ab", w: 16.5, jaw: 0.4, hat: "fur", hatC: "#c9ccca", hair: "none", hairC: "#dfe0dc", beard: "none", eye: 0.65, brow: 0.2, browW: 2.1, smile: -0.2, coat: "#7b868a", collar: "high", back: "#7d929d" },
  Broadside: { skin: "#c99676", w: 19, jaw: 0.8, hat: "cap", hatC: "#dcdcd4", band: "#1d2730", hair: "side", hairC: "#a9a69d", beard: "full", eye: 0.6, brow: 0.35, browW: 2.6, old: 1, coat: SEA, collar: "high", back: "#3a5f80" },
  Fathom: { skin: "#c79e80", w: 15.5, jaw: 0.2, hat: "cap", hatC: "#1f2830", band: "#11171c", hair: "bun", hairC: "#17181b", beard: "none", eye: 0.6, brow: 0.15, smile: -0.1, coat: "#1f2a33", collar: "neck", back: "#2c5360" },
  Kestrel: { skin: "#d6ad8d", w: 16, jaw: 0.35, hat: "pilot", hatC: "#aeb7bb", hair: "none", hairC: "#6b4b2e", beard: "none", eye: 0.95, brow: 0.2, smile: 0.15, coat: AIR, collar: "high", back: "#5d86ab" },
  Thunderclap: { skin: "#c08e6b", w: 18, jaw: 0.65, hat: "leather", hatC: "#4a3524", hair: "none", hairC: "#5a3a20", beard: "stache", eye: 0.9, brow: -0.15, browW: 2.4, smile: 0.9, coat: AIR, collar: "scarf", back: "#94762f" },
  "Duty Officer": { skin: "#c9a284", w: 17, jaw: 0.5, hat: "cap", hatC: "#525a52", hair: "short", hairC: "#3a322b", beard: "none", eye: 0.7, brow: 0, smile: 0, coat: LAND, collar: "open", back: "#5b6266" },

  Lam: { skin: "#cda385", w: 16, jaw: 0.35, hat: "none", hair: "back", hairC: "#6f6d69", beard: "none", eye: 0.75, brow: 0.05, smile: -0.05, glasses: 1, old: 0.6, coat: LAND, collar: "open", back: "#4b5f5a" },
  Dung: { skin: "#dbb698", w: 15, jaw: 0.2, hat: "phones", hatC: "#1e2325", hair: "short", hairC: "#26201c", beard: "none", eye: 0.95, brow: -0.4, smile: 0.15, coat: LAND, collar: "open", back: "#59664e" },
  Hoài: { skin: "#c79f82", w: 17, jaw: 0.5, hat: "cap", hatC: "#5a6152", hair: "side", hairC: "#d9d6cf", beard: "none", eye: 0.65, brow: -0.15, smile: 0.35, old: 1, coat: LAND, collar: "high", back: "#6a6656", ribbon: true },
  Ashgrave: { skin: "#d3bda9", w: 15.5, jaw: 0.35, chin: 2, hat: "cap", hatC: "#4a2d2a", band: "#9c2f27", hair: "side", hairC: "#b8b4ad", beard: "none", eye: 0.5, brow: 0.3, smile: 0.08, old: 1, coat: "#3b3230", collar: "high", back: "#4c2925" },
  Warhound: { skin: "#c3886b", w: 20, jaw: 1, hat: "cap", hatC: "#5a3a30", band: "#8f2d25", hair: "none", hairC: "#4a2f22", beard: "stubble", eye: 0.7, brow: 1, browW: 2.9, smile: -0.7, scar: 1, coat: IRON, collar: "open", back: "#7a2f25" },
  Magpie: { skin: "#d8b89c", w: 15, jaw: 0.1, chin: 2, hat: "none", hair: "streak", hairC: "#1b1a1d", beard: "thin", eye: 0.6, brow: 0.5, smile: 0.8, glasses: 2, coat: IRON, collar: "high", back: "#5a3b45" },
  Tidewall: { skin: "#c79877", w: 17.5, jaw: 0.55, hat: "cap", hatC: "#e0dfe2", band: "#4a3c6b", hair: "side", hairC: "#cfcdc8", beard: "trim", eye: 0.65, brow: 0.15, browW: 2.2, smile: 0, old: 1, coat: "#3a3650", collar: "high", back: "#5b5180" },
  Maren: { skin: "#dcb99d", w: 15.5, jaw: 0.25, hat: "none", hair: "bob", hairC: "#a39f9a", beard: "none", eye: 0.6, brow: -0.25, smile: -0.25, old: 0.7, coat: SOR, collar: "suit", back: "#665a86" }
};
const tone = (hex: string, k: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))));
  return `#${((c[0] << 16) | (c[1] << 8) | c[2]).toString(16).padStart(6, "0")}`;
};
const P = (d: string, fill: string, more = ""): string => `<path d="${d}" fill="${fill}" ${more}/>`;
const L = (d: string, stroke: string, w: number, more = ""): string => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
let uid = 0;

export function portraitSvg(name: string): string {
  const f = F[name] ?? F["Duty Officer"];
  const id = `m${++uid}`;
  const { w } = f;
  const chin = 73 + (f.chin ?? 0);
  const j = 5 + f.jaw * 8;
  const S = f.skin;
  const S2 = tone(S, -0.32);
  const S3 = tone(S, -0.52);
  const H = f.hairC;
  const head = `M${50 - w} 40C${50 - w} 19 ${50 + w} 19 ${50 + w} 40L${50 + w - 0.8} 54C${50 + w - 1.5} 63 ${50 + j} ${chin} 50 ${chin}C${50 - j} ${chin} ${50 - w + 1.5} 63 ${50 - w + 0.8} 54Z`;
  let o = `<defs><radialGradient id="${id}b" cx=".3" cy=".3" r=".95"><stop offset="0" stop-color="${tone(f.back, 0.12)}"/><stop offset=".6" stop-color="${tone(f.back, -0.42)}"/><stop offset="1" stop-color="${tone(f.back, -0.74)}"/></radialGradient><linearGradient id="${id}s" x1="0" x2="1"><stop offset=".3" stop-color="#0a0c10" stop-opacity="0"/><stop offset=".75" stop-color="#0a0c10" stop-opacity=".46"/></linearGradient><clipPath id="${id}h"><path d="${head}"/></clipPath></defs><rect width="100" height="100" fill="url(#${id}b)"/>`;
  // tóc phía sau
  if (f.hair === "bob") o += P(`M${50 - w - 4} 62C${50 - w - 8} 24 ${50 - 12} 14 50 15C${50 + 14} 14 ${50 + w + 8} 24 ${50 + w + 4} 62C${50 + w} 66 ${50 + w - 4} 60 ${50 + w - 3} 50L${50 - w + 3} 50C${50 - w + 4} 60 ${50 - w} 66 ${50 - w - 4} 62Z`, tone(H, -0.2));
  if (f.hair === "bun") o += `<circle cx="66" cy="30" r="7.5" fill="${tone(H, -0.15)}"/>`;
  // vai áo
  const C = f.coat;
  o += P(`M50 78C40 80 34 82 24 85C12 88 7 93 4 101H96C93 93 88 88 76 85C66 82 60 80 50 78Z`, C);
  o += P(`M24 85C12 88 7 93 4 101H20C20 95 21 90 24 85Z`, tone(C, 0.09));
  o += P(`M50 78L40 82L43 101H57L60 82Z`, f.collar === "suit" ? "#cfc9bd" : f.collar === "neck" ? tone(C, -0.35) : f.collar === "high" ? tone(C, -0.12) : "#7d7a66");
  // cổ
  o += P(`M${50 - w * 0.52} 62V80C${50 - 4} 86 ${50 + 4} 86 ${50 + w * 0.52} 80V62Z`, S2);
  if (f.collar === "high") o += P("M38 79L36 88L50 93L64 88L62 79L56 85H44Z", C) + L("M38 79L36 88L50 93L64 88L62 79", tone(C, 0.22), 0.9) + P("M40 84l4 2-1 3-4-2zM60 84l-4 2 1 3 4-2z", f.coat === IRON || name === "Ashgrave" ? "#a83a2e" : "#b8a566");
  else if (f.collar === "neck") o += P("M39 73C44 78 56 78 61 73L63 84C56 90 44 90 37 84Z", tone(C, -0.25)) + L("M39 75C44 80 56 80 61 75", tone(C, 0.2), 0.8);
  else if (f.collar === "scarf") o += P("M36 76C44 82 56 82 64 76L67 86C56 93 44 93 33 86Z", tone(f.back, 0.28)) + P("M54 86L60 101H50Z", tone(f.back, 0.12)) + L("M37 80C45 86 55 86 63 80", tone(f.back, -0.2), 0.8);
  else if (f.collar === "suit") o += P("M39 80L30 85L46 101L50 90L54 101L70 85L61 80L50 90Z", tone(C, 0.1)) + L("M39 80L50 90L61 80", tone(C, -0.4), 0.9);
  else o += P("M39 79L32 85L45 96L50 88L55 96L68 85L61 79L50 88Z", tone(C, 0.12)) + L("M39 79L50 88L61 79", tone(C, -0.4), 0.9) + P("M48 88h4l1.500 12h-7z", tone(C, -0.45));
  if (f.collar !== "suit") o += P("M12 88l12-4 2 4-13 5zM88 88l-12-4-2 4 13 5z", tone(C, -0.25)) + L("M14 89.500l9-3.300M86 89.500l-9-3.300", "#b8a566", 1.1);
  // tai, đầu
  for (const s of [-1, 1]) o += `<ellipse cx="${50 + s * (w + 0.6)}" cy="49" rx="2.900" ry="5.200" fill="${s < 0 ? S : S2}"/><path d="M${50 + s * (w + 0.4)} 46.500q${s * 1.6} 2.500 0 5" fill="none" stroke="${S3}" stroke-width=".7"/>`;
  o += `<path d="${head}" fill="${S}"/>`;
  o += `<g clip-path="url(#${id}h)">`;
  // gò má, hốc mắt
  o += `<ellipse cx="${50 - w * 0.46}" cy="46.500" rx="5.600" ry="3.800" fill="${S2}" opacity=".5"/><ellipse cx="${50 + w * 0.46}" cy="46.500" rx="5.600" ry="3.800" fill="${S2}" opacity=".62"/>`;
  o += P(`M${50 - w} 56C${50 - w * 0.6} 58 ${50 - w * 0.5} 66 ${50 - 4} ${chin}L${50 - w} ${chin}Z`, S2, 'opacity=".4"');
  if (f.old) o += L(`M${50 - 8} 57q-2 3 -1.500 6M${50 + 8} 57q2 3 1.500 6M42 34.500q8-1.500 16 0M43 31.500q7-1.200 14 0`, S3, 0.7, `opacity="${0.55 * f.old}"`) + L(`M${50 - w * 0.46 - 4} 50.500q3.500 2 7 .5M${50 + w * 0.46 + 4} 50.500q-3.500 2-7 .5`, S3, 0.65, `opacity="${0.6 * f.old}"`);
  // râu
  const B = tone(H, -0.06);
  if (f.beard === "stubble") o += P(`M${50 - w} 55C${50 - 10} 58 ${50 - 7} 58.500 50 58.500C${50 + 7} 58.500 ${50 + 10} 58 ${50 + w} 55V${chin}H${50 - w}Z`, tone(H, -0.2), 'opacity=".34"');
  if (f.beard === "full") o += P(`M${50 - w} 50L${50 - w + 3} 56C${50 - 9} 58 ${50 - 5} 57 50 58.500C${50 + 5} 57 ${50 + 9} 58 ${50 + w - 3} 56L${50 + w} 50V80H${50 - w}Z`, B);
  if (f.beard === "trim") o += P(`M${50 - w} 52L${50 - w + 2} 60C${50 - 9} 63 ${50 - 6} 57.500 50 58.500C${50 + 6} 57.500 ${50 + 9} 63 ${50 + w - 2} 60L${50 + w} 52V80H${50 - w}Z`, B);
  o += "</g>";
  if (f.beard === "full") o += P(`M${50 - w + 1.5} 58C${50 - w + 1} 72 ${50 - 6} ${chin + 8} 50 ${chin + 8}C${50 + 6} ${chin + 8} ${50 + w - 1} 72 ${50 + w - 1.5} 58C${50 + 8} 66 ${50 - 8} 66 ${50 - w + 1.5} 58Z`, B) + L(`M42 70q2 5 5 7M58 70q-2 5-5 7M50 69v9`, tone(H, -0.35), 0.7);
  if (f.beard === "point") o += P(`M43 65.500C44 72 47 ${chin + 7} 50 ${chin + 9}C53 ${chin + 7} 56 72 57 65.500C53 68 47 68 43 65.500Z`, B);
  // mũi
  o += P(`M50.500 44L52 55.500C55 56 55 59 52 59H50.500Z`, S2, 'opacity=".75"') + L(`M46.700 57.200q1.200 1.800 3.300 1.300M53.500 57.200q-1 1.700-2.500 1.400`, S3, 0.8);
  // miệng
  const sm = (f.smile ?? 0) * 2.6;
  o += L(`M${44.5 - Math.abs(sm) * 0.3} ${64 - sm * 0.55}Q50 ${64.6 + sm} ${55.5 + Math.abs(sm) * 0.3} ${64 - sm * 0.55}`, tone(S, -0.62), 1.25) + L("M47 67.300q3 1 6 0", S2, 1.1);
  if (f.beard === "stache") o += P("M50 59.500C45 58 40 60 36.500 64.500C41 65.500 46 64.500 50 62.500C54 64.500 59 65.500 63.500 64.500C60 60 55 58 50 59.500Z", B);
  if (f.beard === "bar" || f.beard === "full") o += P("M50 59C45 58 41 60 40.500 65C44 64.500 47 63.500 50 63C53 63.500 56 64.500 59.500 65C59 60 55 58 50 59Z", tone(B, f.beard === "bar" ? 0 : 0.1));
  if (f.beard === "thin" || f.beard === "point" || f.beard === "trim") o += P("M50 60C46.500 59.300 43.500 60.500 41 63C45 62.700 48 62.500 50 61.800C52 62.500 55 62.700 59 63C56.500 60.500 53.500 59.300 50 60Z", B);
  // mắt, mày
  const e = f.eye ?? 0.8;
  const br = (f.brow ?? 0) * 2.2;
  for (const s of [-1, 1]) {
    const x = 50 + s * w * 0.46;
    o += `<path d="M${x - 3.8} 47.200Q${x} ${47 - 3.1 * e} ${x + 3.8} 47.200Q${x} ${47.4 + 1.9 * e} ${x - 3.8} 47.200Z" fill="#e6ddd0"/><circle cx="${x - 0.2}" cy="${46.9}" r="${1.55}" fill="#2a2420"/><circle cx="${x - 0.8}" cy="46.300" r=".45" fill="#fff"/>`;
    o += L(`M${x - 4} 47.200Q${x} ${46.7 - 3.2 * e} ${x + 4} 47.200`, S3, 1);
    o += L(`M${x - s * 4.6} ${41.4 + br}Q${x} ${39.6 + br * 0.2} ${x + s * 4.8} ${41.8 - br * 0.6}`, tone(H, name === "Whiteout" ? -0.05 : -0.12), f.browW ?? 1.7);
  }
  if (f.scar === 1) o += L(`M${50 + w * 0.7} 40L${50 + w * 0.52} 58`, tone(S, 0.3), 1.1) + L(`M${50 + w * 0.7 + 0.8} 40L${50 + w * 0.52 + 0.8} 58`, S3, 0.5);
  if (f.scar === 2) o += L(`M${50 - w * 0.75} 55l5 5`, tone(S, 0.28), 1) + L(`M${50 - w * 0.75} 56l5 5`, S3, 0.45);
  if (f.glasses === 1) for (const s of [-1, 1]) o += `<circle cx="${50 + s * w * 0.46}" cy="47" r="5.600" fill="#dfe8ea" fill-opacity=".14" stroke="#23211f" stroke-width="1"/>`;
  if (f.glasses === 1) o += L(`M${50 - w * 0.46 + 5.4} 46q${w * 0.46 - 5.4} -1.500 ${w * 0.92 - 10.8} 0`, "#23211f", 1);
  if (f.glasses === 2 && name === "Magpie") o += `<circle cx="${50 + w * 0.46}" cy="47" r="5.200" fill="#dfe8ea" fill-opacity=".2" stroke="#b89a55" stroke-width="1"/>` + L(`M${50 + w * 0.46 + 5} 49q5 12 0 26`, "#b89a55", 0.6);
  else if (f.glasses === 2) o += L(`M${50 - w * 0.46 - 5} 49h9.500q-.5 4-4.700 4t-4.800-4zM${50 + w * 0.46 - 4.500} 49h9.500q-.5 4-4.700 4t-4.800-4zM${50 - w * 0.46 + 4.5} 49.500q3-1.500 ${w * 0.92 - 9} 0`, "#3a352f", 0.9);
  // tóc phía trước
  if (f.hair === "short") o += P(`M${50 - w - 0.6} 46C${50 - w - 2} 24 ${50 - 8} 15 52 16C${50 + 12} 16 ${50 + w + 2} 26 ${50 + w + 0.6} 46C${50 + w - 2} 40 ${50 + w - 2} 34 ${50 + 10} 29C${50 + 2} 33 ${50 - 8} 31 ${50 - 11} 29C${50 - w + 2} 34 ${50 - w + 2} 40 ${50 - w - 0.6} 46Z`, H);
  if (f.hair === "back") o += P(`M${50 - w - 0.6} 48C${50 - w - 4} 22 ${50 - 10} 13 52 14C${50 + 14} 14 ${50 + w + 4} 24 ${50 + w + 0.6} 48C${50 + w - 1} 40 ${50 + w - 3} 31 50 28C${50 - w + 3} 31 ${50 - w + 1} 40 ${50 - w - 0.6} 48Z`, H) + L("M38 27q8-9 20-8M42 27q8-7 18-5M36 32q2-9 8-12", tone(H, 0.3), 0.8);
  if (f.hair === "streak") o += P(`M${50 - w - 0.6} 48C${50 - w - 5} 22 ${50 - 10} 11 52 12C${50 + 14} 12 ${50 + w + 5} 24 ${50 + w + 0.6} 48C${50 + w - 1} 40 ${50 + w - 3} 31 52 28C${50 - w + 3} 31 ${50 - w + 1} 40 ${50 - w - 0.6} 48Z`, H) + P("M44 13C40 18 41 25 46 30L51 28C47 24 47 17 50 12Z", "#d9d6cf");
  if (f.hair === "side") for (const s of [-1, 1]) o += P(`M${50 + s * (w + 0.8)} 52C${50 + s * (w + 3.5)} 40 ${50 + s * (w + 2)} 32 ${50 + s * (w - 3)} 28C${50 + s * (w - 1.6)} 36 ${50 + s * (w - 1.8)} 44 ${50 + s * (w + 0.8)} 52Z`, s < 0 ? tone(H, 0.1) : H);
  if (f.hair === "bob") o += P(`M${50 - w - 1} 50C${50 - w - 3} 24 ${50 - 8} 16 50 17C${50 + 12} 16 ${50 + w + 3} 26 ${50 + w + 1} 50C${50 + w - 1} 42 ${50 + w - 3} 34 ${50 + 4} 27C${50 - 4} 33 ${50 - w + 3} 36 ${50 - w - 1} 50Z`, H) + L(`M${50 - w + 3} 32q7-9 15-10`, tone(H, 0.3), 0.8);
  if (f.hair === "bun") o += P(`M${50 - w - 0.6} 44C${50 - w - 1} 24 ${50 - 8} 17 50 17C${50 + 10} 17 ${50 + w + 1} 24 ${50 + w + 0.6} 44C${50 + w - 2} 34 ${50 + 8} 28 50 27C${50 - 8} 28 ${50 - w + 2} 34 ${50 - w - 0.6} 44Z`, H);
  o += hat(f, w);
  // nửa tối
  o += `<path d="M50 0H100V100H50Z" fill="url(#${id}s)"/><path d="${head}" fill="url(#${id}s)" opacity=".75"/>`;
  if (f.ribbon) o += P("M66 101L101 66V80L80 101Z", "#0f1113");
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${o}</svg>`.replace(/(\d)(\.\d)00(?=\D)/g, "$1$2");
}
function hat(f: Face, w: number): string {
  const C = f.hatC ?? "#4a5148";
  const l = tone(C, 0.16);
  const d = tone(C, -0.34);
  const a = 50 - w;
  const b = 50 + w;
  switch (f.hat) {
    case "cap":
      return P(`M${a - 3} 33C${a - 9} 21 ${a - 3} 11 50 9.500C${b + 3} 11 ${b + 9} 21 ${b + 3} 33C${b - 6} 28 ${a + 6} 28 ${a - 3} 33Z`, C) + P(`M${a - 5} 22C${a + 2} 12 ${50 - 6} 11 50 11C44 14 ${a + 2} 18 ${a - 3} 31Z`, l, 'opacity=".5"') + P(`M${a - 2} 33C${a + 8} 26.500 ${b - 8} 26.500 ${b + 2} 33L${b + 1} 36.500C${b - 8} 31.500 ${a + 8} 31.500 ${a - 1} 36.500Z`, f.band ?? d) + P(`M${a} 36C${a + 9} 31 ${b - 9} 31 ${b} 36C${b - 4} 41.500 ${a + 4} 41.500 ${a} 36Z`, "#16181a") + L(`M${a + 3} 37.500C${a + 11} 33.500 ${b - 14} 33.500 ${b - 8} 35`, "#6d7478", 0.7) + P("M50 16.500l1.800 3.700 4 .5-3 2.800.8 4-3.600-2-3.600 2 .8-4-3-2.800 4-.5z", f.band === "#9c2f27" || f.band === "#8f2d25" ? "#c6483a" : "#c9b46a");
    case "beret":
      return P(`M${a - 1} 34C${a - 7} 20 44 11 60 13C${b + 11} 15 ${b + 11} 27 ${b + 3} 32C${b - 8} 27 ${a + 10} 27 ${a - 1} 34Z`, C) + P(`M${a - 2} 29C${a} 19 45 13.500 56 14C46 17 ${a + 5} 21 ${a + 2} 31Z`, l, 'opacity=".55"') + L(`M${a - 1} 34C${a + 10} 27 ${b - 8} 27 ${b + 3} 32`, d, 2) + P("M41 19l5-1 1 6-3 2.500-3-2z", "#c9b46a");
    case "helmet":
      return P(`M${a - 5} 40C${a - 7} 8 ${b + 7} 8 ${b + 5} 40C${b - 6} 34 ${a + 6} 34 ${a - 5} 40Z`, C) + P(`M${a - 4} 36C${a - 3} 17 44 12 52 12C42 17 ${a + 5} 22 ${a + 3} 36Z`, l, 'opacity=".5"') + L(`M${a - 5} 40C${a + 6} 34 ${b - 6} 34 ${b + 5} 40`, d, 2.2) + L(`M${a - 1} 40L${a + 1} 58Q${50 - 8} 74 50 75.500Q${50 + 8} 74 ${b - 1} 58L${b + 1} 40`, "#2b2721", 1.6) + L("M40 16v18M50 13.500v20M60 16v18M36 24h28", d, 0.6, 'opacity=".6"');
    case "fur": {
      let s = P(`M${a - 5} 36C${a - 6} 14 ${b + 6} 14 ${b + 5} 36C${b - 6} 30 ${a + 6} 30 ${a - 5} 36Z`, C) + P(`M${a - 6} 26C${a - 5} 14 ${b + 5} 14 ${b + 6} 26L${b + 6} 37C${b - 6} 31.500 ${a + 6} 31.500 ${a - 6} 37Z`, tone(C, -0.1));
      for (const q of [-1, 1]) s += P(`M${50 + q * (w + 6)} 32C${50 + q * (w + 9)} 46 ${50 + q * (w + 6)} 62 ${50 + q * (w - 1)} 67C${50 + q * (w - 2)} 56 ${50 + q * (w - 1)} 44 ${50 + q * (w - 2)} 34Z`, q < 0 ? l : tone(C, -0.18));
      for (let i = 0; i < 22; i++) s += L(`M${a - 5 + (i * (w * 2 + 10)) / 21} ${35 - Math.sin((i / 21) * 3.14) * 4}l${i % 2 ? 1 : -1} 3`, i % 3 ? "#e9ebe8" : tone(C, -0.35), 0.9);
      return s + P("M50 20l1.800 3.700 4 .5-3 2.800.8 4-3.600-2-3.600 2 .8-4-3-2.800 4-.5z", "#c9b46a");
    }
    case "side":
      return P(`M${a - 1} 33C${a + 3} 20 46 11 63 11C${b + 3} 13 ${b + 4} 22 ${b + 1} 30C${b - 9} 25 ${a + 9} 26 ${a - 1} 33Z`, C) + L(`M${a + 1} 29C${a + 9} 20 50 16 ${b + 1} 19`, l, 1.1) + L(`M${a - 1} 33C${a + 9} 26 ${b - 9} 25 ${b + 1} 30`, d, 1.6) + P("M43 21l4-1.500 1 5-4 1.500z", "#c9b46a");
    case "soft":
      return P(`M${a - 2} 35C${a - 5} 17 ${b + 5} 15 ${b + 2} 35C${b - 7} 29 ${a + 7} 29 ${a - 2} 35Z`, C) + P(`M${a - 1} 35C${a + 8} 30 ${b - 8} 30 ${b + 1} 35C${b - 4} 40 ${a + 4} 40 ${a - 1} 35Z`, d) + L("M40 20q10-4 20 1", l, 0.9);
    case "pilot":
      return P(`M${a - 6} 54C${a - 11} 8 ${b + 11} 8 ${b + 6} 54L${b} 57C${b + 1} 40 ${b - 4} 35 50 34C${a + 4} 35 ${a - 1} 40 ${a} 57Z`, C) + P(`M${a - 5} 44C${a - 5} 18 42 13 52 13C40 19 ${a + 3} 25 ${a} 46Z`, l, 'opacity=".55"') + P(`M${a - 3} 29C${a + 4} 17 ${b - 4} 17 ${b + 3} 29L${b + 2} 35C${b - 8} 29 ${a + 8} 29 ${a - 2} 35Z`, "#20272c") + L(`M${a + 1} 29C${a + 8} 21.500 ${50} 21 ${50 + 6} 21.500`, "#7f96a5", 1.2) + L(`M${a} 57Q${50 - 8} 74 50 75.500Q${50 + 8} 74 ${b} 57`, "#22262a", 1.8);
    case "leather":
      return P(`M${a - 3} 58C${a - 8} 12 ${b + 8} 12 ${b + 3} 58L${b - 1} 62C${b + 1} 42 ${b - 5} 35 50 34C${a + 5} 35 ${a - 1} 42 ${a + 1} 62Z`, C) + L("M50 14v20M41 16q-4 8-3.500 19M59 16q4 8 3.500 19", l, 1.4) + `<circle cx="${a - 1.5}" cy="50" r="4.600" fill="${d}"/><circle cx="${b + 1.5}" cy="50" r="4.600" fill="${d}"/>` + (f.collar === "scarf" ? P(`M${a} 27C${a + 6} 21 ${b - 6} 21 ${b} 27V32C${b - 6} 28 ${a + 6} 28 ${a} 32Z`, "#2a2320") + `<ellipse cx="42" cy="28" rx="6.500" ry="4.600" fill="#6f8790" stroke="#a88b4a" stroke-width="1.300"/><ellipse cx="58" cy="28" rx="6.500" ry="4.600" fill="#5b707a" stroke="#a88b4a" stroke-width="1.300"/>` + L("M38 26.500q3-2 6-1.500", "#c9dbe0", 1) : "") + L(`M${a + 1} 62Q${50 - 8} 75 50 76.500Q${50 + 8} 75 ${b - 1} 62`, d, 1.5);
    case "phones":
      return L(`M${a - 2} 46C${a - 5} 12 ${b + 5} 12 ${b + 2} 46`, C, 2.6) + `<rect x="${a - 5.500}" y="42" width="6.500" height="13" rx="3" fill="${tone(C, 0.12)}"/><rect x="${b - 1}" y="42" width="6.500" height="13" rx="3" fill="${C}"/>` + L(`M${a - 2} 54Q${a + 1} 66 42 66`, tone(C, 0.2), 1.1) + `<circle cx="43" cy="66" r="1.700" fill="${C}"/>`;
    default:
      return "";
  }
}
export const hasFace = (name: string): boolean => name in F;
const cache = new Map<string, string>();
/** Dùng lại cùng một ảnh cho mọi chỗ trên giao diện. */
export function portrait(name: string): string {
  let s = cache.get(name);
  if (!s) cache.set(name, (s = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(portraitSvg(name).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" '))}`));
  return s;
}
export const face = (name: string, size: number, c = ""): string => `<img class="mat ${c}" src="${portrait(name)}" width="${size}" height="${size}" alt="${name}">`;
const imgs = new Map<string, HTMLImageElement>();
/** Ảnh để vẽ lên canvas; null khi chưa nạp xong. */
export function faceImage(name: string): HTMLImageElement | null {
  let i = imgs.get(name);
  if (!i) {
    i = new Image();
    i.src = portrait(name);
    imgs.set(name, i);
  }
  return i.complete && i.naturalWidth ? i : null;
}
export const FACES = Object.keys(F);
