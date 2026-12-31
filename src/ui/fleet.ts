/** Bảng hạm đội và bảng tàu địch. Không chọn tàu nào thì lệnh là cho cả đội; bấm vào một ô tàu thì lệnh chỉ cho tàu đó. */
import type { HullId } from "../content/ships";
import type { FleetAct, Fleet, Ship } from "../sim/naval";
import { bearing } from "../sim/naval";
import type { Aim } from "./board";
import { placeOf } from "./desk";
import { btn, el, ic, mmss } from "./dom";
import type { Hud } from "./hud";
import { face } from "./portrait";

/** bóng tàu nhìn ngang, mỗi lớp một dáng */
const SHAPE: Record<HullId, string> = {
  frigate: '<path d="M1 11h22l-3 4H4z" fill="currentColor"/><path d="M8 11V7h7v4M11 7V3"/>',
  gunship: '<path d="M1 11h22l-3 4H4z" fill="currentColor"/><path d="M8 11V8h6v3M5 9H1M19 9h4"/>',
  missile: '<path d="M1 11h22l-3 4H4z" fill="currentColor"/><path d="M9 11V8h5v3M5 9l-3-5M20 9l2-5"/>',
  battleship: '<path d="M0 10h24l-3 5H3z" fill="currentColor"/><path d="M8 10V5h7v5M11 5V1M6 8H1M18 8h5" stroke-width="2.4"/>',
  aaship: '<path d="M1 11h22l-3 4H4z" fill="currentColor"/><path d="M9 11V6h6v5M4 6c3-5 13-5 16 0"/>',
  carrier: '<path d="M0 8h24l-3 7H3z" fill="currentColor"/><path d="M15 8V4h4v4"/>',
  sub: '<path d="M2 11c0-3 4-3 8-3h6c4 0 6 1 6 3s-2 3-6 3H8c-4 0-6-1-6-3z" fill="currentColor"/><path d="M10 8V4h4v4"/>',
  tanker: '<path d="M1 10h22l-2 5H4z" fill="currentColor"/><path d="M3 10V5h4v5M10 8h3M16 8h3"/>',
  transport: '<path d="M1 9h22l-4 6H3z" fill="currentColor"/><path d="M4 9V5h4v4"/>'
};
const ACT: Record<FleetAct, string> = { go: "Đang đi tới", attack: "Tấn công", guard: "Giữ vùng nước", port: "Về", netAir: "Giăng lưới phòng không", hunt: "Săn tàu ngầm quanh", fire: "Bắn vào" };

const team = (h: Hud, f: Fleet): Ship[] => f.ships.map((i) => h.d.w.navy!.ships[i]);
/** tàu địch đang biết, gần chỗ bấm nhất */
export function shipNear(h: Hud, x: number, z: number, r = 26): number {
  let best = -1;
  let m = r;
  for (const c of h.d.w.navy!.known[h.d.me].values()) {
    const d = Math.hypot(c.x - x, c.z - z);
    if (d < m && !h.d.w.peace.has(h.d.w.navy!.ships[c.id].nation)) {
      m = d;
      best = c.id;
    }
  }
  return best;
}
/** Đi tới một chỗ; bấm trúng tàu địch là đánh tàu đó. */
export function sendFleet(h: Hud, f: Fleet, x: number, z: number, act: FleetAct = "go"): void {
  const { w } = h.d;
  const foe = act === "go" || act === "attack" ? shipNear(h, x, z) : -1;
  const one = h.note >= 0 ? w.navy!.ships[h.note] : null;
  if (one && one.fleet === f.id && one.hp > 0) h.d.order({ k: "ship", id: one.id, act: foe >= 0 ? "attack" : act === "fire" ? "fire" : "go", x, z, ship: foe >= 0 ? foe : undefined });
  else h.d.order({ k: "fleet", f: f.id, act: foe >= 0 ? "attack" : act, x, z, ship: foe >= 0 ? foe : undefined });
  h.d.sound("lenh");
}
function aim(h: Hud, f: Fleet, act: FleetAct, text: string, r?: number): void {
  const { w } = h.d;
  const a: Aim = {
    text, from: f.c, color: act === "attack" || act === "fire" ? "#ff9a8c" : "#8fd0ff", r,
    label: (x, z) => {
      const e = act === "go" || act === "attack" ? shipNear(h, x, z) : -1;
      if (e >= 0) return `Đánh ${w.navy!.ships[e].H.short}`;
      return act === "fire" || w.navy!.sea.at(x, z) > 0 ? placeOf(w, x, z) : "Trên bờ";
    },
    pick: (x, z) => {
      if (act !== "fire" && w.navy!.sea.at(x, z) <= 0) return h.toast("Tàu không lên bờ được.");
      h.endAim();
      sendFleet(h, f, x, z, act);
    }
  };
  h.startAim(a);
}

