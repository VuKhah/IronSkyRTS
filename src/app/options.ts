/** CÀI ĐẶT: dùng chung cho sảnh và cho trình đơn trong trận. */
import type { Settings } from "../ui/desk";
import { btn, el } from "../ui/dom";
import { clearProgress, keepSettings, settings } from "./store";

const slider = (name: string, key: "sound" | "music", onChange: () => void): HTMLElement => {
  const d = el("label", "keo-thanh", `<span>${name}</span>`);
  const i = el("input");
  i.type = "range";
  i.min = "0";
  i.max = "1";
  i.step = "0.05";
  i.value = String(settings[key]);
  i.oninput = () => {
    settings[key] = +i.value;
    keepSettings();
    onChange();
  };
  d.append(i);
  return d;
};
const choice = <T extends string>(name: string, about: string, L: [T, string][], get: () => T, set: (v: T) => void): HTMLElement => {
  const d = el("div", "lua", `<div><span>${name}</span><small>${about}</small></div>`);
  const n = el("div", "nut");
  const draw = (): void =>
    n.replaceChildren(...L.map(([v, t]) => {
      const b = btn(t, () => {
        set(v);
        keepSettings();
        draw();
      });
      b.setAttribute("aria-pressed", String(get() === v));
      return b;
    }));
  draw();
  d.append(n);
  return d;
};
export function options(o: { inBattle: boolean; onSound(): void; close(): void; wiped?(): void }): HTMLElement {
  const p = el("div", "hop-to cai-dat");
  const yes: [string, string][] = [["1", "Có"], ["0", "Không"]];
  p.append(
    el("h2", "", "Cài đặt"),
    slider("Tiếng súng, tiếng máy", "sound", o.onSound),
    slider("Nhạc", "music", o.onSound),
    choice<Settings["quality"]>("Hình ảnh", o.inBattle ? "Có hiệu lực từ trận sau." : "Tự động: máy chậm thì tự giảm độ nét.", [["auto", "Tự động"], ["high", "Cao"], ["low", "Thấp"]], () => settings.quality, (v) => (settings.quality = v)),
    choice("Lời tướng cạnh ký hiệu", "Tắt thì chỉ còn tin quan trọng.", yes, () => (settings.bubbles ? "1" : "0"), (v) => (settings.bubbles = v === "1")),
    choice("Rung màn hình khi nổ lớn", "", yes, () => (settings.shake ? "1" : "0"), (v) => (settings.shake = v === "1"))
  );
  if (!o.inBattle) {
    const d = el("div", "lua", "<div><span>Xóa tiến trình</span><small>Quên hết sao, quyết định và ván đang dở.</small></div>");
    const n = el("div", "nut");
    const ask = btn("Xóa", () => {
      const sure = btn("Chắc chắn xóa", () => {
        clearProgress();
        o.wiped?.();
      }, "do");
      n.replaceChildren(sure, btn("Thôi", () => n.replaceChildren(ask)));
    });
    n.append(ask);
    d.append(n);
    p.append(d);
  }
  const f = el("div", "nut");
  f.append(btn("Xong", () => o.close(), "chinh"));
  p.append(f);
  return p;
}
