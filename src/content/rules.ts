/**
 * LUẬT VÁN CHƠI: chiếm đất, điểm, thắng thua, suất quân, danh tiếng, nước nhỏ. Mọi con số là số tạm.
 * Dài: 1 là 10 m. Thời gian: giây. Tiền và tiếp tế: economy.ts.
 */
import { part } from "./words";

// ---------- chiếm đất ----------
/** Đất trống cần 1 tiểu đoàn, đất có chủ cần NEED_ENEMY; đứng đủ TAKE_TIME giây. Căn cứ thì cần có bộ binh và BASE_TIME giây, đang cháy vì nhiệt hạch thì BASE_TIME_BURNT. */
export const TAKE_TIME = 20;
export const BASE_TIME = 30;
export const BASE_TIME_BURNT = 15;
export const NEED_FREE = 1;
export const NEED_ENEMY = 3;
/** Vòng chiếm đóng quanh trung tâm vùng: thành phố và cảng, các vùng khác. */
export const PROV_R = { big: 26, small: 20 } as const;
/** Tiểu đoàn được tính là đang chiếm khi còn hơn alive phần quân. */
export const TAKE_ALIVE = 0.25;
/** Giữa tiểu đoàn phải cách điểm chiếm không quá vòng chiếm cộng reach, và ít nhất 1/share số quân đứng trong vòng. */
export const TAKE_STAND = { reach: 26, share: 3 } as const;
/** Xem một thành phố đã đổ nát tới đâu thì đếm nhà trong vòng này. */
export const RUIN_R = 48;

/** Sư đoàn còn dưới chừng này phần quân thì không nhận lệnh tấn công. */
export const ATTACK_MIN = 0.4;

// ---------- điểm và thắng thua ----------
export const PROV_VALUE = { city: 4, port: 4, res: 2, wild: 1, base: 1 } as const;
/** Giữ top / of số điểm thì bắt đầu đếm. */
export const LEAD_SHARE = { top: 2, of: 3 } as const;
export const LEAD_NAME = part(LEAD_SHARE.top, LEAD_SHARE.of);
/** Giữ đủ số điểm (hoặc mọi cảng) bao lâu thì thắng. */
export const LEAD_TIME = 60;
export const PORT_TIME = 45;
/** Hết giờ thì tính theo điểm. */
export const MATCH_TIME = 35 * 60;

// ---------- suất quân, lập quân, vỡ trận ----------
/** Mỗi phe tối đa mấy suất quân (sư đoàn, không đoàn, hạm đội). */
export const SLOTS = 8;
/** Lập một sư đoàn mất mấy giây. */
export const RAISE_TIME = 45;
/** Biệt đội: nhiều nhất mấy tiểu đoàn; sư đoàn chính phải còn mấy tiểu đoàn; mỗi sư đoàn tách được mấy biệt đội; về gần mẹ trong vòng này mới nhập lại được. */
export const DETACH = { bns: 3, left: 3, max: 2, merge: 90 } as const;
/** Vừa trúng đạn trong mấy giây thì chưa thay tướng được. */
export const SWAP_CALM = 20;
/** Sư đoàn, biệt đội còn dưới mấy phần sức mạnh, và dưới mấy phần quân số, thì vỡ trận. */
export const BREAK = { division: 0.3, detached: 0.2, men: 0.34 } as const;
/** Phe kia được thưởng khi đánh vỡ một sư đoàn đủ quân (ít quân hơn thì thưởng theo tỉ lệ), khi diệt một toán đặc công. */
export const PRIZE = { division: 300, raid: 40 } as const;
/** Quân sống sót của sư đoàn vỡ trận về làm quân bù: mấy phần xe, mấy phần lính. */
export const SURVIVE = { cars: 0.6, men: 0.8 } as const;

// ---------- danh tiếng ----------
/** Dưới 0: không thể tha thứ; dưới tyrant: độc tài; dưới bad: kẻ ác. */
export const REP = {
  tyrant: 20, bad: 40,
  /** chiếm một vùng lần đầu; không vi phạm gì thì cứ mấy giây nhích một điểm, tới mức */
  take: 2, calmEvery: 90, calmTo: 60,
  /** pháo dập thành phố; tấn công nước đứng ngoài thì tụt còn nhiều nhất */
  bombard: 8, betray: 30
} as const;
/** Tờ trình bắn phá thành phố: pháo rải trong vòng bao nhiêu, mấy quả. */
export const BOMBARD = { r: 18, shells: 24 } as const;
/** aid: nhân với quân phí mỗi phút. */
export const REP_BANDS = [
  { from: 80, name: "Đồng minh", aid: 1.15 },
  { from: 60, name: "Phát triển", aid: 1.07 },
  { from: REP.bad, name: "Trung lập", aid: 1 },
  { from: REP.tyrant, name: "Kẻ ác", aid: 0.78 },
  { from: 0, name: "Độc tài", aid: 0.45 },
  { from: -99, name: "Không thể tha thứ", aid: 0 }
] as const;
/** Độc tài thì hàng tiếp tế từ ngoài tới chỉ còn mấy phần. */
export const TYRANT_SUPPLY = 0.6;

// ---------- nước nhỏ ----------
export type Treaty = "pact" | "transit" | "defence";
/** need: cần thiện cảm bao nhiêu (0..100) thì họ ký. */
export const TREATIES: Record<Treaty, { name: string; about: string; need: number }> = {
  pact: { name: "Không xâm phạm", about: "Hai bên không bắn nhau.", need: 40 },
  transit: { name: "Quá cảnh", about: "Quân ta đi qua đất họ, dùng đường và cảng của họ.", need: 60 },
  defence: { name: "Phòng thủ chung", about: "Quân họ đánh cùng ta.", need: 80 }
};
/** Viện trợ mua thiện cảm: giá lần đầu, mỗi lần sau đắt thêm mấy phần, được mấy điểm. */
export const GIFT = { cost: 60, more: 0.6, mood: 8 } as const;
/** Yêu cầu của họ: lần đầu lúc nào, mấy giây một lần, cho mấy giây để làm, xin bao nhiêu tiền; thiện cảm được hay mất. near: quân ta đứng trong vòng này thì họ xin rời đi. */
export const ASK = { first: 60, every: 180, wait: 90, money: 80, gainMoney: 12, gainLeave: 10, refuse: 4, missed: 6, near: 60 } as const;
// ---------- kịch bản ----------
/** Câu hỏi của kịch bản chờ trả lời mấy giây, khi màn không nói khác. */
export const QUESTION_TIME = 60;
