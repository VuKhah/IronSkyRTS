/** Bảng chi tiết của thứ đang chọn: sư đoàn, không đoàn, hạm đội, công trình, vùng, địch đã thấy. */
import { GENERALS, PLAN_NAME } from "../content/generals";
import { STRUCTS } from "../content/structures";
import { UNITS, type UnitKind } from "../content/units";
import { whyNot } from "../sim/orders";
import { SIZE_NAME } from "../sim/recon";
import { SUPPLY_KEYS, type Battalion, type Division } from "../sim/types";
import { CARGO_NAME } from "../sim/supply";
import { NATION, type Sel } from "./board";
import { odds, placeOf, SURE_COLOR } from "./desk";
import { btn, el, ic, mmss, num } from "./dom";
import { fleetPanel, hullPanel } from "./fleet";
import type { Hud } from "./hud";
import { CARGO_ICON, STRUCT_ICON } from "./icons";
import { face } from "./portrait";
import { row } from "./tabs";

const GLYPH: Record<UnitKind, string> = {
  tank: '<ellipse cx="12" cy="8" rx="9" ry="5"/>', ifv: '<path d="M2 2l20 12M22 2L2 14"/><ellipse cx="12" cy="8" rx="7" ry="4"/>', inf: '<path d="M2 2l20 12M22 2L2 14"/>',
  arty: '<circle cx="12" cy="8" r="4" fill="currentColor"/>', rocket: '<path d="M8 13V6l4-4 4 4v7M6 13h12"/>', aa: '<path d="M3 14c2-14 16-14 18 0"/>', hq: '<path d="M5 15V2h13v7H5"/>',
  heli: '<path d="M4 4l16 8V4L4 12z" fill="currentColor"/>'
};
/** Tiểu đoàn hiện thành ô: phần lính đi cùng xe không tính ô riêng. */
export const cells = (d: Division): Battalion[] => d.all.filter((b) => b.kind !== "hq" && !(b.kind === "inf" && b.mate));

/** Hiệu ứng của cả sư đoàn: cái nào nhiều tiểu đoàn cùng chịu thì đứng trước. */
function notes(h: Hud, d: Division): string {
  const { w } = h.d;
  const M = new Map<string, { n: number; v: number }>();
  let k = 0;
  for (const b of d.all) {
    if (!w.alive(b).length || b.kind === "hq") continue;
    k++;
    for (const [t, v] of b.notes) {
      const o = M.get(t) ?? { n: 0, v: 0 };
      o.n++;
      o.v += v;
      M.set(t, o);
    }
  }
  return [...M].filter(([t, o]) => o.n >= Math.max(1, k * 0.3) && t !== "Đủ lương").sort((a, b) => b[1].n * Math.abs(b[1].v) - a[1].n * Math.abs(a[1].v)).slice(0, 5)
    .map(([t, o]) => `<span class="${o.v < 0 ? "xau" : ""}">${o.v < 0 ? "−" : "+"} ${t}</span>`).join("");
}
const pips = (v: number, max: number, low = 1.5): string => `<span class="vach ${v <= low ? "it" : ""}">${Array.from({ length: 6 }, (_, i) => `<b class="${(v / max) * 6 > i + 0.15 ? "s" : ""}"></b>`).join("")}</span>`;

