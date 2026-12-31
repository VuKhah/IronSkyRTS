/** BA CHIẾN TRƯỜNG của trận tự do. */
import type { MapDef } from "../../sim/mapdef";
import { mirror } from "./mirror";

const HAI_BO_SONG = mirror({
  id: "giua-hai-song", name: "Giữa hai sông", w: 880, h: 560, seed: 201,
  rivers: [{ pts: [[372, 0], [360, 90], [346, 190], [342, 290], [350, 380], [342, 470], [352, 560]], w: 14, big: true }],
  bridges: [{ id: "cau-bac", name: "Cầu Vôi", x: 354, z: 130 }, { id: "cau-giua", name: "Cầu Sắt", x: 342, z: 288, rail: true, hp: 180 }, { id: "cau-nam", name: "Cầu Gỗ", x: 345, z: 440 }],
  ridges: [[250, 330, 300, 316, 7, 13], [270, 200, 300, 220, 7, 13], [150, 470, 200, 480, 7, 13]],
  mountains: [[180, 30, 250, 20, 15, 14]],
  forests: [[200, 200, 26], [270, 250, 24], [410, 380, 26], [420, 180, 22], [300, 500, 24], [130, 400, 24], [120, 130, 22]],
  wildForest: 8, wildRidge: 4,
  towns: [{ x: 440, z: 280, r: 40, n: 30, big: true }, { x: 230, z: 122, r: 24, n: 16 }, { x: 80, z: 280, r: 18, n: 8 }],
  roads: [[[20, 270], [80, 272], [180, 300], [342, 288], [440, 280], [538, 272], [700, 260], [800, 288], [860, 290]], [[80, 272], [150, 180], [230, 126], [354, 130], [440, 116], [535, 120], [650, 230]], [[180, 300], [230, 420], [270, 440], [345, 440], [440, 444]]],
  rails: [[[20, 310], [110, 306], [342, 290], [440, 280], [538, 270], [770, 254], [860, 250]]],
  provinces: [
    { id: "can", name: "Trại Tây", x: 80, z: 270, kind: "base", owner: 0 },
    { id: "pho", name: "Phố Gạch", x: 230, z: 126, kind: "city", owner: 0 },
    { id: "go", name: "Gò Lau", x: 230, z: 300, kind: "wild", owner: 0 },
    { id: "mo", name: "Mỏ Than", x: 270, z: 440, kind: "res", owner: -1 },
    { id: "bai", name: "Bãi Cát", x: 440, z: 120, kind: "wild", owner: -1 },
    { id: "giua", name: "Phố Cầu", x: 440, z: 280, kind: "city", owner: -1 }
  ],
  structs: [
    { id: "hq", kind: "hq", name: "Tòa Tư Lệnh Tây", x: 46, z: 236, side: 0 }, { id: "bay", kind: "airbase", name: "Sân bay Tây", x: 80, z: 380, side: 0 },
    { id: "ga", kind: "station", name: "Ga Trại Tây", x: 122, z: 292, side: 0 }, { id: "tram", kind: "depot", name: "Trạm Phố Gạch", x: 206, z: 160, side: 0 },
    { id: "sam", kind: "sam", x: 134, z: 230, side: 0 }, { id: "rada", kind: "radar", x: 110, z: 200, side: 0 }
  ],
  links: [{ a: "hq", b: "ga", by: "road" }, { a: "ga", b: "tram", by: "road" }]
}, { can: "Trại Đông", pho: "Phố Ngói", go: "Gò Sim", mo: "Mỏ Sắt", bai: "Bãi Sậy", "cau-bac": "Cầu Đá", "cau-giua": "Cầu Thép", "cau-nam": "Cầu Tre", hq: "Tòa Tư Lệnh Đông", bay: "Sân bay Đông", ga: "Ga Trại Đông", tram: "Trạm Phố Ngói" });

