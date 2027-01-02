/** Khung tàu. Mọi thứ riêng của từng lớp nằm ở bảng này, luật chỉ đọc bảng chứ không hỏi tên lớp. Mọi con số là số tạm. */
import type { Wave } from "../sim/types";
import type { Tags } from "./tags";
import type { FLAK } from "./weapons";

export type HullId = "frigate" | "gunship" | "missile" | "battleship" | "aaship" | "carrier" | "sub" | "tanker" | "transport";

/** Nhãn của tàu không khai riêng. */
export const SHIP_TAGS: Tags = ["Hải quân"];

/** Hình nướng theo tỉ lệ của bản thử; vào trận thu lại chừng này để tàu vẫn rất to so với xe mà không lấp hết vịnh. */
export const SHIP_K = 0.62;

export interface Turret {
  /** chỗ đứng trên boong, theo tọa độ của hình gốc: sang phải, về mũi */
  x: number;
  z: number;
  /** hướng gốc và nửa cung bắn */
  a: number;
  arc: number;
  /** số nòng */
  n: number;
  reload: number;
  dmg: number;
  big?: boolean;
  /** tháp phụ: tự ngắm riêng, bắn được máy bay */
  second?: boolean;
}
export interface HullSpec {
  id: HullId;
  name: string;
  short: string;
  /** tên hình trong kho */
  model: string;
  about: string;
  /** không ghi thì chỉ là Hải quân */
  tags?: Tags;
  /** nửa dài, nửa rộng (đơn vị trên bản đồ) */
  L: number;
  B: number;
  hp: number;
  speed: number;
  turn: number;
  acc: number;
  brake: number;
  /** nhìn mặt nước; nghe dưới nước (vật đang di chuyển) */
  radar: number;
  sonar: number;
  guns: Turret[];
  range: number;
  /** vận tốc đạn */
  shell: number;
  /** có thì các tháp bắn nối nhau cách chừng ấy giây, thỉnh thoảng dồn một loạt */
  beat: number;
  /** ống ngư lôi mỗi loạt, số loạt mang theo, giây nạp */
  tubes: number;
  torps: number;
  tubeLoad: number;
  /** tên lửa: mưa quả rẻ, rồi quả nặng; số đợt mang theo */
  light: number;
  heavy: number;
  waves: number;
  /** cụm mồi tên lửa, mồi ngư lôi */
  pods: number;
  lures: number;
  /** gây nhiễu: bán kính, xác suất một tên lửa mất đích */
  jam?: [r: number, p: number];
  /** bệ phòng không: số bệ và loại */
  flak: keyof typeof FLAK | null;
  mounts: number;
  /** đánh nhau thì giữ cách địch chừng này */
  keep: number;
  /** ngang bao nhiêu xe tăng khi so sức */
  worth: number;
  cost: number;
  /** lái ngầm dưới nước */
  dives?: boolean;
  /** không có vũ khí: đi trốn, không đi đánh */
  meek?: boolean;
}

const G = (x: number, z: number, a: number, arc: number, n: number, reload: number, dmg: number, more: Partial<Turret> = {}): Turret => ({ x, z, a, arc, n, reload, dmg, ...more });
const BACK = 3.14159;

