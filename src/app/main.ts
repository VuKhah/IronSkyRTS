/** VÀO GAME: sảnh, phòng họp, trận, kết trận. Mỗi lúc chỉ có một màn hình đứng trên trang. */
import "../ui/fonts.css";
import "../ui/style.css";
import "./app.css";
import { MISSIONS, missionById } from "../content/campaign";
import { ENDINGS } from "../content/campaign/endings";
import type { Ctx } from "../content/campaign/kit";
import { type FreeOptions, freeSetup, RIVALS } from "../content/free";
import { FREE_MAPS } from "../content/maps/tu-do";
import { Game } from "../sim/game";
import { btn, el, esc, onEveryClick } from "../ui/dom";
import { tips } from "../ui/tip";
import { Sound } from "../sound/ears";
import { type Assets, loadAssets } from "../view/assets";
import { Battle } from "./battle";
import { brief } from "./brief";
import { ending } from "./ending";
import { freePage } from "./free";
import { lobby } from "./lobby";
import { options } from "./options";
import { result } from "./result";
import { ctxFor, dropSaved, keepProgress, keepSaved, nextMission, progress, RULES, type Saved, saved, settings } from "./store";

const app = document.getElementById("app")!;
const touch = matchMedia("(pointer: coarse)").matches;
const small = settings.quality === "low" || (settings.quality === "auto" && touch && Math.min(screen.width, screen.height) <= 820);
let battle: Battle | null = null;
tips();
const ears = new Sound(settings);

function show(...n: HTMLElement[]): void {
  battle?.dispose();
  battle = null;
  app.replaceChildren(...n);
}
/** Lời nhắn che cả trang: đang nạp, hỏi lại, báo hỏng. */
function cover(title: string, text: string, buttons: HTMLElement[] = []): { root: HTMLElement; bar(k: number): void } {
  const root = el("div", "che");
  const p = el("div", "to lon", `<h2>${esc(title)}</h2><p>${esc(text)}</p>`);
  const line = el("div", "tien-do", "<i></i>");
  if (buttons.length) {
    const n = el("div", "nut");
    n.append(...buttons);
    p.append(n);
  } else p.append(line);
  root.append(p);
  return { root, bar: (k) => ((line.firstElementChild as HTMLElement).style.width = `${Math.round(k * 100)}%`) };
}
const QUOTES = ["Tờ giấy thì nhẹ, chữ ký thì nặng.", "Bản đồ không biết sợ. Vì thế mới cần người ngồi trước nó.", "Đừng hỏi thắng được không. Hỏi thắng rồi thì giữ bằng gì.", "Người giỏi biết đánh chỗ nào. Người từng trải biết chỗ nào không cần đánh.", "Trước khi ký, đọc dòng Giá."];

let assets: Promise<Assets> | null = null;
let loadBar: (k: number) => void = () => {};
const need = (): Promise<Assets> => (assets ??= loadAssets(small, (k) => loadBar(k)));

/** Vào trận: nạp hình (lần đầu mới lâu), rồi trải bàn. */
async function fight(g: Game, meta: Omit<Saved, "v" | "log" | "tick" | "at">, look?: { x: number; z: number; span?: number }): Promise<void> {
  const c = cover("Đang trải bản đồ", `Đại tướng Hoài: "${QUOTES[Math.floor(Math.random() * QUOTES.length)]}"`);
  show(c.root);
  loadBar = c.bar;
  if (touch) goFull();
  let A: Assets;
  try {
    A = await need();
  } catch (e) {
    assets = null;
    console.error(e);
    return show(cover("Không nạp được hình", "Có thể mạng vừa rớt. Thử lại nhé.", [btn("Thử lại", () => void fight(g, meta, look), "ky"), btn("Về bàn", home)]).root);
  }
  await new Promise((r) => setTimeout(r, 30));
  const keep = (b: Battle): void => {
    if (!b.w.over) keepSaved({ ...meta, v: RULES, log: b.game.log, tick: b.w.tick, at: Date.now() });
  };
  const b = new Battle({ game: g, assets: A, set: settings, small, ears, look, onMenu: (q) => menu(q, meta), onOver: (q) => over(q, meta), onSave: keep });
  app.replaceChildren(b.root);
  battle = b;
  b.start();
  Object.assign(window, { tran: b });
}
function goFull(): void {
  const d = document.documentElement;
  if (document.fullscreenElement || !d.requestFullscreen) return;
  d.requestFullscreen({ navigationUI: "hide" })
    .then(() => (screen.orientation as unknown as { lock?(o: string): Promise<void> }).lock?.("landscape"))
    .catch(() => {});
}

