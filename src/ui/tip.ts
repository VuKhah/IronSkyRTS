/** Ô MÔ TẢ dùng chung. Thứ gì có data-mo thì đọc được: chuột phải là hiện ngay, rê chuột một lúc cũng hiện, ngón tay thì chạm giữ. */
import { el } from "./dom";

const HOVER = 420;
const HOLD = 430;

export function tips(): void {
  const box = el("div", "mo-ta");
  box.hidden = true;
  box.setAttribute("role", "tooltip");
  document.body.append(box);
  let wait = 0;
  let from: HTMLElement | null = null;
  /** vừa đọc bằng chạm giữ: nhấc tay ra không tính là bấm */
  let read = false;
  const of = (e: Event): HTMLElement | null => (e.target instanceof Element ? e.target.closest<HTMLElement>("[data-mo]") : null);
  const hide = (): void => {
    clearTimeout(wait);
    wait = 0;
    from = null;
    box.hidden = true;
  };
  const show = (t: HTMLElement): void => {
    clearTimeout(wait);
    if (!t.isConnected || !t.dataset.mo) return;
    from = t;
    box.innerHTML = t.dataset.mo;
    box.hidden = false;
    const r = t.getBoundingClientRect();
    const w = box.offsetWidth;
    const h = box.offsetHeight;
    const g = 8;
    const W = window.innerWidth;
    const H = window.innerHeight;
    // ưu tiên phía không che các nút bên cạnh: trên hoặc dưới; chật hoặc sát mép phải thì sang bên
    let x = r.left + r.width / 2 - w / 2;
    let y = r.top - h - g;
    if (y < g) y = r.bottom + g;
    if (y + h > H - g || r.right > W - 74) {
      y = Math.max(g, Math.min(H - h - g, r.top + r.height / 2 - h / 2));
      x = r.left - w - g > 0 ? r.left - w - g : r.right + g;
    }
    box.style.left = `${Math.round(Math.max(g, Math.min(W - w - g, x)))}px`;
    box.style.top = `${Math.round(y)}px`;
  };
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const t = of(e);
    if (t && from && t.dataset.mo === from.dataset.mo) return void (from = t);
    if (t === from) return;
    const open = !box.hidden;
    hide();
    if (t) wait = window.setTimeout(() => show(t), open ? 60 : HOVER);
  });
  document.addEventListener("contextmenu", (e) => {
    const t = of(e);
    if (!t) return;
    e.preventDefault();
    show(t);
  });
  document.addEventListener("pointerdown", (e) => {
    const t = of(e);
    read = false;
    if (e.button === 0) {
      hide();
      // vừa bấm thì thôi mô tả, cho tới khi rê sang nút khác
      if (e.pointerType === "mouse") from = t;
    }
    if (t && e.pointerType !== "mouse")
      wait = window.setTimeout(() => {
        read = true;
        show(t);
      }, HOLD);
  }, true);
  for (const k of ["pointerup", "pointercancel"] as const) document.addEventListener(k, () => box.hidden && clearTimeout(wait), true);
  document.addEventListener("click", (e) => {
    if (!read) return;
    read = false;
    e.stopPropagation();
    e.preventDefault();
  }, true);
  window.addEventListener("keydown", hide);
}