const DEO_GIO = mirror({
  id: "deo-gio", name: "Đèo Gió", w: 800, h: 608, seed: 202,
  rivers: [{ pts: [[0, 120], [140, 150], [260, 130], [330, 60], [380, 0]], w: 4 }],
  mountains: [[330, 170, 380, 240, 24, 20], [300, 330, 330, 380, 20, 18], [220, 230, 260, 260, 18, 16], [160, 540, 240, 560, 18, 18]],
  ridges: [[400, 90, 440, 110, 8, 13], [260, 440, 310, 450, 8, 13], [120, 200, 170, 210, 7, 13]],
  forests: [[200, 330, 26], [300, 90, 24], [370, 300, 22], [340, 470, 26], [160, 420, 24], [100, 90, 26], [250, 180, 20]],
  wildForest: 9, wildRidge: 5,
  towns: [{ x: 400, z: 304, r: 26, n: 18 }, { x: 250, z: 500, r: 24, n: 16 }, { x: 74, z: 310, r: 18, n: 8 }],
  roads: [[[20, 300], [74, 306], [180, 300], [280, 296], [400, 304], [520, 312], [620, 308], [726, 302], [780, 308]], [[74, 306], [140, 400], [250, 490], [380, 540], [500, 520], [550, 440], [620, 308]]],
  provinces: [
    { id: "can", name: "Trại Suối", x: 74, z: 304, kind: "base", owner: 0 },
    { id: "ban", name: "Bản Hạ", x: 250, z: 494, kind: "city", owner: 0 },
    { id: "rung", name: "Rừng Thông", x: 196, z: 306, kind: "wild", owner: 0 },
    { id: "mo", name: "Mỏ Bạc", x: 200, z: 100, kind: "res", owner: -1 },
    { id: "bac", name: "Yên Ngựa Tây", x: 390, z: 520, kind: "wild", owner: -1 },
    { id: "deo", name: "Đèo Gió", x: 400, z: 304, kind: "city", owner: -1 }
  ],
  structs: [
    { id: "hq", kind: "hq", name: "Tòa Tư Lệnh Suối", x: 40, z: 266, side: 0 }, { id: "bay", kind: "airbase", name: "Sân bay Suối", x: 76, z: 400, side: 0 },
    { id: "kho", kind: "depot", name: "Trạm Trại Suối", x: 112, z: 290, side: 0 }, { id: "tram", kind: "depot", name: "Trạm Bản Hạ", x: 220, z: 470, side: 0 },
    { id: "sam", kind: "sam", x: 120, z: 340, side: 0 }, { id: "rada", kind: "radar", x: 100, z: 240, side: 0 }
  ],
  links: [{ a: "hq", b: "kho", by: "road" }, { a: "kho", b: "tram", by: "road" }]
}, { can: "Trại Đá", ban: "Bản Thượng", rung: "Rừng Sa Mộc", mo: "Mỏ Chì", bac: "Yên Ngựa Đông", hq: "Tòa Tư Lệnh Đá", bay: "Sân bay Đá", kho: "Trạm Trại Đá", tram: "Trạm Bản Thượng" });

const VINH_GIUA = mirror({
  id: "vinh-giua", name: "Vịnh Giữa", w: 960, h: 640, seed: 203,
  sea: [[[300, 300], [340, 220], [430, 186], [540, 190], [630, 230], [672, 290], [660, 340], [620, 420], [530, 454], [420, 450], [330, 410], [288, 350]]],
  islands: [[480, 320, 26]],
  ridges: [[180, 160, 230, 150, 7, 13], [360, 90, 410, 80, 8, 13], [150, 480, 200, 500, 7, 13]],
  mountains: [[250, 30, 330, 24, 15, 14]],
  forests: [[200, 230, 24], [140, 400, 24], [300, 130, 24], [400, 540, 26], [250, 470, 24], [440, 60, 22], [110, 140, 22]],
  wildForest: 8, wildRidge: 4,
  towns: [{ x: 250, z: 330, r: 26, n: 20 }, { x: 440, z: 122, r: 24, n: 16 }, { x: 74, z: 330, r: 18, n: 8 }],
  roads: [[[20, 324], [74, 326], [160, 330], [250, 326]], [[74, 326], [170, 200], [300, 160], [440, 126], [570, 130], [690, 170], [760, 260]], [[250, 326], [230, 420], [260, 520], [390, 516], [520, 514]]],
  provinces: [
    { id: "can", name: "Trại Cát", x: 74, z: 322, kind: "base", owner: 0 },
    { id: "cang", name: "Cảng Cát", x: 250, z: 326, kind: "port", owner: 0 },
    { id: "doi", name: "Đồi Chè", x: 180, z: 190, kind: "wild", owner: 0 },
    { id: "pho", name: "Phố Buồm", x: 440, z: 124, kind: "city", owner: -1 },
    { id: "mo", name: "Ruộng Muối", x: 256, z: 524, kind: "res", owner: -1 }
  ],
  structs: [
    { id: "hq", kind: "hq", name: "Tòa Tư Lệnh Cát", x: 40, z: 286, side: 0 }, { id: "bay", kind: "airbase", name: "Sân bay Cát", x: 80, z: 430, side: 0 },
    { id: "ben", kind: "port", name: "Cảng Cát", x: 272, z: 356, side: 0 }, { id: "kho", kind: "depot", name: "Trạm Trại Cát", x: 116, z: 300, side: 0 },
    { id: "sam", kind: "sam", x: 130, z: 350, side: 0 }, { id: "rada", kind: "radar", x: 110, z: 250, side: 0 }
  ],
  links: [{ a: "hq", b: "kho", by: "road" }, { a: "kho", b: "ben", by: "road" }],
  labels: [{ x: 480, z: 380, name: "Vịnh Giữa", big: true }]
}, { can: "Trại Sỏi", cang: "Cảng Sỏi", doi: "Đồi Mơ", pho: "Phố Lưới", mo: "Ruộng Rong", hq: "Tòa Tư Lệnh Sỏi", bay: "Sân bay Sỏi", ben: "Cảng Sỏi", kho: "Trạm Trại Sỏi" });

export interface FreeMap {
  map: MapDef;
  about: string;
}
export const FREE_MAPS: FreeMap[] = [
  { map: HAI_BO_SONG, about: "Đồng bằng, hai con sông, sáu cây cầu. Phố Cầu nằm giữa, ai vào cũng phải qua sông." },
  { map: DEO_GIO, about: "Núi chắn giữa. Ba lối qua, lối nào cũng hẹp. Hợp với bộ binh và pháo." },
  { map: VINH_GIUA, about: "Biển nằm giữa, đất liền ôm hai bên. Có hạm đội, giữ mọi cảng cũng thắng." }
];
