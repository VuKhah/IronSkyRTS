/** Trận tự do phải công bằng: viết nửa phía tây, nửa phía đông là bản quay 180 độ. */
import type { LinkDef, MapDef, ProvinceDef, Pt, StructDef } from "../../sim/mapdef";

/** Vùng và công trình nằm đúng tâm thì chỉ có một. Nơi có tên riêng ở phía đông thì ghi trong names (theo id phía tây). */
export function mirror(half: MapDef, names: Record<string, string>): MapDef {
  const { w, h } = half;
  const P = ([x, z]: Pt): Pt => [w - x, h - z];
  const mid = (a: { x: number; z: number }): boolean => Math.abs(a.x * 2 - w) < 1 && Math.abs(a.z * 2 - h) < 1;
  const twin = <T extends { id: string; x: number; z: number }>(a: T): T => ({ ...a, id: `${a.id}-d`, x: w - a.x, z: h - a.z });
  const flip = (o: number): 0 | 1 | -1 => (o < 0 ? -1 : o ? 0 : 1);
  const lines = (L: Pt[][] | undefined): Pt[][] | undefined => L?.flatMap((l) => (l.every((p, i) => { const q = P(l[l.length - 1 - i]); return Math.abs(p[0] - q[0]) < 1 && Math.abs(p[1] - q[1]) < 1; }) ? [l] : [l, l.map(P)]));
  const provinces: ProvinceDef[] = half.provinces.flatMap((p) => (mid(p) ? [p] : [p, { ...twin(p), name: names[p.id] ?? p.name, owner: flip(p.owner) } as ProvinceDef]));
  const structs: StructDef[] = (half.structs ?? []).flatMap((s) => (mid(s) ? [s] : [s, { ...twin(s), name: names[s.id], side: flip(s.side) }]));
  const links: LinkDef[] = (half.links ?? []).flatMap((l) => [l, { ...l, a: `${l.a}-d`, b: `${l.b}-d`, pts: l.pts?.map(P) }]);
  return {
    ...half,
    sym: true,
    provinces,
    structs,
    links,
    roads: lines(half.roads),
    rails: lines(half.rails),
    rivers: half.rivers?.flatMap((r) => lines([r.pts])!.map((pts) => ({ ...r, pts }))),
    bridges: half.bridges?.flatMap((b) => (mid(b) ? [b] : [b, { ...twin(b), name: names[b.id] ?? b.name }])),
    sea: lines(half.sea),
    islands: half.islands?.flatMap((i) => (mid({ x: i[0], z: i[1] }) ? [i] : [i, [w - i[0], h - i[1], i[2]] as [number, number, number]]))
  };
}