// ==================== SẢNH ====================
function home(): void {
  show(lobby(saved(), {
    resume: () => void resume(),
    mission: (i) => meeting(i),
    free: freeRoom,
    options: () => {
      const o = el("div", "che");
      o.append(options({ inBattle: false, onSound: () => ears.levels(), close: () => o.remove(), wiped: home }));
      app.append(o);
    },
    ending: (id) => show(ending(id, home))
  }));
  // nạp hình sẵn trong lúc người chơi đọc
  setTimeout(() => void need().catch(() => (assets = null)), 900);
}
function meeting(i: number): void {
  const m = MISSIONS[i];
  const c = ctxFor(i, 1 + Math.floor(Math.random() * 9999));
  const s = saved();
  const open = (): void => show(brief(m, c, { back: home, go: (g) => void fight(g, { kind: "man", id: m.id, title: `Màn ${m.n}: ${m.title}`, seed: c.seed, ctx: c }) }));
  if (!s) return open();
  const o = cover("Còn một ván đang dở", `${s.title} đang dừng ở phút ${Math.floor(s.tick / 600)}. Vào phòng họp mới thì ván đó sẽ mất khi trận mới bắt đầu.`, [btn("Đánh tiếp ván đó", () => void resume(), "ky"), btn("Vào phòng họp mới", open), btn("Thôi", () => o.root.remove())]);
  app.append(o.root);
}

// ==================== TRẬN TỰ DO ====================
const freeMeta = (o: FreeOptions): Omit<Saved, "v" | "log" | "tick" | "at"> => ({ kind: "tu-do", id: "tu-do", title: `${FREE_MAPS[o.map].map.name}, gặp ${RIVALS[o.foe].name}`, seed: o.seed, ctx: { memory: {}, generals: o.generals, fails: 0, seed: o.seed }, opt: o });
function freeRoom(): void {
  const s = saved();
  const open = (): void => show(freePage({ back: home, go: (o, g) => void fight(g, freeMeta(o)) }));
  if (!s) return open();
  const o = cover("Còn một ván đang dở", `${s.title} đang dừng ở phút ${Math.floor(s.tick / 600)}. Mở trận mới thì ván đó sẽ mất.`, [btn("Đánh tiếp ván đó", () => void resume(), "ky"), btn("Mở trận mới", open), btn("Thôi", () => o.root.remove())]);
  app.append(o.root);
}

// ==================== TIẾP TỤC ====================
/** Dựng lại ván cũ bằng cách chạy lại sổ lệnh từ đầu. Lõi tất định nên ra đúng trận đó. */
async function resume(): Promise<void> {
  const s = saved();
  if (!s) return home();
  const m = s.kind === "man" ? missionById(s.id) : undefined;
  const setup = m ? () => m.setup(s.ctx) : s.kind === "tu-do" && s.opt ? () => freeSetup(s.opt as FreeOptions) : null;
  const again = (): void => {
    dropSaved();
    m ? meeting(MISSIONS.indexOf(m)) : s.kind === "tu-do" ? freeRoom() : home();
  };
  if (s.v !== RULES || !setup) return show(cover("Bản lưu cũ", "Ván này được lưu ở phiên bản trước của game. Luật đã đổi nên không chạy tiếp cho đúng được nữa.", [btn("Chơi lại từ đầu", again, "ky"), btn("Về bàn", home)]).root);
  const c = cover("Đang xếp lại bàn cờ", `${s.title}, phút ${Math.floor(s.tick / 600)}.`);
  show(c.root);
  await new Promise((r) => setTimeout(r, 40));
  try {
    const g = new Game(setup());
    let t = performance.now();
    for (const k of g.replay(s.log, s.tick, 20)) {
      if (performance.now() - t < 60) continue;
      c.bar(k);
      await new Promise((r) => setTimeout(r));
      t = performance.now();
    }
    g.log.length = 0;
    g.log.push(...s.log);
    await fight(g, { kind: s.kind, id: s.id, title: s.title, seed: s.seed, ctx: s.ctx, opt: s.opt });
    battle?.pause(true);
  } catch (e) {
    console.error(e);
    show(cover("Không mở lại được ván này", "Sổ lệnh bị hỏng.", [btn("Chơi lại từ đầu", again, "ky"), btn("Về bàn", home)]).root);
  }
}

