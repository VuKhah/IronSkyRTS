import type { MapDef } from "./mapdef";

/** Biển thử: hai bờ đông tây, vài hòn đảo ở giữa. */
export const BIEN_THU: MapDef = {
  id: "bien-thu", name: "Biển thử", w: 960, h: 640, seed: 5,
  sea: [[[120, 0], [840, 0], [840, 640], [120, 640]]],
  islands: [[380, 200, 34], [470, 420, 40], [590, 250, 30], [560, 560, 28], [320, 500, 26]],
  provinces: [
    { id: "tay", name: "Bờ Tây", x: 60, z: 320, kind: "port", owner: 0 },
    { id: "dong", name: "Bờ Đông", x: 900, z: 320, kind: "port", owner: 1 }
  ],
  structs: [
    { id: "cang0", kind: "port", x: 96, z: 320, side: 0 },
    { id: "cang1", kind: "port", x: 864, z: 320, side: 1 }
  ]
};
