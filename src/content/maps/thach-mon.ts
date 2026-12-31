import type { MapDef } from "../../sim/mapdef";

/** Màn 11. Hai thung lũng song song trong dãy Thạch Môn, mỗi thung lũng một nhà. Quân dự bị địch nằm ở Phố Môn, chỗ hai thung lũng gặp nhau. */
export const THACH_MON: MapDef = {
  id: "thach-mon",
  name: "Thạch Môn",
  w: 960,
  h: 640,
  seed: 121,
  rivers: [
    { pts: [[960, 170], [820, 166], [700, 180], [560, 160], [430, 176], [300, 210], [180, 260], [0, 270]], w: 4 },
    { pts: [[960, 470], [820, 486], [690, 466], [560, 488], [430, 470], [330, 450]], w: 4 }
  ],
  mountains: [[380, 310, 470, 300, 20, 20], [520, 316, 610, 330, 22, 20], [660, 320, 700, 316, 18, 18], [420, 60, 520, 44, 20, 18], [600, 50, 720, 60, 20, 18], [420, 590, 540, 600, 18, 18], [640, 596, 740, 588, 20, 18], [250, 90, 300, 110, 16, 16]],
  ridges: [[340, 150, 380, 140, 9, 13], [560, 210, 610, 216, 9, 13], [540, 420, 600, 412, 9, 13], [330, 520, 380, 530, 8, 13], [720, 230, 760, 244, 8, 13], [200, 400, 240, 420, 8, 13]],
  forests: [[300, 260, 26], [350, 200, 20], [470, 220, 24], [640, 130, 24], [480, 400, 24], [620, 520, 24], [390, 420, 20], [240, 480, 26], [150, 160, 26], [140, 440, 26], [700, 400, 22], [860, 90, 26], [870, 560, 26], [540, 540, 20]],
  wildForest: 8,
  wildRidge: 4,
  towns: [{ x: 90, z: 320, r: 20, n: 10 }, { x: 300, z: 560, r: 20, n: 12 }, { x: 786, z: 324, r: 26, n: 18 }],
  roads: [
    [[20, 320], [90, 316], [200, 260], [300, 190], [420, 200], [540, 186], [660, 156], [780, 146], [840, 230], [790, 320]],
    [[90, 316], [190, 400], [300, 460], [420, 500], [540, 510], [660, 490], [780, 500], [840, 410], [790, 320]],
    [[300, 556], [330, 490], [400, 480]],
    [[790, 320], [950, 320]]
  ],
  provinces: [
    { id: "trai", name: "Trại Đá", x: 90, z: 316, kind: "base", owner: 0 },
    { id: "bac", name: "Cửa Bắc", x: 330, z: 190, kind: "wild", owner: 0 },
    { id: "nam", name: "Cửa Nam", x: 320, z: 470, kind: "wild", owner: 0 },
    { id: "lung1", name: "Lũng Sương", x: 540, z: 184, kind: "wild", owner: 1 },
    { id: "lung2", name: "Lũng Gió", x: 556, z: 500, kind: "wild", owner: 1 },
    { id: "cn", name: "Khu Công Nghệ", x: 768, z: 140, kind: "res", owner: 1 },
    { id: "nl", name: "Khu Năng Lượng", x: 772, z: 504, kind: "res", owner: 1 },
    { id: "mon", name: "Phố Môn", x: 786, z: 324, kind: "city", owner: 1 },
    { id: "linh", name: "Thạch Lĩnh", x: 290, z: 562, kind: "city", owner: 1, nation: 3 }
  ],
  structs: [
    { id: "hq", kind: "hq", name: "Sở chỉ huy Trại Đá", x: 54, z: 282, side: 0 },
    { id: "bay", kind: "airbase", name: "Sân bay Trại Đá", x: 90, z: 210, side: 0 },
    { id: "tac", kind: "arsenal", name: "Nhà Tác Đạn Trại Đá", x: 60, z: 370, side: 0 },
    { id: "tram-bac", kind: "depot", name: "Trạm Cửa Bắc", x: 300, z: 214, side: 0 },
    { id: "tram-nam", kind: "depot", name: "Trạm Cửa Nam", x: 296, z: 440, side: 0 },
    { id: "tech", kind: "tech", name: "Nhà Công Nghệ", x: 796, z: 122, side: 1 },
    { id: "energy", kind: "energy", name: "Nhà Năng Lượng", x: 800, z: 530, side: 1 },
    { id: "be", kind: "arsenal", name: "Bệ phóng Phố Môn", x: 820, z: 300, side: 1 },
    { id: "sam1", kind: "sam", x: 760, z: 170, side: 1 },
    { id: "sam2", kind: "sam", x: 762, z: 474, side: 1 },
    { id: "sam3", kind: "sam", x: 756, z: 340, side: 1 },
    { id: "flak1", kind: "flak", x: 778, z: 116, side: 1 },
    { id: "flak2", kind: "flak", x: 820, z: 520, side: 1 },
    { id: "lc1", kind: "tower", x: 640, z: 166, side: 1 },
    { id: "lc2", kind: "tower", x: 640, z: 500, side: 1 },
    { id: "lc3", kind: "tower", x: 740, z: 146, side: 1 },
    { id: "ra-da", kind: "radar", x: 830, z: 344, side: 1 },
    { id: "tram-mon", kind: "depot", name: "Trạm Phố Môn", x: 768, z: 296, side: 1 },
    { id: "tram-linh", kind: "depot", name: "Trạm Thạch Lĩnh", x: 336, z: 540, side: 1, nation: 3 }
  ],
  links: [
    { a: "hq", b: "tram-bac", by: "road" },
    { a: "hq", b: "tram-nam", by: "road" }
  ]
};
