/**
 * VŨ KHÍ: mọi con số của súng, đạn, tên lửa, bom, vụ nổ. Sửa ở đây là cả game đổi theo.
 * Dài: 1 là 10 m. Thời gian: giây. Tốc độ: đơn vị / giây. Xác suất: 0..1. Mọi con số là số tạm.
 * Nhịp nạp và tầm của pháo tăng, tên lửa Lynx, pháo tự hành, rocket là chỉ số của xe: units.ts (reload, range).
 * Tên lửa Quỹ đạo và nhiệt hạch: strategic.ts. Lô cốt, pháo bờ: structures.ts. Pháo của từng lớp tàu: ships.ts.
 */

// ---------- súng bắn thẳng vào xe ----------
/** Sát thương đạn xe tăng theo mặt trúng. Trước dày nhất, sau mỏng nhất: đánh sườn mới là đánh thắng. */
export const ARMOR = { front: 17, side: 34, rear: 85 } as const;
export type Face = keyof typeof ARMOR;
/** Xe không phải xe tăng thì giáp mỏng: chịu gấp mấy lần. */
export const THIN_SKIN = 2;
/** hit: trúng khi đứng bắn, hitMoving: khi vừa chạy vừa bắn, night: nhân thêm ban đêm. r, men: nổ khi bắn lính hoặc bắn trượt. */
export const TANK_GUN = { v: 260, hit: 0.9, hitMoving: 0.7, night: 0.86, r: 3, men: 44 } as const;
/** Tên lửa chống tăng, chung cho Lynx và lính vác vai. power: mạnh gấp mấy đạn xe tăng (nhân với ARMOR). */
export const AT_MISSILE = { v: 82, power: 1.45, r: 1.8, men: 25 } as const;
/** min: gần hơn thì không phóng. dodge: mục tiêu đang chạy thì bớt từng này. */
export const LYNX_AT = { min: 14, hit: 0.78, dodge: 0.18 } as const;
export const MAN_AT = { reload: 8.5, range: 46, hit: 0.82, dodge: 0.2 } as const;
/** Pháo 30 mm của xe bộ binh bắn vào xe, theo mặt trúng. */
export const AUTOCANNON = { front: 2.2, side: 6, rear: 12 } as const;
export const AUTO = { v: 180, reload: 0.42, range: 40, hit: 0.82, hitMoving: 0.6, r: 1.4, men: 16 } as const;

// ---------- súng bắn lính ----------
/** Súng máy trên xe (tầm của xe chỉ huy: units.ts). hit: trúng mỗi loạt, pin: làm lính quanh đó cúi xuống bao nhiêu. busy: có mục tiêu thì mỗi nhịp bắn với xác suất này. */
export const CAR_MG = {
  range: 44, dmg: 30, busy: 0.75,
  ifv: { reload: 0.22, hit: 0.075, pin: 0.13 },
  other: { reload: 0.3, hit: 0.05, pin: 0.1 }
} as const;
/** Súng trường và súng máy của lính. Tầm và nhịp của súng trường: units.ts (inf). mag: băng đạn, load: thay băng. rest: sau mỗi viên có xác suất p nghỉ thêm time giây. walk: đang đi chậm hơn under thì mỗi nhịp bắn với xác suất p, trúng còn hit phần. */
export const RIFLE = { hit: 0.1, night: 0.8, dmg: 34, pin: 0.075, mag: 30, load: 1.9, mg: { reload: 0.13, pin: 0.13, mag: 70 }, rest: { p: 0.25, time: 0.45 }, walk: { under: 4, p: 0.05, hit: 0.3 } } as const;
/** Bắn lính càng xa càng khó trúng: nhân với (base - khoảng cách / per), kẹp trong min..max. */
export const FALLOFF = { base: 1.35, per: 55, min: 0.15, max: 1.1 } as const;
/** Lính được che thì xác suất trúng còn lại: cúi hẳn, đứng trong hào, sau vật che; và lính đang chạy ngoài trống. */
export const HIDE = { down: 0.04, trench: 0.2, cover: 0.32, running: 0.55 } as const;

