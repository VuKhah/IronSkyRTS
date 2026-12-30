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
