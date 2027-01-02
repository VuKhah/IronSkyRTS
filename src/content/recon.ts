/**
 * TRINH SÁT, VỆ TINH, THÁM BÁO. Mọi con số là số tạm. Dài: 1 là 10 m. Thời gian: giây.
 * Tầm nhìn của từng loại quân: units.ts (sight). Ban đêm và thời tiết: seasons.ts.
 */
/** cost: quân phí. rest: nghỉ bao lâu mới dùng lại được. r: nhìn được trong vòng bao nhiêu. stay: lượn trên mục tiêu mấy giây. */
export const RECON = {
  /** máy bay quét: chỉ thấy xe */
  scan: { cost: 10, rest: 22, speed: 46, r: 50, stay: 13, hp: 45 },
  /** đội trinh sát đi bộ. max: mấy đội cùng lúc. wood: đi trong rừng chậm còn. heal: hồi mỗi giây khi không bị lộ. mine: đặt mìn ray mấy giây */
  team: { cost: 15, rest: 4, max: 3, speed: 6.5, wood: 0.8, r: 58, hp: 100, heal: 1, mine: 10 },
  /** trực thăng lùng sục: thấy cả người. find: đội trinh sát địch nằm trong vòng mấy giây thì bị diệt */
  sweep: { cost: 10, rest: 25, speed: 27, r: 40, stay: 30, hp: 70, find: 2 },
  /** vệ tinh. warn: báo trước mấy giây. men: xác suất thấy từng người lính */
  sat: { cost: 60, rest: 90, r: 200, warn: 10, men: 0.5 },
  /** thám báo. sure: xác suất chép được lệnh. who: xác suất biết cả tên đơn vị. trust: độ tin của tin đầu tiên */
  spy: { cost: 40, time: 60, sure: 0.6, who: 0.5, trust: 0.6 },
  /** chống thám báo, tung tin giả */
  counter: { cost: 60, rest: 30, time: 180 }
} as const;
/** Trời xấu, ban đêm làm vòng nhìn từ trên không hẹp lại; mưa tuyết làm bay chậm. prize: phòng không địch muốn bắn nó tới mức nào (trực thăng 20, máy bay chở hàng 12). */
export const RECON_AIR = { badSky: 0.75, night: 0.8, slow: 0.85, prize: 14 } as const;
/** Đội trinh sát bị lộ khi bộ binh địch ở trong vòng reach (nhân khi ở rừng, khi nằm yên, ban đêm), hoặc mỗi giây trong phố địch theo xác suất town. */
export const SCOUT_HIDE = { reach: 30, wood: 0.55, still: 0.75, night: 0.8, town: 0.2 } as const;
/** Lộ rồi thì bị bắn: trong vòng, trừ mỗi giây mỗi tay súng, tính nhiều nhất mấy tay súng. */
export const SCOUT_HIT = { range: 42, open: 5, wood: 2.5, guns: 5 } as const;
