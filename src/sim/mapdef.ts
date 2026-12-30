/**
 * Bản đồ là DỮ LIỆU. Đơn vị: 1 = 10 m, nên bản đồ 12 x 8 km là 1200 x 800.
 * Người soạn bản đồ chỉ tả những thứ có ý nghĩa (sông, phố, đường, đồi chắn tầm nhìn); cây, nhà, gợn đất nhỏ thì máy tự sinh theo seed.
 */
export type Pt = [number, number];

/** thành phố, cảng, công trình tài nguyên, đất trống, căn cứ */
export type ProvinceKind = "city" | "port" | "res" | "wild" | "base";

export interface ProvinceDef {
  id: string;
  name: string;
  x: number;
  z: number;
  kind: ProvinceKind;
  /** ai giữ lúc đầu: 0 ta, 1 địch, -1 chưa ai */
  owner: 0 | 1 | -1;
  /** đất của nước nào (2 = Sorenna, 3 = nước trung lập); bỏ trống thì theo owner */
  nation?: number;
}

export interface TownDef {
  x: number;
  z: number;
  r: number;
  /** số nhà */
  n: number;
  /** nhà cao tầng ở giữa */
  big?: boolean;
}

export interface RiverDef {
  pts: Pt[];
  w: number;
  /** sông lớn: ranh giới tỉnh, qua bằng phà của công binh hoặc gần cầu. Không ghi thì là suối, lội được */
  big?: boolean;
}

export interface BridgeDef {
  id: string;
  name: string;
  x: number;
  z: number;
  /** cầu có đường ray */
  rail?: boolean;
  /** sức chịu; mặc định 100 (bốn quả bom trúng là sập) */
  hp?: number;
}

export type StructKind =
  | "hq" // Tòa Tư Lệnh / Tổng Hành Dinh: cửa nhận viện trợ
  | "port"
  | "airbase"
  | "station" // ga: cho tàu chạy
  | "depot" // trạm: giữ hàng
  | "fuel" // kho dầu
  | "mine" // công trình tài nguyên
  | "radar"
  | "sam" // tháp tên lửa phòng không
  | "flak" // pháo phòng không tầm gần
  | "tower" // tháp pháo
  | "coast" // pháo bờ
  | "tech" // Nhà Công Nghệ
  | "energy" // Nhà Nghiên Cứu Năng Lượng
  | "recon" // Nhà Trinh Sát
  | "arsenal" // Nhà Tác Đạn
  | "crane" // bến tàu của cảng
  | "power" // nhà máy điện
  | "hospital"
  | "radio"
  | "decoy"; // nhà mồi

export interface StructDef {
  id: string;
  kind: StructKind;
  name?: string;
  x: number;
  z: number;
  side: 0 | 1 | -1;
  nation?: number;
  hp?: number;
  /** quay mặt về đâu (độ); bỏ trống thì máy tự chọn */
  rot?: number;
}

/** Đường băng của một sân bay: chạy theo hướng đông tây, trước nhà chứa máy bay 22, dài 100; sát mép nam thì lật ra phía sau. */
export const STRIP_HALF = 50;
export function stripOf(h: number, s: { x: number; z: number }): { x: number; z: number; down: 1 | -1 } {
  const down = s.z + 32 < h ? 1 : -1;
  return { x: s.x, z: s.z + 22 * down, down };
}

/** Một đoạn của mạng tiếp tế, nối hai công trình (theo id). Đường đi lấy theo ray / đường bộ trên bản đồ. */
export interface LinkDef {
  a: string;
  b: string;
  by: "rail" | "road" | "sea";
  pts?: Pt[];
}

export interface MapDef {
  id: string;
  name: string;
  w: number;
  h: number;
  seed: number;
  /** đối xứng quay 180 độ quanh tâm (bản đồ trận tự do), để hai phe công bằng */
  sym?: boolean;
  sea?: Pt[][];
  islands?: [number, number, number][];
  rivers?: RiverDef[];
  /** gờ, đồi: x1, z1, x2, z2, cao, rộng */
  ridges?: [number, number, number, number, number, number][];
  /** núi: xe không qua được phần lõi */
  mountains?: [number, number, number, number, number, number][];
  forests?: [number, number, number][];
  /** số cụm rừng và số gờ đất sinh thêm */
  wildForest?: number;
  wildRidge?: number;
  swamps?: [number, number, number][];
  towns?: TownDef[];
  roads?: Pt[][];
  rails?: Pt[][];
  bridges?: BridgeDef[];
  provinces: ProvinceDef[];
  structs?: StructDef[];
  links?: LinkDef[];
  /** tên vùng chỉ để đọc trên bàn */
  labels?: { x: number; z: number; name: string; big?: boolean }[];
}
