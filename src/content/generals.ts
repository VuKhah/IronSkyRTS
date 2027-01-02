/**
 * 14 TƯỚNG và tướng cân bằng. Số và nếp đánh theo thiet-ke/13_tuong.md.
 * like: độ ưa từng cách đánh. risk: chịu mất bao nhiêu phần quân mới ngừng tấn công. chase: có đuổi theo địch đang lùi không.
 */
export type PlanKind = "dagger" | "pincer" | "grind" | "lure" | "front" | "street";
export type Skill = "armor" | "infantry" | "arty" | "aa" | "ship" | "sub" | "air" | "ground" | "supply" | "grit" | "landing" | "winter";
export type Style = "thrust" | "encircle" | "grind" | "lure" | "street" | "umbrella" | "pillar" | "supply" | "bridgehead" | "fleet" | "ambush" | "airguard" | "clear" | "blizzard" | "none";
export type Counter = "charge" | "flank" | "shell" | "ambush";

export interface GeneralSpec {
  id: string;
  name: string;
  branch: "land" | "sea" | "air";
  good?: Skill;
  bad?: Skill;
  style: Style;
  styleName: string;
  about: string;
  like: Record<PlanKind, number>;
  risk: number;
  chase: number;
  counter: Counter;
  color: string;
  /** không quân: chấp nhận mất bao nhiêu phần, giữ bao nhiêu phần trực chiến */
  airLoss?: number;
  airKeep?: number;
}

/** Giá gọi một tướng về chỉ huy (lập sư đoàn hoặc đổi tướng), và giá sĩ quan trực. */
export const GENERAL_COST = { named: 90, duty: 30 } as const;
/**
 * Khi nào tính là tướng đang đánh đúng nếp, sai nếp (được hay mất gì: effects.ts).
 * idle: Thọc sâu đứng yên quá mấy giây trước mặt địch thì sai. guns: Nghiền cần pháo vừa bắn trong mấy giây. ally: Che ô cần bạn đứng trong vòng. works: Trụ cần công sự trong vòng. landed: Đầu cầu phải nối được tuyến trong mấy giây.
 */
export const STYLE = { idle: 60, guns: 18, ally: 130, works: 60, landed: 90 } as const;
/** Vây: đếm xem địch bị đánh từ mấy hướng. Quân ta trong vòng r, vừa giao chiến trong hot giây hoặc vừa bắn trong shot giây; hai hướng lệch nhau hơn angle (1,05 là 60 độ) mới tính riêng. */
export const SURROUND = { r: 130, angle: 1.05, hot: 6, shot: 5 } as const;
/**
 * Tướng tự gọi pháo. rest: bắn xong nghỉ mấy giây (tướng Nghiền: grind). stop: gọi hụt thì mấy giây sau gọi lại. test: chờ quả bắn thử nhiều nhất mấy giây. one, many: bắn hiệu lực mấy quả vào mục tiêu lẻ, mục tiêu dồn cục; r: rải trong vòng.
 * rocket: xe oanh tạc nghỉ mấy giây, rocketR rải trong vòng, crowd: địch phải dồn cục tới mức này mới đáng phóng.
 * back: thấy pháo địch bắn thì phản pháo, rest giây mới lại làm, shells quả trong vòng r; arty, rocket: xác suất nhận ra mỗi lần xét.
 * sky: phòng không địch quá dày thì phi đội nhờ pháo trong vòng reach dập giùm; rest giây mới lại nhờ, pháo đó chưa bắn việc khác trong hold giây.
 */
export const GUN_CALL = { rest: 15, grind: 9, stop: 6, test: 15, one: 3, many: 6, r: 5, rocket: 20, rocketR: 12.5, crowd: 2.6, back: { rest: 20, shells: 4, r: 6, arty: 0.22, rocket: 0.45 }, sky: { rest: 30, hold: 14, reach: 270, shells: 4, r: 6 } } as const;
/**
 * Hai sư đoàn cùng đánh một nơi: sư đoàn không có tăng dừng cách mục tiêu at mét, chờ sư đoàn có tăng lên ngang rồi bám theo vào.
 * gap: giữa khối xe tăng phải vượt qua tiểu đoàn bộ binh đi đầu thêm mấy mét. 0 là đủ: lúc đó xe đầu đã ở trước xa rồi; để lớn thì xe tăng vào một mình.
 * near: tăng đã vào trong vòng này thì thôi chờ. wait: chờ nhiều nhất mấy giây mỗi lệnh.
 */