export function division(h: Hud, d: Division): HTMLElement[] {
  const { w, me } = h.d;
  const G = GENERALS[d.general];
  const mine = d.side === me;
  const tuong = el("div", "m m-tuong");
  const f1 = el("figure", "", `${face(d.general, 84)}<figcaption>${d.general}</figcaption>`);
  f1.title = G ? `${G.styleName}. ${G.about}` : "";
  tuong.append(f1);
  if (d.deputy) tuong.append(el("figure", "pho", `${face(d.deputy, 48)}<figcaption>${d.deputy}</figcaption>`));
  const plan = d.away ? "Đang trên đường tới" : d.plan ? PLAN_NAME[d.plan.k as keyof typeof PLAN_NAME] ?? d.plan.name : "";
  const goal = d.order.prov >= 0 ? w.provs[d.order.prov].name : placeOf(w, d.order.x, d.order.z);
  const what = d.order.k === "attack" ? `Tấn công ${goal}` : d.order.k === "retreat" ? `Rút về ${goal}` : d.order.stand ? `Tử thủ ${goal}` : `Giữ ${goal}`;
  const ten = el("div", "m m-ten", `<h2>${d.name}</h2><small>${what}${plan && plan !== what ? `. <b>${plan}</b>${d.plan?.phase ? `, ${d.plan.phase.toLowerCase()}` : ""}` : ""}</small>`);
  const tru = el("div", "tru", SUPPLY_KEYS.map((k, i) => (k === "missile" && !d.rk.length && !d.heli.length ? "" : `<span class="${d.sup[k] <= 1.5 ? "it" : ""}">${ic(CARGO_ICON[i])}${CARGO_NAME[i]}</span>${pips(d.sup[k], d.supMax)}`)).join(""));
  const buff = el("div", "buff", notes(h, d));
  if (h.thin) ten.append(buff);
  else ten.append(tru, buff);

  const quan = el("div", "m m-quan");
  const luoi = el("div", "luoi");
  const L = cells(d);
  const splitting = h.split?.d === d.id;
  for (let i = 0; i < Math.max(10, L.length); i++) {
    const b = L[i];
    if (!b) {
      luoi.append(el("i"));
      continue;
    }
    const n = w.alive(b).length;
    const men = b.mate ? w.alive(b.mate).length : 0;
    const on = splitting ? h.split!.bns.includes(b.id) : h.note === b.id;
    const c = btn(`<svg viewBox="0 0 24 16" fill="none" stroke="currentColor" stroke-width="2">${GLYPH[b.kind]}</svg><u>${Array.from({ length: 3 }, (_, k) => `<b class="${n / b.full >= (k + 1) / 3 - 0.05 ? "s" : ""}"></b>`).join("")}</u>`, () => {
      if (h.split?.d === d.id) {
        const S = h.split.bns;
        const q = S.indexOf(b.id);
        q >= 0 ? S.splice(q, 1) : S.length < 3 && n > 0 && S.push(b.id);
      } else h.note = h.note === b.id ? -1 : b.id;
      h.refresh();
    }, `${n ? "" : "het"} ${b.routed > w.t ? "chay" : b.hot ? "danh" : ""} ${on ? "chon" : ""}`, `${b.name}: ${UNITS[b.kind].name}, còn ${n} trên ${b.full}${men ? `, kèm ${men} lính` : ""}`);
    luoi.append(c);
  }
  const nb = w.bns[h.note];
  const ghi = el("small", "ghi", splitting ? `Chọn tối đa 3 tiểu đoàn (${h.split!.bns.length}/3)` : nb && nb.div === d ? `${nb.name}: ${UNITS[nb.kind].name}, còn ${w.alive(nb).length}/${nb.full}${nb.mate ? `, ${w.alive(nb.mate).length} lính` : ""}. ${nb.routed > w.t ? "Đang tan hàng" : nb.morale < 30 ? "Dao động" : nb.morale < 60 ? "Nao núng" : "Vững"}` : `Còn ${Math.round(d.strength * 100)}% quân. Bấm vào ô để xem`);
  quan.append(luoi, ghi);

  const lenh = el("div", "m m-lenh");
  if (mine) {
    const no = whyNot(w, d, me, true);
    const no2 = whyNot(w, d, me, false);
    if (d.away && h.canLand(d)) lenh.append(btn("Đổ bộ", () => h.aimLand(d), "chinh", "Chỉ một chỗ trên bờ để tàu ghé vào"));
    else if (splitting) {
      lenh.append(btn("Chọn nơi tới", () => h.aimSplit(), "chinh"), btn("Thôi", () => ((h.split = null), h.refresh())));
    } else {
      const a = btn("Tấn công", () => (no ? h.toast(no) : h.aimAttack(d)), `chinh ${no ? "cho" : ""}`);
      a.dataset.chi = "attack";
      const g = btn("Điều tới", () => (no2 ? h.toast(no2) : h.aimMove(d)), no2 ? "cho" : "");
      g.dataset.chi = "move";
      const s = btn("Tử thủ", () => (no2 ? h.toast(no2) : h.stand(d)), `${no2 ? "cho" : ""} ${d.order.stand ? "dang" : ""}`, "Không lùi, không tan hàng, giữ tới người cuối");
      s.dataset.chi = "stand";
      const r = btn("Rút về", () => (no2 ? h.toast(no2) : h.aimRetreat(d)), no2 ? "cho" : "");
      r.dataset.chi = "retreat";
      lenh.append(a, g, s, r);
      const phu = el("div", "phu");
      if (d.parent >= 0) phu.append(btn(ic("nhap"), () => h.d.order({ k: "merge", d: d.id }), "", "Nhập lại sư đoàn mẹ"));
      else phu.append(btn(ic("tach"), () => ((h.split = { d: d.id, bns: [] }), h.refresh()), "", "Tách một biệt đội tối đa ba tiểu đoàn"));
      if (h.canLand(d)) phu.append(btn(ic("tau"), () => h.aimLand(d), "", "Lên tàu, đổ bộ vào một bờ"));
      phu.append(btn(ic("doi"), () => h.changeGeneral(d), "", "Đổi tướng"));
      lenh.append(phu);
    }
  }
  const con = el("div", "m m-con");
  con.append(h.minimap(d.c.x, d.c.z));
  if (h.thin) {
    const t = el("div", "m m-tru");
    t.append(tru);
    return [tuong, ten, t, lenh, quan, con];
  }
  return [tuong, ten, quan, lenh, con];
}

