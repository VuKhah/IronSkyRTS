/** Vài hàm dựng giao diện. Không dùng thư viện: ít thứ để hỏng, và chạy được ngay trên điện thoại cũ. */
import type { Tags } from "../content/tags";
import { ICON } from "./icons";

export const el = <K extends keyof HTMLElementTagNameMap>(t: K, c = "", h?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(t);
  if (c.trim()) e.className = c.trim().replace(/\s+/g, " ");
  if (h !== undefined) e.innerHTML = h;
  return e;
};
export const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export const ic = (name: string, c = "i"): string => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[name] ?? ICON.hoi}"/></svg>`;

/** Mọi nút đều qua đây, để có chung một tiếng bấm. */
let click: () => void = () => {};
export const onEveryClick = (f: () => void): void => void (click = f);
export function btn(h: string, f: (b: HTMLButtonElement) => void, c = "", title = ""): HTMLButtonElement {
  const b = el("button", c, h);
  b.type = "button";
  if (title) {
    b.dataset.mo = title;
    b.setAttribute("aria-label", title.replace(/<[^>]+>/g, " ").trim());
  }
  b.onclick = (e) => {
    e.stopPropagation();
    click();
    f(b);
  };
  return b;
}
/** Nhãn VIỆC của quân. Quân chủng đứng đầu danh sách chỉ để lọc trong Xưởng, trong trận không hiện. */
const viec = (tags?: Tags): string => (tags ?? []).slice(1).map((t) => `<i class="nhan">${t}</i>`).join("");
/** Lời mô tả của một nút: tên, chuyện nó làm, mặt xấu, và vì sao chưa dùng được. */
export const mota = (name: string, text = "", o: { cost?: number; bad?: string; no?: string; tags?: Tags } = {}): string =>
  `<b>${name}</b>${viec(o.tags)}${o.cost ? `<em>${ic("tien")}${o.cost}</em>` : ""}${text ? `<p>${text}</p>` : ""}${o.bad ? `<p class="xau">${o.bad}</p>` : ""}${o.no ? `<p class="no">${o.no}</p>` : ""}`;
/** Ô hình: bấm trái là làm, bấm phải là đọc. */
export function tile(o: { pic: string; mo: string; f(): void; cap?: string; cost?: number; no?: string; wait?: string; on?: boolean; c?: string }): HTMLButtonElement {
  const b = btn(`${o.pic}${o.cap ? `<span>${o.cap}</span>` : ""}${o.cost ? `<em>${o.cost}</em>` : ""}${o.wait ? `<i>${o.wait}</i>` : ""}`, o.f, `o-hinh ${o.no ? "cho" : ""} ${o.c ?? ""}`, o.mo);
  if (o.on !== undefined) b.setAttribute("aria-pressed", String(o.on));
  return b;
}
/** Nút lệnh: hình ở trên, một hai chữ ở dưới. */
export function cmd(icon: string, name: string, f: () => void, o: { c?: string; no?: string; mo?: string; chi?: string } = {}): HTMLButtonElement {
  const b = btn(`${ic(icon)}<span>${name}</span>`, f, `lenh ${o.no ? "cho" : ""} ${o.c ?? ""}`, o.mo || o.no ? mota(name, o.mo, { no: o.no }) : "");
  if (o.chi) b.dataset.chi = o.chi;
  return b;
}
export const mmss = (t: number): string => {
  const s = Math.max(0, Math.ceil(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
export const num = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
