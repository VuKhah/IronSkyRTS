/** Số liệu công trình. Mọi con số là số tạm, chỉ cơ chế được chốt (Docs/0-hien-tai/thiet-ke/03, 10). */
import type { StructKind } from "../sim/mapdef";
import { ORBITAL } from "./strategic";
import type { Tags } from "./tags";
import { FLAK } from "./weapons";
import { far, word } from "./words";

export interface StructSpec {
  name: string;
  hp: number;
  /** khối chắn đạn và chắn đường: rộng, sâu, cao */
  w: number;
  d: number;
  h: number;
  /** thấy quân địch quanh đây bao xa */
  sight: number;
  /** ai cũng biết nó ở đâu (có trên bản đồ) hay phải trinh sát mới thấy */
  known: boolean;
  /** quân bộ địch sẽ bắn phá khi tới gần; không thì để chiếm nguyên */
  raze: boolean;
  /** sập rồi thì mất hẳn */
  gone?: boolean;
  /** xây được: giá và số giây */
  cost?: number;
  time?: number;
  /** chỉ xây được trên đất của mình */
  home?: boolean;
  about: string;
  /** không ghi thì chỉ là Công trình */
  tags?: Tags;
}

/** Nhãn của công trình không khai riêng. */
export const STRUCT_TAGS: Tags = ["Công trình"];
export const STRUCTS: Record<StructKind, StructSpec> = {
  hq: { name: "Tòa Tư Lệnh", hp: 1400, w: 22, d: 15, h: 7, sight: 70, known: true, raze: false, about: "Cửa nhận viện trợ. Mất là thua." },
  port: { name: "Cảng", hp: 900, w: 20, d: 10, h: 6, sight: 60, known: true, raze: false, about: "Cửa nhận hàng đường biển, nơi sửa tàu." },
  airbase: { name: "Sân bay", hp: 800, w: 24, d: 11, h: 7, sight: 60, known: true, raze: false, about: "Máy bay cất cánh, nạp dầu ở đây. Cũng là cửa nhận hàng." },
  station: { name: "Ga", hp: 420, w: 6, d: 4, h: 3, sight: 45, known: true, raze: false, cost: 80, time: 30, home: true, about: "Cho tàu hỏa chạy qua, bốc dỡ hàng." },
  depot: { name: "Trạm tiếp tế", hp: 460, w: 14, d: 11, h: 6, sight: 45, known: true, raze: false, cost: 60, time: 24, home: true, about: "Giữ hàng, cho xe tải nuôi sư đoàn quanh đây." },
  fuel: { name: "Kho dầu", hp: 380, w: 15, d: 11, h: 5, sight: 40, known: true, raze: false, about: "Cháy thì mất dầu của cả vùng." },
  mine: { name: "Mỏ", hp: 460, w: 14, d: 11, h: 8, sight: 40, known: true, raze: false, about: "Cho thêm quân phí." },
  radar: { name: "Ra đa", hp: 260, w: 8, d: 7, h: 5, sight: 95, known: false, raze: true, cost: 50, time: 18, home: true, about: "Thấy máy bay từ xa. Tên lửa phòng không cần nó." },
  sam: { name: "Tên lửa phòng không", hp: 240, w: 7, d: 7, h: 3, sight: 45, known: false, raze: true, cost: 90, time: 24, home: true, about: `Bắn máy bay trong ${far(FLAK.sam.sam)}. Tắt ra đa là mù.`, tags: ["Công trình", "Phòng không"] },
  flak: { name: "Pháo phòng không", hp: 200, w: 6, d: 6, h: 2.4, sight: 50, known: false, raze: true, cost: 45, time: 16, home: true, about: "Che một vùng hẹp, bắn được cả tên lửa hành trình.", tags: ["Công trình", "Phòng không"] },
  tower: { name: "Lô cốt", hp: 520, w: 7, d: 7, h: 4.6, sight: 66, known: false, raze: true, cost: 70, time: 22, home: true, about: "Một khẩu pháo tăng trong bê tông." },
  coast: { name: "Pháo bờ", hp: 620, w: 11, d: 9, h: 5, sight: 110, known: false, raze: true, cost: 140, time: 40, home: true, about: "Hai nòng lớn, bắn tàu và bắn đường ven biển.", tags: ["Công trình", "Pháo binh"] },
  tech: { name: "Nhà Công Nghệ", hp: 620, w: 14, d: 10, h: 6, sight: 50, known: false, raze: true, gone: true, cost: 400, time: 60, home: true, about: "Vệ tinh, tên lửa chính xác, và một nửa đường tới nhiệt hạch." },
  energy: { name: "Nhà Năng Lượng", hp: 700, w: 16, d: 12, h: 8, sight: 50, known: false, raze: true, gone: true, cost: 400, time: 60, home: true, about: "Sửa chữa nhanh hơn, đỡ tốn dầu, và nửa còn lại của nhiệt hạch." },
  recon: { name: "Nhà Trinh Sát", hp: 360, w: 11, d: 9, h: 5, sight: 80, known: false, raze: true, cost: 200, time: 40, home: true, about: "Mở máy bay quét, đội trinh sát, lùng sục." },
  arsenal: { name: "Nhà Tác Đạn", hp: 420, w: 15, d: 9, h: 4, sight: 45, known: false, raze: true, cost: 200, time: 40, home: true, about: `Lắp Xe Tên lửa Quỹ đạo, tối đa ${word(ORBITAL.max)} xe. Tự nó không phóng.` },
  crane: { name: "Bến tàu", hp: 420, w: 7, d: 7, h: 9, sight: 30, known: true, raze: true, gone: true, about: "Nơi tàu hàng dỡ quân." },
  power: { name: "Nhà máy điện", hp: 700, w: 15, d: 10, h: 8, sight: 40, known: true, raze: false, gone: true, about: "Điện của cả thành phố." },
  hospital: { name: "Bệnh viện", hp: 600, w: 12, d: 9, h: 6, sight: 40, known: true, raze: false, gone: true, about: "Không ai có quyền bắn vào đây." },
  radio: { name: "Đài phát thanh", hp: 420, w: 6, d: 6, h: 8, sight: 40, known: true, raze: false, gone: true, about: "Tiếng nói của thành phố." },
  decoy: { name: "Nhà kho lạ", hp: 300, w: 13, d: 9, h: 5, sight: 0, known: false, raze: true, gone: true, about: "Chưa rõ bên trong có gì." }
};
/** Những thứ người chơi xây được, theo thứ tự hiện trên bảng. */
export const BUILDABLE: StructKind[] = ["depot", "station", "radar", "flak", "sam", "tower", "coast", "recon", "arsenal", "tech", "energy"];

