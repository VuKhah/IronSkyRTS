/** Số liệu từng loại quân. Đổi ở đây là cả game đổi theo, không viết cứng ở chỗ khác. Tốc độ: đơn vị / giây (1 đơn vị = 10 m). */
import { HELI } from "./planes";
import type { Tags } from "./tags";
import { CAR_MG, FLAK } from "./weapons";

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
  /** trọng số khi ước lượng sức mạnh */
  worth: number;
  /** mang mấy quả khói */
  smoke: number;
  tags: Tags;
}

export const UNITS: Record<UnitKind, UnitSpec> = {
  tank: { name: "Xe tăng Titan", short: "Tăng", hp: 100, speed: 7.4, turn: 1.7, reload: 3.5, range: 62, sight: 64, size: 3, worth: 3, smoke: 2, tags: ["Lục quân", "Đột kích"] },
  ifv: { name: "Xe bộ binh Lynx", short: "Cơ giới", hp: 74, speed: 8.2, turn: 2, reload: 11, range: 48, sight: 60, size: 3, worth: 1.6, smoke: 1, tags: ["Lục quân", "Đột kích"] },
  arty: { name: "Pháo tự hành", short: "Pháo", hp: 70, speed: 5.6, turn: 1.2, reload: 3.1, range: 350, sight: 40, size: 2, worth: 0.5, smoke: 1, tags: ["Lục quân", "Pháo binh", "Trận Địa"] },
  rocket: { name: "Xe oanh tạc", short: "Rocket", hp: 60, speed: 6.8, turn: 1.5, reload: 34, range: 450, sight: 40, size: 2, worth: 0.5, smoke: 1, tags: ["Lục quân", "Pháo binh", "Trận Địa"] },
  // tầm và nhịp bắn của SkyGuard: FLAK.truck ở weapons.ts
  aa: { name: "SkyGuard", short: "Phòng không", hp: 75, speed: 7, turn: 1.7, reload: FLAK.truck.rest, range: FLAK.truck.gun, sight: 50, size: 2, worth: 0.5, smoke: 1, tags: ["Lục quân", "Phòng không", "Trận Địa"] },
  hq: { name: "Xe chỉ huy", short: "Chỉ huy", hp: 60, speed: 9, turn: 2.2, reload: CAR_MG.other.reload, range: 36, sight: 58, size: 1, worth: 0.5, smoke: 1, tags: ["Lục quân"] },
  inf: { name: "Bộ binh", short: "Bộ binh", hp: 100, speed: 4.4, turn: 7, reload: 0.24, range: 50, sight: 54, size: 12, worth: 0.5, smoke: 1, tags: ["Lục quân", "Bộ binh"] },
  // máu, tốc độ, tên lửa của trực thăng: HELI ở planes.ts
  heli: { name: "Trực thăng", short: "Trực thăng", hp: HELI.hp, speed: HELI.speed, turn: HELI.turn, reload: HELI.rest, range: HELI.range, sight: 78, size: 2, worth: 1.5, smoke: 1, tags: HELI.tags }
};

// ==================== BỘ BINH ====================
/** Vai của sáu người trong một tiểu đội, theo thứ tự. Tiểu đoàn mười hai người là hai tiểu đội như nhau. */
export const SQUAD = ["lead", "mg", "at", "medic", "rifle", "at"] as const;
/**
 * Tốc độ của lính theo việc đang làm; đi thường là speed ở bảng trên.
 * truck: ngồi xe tải. march: hành quân. calm: dàn vào vị trí khi yên. post, postFar: vào chỗ nấp đã chọn (gần, xa). dig: đi đào. shift: đổi chỗ nấp, giãn hàng. run: chạy tìm chỗ nấp.
 * bound: vọt lên khi có người bắn che. aside: nhảy khỏi đường xe chạy. follow: bám theo xe. save: cứu người. scram: bỏ xẻng vào vị trí, tránh bom của ta. flee: tan hàng.
 */
export const FOOT = { truck: 6.6, march: 3.9, calm: 3.6, post: 3.4, postFar: 4, dig: 4.2, shift: 4.8, run: 5, bound: 5.2, aside: 5.2, follow: 5.4, save: 5.4, scram: 5.4, flee: 5.6 } as const;
/**
 * Trúng đạn mà chưa chết hẳn. dead: xác suất chết ngay. overkill: sát thương quá chừng này thì chết ngay. bleed: nằm được mấy giây.
 * treat: băng mấy giây. drag: tốc độ kéo thương binh. hp: băng xong còn bao nhiêu máu. Mỗi người chỉ được cứu một lần.
 */
export const WOUND = { dead: 0.45, overkill: 60, bleed: 42, treat: 3.4, drag: 1.5, hp: 62 } as const;
/** Ai ra cứu: trong vòng reach (quân y: medic), và không bị ghìm quá calm. Có quân y rảnh trong vòng wait của người bị thương thì để quân y lo. giveUp: kéo mấy giây mà chưa tới chỗ nấp thì băng tại chỗ. */
export const RESCUE = { reach: 11, medic: 34, calm: 0.6, wait: 30, giveUp: 16 } as const;
/** Nghe đạn rít thì lăn ra: còn warn giây nữa đạn rơi, trong vòng reach2 (bình phương khoảng cách: 34 là gần 6). Lăn time giây với tốc độ speed, nằm tới giây thứ lie mới dậy tìm chỗ nấp. */
export const ROLL = { warn: 1.15, reach2: 34, time: 0.85, speed: 4.6, lie: 1.9 } as const;
/** Lính nấp ló ra bắn từ mấy tới mấy giây (súng máy lâu thêm mg). Trước khi ló phải cúi wait giây, bị ghìm hết mức thì cúi thêm pinned giây. Ló ra rồi ngắm aim giây mới nổ súng, aimAt giây mới phóng tên lửa vác vai. */
export const PEEK = { fire: [1.6, 3.2], mg: 1.5, wait: 0.5, pinned: 3.2, aim: 0.45, aimAt: 1.1 } as const;
/** Ngồi trong xe lúc xe bị phá: sát thương từ bao nhiêu tới bao nhiêu. */
export const RIDE_OUT = [20, 130] as const;

// ==================== XE ====================
/** acc: tăng tốc, brake: hãm, mỗi giây. reverse: lùi chậm còn chừng này phần. settle: đứng rồi thì xoay thân chậm rãi về hướng cần quay, mỗi giây bấy nhiêu. */
export const CAR_DRIVE = { acc: 7.5, brake: 13, reverse: 0.8, settle: 1.2 } as const;
/** Xe nấp bờ: còn ready giây nữa nạp xong thì nhô lên bắn; vừa trúng đạn trong hurt giây mà chưa nạp xong thì chưa nhô. */
export const CAR_PEEK = { ready: 1.15, hurt: 1.6 } as const;
/** Từ tốc độ này xe cán được người. */
export const CRUSH = 2.2;
/**
 * Xe trọng thương tự lui ra sau. at: còn chừng này phần máu thì lui. calm: yên mấy giây mới sửa. rate: hồi mỗi giây. to: sửa tới chừng này là hết mức. back: tới chừng này thì trở lại hàng.
 */
export const CAR_FIX = { at: 0.36, calm: 7, rate: 1.6, to: 0.62, back: 0.6 } as const;
/** Xe nổ làm hại người đứng cạnh: bán kính, sát thương. */
export const WRECK = { r: 2.6, men: 30 } as const;
/** Xe tan hàng chạy nhanh hơn thường chừng này lần. */
export const CAR_FLEE = 1.1;