export function fleetPanel(h: Hud, id: number): { cls: string; nodes: HTMLElement[] } | null {
  const { w, me } = h.d;
  const f = w.navy?.fleets[id];
  if (!f || f.dead) return null;
  const L = team(h, f);
  const up = L.filter((s) => s.hp > 0);
  const one = h.note >= 0 && up.some((s) => s.id === h.note) ? w.navy!.ships[h.note] : null;
  const O = f.order;
  const foe = O.ship >= 0 ? w.navy!.ships[O.ship] : null;
  const what = `${ACT[O.act]} ${foe ? (foe.side === me ? `cùng ${foe.name}` : foe.H.short) : placeOf(w, O.x, O.z)}`;
  const tuong = el("div", "m m-tuong", `<figure>${face(f.general, 84)}<figcaption>${f.general}</figcaption></figure>`);
  const ten = el("div", "m m-ten", `<h2>${f.name}</h2><small>${what}${f.doing ? `. <b>${f.doing}</b>` : ""}</small>`);
  if (!h.thin) ten.append(el("div", "buff", `<span>${up.length} trên ${L.length} tàu còn nổi</span>${up.some((s) => s.jam > w.t) ? '<span class="xau">Có tàu kẹt bánh lái</span>' : ""}${up.some((s) => s.fire > 0.1) ? '<span class="xau">Có tàu đang cháy</span>' : ""}`));
  const quan = el("div", "m m-quan");
  const luoi = el("div", "luoi tau");
  for (const s of L) {
    const k = Math.max(0, s.hp / s.hp0);
    luoi.append(btn(`<svg viewBox="0 0 24 16" fill="none" stroke="currentColor" stroke-width="1.8">${SHAPE[s.kind]}</svg><u>${[0, 1, 2].map((i) => `<b class="${k > i / 3 + 0.04 ? "s" : ""}"></b>`).join("")}</u>`, () => {
      if (s.hp <= 0) return h.toast(`${s.name} đã chìm.`);
      h.note = h.note === s.id ? -1 : s.id;
      h.refresh();
    }, `${s.hp > 0 ? "" : "het"} ${w.t - s.hitAt < 4 ? "danh" : ""} ${h.note === s.id ? "chon" : ""}`, `${s.name}, ${s.H.name}`));
  }
  const doing = one ? (one.own ? { go: "Đi riêng", attack: "Đánh mục tiêu riêng", fire: "Bắn vào chỗ được chỉ", stop: "Dừng máy", port: "Về cảng" }[one.own.act] : one.H.dives ? { go: "Đang đi", lurk: "Nằm im rình", flee: "Lẩn đi", load: "Nạp ngư lôi" }[one.mood] : "Theo đội") : "";
  quan.append(luoi, el("small", "ghi", one ? `<b>${one.name}</b>, ${one.H.name}. ${doing}. ${one.H.tubes ? `${one.torps} loạt ngư lôi` : ""}${one.H.waves ? `${one.H.tubes ? ", " : ""}${one.waves} đợt tên lửa` : ""}` : "Bấm một tàu để ra lệnh riêng cho nó"));
  const lenh = el("div", "m m-lenh");
  if (f.side === me) {
    const wet = up.some((s) => !s.H.dives);
    if (one) {
      lenh.append(btn("Đi tới", () => aim(h, f, "go", `${one.name} đi đâu? Bấm vào tàu địch là đánh`), "chinh"));
      if (one.H.range || one.H.waves) lenh.append(btn("Bắn vào", () => aim(h, f, "fire", `${one.name} bắn vào đâu?`, 14)));
      lenh.append(btn(one.own ? "Theo lại đội" : "Dừng máy", () => (h.d.order({ k: "ship", id: one.id, act: one.own ? "free" : "stop" }), h.d.sound("lenh"))));
      lenh.append(btn("Về cảng", () => (h.d.order({ k: "ship", id: one.id, act: "port" }), h.d.sound("lenh"))));
    } else {
      const a = btn("Tấn công", () => aim(h, f, "attack", `${f.name} đánh vào đâu? Chọn vùng nước hoặc tàu địch`), "chinh");
      a.dataset.chi = "attack";
      const g = btn("Điều tới", () => aim(h, f, "go", `${f.name} tới đâu?`));
      g.dataset.chi = "move";
      lenh.append(a, g, btn("Canh giữ", () => aim(h, f, "guard", `${f.name} giữ vùng nước nào?`, 60)), btn("Về cảng", () => (h.d.order({ k: "fleet", f: f.id, act: "port", x: f.c.x, z: f.c.z }), h.d.sound("lenh"))));
      const phu = el("div", "phu");
      if (wet) {
        phu.append(btn(ic("bay"), () => aim(h, f, "netAir", "Đứng yên giăng lưới phòng không ở đâu? Bắn nhanh hơn, nhưng dễ trúng ngư lôi", 60), "", "Giăng lưới phòng không: đứng yên, bắn nhanh hơn"));
        phu.append(btn(ic("ngam"), () => aim(h, f, "hunt", "Săn tàu ngầm quanh đâu?", 70), "", "Săn tàu ngầm quanh một chỗ"));
        phu.append(btn(ic("dan"), () => aim(h, f, "fire", "Bắn vào chỗ nào? Vùng nước nghi có địch, hoặc một nơi trên bờ", 20), "", "Bắn vào một chỗ, kể cả khi chưa thấy địch"));
      }
      lenh.append(phu);
    }
  }
  const con = el("div", "m m-con");
  con.append(h.minimap(f.c.x, f.c.z));
  return { cls: "sd hd", nodes: h.thin ? [tuong, ten, lenh, quan, con] : [tuong, ten, quan, lenh, con] };
}