export const HULLS: Record<HullId, HullSpec> = {
  frigate: {
    id: "frigate", name: "Khu trục đa năng", short: "Khu trục", model: "kt", about: "Mỗi thứ một ít: pháo, ngư lôi, dò dưới nước.",
    L: 15, B: 2.4, hp: 230, speed: 9, turn: 0.2, acc: 1.8, brake: 2.8, radar: 175, sonar: 135,
    guns: [G(0, 15.4, 0, 2.45, 3, 5.2, 4.7), G(0, 10.4, 0, 2.35, 3, 5.2, 4.7), G(0, -16.6, BACK, 2.4, 3, 5.2, 4.7)], range: 178, shell: 270, beat: 0,
    tubes: 3, torps: 2, tubeLoad: 26, light: 0, heavy: 0, waves: 0, pods: 2, lures: 2, flak: "escort", mounts: 2, keep: 118, worth: 10, cost: 260
  },
  gunship: {
    id: "gunship", name: "Khu trục pháo hạm", short: "Pháo hạm", model: "ph", about: "Ba tháp pháo bắn nối nhau không ngớt. Thích quay mạn về phía địch.",
    L: 15.3, B: 2.6, hp: 250, speed: 8.6, turn: 0.19, acc: 1.7, brake: 2.8, radar: 170, sonar: 115,
    guns: [G(0, 14.6, 0, 2.4, 3, 2.5, 4.4), G(0, 9.3, 0, 2.35, 1, 2.5, 8.5), G(0, -17.4, BACK, 2.4, 2, 2.5, 5.6)], range: 182, shell: 260, beat: 0.85,
    tubes: 3, torps: 1, tubeLoad: 30, light: 0, heavy: 0, waves: 0, pods: 2, lures: 2, flak: "escort", mounts: 2, keep: 112, worth: 12, cost: 290
  },
  missile: {
    id: "missile", name: "Tàu tên lửa X-24", short: "X-24", model: "tl", about: "Mưa tên lửa rẻ cho địch xả hết mồi, rồi mới phóng quả nặng.",
    L: 15.2, B: 3, hp: 215, speed: 10, turn: 0.21, acc: 2, brake: 3, radar: 185, sonar: 100,
    guns: [G(0, 14.7, 0, 2.4, 1, 3, 5), G(0, 6.75, 0, 2, 1, 3, 5)], range: 170, shell: 260, beat: 0,
    tubes: 3, torps: 1, tubeLoad: 30, light: 12, heavy: 4, waves: 3, pods: 2, lures: 2, flak: "escort", mounts: 1, keep: 172, worth: 13, cost: 340
  },
  battleship: {
    id: "battleship", name: "Thiết giáp hạm", short: "Thiết giáp hạm", model: "tg", about: "Giáp dày, ba tháp ba nòng. Chậm, vòng quay rộng, cần người đi kèm.",
    L: 23.6, B: 4, hp: 635, speed: 6.6, turn: 0.11, acc: 0.9, brake: 1.6, radar: 185, sonar: 0,
    guns: [G(0, 22.4, 0, 2.4, 3, 7, 12.5, { big: true }), G(0, 14.4, 0, 2.3, 3, 7, 12.5, { big: true }), G(0, -26.8, BACK, 2.4, 3, 7, 12.5, { big: true }), G(0, 8.7, 0, 2, 2, 3.2, 2.2, { second: true }), G(0, -19.1, BACK, 2, 2, 3.2, 2.2, { second: true })], range: 226, shell: 420, beat: 1.3,
    tubes: 0, torps: 0, tubeLoad: 0, light: 0, heavy: 0, waves: 0, pods: 2, lures: 2, flak: "capital", mounts: 3, keep: 158, worth: 26, cost: 620
  },
  aaship: {
    id: "aaship", tags: ["Hải quân", "Phòng không"], name: "Phòng không hạm", short: "Phòng không hạm", model: "pkh", about: "Lưới lửa của cả hạm đội: năm giàn tên lửa, gây nhiễu, nghe được dưới nước. Sợ nhất là pháo.",
    L: 18, B: 3, hp: 285, speed: 8, turn: 0.17, acc: 1.5, brake: 2.4, radar: 215, sonar: 165,
    guns: [], range: 0, shell: 260, beat: 0,
    tubes: 3, torps: 2, tubeLoad: 28, light: 0, heavy: 2, waves: 2, pods: 4, lures: 4, jam: [120, 0.5], flak: "frigate", mounts: 4, keep: 178, worth: 14, cost: 420
  },
  carrier: {
    id: "carrier", name: "Tàu sân bay", short: "Tàu sân bay", model: "sb", about: "Một sân bay biết đi. Để nó một mình là mất nó.",
    L: 33, B: 7, hp: 755, speed: 6.4, turn: 0.085, acc: 0.7, brake: 1.2, radar: 225, sonar: 0,
    guns: [], range: 0, shell: 260, beat: 0,
    tubes: 0, torps: 0, tubeLoad: 0, light: 0, heavy: 0, waves: 0, pods: 3, lures: 3, flak: "capital", mounts: 3, keep: 300, worth: 30, cost: 900, meek: true
  },
  sub: {
    id: "sub", name: "Tàu ngầm", short: "Tàu ngầm", model: "tn", about: "Đứng im thì không ai nghe thấy. Bắn xong là lộ.",
    L: 10.5, B: 1.7, hp: 110, speed: 6.2, turn: 0.2, acc: 1.2, brake: 2, radar: 105, sonar: 150,
    guns: [], range: 0, shell: 260, beat: 0,
    tubes: 3, torps: 3, tubeLoad: 20, light: 0, heavy: 0, waves: 0, pods: 0, lures: 2, flak: null, mounts: 0, keep: 110, worth: 12, cost: 300, dives: true
  },
  tanker: {
    id: "tanker", tags: ["Hải quân", "Hậu cần"], name: "Tàu dầu", short: "Tàu dầu", model: "tauhang", about: "Nặng, chậm, và đầy dầu.",
    L: 14, B: 3, hp: 620, speed: 5.2, turn: 0.13, acc: 0.6, brake: 1, radar: 90, sonar: 0,
    guns: [], range: 0, shell: 260, beat: 0,
    tubes: 0, torps: 0, tubeLoad: 0, light: 0, heavy: 0, waves: 0, pods: 0, lures: 0, flak: null, mounts: 0, keep: 400, worth: 6, cost: 0, meek: true
  },
  transport: {
    id: "transport", tags: ["Hải quân", "Hậu cần"], name: "Tàu chở quân", short: "Tàu chở quân", model: "taudobo", about: "Chở một phần sư đoàn vào bờ. Không tự vệ được.",
    L: 11, B: 2.8, hp: 255, speed: 7, turn: 0.18, acc: 1.4, brake: 2.4, radar: 90, sonar: 0,
    guns: [], range: 0, shell: 260, beat: 0,
    tubes: 0, torps: 0, tubeLoad: 0, light: 0, heavy: 0, waves: 0, pods: 1, lures: 1, flak: null, mounts: 0, keep: 400, worth: 4, cost: 0, meek: true
  }
};

