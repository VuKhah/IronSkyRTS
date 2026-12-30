import type { MapDef } from "../../sim/mapdef";

/** Màn 4. Sông Trầm chảy giữa, hai cây cầu cách nhau bốn cây số. Đội dự bị địch nằm đúng khoảng giữa, chạy tới cầu nào cũng mất chừng một phút. */
export const HAI_CAY_CAU: MapDef = {
  id: "hai-cay-cau",
  name: "Hai cây cầu",
  w: 800,
  h: 560,
  seed: 44,
  rivers: [
    { pts: [[430, 0], [418, 90], [438, 190], [424, 290], [438, 380], [420, 470], [430, 560]], w: 14, big: true },
    { pts: [[0, 190], [90, 210], [180, 190], [280, 206], [360, 186], [436, 186]], w: 4 }
  ],
  bridges: [
    { id: "bac", name: "Cầu Bắc", x: 418, z: 92, hp: 190 },
    { id: "nam", name: "Cầu Nam", x: 420, z: 468, rail: true, hp: 190 }
  ],
  ridges: [[300, 66, 344, 96, 7, 13], [488, 40, 520, 70, 6, 11], [500, 130, 540, 150, 8, 13], [300, 420, 350, 440, 6, 12], [494, 420, 530, 440, 7, 12], [500, 500, 540, 520, 6, 12], [560, 200, 610, 214, 6, 12], [170, 80, 220, 96, 6, 13], [160, 470, 210, 486, 6, 13]],
  mountains: [[676, 40, 740, 66, 14, 13], [684, 510, 748, 496, 14, 13]],
  forests: [[340, 130, 26], [372, 60, 18], [300, 150, 20], [260, 70, 22], [340, 500, 24], [368, 430, 18], [290, 470, 22], [250, 400, 18], [480, 110, 18], [540, 90, 22], [470, 500, 18], [540, 470, 24], [500, 280, 26], [530, 220, 18], [520, 340, 20], [640, 180, 22], [650, 380, 24], [170, 150, 26], [140, 390, 28], [60, 90, 26], [70, 480, 26], [360, 280, 24], [320, 330, 18], [720, 160, 20], [720, 400, 20]],
  wildForest: 9,
  wildRidge: 6,
  swamps: [[398, 240, 13], [404, 340, 12], [456, 210, 11]],
  towns: [
    { x: 210, z: 288, r: 28, n: 19 },
    { x: 80, z: 292, r: 20, n: 10 },
    { x: 604, z: 286, r: 30, n: 22, big: true },
    { x: 466, z: 84, r: 13, n: 6 },
    { x: 468, z: 462, r: 13, n: 6 }
  ],
  roads: [
    [[20, 292], [80, 284], [150, 284], [210, 280], [300, 200], [340, 108], [386, 94], [418, 92], [450, 90], [520, 110], [570, 190], [604, 276]],
    [[210, 280], [270, 370], [330, 456], [386, 466], [420, 468], [454, 470], [520, 452], [574, 370], [604, 276]],
    [[604, 276], [690, 282], [790, 280]]
  ],
  rails: [[[20, 306], [90, 306], [180, 310], [250, 366], [320, 452], [386, 470], [420, 468], [454, 466], [510, 440], [570, 360], [620, 306], [700, 300], [790, 300]]],
  provinces: [
    { id: "trai", name: "Trại Tre", x: 80, z: 288, kind: "base", owner: 0 },
    { id: "cho", name: "Phố Chợ", x: 210, z: 284, kind: "city", owner: 0 },
    { id: "gbac", name: "Gò Bắc", x: 332, z: 106, kind: "wild", owner: 0 },
    { id: "gnam", name: "Gò Nam", x: 326, z: 456, kind: "wild", owner: 0 },
    { id: "bac", name: "Đầu Cầu Bắc", x: 458, z: 92, kind: "wild", owner: 1 },
    { id: "nam", name: "Đầu Cầu Nam", x: 460, z: 468, kind: "wild", owner: 1 },
    { id: "da", name: "Phố Đá", x: 604, z: 284, kind: "city", owner: 1 },
    { id: "war", name: "Trại Warhound", x: 736, z: 284, kind: "res", owner: 1 }
  ],
  structs: [
    { id: "hq", kind: "hq", name: "Sở chỉ huy Trại Tre", x: 46, z: 262, side: 0 },
    { id: "bay", kind: "airbase", name: "Sân bay Trại Tre", x: 70, z: 226, side: 0 },
    { id: "ga", kind: "station", name: "Ga Trại Tre", x: 100, z: 302, side: 0 },
    { id: "tram-cho", kind: "depot", name: "Trạm Phố Chợ", x: 188, z: 306, side: 0 },
    { id: "tram-bac", kind: "depot", name: "Trạm Gò Bắc", x: 300, z: 122, side: 0 },
    { id: "tram-nam", kind: "depot", name: "Trạm Gò Nam", x: 300, z: 448, side: 0 },
    { id: "pk-ta", kind: "sam", x: 122, z: 252, side: 0 },
    { id: "lc-bac", kind: "tower", x: 446, z: 72, side: 1 },
    { id: "lc-nam", kind: "tower", x: 450, z: 488, side: 1 },
    { id: "sam-da", kind: "sam", x: 580, z: 256, side: 1 },
    { id: "sam-da2", kind: "sam", x: 640, z: 316, side: 1 },
    { id: "ra-da", kind: "radar", x: 660, z: 250, side: 1 },
    { id: "tram-da", kind: "depot", name: "Trạm Phố Đá", x: 632, z: 268, side: 1 },
    { id: "ga-da", kind: "station", name: "Ga Phố Đá", x: 636, z: 300, side: 1 }
  ],
  links: [
    { a: "hq", b: "ga", by: "road" },
    { a: "ga", b: "tram-cho", by: "rail" },
    { a: "tram-cho", b: "tram-bac", by: "road" },
    { a: "tram-cho", b: "tram-nam", by: "road" }
  ],
  labels: [{ x: 384, z: 300, name: "Sông Trầm", big: true }]
};
