/** Số liệu máy bay. Súng, tên lửa, bom của chúng ở weapons.ts. Mọi con số là số tạm. */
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
export const PLANES: Record<PlaneKind, PlaneSpec> = {
  falcon: { name: "Tiêm kích Falcon", short: "Falcon", hp: 70, speed: 64, turn: 2, high: 27, flares: 3, shots: 2, refit: 14, cost: 45, tags: ["Không quân"] },
  valk: { name: "Ném bom Valkyrie", short: "Valkyrie", hp: 230, speed: 46, turn: 1.4, high: 23, flares: 4, shots: 7, refit: 26, cost: 70, tags: ["Không quân"] }
};
/** Đợt đánh Tư lệnh tự vẽ đường: bay chậm hơn để ngoặt được theo nét. turn nhân với độ ngoặt của máy bay. */
export const HAND_FLY = { v: 50, turn: 2 } as const;
/**
 * Cả phi đội. ready: còn chừng này phần máu mới được cất cánh. home: còn ít hơn thì bỏ việc, bay về. fix: sửa từ 0 tới đầy máu mấy giây.
 * fool: một quả mồi lừa được tên lửa với xác suất này. reserve: mỗi loại có mấy chiếc dự bị. replace: bù một chiếc xong thì nghỉ mấy giây. worth: mất một chiếc tính là mất bao nhiêu sức (xe tăng là 3).
 */
export const WING = { ready: 0.6, home: 0.4, fix: 12, fool: 0.42, reserve: 2, replace: 25, worth: 2 } as const;
/** Máy bay rơi trúng đất thì nổ: bán kính, sát thương với người, với xe. */
export const PLANE_CRASH = { r: 4.5, men: 40, cars: 16 } as const;
/** Máy bay thấy xe, thấy công trình dưới đất trong vòng bao nhiêu. bad: giông và bão tuyết còn chừng này phần. */
export const PLANE_EYE = { cars: 40, structs: 46, bad: 0.5 } as const;
/** Canh trời: mỗi lượt bay mấy giây, cách nhau mấy giây. */
export const PATROL = { time: 50, every: 75 } as const;

/**
 * TRỰC THĂNG CỦA SƯ ĐOÀN. shots: mang mấy tên lửa. range: bắn xa nhất chừng này (chỗ nấp luôn gần hơn). aim: ngắm mấy giây. rest: bắn xong nghỉ mấy giây. refit: nạp mấy giây. fix: sửa từ 0 tới đầy máu mấy giây.
 * fool: một quả mồi lừa được tên lửa với xác suất này. ready: còn chừng này phần máu mới cất cánh. home: còn ít hơn thì bay về. rain: mưa thì bay chậm còn chừng này phần.
 */
export const HELI = {
  hp: 60, speed: 24, turn: 2.4, flares: 3, shots: 6, range: 47, aim: 0.8, rest: 2, refit: 18, fix: 24, fool: 0.35, ready: 0.6, home: 0.42, rain: 0.75,
  tags: ["Lục quân", "Đột kích"] as Tags
} as const;
