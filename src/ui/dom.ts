/** Vài hàm dựng giao diện. Không dùng thư viện: ít thứ để hỏng, và chạy được ngay trên điện thoại cũ. */
import { ICON } from "./icons";

export const el = <K extends keyof HTMLElementTagNameMap>(t: K, c = "", h?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(t);
  if (c) e.className = c;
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
    b.title = title;
    b.setAttribute("aria-label", title);
  }
  b.onclick = (e) => {
    e.stopPropagation();
    click();
    f(b);
  };
  return b;
}
export const mmss = (t: number): string => {
  const s = Math.max(0, Math.ceil(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
export const num = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
