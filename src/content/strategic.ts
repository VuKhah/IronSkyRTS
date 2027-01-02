/**
 * VŨ KHÍ CẤP TƯ LỆNH: Xe Tên lửa Quỹ đạo và nhiệt hạch. Mọi con số là số tạm.
 * Dài: 1 là 10 m. Thời gian: giây. Tốc độ bay của hai quả đạn: weapons.ts (MISSILES).
 */
import type { Tags } from "./tags";

export const ORBITAL = {
  /** tối đa mấy xe, giá một xe, lắp bao lâu */
  max: 2, cost: 160, time: 30,
  /** mỗi quả: quân phí, và một quả trong kho */
  shot: 60,
  /** gần hơn thì không bắn được */
  near: 150,
  /** dựng bệ, đạn bay, thu bệ, nạp quả mới */
  raise: 10, fly: 12, fold: 8, reload: 90,
  /** tốc độ xe, và nhân thêm khi chạy trên đường */
  speed: 8, road: 1.3, hp: 130,
  /** mỗi giây quay thân được bao nhiêu; bị thấy rồi thì phe kia còn nhớ chỗ mấy giây */
  turn: 1.8, known: 25,
  /** vòng nổ; sát thương lên lính, xe, tàu, cầu (cầu có 100); hố rộng, sâu */
  r: 14, men: 260, cars: 200, ship: 300, bridge: 30, hole: 5.5, deep: 1.5,
  /** lệch bao nhiêu khi có mắt nhìn gần mục tiêu, khi không có */
  sharp: 2, blind: 11,
  /** có mắt nhìn: quân hay đội trinh sát ở trong vòng này, hoặc mới soi chỗ đó trong từng này giây */
  eye: 70, eyeAge: 30,
  /** quả đạn rơi từ độ cao nào, rơi trong mấy giây (phòng không bắn được lúc này) */
  high: 400, fall: 3.5,
  /** quân bộ địch bắn xe: trong vòng, và mỗi giây mỗi tay súng trừ bao nhiêu */
  hitBy: { range: 48, tank: 16, ifv: 9, inf: 4 },
  /** xe bị diệt thì nổ: vòng, sát thương lính, xe */
  death: { r: 5, men: 60, cars: 34 }
} as const;
export const LAUNCHER_TAGS: Tags = ["Lục quân"];

export const NUKE = {
  /** dùng được từ giây thứ mấy của ván; giá */
  from: 12 * 60,
  cost: 600,
  /** dùng rồi thì danh tiếng tụt còn nhiều nhất bấy nhiêu */
  rep: 10,
  /** từ mặt đất / từ tàu ngầm: cảnh báo mấy giây, vòng chết, vòng ngoài */
  land: { warn: 60, r1: 130, r2: 200 },
  sub: { warn: 15, r1: 80, r2: 130 },
  /** rơi trong mấy giây cuối (bắn hạ được); cháy tới giây thứ mấy */
  dive: 7,
  burn: 90,
  /** tàu trong vòng chết; hố rộng, sâu; đường bộ, đường ray đứt hẳn trong mấy phần vòng chết */
  ship: 900, hole: 18, deep: 4, road: 0.9,
  /** vòng ngoài, càng xa tâm càng nhẹ: xe, lính (xác suất dính, sát thương), choáng mấy giây, mất tinh thần, công trình ngừng chạy mấy giây */
  edge: { cars: 60, hit: 0.8, men: 120, shaken: 20, morale: 45, off: 90 },
  /** cháy, phần máu mất mỗi giây: lúc đầu (early giây) ở gần tâm (trong core phần bán kính) mất hot; sau đó mid ở tâm, ra rìa bớt dần fade */
  fire: { early: 12, core: 0.6, hot: 0.5, mid: 0.02, fade: 0.015, hit: 1.6, men: 200 }
} as const;