export function wing(h: Hud, id: number): HTMLElement[] {
  const { w, me } = h.d;
  const K = w.air.wings[id];
  const cnt = (kind: "falcon" | "valk"): [number, number, number] => [w.air.ready(K, kind).length, K.planes.filter((p) => p.kind === kind && p.live).length, K.planes.filter((p) => p.kind === kind && p.ok).length];
  const [fr, fa, ft] = cnt("falcon");
  const [vr, va, vt] = cnt("valk");
  const tuong = el("div", "m m-tuong", `<figure>${face(K.general, 84)}<figcaption>${K.general}</figcaption></figure>`);
  const ten = el("div", "m m-ten", `<h2>${K.name}</h2><small>${K.strike ? `Đang đánh ${K.strike.aim.name}: ${K.strike.phase.toLowerCase()}` : K.cap ? `Canh trời ở ${placeOf(w, K.cap.x, K.cap.z)}, còn ${mmss(K.cap.until - w.t)}` : K.doing}</small>
    <div class="may-bay"><span>${ic("bay")}Falcon, tiêm kích</span><b>${fr} sẵn sàng, ${fa} đang bay</b><small>còn ${ft}</small><span>${ic("may")}Valkyrie, ném bom</span><b>${vr} sẵn sàng, ${va} đang bay</b><small>còn ${vt}</small></div>`);
  const lenh = el("div", "m m-lenh");
  if (K.side === me) {
    const no = w.air.stuck(K);
    lenh.append(btn("Không kích", () => (no ? h.toast(no) : K.strike ? h.toast("Đang có một đợt trên trời. Chờ họ về đã.") : h.aimStrike(id)), `chinh ${no || K.strike ? "cho" : ""}`), btn("Canh trời", () => (no ? h.toast(no) : h.aimCap(id)), no ? "cho" : ""));
    if (K.proposal) lenh.append(btn("Đọc tờ trình", () => h.openPaper(K.proposal!.id)));
  }
  const R = w.air.runway(K);
  const con = el("div", "m m-con");
  con.append(h.minimap(R.x, R.z));
  return [tuong, ten, lenh, con];
}

