/** Bảng chi tiết của thứ đang chọn: sư đoàn, không đoàn, hạm đội, công trình, vùng, địch đã thấy. */
import { RECON } from "../content/recon";
import { MORALE } from "../content/effects";
import { GENERALS } from "../content/generals";
import { STRUCTS } from "../content/structures";
import { UNITS, type UnitKind } from "../content/units";
import { whyNot } from "../sim/orders";
import { BASE_TIME, DETACH, NEED_ENEMY, NEED_FREE, TAKE_TIME } from "../content/rules";
import { ORBITAL } from "../content/strategic";
import { cap, far, long, word } from "../content/words";
import { SIZE_NAME } from "../sim/recon";
import { SUPPLY_KEYS, type Battalion, type Division } from "../sim/types";
import { CARGO_NAME } from "../sim/supply";
import { NATION, type Sel } from "./board";
import { odds, placeOf, SURE_COLOR } from "./desk";
import { cmd, el, ic, mmss, mota, num, tile } from "./dom";
import { fleetPanel, hullPanel } from "./fleet";
import type { Hud } from "./hud";
import { CARGO_ICON } from "./icons";
import { pic } from "./pics";
import { backOf, bust, face } from "./portrait";
import { planOf, shortName } from "./tabs";

/** Tiểu đoàn hiện thành ô: phần lính đi cùng xe không tính ô riêng. */
export const cells = (d: Division): Battalion[] => d.all.filter((b) => b.kind !== "hq" && !(b.kind === "inf" && b.mate));

/** Hiệu ứng của cả sư đoàn: cái nào nhiều tiểu đoàn cùng chịu thì đứng trước. Hiện cái nặng nhất, còn lại đọc trong ô mô tả. */
function notes(h: Hud, d: Division): HTMLElement {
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
  const L = [...M].filter(([t, o]) => o.n >= Math.max(1, k * 0.3) && t !== "Đủ lương").sort((a, b) => b[1].n * Math.abs(b[1].v) - a[1].n * Math.abs(a[1].v));
  const one = ([t, o]: [string, { v: number }]): string => `<span class="${o.v < 0 ? "xau" : ""}">${t}</span>`;
  const e = el("div", "buff", L.slice(0, 1).map(one).join("") + (L.length > 1 ? `<span class="con-nua">+${L.length - 1}</span>` : ""));
  if (L.length) e.dataset.mo = `<b>Đang chịu ảnh hưởng</b><p>${L.slice(0, 9).map(([t, o]) => `${o.v < 0 ? "−" : "+"} ${t}`).join("<br>")}</p>`;
  return e;
}
/** Ảnh tướng, thanh sức quân dưới ảnh, phó tướng nép ở góc. */
export function head(who: string, k: number, deputy = ""): HTMLElement {
  const t = el("div", "m m-tuong", `<i class="quang" style="--mau:${backOf(who)}"></i>${bust(who)}${deputy ? face(deputy, 40) : ""}<span class="bien-ten"><b>${who}</b><span class="muc ${k < 0.5 ? "do" : ""}"><i style="width:${Math.round(k * 100)}%"></i></span></span>`);
  const G = GENERALS[who];
  t.dataset.mo = mota(who, G ? `${G.styleName}. ${G.about}` : "", { no: deputy ? `Phó tướng: ${deputy}.` : "" });
  return t;
}
const col = (c: string, L: HTMLElement[]): HTMLElement => {
  const d = el("div", c);
  d.append(...L);
  return d;
};

