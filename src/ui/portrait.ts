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

/** Vẽ góc 3/4. Bên dưới mặt quay sang trái rồi lật cả hình, nên thành phẩm nhìn sang phải, về phía chữ nằm cạnh ảnh.
 *  Tọa độ ngang tính theo nửa bề ngang đầu: -0.9 là gò má xa, -0.45 là sống mũi, 0 là mắt gần, 0.74 là tai, 1.15 là gáy. */
export function portraitSvg(name: string, whole = false): string {
  const f = F[name] ?? F["Duty Officer"];
  const id = `m${++uid}`;
  const { w, jaw: j } = f;
  const chin = 73 + (f.chin ?? 0);
  /** đổi "k,y k,y" thành tọa độ thật; chữ cái lệnh giữ nguyên */
  const q = (d: string): string => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, k: string, y: string) => `${(50 + +k * w).toFixed(1)} ${(+y).toFixed(1)}`);
  const p = (d: string, fill: string, more = ""): string => P(q(d), fill, more);
  const l = (d: string, c: string, t: number, more = ""): string => L(q(d), c, t, more);
  const at = (k: number): number => +(50 + k * w).toFixed(1);
  const S = f.skin;
  const S2 = tone(S, -0.3);
  const S3 = tone(S, -0.52);
  const H = f.hairC;
  const H2 = tone(H, -0.28);
  const H1 = tone(H, 0.2);
  const head = q(`M-.84,37C-.9,40 -.95,42 -.89,45C-.85,47 -.92,49 -.95,52C-.95,56 -.86,60 ${-0.8 - j * 0.04},64C${-0.78 - j * 0.05},70 -.68,${chin} -.45,${chin}C-.1,${chin} ${0.26 + j * 0.16},${67 + j * 2.5} ${0.52 + j * 0.14},${60 + j * 2.5}L.74,50C1.24,46 1.24,16 .2,16.500C-.5,17 -.88,24 -.84,37Z`);
  const C = f.coat;
  let o = `<defs><radialGradient id="${id}b" cx=".3" cy=".3" r=".95"><stop offset="0" stop-color="${tone(f.back, 0.12)}"/><stop offset=".6" stop-color="${tone(f.back, -0.42)}"/><stop offset="1" stop-color="${tone(f.back, -0.74)}"/></radialGradient><linearGradient id="${id}s" x1="0" x2="1"><stop offset=".42" stop-color="#0a0c10" stop-opacity="0"/><stop offset=".85" stop-color="#0a0c10" stop-opacity=".5"/></linearGradient><clipPath id="${id}h"><path d="${head}"/></clipPath></defs>${whole ? "" : `<rect width="100" height="100" fill="url(#${id}b)"/>`}`;
  if (whole) o += torso(f, C, name);
  // tóc phía sau
  if (f.hair === "bob") o += p("M.2,15C1.5,14 1.62,42 1.42,64C1.2,70 .7,70 .4,64Z", H2) + p("M-.8,30C-1.08,40 -1.08,54 -.96,62L-.8,60Z", H2);
  if (f.hair === "bun") o += `<circle cx="${at(1.3)}" cy="31" r="7" fill="${H2}"/><path d="M${at(1.1)} 29q5-4 9 0" fill="none" stroke="${H1}" stroke-width=".8"/>`;
  // vai: vai gần (phải) to hơn, vai xa khuất bớt
  o += P("M42 80C33 82 26 85 20 90C16 94 14 98 13 101H100C99 93 93 88 81 85C72 82 66 80 63 76Z", C) + P("M42 80C33 82 26 85 20 90C16 94 14 98 13 101H26C26 94 31 87 42 80Z", tone(C, 0.12));
  // cổ
  o += p("M-.2,62L-.16,82C.1,87 .7,87 1,81L.98,50L.3,56Z", S2) + p("M-.2,66C.1,72 .5,68 .72,58L.98,62L1,70C.6,76 .1,78 -.18,75Z", S3, 'opacity=".55"');
  const pin = f.coat === IRON || name === "Ashgrave" ? "#a83a2e" : "#b8a566";
  if (f.collar === "high") o += P("M42 77L39 88L47 93L70 87L69 74L58 82L46 83Z", C) + L("M42 77L39 88L47 93L70 87L69 74", tone(C, 0.22), 0.9) + L("M46 83L47 93L49 101", tone(C, -0.4), 0.9) + P("M41.500 84l3 1.500-.6 3-3-1.500zM52 86l5-1.300.5 3-5 1.500z", pin);
  else if (f.collar === "neck") o += P("M43 73C50 79 60 77 68 69L70 82C62 90 48 91 41 85Z", tone(C, -0.25)) + L("M43 75.500C50 81 60 79 68 71.500", tone(C, 0.2), 0.8);
  else if (f.collar === "scarf") o += P("M40 76C48 82 60 80 70 72L73 84C62 92 47 93 38 87Z", tone(f.back, 0.28)) + P("M46 88L50 101H39Z", tone(f.back, 0.12)) + L("M41 80C49 86 61 83 71 76M41 84C50 89 61 87 72 80", tone(f.back, -0.2), 0.8);
  else if (f.collar === "suit") o += P("M42 80L48 101L62 80Z", "#cfc9bd") + P("M42 79L34 86L46 101L48 91L56 101L76 86L68 76L48 91Z", tone(C, 0.1)) + L("M42 79L48 91L68 76", tone(C, -0.4), 0.9);
  else o += P("M42 80L47 95L64 78Z", "#7d7a66") + P("M42 78L35 85L44 96L47 89L54 97L75 85L69 75L47 89Z", tone(C, 0.12)) + L("M42 78L47 89L69 75", tone(C, -0.4), 0.9) + L("M47 90L48 101", tone(C, -0.4), 1);
  if (f.collar !== "suit") o += P("M95 90l-15-5-2 4 15 6z", tone(C, -0.25)) + L("M92 91.500l-11-3.800", "#b8a566", 1.1);
  // khối đầu
  o += `<path d="${head}" fill="${S}"/><g clip-path="url(#${id}h)">`;
  o += p(`M.3,24C.4,36 .42,44 .36,50C.3,56 .1,62 -.12,${chin + 1}H1.4V24Z`, S2, 'opacity=".5"');
  o += p("M-.62,44C-.66,48 -.6,51 -.8,51C-.98,50 -.98,43 -.8,42Z", S2, 'opacity=".5"') + `<ellipse cx="${at(0.02)}" cy="46.500" rx="6" ry="4" fill="${S2}" opacity=".5"/>`;
  o += p("M-.94,53C-.84,57 -.74,58 -.72,64L-.95,64Z", S2, 'opacity=".45"') + p("M.4,53C.24,58 .02,60 -.02,66C.1,68 .3,64 .5,58Z", S2, 'opacity=".45"') + p("M-.2,51C0,53 .22,52.500 .34,50", tone(S, 0.14), 'opacity=".4"');
  if (f.old) o += l("M-.2,57.500Q-.04,60 -.04,64M-.8,58Q-.84,61 -.8,63M-.72,34.500Q-.3,32.500 .16,34M-.68,31.500Q-.3,29.800 .1,31", S3, 0.7, `opacity="${0.55 * f.old}"`) + l("M-.24,51Q0,53 .2,51M.3,45.500L.42,44.500M.3,47L.44,47.500", S3, 0.65, `opacity="${0.65 * f.old}"`);
  // râu quai
  const B = tone(H, -0.06);
  const rim = (y: number): string => `M.66,46L.5,55C.3,60 .06,60 -.06,59C-.2,58 -.4,59 -.5,59.500C-.66,58.500 -.78,59 -.9,57L-.98,${chin + y}H.2L.8,60Z`;
  if (f.beard === "stubble") o += p(rim(1), H2, 'opacity=".36"');
  if (f.beard === "full" || f.beard === "trim") o += p(rim(1), B);
  o += "</g>";
  if (f.beard === "full") o += p(`M-.88,59C-.96,70 -.8,${chin + 8} -.46,${chin + 9}C-.1,${chin + 9} .36,72 .62,57C.4,66 -.5,68 -.88,59Z`, B) + l(`M-.68,70Q-.62,76 -.54,79M-.42,70V80M-.16,70Q-.18,75 -.26,78M.14,66Q.12,70 .04,73`, H2, 0.7);
  if (f.beard === "point") o += p(`M-.76,66C-.8,${chin + 5} -.66,${chin + 9} -.54,${chin + 9.5}C-.38,${chin + 8} -.14,73 -.14,66C-.3,69 -.58,69 -.76,66Z`, B);
  // mũi: sống mũi chìa về phía xa
  o += p("M-.44,44.500L-.74,55C-.8,57.500 -.72,59 -.6,59L-.32,58.700C-.24,57 -.3,54.500 -.36,53Z", S2, 'opacity=".62"') + p("M-.5,43.500L-.76,55C-.8,57 -.74,58.200 -.66,57.500L-.44,52Z", tone(S, 0.12)) + l("M-.56,43.500C-.62,49 -.7,52 -.78,55.500C-.82,58 -.74,59.300 -.62,59M-.5,59.200Q-.38,60 -.32,58.200Q-.28,56.500 -.34,55.500", S3, 0.8);
  // miệng
  const sm = (f.smile ?? 0) * 2.4;
  o += l(`M-.78,${64 - sm * 0.35}Q-.52,${64.7 + sm} -.14,${64 - sm * 0.6}`, tone(S, -0.62), 1.25) + l("M-.62,67.200Q-.48,68.200 -.3,67.200", S2, 1.1);
  if (f.beard === "stache") o += p("M-.52,59.700C-.7,58.800 -.88,60.500 -1.02,63.200C-.84,65 -.66,64.300 -.52,62.800C-.3,65 .04,66 .3,63.500C.1,63 .02,58 -.52,59.700Z", B);
  if (f.beard === "bar" || f.beard === "full") o += p("M-.52,59.200C-.7,58.600 -.82,60 -.85,64.500C-.72,64 -.62,63.300 -.52,63C-.34,63.300 -.14,64.300 .04,65.500C.04,60 -.2,57.800 -.52,59.200Z", tone(B, f.beard === "bar" ? 0 : 0.12));
  if (f.beard === "thin" || f.beard === "point" || f.beard === "trim") o += p("M-.52,60.200C-.66,59.800 -.76,61 -.83,63.200C-.7,62.800 -.6,62.500 -.52,62C-.36,62.500 -.2,62.800 0,63.500C-.12,60.500 -.3,59.300 -.52,60.200Z", B);
  // mắt, mày: mắt xa hẹp hơn
  const e = f.eye ?? 0.8;
  const br = (f.brow ?? 0) * 2.2;
  for (const far of [true, false]) {
    const x = at(far ? -0.74 : 0);
    const h = far ? 2.3 : 4;
    o += `<path d="M${x - h} 47.200Q${x - h * 0.2} ${47 - 3.1 * e} ${x + h} 47.300Q${x} ${47.400 + 1.9 * e} ${x - h} 47.200Z" fill="#e6ddd0"/><ellipse cx="${x - (far ? 0.5 : 1)}" cy="46.900" rx="${far ? 1.1 : 1.5}" ry="1.550" fill="#2a2420"/><circle cx="${x - (far ? 0.8 : 1.5)}" cy="46.300" r=".45" fill="#fff"/>`;
    o += L(`M${x - h} 47.200Q${x - h * 0.2} ${46.7 - 3.2 * e} ${x + h + 0.4} 47.500`, S3, 1);
    const c = tone(H, name === "Whiteout" ? -0.05 : -0.12);
    // đầu mày phía sống mũi hạ xuống khi dữ
    o += far ? L(`M${x - 2.6} ${41.800 - br * 0.5}Q${x} ${39.800 + br * 0.2} ${x + 2.4} ${41.300 + br}`, c, (f.browW ?? 1.7) * 0.9) : L(`M${x - 4.8} ${41.400 + br}Q${x} ${39.500 + br * 0.2} ${x + 5} ${42 - br * 0.6}`, c, f.browW ?? 1.7);
  }
  if (f.scar === 1) o += l("M.2,39L.12,58", tone(S, 0.3), 1.1) + l("M.25,39L.17,58", S3, 0.5);
  if (f.scar === 2) o += l("M.06,54L.32,59", tone(S, 0.28), 1) + l("M.06,55L.32,60", S3, 0.45);
  const G = "#23211f";
  if (f.glasses === 1) o += `<circle cx="${at(0)}" cy="47" r="5.500" fill="#dfe8ea" fill-opacity=".14" stroke="${G}"/><ellipse cx="${at(-0.75)}" cy="47" rx="3.500" ry="5.300" fill="#dfe8ea" fill-opacity=".14" stroke="${G}"/>` + L(`M${at(0) - 5.4} 46Q${at(-0.42)} 44 ${at(-0.75) + 3.4} 46M${at(0) + 5.5} 46.500L${at(0.7)} 46`, G, 1);
  if (f.glasses === 2 && name === "Magpie") o += `<circle cx="${at(0)}" cy="47" r="5.200" fill="#dfe8ea" fill-opacity=".2" stroke="#b89a55"/>` + L(`M${at(0) + 4.500} 49.500q7 12 5 28`, "#b89a55", 0.6);
  else if (f.glasses === 2) o += L(`M${at(0) - 4.8} 49h9.600q-.5 4-4.800 4t-4.800-4zM${at(-0.75) - 2.8} 49h5.800q-.4 3.800-3 3.800t-2.800-3.800zM${at(0) - 4.800} 49.300Q${at(-0.42)} 47.300 ${at(-0.75) + 3} 49.300M${at(0) + 4.8} 49L${at(0.7)} 46.500`, "#3a352f", 0.9);
  // tóc phía trước
  const nape = "1.12,54L.9,58L.86,46L.62,43L.54,51L.42,49";
  if (f.hair === "short") o += p(`M-.86,37C-1,20 -.4,12.500 .25,13C1.2,13.500 1.36,34 ${nape}C.46,40 .4,34 .22,29.500C-.1,32 -.5,30 -.7,27.500C-.84,30 -.84,33 -.86,37Z`, H) + l("M-.5,20Q0,15 .5,17M.7,20Q1.1,26 1.1,36", H1, 0.8);
  if (f.hair === "back" || f.hair === "streak") {
    o += p(`M-.84,35C-1,17 -.4,10.500 .3,11.500C1.34,12.500 1.42,34 ${nape}C.46,40 .4,35 .24,31C-.1,26.500 -.6,26.500 -.84,35Z`, H);
    o += f.hair === "back" ? l("M-.7,26Q0,13 .8,20M-.5,25.500Q.2,18 1.02,30M-.1,26Q.5,24 1,40", tone(H, 0.3), 0.8) : p("M-.62,25.500C-.4,14 .2,12 .8,17C.3,17 -.1,20 -.3,25Z", "#d9d6cf");
  }
  if (f.hair === "side") o += p(`M.34,28C.9,20 1.3,26 ${nape}C.46,42 .5,36 .34,28Z`, H) + l("M.6,34Q.8,30 1,36M.96,40Q1.06,46 1,52", H1, 0.7);
  if (f.hair === "bob") o += p("M-.88,41C-1.04,20 -.4,12.500 .3,13.500C1.44,14.500 1.52,40 1.36,63C1.1,69 .64,68 .44,62C.54,50 .4,38 .1,27C-.2,33 -.68,34 -.88,41Z", H) + l("M-.4,22Q.1,15 .7,19M.6,30Q.9,44 .76,62M.9,26Q1.2,44 1.08,62", H1, 0.8);
  if (f.hair === "bun") o += p(`M-.85,37C-.96,20 -.4,13.500 .25,14C1.2,14.500 1.34,34 1.1,48L.86,46L.62,43L.5,46C.44,38 .3,30 -.1,26.500C-.5,27 -.8,30 -.85,37Z`, H) + l("M-.4,21Q.4,17 1.1,28M-.1,24Q.6,24 1.1,34", H1, 0.7);
  // tai
  if (!["pilot", "leather", "fur", "phones"].includes(f.hat) && f.hair !== "bob") o += `<ellipse cx="${at(0.74)}" cy="49.500" rx="3.300" ry="5.400" fill="${tone(S, -0.1)}" transform="rotate(8 ${at(0.74)} 49.500)"/>` + L(`M${at(0.74) + 1.6} 46.500q-3-1.500-3.200 1.500t1.800 4.500M${at(0.74) + 0.8} 48.500q-1.500 1.500-.2 3`, S3, 0.7);
  o += hat(f, p, l, at, chin);
  if (whole) {
    // bóng nửa người: chỉ phủ lên người, nên lấy chính hình người làm khuôn
    return `<svg viewBox="-12 5 124 147" aria-hidden="true"><g transform="matrix(-1 0 0 1 100 0)"><defs><filter id="${id}w"><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/></filter><g id="${id}g">${o}</g><mask id="${id}k" maskUnits="userSpaceOnUse" x="-20" y="0" width="140" height="160"><use href="#${id}g" filter="url(#${id}w)"/></mask></defs><use href="#${id}g"/><path d="M30 0H120V160H30Z" fill="url(#${id}s)" mask="url(#${id}k)"/></g></svg>`.replace(/(\d)(\.\d)00(?=\D)/g, "$1$2");
  }
  o += `<path d="M30 0H100V100H30Z" fill="url(#${id}s)"/>`;
  if (f.ribbon) o += P("M66 101L101 66V80L80 101Z", "#0f1113");
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="matrix(-1 0 0 1 100 0)">${o}</g></svg>`.replace(/(\d)(\.\d)00(?=\D)/g, "$1$2");
}
/** Vai, tay, ngực áo từ cổ xuống thắt lưng. Hệ tọa độ chưa lật: vai gần ở bên phải. */
function torso(f: Face, C: string, name: string): string {
  const lo = tone(C, -0.34);
  const hi = tone(C, 0.16);
  const brass = f.coat === IRON || name === "Ashgrave" ? "#b8653f" : "#c0a55c";
  let o = P("M20 90C10 97 4 112 1 160H30L34 108Z", tone(C, 0.06)) + P("M81 85C97 88 106 99 109 118L113 160H82L78 110Z", tone(C, -0.1));
  o += P("M30 85C20 90 17 100 20 160H93C96 128 95 102 84 86L60 78Z", C);
  // nếp tay áo, đường ngực, thắt lưng
  o += L("M24 104C22 120 22 138 24 154M88 102C91 118 92 138 91 154", lo, 1.2) + L("M7 120Q14 124 21 121M95 122Q103 126 110 121M5 138Q14 142 22 138M94 140Q104 144 112 138", lo, 0.8, 'opacity=".7"');
  o += L("M49 99C48 116 47 134 47 160", lo, 1.3) + L("M50.6 99C49.600 116 48.600 134 48.600 160", hi, 0.6);
  for (const y of [106, 117, 128]) o += `<circle cx="53.500" cy="${y}" r="1.700" fill="${brass}"/><circle cx="53" cy="${y - 0.5}" r=".6" fill="#fff" opacity=".5"/>`;
  o += P("M20 137Q56 144 94.500 136L95 145Q56 153 20 146Z", "#2a251f") + P("M42 139.500h13v10h-13z", brass) + P("M45 142h7v5h-7z", "#2a251f");
  if (f.collar === "suit") return o + P("M66 107l13-2.500.6 3-13 2.500z", hi);
  // túi ngực và cuống huân chương
  o += P("M62 114L83 110.500L84 128L64 131Z", tone(C, -0.08)) + P("M61 113L84 109L84.500 114.500L73 119L62 118Z", lo) + `<circle cx="73" cy="115.500" r="1.200" fill="${brass}"/>`;
  o += P("M26 115L41 116.500L41 130L26 129Z", tone(C, -0.08)) + P("M25.500 114L41.500 115.500L41 120L34 122L26 119.500Z", lo);
  const R = ["#9c3a2f", "#c9b46a", "#3f6a8c", "#5d7a4a", "#d8d2c2"];
  const n = f.old ? 6 : 3;
  for (let i = 0; i < n; i++) {
    const x = 63 + (i % 3) * 6.6;
    const y = 106 - (i % 3) * 1.15 - Math.floor(i / 3) * 4;
    const c = R[(name.length + i * 2) % 5];
    o += P(`M${x} ${y}l6-1.050.4 3-6 1.050z`, c) + P(`M${x + 2.4} ${(y - 0.42).toFixed(2)}l1.200-.2.4 3-1.200.2z`, "#efe9da", 'opacity=".75"');
  }
  return o;
}
type Draw = (d: string, c: string, more?: string) => string;
function hat(f: Face, p: Draw, l: (d: string, c: string, t: number, more?: string) => string, at: (k: number) => number, chin: number): string {
  const C = f.hatC ?? "#4a5148";
  const li = tone(C, 0.16);
  const d = tone(C, -0.34);
  const star = (k: number, y: number, c: string): string => `<path d="M${at(k)} ${y}l1.400 3.700 3 .5-2.300 2.800.6 4-2.700-2-2.700 2 .6-4-2.300-2.800 3-.5z" fill="${c}"/>`;
  const strap = (c: string, t: number): string => l(`M.62,54C.5,66 .1,${chin + 1} -.42,${chin + 2}`, c, t);
  switch (f.hat) {
    case "cap":
      return p("M-1,33C-1.36,24 -1,10.500 .1,9.500C1.3,8.500 1.72,20 1.22,35C.7,30 -.5,28 -1,33Z", C) + p("M-1.12,26C-1,13 -.3,10.500 .3,10.500C-.2,13 -.7,18 -.86,30Z", li, 'opacity=".5"') + p("M-1,32.500C-.5,27.500 .6,28 1.24,34L1.18,39C.6,33.500 -.45,31.500 -.96,36.500Z", f.band ?? d) + p("M-.98,35.500C-.6,31.500 .1,32 .48,35.500C.2,37 -.5,38.500 -1.14,42C-1.3,40 -1.2,37.500 -.98,35.500Z", "#16181a") + l("M-1.12,39.500C-.8,36.500 -.3,35 .1,35.200", "#6d7478", 0.7) + star(-0.5, 16, f.band === "#9c2f27" || f.band === "#8f2d25" ? "#c6483a" : "#c9b46a");
    case "beret":
      return p("M-.95,35C-1.25,24 -.7,13 .3,12C1.4,11 2,22 1.62,35C1.5,39 1.26,38 1.16,35C.5,29 -.4,29 -.95,35Z", C) + p("M-1,29C-.9,18 -.2,13.500 .5,13.500C0,17 -.6,21 -.76,31Z", li, 'opacity=".5"') + l("M-.95,35C-.4,29 .5,29 1.16,35", d, 2.2) + `<path d="M${at(-0.6)} 20l4-1 .8 6-2.300 2.500-2.500-2z" fill="#c9b46a"/>`;
    case "helmet":
      return p("M-1.12,39C-1.3,12 -.3,8 .25,8C1.4,8.500 1.62,26 1.44,45C1.2,46 .9,44 .7,40C.4,36.500 0,35.500 -.3,35.500C-.7,35.500 -.9,37 -1.12,39Z", C) + p("M-1.08,35C-1.1,17 -.4,11 .2,10.500C-.3,15 -.72,22 -.8,35Z", li, 'opacity=".5"') + l("M-1.12,39C-.9,37 -.7,35.500 -.3,35.500C0,35.500 .4,36.500 .7,40C.9,44 1.2,46 1.44,45", d, 2) + l("M.72,41L.64,56C.5,67 .1,74 -.42,75", "#2b2721", 1.6) + l("M-.7,15Q-.86,24 -.8,35M0,9Q-.16,22 -.1,35M.7,11Q.8,24 .66,38M-1.1,24Q0,19 1.5,25", d, 0.6, 'opacity=".6"');
    case "fur": {
      let s = p("M-1.08,36C-1.3,14 -.4,10 .2,10C1.4,10 1.56,24 1.4,37Z", C) + p("M-1.14,27C-1,17 -.3,15 .1,15.500C.5,16 .6,22 .56,34C.1,31 -.6,32 -1.1,37Z", tone(C, 0.1)) + p("M.5,22L1.44,26C1.6,46 1.3,62 .74,68C.5,60 .44,46 .5,22Z", tone(C, -0.12)) + p("M-1.08,35C-1.26,44 -1.18,54 -.97,60L-.92,44Z", li);
      for (let i = 0; i < 12; i++) s += l(`M${-1.1 + i * 0.14},${36 - Math.sin((i / 11) * 3.14) * 3.4}l${i % 2 ? 1 : -1} 3`, i % 3 ? "#e9ebe8" : d, 0.9) + l(`M${0.5 + (i % 2) * 0.04},${36 + i * 2.5}l-2 1.500`, i % 3 ? "#e9ebe8" : d, 0.8);
      return s + star(-0.5, 19, "#c9b46a");
    }
    case "side":
      return p("M-.95,34C-.8,22 .1,10 .8,10.500C1.36,11 1.44,26 1.2,35C.6,29 -.4,29 -.95,34Z", C) + p("M-.95,34C-.7,25 0,20 1.3,21L1.2,35C.6,29 -.4,29 -.95,34Z", tone(C, -0.12)) + l("M-.88,31C-.6,24 .1,20 1.3,21", li, 1) + `<path d="M${at(-0.52)} 23.500l3.600-1 .8 4.500-3.300 1.200z" fill="#c9b46a"/>`;
    case "soft":
      return p("M-.98,35C-1.14,18 -.5,13 .2,13C1.3,13 1.44,24 1.2,37C.7,31 -.4,30 -.98,35Z", C) + p("M-.96,34.500C-.6,31 .1,31 .5,35C.1,36.500 -.6,38 -1.16,41.500C-1.3,39 -1.2,36.500 -.96,34.500Z", d) + l("M-.8,22Q.2,14.500 1.2,24", li, 0.9);
    case "pilot":
    case "leather": {
      const fly = f.hat === "pilot";
      let s = p("M-.98,40C-1.22,12 -.2,9 .3,9C1.5,9 1.66,36 1.36,60C1.1,66 .8,68 .6,66C.44,60 .44,52 .42,45C.36,37 -.3,33.500 -.96,38Z", C) + p("M-1,34C-1.04,16 -.3,11.500 .2,11C-.3,15 -.7,21 -.8,33Z", li, 'opacity=".55"');
      if (fly) s += p("M-1.08,30C-1,19 0,16 .7,21L.66,34C.1,29.500 -.5,29.500 -1.06,36Z", "#20272c") + l("M-.94,28C-.7,21.500 -.1,20 .4,21.500", "#7f96a5", 1.2);
      else s += l("M-.5,13Q-.62,22 -.56,34M.3,9.500Q.5,22 .5,38", d, 1.2);
      if (f.collar === "scarf") s += p("M-1.04,27C-.4,20 .6,21 1.46,29V34C.6,27 -.4,26 -1.02,32Z", "#2a2320") + `<ellipse cx="${at(-0.16)}" cy="27" rx="6.500" ry="4.700" fill="#6f8790" stroke="#a88b4a" stroke-width="1.300"/><ellipse cx="${at(-0.82)}" cy="28" rx="3.700" ry="4.500" fill="#7f979f" stroke="#a88b4a" stroke-width="1.300"/>` + l("M-.36,25.500Q-.16,23.500 .02,24.500", "#c9dbe0", 1);
      return s + `<circle cx="${at(0.86)}" cy="51" r="5.400" fill="${d}"/><circle cx="${at(0.86)}" cy="51" r="2.600" fill="${fly ? "#20272c" : tone(C, -0.1)}"/>` + strap(fly ? "#22262a" : d, 1.7);
    }
    case "phones":
      return l("M.78,44C1,18 .5,12.500 -.1,13.500", C, 2.8) + `<ellipse cx="${at(0.78)}" cy="49.500" rx="4.600" ry="7.200" fill="${tone(C, 0.14)}"/><ellipse cx="${at(0.82)}" cy="49.500" rx="2.800" ry="5" fill="${C}"/>` + l("M.7,56C.6,67 .1,70 -.24,68", tone(C, 0.24), 1.2) + `<ellipse cx="${at(-0.28)}" cy="67.600" rx="2.200" ry="1.600" fill="${C}"/>`;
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
const busts = new Map<string, string>();
/** Tướng đứng tới thắt lưng, nền trong: để nhô ra khỏi khung. */
export function bust(name: string): string {
  let s = busts.get(name);
  if (!s) busts.set(name, (s = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(portraitSvg(name, true).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="496" height="588" '))}`));
  return `<img class="nguoi" src="${s}" alt="${name}">`;
}
/** Màu nền riêng của mỗi nhân vật. */
export const backOf = (name: string): string => (F[name] ?? F["Duty Officer"]).back;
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