/** Tên tàu, mỗi nước một giọng. */
export const SHIP_NAMES: Record<number, string[]> = {
  0: ["Hải Âu", "Cá Kiếm", "Sao Biển", "Sóng Thần", "Gió Bấc", "Mũi Lao", "Bão Rơi", "Cá Mập", "Cá Đuối", "Đại Dương", "Trăng Khuya", "Đèn Biển"],
  1: ["Núi Lửa", "Răng Cưa", "Sấm Rền", "Than Hồng", "Hổ Phách", "Bóng Đen", "Lưỡi Câu", "Đinh Ba"],
  2: ["Đá Ngầm", "Muối Trắng", "Mắt Bão", "Cát Lún", "Thủy Triều", "Vỏ Ốc", "Rặng San Hô", "Hoàng Hôn", "Chuông Đồng", "Mưa Bay"],
  3: ["Vô Danh"]
};
/** CHƯA DÙNG: game chưa có nút mua hạm đội, sửa bảng này chưa có tác dụng. Loạt tàu mua thêm được trong trận: hai chiếc hộ tống hoặc một chiếc to. */
export const FLEET_KITS: Record<string, { name: string; about: string; ships: HullId[] }> = {
  gun: { name: "Hải đội pháo", about: "Ba pháo hạm và một Phòng không hạm. Đánh tàu, bắn bờ.", ships: ["gunship", "gunship", "frigate", "aaship"] },
  strike: { name: "Hải đội tên lửa", about: "Hai tàu tên lửa, một khu trục, một Phòng không hạm.", ships: ["missile", "missile", "frigate", "aaship"] },
  line: { name: "Hải đội thiết giáp", about: "Một Thiết giáp hạm với hai khu trục đi kèm.", ships: ["battleship", "frigate", "aaship"] },
  wolf: { name: "Đội tàu ngầm", about: "Ba tàu ngầm. Phục kích, cắt đường biển.", ships: ["sub", "sub", "sub"] }
};

// ==================== NHÌN VÀ NGHE ====================
/** Ra đa tàu, mắt trên bờ nhìn ra biển còn bao nhiêu phần khi trời xấu. */
export const RADAR_WAVE: Record<Wave, number> = { none: 1, heat: 1, rain: 0.9, storm: 0.7, snow: 0.8, blizzard: 0.36 };
/**
 * Nhân vào tầm ra đa, sonar của bảng trên. fired: vừa nổ súng thì bị thấy từ xa hơn. dived: tàu ngầm đang lặn thì ra đa kém. loud: tàu ngầm vừa phóng ngư lôi thì bị nghe từ xa hơn, trong loudFor giây. subEar: tàu ngầm nghe tàu ngầm.
 * silent: tàu ngầm chạy chậm hơn chừng này thì không ai nghe được. plane, shore: máy bay, quân trên bờ thấy tàu từ bao xa. Công trình nhìn ra biển: SEA_EYE ở structures.ts. torpEar: nghe ngư lôi đang chạy từ xa hơn tầm sonar mấy lần. radarFloor: trời xấu, ra đa phòng không của tàu cũng không dưới chừng này phần.
 */
export const SHIP_SPOT = { fired: 1.35, dived: 0.7, loud: 1.6, loudFor: 10, subEar: 0.8, silent: 0.9, torpEar: 1.5, radarFloor: 0.6, plane: 95, shore: 95 } as const;

/** Lệnh "bắn vào chỗ này" cho tàu kéo dài mấy giây. */
export const FIRE_ORDER = 45;