export function division(h: Hud, d: Division): HTMLElement[] {
  const { w, me } = h.d;
  const mine = d.side === me;
  const goal = d.order.prov >= 0 ? w.provs[d.order.prov].name : placeOf(w, d.order.x, d.order.z);
  const what = d.order.k === "attack" ? `Tấn công ${goal}` : d.order.k === "retreat" ? `Rút về ${goal}` : d.order.stand ? `Tử thủ ${goal}` : `Giữ ${goal}`;
  const plan = planOf(d);
  const ten = el("div", "m m-ten", `<h2>${d.name}</h2><small>${what}</small>`);
  ten.dataset.mo = mota(d.name, `${d.general} chỉ huy. ${what}.${plan ? ` ${plan}${d.plan?.phase ? `, ${d.plan.phase.toLowerCase()}` : ""}.` : ""} Còn ${Math.round(d.strength * 100)}% quân.`);
  const tru = col("m tru", SUPPLY_KEYS.flatMap((k, i) => {
    if (k === "missile" && !d.rk.length && !d.heli.length) return [];
    const v = d.sup[k] / d.supMax;
    const e = el("span", d.sup[k] <= 1.5 ? "it" : "", `${ic(CARGO_ICON[i])}<b><i style="width:${Math.round(v * 100)}%"></i></b>`);
    e.dataset.mo = mota(CARGO_NAME[i], `Còn ${Math.round(v * 100)}% dự trữ mang theo.`, { no: d.feeder < 0 ? "Đang ở ngoài tầm tiếp tế." : "" });
    return [e];
  }));
  ten.append(notes(h, d));

  const L = cells(d);
  const splitting = h.split?.d === d.id;
  const quan = col(`m luoi ${splitting ? "dang-tach" : ""}`, L.map((b) => {
    const n = w.alive(b).length;
    const men = b.mate ? w.alive(b.mate).length : 0;
    const state = !n ? "Đã mất" : b.routed > w.t ? "Đang tan hàng" : b.morale < MORALE.waver ? "Dao động" : b.morale < MORALE.shaky ? "Nao núng" : "Vững tinh thần";
    const t = tile({
      pic: pic(b.kind), c: `${n ? "" : "het"} ${b.routed > w.t ? "chay" : b.hot ? "danh" : ""}`, on: splitting ? h.split!.bns.includes(b.id) : undefined,
      mo: mota(b.name, `${UNITS[b.kind].name}, còn ${n}/${b.full}${men ? `, kèm ${men} lính` : ""}. ${state}.`, { tags: UNITS[b.kind].tags }),
      f: () => {
        if (h.split?.d !== d.id) return n ? h.to(b.c.x, b.c.z) : undefined;
        const S = h.split.bns;
        const q = S.indexOf(b.id);
        q >= 0 ? S.splice(q, 1) : S.length < 3 && n > 0 && S.push(b.id);
        h.refresh();
      }
    });
    t.append(el("u", "", Array.from({ length: 3 }, (_, k) => `<b class="${n / b.full >= (k + 1) / 3 - 0.05 ? "s" : ""}"></b>`).join("")));
    return t;
  }));

  const lenh = el("div", "m m-lenh");
  if (mine) {
    const no = whyNot(w, d, me, true);
    const no2 = whyNot(w, d, me, false);
    const or = (why: string, f: () => void) => (): void => (why ? h.toast(why) : f());
    const land = (): HTMLElement => cmd("tau", "Đổ bộ", () => h.aimLand(d), { mo: "Lên tàu, chỉ một chỗ trên bờ để tàu ghé vào." });
    if (d.away && h.canLand(d)) lenh.append(land());
    else if (splitting) lenh.append(el("p", "ghi", `Bấm chọn tối đa ${DETACH.bns} tiểu đoàn. Đã chọn <b>${h.split!.bns.length}</b>`), cmd("toi", "Chọn nơi tới", () => h.aimSplit(), { c: "chinh", no: h.split!.bns.length ? "" : "Chưa chọn tiểu đoàn nào." }), cmd("hong", "Thôi", () => ((h.split = null), h.refresh())));
    else {
      lenh.append(
        cmd("danh", "Tấn công", or(no, () => h.aimAttack(d)), { c: "chinh", no, chi: "attack", mo: "Chọn vùng để đánh. Kéo mũi tên từ ký hiệu sư đoàn cũng được." }),
        cmd("toi", "Điều tới", or(no2, () => h.aimMove(d)), { no: no2, chi: "move", mo: "Tới đứng ở một chỗ trên đất ta." }),
        cmd("khien", "Tử thủ", or(no2, () => h.stand(d)), { no: no2, chi: "stand", c: d.order.stand ? "dang" : "", mo: "Không lùi, không tan hàng, giữ tới người cuối." }),
        cmd("rut", "Rút về", or(no2, () => h.aimRetreat(d)), { no: no2, chi: "retreat", mo: "Bỏ chỗ này, về một vùng của ta." }),
        d.parent >= 0 ? cmd("nhap", "Nhập lại", () => h.d.order({ k: "merge", d: d.id }), { c: "phu", mo: "Về với sư đoàn mẹ." }) : cmd("tach", "Tách", () => ((h.split = { d: d.id, bns: [] }), h.refresh()), { c: "phu", mo: `Tách một biệt đội, tối đa ${word(DETACH.bns)} tiểu đoàn.` }),
        cmd("tuong", "Đổi tướng", () => h.changeGeneral(d), { c: "phu", mo: "Thay tướng chính hoặc chọn phó tướng." })
      );
      if (h.canLand(d)) lenh.append(land());
    }
  }
  return [head(d.general, d.strength, d.deputy ?? ""), ...h.call(d), ten, tru, quan, lenh, col("m m-con", [h.minimap(d.c.x, d.c.z)])];
}

