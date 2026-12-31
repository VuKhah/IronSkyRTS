/** SẢNH: bàn làm việc của Tư lệnh. Bản đồ Biển Thiếc với những chiếc ghim đã cắm, một cây bút, và vài tập hồ sơ. */
import { MISSIONS } from "../content/campaign";
import { btn, el, esc, ic, mmss } from "../ui/dom";
import { pic } from "../ui/pics";
import { atlas, PEN } from "./atlas";
import { logo, RULE } from "./logo";
import { allDone, nextMission, progress, type Saved } from "./store";

export interface LobbyDoes {
  resume(): void;
  mission(i: number): void;
  free(): void;
  options(): void;
  ending(id: string): void;
}
export const starsOf = (n: number): string => `<span class="sao" aria-label="${n} sao">${[0, 1, 2].map((i) => ic("sao", `i ${i < n ? "co" : ""}`)).join("")}</span>`;
const CHAPTER = ["", "Chương 1: Đêm Sắt", "Chương 2: Biển Thiếc", "Chương 3: Bầu Trời Sắt"];

export function lobby(s: Saved | null, a: LobbyDoes): HTMLElement {
  const root = el("div", "sanh");
  const now = nextMission();
  const done = allDone();
  let pick = now;
  const map = el("div", "ban-do", atlas());
  const pins = el("div", "ghim");
  const card = el("div", "ho-so");

  const drawCard = (): void => {
    const m = MISSIONS[pick];
    const got = progress.stars[m.id];
    card.replaceChildren(el("small", "", `${CHAPTER[m.chapter]}. ${m.month}`), el("h2", "", `${m.n}. ${m.title}`), el("p", "", esc(m.gist)));
    if (got !== undefined) card.append(el("div", "", starsOf(got)));
    card.append(btn(got === undefined ? "Vào phòng họp" : "Đánh lại màn này", () => a.mission(pick), "ky"));
    // hồ sơ nằm ở phía còn trống của bản đồ
    card.classList.toggle("trai", m.pin[0] > 560);
  };
  const drawPins = (): void => {
    pins.replaceChildren();
    let thread = "";
    MISSIONS.forEach((m, i) => {
      if (i > now) return;
      if (i) thread += `<path d="M${MISSIONS[i - 1].pin[0]} ${MISSIONS[i - 1].pin[1]}Q${(MISSIONS[i - 1].pin[0] + m.pin[0]) / 2} ${(MISSIONS[i - 1].pin[1] + m.pin[1]) / 2 + 14} ${m.pin[0]} ${m.pin[1]}"/>`;
      const b = btn(`<i></i><span>${m.n}</span>`, () => {
        if (pick === i) return a.mission(i);
        pick = i;
        drawPins();
        drawCard();
      }, `${m.id in progress.stars ? "xong" : "moi"} ${i === pick ? "chon" : ""}`, `Màn ${m.n}: ${m.title}`);
      b.style.left = `${m.pin[0] / 10}%`;
      b.style.top = `${m.pin[1] / 6.4}%`;
      pins.append(b);
    });
    pins.prepend(el("div", "chi-do", `<svg viewBox="0 0 1000 640" fill="none" stroke="#a03226" stroke-width="2.2">${thread}</svg>`));
  };
  drawPins();
  drawCard();
  map.append(pins, card);

  const nav = el("nav", "muc-luc");
  if (s) nav.append(btn(`${ic("chay")}<b>Tiếp tục</b><small>${esc(s.title)}, phút ${mmss(s.tick / 10)}</small>`, () => a.resume(), "nhat"));
  const m = MISSIONS[now];
  nav.append(btn(`${ic("co")}<b>Chiến dịch</b><small>${done ? "Đã xong cả mười hai màn" : `Màn ${m.n}: ${esc(m.title)}`}</small>`, () => a.mission(now), s ? "" : "nhat"));
  nav.append(btn(`${ic("danh")}<b>Trận tự do</b><small>Chọn bản đồ, tướng, đối thủ</small>`, () => a.free()));
  nav.append(btn(`${ic("cai")}<b>Cài đặt</b>`, () => a.options()));
  const left = el("div", "ten-game", `<h1>${logo()}</h1>${RULE}<p>Tổng chỉ huy chiến trường</p>`);
  left.append(nav);
  if (progress.endings.length) {
    const L = el("div", "ket-da-xem");
    L.append(el("small", "", `Đã thấy ${progress.endings.length} trên 3 cái kết`));
    for (const id of progress.endings) L.append(btn(id, () => a.ending(id)));
    left.append(L);
  }
  map.append(el("div", "dinh", "<i></i><i></i><i></i><i></i>"));
  root.append(el("div", "mo-hinh-xe", pic("to_titan")), left, map, el("div", "mo-hinh-bay", pic("to_falcon")), el("div", "cho-but", PEN));
  return root;
}