/** Bảng một tàu địch đã thấy. */
export function hullPanel(h: Hud, id: number): { cls: string; nodes: HTMLElement[] } | null {
  const { w, me } = h.d;
  const N = w.navy!;
  const c = N.known[me].get(id);
  if (!c) return null;
  const s = N.ships[id];
  const age = w.t - c.t;
  const k = c.hp / s.hp0;
  const peace = w.peace.has(s.nation);
  const nodes = [el("div", "m m-hinh", `<svg class="i to" viewBox="0 0 24 16" fill="none" stroke="currentColor" stroke-width="1.6">${SHAPE[s.kind]}</svg>`), el("div", "m m-ten", `<h2>${s.H.name}</h2><small>${age < 4 ? "Đang thấy" : `Thấy ${mmss(age)} trước`}, gần ${placeOf(w, c.x, c.z)}. ${k > 0.75 ? "Còn nguyên" : k > 0.4 ? "Đã bị thương" : "Sắp chìm"}. ${s.H.about}</small>`)];
  if (peace) return { cls: "nho", nodes };
  const L = el("div", "m m-lenh");
  for (const f of N.fleets) {
    if (f.side !== me || f.dead) continue;
    const b = N.ships[f.flag];
    L.append(btn(`${f.name} đánh nó`, () => (h.d.order({ k: "fleet", f: f.id, act: "attack", x: c.x, z: c.z, ship: id }), h.d.sound("lenh")), "chinh", b ? `Nó ở ${bearing(b, c)}, cách ${(Math.hypot(b.x - c.x, b.z - c.z) / 100).toFixed(1).replace(".", ",")} km` : ""));
  }
  if (!s.H.dives) {
    for (const q of w.air.wings) if (q.side === me && !q.dead) L.append(btn(`${q.name} ném bom`, () => h.strike(q.id, { x: c.x, z: c.z, ship: id, name: s.H.short }), q.strike ? "cho" : ""));
    if (h.hasArsenal()) L.append(btn("4 tên lửa hành trình", () => h.cruise(4, { x: c.x, z: c.z, ship: id }), w.air.whyNoCruise(me, 4) ? "cho" : "", w.air.whyNoCruise(me, 4)));
  }
  nodes.push(L);
  return { cls: "nho", nodes };
}
