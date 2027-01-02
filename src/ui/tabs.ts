/**
 * CÁC Ô CỦA TƯ LỆNH. Mỗi mục có một chỗ cố định trên màn hình, mở mấy ô cùng lúc cũng được, mở trước hay sau không đổi chỗ.
 * Mép trái là người (Quân, Ký), mép phải là tình hình, góc phải dưới là ra tay (chiêu thức bày sẵn, Xây), tin ở giữa trên.
 * Trong ô chỉ có hình: bấm trái là làm, bấm phải (hoặc rê chuột, chạm giữ) là đọc. Thứ bị khóa trong màn thì không hiện.
 */
import { RIDES, TRUCK_REACH } from "../content/economy";
import { RECON } from "../content/recon";
import { RAISE_TIME, SLOTS, TREATIES, type Treaty } from "../content/rules";
import { NUKE, ORBITAL } from "../content/strategic";
import { cap, far, long } from "../content/words";
import { ABILITIES, type AbilityId } from "../content/abilities";
import { PLAN_NAME } from "../content/generals";
import { BUILDABLE, STRUCTS } from "../content/structures";
import { slotsUsed } from "../sim/army";
import { repBand } from "../sim/provinces";
import { SIZE_NAME } from "../sim/recon";
import type { Division } from "../sim/types";
import { CARGO_NAME } from "../sim/supply";
import { btn, cmd, el, esc, ic, mmss, mota, num, tile } from "./dom";
import { placeOf, SURE_COLOR } from "./desk";
import type { Hud } from "./hud";
import { CARGO_ICON } from "./icons";
import { pic } from "./pics";
import { face } from "./portrait";

export type TabId = "bay" | "ky" | "quan" | "hau" | "tinh" | "chieu" | "xay" | "nuoc" | "tin" | "lop";
export interface Tab {
  id: TabId;
  icon: string;
  name: string;
  /** tên ngắn dưới biểu tượng */
  short: string;
  about: string;
  show(h: Hud): boolean;
  count(h: Hud): number;
  body(h: Hud): HTMLElement[];
}
export const bar = (k: number, cls = ""): string => `<span class="muc ${cls}"><i style="width:${Math.round(Math.max(0, Math.min(1, k)) * 100)}%"></i></span>`;
export const shortName = (s: string): string => s.replace("Sư đoàn ", "SĐ ").replace("Không đoàn ", "KĐ ").replace("Hạm đội ", "HĐ ").replace("Biệt đội ", "BĐ ");
export const planOf = (d: Division): string => (d.away ? "Đang trên đường tới" : d.plan ? PLAN_NAME[d.plan.k as keyof typeof PLAN_NAME] ?? d.plan.name : "");

const grid = (c: string, L: HTMLElement[]): HTMLElement => {
  const d = el("div", `luoi-o ${c}`);
  d.append(...L);
  return d;
};
/** Một chuyện, một dòng: bấm cả dòng là bàn chạy tới đó. */
function line(o: { pic: string; text: string; sub?: string; mo?: string; f(): void; c?: string; more?: HTMLElement[] }): HTMLElement {
  const d = el("div", `vu ${o.c ?? ""}`);
  d.append(btn(`${o.pic}<span>${o.text}${o.sub ? `<small>${o.sub}</small>` : ""}</span>`, o.f, "", o.mo ?? ""), ...(o.more ?? []));
  return d;
}
const none = (t: string): HTMLElement => el("p", "trong-tron", t);
/** còn phải chờ bao nhiêu giây thì ghi ngay trên hình */
const left = (t: number): string => (t > 0 && t < 900 ? String(Math.ceil(t)) : "");

