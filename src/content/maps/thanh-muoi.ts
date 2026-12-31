import type { MapDef } from "../../sim/mapdef";

/** Màn 8. Cửa biển Thành Muối ở phía đông, hai cánh cung đảo che hai bên. Pháo bờ với tới một nửa vùng nước phải làm chủ. */
export const THANH_MUOI: MapDef = {
  id: "thanh-muoi",
  name: "Thành Muối",
  w: 1120,
  h: 720,
  seed: 88,
  sea: [[[-20, -20], [1000, -20], [968, 90], [990, 190], [950, 260], [936, 330], [946, 410], [986, 470], [960, 580], [1000, 740], [-20, 740]]],
  islands: [[640, 130, 46], [760, 90, 34], [700, 600, 50], [830, 650, 34], [420, 200, 30], [400, 540, 34], [520, 370, 22], [90, 360, 56]],
  wildForest: 3,
  wildRidge: 2,
  forests: [[640, 130, 20], [700, 600, 22], [1070, 120, 26], [1060, 600, 26]],
  towns: [{ x: 1010, z: 336, r: 34, n: 26, big: true }, { x: 84, z: 380, r: 14, n: 6 }],
  roads: [[[960, 330], [1010, 340], [1110, 340]]],
  provinces: [
    { id: "neo", name: "Đảo Neo", x: 88, z: 356, kind: "base", owner: 0 },
    { id: "thanh", name: "Thành Muối", x: 1012, z: 336, kind: "port", owner: 1, nation: 2 },
    { id: "bac", name: "Mũi Bắc", x: 1040, z: 120, kind: "wild", owner: 1, nation: 2 },
    { id: "nam", name: "Mũi Nam", x: 1040, z: 600, kind: "wild", owner: 1, nation: 2 }
  ],
  structs: [
    { id: "hq", kind: "hq", name: "Sở chỉ huy Đảo Neo", x: 74, z: 334, side: 0 },
    { id: "cang-neo", kind: "port", name: "Cảng Đảo Neo", x: 126, z: 366, side: 0 },
    { id: "cang-muoi", kind: "port", name: "Cảng Thành Muối", x: 962, z: 336, side: 1, nation: 2 },
    { id: "phao1", kind: "coast", name: "Pháo bờ Cổng Bắc", x: 976, z: 264, side: 1, nation: 2 },
    { id: "phao2", kind: "coast", name: "Pháo bờ Cổng Nam", x: 978, z: 420, side: 1, nation: 2 }
  ],
  labels: [{ x: 300, z: 360, name: "Biển Thiếc", big: true }, { x: 860, z: 330, name: "Cửa Muối" }]
};
