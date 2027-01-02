/** CHỌN TRẬN TỰ DO: chiến trường bên trái, bốn lựa chọn bên phải. Nhớ lại lần chọn trước. */
import { PACKS } from "../content/forces";
import { ALL_GENERALS, type FreeOptions, freeSetup, LEVELS, MAX_GENERALS, RIVALS } from "../content/free";
import { GENERALS } from "../content/generals";
import { FREE_MAPS } from "../content/maps/tu-do";
import { LEAD_NAME } from "../content/rules";
import { SEASONS } from "../content/seasons";
import { Game } from "../sim/game";
import type { Season } from "../sim/types";
import { btn, el, esc } from "../ui/dom";
import { face, hasFace } from "../ui/portrait";
import { sketch } from "./brief";

const KEY = "ironsky.tu-do";
const base: FreeOptions = { map: 0, season: "mild", pack: "mech", generals: ["Sledgehammer", "Pincer", "Bulwark", "Alley Cat", "Thunderclap", "Broadside"], foe: 1, level: 0, seed: 1 };
const recall = (): FreeOptions => {
  try {
    const o = { ...base, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<FreeOptions>) };
    o.generals = (Array.isArray(o.generals) ? o.generals : base.generals).filter((g) => ALL_GENERALS.includes(g)).slice(0, MAX_GENERALS);
    return FREE_MAPS[o.map] && RIVALS[o.foe] && LEVELS[o.level] && SEASONS[o.season] && PACKS[o.pack] ? o : { ...base };
  } catch {
    return { ...base };
  }
};
const BRANCH = { land: "Lục quân", air: "Không quân", sea: "Hải quân" } as const;

export function freePage(a: { back(): void; go(o: FreeOptions, g: Game): void }): HTMLElement {
  const o = recall();
  o.seed = 1 + Math.floor(Math.random() * 9999);
  const root = el("div", "phong-hop chon-tran");
  const pic = el("div", "ban-ve");
  const right = el("div", "to-hop");
  const body = el("div", "bien-ban cuon");
  const foot = el("div", "chan");
  let game: Game | null = null;
  let wait = 0;
  const go = btn("Ký lệnh mở màn", () => {
    if (!game) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(o));
    } catch {
      // máy không cho ghi thì lần sau chọn lại
    }
    go.disabled = true;
    a.go({ ...o, generals: [...o.generals] }, game);
  }, "ky");
  /** Đổi bất cứ thứ gì thì dựng lại ván, gom các lần bấm nhanh làm một. */
  const rebuild = (): void => {
    game = null;
    go.disabled = true;
    clearTimeout(wait);
    wait = window.setTimeout(() => {
      if (!root.isConnected) return;
      game = new Game(freeSetup({ ...o, generals: [...o.generals] }));
      pic.replaceChildren(sketch(game, innerHeight <= 480 ? 600 : 1300));
      go.disabled = false;
    }, 260);
  };
  const row = <T>(title: string, L: [T, string][], get: () => T, set: (v: T) => void, about: () => string): HTMLElement => {
    const d = el("section", "muc-chon");
    const n = el("div", "nut");
    const t = el("p", "giai");
    const draw = (): void => {
      n.replaceChildren(...L.map(([v, name]) => {
        const b = btn(esc(name), () => {
          set(v);
          draw();
          rebuild();
        });
        b.setAttribute("aria-pressed", String(get() === v));
        return b;
      }));
      t.textContent = about();
    };
    draw();
    d.append(el("h3", "", title), n, t);
    return d;
  };
  const people = el("section", "muc-chon");
  const drawPeople = (): void => {
    people.replaceChildren(el("h3", "", `Tướng mang theo (${o.generals.length}/${MAX_GENERALS})`));
    const t = el("p", "giai", "Bốn người lục quân đầu tiên cầm bốn sư đoàn lúc mở màn. Số còn lại chờ sư đoàn mới.");
    for (const b of ["land", "air", "sea"] as const) {
      if (b === "sea" && !FREE_MAPS[o.map].map.sea) continue;
      const g = el("div", "chon-tuong");
      g.append(el("small", "", BRANCH[b]));
      for (const id of ALL_GENERALS) {
        const G = GENERALS[id];
        if (G.branch !== b) continue;
        const on = o.generals.includes(id);
        const q = btn(`${hasFace(id) ? face(id, 38) : ""}<span><b>${esc(id)}</b><small>${esc(G.styleName)}</small></span>`, () => {
          if (on) o.generals = o.generals.filter((k) => k !== id);
          else if (o.generals.length < MAX_GENERALS) o.generals.push(id);
          else return void (t.textContent = "Đủ sáu người rồi. Bỏ bớt một người trước đã.");
          drawPeople();
          rebuild();
        }, "", `${id}: ${G.about}`);
        q.setAttribute("aria-pressed", String(on));
        g.append(q);
      }
      people.append(g);
    }
    people.append(t);
  };
  /** Bản đồ không có biển thì tướng hải quân không chiếm chỗ. */
  const dropSea = (): void => {
    if (!FREE_MAPS[o.map].map.sea) o.generals = o.generals.filter((g) => GENERALS[g].branch !== "sea");
  };
  dropSea();
  drawPeople();
  body.append(
    el("small", "", `Không kịch bản. Giữ ${LEAD_NAME} số điểm, hoặc chiếm Tòa Tư Lệnh.`), el("h1", "", "Trận tự do"),
    row("Chiến trường", FREE_MAPS.map((m, i) => [i, m.map.name] as [number, string]), () => o.map, (v) => { o.map = v; dropSea(); drawPeople(); }, () => FREE_MAPS[o.map].about),
    row("Gói khởi đầu", (Object.keys(PACKS) as (keyof typeof PACKS)[]).map((k) => [k, PACKS[k].name] as [keyof typeof PACKS, string]), () => o.pack, (v) => (o.pack = v), () => `${PACKS[o.pack].about} ${PACKS[o.pack].perk}`),
    people,
    row("Mùa", (Object.keys(SEASONS) as Season[]).map((k) => [k, SEASONS[k].name] as [Season, string]), () => o.season, (v) => (o.season = v), () => SEASONS[o.season].about),
    row("Tư lệnh địch", RIVALS.map((r, i) => [i, r.name] as [number, string]), () => o.foe, (v) => (o.foe = v), () => `${RIVALS[o.foe].about} Gói ${PACKS[RIVALS[o.foe].pack].name}.`),
    row("Mức khó", LEVELS.map((l, i) => [i as 0 | 1 | 2, l.name] as [0 | 1 | 2, string]), () => o.level, (v) => (o.level = v), () => LEVELS[o.level].about)
  );
  foot.append(btn("Về bàn", a.back), go);
  right.append(body, foot);
  root.append(pic, right);
  pic.append(el("p", "cho-ve", "Đang trải bản đồ…"));
  rebuild();
  return root;
}
