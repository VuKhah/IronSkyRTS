/** Các tab của bảng điều khiển. Mỗi tab là một hàm trả về những dòng cần hiện; thứ bị khóa trong màn thì không hiện. */
import { ABILITIES, type AbilityId } from "../content/abilities";
import { PLAN_NAME } from "../content/generals";
import { BUILDABLE, STRUCTS } from "../content/structures";
import { SLOTS, slotsUsed } from "../sim/army";
import { TREATIES, type Treaty } from "../sim/diplomacy";
import { NUKE } from "../sim/nuke";
import { repBand } from "../sim/provinces";
import { RECON, SIZE_NAME } from "../sim/recon";
import { CARGO_NAME, RIDES } from "../sim/supply";
import { btn, el, ic, mmss, num } from "./dom";
import { placeOf, SURE_COLOR } from "./desk";
import type { Hud } from "./hud";
import { CARGO_ICON, STRUCT_ICON } from "./icons";
import { face } from "./portrait";

export type TabId = "ky" | "quan" | "hau" | "tinh" | "chieu" | "xay" | "nuoc";
export interface Tab {
  id: TabId;
  icon: string;
  name: string;
  show(h: Hud): boolean;
  count(h: Hud): number;
  rows(h: Hud): HTMLElement[];
}
export function row(o: { pic?: string; title: string; sub?: string; cls?: string; more?: HTMLElement[]; act?: HTMLElement[] }): HTMLElement {
  const d = el("div", `dong ${o.cls ?? ""}`);
  if (o.pic) d.append(el("span", "hinh", o.pic));
  const t = el("div", "noi", `<h3>${o.title}</h3>${o.sub ? `<small>${o.sub}</small>` : ""}`);
  if (o.more) t.append(...o.more);
  d.append(t);
  if (o.act?.length) {
    const n = el("div", "nut");
    n.append(...o.act);
    d.append(n);
  }
  return d;
}
const lock = (b: HTMLButtonElement, why: string): HTMLButtonElement => {
  if (why) {
    b.classList.add("cho");
    b.title = why;
  }
  return b;
};
export const bar = (k: number, cls = ""): string => `<span class="muc ${cls}"><i style="width:${Math.round(Math.max(0, Math.min(1, k)) * 100)}%"></i></span>`;