export function struct(h: Hud, i: number): HTMLElement[] {
  const { w, me } = h.d;
  const s = w.structs[i];
  const S = STRUCTS[s.kind];
  const mine = s.side === me;
  const state = s.gone ? "Đã mất hẳn" : s.built < 1 ? `Đang xây, xong ${Math.round(s.built * 100)}%` : !s.ok ? "Hư, ngừng hoạt động" : w.t < s.offUntil ? "Tạm ngừng" : s.hp < s.hp0 * 0.7 ? "Đang chạy, bị hư nhẹ" : "Đang chạy";
  const out = [el("div", "m m-hinh", ic(STRUCT_ICON[s.kind], "i to")), el("div", "m m-ten", `<h2>${s.name}</h2><small>${mine ? "Của ta" : s.side < 0 ? "Chưa của ai" : w.peace.has(s.nation) ? "Nước đứng ngoài" : "Của địch"}. ${state}. ${S.about}${s.note ? `<br><b>${s.note}</b>` : ""}</small>${mine && (s.kind === "depot" || s.kind === "station" || s.kind === "hq" || s.kind === "port") ? `<div class="ba kho4">${CARGO_ICON.map((c, k) => `<span>${ic(c)}${CARGO_NAME[k]} <b>${num(s.stock[k])}</b></span>`).join("")}</div>` : ""}`)];
  const lenh = el("div", "m m-lenh");
  if (mine) {
    if (s.kind === "hq" && w.rules.raise) lenh.append(btn("Lập sư đoàn", () => h.raise(), "chinh"));
    if (w.rules.build) lenh.append(btn("Xây thêm", () => h.openTab("xay")));
    lenh.append(btn("Xem hậu cần", () => h.openTab("hau")));
  } else if (s.side >= 0 && !w.peace.has(s.nation) && s.hp > 0) {
    for (const k of w.air.wings) if (k.side === me && !k.dead) lenh.append(btn(`${k.name} ném bom`, () => h.strike(k.id, { x: s.x, z: s.z, struct: s.i, name: s.name }), `chinh ${k.strike ? "cho" : ""}`));
    if (h.hasArsenal()) for (const n of [2, 4]) lenh.append(btn(`${n} tên lửa hành trình`, () => h.cruise(n, { x: s.x, z: s.z, struct: s.i }), w.air.whyNoCruise(me, n) ? "cho" : "", w.air.whyNoCruise(me, n)));
    if (s.prov >= 0) lenh.append(btn("Ai đánh được?", () => h.select({ k: "prov", id: s.prov })));
  }
  if (lenh.childElementCount) out.push(lenh);
  return out;
}

export function province(h: Hud, id: number): HTMLElement[] {
  const { w, me } = h.d;
  const P = w.provs[id];
  const peace = P.owner >= 0 && w.peace.has(P.nation);
  const own = P.owner === me;
  const kind = { city: "Thành phố", port: "Cảng", res: "Vùng tài nguyên", wild: "Đất trống", base: "Căn cứ chính" }[P.kind];
  const who = own ? "của ta" : P.owner < 0 ? "chưa ai giữ" : peace ? "của nước đứng ngoài" : "của địch";
  const out = [el("div", "m m-ten", `<h2><i class="cham" style="background:${P.owner < 0 ? "#b9b6a8" : NATION[P.nation]}"></i>${P.name}</h2><small>${kind}, ${who}.${w.rules.points ? ` Đáng ${P.value} điểm.` : ""}${P.taker >= 0 && P.hold > 0 ? ` <b>${P.taker === me ? "Ta" : "Địch"} đang chiếm.</b>` : ""} ${own ? "" : P.owner < 0 ? "Một tiểu đoàn vào giữ 20 giây là chiếm được." : peace ? "" : "Cần ba tiểu đoàn, giữ 20 giây không bị quấy."}</small>`)];
  const L = el("div", "m m-ai");
  const D = w.divs.filter((d) => d.side === me && !d.dead && !d.away).map((d) => ({ d, far: Math.hypot(d.c.x - P.x, d.c.z - P.z) })).sort((a, b) => a.far - b.far).slice(0, h.thin ? 3 : 4);
  for (const { d, far } of D) {
    const O = own || peace ? null : odds(w, d, P);
    const no = whyNot(w, d, me, !own);
    L.append(row({ pic: face(d.general, 36), title: `${d.name} <em>${d.general}</em>`, sub: `${(far / 100).toFixed(1).replace(".", ",")} km${O ? `, <b class="${SURE_COLOR[O.sure]}">${O.sure}</b>` : ""}`, act: [btn(own ? "Tới giữ" : "Đánh", () => (no ? h.toast(no) : own ? h.d.order({ k: "hold", d: d.id, prov: id }) : h.confirmAttack(d, id)), no ? "cho" : "")] }));
  }
  if (!peace || w.diplomacy) out.push(L);
  return out;
}

