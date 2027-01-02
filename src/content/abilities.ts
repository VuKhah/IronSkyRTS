/** CHIÊU THỨC: mỗi chiêu có một mặt xấu. Không trả bằng điện hay tiền, chỉ có thời gian nghỉ. */
export type AbilityId = "repair" | "surge" | "emp" | "aid" | "justice";
export interface AbilitySpec {
  id: AbilityId;
  name: string;
  about: string;
  bad: string;
  /** cần chỉ một chỗ trên bàn không */
  aim: boolean;
  r: number;
  time: number;
  rest: number;
  need: "" | "energy" | "tech";
}
export const ABILITIES: Record<AbilityId, AbilitySpec> = {
  repair: { id: "repair", name: "Sửa chữa khẩn cấp", about: "Mọi công trình, cầu, ray trong vòng được sửa 2% mỗi giây, trong 20 giây.", bad: "30 giây sau đó ray, cầu, ga ở nơi khác không ai sửa.", aim: true, r: 40, time: 20, rest: 75, need: "" },
  surge: { id: "surge", name: "Tăng lực phòng tuyến", about: "Lô cốt, pháo bờ, phòng không trong vòng bắn nhanh thêm một nửa trong 30 giây.", bad: "Hết giờ thì chúng bắn chậm trong 30 giây.", aim: true, r: 90, time: 30, rest: 120, need: "energy" },
  emp: { id: "emp", name: "Xung điện từ", about: "Tắt mọi ra đa và phòng thủ cố định trong vòng, 20 giây.", bad: "Tắt cả của ta.", aim: true, r: 80, time: 20, rest: 150, need: "energy" },
  aid: { id: "aid", name: "Xin viện trợ gấp", about: "Nhận ngay 250 quân phí.", bad: "Viện trợ giảm một phần tư trong 4 phút.", aim: false, r: 0, time: 240, rest: 300, need: "" },
  justice: { id: "justice", name: "Chính nghĩa", about: "Khi địch là Độc tài: toàn quân mạnh và nhanh thêm 15% trong 40 giây, dự trữ tự đầy lại.", bad: "Mỗi ván chỉ một lần.", aim: false, r: 0, time: 40, rest: 9999, need: "" }
};

/** Riêng từng chiêu (vòng, thời gian, nghỉ: bảng trên; Chính nghĩa mạnh thêm bao nhiêu: effects.ts). */
/** rate: sửa mỗi giây phần máu. again: một công trình đã được sửa thì bấy nhiêu giây sau mới được đợt sửa khác chữa tiếp. pause: hết giờ rồi, chỗ khác còn nghỉ sửa mấy giây. */
export const REPAIR = { rate: 0.02, again: 60, pause: 30 } as const;
/** Nhịp bắn nhân on khi đang dốc, rồi nhân off trong after giây. */
export const SURGE = { on: 1.5, off: 0.6, after: 30 } as const;
/** Nhận ngay money quân phí; từ đó tới hết giờ viện trợ còn keep phần. */
export const AID = { money: 250, keep: 0.75 } as const;
/** Mỗi giây dự trữ của mọi sư đoàn tự đầy thêm chừng này, mỗi thứ. */
export const JUSTICE_FILL = 0.1;
