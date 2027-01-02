/**
 * CÔNG SỰ do công binh tự đắp: hào, ụ xe, kẽm gai. Mọi con số là số tạm.
 * Bom, pháo, rocket phá công sự mạnh cỡ nào: weapons.ts (EXPLOSION.works). Hào che lính bao nhiêu: weapons.ts (HIDE, EXPLOSION).
 */
/** time: một người đào mất mấy giây. crew: tối đa mấy người một chỗ. long: dài (1 là 10 m). */
export const WORKS = {
  trench: { time: 25, crew: 3, long: 9 },
  berm: { time: 15, crew: 2, long: 0 },
  wire: { time: 9, crew: 2, long: 9 }
} as const;
export const WORK_HP = 100;
/** Ụ đất trước mũi xe: xác suất đỡ một viên bắn thẳng vào mặt trước, mỗi viên đỡ được thì ụ mất bao nhiêu máu. */
export const BERM = { stop: 0.5, wear: 11 } as const;
/** Không có lính ở gần quá mấy giây thì sụt dần, mỗi giây mất bao nhiêu máu. */
export const WORK_ROT = { after: 45, loss: 2.5 } as const;
/** Lính lội qua kẽm gai: tốc độ còn lại mấy phần. */
export const WIRE_SLOW = 0.32;
/** Đắp xong thì ô đất ở đó khó đi thêm bao nhiêu (cùng thang với GROUND_COST ở terrain.ts): kẽm gai với người, hào và ụ đất với xe. */
export const WORK_TOLL = { wire: 3, trench: 1.6, berm: 2.4 } as const;
