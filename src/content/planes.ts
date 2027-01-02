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
export const PLANES: Record<PlaneKind | "heli", PlaneSpec> = {
  falcon: { name: "Tiêm kích Falcon", short: "Falcon", hp: 70, speed: 64, turn: 2, high: 27, flares: 3, shots: 2, refit: 14, cost: 45, tags: ["Không quân"] },
  valk: { name: "Ném bom Valkyrie", short: "Valkyrie", hp: 230, speed: 46, turn: 1.4, high: 23, flares: 4, shots: 7, refit: 26, cost: 70, tags: ["Không quân"] },
  heli: { name: "Trực thăng", short: "Trực thăng", hp: 60, speed: 24, turn: 2.4, high: 5, flares: 3, shots: 6, refit: 18, cost: 45, tags: ["Lục quân", "Đột kích"] }
};
