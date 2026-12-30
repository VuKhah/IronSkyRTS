/** KẾT TRẬN: một tờ báo cáo. Được gì, mất gì, chuyện gì đã xảy ra, và ai nói câu cuối. */
import type { Talk } from "../content/campaign/kit";
import type { Goal, Outcome } from "../sim/script";
import type { World } from "../sim/world";
import { nameOf } from "../content/people";
import { btn, el, esc, ic, mmss } from "../ui/dom";
import { face, hasFace } from "../ui/portrait";
import { starsOf } from "./lobby";

export interface Report {
  title: string;
  o: Outcome;
  goals: Goal[];
  talk: Talk[];
  gift?: string;
  diary: { t: number; text: string }[];
  w: World;
  /** gợi ý sau khi thua nhiều lần */
  hint?: string;
  buttons: { text: string; main?: boolean; run: () => void }[];
}
const lossOf = (w: World, side: 0 | 1): string => {
  let cars = 0;
  let men = 0;
  for (const u of w.units) if (u.side === side && u.hp <= 0 && !u.gone && u.kind !== "heli") u.vehicle ? cars++ : men++;
  return `${cars} xe, ${men} lính`;
};
export function result(r: Report): HTMLElement {
  const root = el("div", "ket-tran");
  const p = el("div", "to bao-cao");
  const { o, w } = r;
  p.append(el("div", `dau ${o.win ? "thang" : "thua"}`, o.win ? "HOÀN THÀNH" : "THẤT BẠI"), el("small", "", "Báo cáo trận đánh"), el("h1", "", esc(r.title)));
  p.append(el("p", "vi-sao", `${esc(o.why)} <span>Phút ${mmss(w.t)}.</span>`));
  const two = el("div", "hai-cot");
  const a = el("div");
  if (r.goals.length) {
    if (o.win) a.append(el("div", "sao-to", starsOf(o.stars)));
    a.append(el("ul", "viec-hop", r.goals.map((g) => `<li class="${g.state} ${g.main ? "chinh" : ""}">${ic(g.state === "done" ? "xong" : g.state === "failed" || !o.win ? "hong" : "xong")}<span>${esc(g.text)}</span></li>`).join("")));
  }
  a.append(el("p", "mat", `<b>Ta mất:</b> ${lossOf(w, 0)}<br><b>Địch mất:</b> ${lossOf(w, 1)}`));
  const b = el("div", "dien-bien cuon", `<h3>Diễn biến</h3>${r.diary.length ? `<ol>${r.diary.slice(0, 40).map((d) => `<li><time>${mmss(d.t)}</time><span>${esc(d.text)}</span></li>`).join("")}</ol>` : "<p>Không có gì đáng ghi.</p>"}`);
  two.append(a, b);
  p.append(two);
  const say = el("div", "loi-cuoi");
  for (const [who, text] of r.talk) say.append(el("div", "cau", `${hasFace(who) ? face(who, 52) : ""}<div><b>${nameOf(who)}</b><p>${esc(text)}</p></div>`));
  if (r.hint) say.append(el("div", "cau goi-y", `${face("Lam", 52)}<div><b>Lam gợi ý</b><p>${esc(r.hint)}</p></div>`));
  if (o.win && r.gift) say.append(el("p", "them", `${ic("sao")} ${esc(r.gift)}`));
  p.append(say);
  const n = el("div", "nut");
  for (const q of r.buttons) n.append(btn(q.text, () => q.run(), q.main ? "ky" : ""));
  p.append(n);
  root.append(p);
  return root;
}