// ---------- pháo, rocket, khói ----------
/** r: vòng nổ. men, cars: sát thương với lính, với xe. hole, deep: hố rộng, sâu. */
export const SHELL = {
  he: { r: 6, men: 76, cars: 38, hole: 2.3, deep: 0.42 },
  heavy: { r: 7.5, men: 110, cars: 80, hole: 3.2, deep: 0.8 }
} as const;
/** holeEvery: cứ mấy quả thì một quả để lại hố. */
export const ROCKET = { r: 5.4, men: 78, cars: 34, holeEvery: 3, hole: 1.9, deep: 0.3 } as const;
export const ROCKETS_PER_TRUCK = 16;
/** Đạn pháo bay vòng cung nên lâu hơn đạn thẳng. */
export const artyFlight = (d: number): number => 0.9 + d / 125;
/** Rocket vọt lên quá tầm nhìn rồi mới rơi: đủ lâu để thấy tách bạch lúc phóng, lúc im, lúc rơi. */
export const rocketFlight = (d: number): number => 3.6 + d / 180;
/** Vòng khói của lựu đạn, đạn pháo, xe tự thả; khói tan sau mấy giây. reload: pháo nạp đạn khói nhanh hơn. restMan, restCar: một tiểu đoàn bộ binh, xe thả xong thì nghỉ mấy giây. vsHeli, flanked: xác suất xe kịp thả khói khi trúng tên lửa trực thăng, khi bị đánh bên hông. */
export const SMOKE = { grenade: 5, shell: 7, car: 5.5, life: 15, reload: 0.6, restMan: 17, restCar: 9, vsHeli: 0.65, flanked: 0.6 } as const;
/** Sư đoàn hết đạn thì nạp chậm gấp mấy lần. */
export const NO_AMMO = { car: 1.7, arty: 2.2, rocket: 2 } as const;

/** May rủi mỗi phát: sát thương và thời gian nạp nhân với một số ngẫu nhiên trong khoảng [từ, tới]. */
export const LUCK = {
  /** sát thương: mảnh nổ vào lính, đạn tàu, ngư lôi, súng tàu bắn ngư lôi */
  blast: [0.6, 1.2], shipShell: [0.8, 1.2], torp: [0.9, 1.1], gunVsTorp: [0, 2],
  /** thời gian nạp: xe tăng, tên lửa xe bộ binh, pháo tàu, xe bắn công trình */
  tank: [0.92, 1.12], ifv: [0.95, 1.2], shipGun: [0.95, 1.1], siege: [0.95, 1.15]
} as const;
/** Lính bị ghìm (0 là bình tĩnh, 1 là nằm bẹp): nổ gần thì cộng blast; mỗi nhịp 0,1 giây nguôi ease, đang cúi nấp thì nguôi easeDuck. stunLoad: xe choáng xong phải chờ ít nhất mấy giây mới bắn. */
export const PIN = { blast: 0.5, ease: 0.017, easeDuck: 0.03, stunLoad: 0.8 } as const;

// ---------- luật chung của mọi vụ nổ ----------
/** Mỗi dãy ba số: [đạn pháo, bom máy bay, rocket]. */
export const EXPLOSION = {
  /** lính nằm trong hào, sau vật che, đang lăn ra: còn chịu bao nhiêu phần */
  trench: [0.3, 0.85, 0.12],
  cover: [0.38, 0.5, 0.62],
  dive: 0.4,
  /** thấy máy bay lao xuống mà không kịp tránh bom */
  unaware: 0.12,
  /** xe nấp sau ụ đất */
  berm: [0.75, 1, 0.45],
  /** xe đang chạy nhanh hơn movingOver trước bom; xe tăng trước rocket */
  movingOver: 3,
  bombMoving: 0.5,
  rocketTank: 0.62,
  /** choáng xe: trong vòng mấy đơn vị, từ mấy tới mấy giây */
  stunBomb: { r: 13, from: 2.6, to: 4.6 },
  stunRocket: { r: 9, from: 1.2, to: 2.4 },
  /** phá công sự: trong vòng, và trừ bao nhiêu (công sự có 100) */
  works: { bomb: { r: 8, dmg: 130 }, rocket: { r: 4.6, dmg: 4 }, shell: { r: 4.6, dmg: 21 }, small: { r: 2.4, dmg: 6 } },
  /** phá nhà dân: nhân với sát thương lính */
  house: { bomb: 1.15, rocket: 0.2, shell: 0.7, small: 0.5 },
  /** phá tường, hàng rào: trong mấy phần vòng nổ, trừ bao nhiêu */
  fence: { bomb: { r: 0.75, dmg: 99 }, rocket: { r: 0.3, dmg: 16 }, shell: { r: 0.3, dmg: 30 } },
  /** công trình: nhân với sát thương lính, cộng nhân với sát thương xe */
  struct: { men: 0.28, carsBomb: 2, cars: 0.7 }
} as const;

