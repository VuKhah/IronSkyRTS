import type { MapDef } from "../../sim/mapdef";

/** Màn 12. Cửa ngõ thủ đô Vòm Thép của Karveth. Quân ta vào từ tây nam, Sorenna nằm ở đông nam. */
export const VOM_THEP: MapDef = {
  id: "vom-thep",
  name: "Vòm Thép",
  w: 1200,
  h: 720,
  seed: 133,
  sea: [[[1010, 760], [1030, 690], [1090, 672], [1150, 660], [1200, 650], [1200, 760]]],
  rivers: [
    { pts: [[560, 0], [570, 120], [548, 230], [566, 330], [550, 440], [570, 560], [556, 720]], w: 14, big: true },
    { pts: [[260, 0], [280, 110], [262, 220], [300, 330], [280, 440], [320, 560], [300, 720]], w: 4 }
  ],
  bridges: [
    { id: "cau-bac", name: "Cầu Bắc", x: 560, z: 180 },
    { id: "cau-thep", name: "Cầu Thép", x: 562, z: 336, rail: true, hp: 180 },
    { id: "cau-nam", name: "Cầu Nam", x: 563, z: 560 }
  ],
  mountains: [[960, 30, 1060, 40, 20, 18], [720, 60, 790, 44, 18, 16], [160, 60, 220, 80, 16, 16], [1140, 420, 1170, 460, 16, 14]],
  ridges: [[360, 240, 420, 256, 8, 14], [470, 460, 510, 440, 7, 13], [660, 340, 720, 330, 8, 14], [760, 200, 800, 220, 8, 13], [930, 250, 970, 270, 9, 14], [800, 520, 850, 540, 7, 13], [370, 620, 420, 610, 7, 13]],
  forests: [[180, 420, 26], [330, 480, 28], [380, 320, 26], [480, 260, 22], [500, 590, 26], [640, 430, 26], [640, 180, 24], [740, 290, 24], [790, 400, 26], [840, 210, 22], [960, 360, 26], [740, 590, 26], [1000, 520, 26], [120, 300, 28], [420, 70, 26]],
  wildForest: 9,
  wildRidge: 6,
  towns: [
    { x: 250, z: 400, r: 28, n: 22, big: true },
    { x: 470, z: 344, r: 28, n: 24, big: true },
    { x: 850, z: 316, r: 32, n: 28, big: true },
    { x: 1084, z: 176, r: 44, n: 44, big: true },
    { x: 890, z: 604, r: 26, n: 18 },
    { x: 1090, z: 600, r: 26, n: 18 },
    { x: 90, z: 548, r: 18, n: 8 }
  ],
  roads: [
    [[20, 540], [90, 530], [170, 460], [250, 396], [350, 370], [470, 336], [562, 336], [700, 370], [850, 312], [960, 230], [1084, 180]],
    [[250, 396], [300, 260], [410, 156], [562, 180], [650, 240], [770, 150], [870, 140], [980, 160], [1084, 180]],
    [[90, 530], [230, 600], [400, 570], [562, 560], [690, 490], [790, 580], [890, 600], [1000, 610], [1090, 596]],
    [[470, 336], [470, 460], [430, 566]],
    [[700, 370], [690, 490]],
    [[850, 312], [1000, 380], [1060, 380], [1084, 180]],
    [[1000, 380], [980, 500], [890, 600]]
  ],
  rails: [[[20, 560], [110, 556], [200, 440], [250, 420], [380, 384], [470, 362], [562, 336], [700, 350], [850, 338], [960, 300], [1060, 210]]],
  provinces: [
    { id: "tien", name: "Đại Bản Doanh", x: 90, z: 526, kind: "base", owner: 0 },
    { id: "khe", name: "Phố Khe", x: 250, z: 398, kind: "city", owner: 0 },
    { id: "dam", name: "Đầm Sậy", x: 240, z: 604, kind: "wild", owner: 0 },
    { id: "mo", name: "Mỏ Đỏ", x: 404, z: 160, kind: "res", owner: -1 },
    { id: "cau", name: "Phố Cầu", x: 470, z: 340, kind: "city", owner: 0 },
    { id: "suoi", name: "Suối Nâu", x: 430, z: 566, kind: "wild", owner: -1 },
    { id: "than", name: "Ngã Tư Than", x: 656, z: 244, kind: "wild", owner: 1 },
    { id: "lo", name: "Lò Cao", x: 690, z: 486, kind: "res", owner: 1 },
    { id: "ga", name: "Ga Trung Tâm", x: 850, z: 314, kind: "city", owner: 1 },
    { id: "ngoai", name: "Đồi Ngoại Ô", x: 868, z: 140, kind: "wild", owner: 1 },
    { id: "khi", name: "Khu Quân Khí", x: 1050, z: 380, kind: "res", owner: 1 },
    { id: "vom", name: "Vòm Thép", x: 1084, z: 178, kind: "base", owner: 1 },
    { id: "don", name: "Phố Sậy", x: 890, z: 602, kind: "city", owner: 1, nation: 2 },
    { id: "lang", name: "Cảng Đông Sor", x: 1090, z: 596, kind: "port", owner: 1, nation: 2 }
  ],
  structs: [
    { id: "hq", kind: "hq", name: "Sở chỉ huy Tiền phương", x: 60, z: 490, side: 0 },
    { id: "bay", kind: "airbase", name: "Sân bay Đại Bản Doanh", x: 100, z: 616, side: 0 },
    { id: "ga-ta", kind: "station", name: "Ga Đại Bản Doanh", x: 128, z: 528, side: 0 },
    { id: "ga-khe", kind: "station", name: "Ga Phố Khe", x: 222, z: 412, side: 0 },
    { id: "sam-ta", kind: "sam", x: 140, z: 480, side: 0 },
    { id: "sam-khe", kind: "sam", x: 218, z: 366, side: 0 },
    { id: "rada-ta", kind: "radar", x: 160, z: 560, side: 0 },
    { id: "tac-ta", kind: "arsenal", name: "Nhà Tác Đạn", x: 60, z: 570, side: 0 },
    { id: "toa", kind: "hq", name: "Tòa Thống Chế", x: 1120, z: 150, side: 1 },
    { id: "bay-dich", kind: "airbase", name: "Sân bay Vòm Thép", x: 1010, z: 96, side: 1 },
    { id: "ga-vom", kind: "station", name: "Ga Vòm Thép", x: 1050, z: 218, side: 1 },
    { id: "ga-tt", kind: "station", name: "Ga Trung Tâm", x: 884, z: 326, side: 1 },
    { id: "tram-lo", kind: "depot", name: "Trạm Lò Cao", x: 720, z: 510, side: 1 },
    { id: "tac-dich", kind: "arsenal", name: "Nhà Tác Đạn Quân Khí", x: 1084, z: 400, side: 1 },
    { id: "sam1", kind: "sam", x: 1040, z: 150, side: 1 },
    { id: "sam2", kind: "sam", x: 870, z: 280, side: 1 },
    { id: "sam3", kind: "sam", x: 1030, z: 340, side: 1 },
    { id: "flak1", kind: "flak", x: 820, z: 340, side: 1 },
    { id: "lc1", kind: "tower", x: 1040, z: 190, side: 1 },
    { id: "lc2", kind: "tower", x: 812, z: 304, side: 1 },
    { id: "rada", kind: "radar", x: 900, z: 122, side: 1 },
    { id: "cang-lang", kind: "port", name: "Cảng Đông Sor", x: 1084, z: 640, side: 1, nation: 2 },
    { id: "tram-don", kind: "depot", name: "Trạm Phố Sậy", x: 920, z: 580, side: 1, nation: 2 }
  ],
  links: [
    { a: "hq", b: "ga-ta", by: "road" },
    { a: "ga-ta", b: "ga-khe", by: "rail" },
    { a: "toa", b: "ga-vom", by: "road" },
    { a: "ga-vom", b: "ga-tt", by: "rail" },
    { a: "ga-tt", b: "tram-lo", by: "road" },
    { a: "cang-lang", b: "tram-don", by: "road" }
  ],
  labels: [{ x: 1130, z: 700, name: "Biển Thiếc", big: true }]
};
