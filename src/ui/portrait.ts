/** CHÂN DUNG: ảnh vẽ sẵn, cắt từ art/nguon/chan-dung.webp bằng art/chan-dung.py. Mỗi nhân vật hai ảnh: bán thân nền trong và khuôn mặt vuông. */
const L = import.meta.glob("../assets/tuong/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
/** Tên tệp và màu quầng sáng sau lưng (cùng bảng màu với art/chan-dung.py). */
const F: Record<string, { file: string; back: string }> = {
  Sledgehammer: { file: "sledgehammer", back: "#8a5a2c" },
  Pincer: { file: "pincer", back: "#5f7440" },
  Grinder: { file: "grinder", back: "#6b6058" },
  "Old Fox": { file: "old-fox", back: "#8a4c2f" },
  "Alley Cat": { file: "alley-cat", back: "#5b4a6b" },
  Canopy: { file: "canopy", back: "#2f6b73" },
  Bulwark: { file: "bulwark", back: "#3f5a74" },
  Quartermaster: { file: "quartermaster", back: "#7a6a3c" },
  Beachhead: { file: "beachhead", back: "#2f6288" },
  Whiteout: { file: "whiteout", back: "#6f8594" },
  Broadside: { file: "broadside", back: "#34557c" },
  Fathom: { file: "fathom", back: "#2c5a66" },
  Kestrel: { file: "kestrel", back: "#3f6a94" },
  Thunderclap: { file: "thunderclap", back: "#8a6a24" },
  "Duty Officer": { file: "duty-officer", back: "#5c665c" },

  Lam: { file: "lam", back: "#4a665c" },
  Dung: { file: "dung", back: "#4f6b45" },
  Hoài: { file: "hoai", back: "#66664c" },
  Ashgrave: { file: "ashgrave", back: "#6e2c29" },
  Warhound: { file: "warhound", back: "#7a3227" },
  Magpie: { file: "magpie", back: "#5e3a4c" },
  Tidewall: { file: "tidewall", back: "#514680" },
  Maren: { file: "maren", back: "#64528a" }
};
const of = (name: string): { file: string; back: string } => F[name] ?? F["Duty Officer"];
const url = (file: string): string => L[`../assets/tuong/${file}.webp`] ?? "";

export const FACES = Object.keys(F);
export const hasFace = (name: string): boolean => name in F;
export const portrait = (name: string): string => url(`${of(name).file}-mat`);
export const face = (name: string, size: number, c = ""): string => `<img class="mat ${c}" src="${portrait(name)}" width="${size}" height="${size}" alt="${name}" draggable="false">`;
/** Tướng đứng tới thắt lưng, nền trong: để nhô ra khỏi khung. */
export const bust = (name: string): string => `<img class="nguoi" src="${url(of(name).file)}" alt="${name}" draggable="false">`;
/** Màu nền riêng của mỗi nhân vật. */
export const backOf = (name: string): string => of(name).back;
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
