/**
 * MỌI HIỆU ỨNG NẰM Ở MỘT DANH SÁCH NÀY. Hướng (tốt hay xấu) là luật cố định, mức thì màn chơi, phe và tướng nhân lên được.
 * atk: hỏa lực. guard: sát thương phải chịu (âm là đỡ được). pace: tốc độ. calm: tinh thần đổi mỗi giây.
 */
import type { Tag } from "./tags";

export type FxTag = "nhóm quân" | "gói" | "tướng" | "địa hình" | "vượt sông" | "đêm" | "mưa" | "nóng" | "mùa đông" | "thiếu đồ" | "tinh thần" | "chuẩn bị" | "chính trị" | "trên không";
export interface Effect {
  tag: FxTag;
  name: string;
  atk?: number;
  guard?: number;
  pace?: number;
  calm?: number;
}

export const EFFECTS = {
  packMech: { tag: "gói", name: "Gói Cơ giới", pace: 0.1 },
  packGarrison: { tag: "gói", name: "Gói Đồn trú, đất nhà", guard: -0.1 },
  packLanding: { tag: "gói", name: "Gói Đổ bộ", atk: 0.05 },

  good: { tag: "tướng", name: "Sở trường của tướng", atk: 0.1 },
  bad: { tag: "tướng", name: "Sở đoản của tướng", atk: -0.1 },
  styleOn: { tag: "tướng", name: "Đúng nếp đánh", atk: 0.1 },
  styleOff: { tag: "tướng", name: "Sai nếp đánh", atk: -0.1 },
  headless: { tag: "tướng", name: "Mất xe chỉ huy", atk: -0.15, pace: -0.1 },
  newLeader: { tag: "tướng", name: "Vừa đổi tướng", atk: -0.1 },
  detached: { tag: "tướng", name: "Biệt đội, xa tướng", atk: -0.05 },

  infTown: { tag: "địa hình", name: "Bộ binh trong phố", atk: 0.1, guard: -0.15, calm: 0.8 },
  infWoods: { tag: "địa hình", name: "Bộ binh trong rừng", atk: 0.05, guard: -0.1, calm: 0.4 },
  carTown: { tag: "địa hình", name: "Xe kẹt trong phố", atk: -0.12, guard: 0.1 },
  carWoods: { tag: "địa hình", name: "Xe vướng rừng", atk: -0.1 },
  trench: { tag: "địa hình", name: "Trong công sự", calm: 1.2 },
  swamp: { tag: "địa hình", name: "Lội đầm", atk: -0.1, guard: 0.1 },

  ferry: { tag: "vượt sông", name: "Vượt sông cạnh cầu", atk: -0.3, guard: 0.2 },
  raft: { tag: "vượt sông", name: "Vượt sông không cầu", atk: -0.6, guard: 0.4 },
  scattered: { tag: "vượt sông", name: "Vừa qua sông, còn rối", atk: -0.2 },

  night: { tag: "đêm", name: "Đêm", atk: -0.08 },
  nightInf: { tag: "đêm", name: "Bộ binh đánh đêm", atk: 0.08, guard: -0.1 },

  rain: { tag: "mưa", name: "Mưa, đường lầy", atk: -0.06, pace: -0.15 },
  storm: { tag: "mưa", name: "Giông bão", atk: -0.12, pace: -0.25, calm: -0.2 },
  heat: { tag: "nóng", name: "Nắng gắt", atk: -0.05, calm: -0.45 },
  snow: { tag: "mùa đông", name: "Tuyết", pace: -0.2 },
  blizzard: { tag: "mùa đông", name: "Bão tuyết", atk: -0.15, pace: -0.35, calm: -0.3 },
  cold: { tag: "mùa đông", name: "Lạnh", atk: -0.05, calm: -0.25 },
  coldNoFuel: { tag: "mùa đông", name: "Hết dầu giữa mùa đông", atk: -0.1, pace: -0.2, calm: -0.6 },
  coldNoFood: { tag: "mùa đông", name: "Hết lương giữa mùa đông", atk: -0.15, guard: 0.1, calm: -0.9 },

  noAmmo: { tag: "thiếu đồ", name: "Hết đạn", atk: -0.4 },
  noFuel: { tag: "thiếu đồ", name: "Hết dầu", pace: -0.5 },
  noFood: { tag: "thiếu đồ", name: "Hết lương", calm: -0.3 },
  fed: { tag: "thiếu đồ", name: "Đủ lương", calm: 0.4 },

  shaky: { tag: "tinh thần", name: "Nao núng", atk: -0.2 },
  waver: { tag: "tinh thần", name: "Dao động", atk: -0.4 },
  rout: { tag: "tinh thần", name: "Tan hàng", guard: 0.5, pace: 0.1 },
  lastStand: { tag: "tinh thần", name: "Tử thủ", atk: 0.05, guard: -0.1 },

  shaken: { tag: "chuẩn bị", name: "Vừa bị pháo bom dập", guard: 0.2 },
  exposed: { tag: "chuẩn bị", name: "Bị soi rõ từng xe", guard: 0.15 },

  justice: { tag: "chính trị", name: "Chính nghĩa", atk: 0.15, pace: 0.15, calm: 1 },
  tyrant: { tag: "chính trị", name: "Kẻ độc tài", atk: 0.2 },
  outcast: { tag: "chính trị", name: "Không còn gì để mất", atk: 0.8, calm: 1 },
  surge: { tag: "chính trị", name: "Dốc hết sức", atk: 0.25, pace: 0.1 },
  spent: { tag: "chính trị", name: "Kiệt sức sau khi dốc", atk: -0.2 },
  burning: { tag: "địa hình", name: "Đứng trong vùng cháy", atk: -0.3, guard: 0.3, calm: -3 },
  skyOurs: { tag: "trên không", name: "Ta làm chủ bầu trời", calm: 0.3 }
} as const satisfies Record<string, Effect>;
export type EffectId = keyof typeof EFFECTS;

/** 1 giáp đỡ được bao nhiêu phần sát thương (số tạm). */
export const ARMOR_POINT = 0.05;
/** still: chỉ có tác dụng khi đứng yên (tiểu đoàn thì cả tiểu đoàn). */
export interface GroupFx extends Effect {
  still?: boolean;
}
/**
 * HỆ SỐ CỦA CẢ NHÓM: sửa một dòng là mọi thứ mang nhãn đó đổi theo.
 * Giáp (guard) tới mọi thứ có máu. atk, pace, calm mới tới tiểu đoàn trên bộ, chưa tới tàu, máy bay, công trình.
 */
export const GROUP_FX: Partial<Record<Tag, GroupFx>> = {
  "Trận Địa": { tag: "nhóm quân", name: "Trận Địa, đứng yên", guard: -1 * ARMOR_POINT, still: true }
};
