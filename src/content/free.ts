/** TRẬN TỰ DO: người chơi chọn chiến trường, mùa, gói, tướng, đối thủ. Không kịch bản, chỉ luật chung. */
import type { Temper } from "../sim/commander";
import type { GameSetup } from "../sim/game";
import type { Pack, Season } from "../sim/types";
import { deploy } from "./forces";
import { GENERALS } from "./generals";
import { FREE_MAPS } from "./maps/tu-do";

export interface FreeOptions {
  map: number;
  season: Season;
  pack: Exclude<Pack, "none">;
  generals: string[];
  foe: number;
  level: 0 | 1 | 2;
  seed: number;
}
export interface Rival {
  name: string;
  temper: Temper;
  about: string;
  pack: Exclude<Pack, "none">;
  generals: string[];
}
/** Ba Tư lệnh địch: khác nhau ở cách nghĩ, không phải ở số máu. */
export const RIVALS: Rival[] = [
  { name: "Halvard", temper: "bold", about: "Đánh sớm, đánh liều. Hở sườn thường xuyên.", pack: "mech", generals: ["Sledgehammer", "Pincer", "Grinder", "Beachhead", "Thunderclap", "Broadside"] },
  { name: "Oksana", temper: "steady", about: "Lấn từng vùng, không bỏ sót đường tiếp tế nào.", pack: "garrison", generals: ["Bulwark", "Grinder", "Quartermaster", "Canopy", "Kestrel", "Broadside"] },
  { name: "Sivert", temper: "cunning", about: "Đi đêm, đánh vào chỗ vắng, gài bẫy.", pack: "landing", generals: ["Beachhead", "Old Fox", "Pincer", "Alley Cat", "Kestrel", "Fathom"] }
];
export const LEVELS = [
  { name: "Thường", about: "Đối thủ nghĩ chậm hơn, không có nội gián." },
  { name: "Khó", about: "Có nội gián đọc trộm lệnh của ta." },
  { name: "Rất khó", about: "Nội gián giỏi, phối hợp nhiều mũi. Luật và quân số vẫn như ta." }
] as const;
export const ALL_GENERALS = Object.keys(GENERALS).filter((g) => g !== "Duty Officer");
export const MAX_GENERALS = 6;

export function freeSetup(o: FreeOptions): GameSetup {
  const F = FREE_MAPS[o.map] ?? FREE_MAPS[0];
  const R = RIVALS[o.foe] ?? RIVALS[0];
  const money = { mech: 200, garrison: 760, landing: 420 };
  return {
    map: F.map, seed: o.seed, seasons: [o.season], start: 2,
    rules: { points: true, hq: true, ports: !!F.map.sea, raise: true, build: true, recon: true, income: true, dip: false },
    sides: [
      { pack: o.pack, money: money[o.pack], rep: 60, generals: o.generals, missiles: 4, helis: 2 },
      { pack: R.pack, money: money[R.pack], rep: 60, generals: R.generals, missiles: 4, helis: 2, brain: { name: R.name, temper: R.temper, level: o.level, mode: "free", economy: true } }
    ],
    build(w) {
      deploy(w, 0, o.pack, o.generals);
      deploy(w, 1, R.pack, R.generals);
    }
  };
}
