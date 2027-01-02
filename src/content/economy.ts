/**
 * TIỀN, TIẾP TẾ, BÙ QUÂN, CẦU ĐƯỜNG. Mọi con số là số tạm.
 * Dài: 1 là 10 m. Thời gian: giây. Kho và sức chở: đơn vị hàng. Giá sư đoàn: divisions.ts. Giá công trình: structures.ts. Giá máy bay: planes.ts. Giá tướng: generals.ts.
 * Mỗi màn chơi có thể đặt riêng tiền, kho và hệ số lúc đầu: campaign/, free.ts.
 */
import type { Tags } from "./tags";

/** Có sẵn đầu ván khi màn không nói khác. cars, men: quân bù. */
export const START = { money: 200, rep: 50, missiles: 8, helis: 2, cars: 6, men: 24 } as const;

/** Quân phí mỗi phút: nền, và cộng cho mỗi vùng (cảng, tài nguyên), thành phố, sân bay đang giữ. Sau đó nhân theo danh tiếng (rules.ts). */
export const INCOME = { base: 200, prov: 20, city: 10, airbase: 10 } as const;
/** Thành phố bị pháo dập thì ngừng nộp tiền mấy giây. */
export const CITY_STOP = 200;
/** Máy tính được thêm viện trợ theo độ khó: vừa, khó. */
export const LEVEL_AID = { normal: 1.25, hard: 1.6 } as const;
/** Thưởng: phá một đoàn tiếp tế; đánh chìm tàu được mấy phần giá tàu. Thưởng đánh vỡ sư đoàn: rules.ts. */
export const BOUNTY = { convoy: 10, ship: 0.2 } as const;

// ---------- quân bù ----------
export const REFILL = {
  /** giá bù một xe, một lính */
  car: 20, man: 2.4,
  /** cứ mấy giây thì có thêm mấy xe, mấy lính để bù; trữ được nhiều nhất bấy nhiêu */
  every: 20, cars: 1, men: 6, maxCars: 12, maxMen: 48,
  /** một chuyến thường chở nhiều nhất; một chuyến xin gấp */
  trip: { cars: 3, men: 12 },
  rush: { cars: 6, men: 24 }
} as const;

// ---------- kho và phương tiện ----------
/** Trạm và cửa giữ được bao nhiêu hàng mỗi loại. Cửa (Tòa Tư Lệnh, cảng, sân bay) đầy từ đầu. */
export const STOCK_MAX = 24;
/** Ga và trạm tiếp tế lúc đầu có bao nhiêu. */
export const STOCK_START = 10;
export type ConvoyKind = "train" | "truck" | "ship" | "heli" | "plane" | "container" | "drop";
interface Ride {
  speed: number;
  hp: number;
  /** chở được bao nhiêu mỗi loại hàng */
  cap: number;
  name: string;
  tags: Tags;
}
export const RIDES: Record<ConvoyKind, Ride> = {
  train: { speed: 26, hp: 420, cap: 9, name: "Đoàn tàu", tags: ["Lục quân", "Hậu cần"] },
  truck: { speed: 11.5, hp: 90, cap: 3.5, name: "Đoàn xe tải", tags: ["Lục quân", "Hậu cần"] },
  ship: { speed: 9, hp: 420, cap: 12, name: "Tàu thủy tiếp tế", tags: ["Hải quân", "Hậu cần"] },
  heli: { speed: 17, hp: 90, cap: 2, name: "Trực thăng tiếp tế", tags: ["Không quân", "Hậu cần"] },
  plane: { speed: 30, hp: 520, cap: 12, name: "Máy bay vận tải", tags: ["Không quân", "Hậu cần"] },
  container: { speed: 13, hp: 1500, cap: 14, name: "Tàu container", tags: ["Hải quân", "Hậu cần"] },
  drop: { speed: 42, hp: 260, cap: 2, name: "Máy bay thả dù", tags: ["Không quân", "Hậu cần"] }
};
/** Hàng bay: bay cao bao nhiêu, và phòng không đón đầu theo tốc độ nào (trực thăng lấy ngay tốc độ ở bảng trên). */
export const RIDE_SKY = { heli: { high: 9 }, plane: { high: 22, v: 32 } } as const;
/** Trời xấu làm chậm đoàn xe tải, trực thăng tiếp tế. */
export const RIDE_SLOW = { truck: 0.8, truckBlizzard: 0.6, heli: 0.65 } as const;
/** Trạm nuôi được sư đoàn trong 3,5 km bằng xe tải; xa hơn, tới 4 km, phải dùng trực thăng. */
export const TRUCK_REACH = 350;
export const HELI_REACH = 400;