export const TABS: Tab[] = [
  {
    id: "ky", icon: "ky", name: "Chờ ký", show: () => true, count: (h) => h.waiting(),
    rows: (h) => {
      const { w } = h.d;
      const out: HTMLElement[] = [];
      const q = w.script?.question;
      if (q) out.push(row({ pic: face(q.who, 44), title: q.title, sub: `Còn ${mmss(q.until - w.t)} để quyết`, cls: "gap", act: [btn("Đọc", () => h.ask())] }));
      for (const p of w.staff.list(h.d.me)) out.push(row({ pic: face(p.who, 44), title: p.p.title, sub: `${p.who}, ${p.unit}. <b class="${SURE_COLOR[p.p.sure]}">${p.p.sure}</b>`, cls: p.p.urgent ? "gap" : "", act: [btn("Đọc", () => h.openPaper(p.p.id))] }));
      for (const a of w.diplomacy?.asks ?? []) if (a.side === h.d.me && a.state === "open") out.push(row({ pic: ic("nuoc"), title: a.text, sub: `Còn ${mmss(a.until - w.t)} để trả lời`, act: a.kind === "money" ? [btn("Cho", () => h.d.order({ k: "reply", id: a.id, yes: true })), btn("Từ chối", () => h.d.order({ k: "reply", id: a.id, yes: false }))] : [btn("Từ chối", () => h.d.order({ k: "reply", id: a.id, yes: false }))] }));
      if (!out.length) out.push(row({ title: "Không có gì chờ ký", sub: "Tướng có đề xuất thì tờ trình hiện ở đây, và dấu ba chấm hiện cạnh sư đoàn đó." }));
      return out;
    }
  },
  {
    id: "quan", icon: "tuong", name: "Quân", show: () => true, count: () => 0,
    rows: (h) => {
      const { w, me } = h.d;
      const out: HTMLElement[] = [];
      if (w.rules.raise) out.push(row({ pic: ic("quan"), title: `Suất quân: ${slotsUsed(w, me)} trên ${SLOTS}`, sub: "Lập sư đoàn mới mất 45 giây, tập hợp ở Tòa Tư Lệnh.", act: [btn("Lập sư đoàn", () => h.raise())] }));
      for (const r of w.raising) if (r.side === me) out.push(row({ pic: face(r.general, 44), title: `${r.name} đang tập hợp`, sub: `${r.general}. Còn ${mmss(r.at - w.t)}` }));
      for (const d of w.divs) {
        if (d.side !== me || d.dead) continue;
        const how = d.away ? "Đang trên đường" : d.doing || (d.plan ? PLAN_NAME[d.plan.k as keyof typeof PLAN_NAME] ?? d.plan.name : "");
        out.push(row({ pic: face(d.general, 44), title: `${d.name} <em>${d.general}</em>`, sub: `${how}, ở ${placeOf(w, d.c.x, d.c.z)}`, more: [el("div", "ba", `${ic("quan")}${bar(d.strength, d.strength < 0.5 ? "do" : "")}${ic("dan")}${bar(d.sup.ammo / d.supMax, d.sup.ammo < 1.6 ? "do" : "")}${ic("dau")}${bar(d.sup.fuel / d.supMax, d.sup.fuel < 1.6 ? "do" : "")}`)], act: [btn("Tới xem", () => h.select({ k: "div", id: d.id }, true))] }));
      }
      for (const k of w.air.wings) if (k.side === me && !k.dead) out.push(row({ pic: face(k.general, 44), title: `${k.name} <em>${k.general}</em>`, sub: `${k.strike ? "Đang bay đánh " + k.strike.aim.name : k.doing}. Còn ${k.planes.filter((p) => p.ok).length} máy bay`, act: [btn("Tới xem", () => h.select({ k: "wing", id: k.id }, true))] }));
      for (const f of w.navy?.fleets ?? []) if (f.side === me && !f.dead) out.push(row({ pic: face(f.general, 44), title: `${f.name} <em>${f.general}</em>`, sub: `${f.doing || "Đang chờ lệnh"}, ở ${placeOf(w, f.c.x, f.c.z)}. Còn ${f.ships.filter((i) => w.navy!.ships[i].hp > 0).length}/${f.ships.length} tàu.`, act: [btn("Tới xem", () => h.select({ k: "fleet", id: f.id }, true))] }));
      return out;
    }
  },
  {
    id: "hau", icon: "ray", name: "Hậu cần", show: () => true, count: (h) => h.troubles(),
    rows: (h) => {
      const { w, me } = h.d;
      const S = w.supply;
      const out: HTMLElement[] = [];
      const fix = w.abilities.why(me, "repair");
      for (const l of S.links) {
        if (w.structs[l.a].side !== me || S.linkOk(l)) continue;
        const p = l.way.at(w.t < l.cutUntil ? l.cutS : l.way.len / 2);
        out.push(row({ pic: ic("ray"), cls: "gap", title: `${l.by === "rail" ? "Đường ray" : l.by === "sea" ? "Đường biển" : "Đường bộ"} bị chặn gần ${placeOf(w, p.x, p.z)}`, sub: `${S.linkWhy(l, me)}.${l.cutUntil > w.t && l.cutUntil < 1e8 ? ` Tự sửa xong sau ${mmss(l.cutUntil - w.t)}.` : ""}`, act: [btn("Tới xem", () => h.go(p.x, p.z)), ...(w.abilities.allowed.has("repair") ? [lock(btn("Dồn sức sửa", () => (fix ? h.toast(fix) : h.d.order({ k: "ability", id: "repair", x: p.x, z: p.z }))), fix)] : [])] }));
      }
      for (const b of w.map.bridges)
        if (b.ok && b.hp < b.hp0 * 0.75 && w.provs[w.map.provAt(b.x, b.z)]?.owner !== 1 - me)
          out.push(row({ pic: ic("ray"), cls: "gap", title: `${b.name} hư, còn ${Math.round((b.hp / b.hp0) * 100)}%`, sub: "Thêm bom là sập. Cho tiêm kích canh trời, hoặc dồn thợ vào sửa.", act: [btn("Tới xem", () => h.go(b.x, b.z)), ...(w.abilities.allowed.has("repair") ? [lock(btn("Dồn sức sửa", () => (fix ? h.toast(fix) : h.d.order({ k: "ability", id: "repair", x: b.x, z: b.z }))), fix)] : [])] }));
      for (const b of w.map.bridges) if (!b.ok) out.push(row({ pic: ic("ray"), cls: "gap", title: `${b.name} đã sập`, sub: w.rules.fixBridges ? "Công binh tự sửa khi quanh cầu hết địch." : "Không sửa lại được trong màn này.", act: [btn("Tới xem", () => h.go(b.x, b.z))] }));
      for (const d of w.divs) {
        if (d.side !== me || d.dead) continue;
        const low = (["fuel", "ammo", "missile", "food"] as const).filter((k) => d.sup[k] <= 1.5 && (k !== "missile" || d.sup.missile <= 0.5));
        if (low.length || d.feeder < 0) out.push(row({ pic: ic(low[0] === "fuel" ? "dau" : low[0] === "food" ? "luong" : "dan"), title: `${d.name} ${low.length ? `sắp hết ${low.map((k) => CARGO_NAME[["fuel", "ammo", "missile", "food"].indexOf(k)].toLowerCase()).join(", ")}` : "ở ngoài tầm tiếp tế"}`, sub: d.feeder < 0 ? "Xe tải đi được 3,5 km quanh một trạm. Xây trạm gần hơn, hoặc rút về." : "Đoàn tiếp tế đang trên đường.", act: [btn("Tới xem", () => h.select({ k: "div", id: d.id }, true))] }));
      }
      const by: Record<string, number> = {};
      for (const c of S.convoys) if (c.side === me && !c.dead) by[c.kind] = (by[c.kind] ?? 0) + 1;
      const run = Object.entries(by).map(([k, n]) => `${n} ${RIDES[k as keyof typeof RIDES].name.toLowerCase()}`).join(", ");
      const T = S.total[me];
      out.push(row({ pic: ic("kho"), title: "Trong kho", more: [el("div", "ba kho4", CARGO_ICON.map((c, i) => `<span>${ic(c)}${CARGO_NAME[i]} <b>${num(T[i])}</b></span>`).join(""))], sub: `Quân bù: ${Math.floor(w.sides[me].cars)} xe, ${Math.floor(w.sides[me].men)} lính. Tên lửa hành trình: ${Math.floor(w.sides[me].missiles)}.` }));
      out.push(row({ pic: ic("ray"), title: "Đang chạy", sub: run ? `${run}.` : "Chưa có chuyến nào trên đường." }));
      return out;
    }
  },
  {
    id: "tinh", icon: "mat", name: "Tình báo", show: () => true, count: () => 0,
    rows: (h) => {
      const { w, me } = h.d;
      const R = w.recon;
      const out: HTMLElement[] = [];
      const rest = (k: string): string => {
        const t = (R.restAt[me + k] ?? -1) - w.t;
        return t > 0 ? `Chờ ${Math.ceil(t)} giây nữa.` : "";
      };
      if (w.rules.recon) {
        if (!w.noRecon.has("scan")) out.push(row({ pic: ic("may"), title: "Máy bay quét", sub: `${RECON.scan.cost} quân phí. Soi rõ xe và công trình trong vòng 500 m, không thấy người.`, act: [lock(btn("Chọn vùng", () => h.aimRecon("scan")), rest("scan"))] }));
        const n = R.scouts.filter((s) => s.side === me && !s.dead).length;
        if (!w.noRecon.has("team")) out.push(row({ pic: ic("ongnhom"), title: `Đội trinh sát: ${n} trên ${RECON.team.max}`, sub: `${RECON.team.cost} quân phí. Đi bộ tới nơi, nằm lại quan sát, thấy cả người. Đặt được mìn ray.`, act: [btn("Cử đi", () => h.aimRecon("team"))] }));
        for (const s of R.scouts) if (s.side === me && !s.dead) out.push(row({ cls: "con", pic: ic("ongnhom"), title: `Đội ở gần ${placeOf(w, s.x, s.z)}`, sub: s.job === "go" ? "Đang đi" : s.job === "mine" ? "Đang đặt mìn" : w.t < s.shown ? "Đang bị lộ!" : "Nằm quan sát", act: [btn("Tới xem", () => h.go(s.x, s.z)), btn("Đi chỗ khác", () => h.aimScout(s.id)), ...(R.railNear(s) ? [btn("Đặt mìn ray", () => h.d.order({ k: "scout", id: s.id, act: "mine" }))] : [])] }));
        if (!w.noRecon.has("sweep")) out.push(row({ pic: ic("truc"), title: "Trực thăng lùng sục", sub: `${RECON.sweep.cost} quân phí. Bay thấp trên đất ta, tìm đội trinh sát địch đang lẩn.`, act: [lock(btn("Chọn vùng", () => h.aimRecon("sweep")), rest("sweep"))] }));
        const spying = R.spyAt[me] > 0;
        if (!w.noRecon.has("spy")) out.push(row({ pic: ic("thambao"), title: "Thám báo", sub: spying ? `Người của ta đang chép lệnh, còn ${mmss(R.spyAt[me] - w.t)}.` : `${R.freeSpy[me] > 0 ? "Có sẵn một lần không mất tiền." : `${RECON.spy.cost} quân phí.`} Một phút sau có thể biết chúng định đánh đâu. Có khi về tay không.`, act: spying ? [] : [btn("Cử người", () => h.d.order({ k: "spy" }))] }));
        const guard = R.counterUntil[me] - w.t;
        if (!w.noRecon.has("counter")) out.push(row({ pic: ic("khoa"), title: "Chống thám báo", sub: guard > 0 ? `Đang chạy, còn ${mmss(guard)}. Kẻ chép trộm sẽ mang về lệnh giả.` : `${RECON.counter.cost} quân phí. Trong ba phút, thám báo địch chép phải lệnh giả ta bày ra.`, act: guard > 0 ? [] : [btn("Chọn vùng để lừa", () => h.aimLie())] }));
        if (!w.noRecon.has("sat") && w.structs.some((s) => s.side === me && s.kind === "tech" && !s.gone)) out.push(row({ pic: ic("vetinh"), title: "Vệ tinh", sub: `${RECON.sat.cost} quân phí. Chụp một vùng 2 km. Địch được báo trước 10 giây.`, act: [lock(btn("Chọn vùng", () => h.aimRecon("sat")), rest("sat"))] }));
      }
      for (const t of [...R.tips].filter((q) => q.side === me && w.t - q.t < 240).reverse().slice(0, 4)) {
        const P = w.provs[t.prov];
        out.push(row({ pic: ic("thambao"), cls: "tin-mat", title: t.text, sub: `Chép được ${mmss(w.t - t.t)} trước. ${t.trust > 0.8 ? "Khá chắc, hai nguồn khớp nhau." : t.trust > 0.5 ? "Nửa tin nửa ngờ." : "Đáng ngờ."}`, act: [btn("Tới xem", () => h.go(P.x, P.z))] }));
      }
      for (const s of [...R.sights[me].values()].sort((a, b) => b.t - a.t)) out.push(row({ pic: ic("dich"), title: `Địch cỡ ${SIZE_NAME[s.size].toLowerCase()} gần ${placeOf(w, s.x, s.z)}`, sub: w.t - s.t < 5 ? "Đang thấy" : `Thấy ${mmss(w.t - s.t)} trước, có thể đã đi nơi khác`, act: [btn("Tới xem", () => h.select({ k: "foe", id: s.div }, true))] }));
      return out;
    }
  },
  {
    id: "chieu", icon: "chieu", name: "Chiêu thức", show: (h) => h.d.w.abilities.allowed.size > 0 || h.hasArsenal() || h.d.w.nukes.allowed[h.d.me], count: () => 0,
    rows: (h) => {
      const { w, me } = h.d;
      const out: HTMLElement[] = [];
      for (const id of Object.keys(ABILITIES) as AbilityId[]) {
        const A = ABILITIES[id];
        if (!w.abilities.allowed.has(id)) continue;
        const no = w.abilities.why(me, id);
        out.push(row({ pic: ic(id === "repair" ? "sua" : id === "surge" ? "khien" : id === "emp" ? "chieu" : id === "aid" ? "tien" : "co"), title: A.name, sub: `${A.about}<br><i>${A.bad}</i>${no ? `<br><b>${no}</b>` : ""}`, act: [lock(btn(A.aim ? "Chọn chỗ" : "Dùng", () => (no ? h.toast(no) : A.aim ? h.aimAbility(id) : h.d.order({ k: "ability", id }))), no)] }));
      }
      if (h.hasArsenal()) {
        const n = Math.floor(w.sides[me].missiles);
        out.push(row({ pic: ic("tenlua"), title: `Tên lửa hành trình: còn ${n}`, sub: "20 quân phí một quả. Bay sát đất, trúng chính xác khi có mắt của ta gần mục tiêu. Phòng không bắn hạ được.", act: [1, 2, 4].filter((k) => k <= Math.max(1, n)).map((k) => lock(btn(`Bắn ${k}`, () => h.aimCruise(k)), w.air.whyNoCruise(me, k))) }));
      }
      if (w.nukes.allowed[me]) {
        const no = w.nukes.why(me);
        out.push(row({ cls: "hat", pic: ic("hatnhan"), title: "Nhiệt hạch", sub: `${NUKE.cost} quân phí. Không ai trình tờ này. Chỉ có Tư lệnh.${no ? `<br><b>${no}</b>` : ""}`, act: [lock(btn("Chọn chỗ rơi", () => (no ? h.toast(no) : h.aimNuke())), no)] }));
      }
      return out;
    }
  },
  {
    id: "xay", icon: "xay", name: "Xây dựng", show: (h) => h.d.w.rules.build, count: () => 0,
    rows: (h) => {
      const { w, me } = h.d;
      const out: HTMLElement[] = [];
      for (const b of w.building) {
        const s = w.structs[b.i];
        if (s.side === me && b.time > 0) out.push(row({ cls: "con", pic: ic(STRUCT_ICON[s.kind]), title: `${s.name} ở ${placeOf(w, s.x, s.z)}`, sub: `Đang xây, xong ${Math.round(s.built * 100)}%`, act: [btn("Tới xem", () => h.go(s.x, s.z))] }));
      }
      for (const k of BUILDABLE) {
        const S = STRUCTS[k];
        if (h.lockedBuild(k)) continue;
        const poor = w.sides[me].money < S.cost!;
        out.push(row({ pic: ic(STRUCT_ICON[k]), title: `${S.name} <em>${S.cost} quân phí</em>`, sub: S.about, act: [lock(btn("Chọn chỗ", () => h.aimBuild(k)), poor ? `Thiếu quân phí: cần ${S.cost}.` : "")] }));
      }
      return out;
    }
  },
  {
    id: "nuoc", icon: "nuoc", name: "Ngoại giao", show: (h) => !!h.d.w.diplomacy, count: (h) => (h.d.w.diplomacy?.asks ?? []).filter((a) => a.side === h.d.me && a.state === "open").length,
    rows: (h) => {
      const { w, me } = h.d;
      const D = w.diplomacy!;
      const S = w.sides[me];
      const out = [row({ pic: ic("co"), title: `Danh tiếng: ${repBand(S.rep).name}`, sub: "Màu viền của bảng này. Tốt thì được viện trợ nhiều hơn, xấu thì nước nhỏ không ký với ta." })];
      for (const c of D.countries) {
        const m = c.mood[me];
        const t = c.treaty[me];
        out.push(row({ pic: ic("nuoc"), title: `${c.name} <em>${c.enemy === me ? "đang đánh ta" : c.enemy >= 0 ? "đang đánh địch" : t ? TREATIES[t].name : "đứng ngoài"}</em>`, sub: `Thiện cảm: ${m >= 80 ? "tin cậy" : m >= 60 ? "thân" : m >= 40 ? "nghe ta nói" : m >= 20 ? "dè dặt" : "lạnh nhạt"}`, more: [el("div", "ba", bar(m / 100, m < 30 ? "do" : ""))], act: [
          ...(c.enemy === me ? [] : [btn(`Viện trợ <b>${D.giftCost(c, me)}</b>`, () => h.d.order({ k: "gift", nation: c.nation }))]),
          ...(Object.keys(TREATIES) as Treaty[]).filter((k) => k !== t && (k !== "defence" || !h.noDefence)).map((k) => lock(btn(TREATIES[k].name, () => (m < TREATIES[k].need ? h.toast(`${c.name} chưa tin ta. Cần thiện cảm ${TREATIES[k].need}, đang ${Math.round(m)}.`) : h.d.order({ k: "treaty", nation: c.nation, t: k })), "", TREATIES[k].about), m < TREATIES[k].need ? `Cần thiện cảm ${TREATIES[k].need}` : ""))
        ] }));
      }
      return out;
    }
  }
];
