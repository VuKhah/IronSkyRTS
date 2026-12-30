/**
 * BẢNG VẬT LIỆU: mọi mô hình trong game (nhà, xe, tàu, công trình) dùng chung MỘT chương trình vẽ, chỉ khác nhau ở các số dưới đây.
 * Xưởng nướng hình (thư mục art/) ghi số thứ tự vật liệu vào từng đỉnh, lúc vẽ card đồ họa tra bảng này.
 */
export const TEX = ["bt", "thep", "go", "votthong", "betong", "tuong", "xay", "ngoi", "ton", "cua", "gach", "reu"] as const;
export type TexName = (typeof TEX)[number];

export interface Mat {
  /** tên khối trong mã dựng hình */
  key: string;
  tex: TexName;
  /** nhân vào màu của vân */
  mul: [number, number, number];
  /** cỡ vân: một ô ảnh phủ bao nhiêu đơn vị */
  size: number;
  rough: number;
  metal: number;
  /** độ gồ của vân */
  bump: number;
  /** bẩn chân, bẩn cao tới đâu, bụi mặt trên, mòn cạnh, loang, gỉ */
  dirt: number;
  dirtH: number;
  top: number;
  wear: number;
  blotch: number;
  rust: number;
  /** tự phát sáng */
  glow: number;
}

const m = (key: string, tex: TexName, mul: [number, number, number], size: number, o: Partial<Mat> = {}): Mat => ({ key, tex, mul, size, rough: 0.94, metal: 0, bump: 0.8, dirt: 0.34, dirtH: 0.8, top: 0, wear: 0, blotch: 0.2, rust: 0, glow: 0, ...o });

export const MATS: Mat[] = [
  m("bt", "bt", [1.12, 1.14, 1.2], 3.2, { dirt: 0.6, dirtH: 1.5, wear: 0.2, top: 0.3 }),
  m("san", "bt", [0.95, 0.97, 1.03], 4, { dirt: 0, blotch: 0.34 }),
  m("thep", "thep", [1.2, 1.19, 1.14], 2.6, { rough: 0.62, metal: 0.22, dirt: 0.5, dirtH: 0.9, wear: 0.5, rust: 0.16, bump: 0.35 }),
  m("go", "go", [0.8, 0.76, 0.7], 1.6, { dirt: 0.4, blotch: 0.3 }),
  m("vo", "votthong", [1.1, 1.02, 0.95], 1.4, { dirt: 0.3, blotch: 0.3 }),
  m("vai", "betong", [1.12, 1.1, 1.05], 1.2, { dirt: 0.3, blotch: 0.25, wear: 0.15, bump: 0.7 }),
  m("sat", "thep", [1.35, 1.35, 1.35], 2, { rough: 0.62, metal: 0.2, dirt: 0.15, bump: 0.3 }),
  m("kinh", "thep", [1, 1, 1], 2, { rough: 0.14, metal: 0.5, dirt: 0, bump: 0, blotch: 0.05 }),
  m("phe", "thep", [1.5, 1.5, 1.5], 2, { rough: 0.62, dirt: 0, bump: 0.2, blotch: 0.12 }),
  m("son", "thep", [1.7, 1.7, 1.7], 2, { rough: 0.8, dirt: 0, bump: 0.2, blotch: 0.3 }),
  m("da", "betong", [0.86, 0.84, 0.8], 2.4, { dirt: 0.35, dirtH: 0.5, top: 0.45, blotch: 0.4 }),
  m("betong", "betong", [1, 1, 1], 3, { dirt: 0.5, dirtH: 1.2, top: 0.2, blotch: 0.3 }),
  m("tuong", "tuong", [1, 1, 1], 3, { dirt: 0.55, dirtH: 1.3, blotch: 0.3 }),
  m("xay", "xay", [1, 1, 1], 3, { dirt: 0.5, dirtH: 1.1, blotch: 0.25 }),
  m("ngoi", "ngoi", [1, 1, 1], 2.6, { dirt: 0, top: 0.2, blotch: 0.35 }),
  m("ton", "ton", [1, 1, 1], 2.4, { rough: 0.7, metal: 0.15, dirt: 0, top: 0.2, rust: 0.3, blotch: 0.3 }),
  m("cua", "cua", [1, 1, 1], 1, { rough: 0.35, dirt: 0, bump: 0, blotch: 0.05 }),
  m("reu", "reu", [1, 1, 1], 3, { dirt: 0, bump: 0.3, blotch: 0.3 }),
  m("trong", "thep", [0, 0, 0], 2, { rough: 1, dirt: 0, bump: 0, blotch: 0 }),
  m("den", "thep", [1, 1, 1], 2, { dirt: 0, bump: 0, blotch: 0, glow: 1 }),
  m("xe", "betong", [1.32, 1.34, 1.26], 2.2, { rough: 0.72, metal: 0.08, dirt: 0.75, dirtH: 1.35, top: 0.28, wear: 0.5, blotch: 0.26, bump: 0.25 }),
  m("xich", "betong", [1, 1, 1], 1.4, { rough: 0.7, metal: 0.35, dirt: 0.7, dirtH: 0.9, bump: 0.5 }),
  m("tau", "thep", [1.3, 1.3, 1.3], 4, { rough: 0.6, metal: 0.12, dirt: 0, wear: 0.3, rust: 0.2, blotch: 0.2, bump: 0.3 })
];
/** Tên dùng trong mã dựng cũ trỏ về vật liệu nào. */
export const ALIAS: Record<string, string> = { bat: "vai", phe2: "son", ton2: "ton", vua2: "tuong", xecon: "sat", son2: "son" };
export const matId = (key: string): number => {
  const i = MATS.findIndex((x) => x.key === (ALIAS[key] ?? key));
  if (i < 0) throw new Error("thiếu vật liệu " + key);
  return i;
};