export function foe(h: Hud, id: number): HTMLElement[] {
  const { w, me } = h.d;
  const s = w.recon.sights[me].get(id);
  if (!s) return [el("div", "m m-ten", "<h2>Mất dấu</h2><small>Đã quá lâu không thấy.</small>")];
  const age = w.t - s.t;
  const parts = Object.entries(s.kinds).map(([k, n]) => `${n} ${k === "inf" ? "lính" : UNITS[k as UnitKind].name.toLowerCase()}`).join(", ");
  const ways = ["bắc", "đông bắc", "đông", "đông nam", "nam", "tây nam", "tây", "tây bắc"];
  const a = Math.round((((Math.PI - s.a) / (Math.PI * 2)) * 8 + 16) % 8) % 8;
  const out = [el("div", "m m-hinh", ic("dich", "i to")), el("div", "m m-ten", `<h2>Địch cỡ ${SIZE_NAME[s.size].toLowerCase()}</h2><small>Gần ${placeOf(w, s.x, s.z)}. ${age < 5 ? "Đang thấy" : `Thấy ${mmss(age)} trước, có thể đã đi nơi khác`}.${s.v > 0.8 ? ` Đang đi về hướng ${ways[a]}.` : " Đứng yên."}<br>Thấy được: ${parts || "chưa rõ"}.</small>`)];
  const lenh = el("div", "m m-lenh");
  if (w.rules.recon) lenh.append(btn("Soi lại chỗ này", () => h.d.order({ k: "scan", x: s.x, z: s.z }), "", "Cử máy bay quét, 10 quân phí"));
  for (const k of w.air.wings) if (k.side === me && !k.dead) lenh.append(btn(`${k.name} ném bom`, () => h.strike(k.id, { x: s.x, z: s.z, name: placeOf(w, s.x, s.z) }), `chinh ${k.strike ? "cho" : ""}`));
  const pr = w.map.provAt(s.x, s.z);
  if (pr !== 255) lenh.append(btn("Ai đánh được?", () => h.select({ k: "prov", id: pr })));
  out.push(lenh);
  return out;
}

/** Bảng nào cho thứ đang chọn; null là thứ đó không còn. */
export function panel(h: Hud, s: Sel): { cls: string; nodes: HTMLElement[] } | null {
  const { w } = h.d;
  if (s.k === "div") return w.divs[s.id] && !w.divs[s.id].dead ? { cls: "sd", nodes: division(h, w.divs[s.id]) } : null;
  if (s.k === "wing") return w.air.wings[s.id]?.dead ? null : { cls: "sd kd", nodes: wing(h, s.id) };
  if (s.k === "struct") return w.structs[s.id]?.gone ? null : { cls: "nho", nodes: struct(h, s.id) };
  if (s.k === "prov") return { cls: "nho vung", nodes: province(h, s.id) };
  if (s.k === "foe") return { cls: "nho", nodes: foe(h, s.id) };
  return s.k === "hull" ? hullPanel(h, s.id) : fleetPanel(h, s.id);
}