export const JOIN = { at: 170, gap: 0, near: 98, wait: 90 } as const;
/** Chữ ghi trên tờ trình và trên bàn: quân ta mạnh gấp sure lần thì "Chắc", gấp even lần thì "Ngang ngửa", ít hơn là "Liều". */
export const ODDS = { sure: 2, even: 1.15 } as const;

/** Sở trường, sở đoản của tướng tính ra mấy lần: súng máy bay đối không, độ tản đạn pháo tàu (càng nhỏ càng chụm). Quân bộ: effects.ts (good, bad). */
export const TALENT = { airGood: 1.15, airBad: 0.85, shipSpread: 0.86 } as const;

const like = (dagger: number, pincer: number, grind: number, lure: number, front: number, street = 0.5): Record<PlanKind, number> => ({ dagger, pincer, grind, lure, front, street });

export const GENERALS: Record<string, GeneralSpec> = {
  Sledgehammer: { id: "Sledgehammer", name: "Sledgehammer", branch: "land", good: "armor", bad: "aa", style: "thrust", styleName: "Thọc sâu", about: "Dồn hết xe tăng vào một chỗ, đâm thẳng, không dừng.", like: like(1.75, 0.7, 0.7, 0.3, 0.8), risk: 0.62, chase: 1, counter: "charge", color: "#d9832b" },
  Pincer: { id: "Pincer", name: "Pincer", branch: "land", good: "armor", bad: "arty", style: "encircle", styleName: "Vây", about: "Một cánh ghìm trước mặt, một cánh lặng lẽ vòng ra sườn.", like: like(0.6, 1.8, 0.7, 0.7, 0.7), risk: 0.5, chase: 0.8, counter: "flank", color: "#7f9f4a" },
  Grinder: { id: "Grinder", name: "Grinder", branch: "land", good: "arty", bad: "infantry", style: "grind", styleName: "Nghiền", about: "Pháo cày trước từng lớp, quân đi theo sau màn đạn.", like: like(0.4, 0.6, 1.9, 0.4, 0.8, 0.3), risk: 0.45, chase: 0.2, counter: "shell", color: "#8d7f77" },
  "Old Fox": { id: "Old Fox", name: "Old Fox", branch: "land", good: "infantry", bad: "aa", style: "lure", styleName: "Nhử", about: "Đánh rồi giả thua, kéo địch vào ổ phục kích.", like: like(0.3, 1, 0.6, 2.1, 0.6, 0.8), risk: 0.4, chase: 0.1, counter: "ambush", color: "#b5643c" },
  "Alley Cat": { id: "Alley Cat", name: "Alley Cat", branch: "land", good: "infantry", bad: "armor", style: "street", styleName: "Bám phố", about: "Lấn từng căn nhà, không cần pháo, không phá phố.", like: like(0.35, 0.9, 0.4, 0.8, 0.8, 1.9), risk: 0.48, chase: 0.3, counter: "ambush", color: "#8a7aa8" },
  Canopy: { id: "Canopy", name: "Canopy", branch: "land", good: "aa", bad: "arty", style: "umbrella", styleName: "Che ô", about: "Không để ai bị ném bom khi có mình đứng cạnh.", like: like(0.6, 0.9, 0.6, 0.6, 1.4), risk: 0.42, chase: 0.3, counter: "flank", color: "#5aa0a8" },
  Bulwark: { id: "Bulwark", name: "Bulwark", branch: "land", good: "grit", bad: "armor", style: "pillar", styleName: "Trụ", about: "Giữ thế đất cao, luôn để một mũi dự bị.", like: like(0.3, 0.7, 1.1, 0.6, 1.5), risk: 0.38, chase: 0, counter: "flank", color: "#5d7fa3" },
  Quartermaster: { id: "Quartermaster", name: "Quartermaster", branch: "land", good: "supply", bad: "infantry", style: "supply", styleName: "Trường kỳ", about: "Tính từng thùng dầu. Quân mình no, quân địch đói.", like: like(0.5, 1, 1.2, 0.6, 1.2), risk: 0.4, chase: 0.3, counter: "shell", color: "#a08a5a" },
  Beachhead: { id: "Beachhead", name: "Beachhead", branch: "land", good: "landing", bad: "armor", style: "bridgehead", styleName: "Đầu cầu", about: "Xuống sau lưng địch, bám bằng được một góc bờ.", like: like(1.2, 1.2, 0.5, 0.6, 1, 1), risk: 0.55, chase: 0.6, counter: "charge", color: "#4f93b8" },
  Whiteout: { id: "Whiteout", name: "Whiteout", branch: "land", good: "winter", bad: "arty", style: "blizzard", styleName: "Bão tuyết", about: "Chờ tuyết xuống rồi mới đánh.", like: like(0.9, 1.4, 0.5, 0.9, 1), risk: 0.5, chase: 0.6, counter: "flank", color: "#a9bcc6" },
  Broadside: { id: "Broadside", name: "Broadside", branch: "sea", good: "ship", bad: "sub", style: "fleet", styleName: "Kết đoàn", about: "Ba tàu một mục tiêu, đạn rơi cùng lúc.", like: like(1, 1, 1, 1, 1), risk: 0.5, chase: 0.6, counter: "charge", color: "#4d7ea8" },
  Fathom: { id: "Fathom", name: "Fathom", branch: "sea", good: "sub", bad: "ship", style: "ambush", styleName: "Phục kích", about: "Nằm im dưới nước, chờ con mồi tự tới.", like: like(1, 1, 1, 1, 1), risk: 0.4, chase: 0.3, counter: "ambush", color: "#3d6b78" },
  Kestrel: { id: "Kestrel", name: "Kestrel", branch: "air", good: "air", bad: "ground", style: "airguard", styleName: "Giữ trời", about: "Trời chưa sạch thì chưa ai được ném bom.", like: like(1, 1, 1, 1, 1), risk: 0.15, chase: 0.5, counter: "flank", color: "#7fa8d0", airLoss: 0.15, airKeep: 0.4 },
  Thunderclap: { id: "Thunderclap", name: "Thunderclap", branch: "air", good: "ground", bad: "air", style: "clear", styleName: "Dọn đường", about: "Dập phòng không trước, rồi dồn cả đội vào một chỗ.", like: like(1, 1, 1, 1, 1), risk: 0.35, chase: 0.5, counter: "charge", color: "#c2a044", airLoss: 0.35, airKeep: 0.15 },
  "Duty Officer": { id: "Duty Officer", name: "Duty Officer", branch: "land", style: "none", styleName: "Cân bằng", about: "Làm đúng sách. Không giỏi, không kém.", like: like(1, 1, 1, 0.6, 1.1, 0.7), risk: 0.45, chase: 0.4, counter: "flank", color: "#8b9296", airLoss: 0.25, airKeep: 0.3 }
};

export const PLAN_NAME: Record<PlanKind | "hold" | "ambush" | "regroup" | "march" | "stand" | "wait" | "join", string> = {
  dagger: "Mũi dùi",
  pincer: "Gọng kìm",
  grind: "Nghiền",
  lure: "Nhử vào bẫy",
  front: "Ghìm rồi tiến",
  street: "Lấn từng phố",
  hold: "Giữ đất",
  stand: "Tử thủ",
  ambush: "Phục kích",
  regroup: "Dừng, gom quân",
  march: "Hành quân",
  wait: "Chờ trời tối",
  join: "Chờ xe tăng"
};
export const PLAN_HOW: Record<PlanKind, string> = {
  dagger: "dồn xe tăng đâm thẳng",
  pincer: "một cánh ghìm, một cánh vòng sườn",
  grind: "pháo cày trước, quân theo sau",
  lure: "giả thua, kéo địch vào bẫy",
  front: "một nửa bắn che, một nửa tiến",
  street: "bộ binh lấn từng căn, không dùng pháo"
};