export function wing(h: Hud, id: number): HTMLElement[] {
  const { w, me } = h.d;
  const K = w.air.wings[id];
  const craft = (kind: "falcon" | "valk", name: string, about: string): HTMLElement => {
    const of = K.planes.filter((p) => p.kind === kind);
    const fly = of.filter((p) => p.live).length;
    const ok = of.filter((p) => p.ok).length;
    const e = el("div", "loai-may", `${pic(kind)}<b>${w.air.ready(K, kind).length}<small>/${ok}</small></b>`);
    e.dataset.mo = mota(name, `${about} ${w.air.ready(K, kind).length} chiếc sẵn sàng, ${fly} đang bay, còn tất cả ${ok}.`);
    return e;
  };
  const all = K.planes.filter((p) => p.ok).length / Math.max(1, K.planes.length);
  const ten = el("div", "m m-ten", `<h2>${K.name}</h2><small>${K.strike ? `Đang đánh ${K.strike.aim.name}: ${K.strike.phase.toLowerCase()}` : K.cap ? `Canh trời ở ${placeOf(w, K.cap.x, K.cap.z)}, còn ${mmss(K.cap.until - w.t)}` : K.doing}</small>`);
  const lenh = el("div", "m m-lenh");
  if (K.side === me) {
    const no = w.air.stuck(K) || "";
    lenh.append(cmd("danh", "Không kích", () => (no ? h.toast(no) : h.aimStrike(id)), { c: "chinh", no, mo: "Chọn mục tiêu, hoặc một chỗ bất kỳ." }), cmd("mat", "Trinh sát", () => (no ? h.toast(no) : h.aimLook(id)), { no, mo: "Cử máy bay tới nhìn một chỗ rồi về. Muốn chọn từng chiếc thì mở bảng Không quân." }), cmd("bay", "Canh trời", () => (no ? h.toast(no) : h.aimCap(id)), { no, mo: "Tiêm kích bay vòng che một vùng." }));
    const back = h.canRecall(id) ? "" : "Không có máy bay nào để gọi về.";
    lenh.append(cmd("rut", "Gọi về", () => (back ? h.toast(back) : h.recall(id)), { no: back, mo: "Bỏ đợt đang bay, thôi canh trời." }));
  }
  const R = w.air.runway(K);
  return [head(K.general, all), ...h.call(K), ten, col("m doi-may", [craft("falcon", "Falcon", "Tiêm kích, dập phòng không."), craft("valk", "Valkyrie", "Ném bom.")]), lenh, col("m m-con", [h.minimap(R.x, R.z)])];
}

