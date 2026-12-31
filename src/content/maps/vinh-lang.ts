import type { MapDef } from "../../sim/mapdef";

/** Màn 5. Biển ở phía tây, bến cá nằm trong một cái vịnh, mũi đất phía bắc có pháo bờ nhìn thẳng xuống cửa vịnh. Bãi phía nam ngoài tầm pháo nhưng xa hơn. */
export const VINH_LANG: MapDef = {
  id: "vinh-lang",
  name: "Vịnh Lặng",
  w: 880,
  h: 560,
  seed: 55,
  sea: [[[-20, -20], [400, -20], [384, 60], [360, 112], [334, 146], [340, 186], [388, 206], [434, 226], [452, 262], [446, 300], [414, 336], [392, 384], [396, 440], [418, 494], [400, 580], [-20, 580]]],
  islands: [[76, 276, 66], [210, 110, 16], [236, 470, 14]],
  rivers: [{ pts: [[880, 130], [760, 150], [640, 176], [560, 214], [500, 236], [450, 244]], w: 4 }],
  ridges: [[372, 130, 396, 170, 8, 13], [520, 120, 580, 140, 9, 14], [540, 330, 580, 362, 7, 13], [470, 420, 520, 440, 6, 12], [700, 400, 760, 420, 9, 14], [604, 210, 640, 222, 6, 11]],
  mountains: [[600, 60, 680, 50, 15, 14], [600, 490, 690, 506, 15, 14]],
  forests: [[430, 130, 22], [470, 170, 20], [520, 200, 18], [460, 370, 22], [500, 400, 26], [440, 470, 22], [560, 420, 24], [540, 280, 18], [590, 350, 20], [620, 400, 22], [600, 160, 22], [700, 200, 24], [760, 330, 22], [800, 180, 26], [780, 460, 26], [480, 80, 24]],
  wildForest: 8,
  wildRidge: 5,
  towns: [
    { x: 478, z: 268, r: 22, n: 14 },
    { x: 668, z: 292, r: 28, n: 20, big: true },
    { x: 76, z: 300, r: 16, n: 7 }
  ],
  roads: [
    [[474, 276], [530, 262], [590, 276], [660, 284], [740, 280], [870, 284]],
    [[474, 276], [454, 350], [430, 420], [446, 486], [520, 470], [600, 420], [650, 350], [664, 296]],
    [[474, 262], [440, 200], [396, 184], [366, 170]],
    [[664, 280], [650, 220], [560, 170], [470, 130], [410, 140]]
  ],
  rails: [[[870, 300], [760, 298], [690, 304], [640, 306], [560, 296], [490, 290]], [[660, 306], [700, 370], [720, 460], [730, 550]]],
  provinces: [
    { id: "dao", name: "Đảo Đèn", x: 76, z: 268, kind: "base", owner: 0 },
    { id: "ben", name: "Bến Chài", x: 476, z: 272, kind: "port", owner: 1, nation: 2 },
    { id: "kiem", name: "Mũi Kiếm", x: 384, z: 152, kind: "wild", owner: 1, nation: 2 },
    { id: "bai", name: "Bãi Dài", x: 440, z: 420, kind: "wild", owner: -1 },
    { id: "thong", name: "Đồi Thông", x: 564, z: 156, kind: "wild", owner: 1, nation: 2 },
    { id: "muoi", name: "Ga Muối", x: 666, z: 288, kind: "city", owner: 1, nation: 2 },
    { id: "ruong", name: "Ruộng Muối", x: 720, z: 440, kind: "res", owner: 1, nation: 2 },
    { id: "don", name: "Đồn Đông", x: 822, z: 270, kind: "base", owner: 1, nation: 2 }
  ],
  structs: [
    { id: "hq", kind: "hq", name: "Sở chỉ huy Đảo Đèn", x: 58, z: 240, side: 0 },
    { id: "bay", kind: "airbase", name: "Sân bay Đảo Đèn", x: 66, z: 318, side: 0 },
    { id: "cang-dao", kind: "port", name: "Cảng Đảo Đèn", x: 118, z: 270, side: 0 },
    { id: "pk-dao", kind: "sam", x: 88, z: 232, side: 0 },
    { id: "cang-ben", kind: "port", name: "Bến Chài", x: 466, z: 252, side: 1, nation: 2 },
    { id: "phao-bo", kind: "coast", name: "Pháo bờ Mũi Kiếm", x: 362, z: 166, side: 1, nation: 2 },
    { id: "lc-kiem", kind: "tower", x: 398, z: 140, side: 1, nation: 2 },
    { id: "flak-ben", kind: "flak", x: 494, z: 246, side: 1, nation: 2 },
    { id: "ga-muoi", kind: "station", name: "Ga Muối", x: 690, z: 318, side: 1, nation: 2 },
    { id: "tram-muoi", kind: "depot", name: "Trạm Ga Muối", x: 642, z: 270, side: 1, nation: 2 },
    { id: "sam-muoi", kind: "sam", x: 690, z: 262, side: 1, nation: 2 },
    { id: "ra-da", kind: "radar", x: 716, z: 270, side: 1, nation: 2 },
    { id: "lc-muoi", kind: "tower", x: 634, z: 300, side: 1, nation: 2 },
    { id: "don", kind: "depot", name: "Trạm Đồn Đông", x: 846, z: 258, side: 1, nation: 2 },
    { id: "ruong", kind: "mine", name: "Ruộng Muối", x: 704, z: 424, side: 1, nation: 2 }
  ],
  links: [
    { a: "hq", b: "cang-dao", by: "road" },
    { a: "cang-dao", b: "cang-ben", by: "sea", pts: [[140, 270], [260, 290], [360, 290], [440, 262]] },
    { a: "don", b: "tram-muoi", by: "road" }
  ],
  labels: [{ x: 250, z: 200, name: "Biển Thiếc", big: true }, { x: 404, z: 280, name: "Vịnh Lặng" }]
};
