import type { MapDef } from "../../sim/mapdef";

/** Màn 9. Dải đất của Sorenna. Ba thị trấn đang bị Karveth đóng quân, hai thành phố phía đông vẫn của Sorenna và chỉ bắn khi bị bắn. */
export const BAN_DAO_SOR: MapDef = {
  id: "ban-dao-sor",
  name: "Bán đảo Sor",
  w: 960,
  h: 608,
  seed: 99,
  sea: [[[300, 640], [380, 560], [500, 548], [640, 566], [760, 548], [900, 560], [1000, 520], [1000, 640]]],
  rivers: [{ pts: [[520, 0], [500, 90], [516, 190], [496, 300], [512, 400], [500, 560]], w: 5 }],
  ridges: [[270, 280, 330, 296, 8, 14], [470, 90, 500, 130, 7, 12], [560, 400, 620, 420, 7, 13], [700, 220, 760, 206, 7, 13], [200, 110, 250, 126, 7, 13], [180, 480, 230, 470, 7, 13]],
  mountains: [[420, 40, 480, 26, 14, 14], [850, 80, 900, 120, 15, 14]],
  forests: [[290, 200, 26], [320, 340, 26], [450, 300, 24], [470, 220, 20], [560, 210, 24], [540, 360, 22], [670, 400, 24], [700, 160, 22], [250, 500, 24], [140, 150, 24], [330, 90, 22], [860, 420, 24], [480, 480, 20]],
  wildForest: 8,
  wildRidge: 5,
  towns: [
    { x: 392, z: 176, r: 28, n: 21, big: true },
    { x: 404, z: 440, r: 26, n: 19 },
    { x: 622, z: 300, r: 30, n: 23, big: true },
    { x: 818, z: 292, r: 36, n: 32, big: true },
    { x: 830, z: 496, r: 24, n: 16 },
    { x: 80, z: 312, r: 18, n: 8 }
  ],
  roads: [
    [[20, 300], [90, 296], [200, 250], [300, 200], [392, 180], [470, 190], [550, 250], [622, 296], [720, 300], [818, 292], [940, 290]],
    [[90, 296], [190, 370], [300, 420], [404, 436], [500, 420], [570, 360], [622, 300]],
    [[392, 180], [380, 300], [404, 436]],
    [[622, 296], [640, 200], [650, 112]],
    [[818, 292], [830, 390], [830, 490]]
  ],
  rails: [[[20, 320], [120, 324], [240, 360], [340, 436], [404, 452], [520, 440], [620, 330], [720, 312], [820, 310], [950, 306]]],
  provinces: [
    { id: "trai", name: "Trại Biên", x: 80, z: 300, kind: "base", owner: 0 },
    { id: "cuu", name: "Đồi Cừu", x: 236, z: 176, kind: "wild", owner: 0 },
    { id: "lau", name: "Đồng Lau", x: 230, z: 420, kind: "wild", owner: 0 },
    { id: "voi", name: "Thành Vôi", x: 392, z: 180, kind: "city", owner: 1 },
    { id: "dau", name: "Bến Đậu", x: 404, z: 436, kind: "city", owner: 1 },
    { id: "chuong", name: "Phố Chuông", x: 622, z: 298, kind: "city", owner: 1 },
    { id: "kar", name: "Trại Karveth", x: 652, z: 104, kind: "res", owner: 1 },
    { id: "sor", name: "Thành Sor", x: 818, z: 292, kind: "city", owner: 1, nation: 2 },
    { id: "cang", name: "Cảng Lặng", x: 830, z: 492, kind: "port", owner: 1, nation: 2 }
  ],
  structs: [
    { id: "hq", kind: "hq", name: "Sở chỉ huy Trại Biên", x: 52, z: 262, side: 0 },
    { id: "bay", kind: "airbase", name: "Sân bay Trại Biên", x: 90, z: 390, side: 0 },
    { id: "ga", kind: "station", name: "Ga Trại Biên", x: 118, z: 312, side: 0 },
    { id: "tram-cuu", kind: "depot", name: "Trạm Đồi Cừu", x: 214, z: 206, side: 0 },
    { id: "tram-lau", kind: "depot", name: "Trạm Đồng Lau", x: 244, z: 390, side: 0 },
    { id: "tram-chuong", kind: "depot", name: "Trạm Phố Chuông", x: 660, z: 320, side: 1 },
    { id: "sam-kar", kind: "sam", x: 630, z: 128, side: 1 },
    { id: "sam-chuong", kind: "sam", x: 650, z: 268, side: 1 },
    { id: "ra-da", kind: "radar", x: 680, z: 92, side: 1 },
    { id: "lc-voi", kind: "tower", x: 358, z: 196, side: 1 },
    { id: "lc-dau", kind: "tower", x: 368, z: 424, side: 1 },
    { id: "bv-sor", kind: "hospital", name: "Bệnh viện Thành Sor", x: 850, z: 270, side: 1, nation: 2 },
    { id: "cang-sor", kind: "port", name: "Cảng Lặng", x: 838, z: 530, side: 1, nation: 2 }
  ],
  links: [
    { a: "hq", b: "ga", by: "road" },
    { a: "ga", b: "tram-cuu", by: "road" },
    { a: "ga", b: "tram-lau", by: "road" }
  ],
  labels: [{ x: 640, z: 590, name: "Biển Thiếc", big: true }]
};