export function struct(h: Hud, i: number): HTMLElement[] {
  const { w, me } = h.d;
  const s = w.structs[i];
  const S = STRUCTS[s.kind];
  const mine = s.side === me;
  const state = s.gone ? "Đã mất hẳn" : s.built < 1 ? `Đang xây, xong ${Math.round(s.built * 100)}%` : !s.ok ? "Hư, ngừng hoạt động" : w.t < s.offUntil ? "Tạm ngừng" : s.hp < s.hp0 * 0.7 ? "Bị hư nhẹ" : "Đang chạy";
  const hinh = el("div", "m m-hinh", `${s.kind === "decoy" ? ic("hoi", "i bu") : pic("ct_" + s.kind)}<span class="muc ${s.hp < s.hp0 * 0.5 ? "do" : ""}"><i style="width:${Math.round(Math.max(0, s.hp / s.hp0) * 100)}%"></i></span>`);
  hinh.dataset.mo = mota(S.name, S.about, { tags: S.tags });
  const ten = el("div", "m m-ten", `<h2>${s.name}</h2><small>${mine ? "Của ta" : s.side < 0 ? "Chưa của ai" : w.peace.has(s.nation) ? "Nước đứng ngoài" : "Của địch"}. ${state}.${s.note ? ` <b>${s.note}</b>` : ""}</small>`);
  if (mine && (s.kind === "depot" || s.kind === "station" || s.kind === "hq" || s.kind === "port"))
    ten.append(col("hang-kho", CARGO_ICON.map((c, k) => { const e = el("span", "", `${ic(c)}<b>${num(s.stock[k])}</b>`); e.dataset.mo = mota(CARGO_NAME[k], "Đang có trong công trình này."); return e; })));
  const lenh = el("div", "m m-lenh");
  if (mine) {
    if (s.kind === "hq" && w.rules.raise) lenh.append(cmd("cong", "Lập SĐ", () => h.raise(), { c: "chinh", mo: "Lập một sư đoàn mới, tập hợp ở đây." }));
    if (s.kind === "arsenal") {
      const no = w.orbital.whyNotBuy(me);
      lenh.append(tile({ pic: pic("cruise"), cap: "Lắp xe", cost: ORBITAL.cost, no, mo: mota("Lắp Xe Tên lửa Quỹ đạo", `Xong sau ${ORBITAL.time} giây. Tối đa ${ORBITAL.max} xe.`, { cost: ORBITAL.cost, no }), f: () => (no ? h.toast(no) : h.d.order({ k: "launcher" })) }));
    }
    if (w.rules.build) lenh.append(cmd("xay", "Xây thêm", () => h.openTab("xay")));
    lenh.append(cmd("ray", "Hậu cần", () => h.openTab("hau")));
  } else if (s.side >= 0 && !w.peace.has(s.nation) && s.hp > 0) lenh.append(...strikes(h, { x: s.x, z: s.z, struct: s.i, name: s.name }), ...(s.prov >= 0 ? [cmd("quan", "Ai đánh?", () => h.select({ k: "prov", id: s.prov }), { mo: "Xem sư đoàn nào đánh được vùng này." })] : []));
  return [hinh, ten, lenh];
}
/** Các cách đánh từ xa vào một mục tiêu. */
function strikes(h: Hud, t: { x: number; z: number; name: string; struct?: number }): HTMLElement[] {
  const { w, me } = h.d;
  const L: HTMLElement[] = [];
  for (const k of w.air.wings) if (k.side === me && !k.dead) L.push(tile({ pic: pic("valk"), cap: shortName(k.name), mo: mota(`${k.name} ném bom`, "Xem trước đường bay và khả năng mất máy bay."), f: () => h.strike(k.id, t) }));
  if (h.hasRig()) {
    const no = h.noRig(t);
    L.push(tile({ pic: pic("cruise"), cap: "Quỹ đạo", cost: ORBITAL.shot, no, mo: mota("Xe Tên lửa Quỹ đạo", "Một quả lớn rơi thẳng xuống đây.", { cost: ORBITAL.shot, no }), f: () => (no ? h.toast(no) : h.orbit(t)) }));
  }
  return L;
}