// ==================== TRÌNH ĐƠN TRONG TRẬN ====================
function menu(b: Battle, meta: Omit<Saved, "v" | "log" | "tick" | "at">): void {
  if (b.ended) return;
  const was = b.paused;
  b.pause(true);
  const m = missionById(meta.id);
  const p = el("div", "hop-to trinh-don");
  const close = (): void => {
    b.hud.closeModal();
    if (!was) b.pause(false);
  };
  p.append(
    el("h2", "", esc(meta.title)),
    btn("Tiếp tục", close, "chinh"),
    btn("Cài đặt", () => b.hud.modal(options({ inBattle: true, onSound: () => ears.levels(), close }))),
    btn("Phím tắt", () => b.hud.modal(keys(close))),
    btn("Đánh lại từ đầu", () => {
      p.replaceChildren(el("h2", "", "Bỏ ván này, đánh lại từ đầu?"), btn("Đánh lại", () => {
        dropSaved();
        if (m) meeting(MISSIONS.indexOf(m));
        else if (meta.opt) void fight(new Game(freeSetup(meta.opt as FreeOptions)), meta);
      }, "do"), btn("Thôi", close));
    }),
    btn("Lưu và về bàn", () => home())
  );
  b.hud.modal(p);
}
function keys(close: () => void): HTMLElement {
  const p = el("div", "hop-to phim", `<h2>Phím tắt</h2><dl>${([["Bấm ký hiệu", "Mở bảng của sư đoàn, công trình, vùng đất"], ["Kéo từ ký hiệu", "Vẽ mũi tên: thả ở đất địch là đánh, đất ta là tới đứng"], ["Chuột phải, chạm giữ", "Ra lệnh nhanh cho thứ đang chọn"], ["Cuộn, chụm hai ngón", "Phóng to, thu nhỏ"], ["Phím cách", "Tạm dừng. Vẫn ra lệnh được"], ["1, 2, 3", "Tốc độ"], ["Chuột phải lên nút", "Đọc xem nó làm gì. Trên điện thoại thì chạm giữ"], ["C", "Cất hoặc bày lại các ô"], ["Tab", "Sư đoàn kế tiếp"], ["Enter", "Ký tờ đang mở"], ["G, U, V", "Bật tắt giao thông, đơn vị, tầm nhìn"], ["F", "Đổi góc nhìn"]] as [string, string][]).map(([a, c]) => `<dt>${a}</dt><dd>${c}</dd>`).join("")}</dl>`);
  p.append(btn("Xong", close, "chinh"));
  return p;
}

