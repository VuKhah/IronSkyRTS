/**
 * ĐỊA HÌNH: đi trên đất nào nhanh chậm ra sao, rừng che mắt tới đâu, nhà chịu được bao nhiêu. Mọi con số là số tạm.
 * Được mất khi ĐÁNH NHAU trên từng loại đất (phố, rừng, đầm, vượt sông): effects.ts. Hình dạng bản đồ: maps/.
 */

/**
 * Mỗi ô đất có một "độ khó đi", đất trống bằng phẳng là 1. Con số này làm hai việc: quân tìm đường tránh ô khó, và khó quá thì chậm lại (CAR_ON, MAN_ON ở dưới).
 * woods, ford, swamp, slope, crater, clutter: cộng thêm khi là rừng, chỗ nước cạn, đầm, dốc (nhân độ dốc), hố bom, tường và hàng rào. road, track: đường lớn, đường đất (thay hẳn). cleared: rừng bị san thì bớt đi chừng này. wreck: có xác xe cháy.
 */
export const GROUND_COST = {
  car: { woods: 1.7, ford: 1.8, swamp: 2.4, slope: 0.5, road: 0.62, track: 1.1, crater: 0.9, clutter: 1.6, cleared: 1.2, wreck: 8 },
  man: { woods: 0.05, ford: 0.7, swamp: 0.8, slope: 0.2, road: 0.9, rock: 2.4 },
  /** sông lớn: trên cầu (phải dưới 3), cách một cây cầu trong vòng reach (phải từ 3 tới dưới 6), và sông trống (từ 6) */
  river: { bridge: 2.6, near: 4, open: 14, reach: 60 }
} as const;
/** Xe: ô dễ hơn fast thì nhân tốc độ với fastK, khó hơn hard thì nhân hardK. river: tốc độ nhiều nhất khi qua sông trên cầu, cạnh cầu, chỗ không cầu. */
export const CAR_ON = { fast: 0.8, fastK: 1.18, hard: 2, hardK: 0.62, river: { bridge: 4, near: 1.9, open: 0.55 } } as const;
/** Người: như trên. pinned: bị bắn rát tới mức cao nhất thì chậm đi chừng này phần. */
export const MAN_ON = { hard: 1.5, hardK: 0.65, river: { bridge: 3.5, near: 1.9, open: 0.6 }, pinned: 0.25 } as const;

/** Nhìn xuyên được bao nhiêu rừng (10 m một đơn vị). Vài việc riêng có số khác ngay tại chỗ gọi. */
export const WOODS_SEE = 11;
/** Máu của nhà dân; tường, hàng rào, bao cát. Đạn nào phá nhà mạnh: EXPLOSION ở weapons.ts. */
export const PROP_HP = { house: 160, wall: 40 } as const;