/** Xe Tên lửa Quỹ đạo của ta. */
export function rig(h: Hud, id: number): HTMLElement[] {
  const { w, me } = h.d;
  const l = w.orbital.list[id];
  const no = w.orbital.why(me, id);
  const what = l.state === "raise" ? `Đang dựng bệ, phóng sau ${Math.ceil(l.until - w.t)} giây` : l.state === "fold" ? "Đang thu bệ" : l.state === "move" ? "Đang chạy" : no || "Sẵn sàng phóng";
  const hinh = el("div", "m m-hinh", `${pic("cruise")}<span class="muc ${l.hp < ORBITAL.hp * 0.5 ? "do" : ""}"><i style="width:${Math.round((l.hp / ORBITAL.hp) * 100)}%"></i></span>`);
  hinh.dataset.mo = mota("Xe Tên lửa Quỹ đạo", `Thuộc thẳng Tư lệnh, không tốn suất. Bắn tới mọi nơi cách xe hơn ${far(ORBITAL.near)}. Chỉ tên lửa phòng không ở gần mục tiêu chặn được.`);
  const ten = el("div", "m m-ten", `<h2>Xe Tên lửa Quỹ đạo</h2><small>Ở ${placeOf(w, l.x, l.z)}. ${what}. Kho còn ${Math.floor(w.sides[me].missiles)} quả.</small>`);
  const lenh = el("div", "m m-lenh");
  lenh.append(
    cmd("danh", "Phóng", () => (no ? h.toast(no) : h.aimRig(id, "fire")), { c: "chinh", no, mo: "Chọn mục tiêu. Kéo từ ký hiệu xe tới mục tiêu cũng được." }),
    l.state === "raise" ? cmd("hong", "Thôi phóng", () => h.rig(id, "stop"), { mo: "Hạ bệ xuống. Chưa phóng thì chưa mất gì." }) : cmd("toi", "Dời xe", () => h.aimRig(id, "move"), { mo: "Chạy tới một chỗ khác." })
  );
  return [hinh, ten, lenh];
}

export function province(h: Hud, id: number): HTMLElement[] {
  const { w, me } = h.d;
  const P = w.provs[id];
  const peace = P.owner >= 0 && w.peace.has(P.nation);
  const own = P.owner === me;
  const kind = { city: "Thành phố", port: "Cảng", res: "Vùng tài nguyên", wild: "Đất trống", base: "Căn cứ chính" }[P.kind];
  const who = own ? "của ta" : P.owner < 0 ? "chưa ai giữ" : peace ? "của nước đứng ngoài" : "của địch";
  const ten = el("div", "m m-ten", `<h2><i class="cham" style="background:${P.owner < 0 ? "#b9b6a8" : NATION[P.nation]}"></i>${P.name}${w.rules.points ? `<em>${P.value} điểm</em>` : ""}</h2><small>${kind}, ${who}.${P.taker >= 0 && P.hold > 0 ? ` <b>${P.taker === me ? "Ta" : "Địch"} đang chiếm.</b>` : ""}</small>`);
  ten.dataset.mo = mota(P.name, own ? "Đất của ta. Bấm một sư đoàn để điều tới giữ." : P.owner < 0 ? `${cap(word(NEED_FREE))} tiểu đoàn vào giữ ${long(TAKE_TIME)} là chiếm được.` : peace ? "Đánh vào là họ thành kẻ thù." : `Cần ${word(NEED_ENEMY)} tiểu đoàn, giữ ${long(P.kind === "base" ? BASE_TIME : TAKE_TIME)} không bị quấy.`);
  const D = w.divs.filter((d) => d.side === me && !d.dead && !d.away).map((d) => ({ d, far: Math.hypot(d.c.x - P.x, d.c.z - P.z) })).sort((a, b) => a.far - b.far).slice(0, 6);
  const L = D.map(({ d, far }) => {
    const O = own || peace ? null : odds(w, d, P);
    const no = whyNot(w, d, me, !own);
    const km = (far / 100).toFixed(1).replace(".", ",");
    return tile({ pic: face(d.general, 48), cap: `${shortName(d.name)}<small class="${O ? SURE_COLOR[O.sure] : ""}">${O ? O.sure : `${km} km`}</small>`, c: "the", no, mo: mota(`${d.name} ${own ? "tới giữ" : "đánh"} ${P.name}`, `${d.general}, cách ${km} km.${O ? ` ${O.sure}.` : ""}`, { no }), f: () => (no ? h.toast(no) : own ? h.d.order({ k: "hold", d: d.id, prov: id }) : h.confirmAttack(d, id)) });
  });
  return !peace || w.diplomacy ? [ten, col("m m-ai", L)] : [ten];
}

