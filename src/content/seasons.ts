/** Sáu kiểu mùa. Thêm một kiểu mới chỉ là thêm một dòng. Số giây là số tạm. */
import type { Season, Wave } from "../sim/types";
import { pct } from "./words";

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
/** tầm nhìn còn bao nhiêu phần */
export const WAVE_SIGHT: Record<Wave, number> = { none: 1, heat: 1, rain: 0.85, storm: 0.7, snow: 0.8, blizzard: 0.42 };
export const WAVE_ABOUT: Record<Wave, string> = {
  none: "Nhìn xa, bay tốt.",
  heat: "Quân ngoài trống mất tinh thần. Rừng và phố thì không sao.",
  rain: "Xe chậm, nhìn gần hơn, ném bom kém chính xác.",
  storm: "Có sét. Xe rất chậm, máy bay khó cất cánh.",
  snow: "Mọi xe chậm lại. Cả mùa đông tốn dầu và lương hơn.",
  blizzard: `Tầm nhìn còn ${pct(WAVE_SIGHT.blizzard)}. Máy bay nằm đất.`
};
/** máy bay còn bay được mấy phần: 0 là nằm đất */
export const WAVE_FLY: Record<Wave, number> = { none: 1, heat: 1, rain: 0.7, storm: 0.25, snow: 0.7, blizzard: 0 };
/** một ngày: sáng 40, hồng 5, đêm 40, hồng 5 (giây) */
export const DAY_PARTS = [40, 5, 40, 5] as const;
export const DAY_LONG = 90;
export const SEASON_DAYS = 5;
/** ban đêm tầm nhìn còn bao nhiêu phần (nhân với thời tiết) */
export const NIGHT_SIGHT = 0.62;
/** dự báo báo trước mấy giây */
export const FORECAST = 30;
/** giây đầu tiên của ván rơi vào đâu trong ngày, và đợt thời tiết đầu tới sau từ bao nhiêu tới bao nhiêu giây */
export const DAY_START = 6;
export const FIRST_WAVE = [40, 110] as const;
/**
 * Sét khi giông bão. every: cách nhau từ bao nhiêu tới bao nhiêu giây. warn: báo trước. radar: xác suất nhắm vào một ra đa. unit: số ngẫu nhiên dưới mức này (trừ phần ra đa) thì rơi quanh một đơn vị, còn lại rơi bừa.
 * wild: đánh gần đơn vị thì lệch trong ô vuông rộng chừng này. r, men, cars: vòng nổ, sát thương. off: ra đa và nhà máy điện trong vòng r tắt time giây. Không rơi gần Tòa Tư Lệnh trong vòng safe.
 */
export const BOLT = { every: [14, 30], warn: 5, radar: 0.2, unit: 0.55, wild: 60, safe: 40, r: 7, men: 55, cars: 38, off: { r: 22, time: 20 } } as const;
/**
 * Lốc xoáy, chỉ ở bản đồ có biển. first: cơn đầu hình thành trong khoảng này. every: cơn sau cách bao lâu. warn: báo trước. last: tan sau mấy giây kể từ lúc hình thành (trên đất liền tan nhanh gấp đôi). speed: đi mỗi giây.
 * r: cuốn quân trong vòng. wood: san rừng trong vòng. Mỗi giây trong lốc mất hit phần máu (không xuống dưới floor) và calm tinh thần (chia cho số người).
 */
export const TWISTER = { first: [200, 460], every: 420, warn: 30, last: 100, speed: 6, r: 13, wood: 9, hit: 0.06, floor: 0.35, calm: 4 } as const;
