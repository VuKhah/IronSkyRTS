/** TRANG KẾT: một tờ giấy, chữ hiện ra từng dòng. */
import { ENDINGS } from "../content/campaign/endings";
import { btn, el, esc } from "../ui/dom";
import { PEN } from "./atlas";

export function ending(id: string, home: () => void): HTMLElement {
  const E = ENDINGS.find((e) => e.id === id) ?? ENDINGS[0];
  const root = el("div", "ket-tran doan-ket");
  const p = el("div", "to bao-cao");
  p.append(el("h1", "", esc(E.id)));
  [...E.lines, E.last].forEach((t, i) => {
    const q = el("p", i === E.lines.length ? "cuoi" : "", esc(t));
    q.style.animationDelay = `${0.5 + i * 1.5}s`;
    p.append(q);
  });
  const foot = el("div", "nut");
  foot.append(btn("Về bàn", home, "ky"), el("small", "", `${esc(E.why)} Còn ${ENDINGS.length - 1} cái kết khác.`));
  p.append(foot);
  root.append(p, el("div", "cho-but", PEN));
  return root;
}