// ==================== SÚNG CỦA CÔNG TRÌNH ====================
/** Pháo phòng không và tên lửa phòng không: FLAK ở weapons.ts. */
export const STRUCT_GUNS = {
  /** car, man: xác suất trúng xe, trúng lính. night: ban đêm nhân thêm. dmg: sát thương vào xe (luôn tính mặt trước). r, men: nổ vào lính */
  tower: { range: 68, reload: 4, car: 0.8, man: 0.5, night: 0.85, dmg: 24, r: 2.6, men: 60 },
  /** range: bắn quân trên bờ. sea: bắn tàu. wild: bắn lên bờ lệch bao nhiêu. Đạn bắn tàu: COAST_SHELL, đạn lên bờ: SHELL.naval, đều ở weapons.ts */
  coast: { range: 120, reload: 9, sea: 190, wild: 7 }
} as const;
/** Công trình thấy tàu từ bao xa. */
export const SEA_EYE: Partial<Record<StructKind, number>> = { coast: 210, radar: 230, port: 170, tower: 90 };
/** Quân đối phương tới gần chừng này thì thấy công trình. */
export const STRUCT_SEEN = 62;

// ==================== SỬA, NỔ, ĐỔI CHỦ, XÂY ====================
/** Tự sửa: yên calm giây (đã sập thì calmDown), mỗi giây hồi rate phần máu. energy: có Nhà Năng Lượng thì nhanh gấp. back: sập rồi, hồi quá chừng này phần máu thì chạy lại. */
export const STRUCT_FIX = { calm: 10, calmDown: 25, rate: 0.005, energy: 1.5, back: 0.35 } as const;
/** Kho dầu, Nhà Tác Đạn sập thì nổ: bán kính, sát thương với người, với xe. */
export const STORE_BLOW = { r: 16, men: 160, cars: 60 } as const;
/** Vừa đổi chủ: ngừng off giây, kho chỉ còn keep phần. */
export const STRUCT_TAKEN = { off: 25, keep: 0.5 } as const;
/**
 * Luật đất xây. foe: có địch trong vòng thì không đặt được. gap: cách công trình khác. rail: ga cách đường ray. shore: pháo bờ cách biển. halt: đang xây mà địch vào vòng này thì ngừng tay.
 * time: loại nào không ghi số giây thì lấy số này. link: ga, trạm mới tự nối vào mạng tiếp tế gần nhất trong vòng này.
 */
export const BUILD = { foe: 60, gap: 3, rail: 12, shore: 45, halt: 40, time: 30, link: 420 } as const;
