/** Bảng hạm đội và bảng tàu địch. Không chọn tàu nào thì lệnh là cho cả đội; bấm vào một ô tàu thì lệnh chỉ cho tàu đó. */
import type { FleetAct, Fleet, Ship } from "../sim/naval";
import { bearing } from "../sim/naval";
import type { Aim } from "./board";
import { placeOf } from "./desk";
import { SHIP_TAGS } from "../content/ships";
import { cmd, el, mmss, mota, nhan, tile } from "./dom";
import type { Hud } from "./hud";
import { head } from "./panels";
import { pic } from "./pics";
import { face } from "./portrait";
import { shortName } from "./tabs";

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
  const part = up.reduce((a, q) => a + q.hp / q.hp0, 0) / L.length;
  const tuong = head(f.general, part);
  tuong.dataset.mo = mota(f.general, `Chỉ huy ${f.name}. Còn ${up.length}/${L.length} tàu.`);
  const doing = one ? (one.own ? { go: "Đi riêng", attack: "Đánh mục tiêu riêng", fire: "Bắn vào chỗ được chỉ", stop: "Dừng máy", port: "Về cảng" }[one.own.act] : one.H.dives ? { go: "Đang đi", lurk: "Nằm im rình", flee: "Lẩn đi", load: "Nạp ngư lôi" }[one.mood] : "Theo đội") : "";
  const ten = el("div", "m m-ten", one ? `<h2>${one.name}</h2><small>${one.H.name}. ${doing}</small>` : `<h2>${f.name}</h2><small>${what}</small>`);
  ten.dataset.mo = one ? mota(one.name, `${one.H.about}${one.H.tubes ? ` Còn ${one.torps} loạt ngư lôi.` : ""}${one.H.waves ? ` Còn ${one.waves} đợt tên lửa.` : ""}`) : mota(f.name, `${what}. ${f.doing || ""}`);
  const bad = [...(up.some((q) => q.jam > w.t) ? ["Kẹt bánh lái"] : []), ...(up.some((q) => q.fire > 0.1) ? ["Có tàu cháy"] : [])];
  if (bad.length) ten.append(el("div", "buff", bad.map((q) => `<span class="xau">${q}</span>`).join("")));
  const quan = el("div", "m luoi tau");
  for (const s of L) {
    const k = Math.max(0, s.hp / s.hp0);
    const t = tile({ pic: pic("ship_" + s.kind), c: `${s.hp > 0 ? "" : "het"} ${w.t - s.hitAt < 4 ? "danh" : ""}`, on: h.note === s.id, mo: mota(s.name, `${s.H.name}. ${s.hp > 0 ? `Còn ${Math.round(k * 100)}%. Bấm để ra lệnh riêng cho tàu này.` : "Đã chìm."}`), f: () => {
      if (s.hp <= 0) return h.toast(`${s.name} đã chìm.`);
      h.note = h.note === s.id ? -1 : s.id;
      h.refresh();
    } });
    t.append(el("u", "", [0, 1, 2].map((i) => `<b class="${k > i / 3 + 0.04 ? "s" : ""}"></b>`).join("")));
    quan.append(t);
  }
  const lenh = el("div", "m m-lenh");
  if (f.side === me) {
    const wet = up.some((s) => !s.H.dives);
    const now = (o: Parameters<Hud["d"]["order"]>[0]) => (): void => (h.d.order(o), h.d.sound("lenh"));
    if (one) {
      lenh.append(cmd("toi", "Đi tới", () => aim(h, f, "go", `${one.name} đi đâu? Bấm vào tàu địch là đánh`), { c: "chinh", mo: "Bấm vào nước là đi, bấm vào tàu địch là đánh." }));
      if (one.H.range || one.H.waves) lenh.append(cmd("danh", "Bắn vào", () => aim(h, f, "fire", `${one.name} bắn vào đâu?`, 14), { mo: "Bắn vào một chỗ, kể cả khi chưa thấy địch." }));
      lenh.append(cmd(one.own ? "nhap" : "dung", one.own ? "Theo đội" : "Dừng máy", now({ k: "ship", id: one.id, act: one.own ? "free" : "stop" })), cmd("neo", "Về cảng", now({ k: "ship", id: one.id, act: "port" })));
    } else {
      lenh.append(
        cmd("danh", "Tấn công", () => aim(h, f, "attack", `${f.name} đánh vào đâu? Chọn vùng nước hoặc tàu địch`), { c: "chinh", chi: "attack", mo: "Chọn vùng nước hoặc tàu địch." }),
        cmd("toi", "Điều tới", () => aim(h, f, "go", `${f.name} tới đâu?`), { chi: "move" }),
        cmd("mat", "Canh giữ", () => aim(h, f, "guard", `${f.name} giữ vùng nước nào?`, 60), { mo: "Quanh quẩn giữ một vùng nước." }),
        cmd("neo", "Về cảng", now({ k: "fleet", f: f.id, act: "port", x: f.c.x, z: f.c.z }), { mo: "Về sửa chữa." })
      );
      if (wet)
        lenh.append(
          cmd("bay", "Lưới trời", () => aim(h, f, "netAir", "Đứng yên giăng lưới phòng không ở đâu? Bắn nhanh hơn, nhưng dễ trúng ngư lôi", 60), { c: "phu", mo: "Đứng yên giăng lưới phòng không: bắn nhanh hơn, nhưng dễ trúng ngư lôi." }),
          cmd("ngam", "Săn ngầm", () => aim(h, f, "hunt", "Săn tàu ngầm quanh đâu?", 70), { c: "phu", mo: "Lùng tàu ngầm quanh một chỗ." }),
          cmd("dan", "Bắn vào", () => aim(h, f, "fire", "Bắn vào chỗ nào? Vùng nước nghi có địch, hoặc một nơi trên bờ", 20), { c: "phu", mo: "Bắn vào một chỗ trên biển hay trên bờ, kể cả khi chưa thấy địch." })
        );
    }
  }
  const con = el("div", "m m-con");
  con.append(h.minimap(f.c.x, f.c.z));
  return { cls: "sd hd khung-tuong", nodes: [tuong, ten, quan, lenh, con] };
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
  const hinh = el("div", "m m-hinh tau", `${pic("ship_" + s.kind)}<span class="muc do"><i style="width:${Math.round(k * 100)}%"></i></span>`);
  hinh.dataset.mo = mota(s.H.name, s.H.about + nhan(s.H.tags ?? SHIP_TAGS));
  const nodes = [hinh, el("div", "m m-ten", `<h2>${s.H.name}</h2><small>${age < 4 ? "Đang thấy" : `Thấy ${mmss(age)} trước`}, gần ${placeOf(w, c.x, c.z)}. ${k > 0.75 ? "Còn nguyên" : k > 0.4 ? "Đã bị thương" : "Sắp chìm"}.</small>`)];
  if (peace) return { cls: "nho", nodes };
  const L = el("div", "m m-lenh");
  for (const f of N.fleets) {
    if (f.side !== me || f.dead) continue;
    const b = N.ships[f.flag];
    L.append(tile({ pic: face(f.general, 48), cap: shortName(f.name), c: "the", mo: mota(`${f.name} đánh nó`, b ? `Nó ở ${bearing(b, c)}, cách ${(Math.hypot(b.x - c.x, b.z - c.z) / 100).toFixed(1).replace(".", ",")} km.` : ""), f: () => (h.d.order({ k: "fleet", f: f.id, act: "attack", x: c.x, z: c.z, ship: id }), h.d.sound("lenh")) }));
  }
  if (!s.H.dives) {
    for (const q of w.air.wings) if (q.side === me && !q.dead) L.append(tile({ pic: pic("valk"), cap: shortName(q.name), mo: mota(`${q.name} ném bom`), f: () => h.strike(q.id, { x: c.x, z: c.z, ship: id, name: s.H.short }) }));
    const no = h.noRig(c);
    if (h.hasRig()) L.append(tile({ pic: pic("cruise"), cap: "Quỹ đạo", no, mo: mota("Xe Tên lửa Quỹ đạo", "Rơi vào chỗ tàu đang đứng lúc phóng. Tàu chạy thì trượt.", { no }), f: () => (no ? h.toast(no) : h.orbit({ x: c.x, z: c.z, ship: id, name: s.H.short })) }));
  }
  nodes.push(L);
  return { cls: "nho", nodes };
}