// ==================== KẾT TRẬN ====================
function over(b: Battle, meta: Omit<Saved, "v" | "log" | "tick" | "at">): void {
  dropSaved();
  const m = missionById(meta.id);
  const o = b.w.script?.outcome;
  if (!o) return home();
  if (!m) {
    const opt = meta.opt as FreeOptions;
    const again = (): void => void fight(new Game(freeSetup(opt)), meta);
    const foe = RIVALS[opt?.foe]?.name ?? "Tư lệnh địch";
    return show(result({
      title: meta.title, o, goals: [], talk: [["Lam", o.win ? `${foe} đã rời bàn trước. Tôi ghi vào sổ nhé.` : `${foe} thắng ván này. Bản đồ vẫn còn đó, Tư lệnh.`]], diary: b.hud.diary, w: b.w,
      buttons: [{ text: "Đánh lại ván này", main: !o.win, run: again }, { text: "Đổi cách chọn", main: o.win, run: freeRoom }, { text: "Về bàn", run: home }]
    }));
  }
  const i = MISSIONS.indexOf(m);
  if (o.win) {
    progress.stars[m.id] = Math.max(progress.stars[m.id] ?? 0, o.stars);
    Object.assign(progress.memory, o.memory);
    delete progress.fails[m.id];
  } else progress.fails[m.id] = (progress.fails[m.id] ?? 0) + 1;
  const last = o.win ? ENDINGS[(o.memory.ket ?? 0) - 1] : undefined;
  if (last && !progress.endings.includes(last.id)) progress.endings.push(last.id);
  keepProgress();
  const next = MISSIONS[i + 1];
  const { w } = b;
  const page = result({
    title: `${m.n}. ${m.title}`, o, goals: w.script!.goals, talk: m.end(o), gift: m.gift, diary: b.hud.diary, w, hint: !o.win && (progress.fails[m.id] ?? 0) >= 2 ? m.hint : undefined,
    buttons: o.win ? [...(last ? [{ text: "Xem đoạn kết", main: true, run: () => show(ending(last.id, home)) }] : []), ...(next ? [{ text: `Màn sau: ${next.title}`, main: true, run: () => meeting(i + 1) }] : []), { text: "Đánh lại", run: () => meeting(i) }, { text: "Về bàn", run: home }] : [{ text: "Đánh lại", main: true, run: () => meeting(i) }, { text: "Về bàn", run: home }]
  });
  show(page);
}

// ==================== MỞ TRANG ====================
onEveryClick(() => ears.play("nut"));
// Chờ phông rồi mới hiện chữ: phông thay chưa kịp đổi thì dấu tiếng Việt rời khỏi chữ. Mạng chậm thì chờ tối đa 2 giây.
await Promise.race([
  Promise.all(["500 16px 'IS Chu'", "600 16px 'IS Chu'", "700 16px 'IS Chu'", "500 16px 'IS Giay'", "700 16px 'IS Giay'", "italic 500 16px 'IS Giay'"].map((f) => document.fonts.load(f, "aỎế"))).catch(() => {}),
  new Promise((r) => setTimeout(r, 2000))
]);
const q = new URLSearchParams(location.search);
if (q.has("man")) {
  // chỉ để thử: ?man=3 vào thẳng màn 3
  const i = Math.max(0, Math.min(MISSIONS.length - 1, +(q.get("man") || nextMission() + 1) - 1));
  const c: Ctx = ctxFor(i, +(q.get("seed") ?? 1));
  const m = MISSIONS[i];
  void fight(new Game(m.setup(c)), { kind: "man", id: m.id, title: `Màn ${m.n}: ${m.title}`, seed: c.seed, ctx: c });
} else if (q.has("hop")) meeting(Math.max(0, Math.min(MISSIONS.length - 1, +q.get("hop")! - 1)));
else if (import.meta.env.DEV && q.has("bien")) {
  // chỉ để thử: hai hạm đội gặp nhau
  void import("../sim/bien-thu").then(({ BIEN_THU }) => fight(new Game({
    map: BIEN_THU, seed: 1, seasons: ["mild"], fronts: [], sea: true, sides: [{}, {}], rules: { points: false, hq: false, ports: false },
    build(w) {
      const N = w.navy!;
      N.addFleet({ side: 0, name: "Hạm đội 1", general: "Broadside", ships: ["battleship", "gunship", "frigate", "missile", "aaship", "sub"], x: 200, z: 320 });
      N.addFleet({ side: 1, name: "Hạm đội địch", general: "Fathom", ships: ["battleship", "gunship", "frigate", "missile", "aaship", "sub"], x: 700, z: 320 });
      N.order(0, { f: 0, act: "attack", x: 620, z: 330 });
      N.order(1, { f: 1, act: "attack", x: 330, z: 330 });
    }
  }), { kind: "man", id: "thu", title: "Biển thử", seed: 1, ctx: ctxFor(0, 1) }, { x: 200, z: 320, span: 260 }));
} else home();