// ==================== HỎNG VÀ SỬA ====================
/** Nửa chiều dài quá chừng này là tàu to: tháp pháo khó hỏng, trúng ngư lôi ít mất máy hơn. */
export const BIG_HULL = 20;
/**
 * Tàu trúng đạn. Các xác suất nhân với sát thương của phát đó.
 * turret: hỏng tháp ở chỗ trúng. rudder: trúng phía lái thì kẹt bánh lái mấy giây, rồi rest giây mới kẹt lại được. fire: bén lửa, nhiều nhất max đám, mỗi đám trừ burn máu mỗi giây, tự tắt out mỗi giây.
 * torp: ngư lôi nhân máy còn chừng này (không dưới min), tốc độ còn slow. shell: phát nặng hơn heavy làm máy yếu dần.
 */
export const SHIP_HURT = {
  turret: { small: 0.02, big: 0.007 },
  rudder: { p: 0.01, time: 7, rest: 20 },
  fire: { p: 0.03, max: 3, burn: 0.3, out: 0.035 },
  torp: { small: 0.66, big: 0.9, min: 0.35, slow: 0.7 },
  shell: { heavy: 11, engine: 0.95, min: 0.45 }
} as const;
/**
 * Sửa tàu, tính mỗi giây. self: máy tự hồi ở bất cứ đâu. Còn lại chỉ có khi yên calm giây, nằm gần cảng nhà trong vòng range: hp là phần máu, engine là máy, flood là nước còn lại; sau đó là xác suất sửa được một tháp, nạp được một quả ngư lôi, một loạt tên lửa, một mồi tên lửa, một mồi ngư lôi.
 */
export const SHIP_FIX = { self: 0.002, calm: 12, range: 105, hp: 0.011, engine: 0.02, flood: 0.96, turret: 0.06, torps: 0.07, waves: 0.05, pods: 0.08, lures: 0.08 } as const;
/** Đứng yên làm lưới phòng không (lệnh Che trời): chạy chậm hơn still thì súng bắn nhanh gấp chừng này. */
export const AIR_NET = { still: 1.2, rate: 1.6 } as const;

// ==================== CHỞ QUÂN ====================
/** load: lên tàu mấy giây. perShip: mỗi tàu chở bao nhiêu người và xe, ít nhất và nhiều nhất mấy tàu. perPlane: nhảy dù, mỗi máy bay chở bao nhiêu, ít nhất mấy chiếc. saved: tàu chìm mà còn tàu khác bên cạnh thì mỗi người lính được vớt với xác suất này. */
/** port: sư đoàn phải cách cảng dưới chừng này mới lên tàu được. foe: có tàu chiến địch trong vòng này thì chưa đổ bộ được. Nhảy dù: spread, wild là bãi rơi trải dài, lệch thêm; sink: mỗi 0,1 giây rơi được bao nhiêu. */
export const CARRY = { load: 8, perShip: 22, minShips: 2, maxShips: 3, perPlane: 14, minPlanes: 2, saved: 0.5, port: 85, foe: 130, spread: 52, wild: 5, sink: 0.36 } as const;
// ==================== LÁI, LẶN, MẤT DẤU ====================
/** reverse: lùi được mấy phần tốc độ. rudder: bánh lái quay nhanh bao nhiêu mỗi giây. turnLoss: bẻ hết lái thì mất mấy phần tốc độ. steer: chạy từ mấy phần tốc độ thì bẻ lái ăn hết mức. */
export const SHIP_DRIVE = { reverse: 0.62, rudder: 1.5, turnLoss: 0.26, steer: 0.62 } as const;
/** Tàu ngầm lặn, nổi mỗi giây được mấy phần (1 là lặn hẳn). */
export const SUB_DIVE = { down: 0.3, up: 0.4 } as const;
/**
 * Mất dấu địch thì khoanh một vùng nghi vấn. ship: mất tàu nổi, sub: mất tàu ngầm; torp: chỗ kẻ vừa phóng ngư lôi, biết rõ hơn khi nghe nhiều vệt (torpMany) so với một vệt (torpOne).
 * r: vòng lúc đầu, max: nở tới đâu. time: giữ mấy giây (vùng do Tư lệnh chỉ: FIRE_ORDER). grow: nở mỗi giây. drift: vùng của tàu nổi trôi theo hướng chạy trong mấy giây.
 */
export const DOUBT = {
  ship: { r: 26, max: 78 }, sub: { r: 18, max: 52 }, torpMany: { r: 24, max: 70 }, torpOne: { r: 44, max: 90 },
  time: { sub: 24, other: 34 }, grow: { torp: 2.8, other: 2 }, drift: 14
} as const;
