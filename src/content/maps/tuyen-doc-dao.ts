import type { MapDef } from "../../sim/mapdef";

/** Màn 2. Hai thị trấn ở bờ đông, sau lưng là sông Trầm. Mọi thứ quân ta ăn và bắn đều đi qua một cây cầu ray; cây cầu gỗ phía nam chỉ đủ cho xe tải. */
export const TUYEN_DOC_DAO: MapDef = {
  id: "tuyen-doc-dao",
  name: "Bờ đông sông Trầm",
  w: 800,
  h: 528,
  seed: 22,
  rivers: [
    { pts: [[318, 0], [300, 80], [286, 160], [296, 250], [312, 340], [300, 430], [286, 528]], w: 13, big: true },
    { pts: [[800, 60], [724, 104], [648, 188], [604, 262], [612, 340], [656, 430], [690, 528]], w: 4 }
  ],
  bridges: [
    { id: "chinh", name: "Cầu Trầm", x: 297, z: 254, rail: true },
    { id: "go", name: "Cầu Gỗ", x: 302, z: 418 }
  ],
  ridges: [[566, 104, 598, 186, 7, 12], [590, 356, 604, 432, 6, 12], [640, 88, 706, 128, 9, 16], [706, 376, 736, 430, 6, 13], [430, 326, 474, 334, 4, 10], [176, 176, 222, 206, 5, 12], [100, 80, 160, 60, 7, 14]],
  mountains: [[36, 470, 84, 506, 13, 14]],
  forests: [[356, 58, 30], [340, 112, 22], [388, 124, 20], [430, 52, 22], [366, 190, 14], [360, 478, 26], [402, 500, 22], [336, 486, 18], [452, 474, 22], [600, 54, 24], [622, 214, 16], [596, 326, 18], [644, 452, 24], [590, 486, 18], [744, 56, 26], [744, 356, 22], [176, 116, 30], [120, 420, 30], [206, 462, 24], [58, 130, 20], [232, 56, 20], [226, 330, 14]],
  wildForest: 9,
  wildRidge: 6,
  swamps: [[600, 250, 14], [606, 304, 12], [344, 332, 12], [328, 160, 10]],
  towns: [
    { x: 532, z: 150, r: 33, n: 27 },
    { x: 546, z: 398, r: 33, n: 25 },
    { x: 100, z: 296, r: 24, n: 13 },
    { x: 404, z: 284, r: 14, n: 7 },
    { x: 762, z: 270, r: 16, n: 7 }
  ],
  roads: [
    [[20, 284], [96, 282], [180, 302], [240, 380], [272, 416], [302, 418], [332, 420], [420, 418], [500, 406], [542, 392]],
    [[532, 158], [562, 220], [566, 300], [542, 392]],
    [[542, 392], [622, 374], [700, 330], [790, 290]],
    [[532, 158], [602, 142], [680, 152], [790, 174]],
    [[392, 270], [470, 270], [564, 262], [650, 264], [790, 268]]
  ],
  rails: [
    [[20, 270], [96, 268], [180, 262], [258, 256], [297, 254], [336, 252], [392, 260], [440, 246], [488, 204], [526, 166]],
    [[392, 260], [440, 292], [492, 346], [536, 384]]
  ],
  provinces: [
    { id: "ga", name: "Ga Đầu Mối", x: 98, z: 276, kind: "base", owner: 0 },
    { id: "dong", name: "Bờ Đông", x: 396, z: 264, kind: "wild", owner: 0 },
    { id: "go", name: "Bến Gỗ", x: 352, z: 424, kind: "wild", owner: 0 },
    { id: "bac", name: "Bắc Hà", x: 530, z: 154, kind: "city", owner: 0 },
    { id: "nam", name: "Nam Lâm", x: 542, z: 394, kind: "city", owner: 0 },
    { id: "khoi", name: "Đồi Khói", x: 672, z: 116, kind: "wild", owner: 1 },
    { id: "bun", name: "Ngã ba Bùn", x: 668, z: 268, kind: "wild", owner: 1 },
    { id: "tre", name: "Rừng Tre", x: 690, z: 420, kind: "wild", owner: 1 },
    { id: "do", name: "Trại Đỏ", x: 766, z: 268, kind: "res", owner: 1 }
  ],
  structs: [
    { id: "hq", kind: "hq", name: "Sở chỉ huy bờ tây", x: 72, z: 236, side: 0 },
    { id: "ga1", kind: "station", name: "Ga Đầu Mối", x: 116, z: 256, side: 0 },
    { id: "ga2", kind: "station", name: "Ga Bờ Đông", x: 392, z: 246, side: 0 },
    { id: "tram-bac", kind: "depot", name: "Trạm Bắc Hà", x: 498, z: 176, side: 0 },
    { id: "tram-nam", kind: "depot", name: "Trạm Nam Lâm", x: 510, z: 380, side: 0 },
    { id: "pk-cau", kind: "flak", x: 344, z: 232, side: 0 },
    { id: "tram-bun", kind: "depot", name: "Trạm Ngã ba Bùn", x: 692, z: 288, side: 1 },
    { id: "lo-cot", kind: "tower", x: 646, z: 130, side: 1 },
    { id: "ra-da", kind: "radar", x: 738, z: 232, side: 1 }
  ],
  links: [
    { a: "hq", b: "ga1", by: "road" },
    { a: "ga1", b: "ga2", by: "rail" },
    { a: "ga2", b: "tram-bac", by: "rail" },
    { a: "ga2", b: "tram-nam", by: "rail" },
    { a: "ga1", b: "tram-nam", by: "road", pts: [[118, 288], [180, 302], [240, 380], [272, 416], [302, 418], [332, 420], [420, 418], [500, 406], [510, 394]] }
  ],
  labels: [{ x: 262, z: 120, name: "Sông Trầm", big: true }]
};
