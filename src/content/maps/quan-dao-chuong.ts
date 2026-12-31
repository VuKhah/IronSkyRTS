import type { MapDef } from "../../sim/mapdef";

/** Màn 7. Ba luồng qua quần đảo: bắc ngắn mà hẹp, giữa nhiều đảo, nam dài và trống. Tàu dầu đi từ mép tây sang bến đông. */
export const QUAN_DAO_CHUONG: MapDef = {
  id: "quan-dao-chuong",
  name: "Quần đảo Chuông",
  w: 1120,
  h: 640,
  seed: 77,
  sea: [[[60, -20], [1040, -20], [1026, 120], [1044, 250], [1012, 330], [1040, 420], [1030, 660], [60, 660], [44, 420], [70, 300], [48, 140]]],
  islands: [
    [300, 60, 46], [420, 176, 40], [560, 60, 52], [600, 196, 40], [760, 80, 44], [800, 210, 34], [900, 120, 26],
    [330, 300, 36], [460, 330, 30], [560, 300, 26], [690, 330, 36], [820, 340, 28], [400, 420, 26], [600, 430, 34], [760, 440, 24],
    [500, 620, 30], [900, 600, 26]
  ],
  wildForest: 0,
  wildRidge: 0,
  forests: [[560, 60, 20], [300, 60, 18], [690, 330, 16]],
  towns: [{ x: 1076, z: 316, r: 22, n: 14 }, { x: 24, z: 300, r: 14, n: 7 }],
  roads: [[[1060, 316], [1112, 320]]],
  provinces: [
    { id: "tay", name: "Bến Tây", x: 28, z: 290, kind: "base", owner: 0 },
    { id: "dong", name: "Bến Đông", x: 1072, z: 300, kind: "port", owner: 0 },
    { id: "c1", name: "Chuông Cả", x: 560, z: 60, kind: "wild", owner: -1 },
    { id: "c2", name: "Chuông Nhỏ", x: 690, z: 330, kind: "wild", owner: -1 }
  ],
  structs: [
    { id: "hq", kind: "hq", name: "Sở chỉ huy Bến Tây", x: 24, z: 246, side: 0 },
    { id: "cang-tay", kind: "port", name: "Bến Tây", x: 46, z: 312, side: 0 },
    { id: "cang-dong", kind: "port", name: "Bến Đông", x: 1040, z: 320, side: 0 },
    { id: "bay", kind: "airbase", name: "Sân bay Bến Đông", x: 1066, z: 370, side: 0 },
    { id: "sam", kind: "sam", x: 1070, z: 270, side: 0 }
  ],
  labels: [{ x: 500, z: 122, name: "Luồng Bắc" }, { x: 530, z: 372, name: "Luồng Giữa" }, { x: 620, z: 540, name: "Luồng Nam" }]
};
