import type { MapDef } from "../../sim/mapdef";

/** Màn 1. Cảng Sa: bờ biển phía đông và nam. Hai đường vào cảng: ven biển (ngắn, dưới pháo bờ) và qua Đồi Sương (dài, có rừng che). */
export const CANG_SA: MapDef = {
  id: "cang-sa",
  name: "Cảng Sa",
  w: 640,
  h: 448,
  seed: 11,
  sea: [[[40, 448], [120, 432], [200, 418], [290, 414], [372, 402], [440, 378], [492, 342], [528, 300], [548, 250], [556, 190], [572, 120], [592, 50], [600, 0], [640, 0], [640, 448]]],
  rivers: [{ pts: [[250, 0], [258, 60], [244, 120], [262, 180], [250, 250], [268, 320], [262, 372], [270, 420]], w: 4.5 }],
  ridges: [[292, 120, 356, 84, 9, 15], [330, 158, 392, 140, 7.5, 13], [300, 178, 318, 206, 5, 11], [416, 196, 440, 176, 4.5, 10], [150, 130, 190, 112, 5, 12], [400, 300, 424, 282, 4, 9]],
  mountains: [[210, 34, 236, 58, 15, 11], [470, 30, 506, 22, 13, 12]],
  forests: [[180, 176, 24], [206, 156, 20], [300, 142, 26], [334, 118, 24], [360, 172, 22], [392, 108, 20], [420, 146, 20], [318, 214, 18], [146, 236, 18], [352, 246, 16], [110, 96, 24], [442, 96, 18], [226, 262, 14], [330, 330, 14], [180, 330, 12], [60, 150, 18]],
  wildForest: 10,
  wildRidge: 7,
  swamps: [[232, 366, 14], [290, 384, 12]],
  towns: [
    { x: 494, z: 232, r: 38, n: 34, big: true },
    { x: 196, z: 366, r: 20, n: 12 },
    { x: 78, z: 292, r: 20, n: 11 },
    { x: 366, z: 288, r: 15, n: 8 },
    { x: 404, z: 58, r: 14, n: 6 }
  ],
  roads: [
    [[20, 300], [78, 304], [136, 328], [196, 352], [264, 372], [330, 364], [392, 352], [446, 322], [484, 276], [500, 236]],
    [[78, 304], [96, 246], [136, 196], [190, 200], [246, 172], [300, 168], [352, 150], [398, 164], [442, 196], [478, 216], [500, 236]],
    [[300, 168], [336, 60], [404, 64], [452, 116], [486, 176], [500, 236]],
    [[190, 200], [228, 250], [300, 272], [366, 280], [430, 262], [484, 246]]
  ],
  rails: [[[20, 282], [78, 278], [140, 300], [196, 336]]],
  provinces: [
    { id: "trai", name: "Trại Vọng", x: 78, z: 292, kind: "base", owner: 0 },
    { id: "muoi", name: "Làng Muối", x: 196, z: 362, kind: "city", owner: 0 },
    { id: "rung", name: "Rừng Thưa", x: 150, z: 196, kind: "wild", owner: -1 },
    { id: "doi", name: "Đồi Sương", x: 330, z: 150, kind: "wild", owner: 1 },
    { id: "cat", name: "Ngã ba Cát", x: 366, z: 284, kind: "wild", owner: 1 },
    { id: "mo", name: "Mỏ Đá Bắc", x: 404, z: 62, kind: "res", owner: 1 },
    { id: "cang", name: "Cảng Sa", x: 500, z: 236, kind: "port", owner: 1 }
  ],
  structs: [
    { id: "hq", kind: "hq", name: "Sở chỉ huy Trại Vọng", x: 60, z: 256, side: 0 },
    { id: "bay", kind: "airbase", name: "Sân bay Trại Vọng", x: 50, z: 212, side: 0 },
    { id: "pk-ta", kind: "sam", x: 118, z: 222, side: 0 },
    { id: "rada-ta", kind: "radar", x: 104, z: 268, side: 0 },
    { id: "ga", kind: "station", name: "Ga Trại Vọng", x: 78, z: 278, side: 0 },
    { id: "tram-muoi", kind: "depot", name: "Trạm Làng Muối", x: 172, z: 340, side: 0 },
    { id: "ben1", kind: "crane", name: "Bến số 1", x: 531, z: 268, side: 1 },
    { id: "ben2", kind: "crane", name: "Bến số 2", x: 540, z: 236, side: 1 },
    { id: "ben3", kind: "crane", name: "Bến số 3", x: 545, z: 202, side: 1 },
    { id: "cang", kind: "port", name: "Cảng Sa", x: 516, z: 216, side: 1 },
    { id: "phao-bo", kind: "coast", name: "Pháo bờ Mũi Sa", x: 462, z: 338, side: 1 },
    { id: "rada-dich", kind: "radar", x: 478, z: 168, side: 1 },
    { id: "sam1", kind: "sam", x: 464, z: 206, side: 1 },
    { id: "sam2", kind: "sam", x: 520, z: 168, side: 1 },
    { id: "flak1", kind: "flak", x: 522, z: 288, side: 1 },
    { id: "flak2", kind: "flak", x: 466, z: 254, side: 1 },
    { id: "lo-cot", kind: "tower", x: 440, z: 204, side: 1 },
    { id: "mo", kind: "mine", name: "Mỏ Đá Bắc", x: 386, z: 42, side: 1 },
    { id: "tram-cat", kind: "depot", name: "Trạm Ngã ba Cát", x: 384, z: 304, side: 1 }
  ],
  links: [
    { a: "hq", b: "ga", by: "road" },
    { a: "ga", b: "tram-muoi", by: "rail" },
    { a: "cang", b: "tram-cat", by: "road" },
    { a: "cang", b: "mo", by: "road" }
  ],
  labels: [{ x: 600, z: 330, name: "Biển Thiếc", big: true }, { x: 462, z: 350, name: "Mũi Sa" }, { x: 214, z: 46, name: "Núi Câm" }]
};
