import type { MapDef } from "../../sim/mapdef";

/** Màn 3. Rừng dày gần kín bản đồ, bốn chỗ khả nghi nằm bốn phía. Đường mòn ít, đi tắt qua rừng thì chỉ bộ binh đi nổi. */
export const RUNG_MAY: MapDef = {
  id: "rung-may",
  name: "Rừng Mây",
  w: 720,
  h: 528,
  seed: 33,
  rivers: [{ pts: [[372, 0], [350, 90], [386, 176], [438, 250], [424, 338], [466, 430], [498, 528]], w: 4 }],
  ridges: [[250, 92, 300, 120, 8, 13], [476, 130, 540, 156, 8, 14], [330, 396, 384, 430, 7, 13], [560, 320, 610, 346, 7, 12], [120, 210, 150, 250, 6, 12], [636, 120, 676, 170, 8, 13]],
  mountains: [[116, 58, 196, 40, 16, 14], [566, 46, 646, 68, 16, 14], [650, 470, 700, 440, 13, 13]],
  forests: [
    [60, 180, 34], [130, 150, 28], [180, 120, 24], [260, 210, 30], [300, 150, 26], [300, 70, 26], [366, 50, 28], [352, 140, 22], [380, 110, 18],
    [486, 60, 26], [520, 110, 24], [470, 180, 26], [540, 190, 26], [660, 220, 30], [650, 290, 26], [560, 280, 28], [500, 300, 26], [450, 330, 22],
    [380, 330, 24], [340, 370, 24], [300, 430, 30], [240, 470, 26], [410, 450, 26], [470, 470, 24], [570, 460, 30], [610, 370, 24], [680, 370, 26],
    [240, 280, 20], [130, 290, 22], [40, 300, 26], [200, 210, 18], [160, 440, 16]
  ],
  wildForest: 26,
  wildRidge: 9,
  swamps: [[430, 296, 13], [360, 200, 11], [480, 400, 12]],
  towns: [
    { x: 184, z: 330, r: 24, n: 14 },
    { x: 84, z: 446, r: 16, n: 7 },
    { x: 226, z: 156, r: 12, n: 5 },
    { x: 446, z: 118, r: 14, n: 7 },
    { x: 610, z: 238, r: 11, n: 5 },
    { x: 530, z: 408, r: 11, n: 5 }
  ],
  roads: [
    [[20, 452], [84, 444], [146, 396], [184, 340], [244, 326], [300, 326]],
    [[184, 340], [198, 250], [234, 162]],
    [[300, 326], [352, 270], [400, 236], [430, 172], [444, 122]],
    [[400, 236], [490, 238], [604, 232], [710, 222]],
    [[300, 326], [398, 372], [470, 396], [526, 402], [622, 420], [714, 404]],
    [[604, 232], [634, 320], [622, 420]]
  ],
  provinces: [
    { id: "trai", name: "Trại Suối", x: 84, z: 432, kind: "base", owner: 0 },
    { id: "ngua", name: "Làng Ngựa", x: 184, z: 332, kind: "city", owner: 0 },
    { id: "suoi", name: "Ngã ba Suối", x: 300, z: 326, kind: "wild", owner: -1 },
    { id: "kiem", name: "Đồn Kiểm Lâm", x: 400, z: 238, kind: "wild", owner: 1 },
    { id: "lo", name: "Lò Gạch Cũ", x: 234, z: 152, kind: "wild", owner: 1 },
    { id: "nong", name: "Nông Trường Mây", x: 444, z: 112, kind: "wild", owner: 1 },
    { id: "cua", name: "Trại Cưa", x: 606, z: 228, kind: "wild", owner: 1 },
    { id: "phan", name: "Mỏ Phấn", x: 528, z: 398, kind: "wild", owner: 1 }
  ],
  structs: [
    { id: "hq", kind: "hq", name: "Sở chỉ huy Trại Suối", x: 48, z: 402, side: 0 },
    { id: "bay", kind: "airbase", name: "Sân bay Trại Suối", x: 78, z: 476, side: 0 },
    { id: "tram", kind: "depot", name: "Trạm Làng Ngựa", x: 164, z: 350, side: 0 },
    { id: "pk-ta", kind: "sam", x: 128, z: 420, side: 0 },
    { id: "nha0", kind: "decoy", name: "Nhà lạ ở Lò Gạch Cũ", x: 238, z: 134, side: 1, hp: 420 },
    { id: "nha1", kind: "decoy", name: "Nhà lạ ở Nông Trường", x: 444, z: 94, side: 1, hp: 420 },
    { id: "nha2", kind: "decoy", name: "Nhà lạ ở Trại Cưa", x: 612, z: 212, side: 1, hp: 420 },
    { id: "nha3", kind: "decoy", name: "Nhà lạ ở Mỏ Phấn", x: 532, z: 382, side: 1, hp: 420 },
    { id: "pk0", kind: "sam", x: 258, z: 150, side: 1 },
    { id: "pk1", kind: "sam", x: 466, z: 108, side: 1 },
    { id: "pk2", kind: "sam", x: 588, z: 214, side: 1 },
    { id: "pk3", kind: "sam", x: 508, z: 388, side: 1 }
  ],
  links: [{ a: "hq", b: "tram", by: "road" }],
  labels: [{ x: 560, z: 120, name: "Rừng Mây", big: true }]
};