export const TABS: Tab[] = [
  {
    id: "ky", icon: "ky", name: "Chờ ký", short: "Ký", about: "Tờ trình của tướng và chuyện cần Tư lệnh quyết.", show: () => true, count: (h) => h.waiting(),
    body: (h) => {
      const { w, me } = h.d;
      const out: HTMLElement[] = [];
      const q = w.script?.question;
      if (q) out.push(line({ pic: face(q.who, 36), text: esc(q.title), sub: `Còn ${mmss(q.until - w.t)}`, c: "gap", f: () => h.ask() }));
      for (const p of w.staff.list(me)) out.push(line({ pic: face(p.who, 36), text: esc(p.p.title), sub: `<b class="${SURE_COLOR[p.p.sure]}">${p.p.sure}</b>`, c: p.p.urgent ? "gap" : "", mo: mota(esc(p.p.title), `${p.who}, ${p.unit} trình. ${esc(p.p.what)}`), f: () => h.openPaper(p.p.id) }));
      for (const a of w.diplomacy?.asks ?? [])
        if (a.side === me && a.state === "open") {
          const say = (yes: boolean) => (): void => h.d.order({ k: "reply", id: a.id, yes });
          out.push(line({ pic: ic("nuoc"), text: a.text, sub: `Còn ${mmss(a.until - w.t)}`, f: () => {}, more: [...(a.kind === "money" ? [btn(ic("xong"), say(true), "vuong", "Cho")] : []), btn(ic("hong"), say(false), "vuong", "Từ chối")] }));
        }
      return out.length ? out : [none("Không có gì chờ ký")];
    }
  },
  {
    id: "quan", icon: "quan", name: "Quân ta", short: "Quân", about: "Mọi sư đoàn, không đoàn, hạm đội. Bấm là tới ngay chỗ họ.", show: () => true, count: () => 0,
    body: (h) => {
      const { w, me, board } = h.d;
      const L: HTMLElement[] = [];
      const on = (k: string, id: number): boolean => board.sel?.k === k && board.sel.id === id;
      const card = (who: string, name: string, k: number, mo: string, f: () => void, sel: boolean, lack = ""): HTMLElement =>
        tile({ pic: face(who, 48), cap: name, mo, f, on: sel, c: "the", wait: "" }).appendChild(el("span", "duoi", `${bar(k, k < 0.5 ? "do" : "")}${lack}`)).parentElement!;
      for (const d of w.divs) {
        if (d.side !== me || d.dead) continue;
        const low = CARGO_ICON.filter((_, i) => { const k = (["fuel", "ammo", "missile", "food"] as const)[i]; return d.sup[k] <= 1.5 && (k !== "missile" || d.rk.length || d.heli.length); });
        L.push(card(d.general, shortName(d.name), d.strength, mota(d.name, `${d.general}. ${d.doing || planOf(d) || "Đang chờ lệnh"}, ở ${placeOf(w, d.c.x, d.c.z)}. Còn ${Math.round(d.strength * 100)}% quân.`, { no: low.length ? `Sắp hết ${low.map((c) => CARGO_NAME[CARGO_ICON.indexOf(c)].toLowerCase()).join(", ")}.` : "" }), () => h.select({ k: "div", id: d.id }, true), on("div", d.id), low.length ? `<span class="thieu">${ic(low[0])}</span>` : ""));
      }
      for (const k of w.air.wings) {
        if (k.side !== me || k.dead) continue;
        const n = k.planes.filter((p) => p.ok).length;
        L.push(card(k.general, shortName(k.name), n / Math.max(1, k.planes.length), mota(k.name, `${k.general}. ${k.strike ? "Đang bay đánh " + k.strike.aim.name : k.doing}. Còn ${n} máy bay.`), () => h.select({ k: "wing", id: k.id }, true), on("wing", k.id)));
      }
      for (const f of w.navy?.fleets ?? []) {
        if (f.side !== me || f.dead) continue;
        const n = f.ships.filter((i) => w.navy!.ships[i].hp > 0).length;
        L.push(card(f.general, shortName(f.name), n / f.ships.length, mota(f.name, `${f.general}. ${f.doing || "Đang chờ lệnh"}, ở ${placeOf(w, f.c.x, f.c.z)}. Còn ${n}/${f.ships.length} tàu.`), () => h.select({ k: "fleet", id: f.id }, true), on("fleet", f.id)));
      }
      for (const r of w.raising) if (r.side === me) L.push(tile({ pic: face(r.general, 48), cap: shortName(r.name), c: "the dang-lap", wait: mmss(r.at - w.t), mo: mota(r.name, `${r.general}. Đang tập hợp ở Tòa Tư Lệnh, còn ${mmss(r.at - w.t)}.`), f: () => {} }));
      if (w.rules.raise) L.push(tile({ pic: ic("cong", "i bu"), cap: `${slotsUsed(w, me)}/${SLOTS} suất`, c: "the them-moi", mo: mota("Lập sư đoàn", `Mất ${RAISE_TIME} giây, tập hợp ở Tòa Tư Lệnh.`), f: () => h.raise() }));
      return [grid("ba-cot", L)];
    }
  },
  {
    id: "hau", icon: "ray", name: "Hậu cần", short: "Hậu cần", about: "Kho hàng và những chỗ đường tiếp tế đang tắc.", show: () => true, count: (h) => h.troubles(),
    body: (h) => {
      const { w, me } = h.d;
      const S = w.supply;
      const out: HTMLElement[] = [];
      const T = S.total[me];
      const t = S.trend[me];
      const cell = (icon: string, n: string, mo: string, c = ""): HTMLElement => { const e = el("div", `kho-o ${c}`, `${ic(icon)}<b>${n}</b>`); e.dataset.mo = mo; return e; };
      const by: Record<string, number> = {};
      for (const c of S.convoys) if (c.side === me && !c.dead) by[c.kind] = (by[c.kind] ?? 0) + 1;
      const run = Object.entries(by).map(([k, n]) => `${n} ${RIDES[k as keyof typeof RIDES].name.toLowerCase()}`).join(", ");
      const P = w.sides[me];
      out.push(grid("bon-cot", [
        ...CARGO_ICON.map((c, i) => cell(c, num(T[i]), mota(CARGO_NAME[i], `${num(T[i])} trong kho.`), (t[i] ?? 0) < -0.05 ? "xuong" : "")),
        cell("quan", String(Math.floor(P.cars)), mota("Xe để bù", "Tự chở ra cho sư đoàn mất xe.")), cell("linh", String(Math.floor(P.men)), mota("Lính để bù", "Tự ra với sư đoàn mất người.")),
        ...(h.hasArsenal() || h.hasRig() ? [cell("tenlua", String(Math.floor(P.missiles)), mota("Tên lửa quỹ đạo", "Xe Tên lửa Quỹ đạo bắn, mỗi lần một quả."))] : []),
        cell("ga", String(Object.values(by).reduce((a, b) => a + b, 0)), mota("Đang chạy", run ? `${run}.` : "Chưa có chuyến nào trên đường."))
      ]));
      const fix = w.abilities.why(me, "repair");
      const mend = (x: number, z: number): HTMLElement[] => (w.abilities.allowed.has("repair") ? [btn(ic("sua"), () => (fix ? h.toast(fix) : h.d.order({ k: "ability", id: "repair", x, z })), `vuong ${fix ? "cho" : ""}`, mota("Dồn sức sửa", ABILITIES.repair.about, { bad: ABILITIES.repair.bad, no: fix }))] : []);
      for (const l of S.links) {
        if (w.structs[l.a].side !== me || S.linkOk(l)) continue;
        const p = l.way.at(w.t < l.cutUntil ? l.cutS : l.way.len / 2);
        const wait = l.cutUntil > w.t && l.cutUntil < 1e8 ? mmss(l.cutUntil - w.t) : "";
        out.push(line({ pic: ic(l.by === "sea" ? "tau" : "ray"), c: "gap", text: `${l.by === "rail" ? "Ray" : l.by === "sea" ? "Đường biển" : "Đường"} đứt ở ${placeOf(w, p.x, p.z)}`, sub: wait ? `Tự sửa xong sau ${wait}` : S.linkWhy(l, me), mo: mota("Tuyến bị chặn", `${S.linkWhy(l, me)}. Bấm để tới xem.`), f: () => h.go(p.x, p.z), more: mend(p.x, p.z) }));
      }
      for (const b of w.map.bridges) {
        const see = (): void => h.go(b.x, b.z);
        if (!b.ok) out.push(line({ pic: ic("mo"), c: "gap", text: `${b.name} đã sập`, sub: w.rules.fixBridges ? "Công binh sửa khi hết địch" : "Không sửa lại được", f: see }));
        else if (b.hp < b.hp0 * 0.75 && w.provs[w.map.provAt(b.x, b.z)]?.owner !== 1 - me) out.push(line({ pic: ic("mo"), c: "gap", text: `${b.name} hư`, sub: `Còn ${Math.round((b.hp / b.hp0) * 100)}%`, mo: mota(b.name, "Thêm bom là sập. Cho tiêm kích canh trời, hoặc dồn thợ vào sửa."), f: see, more: mend(b.x, b.z) }));
      }
      for (const d of w.divs) if (d.side === me && !d.dead && d.feeder < 0 && !d.away) out.push(line({ pic: face(d.general, 28), text: `${shortName(d.name)} ngoài tầm tiếp tế`, mo: mota(d.name, `Xe tải đi được ${far(TRUCK_REACH)} quanh một trạm. Xây trạm gần hơn, hoặc rút về.`), f: () => h.select({ k: "div", id: d.id }, true) }));
      return out;
    }
  },
  {
    id: "tinh", icon: "mat", name: "Tình báo", short: "Tình báo", about: "Cử mắt đi, và những gì mắt đã thấy.", show: () => true, count: () => 0,
    body: (h) => {
      const { w, me } = h.d;
      const R = w.recon;
      const out: HTMLElement[] = [];
      const L: HTMLElement[] = [];
      const rest = (k: string): number => (R.restAt[me + k] ?? -1) - w.t;
      const poor = (c: number): string => (w.sides[me].money < c ? `Thiếu quân phí: cần ${c}.` : "");
      const add = (k: keyof typeof RECON, img: string, name: string, text: string, f: () => void, o: { cost?: number; no?: string; wait?: string; on?: boolean } = {}): void => {
        if (w.noRecon.has(k as never)) return;
        const cost = o.cost ?? (RECON[k] as { cost: number }).cost;
        const no = o.no || poor(cost);
        L.push(tile({ pic: img, cost, no, wait: o.wait, on: o.on, mo: mota(name, text, { cost, no }), f: () => (no ? h.toast(no) : f()) }));
      };
      const wait = (k: string): { no: string; wait: string } => { const t = rest(k); return { no: t > 0 ? `Chờ ${Math.ceil(t)} giây nữa.` : "", wait: left(t) }; };
      if (w.rules.recon) {
        const n = R.scouts.filter((s) => s.side === me && !s.dead).length;
        add("scan", pic("scan"), "Máy bay quét", `Soi rõ xe và công trình trong vòng ${far(RECON.scan.r)}, không thấy người.`, () => h.aimRecon("scan"), wait("scan"));
        add("team", pic("inf"), `Đội trinh sát ${n}/${RECON.team.max}`, "Đi bộ tới nơi, nằm lại quan sát, thấy cả người. Đặt được mìn ray.", () => h.aimRecon("team"), { no: n >= RECON.team.max ? "Đã cử đủ đội." : "" });
        add("sweep", pic("heli"), "Trực thăng lùng sục", "Bay thấp trên đất ta, tìm đội trinh sát địch đang lẩn.", () => h.aimRecon("sweep"), wait("sweep"));
        const spy = R.spyAt[me] > 0 ? R.spyAt[me] - w.t : 0;
        add("spy", ic("thambao", "i bu"), "Thám báo", spy > 0 ? "Người của ta đang chép lệnh." : `${cap(long(RECON.spy.time))} sau có thể biết chúng định đánh đâu. Có khi về tay không.`, () => h.d.order({ k: "spy" }), { cost: R.freeSpy[me] > 0 ? 0 : undefined, no: spy > 0 ? `Còn ${mmss(spy)} mới về.` : "", wait: left(spy) });
        const g = R.counterUntil[me] - w.t;
        add("counter", ic("khoa", "i bu"), "Chống thám báo", `Trong ${long(RECON.counter.time)}, thám báo địch chép phải lệnh giả ta bày ra. Chọn vùng muốn chúng tin.`, () => h.aimLie(), { no: g > 0 ? `Đang chạy, còn ${mmss(g)}.` : "", wait: left(g) });
        if (w.structs.some((s) => s.side === me && s.kind === "tech" && !s.gone)) add("sat", ic("vetinh", "i bu"), "Vệ tinh", `Chụp một vùng ${far(RECON.sat.r)}. Địch được báo trước ${long(RECON.sat.warn)}.`, () => h.aimRecon("sat"), wait("sat"));
        if (L.length) out.push(grid("ba-cot", L));
        for (const s of R.scouts)
          if (s.side === me && !s.dead)
            out.push(line({ pic: ic("ongnhom"), c: w.t < s.shown ? "gap" : "", text: `Đội ở ${placeOf(w, s.x, s.z)}`, sub: s.job === "go" ? "Đang đi" : s.job === "mine" ? "Đang đặt mìn" : w.t < s.shown ? "Đang bị lộ!" : "Nằm quan sát", f: () => h.go(s.x, s.z), more: [btn(ic("toi"), () => h.aimScout(s.id), "vuong", "Đi chỗ khác"), ...(R.railNear(s) ? [btn(ic("nhay"), () => h.d.order({ k: "scout", id: s.id, act: "mine" }), "vuong", "Đặt mìn ray")] : [])] }));
      }
      for (const t of [...R.tips].filter((q) => q.side === me && w.t - q.t < 240).reverse().slice(0, 3)) {
        const P = w.provs[t.prov];
        out.push(line({ pic: ic("thambao"), c: "mat-tin", text: t.text, sub: t.trust > 0.8 ? "Khá chắc" : t.trust > 0.5 ? "Nửa tin nửa ngờ" : "Đáng ngờ", mo: mota("Tin thám báo", `Chép được ${mmss(w.t - t.t)} trước.`), f: () => h.go(P.x, P.z) }));
      }
      const E = [...R.sights[me].values()].sort((a, b) => b.t - a.t).slice(0, 6);
      for (const s of E) out.push(line({ pic: ic("dich"), c: "dich-thay", text: placeOf(w, s.x, s.z), sub: `${SIZE_NAME[s.size]}, ${w.t - s.t < 5 ? "đang thấy" : `${mmss(w.t - s.t)} trước`}`, f: () => h.select({ k: "foe", id: s.div }, true) }));
      return out.length ? out : [none("Chưa thấy gì")];
    }
  },
  {
    id: "chieu", icon: "chieu", name: "Chiêu thức", short: "Chiêu", about: "Việc lớn, mỗi việc có một mặt xấu.", show: (h) => h.d.w.abilities.allowed.size > 0 || h.hasArsenal() || h.hasRig() || h.d.w.nukes.allowed[h.d.me], count: () => 0,
    body: (h) => {
      const { w, me } = h.d;
      const L: HTMLElement[] = [];
      const I: Record<AbilityId, string> = { repair: "sua", surge: "khien", emp: "chieu", aid: "tien", justice: "co" };
      for (const id of Object.keys(ABILITIES) as AbilityId[]) {
        const A = ABILITIES[id];
        if (!w.abilities.allowed.has(id)) continue;
        const no = w.abilities.why(me, id);
        L.push(tile({ pic: ic(I[id], "i bu"), no, wait: left((w.abilities.readyAt[me][id] ?? -1) - w.t), mo: mota(A.name, A.about, { bad: A.bad, no }), f: () => (no ? h.toast(no) : A.aim ? h.aimAbility(id) : h.d.order({ k: "ability", id })) }));
      }
      for (const l of w.orbital.list) {
        if (l.side !== me || l.dead) continue;
        const no = w.orbital.why(me, l.id);
        L.push(tile({ pic: pic("cruise"), cost: ORBITAL.shot, no, wait: l.state === "raise" ? mmss(l.until - w.t) : left(l.readyAt - w.t), mo: mota("Xe Tên lửa Quỹ đạo", `Ở ${placeOf(w, l.x, l.z)}. Kho còn ${Math.floor(w.sides[me].missiles)} quả. Một quả lớn rơi thẳng xuống, phóng là lộ chỗ.`, { cost: ORBITAL.shot, no }), f: () => (no ? (h.toast(no), h.select({ k: "rig", id: l.id }, true)) : h.aimRig(l.id, "fire")) }));
      }
      if (h.hasArsenal() && w.orbital.count(me) < ORBITAL.max) {
        const no = w.orbital.whyNotBuy(me);
        L.push(tile({ pic: ic("cong", "i bu"), cost: ORBITAL.cost, no, mo: mota("Lắp Xe Tên lửa Quỹ đạo", `Ở Nhà Tác Đạn, xong sau ${ORBITAL.time} giây.`, { cost: ORBITAL.cost, no }), f: () => (no ? h.toast(no) : h.d.order({ k: "launcher" })) }));
      }
      for (const b of w.orbital.buying) if (b.side === me) L.push(tile({ pic: pic("cruise"), c: "dang-lap", wait: mmss(Math.max(0, b.at - w.t)), mo: mota("Xe Tên lửa Quỹ đạo", "Đang lắp ở Nhà Tác Đạn."), f: () => {} }));
      if (w.nukes.allowed[me]) {
        const no = w.nukes.why(me);
        L.push(tile({ pic: pic("nuke"), c: "hat", cost: NUKE.cost, no, mo: mota("Nhiệt hạch", "Không ai trình tờ này. Chỉ có Tư lệnh.", { cost: NUKE.cost, no }), f: () => (no ? h.toast(no) : h.aimNuke()) }));
      }
      return [grid("nam-cot", L)];
    }
  },
  {
    id: "xay", icon: "xay", name: "Xây dựng", short: "Xây", about: "Bấm một công trình rồi chọn chỗ đặt.", show: (h) => h.d.w.rules.build, count: () => 0,
    body: (h) => {
      const { w, me } = h.d;
      const L: HTMLElement[] = [];
      for (const k of BUILDABLE) {
        const S = STRUCTS[k];
        if (h.lockedBuild(k)) continue;
        const no = w.sides[me].money < S.cost! ? `Thiếu quân phí: cần ${S.cost}, đang có ${num(w.sides[me].money)}.` : "";
        L.push(tile({ pic: pic("ct_" + k), cost: S.cost, no, mo: mota(S.name, S.about, { cost: S.cost, no, tags: S.tags }), f: () => h.aimBuild(k) }));
      }
      const out = [grid("bon-cot nha", L)];
      for (const b of w.building) {
        const s = w.structs[b.i];
        if (s.side !== me || b.time <= 0) continue;
        out.push(line({ pic: pic("ct_" + s.kind, "anh be"), text: s.name, sub: bar(s.built), mo: mota(s.name, `Đang xây ở ${placeOf(w, s.x, s.z)}, xong ${Math.round(s.built * 100)}%.`), f: () => h.go(s.x, s.z) }));
      }
      return out;
    }
  },
  {
    id: "nuoc", icon: "nuoc", name: "Ngoại giao", short: "Nước", about: "Thiện cảm, viện trợ và hiệp ước.", show: (h) => !!h.d.w.diplomacy, count: (h) => (h.d.w.diplomacy?.asks ?? []).filter((a) => a.side === h.d.me && a.state === "open").length,
    body: (h) => {
      const { w, me } = h.d;
      const D = w.diplomacy!;
      const rep = el("p", "tieng", `Danh tiếng: <b>${repBand(w.sides[me].rep).name}</b>`);
      rep.dataset.mo = mota("Danh tiếng", "Tốt thì được viện trợ nhiều hơn, xấu thì nước nhỏ không ký với ta. Màu của nó viền quanh đồng hồ trên cùng.");
      const out: HTMLElement[] = [rep];
      const I: Record<Treaty, string> = { pact: "xong", transit: "toi", defence: "khien" };
      for (const c of D.countries) {
        const m = c.mood[me];
        const t = c.treaty[me];
        const mood = m >= 80 ? "Tin cậy" : m >= 60 ? "Thân" : m >= 40 ? "Nghe ta nói" : m >= 20 ? "Dè dặt" : "Lạnh nhạt";
        const d = el("div", "nuoc-nho", `<h3>${c.name}<em>${c.enemy === me ? "đánh ta" : c.enemy >= 0 ? "đánh địch" : t ? TREATIES[t].name : mood}</em></h3>${bar(m / 100, m < 30 ? "do" : "")}`);
        const gift = D.giftCost(c, me);
        const L = c.enemy === me ? [] : [tile({ pic: ic("tien"), cost: gift, cap: "Viện trợ", mo: mota("Viện trợ", `Tăng thiện cảm của ${c.name}.`, { cost: gift }), f: () => h.d.order({ k: "gift", nation: c.nation }) })];
        for (const k of Object.keys(TREATIES) as Treaty[]) {
          if (k === t || (k === "defence" && h.noDefence)) continue;
          const no = m < TREATIES[k].need ? `Cần thiện cảm ${TREATIES[k].need}, đang ${Math.round(m)}.` : "";
          L.push(tile({ pic: ic(I[k]), cap: { pact: "Hòa ước", transit: "Quá cảnh", defence: "Cùng đánh" }[k], no, mo: mota(TREATIES[k].name, TREATIES[k].about, { no }), f: () => (no ? h.toast(no) : h.d.order({ k: "treaty", nation: c.nation, t: k })) }));
        }
        d.append(grid("bon-cot", L));
        out.push(d);
      }
      return out;
    }
  },
  {
    id: "tin", icon: "thu", name: "Tin đã báo", short: "Tin", about: "Những tin vừa trôi qua. Bấm để tới chỗ đó.", show: () => true, count: () => 0,
    body: (h) => {
      const L = h.past.slice(0, 14).map((n) => line({ pic: `<time>${mmss(n.t)}</time>`, c: n.heavy ? "gap" : "", text: esc(n.text), f: () => n.x !== undefined && h.go(n.x, n.z!) }));
      return L.length ? L : [none("Chưa có tin nào")];
    }
  },
  {
    id: "lop", icon: "lop", name: "Lớp bản đồ", short: "Lớp", about: "Bật tắt giao thông, đơn vị, tầm nhìn.", show: (h) => h.thin, count: () => 0, body: (h) => [grid("bon-cot", h.layers())]
  },
  // thêm mục mới thì để cuối: lời chỉ dẫn trong các màn gọi mục theo số thứ tự
  {
    id: "bay", icon: "bay", name: "Không quân", short: "K. quân", about: "Chọn từng máy bay, chỉ định không kích, trinh sát, canh trời, gọi về. Phím B.", show: (h) => h.d.w.air.wings.some((k) => k.side === h.d.me && !k.dead), count: () => 0,
    body: (h) => {
      const { w, me } = h.d;
      const out: HTMLElement[] = [];
      for (const k of w.air.wings) {
        if (k.side !== me || k.dead) continue;
        const now = k.strikes.length > 1 ? `${k.strikes.length} đợt đang bay` : k.strike ? `Đánh ${k.strike.aim.name}: ${k.strike.phase.toLowerCase()}` : k.cap ? `Canh trời ở ${placeOf(w, k.cap.x, k.cap.z)}, còn ${mmss(k.cap.until - w.t)}` : w.air.stuck(k) || k.doing;
        const card = el("div", "kd-o");
        const head = btn(`${face(k.general, 36)}<span><b>${shortName(k.name)}</b><small>${esc(now)}</small></span>`, () => h.select({ k: "wing", id: k.id }, true), "dau-kd", mota(k.name, `${k.general}. Bấm để tới sân bay.`));
        // mỗi chiếc một ô: bấm để chọn đích danh, lệnh bên dưới chỉ áp cho những chiếc đã chọn
        const may = el("div", "tung-may");
        const team = h.team(k.id);
        const ready = new Set(w.air.free(k).map((p) => p.id));
        for (const [kind, name, about] of [["valk", "Valkyrie", "Ném bom, trinh sát."], ["falcon", "Falcon", "Tiêm kích, dập phòng không, canh trời, trinh sát."]] as const)
          for (const p of k.planes) {
            if (p.kind !== kind || !p.ok) continue;
            const st = p.job?.k === "scout" ? "đi soi" : p.state === "home" || p.state === "brake" || p.state === "taxiin" ? "đang về" : p.state === "refit" ? "nạp đạn" : p.state === "park" ? (ready.has(p.id) ? "" : "đang sửa") : p.job?.k === "patrol" ? "canh trời" : "đang bay";
            const on = team.includes(p.id);
            may.append(btn(`${pic(kind)}<small>${st}</small>`, () => h.flipPlane(k.id, p.id), `mot-may${on ? " bat" : ""}${st && !ready.has(p.id) ? " ban-viec" : ""}`, mota(name, `${about} ${st ? `Chiếc này ${st}.` : "Sẵn sàng."} Bấm để ${on ? "bỏ chọn" : "chọn riêng chiếc này"}.`)));
          }
        const no = w.air.stuck(k);
        const no1 = no || (w.air.ready(k, "valk").length ? "" : k.planes.some((p) => p.kind === "valk" && p.ok) ? "Máy bay ném bom chưa sẵn sàng." : "Không đoàn này không còn máy bay ném bom.");
        const back = h.canRecall(k.id) ? "" : "Không có máy bay nào để gọi về.";
        const L = el("div", "ba-lenh");
        L.append(
          cmd("danh", "Không kích", () => (no1 ? h.toast(no1) : h.aimStrike(k.id)), { c: "chinh", no: no1, mo: "Chọn mục tiêu hoặc một chỗ bất kỳ, rồi số máy bay và đường bay nếu muốn tự vẽ." }),
          cmd("mat", "Trinh sát", () => (no ? h.toast(no) : h.aimLook(k.id)), { no, mo: "Những chiếc đã chọn bay tới nhìn một chỗ rồi về. Chưa chọn thì cử một chiếc." }),
          cmd("khien", "Canh trời", () => (no ? h.toast(no) : h.aimCap(k.id)), { no, mo: "Tiêm kích bay vòng che một vùng." }),
          cmd("rut", "Gọi về", () => (back ? h.toast(back) : h.recall(k.id)), { no: back, mo: "Bỏ đợt đang bay, thôi canh trời. Bom đã thả thì không gọi lại được." })
        );
        card.append(head, may, L);
        if (!no) card.append(el("div", "trong-tron keo-bay", `Kéo ký hiệu ${shortName(k.name)} trên bàn tới mục tiêu: vừa chọn chỗ vừa vẽ đường.`));
        out.push(card);
      }
      return out;
    }
  }
];
