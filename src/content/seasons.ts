/** Sáu kiểu mùa. Thêm một kiểu mới chỉ là thêm một dòng. Số giây là số tạm. */
import type { Season, Wave } from "../sim/types";

export interface SeasonSpec {
  name: string;
  about: string;
  winter: boolean;
  /** đợt thời tiết và trọng số khi bốc */
  waves: [Wave, number][];
  /** quãng trời quang giữa hai đợt, và một đợt dài bao lâu */
  gap: [number, number];
  len: [number, number];
}

export const SEASONS: Record<Season, SeasonSpec> = {
  mild: { name: "Ôn hòa", about: "Mưa ít, trời quang nhiều. Bay tốt.", winter: false, waves: [["rain", 1]], gap: [170, 280], len: [55, 85] },
  hot: { name: "Nắng gắt", about: "Nắng nóng làm quân ngoài trống nản lòng, rừng dễ cháy.", winter: false, waves: [["heat", 4], ["rain", 1]], gap: [80, 130], len: [90, 140] },
  wet: { name: "Mưa dày", about: "Mưa liên tiếp, có sét và lốc. Rất khó bay.", winter: false, waves: [["rain", 3], ["storm", 2]], gap: [55, 95], len: [90, 150] },
  cool: { name: "Đông nhẹ", about: "Lạnh vừa, ít bão tuyết. Bay được nhiều.", winter: true, waves: [["snow", 1]], gap: [190, 280], len: [60, 90] },
  cold: { name: "Đông thường", about: "Lạnh, có bão tuyết. Bay giữa các đợt.", winter: true, waves: [["snow", 1], ["blizzard", 1]], gap: [100, 150], len: [70, 110] },
  bitter: { name: "Đông khắc nghiệt", about: "Lạnh nhất, bão tuyết dày. Máy bay gần như nằm đất.", winter: true, waves: [["blizzard", 3], ["snow", 1]], gap: [45, 75], len: [120, 190] }
};
export const WAVE_NAME: Record<Wave, string> = { none: "Trời quang", heat: "Nắng nóng", rain: "Mưa", storm: "Giông bão", snow: "Tuyết", blizzard: "Bão tuyết" };
export const WAVE_ABOUT: Record<Wave, string> = {
  none: "Nhìn xa, bay tốt.",
  heat: "Quân ngoài trống mất tinh thần. Rừng và phố thì không sao.",
  rain: "Xe chậm, nhìn gần hơn, ném bom kém chính xác.",
  storm: "Có sét. Xe rất chậm, máy bay khó cất cánh.",
  snow: "Mọi xe chậm lại, tốn dầu và lương gấp đôi.",
  blizzard: "Nhìn còn một phần ba. Máy bay nằm đất."
};
/** tầm nhìn còn bao nhiêu phần */
export const WAVE_SIGHT: Record<Wave, number> = { none: 1, heat: 1, rain: 0.85, storm: 0.7, snow: 0.8, blizzard: 0.42 };
/** máy bay còn bay được mấy phần: 0 là nằm đất */
export const WAVE_FLY: Record<Wave, number> = { none: 1, heat: 1, rain: 0.7, storm: 0.25, snow: 0.7, blizzard: 0 };
/** một ngày: sáng 40, hồng 5, đêm 40, hồng 5 (giây) */
export const DAY_PARTS = [40, 5, 40, 5] as const;
export const DAY_LONG = 90;
export const SEASON_DAYS = 5;
