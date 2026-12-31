import type { MapDef } from "../../sim/mapdef";

/** Màn 10. Phố Lò ở phía nam bình nguyên, Đập Bắc ở phía bắc, cách nhau gần bốn cây số. Quân địch kéo lên rồi quay về đều mất hơn một phút. */
export const BINH_NGUYEN_LO: MapDef = {
  id: "binh-nguyen-lo",
  name: "Bình nguyên Lò",
  w: 1000,
  h: 624,
  seed: 110,
  rivers: [{ pts: [[560, 0], [580, 70], [566, 150], [596, 230], [580, 320], [600, 400], [586, 500], [600, 624]], w: 5 }],
  ridges: [[330, 90, 380, 76, 7, 13], [320, 500, 370, 520, 7, 13], [470, 280, 530, 300, 8, 14], [720, 260, 780, 280, 8, 14], [540, 520, 580, 540, 6, 12], [660, 130, 700, 150, 8, 13]],
  mountains: [[760, 30, 840, 20, 15, 14], [860, 590, 940, 604, 14, 14]],
  forests: [[430, 100, 26], [480, 160, 22], [420, 470, 24], [500, 540, 26], [540, 440, 20], [250, 300, 28], [420, 300, 26], [640, 300, 26], [560, 90, 18], [760, 180, 24], [800, 400, 26], [180, 120, 24], [180, 520, 24], [700, 560, 24], [880, 200, 26]],
  wildForest: 9,
  wildRidge: 6,
  towns: [
    { x: 676, z: 458, r: 36, n: 34, big: true },
    { x: 660, z: 90, r: 16, n: 8 },
    { x: 90, z: 312, r: 20, n: 10 },
    { x: 846, z: 300, r: 22, n: 13 }
  ],
  roads: [
    [[20, 300], [90, 300], [200, 230], [300, 140], [380, 118], [500, 100], [650, 96], [760, 170], [846, 288], [980, 300]],
    [[90, 300], [200, 370], [300, 450], [380, 474], [500, 480], [600, 466], [676, 458], [770, 390], [846, 300]],
    [[676, 458], [660, 330], [650, 200], [650, 96]]
  ],
  rails: [
    [[20, 316], [110, 318], [210, 250], [310, 158], [400, 134], [520, 116], [640, 112]],
    [[110, 318], [220, 400], [320, 480], [420, 500], [560, 492], [690, 480], [800, 420], [980, 330]]
  ],
  provinces: [
    { id: "trai", name: "Trại Đồng", x: 90, z: 300, kind: "base", owner: 0 },
    { id: "gbac", name: "Gò Bắc", x: 376, z: 124, kind: "wild", owner: 0 },
    { id: "gnam", name: "Gò Nam", x: 380, z: 474, kind: "wild", owner: 0 },
    { id: "dap", name: "Đập Bắc", x: 656, z: 98, kind: "res", owner: 1 },
    { id: "than", name: "Đồi Than", x: 500, z: 286, kind: "wild", owner: 1 },
    { id: "lo", name: "Phố Lò", x: 676, z: 456, kind: "city", owner: 1 },
    { id: "dong", name: "Ga Đông", x: 846, z: 300, kind: "city", owner: 1 }
  ],
  structs: [
    { id: "hq", kind: "hq", name: "Sở chỉ huy Trại Đồng", x: 54, z: 262, side: 0 },
    { id: "bay", kind: "airbase", name: "Sân bay Trại Đồng", x: 90, z: 196, side: 0 },
    { id: "ga", kind: "station", name: "Ga Trại Đồng", x: 124, z: 300, side: 0 },
    { id: "ga-bac", kind: "station", name: "Ga Gò Bắc", x: 340, z: 156, side: 0 },
    { id: "ga-nam", kind: "station", name: "Ga Gò Nam", x: 344, z: 468, side: 0 },
    { id: "sam-ta", kind: "sam", x: 150, z: 230, side: 0 },
    { id: "lc-lo", kind: "tower", x: 624, z: 456, side: 1 },
    { id: "sam-lo", kind: "sam", x: 704, z: 432, side: 1 },
    { id: "lc-dap", kind: "tower", x: 620, z: 86, side: 1 },
    { id: "tram-lo", kind: "depot", name: "Trạm Phố Lò", x: 716, z: 482, side: 1 },
    { id: "tram-dong", kind: "station", name: "Ga Đông", x: 880, z: 322, side: 1 },
    { id: "ra-da", kind: "radar", x: 800, z: 330, side: 1 }
  ],
  links: [
    { a: "hq", b: "ga", by: "road" },
    { a: "ga", b: "ga-bac", by: "rail" },
    { a: "ga", b: "ga-nam", by: "rail" },
    { a: "tram-dong", b: "tram-lo", by: "road" }
  ]
};