// ---------- quân bộ bắn phá công trình ----------
/** charge: lính áp sát đặt thuốc nổ, trừ mỗi giây mỗi người. rocket: lính vác vai. Xe tăng nạp theo units.ts. */
export const SIEGE = {
  tank: { range: 60, dmg: 24 },
  ifv: { range: 44, dmg: 5, reload: 0.9 },
  inf: { range: 34, charge: { range: 16, dmg: 3.2 }, rocket: { dmg: 26, reload: 9 } }
} as const;

// ---------- tên lửa ----------
export type MissileKind = "aam" | "sam" | "arm" | "agm" | "cruise" | "swarm" | "nuke" | "orbital";
export interface MissileSpec {
  /** tốc độ, độ ngoặt, cháy mấy giây. Ngoặt có hạn nên máy bay lượn gấp thì tên lửa trượt thật. */
  v: number;
  turn: number;
  burn: number;
  /** máu: bị bắn từng này là rụng */
  hp: number;
  /** sát thương lên máy bay; chỉ tên lửa phòng không và không đối không */
  dmg?: number;
}
export const MISSILES: Record<MissileKind, MissileSpec> = {
  /** không đối không */
  aam: { v: 140, turn: 4.2, burn: 1.25, dmg: 62, hp: 1 },
  /** phòng không */
  sam: { v: 128, turn: 3.7, burn: 1.5, dmg: 50, hp: 1 },
  /** chống ra đa */
  arm: { v: 125, turn: 3.2, burn: 1.9, hp: 1 },
  /** của trực thăng */
  agm: { v: 80, turn: 4.2, burn: 1.7, hp: 1 },
  /** quả rẻ của tàu tên lửa: bay thành bầy, dụ mồi */
  swarm: { v: 70, turn: 2.4, burn: 12, hp: 7 },
  /** quả nặng của tàu tên lửa */
  cruise: { v: 58, turn: 1.6, burn: 60, hp: 22 },
  /** quả của Xe Tên lửa Quỹ đạo: rơi thẳng xuống, một tên lửa phòng không trúng là rụng */
  orbital: { v: 122, turn: 1, burn: 20, hp: 50 },
  nuke: { v: 60, turn: 1, burn: 60, hp: 60 }
};
/** Sức nổ khi tên lửa trúng mặt đất hay trúng tàu (ship). Quỹ đạo và nhiệt hạch: strategic.ts. */
export const WARHEAD = {
  agm: { front: 24, side: 46, rear: 90 },
  arm: { r: 5, men: 34, cars: 75 },
  swarm: { r: 5, men: 60, cars: 34, ship: 9 },
  cruise: { r: 9, men: 170, cars: 88, ship: 62, hole: 3.6, deep: 1.1 },
  /** quả mất mục tiêu rơi xuống đất, và tên lửa không ghi rõ sức nổ trúng tàu */
  stray: { r: 5, men: 34, cars: 12, ship: 90 }
} as const;