export function foe(h: Hud, id: number): HTMLElement[] {
  const { w, me } = h.d;
  const s = w.recon.sights[me].get(id);
  if (!s) return [el("div", "m m-ten", "<h2>Mất dấu</h2><small>Đã quá lâu không thấy.</small>")];
  const age = w.t - s.t;
  const ways = ["bắc", "đông bắc", "đông", "đông nam", "nam", "tây nam", "tây", "tây bắc"];
  const a = Math.round((((Math.PI - s.a) / (Math.PI * 2)) * 8 + 16) % 8) % 8;
  const ten = el("div", "m m-ten", `<h2><i class="cham" style="background:var(--dich)"></i>Địch cỡ ${SIZE_NAME[s.size].toLowerCase()}</h2><small>Gần ${placeOf(w, s.x, s.z)}, ${age < 5 ? "đang thấy" : `thấy ${mmss(age)} trước`}. ${s.v > 0.8 ? `Đang đi về hướng ${ways[a]}.` : "Đứng yên."}</small>`);
  const parts = col("m doi-may", Object.entries(s.kinds).slice(0, 6).map(([k, n]) => {
    const e = el("div", "loai-may dich-xe", `${pic(k)}<b>×${n}</b>`);
    e.dataset.mo = mota(UNITS[k as UnitKind].name, `Thấy được ${n}.`);
    return e;
  }));
  const lenh = el("div", "m m-lenh");
  if (w.rules.recon) lenh.append(tile({ pic: pic("scan"), cap: "Soi lại", cost: RECON.scan.cost, mo: mota("Soi lại chỗ này", "Cử máy bay quét.", { cost: RECON.scan.cost }), f: () => h.d.order({ k: "scan", x: s.x, z: s.z }) }));
  lenh.append(...strikes(h, { x: s.x, z: s.z, name: placeOf(w, s.x, s.z) }));
  const pr = w.map.provAt(s.x, s.z);
  if (pr !== 255) lenh.append(cmd("quan", "Ai đánh?", () => h.select({ k: "prov", id: pr }), { mo: "Xem sư đoàn nào đánh được vùng này." }));
  return [ten, parts, lenh];
}

/** Bảng nào cho thứ đang chọn; null là thứ đó không còn. */
export function panel(h: Hud, s: Sel): { cls: string; nodes: HTMLElement[] } | null {
  const { w } = h.d;
  if (s.k === "div") return w.divs[s.id] && !w.divs[s.id].dead ? { cls: "sd khung-tuong", nodes: division(h, w.divs[s.id]) } : null;
  if (s.k === "wing") return w.air.wings[s.id]?.dead ? null : { cls: "sd kd khung-tuong", nodes: wing(h, s.id) };
  if (s.k === "struct") return w.structs[s.id]?.gone ? null : { cls: "nho", nodes: struct(h, s.id) };
  if (s.k === "prov") return { cls: "nho vung", nodes: province(h, s.id) };
  if (s.k === "rig") return w.orbital.list[s.id]?.dead ? null : { cls: "nho", nodes: rig(h, s.id) };
  if (s.k === "foe") return { cls: "nho", nodes: foe(h, s.id) };
  return s.k === "hull" ? hullPanel(h, s.id) : fleetPanel(h, s.id);
}
