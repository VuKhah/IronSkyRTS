/** CHIÊU THỨC: mỗi chiêu có một mặt xấu. Không trả bằng điện hay tiền, chỉ có thời gian nghỉ. Mọi con số là số tạm. */
import { EFFECTS } from "./effects";
import { long, pct } from "./words";

export type AbilityId = "repair" | "surge" | "emp" | "aid" | "justice";
export interface AbilitySpec {
  id: AbilityId;
  name: string;
  /** {time} trong lời là số giây ở cột time */
  about: string;
  bad: string;
  /** cần chỉ một chỗ trên bàn không */
  aim: boolean;
  /** bán kính vòng, kéo dài mấy giây, nghỉ mấy giây */
  r: number;
  time: number;
  rest: number;
  need: "" | "energy" | "tech";
}
// Số riêng của từng chiêu. Vòng, thời gian, nghỉ: bảng ABILITIES ở dưới. Chính nghĩa mạnh thêm bao nhiêu: effects.ts (justice).
/** rate: sửa mỗi giây phần máu. again: một công trình đã được sửa thì bấy nhiêu giây sau mới được đợt sửa khác chữa tiếp. pause: hết giờ rồi, chỗ khác còn nghỉ sửa mấy giây. */
export const REPAIR = { rate: 0.02, again: 60, pause: 30 } as const;
/** Nhịp bắn nhân on khi đang dốc, rồi nhân off trong after giây. */
export const SURGE = { on: 1.5, off: 0.6, after: 30 } as const;
/** Nhận ngay money quân phí; từ đó tới hết giờ viện trợ còn keep phần. */
export const AID = { money: 250, keep: 0.75 } as const;
/** Mỗi giây dự trữ của mọi sư đoàn tự đầy thêm chừng này, mỗi thứ. */
export const JUSTICE_FILL = 0.1;

export const ABILITIES: Record<AbilityId, AbilitySpec> = {
  repair: { id: "repair", name: "Sửa chữa khẩn cấp", about: `Mọi công trình, cầu, ray trong vòng được sửa ${pct(REPAIR.rate)} mỗi giây, trong {time}.`, bad: `${long(REPAIR.pause)} sau đó ray, cầu, ga ở nơi khác không ai sửa.`, aim: true, r: 40, time: 20, rest: 75, need: "" },
  surge: { id: "surge", name: "Tăng lực phòng tuyến", about: `Lô cốt, pháo bờ, phòng không trong vòng bắn nhanh thêm ${pct(SURGE.on - 1)} trong {time}.`, bad: `Hết giờ thì chúng bắn chậm trong ${long(SURGE.after)}.`, aim: true, r: 90, time: 30, rest: 120, need: "energy" },
  emp: { id: "emp", name: "Xung điện từ", about: "Tắt mọi ra đa và phòng thủ cố định trong vòng, {time}.", bad: "Tắt cả của ta.", aim: true, r: 80, time: 20, rest: 150, need: "energy" },
  aid: { id: "aid", name: "Xin viện trợ gấp", about: `Nhận ngay ${AID.money} quân phí.`, bad: `Viện trợ giảm ${pct(1 - AID.keep)} trong {time}.`, aim: false, r: 0, time: 240, rest: 300, need: "" },
  justice: { id: "justice", name: "Chính nghĩa", about: `Khi địch là Độc tài: toàn quân mạnh thêm ${pct(EFFECTS.justice.atk)}, nhanh thêm ${pct(EFFECTS.justice.pace)} trong {time}, dự trữ tự đầy lại.`, bad: "Mỗi ván chỉ một lần.", aim: false, r: 0, time: 40, rest: 9999, need: "" }
};
for (const A of Object.values(ABILITIES)) {
  A.about = A.about.replace("{time}", long(A.time));
  A.bad = A.bad.replace("{time}", long(A.time));
}