// ---------- phòng không ----------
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
/** truck: SkyGuard. sam, flak: công trình. base: Tòa Tư Lệnh, cảng, sân bay. Ba loại cuối đặt trên tàu (ships.ts chọn loại nào). */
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
/** Tên lửa chống ra đa lao tới thì ra đa phải tắt mấy giây: công trình, xe phòng không. shelled: xe bị pháo nã. */
export const RADAR_OFF = { struct: 14, car: 9, shelled: 7 } as const;
/** Pháo phòng không ăn thua tới đâu với từng loại mục tiêu: nhân với dps. */
export const FLAK_VS = { falcon: 0.4, heli: 0.85, cruise: 0.3, swarm: 0.42, nuke: 0.2, other: 0.8 } as const;
/** min: gần hơn thì không phóng. gap: giữa hai quả trong một loạt. lock: phải khóa mấy giây mới phóng. */
export const SAM_FIRE = { min: 16, gap: 0.7, lock: 0.5, lockHeli: 1.5 } as const;
/** Xe và lính súng máy bắn lên trực thăng: tầm, sát thương mỗi loạt. */
export const SMALL_VS_HELI = { range: 29, dmg: 1.1 } as const;

// ---------- máy bay ----------
/** Súng của Falcon: sát thương mỗi nhịp 0,1 giây; bắn Falcon khác thì nhân vsFalcon. */
export const PLANE_GUN = { range: 34, dmg: 2.3, vsFalcon: 0.7 } as const;
/** Falcon phóng tên lửa không đối không: gần nhất, xa nhất, nghỉ giữa hai quả. */
export const AAM_FIRE = { min: 20, max: 88, rest: 1.8 } as const;
/** Bom của Valkyrie. ship: trúng tàu. wild: độ lệch, thêm khi trời xấu và ban đêm. stock: mỗi quả ăn bao nhiêu kho tên lửa của phe. */
export const BOMB = { r: 9, men: 185, cars: 95, ship: 95, hole: 4.2, deep: 1.3, fall: 26, carry: 0.8, wild: 1.6, wildWeather: 7, wildNight: 1.2, stock: 0.03 } as const;

// ---------- trên biển ----------
/** Đạn tàu rơi lên bờ: men, cars nhân với sát thương của nòng pháo (ships.ts). big là nòng của Thiết giáp hạm và pháo bờ. torp: rơi trúng quãng có ngư lôi thì trừ máu ngư lôi. */
export const NAVAL_SHELL = {
  small: { r: 5.5, men: 9, cars: 5, hole: 2, deep: 0.4 },
  big: { r: 7.5, men: 7, cars: 4, hole: 3.2, deep: 0.8 },
  struct: 0.5, structReach: 11, torp: 2, torpReach: 4
} as const;
/** Độ tản của pháo tàu: base + khoảng cách x per; bão thì nhân storm. zone: khi dội vào vùng nghi vấn. */
export const NAVAL_SPREAD = { base: 3, per: 0.03, storm: 1.35, zone: 8 } as const;
/** Pháo bờ bắn tàu. */
export const COAST_SHELL = { v: 190, spread: 4, per: 0.03, dmg: 24 } as const;
/** Ngư lôi: chạy bao nhanh, bao xa, tự ngoặt trong tầm bao nhiêu, nổ mạnh cỡ nào. surprise: tàu ngầm chưa bị lộ phóng thì mạnh gấp. toLure: ngoặt theo mồi gắt hơn. */
export const TORP = { v: 17, turn: 0.1, run: 270, home: 56, dmg: 56, hp: 2.6, surprise: 1.5, toLure: 1.8, min: 20 } as const;
/** Pháo nhỏ trên tàu bắn ngư lôi sát mạn: tầm, sát thương mỗi loạt. */
export const GUN_VS_TORP = { range: 46, dmg: 0.055 } as const;
/** Một đợt tên lửa của tàu: tầm, nghỉ giữa hai đợt, lệch bao nhiêu khi bắn vào một vùng. */
export const SHIP_WAVE = { range: 330, rest: 34, wild: 22 } as const;
/** Mồi chống tên lửa: nghỉ giữa hai cụm, xác suất lừa được mỗi quả. */
export const SHIP_DECOY = { rest: 15, fool: 0.75 } as const;
/** Mồi chống ngư lôi: thả khi ngư lôi vào vòng near mà không lách kịp, nghỉ rest giây, mồi sống life giây, lừa mỗi quả trong vòng reach với xác suất fool. */
export const TORP_DECOY = { near: 74, rest: 5, life: 9, reach: 95, fool: 0.52 } as const;
