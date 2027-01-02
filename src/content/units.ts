/** Số liệu từng loại quân. Đổi ở đây là cả game đổi theo, không viết cứng ở chỗ khác. Tốc độ: đơn vị / giây (1 đơn vị = 10 m). */
import type { Tags } from "./tags";

export type UnitKind = "tank" | "ifv" | "arty" | "rocket" | "aa" | "hq" | "inf" | "heli";

export interface UnitSpec {
  name: string;
  /** tên gọi tắt trên bảng sư đoàn */
  short: string;
  hp: number;
  speed: number;
  turn: number;
  reload: number;
  range: number;
  sight: number;
  /** một tiểu đoàn đủ bao nhiêu */
  size: number;
  /** giá bù một chiếc / một người, tính bằng quân phí */
  cost: number;
  /** trọng số khi ước lượng sức mạnh */
  worth: number;
  tags: Tags;
}

export const UNITS: Record<UnitKind, UnitSpec> = {
  tank: { name: "Xe tăng Titan", short: "Tăng", hp: 100, speed: 7.4, turn: 1.7, reload: 3.5, range: 62, sight: 64, size: 3, cost: 27, worth: 3, tags: ["Lục quân", "Đột kích"] },
  ifv: { name: "Xe bộ binh Lynx", short: "Cơ giới", hp: 74, speed: 8.2, turn: 2, reload: 11, range: 48, sight: 60, size: 3, cost: 12, worth: 1.6, tags: ["Lục quân", "Đột kích"] },
  arty: { name: "Pháo tự hành", short: "Pháo", hp: 70, speed: 5.6, turn: 1.2, reload: 3.1, range: 350, sight: 40, size: 2, cost: 30, worth: 0.5, tags: ["Lục quân", "Pháo binh", "Trận Địa"] },
  rocket: { name: "Xe oanh tạc", short: "Rocket", hp: 60, speed: 6.8, turn: 1.5, reload: 34, range: 450, sight: 40, size: 2, cost: 30, worth: 0.5, tags: ["Lục quân", "Pháo binh", "Trận Địa"] },
  aa: { name: "SkyGuard", short: "Phòng không", hp: 75, speed: 7, turn: 1.7, reload: 1, range: 46, sight: 50, size: 2, cost: 25, worth: 0.5, tags: ["Lục quân", "Phòng không", "Trận Địa"] },
  hq: { name: "Xe chỉ huy", short: "Chỉ huy", hp: 60, speed: 9, turn: 2.2, reload: 0.5, range: 36, sight: 58, size: 1, cost: 0, worth: 0.5, tags: ["Lục quân"] },
  inf: { name: "Bộ binh", short: "Bộ binh", hp: 100, speed: 4.4, turn: 7, reload: 0.24, range: 50, sight: 54, size: 12, cost: 2.4, worth: 0.5, tags: ["Lục quân", "Bộ binh"] },
  heli: { name: "Trực thăng", short: "Trực thăng", hp: 60, speed: 20, turn: 1.6, reload: 7, range: 58, sight: 78, size: 2, cost: 45, worth: 1.5, tags: ["Lục quân", "Đột kích"] }
};
