/** PHÒNG HỌP: bản đồ chiến trường, những người ngồi quanh bàn, và việc phải làm. Ký thì trận bắt đầu. */
import type { Ctx, Mission } from "../content/campaign/kit";
import { Game } from "../sim/game";
import { btn, el, esc, ic } from "../ui/dom";
import { nameOf } from "../content/people";
import { face, hasFace } from "../ui/portrait";
import { NATION } from "../ui/board";
import { drawPaper } from "../view/paper";

export interface BriefDoes {
  go(g: Game): void;
  back(): void;
}
/** Bản đồ giấy có đánh dấu quân ta và chỗ phải tới. Địch thì không vẽ: đó là việc của trinh sát. */
export function sketch(g: Game, width: number): HTMLCanvasElement {
  const { w } = g;
  const c = drawPaper(w.map, width);
  const x = c.getContext("2d")!;
  const k = c.width / w.map.w;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.lineJoin = "round";
  // quân ta trước, tên vùng sau: tên nào vướng ký hiệu thì xuống dưới chấm
  const taken: [number, number][] = [];
  for (const d of w.divs) {
    if (d.side !== 0 || d.dead) continue;
    const a = d.c.x * k;
    let b = d.c.z * k + 18;
    while (taken.some((q) => Math.abs(q[0] - a) < 36 && Math.abs(q[1] - b) < 23)) b += 23;
    taken.push([a, b]);
    x.fillStyle = NATION[0];
    x.strokeStyle = "#17242c";
    x.lineWidth = 2;
    x.fillRect(a - 17, b - 10, 34, 20);
    x.strokeRect(a - 17, b - 10, 34, 20);
    x.beginPath();
    x.moveTo(a - 17, b - 10);
    x.lineTo(a + 17, b + 10);
    x.moveTo(a + 17, b - 10);
    x.lineTo(a - 17, b + 10);
    x.stroke();
  }
  for (const P of w.provs) {
    const main = P.kind !== "wild";
    const X = P.x * k;
    const Z = P.z * k;
    x.fillStyle = P.owner < 0 ? "#8d8672" : NATION[P.nation];
    x.strokeStyle = "#2b251b";
    x.lineWidth = 1.6;
    x.beginPath();
    x.arc(X, Z, main ? 6.5 : 4.5, 0, 7);
    x.fill();
    x.stroke();
    x.font = `${main ? 700 : 600} ${main ? 17 : 14}px "IS Chu",sans-serif`;
    const text = P.name.toUpperCase();
    const half = x.measureText(text).width / 2;
    const at = [Z - 17, Z + 18, Z - 36, Z + 38].find((y) => !taken.some((q) => Math.abs(q[0] - X) < half + 19 && Math.abs(q[1] - y) < 19)) ?? Z - 17;
    x.lineWidth = 4;
    x.strokeStyle = "#ece3cbd8";
    x.strokeText(text, X, at);
    x.fillStyle = "#2b251b";
    x.fillText(text, X, at);
  }
  let n = 0;
  for (const q of w.script?.goals ?? []) {
    if (!q.main || q.x === undefined) continue;
    n++;
    x.strokeStyle = "#a8322a";
    x.lineWidth = 3.4;
    // khoanh bằng tay: vòng không khép kín
    x.beginPath();
    x.ellipse(q.x * k, q.z! * k, 46, 34, -0.25, 0.3, 6.2);
    x.stroke();
    if (n > 1 || (w.script?.goals.filter((o) => o.main && o.x !== undefined).length ?? 0) > 1) {
      x.font = '700 26px "IS Giay",serif';
      x.fillStyle = "#a8322a";
      x.fillText(String(n), q.x * k + 50, q.z! * k - 32);
    }
  }
  c.className = "so-do";
  return c;
}

export function brief(m: Mission, c: Ctx, a: BriefDoes): HTMLElement {
  const root = el("div", "phong-hop");
  const pic = el("div", "ban-ve", '<p class="cho-ve">Đang trải bản đồ…</p>');
  const talk = el("div", "bien-ban cuon");
  talk.append(el("small", "", `${m.month}. Màn ${m.n}`), el("h1", "", m.title));
  m.brief(c).forEach(([who, text], i) => {
    const d = el("div", "cau", `${hasFace(who) ? face(who, 58) : ""}<div><b>${nameOf(who)}</b><p>${esc(text)}</p></div>`);
    d.style.animationDelay = `${0.25 + i * 0.55}s`;
    talk.append(d);
  });
  if (c.fails >= 2) talk.append(el("div", "cau goi-y", `${face("Lam", 58)}<div><b>Lam gợi ý</b><p>${esc(m.hint)}</p></div>`));
  talk.append(el("h3", "", "Việc phải làm"), el("ul", "viec-hop", m.tasks.map((t) => `<li class="${t.main ? "chinh" : ""}">${ic(t.main ? "sao" : "co")}<span>${esc(t.text)}${t.main ? "" : " <em>(phụ)</em>"}</span></li>`).join("")), el("h3", "", "Ta có"), el("p", "luc-luong", esc(m.force)));
  const foot = el("div", "chan");
  let game: Game | null = null;
  const go = btn("Ký lệnh mở màn", () => {
    if (!game) return;
    go.disabled = true;
    foot.append(el("div", "dau", "ĐÃ KÝ"));
    setTimeout(() => a.go(game!), 620);
  }, "ky");
  go.disabled = true;
  foot.append(btn("Về bàn", () => a.back()), go);
  const right = el("div", "to-hop");
  right.append(talk, foot);
  root.append(pic, right);
  // dựng ván mất gần một giây: để màn hình hiện ra trước đã
  setTimeout(async () => {
    await Promise.all(["700 17px", "600 14px"].map((f) => document.fonts.load(`${f} "IS Chu"`, "Ỏ"))).catch(() => {});
    game = new Game(m.setup(c));
    pic.replaceChildren(sketch(game, innerHeight <= 480 ? 600 : 1400));
    go.disabled = false;
  }, 60);
  return root;
}
