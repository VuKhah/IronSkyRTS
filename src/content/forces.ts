/** GÓI KHỞI ĐẦU: năm đơn vị lớn có sẵn khi vào trận tự do. Ba gói ngang giá, khác cách đánh. */
import { addStruct } from "../sim/bases";
import { addDivision } from "../sim/spawn";
import type { Pack, Side } from "../sim/types";
import type { World } from "../sim/world";
import { EFFECTS } from "./effects";
import { GENERALS } from "./generals";
import { pct } from "./words";

export const PACKS: Record<Exclude<Pack, "none">, { name: string; about: string; perk: string; money: number }> = {
  mech: { name: "Cơ giới", about: "Bốn sư đoàn đủ quân, một không đoàn. Ít tiền.", perk: `Toàn quân đi nhanh hơn ${pct(EFFECTS.packMech.pace)}.`, money: 200 },
  garrison: { name: "Đồn trú", about: "Bốn sư đoàn nhỏ, một không đoàn, tháp pháo dựng sẵn, nhiều tiền.", perk: `Đứng trên đất mình thì đỡ đòn tốt hơn ${pct(-EFFECTS.packGarrison.guard)}.`, money: 760 },
  landing: { name: "Đổ bộ", about: "Một sư đoàn dù, ba sư đoàn vừa, một không đoàn lớn. Có biển thì thêm hai tàu.", perk: `Bắn mạnh hơn ${pct(EFFECTS.packLanding.atk)}.`, money: 420 }
};
const LAND: Record<Exclude<Pack, "none">, [template: string, size: number][]> = {
  mech: [["armor", 1], ["mixed", 1], ["mixed", 1], ["infantry", 1]],
  garrison: [["infantry", 0.7], ["mixed", 0.7], ["infantry", 0.7], ["mixed", 0.7]],
  landing: [["para", 1], ["mixed", 0.8], ["armor", 0.8], ["infantry", 0.8]]
};

/** generals: tướng muốn mang theo. Thiếu người thì sĩ quan trực thay. */
export function deploy(w: World, side: Side, pack: Exclude<Pack, "none">, generals: readonly string[]): void {
  const land = generals.filter((g) => GENERALS[g]?.branch === "land");
  const sea = generals.find((g) => GENERALS[g]?.branch === "sea") ?? "Duty Officer";
  const air = generals.find((g) => GENERALS[g]?.branch === "air") ?? "Duty Officer";
  const own = w.provs.filter((p) => p.owner === side);
  const home = own.find((p) => p.kind === "base") ?? own[0];
  const out = own.filter((p) => p !== home);
  // hai phe soi gương nhau: lệch chỗ đứng cũng phải soi gương
  const m = side ? -1 : 1;
  const n0 = side ? 101 : 1;
  LAND[pack].forEach(([template, size], i) => {
    const p = i < 3 && out.length ? out[i % out.length] : home;
    const again = i < 3 && out.length ? Math.floor(i / out.length) : 0;
    addDivision(w, { side, template, size, name: `Sư đoàn ${n0 + i}`, general: land[i] ?? "Duty Officer", x: p.x + m * (again ? -40 : 6), z: p.z + m * (again ? 34 : 4), prov: p.id });
  });
  const base = w.structs.find((s) => s.side === side && s.kind === "airbase");
  const big = pack === "landing";
  w.air.addWing({ side, name: `Không đoàn ${n0}`, general: air, base: base?.sid, falcon: big ? 5 : 4, valk: big ? 4 : 3 });
  if (pack === "garrison")
    for (const p of out) addStruct(w, { id: `thap-${side}-${p.id}`, kind: "tower", x: p.x + m * 34, z: p.z + m * 8, side });
  if (w.navy) {
    const port = w.structs.find((s) => s.side === side && s.kind === "port");
    if (port) w.navy.addFleet({ side, name: side ? "Hạm đội Đỏ" : "Hạm đội Xanh", general: sea, ships: big ? ["battleship", "gunship", "frigate", "aaship", "missile", "sub"] : ["gunship", "frigate", "aaship", "sub"], x: port.x + m * 60, z: port.z });
  }
}