// ---------- hàng tới từ đâu ----------
/** Tòa Tư Lệnh tự đầy kho: cứ 4 giây thêm bấy nhiêu mỗi loại; mùa đông lương ít hơn. */
export const HQ_STOCK = { add: 0.7, foodWinter: 0.4 } as const;
/** Chuyến từ ngoài bản đồ tới cảng, sân bay: mấy giây một chuyến, chở bao nhiêu; tên lửa, và lương mùa đông, chỉ được mấy phần. Cảng, sân bay vừa có đánh nhau trong calm giây thì chuyến đó bỏ. */
/** first, step: chuyến đầu tới lúc nào, các cửa lệch nhau mấy giây cho khỏi tới cùng lúc. show: chỉ hiện trên bản đồ mấy giây cuối. */
export const OUTSIDE = { every: 60, load: 7, missile: 0.7, foodWinter: 0.7, calm: 10, first: 20, step: 8, show: 12 } as const;
/** Kho tên lửa của Tư lệnh: trữ nhiều nhất, mỗi chuyến từ ngoài bản đồ thêm mấy quả. */
export const MISSILE_STOCK = { max: 12, trip: 2 } as const;
/** Một chuyến tới sư đoàn chở mỗi loại mấy đơn vị; nhiều nhất mấy chuyến cùng lúc. Chuyến xin gấp chở rush. */
/** low: thiếu hơn chừng này mới gửi, đang có một chuyến trên đường thì phải thiếu hơn lowNext. men: thiếu từ mấy lính thì cũng gửi. calm: yên mấy giây mới chở quân bù. near: tới cách sư đoàn chừng này là giao hàng. */
export const DIV_TRIP = { load: 2, max: 2, rush: 1, low: 1.4, lowNext: 3, men: 4, calm: 6, near: 34 } as const;
/** Giữa hai kho: nơi nhận còn trống từ room, nơi gửi còn từ have thì mới chạy. space: hai đoàn cùng chiều cách nhau ít nhất. level: hai đầu chưa rõ bên nào là nguồn thì phải chênh nhau từng này mới chở. */
export const DEPOT_TRIP = { room: 12, have: 4, space: 60, level: 14 } as const;
/** Thả dù cho sư đoàn bị cắt tuyến: mấy đơn vị, nhận được từ min tới max phần. show: máy bay hiện ra cách mấy giây bay. */
export const AIRDROP = { load: 2, min: 0.6, max: 1, show: 9 } as const;

// ---------- sư đoàn ăn dự trữ ----------
/** Sư đoàn mang theo bao nhiêu mỗi loại; có Quartermaster thì được nhiều hơn. */
export const DIV_SUPPLY = { full: 6, quartermaster: 8 } as const;
/**
 * Ăn mấy đơn vị mỗi phút. Dầu: attack khi tấn công, hold khi đứng, nhân với (few + số xe / per). Lương: nhân với (few + số lính / per).
 * Đạn, tên lửa: fight khi vừa trúng đạn trong mấy giây (hot), attack khi đang tấn công, hold khi đứng yên.
 */
export const EAT = {
  fuel: { attack: 1.7, hold: 0.55, few: 0.35, per: 14, energy: 0.85 },
  food: { rate: 0.75, few: 0.35, per: 40 },
  ammo: { fight: 2.1, attack: 1, hold: 0.35 },
  missile: { fight: 1.5, hold: 0.25 },
  hot: 8,
  /** mùa đông, đông khắc nghiệt: dầu và lương nhân thêm; nắng nóng: lương nhân thêm */
  winter: 1.6, bitter: 2, heat: 1.2
} as const;
/** Mùa đông mà cạn dầu hay lương: cứ mấy giây mất một lính, hoặc một xe mất bao nhiêu máu. */
export const FROST = { every: 13, everyBitter: 8, car: 25 } as const;

// ---------- đoàn tiếp tế bị đánh ----------
/** Quân bộ bắn đoàn hàng: trong vòng, trừ mỗi giây; SkyGuard bắn trực thăng (aaHeli); tàu hỏa chịu đòn tốt hơn (train). shell, bomb: nhân với sát thương lên xe của vụ nổ. */
/** near: vụ nổ với thêm chừng này mới hết trúng đoàn hàng. */
export const CONVOY_HIT = { near: 4, range: 40, tank: 34, ifv: 18, aaHeli: 40, other: 5, train: 0.7, shell: 1.1, bomb: 2.2 } as const;
/** Hàng còn lại khi tới nơi: ít nhất keep phần. Tàu container, máy bay vận tải mất hàng nhanh gấp spill lần mất máu. */
/** hulk: hai loại đó không chìm hẳn, máu dừng ở chừng này phần. */
export const CARGO_LEFT = { keep: 0.25, spill: 5, hulk: 0.05 } as const;
/** Ray đứt thì mấy giây mới nối lại. */
export const RAIL_FIX = 10;
/** Đạn rơi cách ray dưới (vòng nổ x part + add) thì ray đứt; vụ nổ nhỏ hơn min thì không, trừ bom và rocket. mine: đoàn tàu tới cách mìn chừng này thì mìn nổ. */
export const RAIL_HIT = { part: 0.5, add: 1.5, min: 3.4, mine: 4 } as const;

// ---------- cầu ----------
/** Mỗi quả trúng trừ bao nhiêu máu cầu. heal: cầu còn đứng, sau healAfter giây không bị đánh thì tự hồi mấy phần máu mỗi giây. rebuild: cầu sập, dựng lại trong mấy giây khi không có địch trong vòng foe. fall: lính rơi theo cầu mất bao nhiêu máu (xe thì mất hẳn). */
/** along, across: vụ nổ với tới cầu thêm mấy phần vòng nổ, theo chiều dọc và chiều ngang cầu. */
export const BRIDGE = { along: 0.4, across: 0.5, hp: 100, bomb: 27, rocket: 4, shell: 9, heal: 0.01, healAfter: 15, rebuild: 30, foe: 45, fall: 45 } as const;
