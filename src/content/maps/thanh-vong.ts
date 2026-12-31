import type { MapDef } from "../../sim/mapdef";

/** Màn 6. Thủ đô nằm hai bên sông Trầm. Năm nơi phải giữ rải thành hình sao, không cụm phòng không nào che được quá hai nơi. */
export const THANH_VONG: MapDef = {
  id: "thanh-vong",
  name: "Thành Vọng",
  w: 800,
  h: 560,
  seed: 66,
  rivers: [{ pts: [[360, 0], [380, 80], [362, 170], [392, 260], [424, 330], [410, 430], [440, 560]], w: 12, big: true }],
  bridges: [
    { id: "cu", name: "Cầu Cũ", x: 388, z: 252 },
    { id: "moi", name: "Cầu Mới", x: 418, z: 350, rail: true }
  ],
  ridges: [[120, 90, 190, 110, 8, 14], [600, 460, 680, 476, 8, 14], [640, 100, 700, 90, 7, 13], [110, 440, 170, 470, 7, 13]],
  forests: [[90, 160, 26], [160, 60, 22], [700, 200, 26], [720, 380, 24], [100, 360, 22], [560, 500, 22], [620, 60, 24], [240, 500, 24], [470, 50, 18], [270, 40, 18]],
  wildForest: 6,
  wildRidge: 4,
  towns: [
    { x: 330, z: 262, r: 46, n: 40, big: true },
    { x: 462, z: 296, r: 42, n: 34, big: true },
    { x: 250, z: 160, r: 24, n: 13 },
    { x: 540, z: 170, r: 24, n: 13 },
    { x: 570, z: 390, r: 24, n: 13 },
    { x: 260, z: 400, r: 24, n: 13 }
  ],
  roads: [
    [[20, 280], [160, 276], [260, 262], [330, 252], [388, 252], [450, 262], [560, 262], [790, 250]],
    [[250, 170], [290, 210], [330, 252]],
    [[540, 182], [510, 230], [460, 262]],
    [[570, 380], [530, 340], [480, 300], [450, 262]],
    [[260, 390], [290, 330], [330, 252]]
  ],
  rails: [[[20, 340], [150, 344], [280, 350], [380, 352], [418, 350], [470, 346], [600, 332], [790, 330]]],
  provinces: [
    { id: "tay", name: "Phố Tây", x: 316, z: 258, kind: "base", owner: 0 },
    { id: "dong", name: "Phố Đông", x: 470, z: 286, kind: "city", owner: 0 },
    { id: "dien", name: "Khu Điện", x: 250, z: 158, kind: "city", owner: 0 },
    { id: "dai", name: "Đồi Phát Thanh", x: 540, z: 172, kind: "city", owner: 0 },
    { id: "kho", name: "Khu Kho Dầu", x: 572, z: 392, kind: "res", owner: 0 },
    { id: "vien", name: "Phường Bệnh Viện", x: 258, z: 402, kind: "city", owner: 0 },
    { id: "sb", name: "Sân bay Vọng", x: 110, z: 250, kind: "res", owner: 0 }
  ],
  structs: [
    { id: "hq", kind: "hq", name: "Bộ Tư lệnh mới", x: 300, z: 284, side: 0 },
    { id: "bay", kind: "airbase", name: "Sân bay Vọng", x: 110, z: 226, side: 0 },
    { id: "dien", kind: "power", name: "Nhà máy điện", x: 244, z: 134, side: 0, hp: 1300 },
    { id: "ga", kind: "station", name: "Ga trung tâm", x: 456, z: 330, side: 0, hp: 1000 },
    { id: "vien", kind: "hospital", name: "Bệnh viện", x: 236, z: 420, side: 0, hp: 1000 },
    { id: "dai", kind: "radio", name: "Đài phát thanh", x: 556, z: 148, side: 0, hp: 1000 },
    { id: "dau", kind: "fuel", name: "Kho dầu", x: 596, z: 412, side: 0, hp: 1000 },
    { id: "rada", kind: "radar", x: 350, z: 200, side: 0 },
    { id: "sam1", kind: "sam", x: 270, z: 180, side: 0 },
    { id: "sam2", kind: "sam", x: 496, z: 356, side: 0 },
    { id: "flak1", kind: "flak", x: 262, z: 128, side: 0 },
    { id: "flak2", kind: "flak", x: 574, z: 396, side: 0 },
    { id: "tram", kind: "depot", name: "Trạm Phố Đông", x: 498, z: 262, side: 0 }
  ],
  links: [
    { a: "hq", b: "tram", by: "road" },
    { a: "hq", b: "ga", by: "rail" }
  ],
  labels: [{ x: 402, z: 480, name: "Sông Trầm", big: true }]
};
