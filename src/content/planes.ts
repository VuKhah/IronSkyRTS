/** Số liệu máy bay và tên lửa phòng không, không đối không. Mọi con số là số tạm. */
import type { Tags } from "./tags";

export type PlaneKind = "falcon" | "valk";
export interface PlaneSpec {
  name: string;
  short: string;
  hp: number;
  speed: number;
  turn: number;
  /** độ cao khi bay thường */
  high: number;
  flares: number;
  shots: number;
  /** mấy giây nạp lại dưới đất */
  refit: number;
  cost: number;
  tags: Tags;
}
export const PLANES: Record<PlaneKind | "heli", PlaneSpec> = {
  falcon: { name: "Tiêm kích Falcon", short: "Falcon", hp: 70, speed: 64, turn: 2, high: 27, flares: 3, shots: 2, refit: 14, cost: 45, tags: ["Không quân"] },
  valk: { name: "Ném bom Valkyrie", short: "Valkyrie", hp: 230, speed: 46, turn: 1.4, high: 23, flares: 4, shots: 7, refit: 26, cost: 70, tags: ["Không quân"] },
  heli: { name: "Trực thăng", short: "Trực thăng", hp: 60, speed: 24, turn: 2.4, high: 5, flares: 3, shots: 6, refit: 18, cost: 45, tags: ["Lục quân", "Đột kích"] }
};
export type MissileKind = "aam" | "sam" | "arm" | "agm" | "cruise" | "swarm" | "nuke" | "orbital";
/** v tốc độ, turn độ ngoặt, burn cháy mấy giây, dmg sát thương. Ngoặt có hạn nên máy bay lượn gấp thì tên lửa trượt thật. */
export const MISSILES: Record<MissileKind, { v: number; turn: number; burn: number; dmg: number; hp: number }> = {
  aam: { v: 140, turn: 4.2, burn: 1.25, dmg: 62, hp: 1 },
  sam: { v: 128, turn: 3.7, burn: 1.5, dmg: 50, hp: 1 },
  arm: { v: 125, turn: 3.2, burn: 1.9, dmg: 75, hp: 1 },
  agm: { v: 80, turn: 4.2, burn: 1.7, dmg: 0, hp: 1 },
  /** quả rẻ của tàu tên lửa: bay thành bầy, dụ mồi */
  swarm: { v: 70, turn: 2.4, burn: 12, dmg: 0, hp: 7 },
  cruise: { v: 58, turn: 1.6, burn: 60, dmg: 0, hp: 22 },
  /** quả của Xe Tên lửa Quỹ đạo: rơi thẳng xuống, một tên lửa phòng không trúng là rụng */
  orbital: { v: 122, turn: 1, burn: 20, dmg: 0, hp: 50 },
  nuke: { v: 60, turn: 1, burn: 60, dmg: 0, hp: 60 }
};
/** Bệ phòng không: tầm pháo, sát thương pháo mỗi giây, tầm tên lửa, mấy quả một loạt, nghỉ mấy giây. */
export interface GunSpec {
  gun: number;
  dps: number;
  sam: number;
  salvo: number;
  rest: number;
  /** tự có ra đa trên xe */
  radar: number;
}
export const FLAK: Record<"truck" | "sam" | "flak" | "base" | "frigate" | "escort" | "capital", GunSpec> = {
  truck: { gun: 46, dps: 31, sam: 80, salvo: 2, rest: 8.5, radar: 96 },
  sam: { gun: 0, dps: 0, sam: 130, salvo: 3, rest: 9, radar: 0 },
  flak: { gun: 54, dps: 44, sam: 0, salvo: 0, rest: 9, radar: 0 },
  base: { gun: 44, dps: 16, sam: 0, salvo: 0, rest: 9, radar: 130 },
  frigate: { gun: 50, dps: 36, sam: 150, salvo: 4, rest: 7, radar: 180 },
  escort: { gun: 42, dps: 24, sam: 90, salvo: 2, rest: 10, radar: 140 },
  capital: { gun: 48, dps: 46, sam: 0, salvo: 0, rest: 9, radar: 120 }
};
/** Ra đa công trình nhìn được bao xa. */
export const RADAR_REACH = 200;
/** Bom của Valkyrie */
export const BOMB = { r: 9, men: 185, cars: 95, fall: 26, carry: 0.8 } as const;
