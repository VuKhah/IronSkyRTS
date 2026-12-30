/** Đường viền từng tỉnh, nối từ lưới ô thô rồi làm mềm. Chỉ dùng để tô sáng vùng đang ngắm. */
import type { Pt } from "../sim/mapdef";
import { COARSE, type Terrain } from "../sim/terrain";

export function outlines(map: Terrain): Pt[][][] {
  const { cx, cz, prov } = map;
  const at = (i: number, j: number): number => (i < 0 || j < 0 || i >= cx || j >= cz ? 255 : prov[j * cx + i]);
  return map.def.provinces.map((_, p) => {
    const next = new Map<number, number[]>();
    const add = (a: number, b: number, c: number, d: number): void => {
      const k = b * (cx + 1) + a;
      (next.get(k) ?? next.set(k, []).get(k)!).push(d * (cx + 1) + c);
    };
    for (let j = 0; j < cz; j++)
      for (let i = 0; i < cx; i++) {
        if (at(i, j) !== p) continue;
        if (at(i, j - 1) !== p) add(i, j, i + 1, j);
        if (at(i + 1, j) !== p) add(i + 1, j, i + 1, j + 1);
        if (at(i, j + 1) !== p) add(i + 1, j + 1, i, j + 1);
        if (at(i - 1, j) !== p) add(i, j + 1, i, j);
      }
    const loops: Pt[][] = [];
    for (const [k0] of next)
      while (next.get(k0)?.length) {
        const L: Pt[] = [];
        let k = k0;
        for (;;) {
          L.push([(k % (cx + 1)) * COARSE, Math.floor(k / (cx + 1)) * COARSE]);
          const n = next.get(k)?.pop();
          if (n === undefined || n === k0) break;
          k = n;
        }
        if (L.length > 7) loops.push(soften(soften(L.filter((q, i) => {
          const a = L[(i + L.length - 1) % L.length];
          const b = L[(i + 1) % L.length];
          return (q[0] - a[0]) * (b[1] - q[1]) !== (q[1] - a[1]) * (b[0] - q[0]) || i % 4 === 0;
        }))));
      }
    return loops;
  });
}
function soften(L: Pt[]): Pt[] {
  const out: Pt[] = [];
  L.forEach((a, i) => {
    const b = L[(i + 1) % L.length];
    out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
  });
  return out;
}
