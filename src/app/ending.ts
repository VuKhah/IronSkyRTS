/** TRANG KẾT: tranh phủ kín màn hình, tờ giấy nằm bên phải (chỗ tranh để trống), chữ hiện ra từng dòng. Tranh gốc ở art/nguon/ket-*.webp. */
import nguoiThang from "../assets/ket/nguoi-thang.webp?url";
import troiSang from "../assets/ket/troi-sang.webp?url";
import troiSat from "../assets/ket/troi-sat.webp?url";
import { ENDINGS } from "../content/campaign/endings";
import { btn, el, esc } from "../ui/dom";

const ART: Record<string, string> = { "Trời sáng": troiSang, "Người thắng": nguoiThang, "Trời sắt": troiSat };

export function ending(id: string, home: () => void): HTMLElement {
  const E = ENDINGS.find((e) => e.id === id) ?? ENDINGS[0];
  const root = el("div", "ket-tran doan-ket");
  const p = el("div", "to bao-cao");
  p.append(el("h1", "", esc(E.id)));
  [...E.lines, E.last].forEach((t, i) => {
    const q = el("p", i === E.lines.length ? "cuoi" : "", esc(t));
    q.style.animationDelay = `${2 + i * 1.5}s`;
    p.append(q);
  });
  const foot = el("div", "nut");
  foot.append(btn("Về bàn", home, "ky"), el("small", "", `${esc(E.why)} Còn ${ENDINGS.length - 1} cái kết khác.`));
  p.append(foot);
  root.append(el("div", "tranh-ket", `<img src="${ART[E.id]}" alt="">`), p);
  return root;
}
