/** GIAO DIỆN TRONG TRẬN. Thanh tình hình và cột mục luôn thấy; mỗi mục mở một ô nhỏ, mở nhiều ô cùng lúc được. Tin tìm đến người chơi, tờ trình là thứ duy nhất màu giấy sáng. */
import { TRUCK_REACH } from "../content/economy";
import { FLAK, RADAR_REACH } from "../content/weapons";
import { LEAD_NAME, LEAD_TIME, PORT_TIME, SWAP_CALM } from "../content/rules";
import { NUKE, ORBITAL } from "../content/strategic";
import { ABILITIES, type AbilityId } from "../content/abilities";
import { DIVISIONS } from "../content/divisions";
import { EFFECTS, FX_TIME } from "../content/effects";
import { far, long, pct } from "../content/words";
import { GENERAL_COST, GENERALS, PLAN_NAME } from "../content/generals";
import { nameOf, PEOPLE } from "../content/people";
import { SEASONS, WAVE_ABOUT, WAVE_NAME } from "../content/seasons";
import { STRUCT_GUNS, STRUCTS } from "../content/structures";
import { UNITS, type UnitKind } from "../content/units";
import type { Aim as AirAim } from "../sim/air";
import { freeGenerals } from "../sim/army";
import type { Pt, StructKind } from "../sim/mapdef";
import { whyNotBuild } from "../sim/orders";
import type { Paper } from "../sim/proposals";
import { repBand, scoreNeed, scoreOf } from "../sim/provinces";
import { RECON } from "../content/recon";
import type { Division, Ev, Side } from "../sim/types";
import { TILT } from "../view/camera";
import { type Aim, NATION, type Sel } from "./board";
import { type Desk, freshness, odds, placeOf, SURE_COLOR } from "./desk";
import { btn, el, esc, ic, mmss, mota, num } from "./dom";
import { dial, GOC, RES } from "./dial";
import { WAVE_ICON } from "./icons";
import { panel } from "./panels";
import { pic } from "./pics";
import { face, hasFace } from "./portrait";
import { shortName, TABS, type TabId } from "./tabs";

interface News {
  text: string;
  x?: number;
  z?: number;
  heavy: boolean;
  kind: string;
  n: number;
  left: number;
  t: number;
}
/** tin lớn nhưng là tin mừng: không tô đỏ */
const GOOD = ["take", "lead", "broke"];
interface Line {
  who: string;
  text: string;
  x?: number;
  z?: number;
}
export interface Hint {
  kind: string;
  id: number;
  prov: number;
  x?: number;
  z?: number;
}
const REP_COLOR: Record<string, string> = { "Đồng minh": "#4a90d9", "Phát triển": "#5f9f86", "Trung lập": "#58a06c", "Kẻ ác": "#a8443d", "Độc tài": "#ff3a2a", "Không thể tha thứ": "#ff3a2a" };

/** Bớt điểm của một nét vẽ cho lệnh gọn, không đổi hình. */
const thin = (L: readonly Pt[]): Pt[] => {
  let long = 0;
  for (let i = 1; i < L.length; i++) long += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]);
  const gap = Math.max(10, long / 140);
  const out: Pt[] = [];
  for (const p of L) {
    const l = out[out.length - 1];
    if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) >= gap) out.push([Math.round(p[0]), Math.round(p[1])]);
  }
  return out;
};
export class Hud {
  readonly root = el("div", "ui");
  readonly thanh = el("div", "bang thanh");
  readonly ben = el("nav", "ben");
  readonly cua = el("div", "cua");
  readonly goc = el("div", "goc");
  readonly viec = el("div", "viec");
  readonly tin = el("div", "tin-moi");
  readonly giay = el("div", "giay");
  readonly sd = el("section", "bang sd");
  readonly ngam = el("div", "bang ngam");
  readonly thoai = el("div", "thoai");
  readonly bao = el("div", "bao");
  readonly hop = el("div", "hop");
  /** các ô đang mở, ô mở trước đứng trước */
  wins: TabId[] = [];
  private kept: TabId[] = ["quan"];
  private readonly frames = new Map<TabId, { box: HTMLElement; body: HTMLElement; n: HTMLElement }>();
  /** tin đã báo, mới nhất đứng đầu */
  readonly past: News[] = [];
  split: { d: number; bns: number[] } | null = null;
  note = -1;
  thin = false;
  noDefence = false;
  /** hạm đội gắn thêm khi có biển */
  paperImg: HTMLCanvasElement | null = null;
  private paper = -1;
  private news: News[] = [];
  private lines: Line[] = [];
  private line: { l: Line; left: number } | null = null;
  private dirty = true;
  private slowAt = 0;
  private pressing = false;
  private toastT = 0;
  private confirm: { nodes: HTMLElement[]; line?: Pt[]; at?: { x: number; z: number } } | null = null;
  private goalsOpen = 7;
  hint: Hint | null = null;
  /** những chuyện lớn đã xảy ra, để kể lại lúc kết trận */
  readonly diary: { t: number; text: string }[] = [];

  constructor(readonly d: Desk) {
    const { root } = this;
    for (const [e, id] of [[this.viec, "viec"], [this.goc, "goc"], [this.tin, "tin"], [this.thoai, "thoai"], [this.sd, "sd"], [this.giay, "giay"], [this.cua, "cua"], [this.ben, "ben"], [this.thanh, "thanh"], [this.ngam, "ngam"], [this.bao, "bao"], [this.hop, "hop"]] as const) {
      e.id = id;
      root.append(e);
    }
    this.sd.hidden = this.giay.hidden = this.ngam.hidden = this.hop.hidden = this.bao.hidden = this.thoai.hidden = true;
    this.tin.setAttribute("role", "status");
    root.addEventListener("pointerdown", () => (this.pressing = true), true);
    for (const e of ["pointerup", "pointercancel"]) window.addEventListener(e, this.release, true);
    d.board.onSelect = (s) => this.select(s);
    d.board.onPaper = (id) => this.openPaper(id);
    d.board.onAlert = (x, z) => this.go(x, z);
    this.corner();
    if (window.innerHeight > 480) this.wins = ["quan"];
  }
  private tight = false;
  private readonly release = (): void => {
    setTimeout(() => (this.pressing = false), 30);
  };
  dispose(): void {
    for (const e of ["pointerup", "pointercancel"]) window.removeEventListener(e, this.release, true);
    this.root.remove();
  }
  /** đang chờ xác nhận một lệnh */
  get asking(): boolean {
    return !!this.confirm;
  }
  get busy(): boolean {
    return !this.hop.hidden;
  }

  // ==================== NHỊP ====================
  resize(): void {
    this.thin = window.innerHeight <= 480;
    this.root.classList.toggle("thap", this.thin);
    this.tight = window.innerWidth < 1500;
    this.root.classList.toggle("hep", this.tight);
    if (this.thin) this.wins = this.wins.slice(-1);
    this.dirty = true;
  }
  refresh(): void {
    this.dirty = true;
  }
  /** Mỗi khung hình. */
  frame(dt: number): void {
    this.slowAt -= dt;
    if ((this.dirty || this.slowAt <= 0) && !this.pressing) {
      this.dirty = false;
      this.slowAt = 0.3;
      this.slow();
    }
    if (this.toastT > 0 && (this.toastT -= dt) <= 0) this.bao.hidden = true;
    {
      let gone = false;
      for (const n of this.news) if ((!n.heavy || !this.d.paused) && (n.left -= dt) <= 0) gone = true;
      if (gone) {
        this.news = this.news.filter((n) => n.left > 0);
        this.drawNews();
      }
    }
    // màn hình hẹp không đủ chỗ cho cả hai người cùng nói: đọc tờ trình xong mới nghe tiếp
    if (this.line && !(this.tight && this.paper >= 0) && (this.line.left -= dt) <= 0) this.nextLine();
  }
  /** Đổi nội dung một bảng: chỗ nào khác mới thay chỗ đó, để ảnh không nháy và thanh cuộn không nhảy. */
  private swap(box: HTMLElement, nodes: HTMLElement[]): void {
    const t = el("div");
    t.append(...nodes);
    this.patch(box, t);
  }
  private patch(a: Element, b: Element): void {
    // viền nhấp nháy của lời chỉ dẫn gắn sau, không tính là khác
    const plain = (e: Element): string => e.outerHTML.replace(/ class="chi"| chi(?=")/g, "");
    const A = [...a.children];
    const B = [...b.children];
    if (A.length !== B.length) return a.replaceChildren(...b.childNodes);
    A.forEach((x, i) => {
      const y = B[i];
      if (y.tagName === "CANVAS") return x.replaceWith(y);
      if (plain(x) === y.outerHTML && !y.querySelector("canvas")) return;
      const box = x.tagName === "DIV" && y.tagName === "DIV" && y.children.length > 0 && y.childNodes.length === y.children.length;
      if (!box) return x.replaceWith(y);
      if (x.className !== y.className) x.className = y.className;
      this.patch(x, y);
    });
  }
  private slow(): void {
    const { board } = this.d;
    // bảng sư đoàn, công trình...
    if (board.sel) {
      const p = panel(this, board.sel);
      if (!p) this.closeAll();
      else {
        this.sd.className = `bang ${p.cls}`;
        this.swap(this.sd, [...p.nodes, this.shut(() => this.closeAll())]);
      }
    }
    this.sd.hidden = !board.sel || !!board.aim || !!this.confirm;
    this.control();
    this.goals();
    this.corner();
    if (this.paper >= 0) this.drawPaper();
    const C = this.root.classList;
    C.toggle("dang-ngam", !!board.aim || !!this.confirm);
    C.toggle("mo-sd", !this.sd.hidden);
    C.toggle("mo-giay", this.paper >= 0);
    C.toggle("co-diem", !!this.d.w.rules.points);
    const S = this.sd.hidden ? null : this.sd.getBoundingClientRect();
    // khung có tướng luôn nằm ở đáy, kể cả trên điện thoại
    const tall = !!S && this.sd.classList.contains("khung-tuong");
    C.toggle("mo-tuong", tall);
    // khung với tới cột ô bên phải thì cột đó co lên, không thì để nguyên
    C.toggle("cham-phai", tall && S!.right > window.innerWidth - 318);
    const side = this.thin && !tall;
    const under = S && !side ? S.height : 0;
    this.d.cam.low = (under / this.d.cam.px) * 0.9;
    // lời thoại và dòng báo nhường chỗ cho bảng ở đáy, kể cả thanh đang hỏi
    this.root.style.setProperty("--cao", `${Math.round(this.ngam.hidden ? under : this.ngam.offsetHeight + 14)}px`);
    const aside = S && side ? S.width : 0;
    this.d.cam.left = (aside / this.d.cam.px) * 0.6;
    this.root.style.setProperty("--trai", `${Math.round(aside)}px`);
    C.toggle("mo-tin", this.wins.includes("tin"));
    this.places();
    this.showHint();
  }
  private shut(f: () => void): HTMLElement {
    return btn("×", f, "x", "Đóng");
  }

  // ==================== THANH TÌNH HÌNH, CỘT MỤC, CÁC Ô ====================
  waiting(): number {
    const { w, me } = this.d;
    return w.staff.list(me).length + (w.script?.question ? 1 : 0) + (w.diplomacy?.asks.filter((a) => a.side === me && a.state === "open").length ?? 0);
  }
  troubles(): number {
    const { w, me } = this.d;
    return w.supply.links.filter((l) => !l.gone && w.structs[l.a].side === me && w.structs[l.b].side === me && !w.supply.linkOk(l)).length;
  }
  hasArsenal(): boolean {
    const { w, me } = this.d;
    return w.structs.some((s) => s.side === me && s.kind === "arsenal" && !s.gone);
  }
  lockedBuild(k: StructKind): boolean {
    return this.d.w.noBuild.has(k);
  }
  /** Mở một ô. Màn hình hẹp thì ô mở trước nhường chỗ. */
  openTab(t: TabId): void {
    if (t === "chieu") return; // luôn bày sẵn ở góc phải
    if (this.wins.includes(t)) return;
    // Không quân và Xây dùng chung một chỗ ngay trên khay
    const twin = t === "bay" ? "xay" : t === "xay" ? "bay" : "";
    this.wins = this.wins.filter((q) => q !== twin);
    this.wins.push(t);
    const most = this.thin ? 1 : 9;
    while (this.wins.length > most) this.wins.shift();
    this.refresh();
  }
  closeTab(t: TabId): void {
    this.wins = this.wins.filter((q) => q !== t);
    this.refresh();
  }
  /** Cất hết các ô, hoặc bày lại đúng những ô vừa cất. */
  flip(): void {
    if (this.wins.length) {
      this.kept = this.wins;
      this.wins = [];
    } else this.wins = [...this.kept];
    this.refresh();
  }
  closeAll(): void {
    this.closePaper();
    this.unselect();
  }
  /** Phím thoát: đóng từng lớp một. Trả về false khi không còn gì để đóng. */
  back(): boolean {
    const { board } = this.d;
    if (!this.hop.hidden && !this.hop.classList.contains("buoc")) return this.closeModal(), true;
    if (board.aim) return this.endAim(true), true;
    if (this.confirm) return this.endConfirm(), true;
    if (this.paper >= 0) return this.closePaper(), true;
    if (board.sel) return this.closeAll(), true;
    if (this.wins.length) return this.flip(), true;
    return false;
  }
  layers(): HTMLElement[] {
    const { d } = this;
    const L = ([["net", "duong", "Giao thông", "Đường ray, đường bộ, tuyến tiếp tế.", "G"], ["units", "quan", "Đơn vị", "Ẩn hay hiện ký hiệu trên đầu quân. Quân vẫn ở đó.", "U"], ["see", "mat", "Tầm nhìn", "Chỗ ta đang thấy thì sáng. Xanh: vùng trời phòng không che. Nét đứt: ra đa quét tới.", "V"]] as const).map(([k, icon, name, about, key]) => {
      const b = btn(ic(icon), () => (d.toggle(k), this.refresh()), "vuong", mota(name, `${about} Phím ${key}.`));
      b.setAttribute("aria-pressed", String(d.layer[k]));
      return b;
    });
    return [...L, btn(ic("khoi"), () => d.turn(), "vuong", mota("Đổi góc nhìn", "Phím F."))];
  }
  private control(): void {
    const { w, me } = this.d;
    const S = w.sides[me];
    this.root.style.setProperty("--rep", REP_COLOR[repBand(S.rep).name]);
    const T = w.sky;
    const now = w.weather.now();
    const next = w.weather.next();
    const say = (c: string, h: string, mo: string): HTMLElement => {
      const e = el("div", c, h);
      e.dataset.mo = mo;
      return e;
    };
    const G = el("div", "dong-ho", `${dial(T.hour, T.wave, T.winter, S.rep)}<b>${String(Math.floor(T.hour)).padStart(2, "0")}:00</b>`);
    G.dataset.mo = mota(`Ngày ${T.day}`, `${SEASONS[T.season].name}. ${T.night ? "Đang là ban đêm." : "Đang là ban ngày."} Thanh màu: danh tiếng ${Math.round(S.rep)}/100, ${repBand(S.rep).name.toLowerCase()}.`, { no: "" });
    const L: HTMLElement[] = [];
    const R = [
      say("troi", `${ic(T.night && T.wave === "none" ? "trang" : WAVE_ICON[T.wave])}<span class="toi">›</span>${ic(now ? WAVE_ICON.none : next ? WAVE_ICON[next.wave] : WAVE_ICON.none)}<b>${mmss((now ? now.to : (next?.from ?? w.t)) - w.t)}</b>`, mota(WAVE_NAME[T.wave], `${WAVE_ABOUT[T.wave]} ${now ? "Sau đó trời quang." : next ? `Sắp tới: ${WAVE_NAME[next.wave].toLowerCase()}.` : ""}`))
    ];
    const sum = w.supply.total[me];
    const tr = w.supply.trend[me];
    for (const [name, icon, v, n, more] of [
      ["Quân phí", "tien", S.income > 0 ? 1 : -1, S.money, `Thêm ${num(S.income)} mỗi phút.`],
      ["Dầu", "dau", tr[0], sum[0], "Trong mọi kho của ta."],
      ["Đạn", "dan", tr[1], sum[1], "Trong mọi kho của ta."]
    ] as const) {
      const k = v > 0.05 ? "len" : v < -0.05 ? "xuong" : "deu";
      L.push(say(`cua-cai ${k}`, `${RES[icon]}<b>${num(n)}</b><i></i>`, mota(name, `${more} ${k === "len" ? "Đang tăng." : k === "xuong" ? "Đang giảm." : "Đang ổn."}`)));
    }
    if (!this.thin) {
      const g = el("div", "lop");
      g.append(...this.layers());
      R.push(g, this.tabBtn("tin", "vuong"));
    }
    const foe: Side = me ? 0 : 1;
    const need = scoreNeed(w);
    const wing = (c: string, side: Side, X: HTMLElement[]): HTMLElement => {
      const e = el("div", `canh ${c}`, GOC);
      e.append(...X);
      if (w.rules.points) {
        const v = scoreOf(w, side);
        const m = mota(side === me ? "Điểm của ta" : "Điểm của địch", `Ta ${scoreOf(w, me)}, địch ${scoreOf(w, foe)}. Vạch màu chạm tới đồng hồ (${need} điểm) và giữ được thì bên đó thắng.`);
        const n = el("b", "so-diem", String(v));
        n.dataset.mo = m;
        const r = el("span", "ray-diem", `<i style="width:${Math.min(100, Math.round((v / need) * 100))}%"></i>`);
        r.dataset.mo = m;
        e.append(n, r);
      }
      return e;
    };
    this.swap(this.thanh, [wing("trai", me, L), G, wing("phai", foe, R)]);

    // nút nào nằm cạnh chỗ bảng của nó mở ra
    const nav = (c: string, ids: TabId[]): HTMLElement => {
      const e = el("div", c);
      for (const id of ids) if (TABS.find((t) => t.id === id)!.show(this)) e.append(this.tabBtn(id));
      return e;
    };
    const tray = el("div", "khay");
    const skills = TABS.find((t) => t.id === "chieu")!;
    if (skills.show(this)) {
      const q = el("div", "bang chieu");
      q.dataset.chi = "tab:chieu";
      q.append(...skills.body(this));
      tray.append(q);
    }
    for (const id of ["bay", "xay"] as const) if (TABS.find((t) => t.id === id)!.show(this)) tray.append(this.tabBtn(id));
    this.swap(this.ben, [nav("ben-trai", ["quan"]), nav("ben-phai", this.thin ? ["ky", "tinh", "hau", "nuoc", "tin", "lop"] : ["ky", "tinh", "hau", "nuoc"]), tray]);

    for (const [id, f] of this.frames)
      if (!this.wins.includes(id)) {
        f.box.remove();
        this.frames.delete(id);
      }
    for (const id of this.wins) {
      const t = TABS.find((q) => q.id === id);
      if (!t || !t.show(this)) {
        this.closeTab(id);
        continue;
      }
      let f = this.frames.get(id);
      if (!f) {
        f = { box: el("section", `bang o-nho o-${id}`), body: el("div", "ruot cuon"), n: el("em") };
        const head = el("header", "", `${ic(t.icon)}<h4>${t.name}</h4>`);
        head.append(f.n, btn("×", () => this.closeTab(id), "x", `Cất ô ${t.name}`));
        f.box.append(head, f.body);
        this.frames.set(id, f);
        this.cua.append(f.box);
      }
      const c = t.count(this);
      f.n.textContent = c ? String(c) : "";
      this.swap(f.body, t.body(this));
    }
  }
  private tabBtn(id: TabId, cls = ""): HTMLElement {
    const t = TABS.find((q) => q.id === id)!;
    const c = t.count(this);
    const b = btn(`${ic(t.icon)}${cls ? "" : `<span>${t.short}</span>`}${c ? `<em>${c}</em>` : ""}`, () => (this.wins.includes(id) ? this.closeTab(id) : this.openTab(id)), cls, mota(t.name, t.about));
    b.dataset.chi = `tab:${id}`;
    b.setAttribute("aria-pressed", String(this.wins.includes(id)));
    return b;
  }
  /** Các bảng có chỗ cố định. Chỉ chiều cao là phải nhường nhau: đo rồi ghi vào biến CSS. */
  private places(): void {
    const H = window.innerHeight;
    const V = (k: string, v: number): void => this.root.style.setProperty(k, `${Math.round(v)}px`);
    const goals = this.viec.hidden || this.thin ? null : this.viec.getBoundingClientRect();
    V("--tren", this.thin ? 50 : Math.max(60, goals ? goals.bottom + 10 : 0));
    const tray = this.ben.querySelector(".khay")?.getBoundingClientRect();
    V("--khay", (tray?.height ?? 0) + 14);
    const sign = this.frames.get("ky")?.box.getBoundingClientRect();
    V("--ky", sign?.height ? sign.height + 6 : 0);
    const build = (this.frames.get("xay") ?? this.frames.get("bay"))?.box.getBoundingClientRect();
    V("--day-phai", H - (build?.height ? build.top : tray?.height ? tray.top : H - 8) + 8);
  }
  /** Phần mép trái và mép phải đang bị các bảng che. */
  private covers(): [number, number] {
    const W = window.innerWidth;
    let l = 0;
    let r = 0;
    for (const [id, f] of this.frames) {
      if (id === "tin" && !this.thin) continue;
      const q = f.box.getBoundingClientRect();
      if (q.left + q.right < W) l = Math.max(l, q.right);
      else r = Math.max(r, W - q.left);
    }
    return [Math.min(l, W * 0.3), Math.min(r, W * 0.4)];
  }
  private corner(): void {
    const { d } = this;
    const S = [1, 2, 4];
    this.swap(this.goc, [
      Object.assign(btn(ic(d.paused ? "chay" : "dung"), () => d.pause(!d.paused), d.paused ? "dang" : "", d.paused ? "Chạy tiếp" : "Tạm dừng"), {}),
      btn(`×${d.speed}`, () => d.pace(S[(S.indexOf(d.speed) + 1) % S.length]), "toc", "Tốc độ"),
      btn(ic("menu"), () => d.menu(), "", "Trình đơn")
    ]);
  }

  // ==================== VIỆC PHẢI LÀM ====================
  private goals(): void {
    const { w, me } = this.d;
    const G = w.script?.goals ?? [];
    if (this.goalsOpen > 0 && this.goalsOpen < 90) this.goalsOpen -= 0.3;
    // máy tính đủ chỗ: luôn hiện hết, để các bảng bên dưới khỏi nhảy lên xuống
    const wide = !this.thin || this.goalsOpen > 0;
    const one = (g: (typeof G)[number]): string => {
      const left = g.until !== undefined && g.state === "open" ? g.until - w.t : -1;
      return `<li class="${g.state} ${g.main ? "chinh" : ""}">${ic(g.state === "done" ? "xong" : g.state === "failed" ? "hong" : g.main ? "sao" : "co")}<span>${esc(g.text)}${g.of ? ` <b>${g.n ?? 0}/${g.of}</b>` : ""}${g.need && g.hold ? `<span class="muc"><i style="width:${Math.round((g.hold / g.need) * 100)}%"></i></span>` : ""}</span>${left >= 0 ? `<time class="${left < 60 ? "gap" : ""}">${mmss(left)}</time>` : ""}</li>`;
    };
    const L = wide ? G : G.filter((g) => g.main && g.state === "open").slice(0, 1);
    let h = L.map(one).join("");
    for (const [q, long, name] of [[w.lead, LEAD_TIME, `${LEAD_NAME} số điểm`], [w.portLead, PORT_TIME, "mọi cảng"]] as const)
      if (q && !w.over) h += `<li class="dem-nguoc ${q.side === me ? "ta" : "dich"}">${ic("dongho")}<span>${q.side === me ? "Ta" : "Địch"} đang giữ ${name}</span><time>${mmss(long - (w.t - q.since))}</time></li>`;
    if (this.viec.dataset.html === h) return;
    this.viec.dataset.html = h;
    this.viec.innerHTML = h ? `<ul>${h}</ul>` : "";
    this.viec.hidden = !h;
    this.viec.querySelectorAll("li").forEach((li, i) => {
      li.onclick = () => {
        const g = L[i];
        if (wide && g?.x !== undefined && g.z !== undefined) this.go(g.x, g.z);
        this.goalsOpen = wide && this.goalsOpen >= 90 ? 0 : 99;
        this.refresh();
      };
    });
  }

  // ==================== CHỌN ====================
  /** Chỗ đang nhìn trước khi mở khung tướng, để tắt khung thì trả về đúng đó. */
  private home: { x: number; z: number; span: number; angle: 0 | 1 } | null = null;
  /** khung tướng do tờ trình mở ra: cất tờ thì cất luôn khung */
  private byPaper = false;
  /** Chọn một thứ. Thứ có tướng chỉ huy thì máy quay tự kéo tới đó; `go` là false khi không muốn dời máy quay. */
  select(s: Sel, go?: boolean): void {
    const { board, w, cam } = this.d;
    const led = s.k === "div" || s.k === "wing" || s.k === "fleet";
    const fresh = board.sel?.k !== s.k || board.sel.id !== s.id;
    if (led && go !== false && !this.home) this.home = cam.view();
    if (!led && go) this.home = null;
    if (led && go === undefined) go = fresh;
    this.byPaper = false;
    if (this.confirm) this.endConfirm();
    if (board.sel?.k !== s.k || board.sel.id !== s.id) {
      this.note = -1;
      this.split = null;
    }
    if (s.k === "fleet") this.note = board.pickShip;
    board.pickShip = -1;
    board.sel = s;
    if (this.thin) this.wins = [];
    this.closePaper();
    this.d.sound("chon");
    this.dirty = true;
    if (go) {
      const p = s.k === "div" ? w.divs[s.id].c : s.k === "wing" ? w.air.runway(w.air.wings[s.id]) : s.k === "foe" ? w.recon.sights[this.d.me].get(s.id) : s.k === "struct" ? w.structs[s.id] : s.k === "prov" ? w.provs[s.id] : s.k === "fleet" ? w.navy!.fleets[s.id].c : s.k === "hull" ? w.navy!.known[this.d.me].get(s.id) : s.k === "rig" ? w.orbital.list[s.id] : null;
      if (p) requestAnimationFrame(() => (this.slow(), this.to(p.x, p.z)));
    }
  }
  unselect(): void {
    this.d.board.sel = null;
    this.split = null;
    this.note = -1;
    this.sd.hidden = true;
    this.dirty = true;
    const H = this.home;
    this.home = null;
    if (!H) return;
    const { cam } = this.d;
    cam.low = cam.left = 0;
    cam.setAngle(H.angle);
    cam.jump(H.x, H.z, H.span);
  }
  /** Người chơi tự đi tới một chỗ (bấm tin, bấm việc phải làm): khỏi trả máy quay về chỗ cũ nữa. */
  go(x: number, z: number, span?: number): void {
    this.home = null;
    this.to(x, z, span);
  }
  /** Đưa máy quay tới một chỗ, chỗ đó nằm giữa phần bàn còn trống chứ không phải dưới bảng. */
  to(x: number, z: number, span?: number): void {
    const { cam } = this.d;
    const s = span ?? Math.min(cam.span, Math.max(300, cam.paperFrom * 0.55));
    const [dx, dy] = this.offset();
    const k = s / cam.w;
    const X = -dx * k;
    const Z = (-dy * k) / Math.sin(TILT);
    const c = Math.cos(cam.angle * (Math.PI / 3));
    const n = Math.sin(cam.angle * (Math.PI / 3));
    cam.jump(x + X * c + Z * n, z - X * n + Z * c, s);
  }
  private offset(): [number, number] {
    const H = window.innerHeight;
    let L = 0;
    let B = 0;
    if (!this.sd.hidden) this.thin && !this.sd.classList.contains("khung-tuong") ? (L = this.sd.offsetWidth) : (B = this.sd.offsetHeight);
    const [l, r] = this.covers();
    return [(Math.max(L, l) - r) / 2, Math.max(-H * 0.3, -B / 2)];
  }

  // ==================== NGẮM CHỖ TRÊN BÀN ====================
  startAim(a: Aim): void {
    this.endConfirm();
    this.byPaper = false;
    this.d.board.aim = a;
    this.d.board.hover = null;
    this.closePaper();
    this.ngam.className = "bang ngam";
    this.ngam.replaceChildren(el("span", "", a.text), btn("Hủy", () => this.endAim(true)));
    this.ngam.hidden = false;
    this.sd.hidden = true;
    this.dirty = true;
    // đang nhìn gần vào quân thì lùi ra để thấy chỗ cần chọn
    const { cam } = this.d;
    const far = Math.min(480, cam.paperFrom * 0.85);
    if (a.from && this.home && cam.span < far) this.to(a.from.x, a.from.z, far);
  }
  endAim(cancel = false): void {
    const a = this.d.board.aim;
    this.d.board.aim = null;
    this.ngam.hidden = true;
    this.dirty = true;
    if (cancel) a?.cancel?.();
  }
  /** Bấm lên bàn trong lúc ngắm. */
  aimTap(px: number, py: number): void {
    const { cam, board, w } = this.d;
    const a = board.aim;
    const at = cam.pick(px, py);
    if (!a || !at || !w.map.inside(at.x, at.z)) return;
    const p = w.map.provAt(at.x, at.z);
    if (a.prov && (p === 255 || !a.prov(p))) {
      this.toast(p === 255 ? "Chỗ đó là biển." : `Không chọn ${w.provs[p].name} được.`);
      return;
    }
    a.pick(at.x, at.z, p === 255 ? -1 : p);
  }
  private ask2(text: string, buttons: HTMLElement[], line?: Pt[], at?: { x: number; z: number }): void {
    this.d.board.aim = null;
    this.confirm = { nodes: buttons, line, at };
    this.d.board.paper = line ? { line, x: 0, z: 0 } : at ? { x: at.x, z: at.z } : null;
    this.ngam.className = "bang ngam hoi";
    this.ngam.replaceChildren(el("span", "", text), ...buttons, btn("Hủy", () => this.endConfirm()));
    this.ngam.hidden = false;
    this.dirty = true;
  }
  endConfirm(): void {
    if (!this.confirm) return;
    this.confirm = null;
    this.raid = null;
    this.d.board.paper = null;
    this.ngam.hidden = true;
    this.dirty = true;
  }
  /** Đang kéo mũi tên từ một sư đoàn: chữ dưới con trỏ nói thả ra thì thành lệnh gì. */
  drawAim(d: Division): Aim {
    const { w, me } = this.d;
    this.byPaper = false;
    this.closePaper();
    this.endConfirm();
    return {
      text: "", from: d.c, pick: () => {},
      label: (x, z, p) => {
        const P = w.provs[p];
        if (!P) return "Biển";
        if (P.owner === me) return Math.hypot(P.x - x, P.z - z) < 34 ? `Giữ ${P.name}` : "Tới đứng ở đây";
        return `Đánh ${P.name}: ${odds(w, d, P).sure.toLowerCase()}`;
      }
    };
  }
  aimAttack(d: Division): void {
    const { w, me } = this.d;
    this.startAim({
      text: `Chọn nơi ${d.name} sẽ đánh tới`, from: d.c,
      prov: (i) => w.provs[i].owner !== me && (!w.peace.has(w.provs[i].nation) || w.provs[i].owner < 0 || !!w.diplomacy),
      label: (_x, _z, p) => (w.provs[p] && w.provs[p].owner !== me ? `${w.provs[p].name}: ${odds(w, d, w.provs[p]).sure.toLowerCase()}` : ""),
      pick: (_x, _z, p) => this.confirmAttack(d, p)
    });
  }
  confirmAttack(d: Division, prov: number): void {
    const { w } = this.d;
    const P = w.provs[prov];
    const O = odds(w, d, P);
    const calm = P.owner >= 0 && w.peace.has(P.nation);
    const go = (night: boolean) => (): void => {
      this.endConfirm();
      this.select({ k: "div", id: d.id }, false);
      this.d.order({ k: "attack", d: d.id, prov, night });
      this.d.sound("lenh");
    };
    const a = btn(calm ? "Vẫn đánh" : "Đánh ngay", go(false), calm ? "do" : "chinh");
    a.dataset.chi = "go";
    const B = [a];
    if (!w.night && !calm) B.push(btn("Đợi trời tối", go(true), "", "Tới chỗ tập kết nằm im, trời tối mới nổ súng"));
    const r = O.known ? `, ta ${O.ratio >= 1 ? "gấp" : "bằng"} ${O.ratio.toFixed(1).replace(".", ",")} lần chúng` : "";
    this.ask2(calm ? `${P.name} là đất nước đang đứng ngoài. Đánh vào là họ thành kẻ thù, danh tiếng rơi xuống Kẻ ác.` : `${d.name} đánh ${P.name}. <b class="${SURE_COLOR[O.sure]}">${O.sure}</b>${r}.`, B, [[d.c.x, d.c.z], [P.x, P.z]]);
    this.fit([[d.c.x, d.c.z], [P.x, P.z]]);
  }
  aimMove(d: Division): void {
    const { w, me } = this.d;
    this.startAim({
      text: `Chọn chỗ ${d.name} tới đứng`, from: d.c,
      label: (x, z, p) => {
        const P = w.provs[p];
        return P && Math.hypot(P.x - x, P.z - z) < 34 ? `Giữ ${P.name}` : P ? `Đứng ở ${P.name}` : "Biển";
      },
      pick: (x, z, p) => {
        const P = w.provs[p];
        if (!P) return this.toast("Chỗ đó là biển.");
        this.endAim();
        if (P.owner === me && Math.hypot(P.x - x, P.z - z) < 34) this.d.order({ k: "hold", d: d.id, prov: p });
        else this.d.order({ k: "point", d: d.id, x, z });
        this.d.sound("lenh");
      }
    });
  }
  aimRetreat(d: Division): void {
    const { w, me } = this.d;
    const here = w.map.provAt(d.c.x, d.c.z);
    if (!w.provs.some((p) => p.owner === me && p.id !== here)) return this.toast("Không còn vùng nào khác để rút về.");
    this.startAim({
      text: `Chọn nơi ${d.name} rút về`, from: d.c, prov: (i) => w.provs[i].owner === me && i !== here, label: (_x, _z, p) => (w.provs[p]?.owner === me ? w.provs[p].name : ""),
      pick: (_x, _z, p) => {
        this.endAim();
        this.d.order({ k: "retreat", d: d.id, prov: p });
        this.d.sound("lenh");
      }
    });
  }
  stand(d: Division): void {
    const { w, me } = this.d;
    const p = w.map.provAt(d.c.x, d.c.z);
    if (p === 255 || w.provs[p].owner !== me) return this.toast("Phải đứng trên đất của ta mới tử thủ được.");
    const on = !(d.order.k === "hold" && d.order.stand);
    this.d.order({ k: "hold", d: d.id, prov: p, stand: on });
    this.toast(on ? `${d.name} tử thủ ${w.provs[p].name}: không lùi, không tan hàng.` : `${d.name} thôi tử thủ.`);
    this.d.sound("lenh");
  }
  aimSplit(): void {
    const S = this.split;
    if (!S) return;
    if (!S.bns.length) return this.toast("Chưa chọn tiểu đoàn nào.");
    const { w } = this.d;
    const d = w.divs[S.d];
    this.startAim({
      text: "Biệt đội đi đâu?", from: d.c, label: (_x, _z, p) => w.provs[p]?.name ?? "Biển", cancel: () => (this.split = S),
      pick: (x, z, p) => {
        const P = w.provs[p];
        if (!P) return this.toast("Chỗ đó là biển.");
        this.endAim();
        this.split = null;
        this.d.order(Math.hypot(P.x - x, P.z - z) < 34 ? { k: "split", d: S.d, bns: S.bns, prov: p } : { k: "split", d: S.d, bns: S.bns, x, z });
        this.d.sound("lenh");
      }
    });
  }
  canLand(d: Division): boolean {
    return !!this.d.w.navy?.canLand(d);
  }
  aimLand(d: Division): void {
    const { w, me } = this.d;
    this.startAim({
      text: `Chọn bờ ${d.name} đổ bộ`, from: d.c, r: 22, color: "#8fd0ff", label: (x, z) => w.navy!.whyNotLand(me, d.id, x, z) || "Đổ bộ ở đây",
      pick: (x, z) => {
        const no = w.navy!.whyNotLand(me, d.id, x, z);
        if (no) return this.toast(no);
        this.endAim();
        this.d.order({ k: "land", d: d.id, x, z });
        this.d.sound("lenh");
      }
    });
  }
  // ---------- trên không ----------
  /** Mọi thứ đánh được từ trên trời: công trình đã thấy, cầu, quân và tàu đang thấy. `bias` cao thì nhường khi đứng sát nhau. */
  private targets(): (AirAim & { bias: number })[] {
    const { w, me } = this.d;
    const L: (AirAim & { bias: number })[] = [];
    for (const s of w.structs) if (s.side === 1 - me && !w.peace.has(s.nation) && s.hp > 0 && s.seen[me] >= 0) L.push({ x: s.x, z: s.z, name: s.name, struct: s.i, bias: 0 });
    for (const b of w.map.bridges) if (b.ok) L.push({ x: b.x, z: b.z, name: b.name, bridge: b.i, bias: 6 });
    for (const s of w.recon.sights[me].values()) if (w.t - s.t < 9) L.push({ x: s.x, z: s.z, name: `quân địch gần ${placeOf(w, s.x, s.z)}`, bias: 4 });
    for (const c of w.navy?.known[me].values() ?? []) {
      const s = w.navy!.ships[c.id];
      if (!s.H.dives && w.t - c.t < 9 && !w.peace.has(s.nation)) L.push({ x: c.x, z: c.z, name: s.H.short, ship: c.id, bias: 0 });
    }
    return L;
  }
  /** Mục tiêu gần con trỏ nhất, đo bằng điểm ảnh: thấy con trỏ ở đâu thì bắt ở đó, dù đang phóng mức nào. */
  target(x: number, z: number): AirAim | null {
    const { w, cam } = this.d;
    const at = cam.screen(x, w.map.ground(x, z), z);
    let best: AirAim | null = null;
    let m = 36;
    for (const { bias, ...a } of this.targets()) {
      const p = cam.screen(a.x, w.map.ground(a.x, a.z), a.z);
      const d = Math.hypot(p.x - at.x, p.y - at.y) + bias;
      if (d < m) {
        m = d;
        best = a;
      }
    }
    return best;
  }
  /** Mục tiêu dưới con trỏ, không có thì chính chỗ đó: Tư lệnh chỉ đâu đánh đó. */
  private spot(x: number, z: number): AirAim {
    return this.target(x, z) ?? { x, z, name: `khu đất ở ${placeOf(this.d.w, x, z)}` };
  }
  /** Những chiếc đang được chọn đích danh, theo từng không đoàn. Rỗng là để bảng tự cử. */
  private readonly chosen = new Map<number, Set<number>>();
  team(id: number): number[] {
    const K = this.d.w.air.wings[id];
    const S = this.chosen.get(id);
    return S ? K.planes.filter((m) => m.ok && S.has(m.id)).map((m) => m.id) : [];
  }
  flipPlane(id: number, plane: number): void {
    const S = this.chosen.get(id) ?? new Set<number>();
    this.chosen.set(id, S);
    if (!S.delete(plane)) S.add(plane);
    this.dirty = true;
    // đang xem trước một đợt thì tính lại theo số vừa chọn
    if (this.raid?.id === id) {
      this.raid.team = this.team(id);
      this.review();
    }
  }
  aimStrike(id: number): void {
    const K = this.d.w.air.wings[id];
    this.startAim({
      text: "Bấm mục tiêu, hoặc kéo từ sân bay để tự vẽ đường", air: true, from: this.d.w.air.runway(K), color: "#ff9a8c", r: 9, label: (x, z) => this.target(x, z)?.name ?? "Ném xuống chỗ này", spots: () => this.targets(),
      pick: (x, z) => this.strike(id, this.spot(x, z))
    });
  }
  /** Bấm một chỗ là bay ngay, không hỏi lại: đi nhìn thì gọi về lúc nào cũng được. */
  aimLook(id: number): void {
    const { w } = this.d;
    const n = this.team(id).length;
    this.startAim({
      text: `${n ? `${n} chiếc đã chọn` : "Một chiếc"} đi soi: bấm một chỗ, hoặc kéo từ sân bay để tự vẽ đường`, air: true, from: w.air.runway(w.air.wings[id]), color: "#9be0c4", r: 60, label: (x, z) => placeOf(w, x, z),
      pick: (x, z) => {
        this.endAim();
        this.look(id, { x, z }, []);
      }
    });
  }
  private look(id: number, t: { x: number; z: number }, path: Pt[]): void {
    const team = this.team(id);
    this.d.order({ k: "look", wing: id, x: t.x, z: t.z, ...(team.length ? { team } : {}), ...(path.length ? { path } : {}) });
    this.flown(id);
  }
  private flown(id: number): void {
    this.chosen.delete(id);
    this.dirty = true;
    this.d.sound("lenh");
  }
  strikeAt(id: number, px: number, py: number): void {
    const at = this.d.cam.pick(px, py);
    if (at && this.d.w.map.inside(at.x, at.z)) this.strike(id, this.spot(at.x, at.z));
  }
  /** Chuyến bay đang soạn: tới chỗ nào, mấy chiếc ném bom hoặc đúng những chiếc nào, đường tự vẽ (rỗng là để tướng). */
  private raid: { id: number; t: AirAim; n: number; team: number[]; path: Pt[] } | null = null;
  strike(id: number, t: AirAim, path: Pt[] = [], n = 99): void {
    const { air } = this.d.w;
    const K = air.wings[id];
    const team = this.team(id);
    const no = air.stuck(K) || (air.free(K).some((m) => !team.length || team.includes(m.id)) ? "" : team.length ? "Những chiếc đã chọn chưa sẵn sàng." : "Chưa có máy bay nào sẵn sàng.");
    if (no) return this.toast(no);
    if (this.d.board.aim) this.endAim();
    this.raid = { id, t, n, team, path };
    this.review();
    // bàn đứng yên để con trỏ còn nằm trên chỗ vừa bấm; chỉ dời khi mục tiêu ở ngoài màn hình
    const { cam } = this.d;
    const p = cam.screen(t.x, this.d.w.map.ground(t.x, t.z), t.z);
    if (this.raid && (p.x < 0 || p.x > cam.w || p.y < 40 || p.y > cam.h - 60)) this.fit(this.d.board.paper?.line ?? [[t.x, t.z]]);
  }
  /** Đang xem trước một chuyến mà bấm chỗ khác trên bàn: đổi mục tiêu, khỏi làm lại từ đầu. */
  moveFlight(px: number, py: number): boolean {
    const S = this.raid;
    if (!S) return false;
    const at = this.d.cam.pick(px, py);
    if (at && this.d.w.map.inside(at.x, at.z)) this.strike(S.id, this.spot(at.x, at.z), S.path, S.n);
    return true;
  }
  /** Kéo từ ký hiệu không đoàn: nét kéo là đường bay, chỗ thả tay là mục tiêu. */
  drawFlight(id: number): Aim {
    const n = this.raid?.id === id ? this.raid.n : 99;
    this.endAim();
    this.endConfirm();
    this.closePaper();
    return {
      text: "", color: "#4aa8ee", sky: true, spots: () => this.targets(), pick: () => {}, label: (x, z) => this.spot(x, z).name,
      draw: (L, px, py) => {
        const at = this.d.cam.pick(px, py);
        if (at && this.d.w.map.inside(at.x, at.z)) this.strike(id, this.spot(at.x, at.z), thin(L), n);
      }
    };
  }
  /** Xem trước chuyến đang soạn. Mỗi lần đổi số máy bay hay đường bay là tính lại. Tướng chỉ báo nguy cơ, không khóa nút nào. */
  private review(): void {
    const { w } = this.d;
    const S = this.raid;
    if (!S) return;
    const { id, t, path, team } = S;
    const K = w.air.wings[id];
    const most = w.air.ready(K, "valk").length;
    S.n = Math.max(1, Math.min(most, S.n));
    const P = w.air.planHand(K, t, { n: S.n, team, path });
    const bomb = P.bombers.length > 0 && !!P.hand;
    const warn = P.hand?.warn ?? [];
    const up = w.air.free(K).filter((m) => team.includes(m.id));
    const line = bomb ? P.hand!.line : w.air.wayTo(K, t, path, up.length && up.every((m) => m.state === "fly") ? up[0] : undefined).line;
    const B: HTMLElement[] = [];
    if (bomb && !team.length && most > 1) {
      const step = el("div", "so-may");
      const set = (k: number) => (): void => ((S.n += k), this.review());
      const less = btn("−", set(-1), "", "Bớt một chiếc");
      const more = btn("+", set(1), "", "Thêm một chiếc");
      less.disabled = S.n <= 1;
      more.disabled = S.n >= most;
      step.append(less, el("b", "", `${S.n}<small>/${most}</small>`), more);
      B.push(step);
    }
    if (path.length) B.push(btn("Bỏ đường vẽ", () => ((S.path = []), this.review()), "", "Để tướng chọn đường ít bị bắn nhất. Muốn vẽ lại thì kéo từ ký hiệu không đoàn."));
    else B.push(btn("Vẽ đường bay", () => this.aimPath(), "", mota("Vẽ đường bay", "Kéo một đường trên bàn, máy bay bay đúng đường đó. Kéo thẳng từ ký hiệu không đoàn cũng được.")));
    B.push(btn("Trinh sát", () => {
      this.endConfirm();
      // đi đúng nét đang hiện trên bàn
      this.look(id, t, path.length ? path : thin(line));
    }, bomb ? "" : "chinh", team.length ? "Những chiếc đã chọn bay tới nhìn rồi về." : "Một chiếc bay tới nhìn rồi về."));
    if (bomb)
      B.push(btn("Ném bom", () => {
        this.endConfirm();
        this.d.order({ k: "strike", wing: id, x: t.x, z: t.z, struct: t.struct, bridge: t.bridge, ship: t.ship, hand: true, n: S.n, ...(team.length ? { team } : {}), ...(path.length ? { path } : {}) });
        this.flown(id);
      }, warn.length ? "do" : "chinh"));
    const who = team.length ? `${team.length} chiếc đã chọn` : shortName(K.name);
    const more = bomb ? `${P.sead.length ? ` ${P.sead.length} Falcon dập phòng không trước.` : ""} <b class="${warn.length ? "lieu" : "chac"}">${warn.length ? `${K.general} báo: ${warn.join(", ")}.` : "Ít khả năng mất máy bay."}</b>` : " Không có máy bay ném bom sẵn sàng.";
    this.ask2(`${who} tới ${t.name}.${more}`, B, line);
    Object.assign(this.d.board.paper!, { color: "#4aa8ee", sky: true });
    this.raid = S;
  }
  /** Vẽ đường cho chuyến đang soạn, bắt đầu từ chỗ nào trên bàn cũng được. Hủy thì quay lại tờ xem trước. */
  private aimPath(): void {
    const S = this.raid;
    if (!S) return;
    this.startAim({
      text: `Kéo một đường từ sân bay tới ${S.t.name}`, color: "#4aa8ee", goal: S.t, sky: true,
      pick: () => this.toast("Giữ và kéo trên bàn để vẽ đường bay."),
      draw: (L) => {
        this.endAim();
        S.path = thin(L);
        this.raid = S;
        this.review();
      },
      cancel: () => ((this.raid = S), this.review())
    });
  }
  recall(id: number): void {
    const team = this.team(id);
    this.d.order({ k: "recall", wing: id, ...(team.length ? { team } : {}) });
    this.flown(id);
  }
  /** Có gì để gọi về không. */
  canRecall(id: number): boolean {
    const K = this.d.w.air.wings[id];
    return !!K.cap || K.strikes.some((D) => D.i < 3) || K.planes.some((m) => m.ok && m.state !== "home" && (m.job?.k === "patrol" || m.job?.k === "chase" || m.job?.k === "scout"));
  }
  flipAir(): void {
    if (TABS.find((t) => t.id === "bay")!.show(this)) this.wins.includes("bay") ? this.closeTab("bay") : this.openTab("bay");
  }
  aimCap(id: number): void {
    const { w } = this.d;
    const K = w.air.wings[id];
    this.startAim({ text: `${K.name} canh trời ở đâu?`, from: w.air.runway(K), color: "#a9d7ff", r: 60, label: (x, z) => placeOf(w, x, z), pick: (x, z) => {
      const team = this.team(id);
      this.endAim();
      this.d.order({ k: "cap", wing: id, x, z, ...(team.length ? { team } : {}) });
      this.flown(id);
    } });
  }
  // ---------- Xe Tên lửa Quỹ đạo ----------
  /** Đang kéo mũi tên từ ký hiệu của xe. */
  drawRig(id: number): Aim {
    const { w, me } = this.d;
    this.byPaper = false;
    this.closePaper();
    this.endConfirm();
    return { text: "", from: w.orbital.list[id], r: ORBITAL.r, color: "#ff9a8c", pick: () => {}, label: (x, z) => w.orbital.why(me, id, { x, z }) || this.target(x, z)?.name || placeOf(w, x, z) };
  }
  /** Thả mũi tên: hỏi phóng vào đây hay dời xe tới đây. */
  dropRig(id: number, px: number, py: number): void {
    const at = this.d.cam.pick(px, py);
    if (at && this.d.w.map.inside(at.x, at.z)) this.askRig(id, this.spot(at.x, at.z));
  }
  aimRig(id: number, act: "fire" | "move"): void {
    const { w, me } = this.d;
    const l = w.orbital.list[id];
    const no = act === "fire" ? w.orbital.why(me, id) : "";
    if (no) return this.toast(no);
    if (act === "fire") return this.startAim({ text: "Chọn mục tiêu cho tên lửa quỹ đạo", from: l, r: ORBITAL.r, color: "#ff9a8c", label: (x, z) => w.orbital.why(me, id, { x, z }) || this.target(x, z)?.name || placeOf(w, x, z), pick: (x, z) => this.askRig(id, this.spot(x, z)) });
    this.startAim({ text: "Dời Xe Tên lửa Quỹ đạo tới đâu?", from: l, color: "#dfe5df", label: (x, z) => placeOf(w, x, z), pick: (x, z) => (this.endAim(), this.rig(id, "move", { x, z })) });
  }
  private askRig(id: number, t: AirAim): void {
    const { w, me } = this.d;
    const l = w.orbital.get(me, id);
    if (!l) return;
    const no = w.orbital.why(me, id, t);
    const P = w.provs[w.map.provAt(t.x, t.z)];
    const calm = !!P && P.owner >= 0 && P.owner !== me && w.peace.has(P.nation);
    const seen = w.recon.looked(me, t) > w.t - 30 || w.near(me, t.x, t.z, 70).length > 0;
    const say = no || `Rơi sau ${ORBITAL.raise + ORBITAL.fly} giây. Phóng xong là lộ chỗ.${seen ? "" : " Chưa có mắt ở đó nên sẽ lệch nhiều."}${calm ? " <b class=\"do\">Đây là đất nước đứng ngoài.</b>" : ""}`;
    if (this.d.board.aim) this.endAim();
    this.ask2(`<b>${t.name}</b>. ${say}`, [
      ...(no ? [] : [btn("Phóng", () => (this.endConfirm(), this.rig(id, "fire", t)), calm ? "do" : "chinh")]),
      btn("Dời xe tới đây", () => (this.endConfirm(), this.rig(id, "move", t)))
    ], [[l.x, l.z], [t.x, t.z]]);
  }
  /** Bắn một mục tiêu bằng chiếc sẵn sàng gần nó nhất. */
  orbit(t: AirAim): void {
    const { w, me } = this.d;
    const l = w.orbital.pick(me, t);
    if (!l) return this.toast(this.noRig(t));
    this.askRig(l.id, t);
  }
  /** Vì sao không xe nào bắn được vào chỗ này; rỗng là có xe bắn được. */
  noRig(t?: { x: number; z: number }): string {
    const { w, me } = this.d;
    if (w.orbital.pick(me, t)) return "";
    const l = w.orbital.list.find((q) => q.side === me && !q.dead);
    return l ? w.orbital.why(me, l.id, t) : "Chưa có Xe Tên lửa Quỹ đạo.";
  }
  hasRig(): boolean {
    return this.d.w.orbital.count(this.d.me) > 0;
  }
  rig(id: number, act: "fire" | "move" | "stop", t: { x: number; z: number; struct?: number; bridge?: number; ship?: number } = { x: 0, z: 0 }): void {
    this.d.order({ k: "orbital", id, act, x: t.x, z: t.z, struct: t.struct, bridge: t.bridge, ship: t.ship });
    this.d.sound("lenh");
  }
  // ---------- trinh sát, chiêu, xây ----------
  aimRecon(k: "scan" | "sweep" | "team" | "sat"): void {
    const { w } = this.d;
    const text = { scan: "Máy bay quét soi vùng nào?", sweep: "Trực thăng lùng sục ở đâu?", team: "Đội trinh sát nằm ở đâu?", sat: "Vệ tinh chụp vùng nào?" }[k];
    this.startAim({ text, r: k === "team" ? RECON.team.r : RECON[k].r, color: "#a9d7ff", label: (x, z) => placeOf(w, x, z), pick: (x, z) => (this.endAim(), this.d.order({ k, x, z }), this.d.sound("lenh")) });
  }
  aimScout(id: number): void {
    const { w } = this.d;
    this.startAim({ text: "Đội trinh sát chuyển tới đâu?", r: RECON.team.r, color: "#a9d7ff", label: (x, z) => placeOf(w, x, z), pick: (x, z) => (this.endAim(), this.d.order({ k: "scout", id, act: "go", x, z })) });
  }
  aimLie(): void {
    const { w } = this.d;
    this.startAim({ text: "Muốn chúng tin rằng ta sắp đánh vào đâu?", prov: (i) => w.provs[i].owner !== this.d.me, label: (_x, _z, p) => w.provs[p]?.name ?? "", pick: (_x, _z, p) => (this.endAim(), this.d.order({ k: "counter", prov: p }), this.d.sound("lenh")) });
  }
  aimAbility(id: AbilityId): void {
    const A = ABILITIES[id];
    this.startAim({ text: `${A.name}: chọn chỗ`, r: A.r, color: id === "emp" ? "#7fc4ff" : id === "surge" ? "#f2c230" : "#9bd6a4", label: (x, z) => placeOf(this.d.w, x, z), pick: (x, z) => (this.endAim(), this.d.order({ k: "ability", id, x, z }), this.d.sound("lenh")) });
  }
  aimBuild(kind: StructKind): void {
    const { w, me } = this.d;
    const S = STRUCTS[kind];
    if (w.sides[me].money < S.cost!) return this.toast(`Thiếu quân phí: cần ${S.cost}.`);
    this.startAim({
      text: `Chọn chỗ đặt ${S.name}`, r: Math.max(S.w, S.d) * 0.62, r2: kind === "sam" ? FLAK.sam.sam : kind === "flak" ? FLAK.flak.gun : kind === "radar" ? RADAR_REACH : kind === "tower" || kind === "coast" ? STRUCT_GUNS[kind].range : kind === "depot" || kind === "station" ? TRUCK_REACH : undefined,
      label: (x, z) => whyNotBuild(w, me, kind, x, z) || "Đặt được",
      pick: (x, z) => {
        const no = whyNotBuild(w, me, kind, x, z);
        if (no) return this.toast(no);
        this.endAim();
        this.d.order({ k: "build", kind, x, z });
        this.d.sound("lenh");
      }
    });
  }
  aimNuke(): void {
    const { w } = this.d;
    this.startAim({
      text: "Chọn chỗ rơi", r: NUKE.land.r1, r2: NUKE.land.r2, color: "#ff5a45", label: (x, z) => placeOf(w, x, z),
      pick: (x, z) => {
        this.endAim();
        this.confirmNuke(x, z);
      }
    });
  }
  private confirmNuke(x: number, z: number): void {
    const { w } = this.d;
    const hit = w.provs.filter((p) => Math.hypot(p.x - x, p.z - z) < NUKE.land.r2).map((p) => p.name);
    const mine = w.divs.filter((d) => d.side === this.d.me && !d.dead && Math.hypot(d.c.x - x, d.c.z - z) < NUKE.land.r2 + 20).map((d) => d.name);
    const p = el("div", "to hat", `<h2>Lệnh phóng</h2><small>Không ai trình tờ này</small><p>Trong vòng ${far(NUKE.land.r1)} không còn gì. Vết cháy ${long(NUKE.burn)} không ai vào được.</p><p>${hit.length ? `Nằm trong vòng: <b>${hit.join(", ")}</b>.` : "Không trúng vùng nào."}${mine.length ? ` <b class="lieu">Quân ta cũng ở đó: ${mine.join(", ")}.</b>` : ""}</p><p>Ngay khi phóng, cả thế giới coi ta là Độc tài.</p>`);
    const b = el("button", "ky", "<i></i><span>Giữ để ký</span>");
    let t = 0;
    let on = 0;
    const run = (): void => {
      if (!on) return;
      t += 1 / 60;
      (b.firstElementChild as HTMLElement).style.width = `${Math.min(100, (t / 2.4) * 100)}%`;
      if (t >= 2.4) {
        on = 0;
        this.d.sound("dau");
        this.closeModal();
        this.d.order({ k: "nuke", x, z });
        return;
      }
      on = requestAnimationFrame(run);
    };
    const stop = (): void => {
      cancelAnimationFrame(on);
      on = 0;
      t = 0;
      (b.firstElementChild as HTMLElement).style.width = "0";
    };
    b.onpointerdown = () => (on = requestAnimationFrame(run));
    b.onpointerup = b.onpointerleave = b.onpointercancel = stop;
    const n = el("div", "nut");
    n.append(b, btn("Cất tờ này đi", () => this.closeModal()));
    p.append(n);
    this.modal(p);
  }

  // ==================== TỜ TRÌNH ====================
  private find(id: number): Paper | undefined {
    return this.d.w.staff.list(this.d.me).find((p) => p.p.id === id);
  }
  openPaper(id: number): void {
    const p = this.find(id);
    if (!p) return this.toast("Tờ này đã được rút lại.");
    this.endConfirm();
    // người trình đứng ra nói: mở khung của họ, lời trình nằm trong bong bóng cạnh đầu
    const who: Sel = "planes" in p.from ? { k: "wing", id: this.d.w.air.wings.indexOf(p.from) } : { k: "div", id: p.from.id };
    const open = this.d.board.sel?.k === who.k && this.d.board.sel.id === who.id;
    this.home ??= this.d.cam.view();
    this.select(who, false);
    this.byPaper = !open;
    this.paper = id;
    this.giay.replaceChildren();
    this.giay.hidden = false;
    this.d.sound("giay");
    this.drawPaper();
    this.d.board.paper = { line: p.p.line, x: p.p.x, z: p.p.z };
    const u = this.at(p);
    requestAnimationFrame(() => {
      if (this.paper !== id) return;
      this.slow();
      this.fit(p.p.line ?? [[u.x, u.z], [p.p.x, p.p.z]], true);
    });
    this.dirty = true;
  }
  /** Tướng đang chọn có tờ chờ ký thì hiện bong bóng nhỏ cạnh đầu, bấm vào là nghe trình. */
  call(from: Paper["from"]): HTMLElement[] {
    const p = this.paper < 0 ? this.d.w.staff.list(this.d.me).find((q) => q.from === from) : undefined;
    return p ? [btn(`${ic("ky")}<span>${esc(p.p.title)}</span>`, () => this.openPaper(p.p.id), "goi-trinh", mota("Có việc xin ký", "Bấm để nghe tướng trình."))] : [];
  }
  private at(p: Paper): { x: number; z: number } {
    return "planes" in p.from ? this.d.w.air.runway(p.from) : p.from.c;
  }
  closePaper(): void {
    if (this.paper < 0) return;
    this.paper = -1;
    this.giay.hidden = true;
    this.d.board.paper = null;
    this.dirty = true;
    if (this.byPaper) {
      this.byPaper = false;
      this.unselect();
    }
  }
  private drawPaper(): void {
    const p = this.find(this.paper);
    const { w } = this.d;
    if (!p) {
      if (this.giay.dataset.ky) return;
      this.closePaper();
      return this.toast("Tình thế đổi, tướng đã rút tờ này lại.");
    }
    const q = p.p;
    const t = el("div", "to", `<h2>${esc(q.title)}</h2><dl><dt>Làm gì</dt><dd>${esc(q.what)}</dd><dt>Được gì</dt><dd>${esc(q.gain)}</dd><dt>Giá</dt><dd>${esc(q.price)}</dd><dt>Chắc không</dt><dd><b class="${SURE_COLOR[q.sure]}">${q.sure}</b>. ${freshness(w, q.intelAt)}</dd></dl>`);
    const n = el("div", "nut");
    const k = btn("Ký", () => this.sign(q.id), "ky");
    k.dataset.chi = "sign";
    n.append(k, btn("Để đó", () => (this.d.order({ k: "drop", id: q.id }), this.closePaper())));
    t.append(n, this.shut(() => this.closePaper()));
    this.swap(this.giay, [t]);
  }
  private sign(id: number): void {
    const p = this.find(id);
    if (!p || this.giay.dataset.ky) return;
    this.giay.dataset.ky = "1";
    this.giay.firstElementChild?.append(el("div", "dau", "ĐÃ KÝ"));
    this.d.sound("dau");
    this.d.order({ k: "sign", id });
    this.diary.push({ t: this.d.w.t, text: `Ký tờ "${p.p.title}" của ${p.who}.` });
    setTimeout(() => {
      delete this.giay.dataset.ky;
      this.closePaper();
      this.dirty = true;
    }, 850);
  }
  /** Ký hoặc cất tờ đang mở bằng bàn phím. */
  key(k: "sign" | "drop"): void {
    if (this.paper < 0) return;
    if (k === "sign") this.sign(this.paper);
    else {
      this.d.order({ k: "drop", id: this.paper });
      this.closePaper();
    }
  }
  /** Phóng sao cho mũi tên nằm trọn trong phần bàn còn trống. */
  private fit(L: Pt[], paper = false): void {
    const { cam } = this.d;
    const a = cam.angle * (Math.PI / 3);
    const c = Math.cos(a);
    const n = Math.sin(a);
    // đổi sang trục của màn hình rồi mới đo
    const xs = L.map((p) => p[0] * c - p[1] * n);
    const zs = L.map((p) => p[0] * n + p[1] * c);
    const mid = (v: number[]): number => (Math.max(...v) + Math.min(...v)) / 2;
    const [l, r] = this.ngam.hidden ? this.covers() : [0, 0];
    const top = 60;
    const low = paper ? cam.h - this.giay.getBoundingClientRect().top : 100;
    const w = cam.w - l - r - 120;
    const h = Math.max(80, cam.h - top - low - 50);
    const dx = Math.max(...xs) - Math.min(...xs);
    const dz = (Math.max(...zs) - Math.min(...zs)) * Math.sin(TILT);
    const span = Math.max(240, Math.min(cam.max, Math.max((dx / w) * cam.w, (dz / h) * cam.w)));
    const k = span / cam.w;
    const X = mid(xs) + ((r - l) / 2) * k;
    const Z = mid(zs) + (((low - top) / 2) * k) / Math.sin(TILT);
    // bàn được phép lùi thêm đúng phần bị che
    cam.low = Math.max(cam.low, ((low - top) / 2) * k * 1.4);
    cam.jump(X * c + Z * n, -X * n + Z * c, span);
  }

  // ==================== HỘP GIỮA MÀN HÌNH ====================
  modal(node: HTMLElement, force = false): void {
    this.hop.className = `hop ${force ? "buoc" : ""}`;
    this.hop.replaceChildren(node);
    this.hop.hidden = false;
    this.hop.onclick = (e) => {
      if (e.target === this.hop && !force) this.closeModal();
    };
  }
  closeModal(): void {
    this.hop.hidden = true;
    this.hop.replaceChildren();
  }
  /** Một quyết định của câu chuyện: tạm dừng, đọc, rồi ký một trong các dòng. */
  ask(): void {
    const q = this.d.w.script?.question;
    if (!q) return;
    const was = this.d.paused;
    this.d.pause(true);
    const p = el("div", "to lon", `<div class="dau-to">${face(q.who, 72)}<div><h2>${esc(q.title)}</h2><small>${nameOf(q.who)}</small></div></div><p>${esc(q.text)}</p>`);
    q.options.forEach((o, i) => {
      const b = btn(`<b>${esc(o.text)}</b><small>${esc(o.about)}</small>`, () => {
        this.d.sound("dau");
        this.d.order({ k: "pick", id: q.id, n: i });
        this.closeModal();
        if (!was) this.d.pause(false);
      }, "chon-1");
      p.append(b);
    });
    this.modal(p, true);
  }
  raise(): void {
    const { w, me } = this.d;
    let T = "mixed";
    let G = "";
    const box = el("div", "hop-to");
    const draw = (): void => {
      const free = freeGenerals(w, me).filter((g) => GENERALS[g].branch === "land");
      if (!free.includes(G)) G = free[0];
      const cost = DIVISIONS[T].cost + (G === "Duty Officer" ? GENERAL_COST.duty : GENERAL_COST.named);
      const a = el("div", "mau");
      for (const t of Object.values(DIVISIONS).filter((q) => !q.script)) {
        const all: UnitKind[] = [...t.a, ...t.b, ...Array<UnitKind>(t.inf).fill("inf"), ...Array<UnitKind>(t.arty).fill("arty"), ...Array<UnitKind>(t.rocket).fill("rocket"), ...Array<UnitKind>(t.aa).fill("aa"), ...Array<UnitKind>(t.heli).fill("heli")];
        const n = new Map<UnitKind, number>();
        for (const k of all) n.set(k, (n.get(k) ?? 0) + 1);
        const b = btn(`<h3>${t.name}<em>${t.cost}</em></h3><span class="gom">${[...n].map(([k, v]) => `<span>${pic(k)}<b>×${v}</b></span>`).join("")}</span>`, () => ((T = t.id), draw()), "", mota(t.name, `${t.about} ${[...n].map(([k, v]) => `${v} ${UNITS[k].short.toLowerCase()}`).join(", ")}.`, { cost: t.cost }));
        b.querySelectorAll<HTMLElement>(".gom > span").forEach((e, i) => {
          const [k, v] = [...n][i];
          e.dataset.mo = mota(UNITS[k].name, `${v} tiểu đoàn.`, { tags: UNITS[k].tags });
        });
        b.setAttribute("aria-pressed", String(T === t.id));
        a.append(b);
      }
      const g = el("div", "tuong-ds cuon");
      for (const id of free) g.append(this.card(id, G === id, () => ((G = id), draw())));
      const go = btn(`Lập sư đoàn, <b>${cost}</b> quân phí`, () => {
        if (w.sides[me].money < cost) return this.toast(`Thiếu quân phí: cần ${cost}, đang có ${num(w.sides[me].money)}.`);
        this.d.order({ k: "raise", template: T, general: G });
        this.d.sound("dau");
        this.closeModal();
      }, `chinh ${w.sides[me].money < cost ? "cho" : ""}`);
      const f = el("div", "nut");
      f.append(go, btn("Thôi", () => this.closeModal()));
      box.replaceChildren(el("h2", "", "Lập sư đoàn mới"), a, el("h3", "", "Ai chỉ huy?"), g, f);
    };
    draw();
    this.modal(box);
  }
  private card(id: string, on: boolean, f: () => void): HTMLElement {
    const g = GENERALS[id];
    const b = btn(`${face(id, 54)}<span><h3>${id}<em>${g.styleName}</em></h3><small>${g.about}</small></span>`, f, "the-tuong");
    b.setAttribute("aria-pressed", String(on));
    return b;
  }
  changeGeneral(d: Division): void {
    const { w, me } = this.d;
    const box = el("div", "hop-to");
    const free = freeGenerals(w, me).filter((g) => GENERALS[g].branch === "land" && g !== d.general);
    const L = el("div", "tuong-ds cuon");
    for (const id of free) {
      const c = el("div", "the-doi");
      c.append(this.card(id, false, () => {}));
      const cost = id === "Duty Officer" ? GENERAL_COST.duty : GENERAL_COST.named;
      const n = el("div", "nut");
      n.append(btn(`Làm tướng chính <b>${cost}</b>`, () => {
        if (w.t - d.lastHitAt < SWAP_CALM) return this.toast("Đang giữa trận, không thay tướng được.");
        if (w.sides[me].money < cost) return this.toast(`Thiếu quân phí: cần ${cost}.`);
        this.d.order({ k: "general", d: d.id, general: id });
        this.closeModal();
      }));
      if (id !== d.deputy && id !== "Duty Officer") n.append(btn("Làm phó", () => (this.d.order({ k: "general", d: d.id, general: d.general, deputy: id }), this.closeModal())));
      c.append(n);
      L.append(c);
    }
    box.append(el("h2", "", `Đổi tướng cho ${d.name}`), el("small", "", `Đang chỉ huy: ${d.general}${d.deputy ? `, phó ${d.deputy}` : ""}. Sư đoàn yếu đi ${pct(-EFFECTS.newLeader.atk)} trong ${long(FX_TIME.newLeader)} sau khi đổi.`), free.length ? L : el("p", "", "Không còn tướng nào rảnh."), btn("Thôi", () => this.closeModal()));
    this.modal(box);
  }

  // ==================== TIN, THOẠI ====================
  toast(t: string): void {
    this.bao.innerHTML = t;
    this.bao.hidden = false;
    this.bao.style.animation = "none";
    void this.bao.offsetWidth;
    this.bao.style.animation = "";
    this.toastT = Math.min(6, 2.2 + t.length * 0.03);
  }
  private addNews(e: Ev): void {
    const pri = e.pri ?? 4;
    const kind = e.kind ?? "";
    if (pri >= 6 && kind !== "forecast") this.diary.push({ t: this.d.w.t, text: e.text! });
    if (pri < 4 && kind !== "weather" && kind !== "raise" && kind !== "ability") return;
    const same = this.news.find((n) => n.kind === kind && n.text.split(" ")[0] === e.text!.split(" ")[0]);
    if (same) {
      same.n++;
      same.left = 7;
      same.text = e.text!;
      same.x = e.x;
      same.z = e.z;
    } else this.news.unshift({ text: e.text!, x: e.x, z: e.z, heavy: pri >= 7, kind, n: 1, left: pri >= 7 ? 13 : 6, t: this.d.w.t });
    this.past.unshift({ text: e.text!, x: e.x, z: e.z, heavy: pri >= 7 && !GOOD.includes(kind), kind, n: 1, left: 0, t: this.d.w.t });
    if (this.past.length > 30) this.past.length = 30;
    if (this.news.length > 9) this.news.length = 9;
    this.drawNews();
  }
  private drawNews(): void {
    const L = [...this.news].sort((a, b) => Number(b.heavy) - Number(a.heavy)).slice(0, this.thin ? 1 : 3);
    this.tin.replaceChildren(...L.map((n) => {
      const good = GOOD.includes(n.kind);
      const b = btn(`${ic(n.heavy ? (good ? "co" : "dich") : "chuong")}<span>${esc(n.text)}${n.n > 1 ? ` <small>×${n.n}</small>` : ""}</span>`, () => {
        this.news = this.news.filter((q) => q !== n);
        this.drawNews();
        if (n.x !== undefined) this.go(n.x, n.z!);
      }, `mot-tin ${n.heavy ? (good ? "mung" : "nang") : ""}`);
      return b;
    }));
  }
  private nextLine(): void {
    const l = this.lines.shift();
    if (!l) {
      this.line = null;
      this.thoai.hidden = true;
      return;
    }
    const P = PEOPLE[l.who];
    this.line = { l, left: Math.max(3.4, 1.8 + l.text.length * 0.058) };
    this.thoai.className = `thoai ${P?.side ? "dich" : ""}`;
    this.thoai.innerHTML = `${hasFace(l.who) ? face(l.who, 72) : ""}<div><b>${nameOf(l.who)}</b><p>${esc(l.text)}</p></div>${this.lines.length ? '<i class="con">▸</i>' : ""}`;
    this.thoai.hidden = false;
    this.thoai.onclick = () => {
      if (l.x !== undefined) this.go(l.x, l.z!);
      this.nextLine();
    };
    this.d.sound(P?.side ? "dien-dich" : "dien");
  }
  say(who: string, text: string, x?: number, z?: number): void {
    this.lines.push({ who, text, x, z });
    if (!this.line) this.nextLine();
  }

  // ==================== SỰ KIỆN CỦA LÕI ====================
  events(L: readonly Ev[]): void {
    const { me, board, set } = this.d;
    for (const e of L) {
      const mine = e.side === undefined || e.side === me;
      switch (e.k) {
        case "news":
          if (!mine || !e.text) break;
          this.addNews(e);
          if (e.x !== undefined && (e.pri ?? 0) >= 5) board.alerts.push({ x: e.x, z: e.z!, t: 0, kind: (e.pri ?? 0) >= 7 && !GOOD.includes(e.kind ?? "") ? "bad" : "spot" });
          break;
        case "spot":
          if (e.side === me && !board.alerts.some((a) => (a.x - e.x!) ** 2 + (a.z - e.z!) ** 2 < 8000)) board.alerts.push({ x: e.x!, z: e.z!, t: 0, kind: "spot" });
          break;
        case "talk":
          this.say(e.who!, e.text!, e.x, e.z);
          break;
        case "general":
          if (e.side === me && set.bubbles && (e.pri ?? 0) >= 4) this.bubble(e.id!, e.text!);
          break;
        case "plan":
          if (e.side === me && set.bubbles && e.id !== undefined && e.id < 1000) this.bubble(e.id, `Kế hoạch: ${(PLAN_NAME[e.kind as keyof typeof PLAN_NAME] ?? e.text ?? "").toLowerCase()}.`);
          break;
        case "admiral":
          if (e.side === me && set.bubbles && (e.pri ?? 0) >= 3) this.bubble(2000 + e.id!, e.text!);
          break;
        case "shipsay":
          if (e.side === me && set.bubbles && (e.pri ?? 0) >= 3) this.bubble(2000 + this.d.w.navy!.ships[e.id!].fleet, `${this.d.w.navy!.ships[e.id!].name}: ${e.text!}`);
          break;
        case "contact":
          if (e.side === me && !board.alerts.some((a) => (a.x - e.x!) ** 2 + (a.z - e.z!) ** 2 < 8000)) board.alerts.push({ x: e.x!, z: e.z!, t: 0, kind: "spot" });
          break;
        case "torpheard":
          if (e.side === me) board.alerts.push({ x: e.x!, z: e.z!, t: 0, kind: "bad" });
          break;
        case "proposal":
          if (e.side === me) this.dirty = true;
          break;
        case "ask":
          this.dirty = true;
          setTimeout(() => this.ask(), 350);
          break;
        case "goal":
          this.goalsOpen = Math.max(this.goalsOpen, 7);
          if (e.kind === "done") this.toast(`${ic("xong")} Xong: ${esc(e.text!)}`);
          else if (e.kind === "failed") this.toast(`${ic("hong")} Hỏng: ${esc(e.text!)}`);
          this.dirty = true;
          break;
        case "refuse":
          if (mine) this.toast(e.text!);
          break;
        case "hint":
          this.hint = e.kind === "none" ? null : { kind: e.kind!, id: e.id ?? -1, prov: e.n ?? -1, x: e.x, z: e.z };
          this.dirty = true;
          break;
        default:
      }
    }
  }
  private bubble(d: number, text: string): void {
    const B = this.d.board.bubbles;
    const old = B.find((b) => b.d === d);
    if (old) {
      old.text = text;
      old.t = Math.min(old.t, 0.2);
    } else B.push({ d, text, t: 0 });
  }

  // ==================== CHỈ CHO NGƯỜI MỚI ====================
  /** Gợi ý theo từng bước: đang ở bước nào của thao tác thì chỉ đúng nút kế tiếp. */
  private showHint(): void {
    const { board, w, me } = this.d;
    this.root.querySelectorAll(".chi").forEach((e) => e.classList.remove("chi"));
    board.focus = null;
    const H = this.hint;
    if (!H) return;
    const on = (s: string): void => this.root.querySelectorAll(`[data-chi="${s}"]`).forEach((e) => e.classList.add("chi"));
    if (H.kind === "attack" || H.kind === "move") {
      const d = w.divs[H.id];
      if (!d) return;
      if (this.confirm) on("go");
      else if (board.aim) board.focus = w.provs[H.prov] ?? null;
      else if (board.sel?.k === "div" && board.sel.id === H.id) on(H.kind);
      else board.focus = { x: d.c.x, z: d.c.z };
    } else if (H.kind === "sign") {
      if (this.paper >= 0) on("sign");
      else {
        const p = w.staff.list(me)[0];
        if (p) board.focus = this.at(p);
      }
    } else if (H.kind === "tab") {
      const t = TABS[H.id]?.id;
      if (t && !this.wins.includes(t)) on(`tab:${t}`);
    }
    else if (H.kind === "look" && H.x !== undefined) board.focus = { x: H.x, z: H.z! };
  }

  // ==================== BẢN ĐỒ CON ====================
  minimap(x: number, z: number): HTMLCanvasElement {
    const { w, me, board } = this.d;
    const c = el("canvas", "con");
    const W = (c.width = this.thin ? 300 : 460);
    const H = (c.height = this.thin ? 210 : 320);
    const g = c.getContext("2d")!;
    const R = 165;
    const k = W / (R * 2);
    const h = H / k;
    const x0 = Math.max(0, Math.min(w.map.w - R * 2, x - R));
    const z0 = Math.max(0, Math.min(w.map.h - h, z - h / 2));
    if (this.paperImg) {
      const s = this.paperImg.width / w.map.w;
      g.drawImage(this.paperImg, x0 * s, z0 * s, R * 2 * s, h * s, 0, 0, W, H);
    }
    for (const P of w.provs) {
      if (P.owner < 0) continue;
      g.fillStyle = `${NATION[P.nation]}3a`;
      for (const L of board.lines[P.id]) {
        g.beginPath();
        L.forEach((p, i) => (i ? g.lineTo((p[0] - x0) * k, (p[1] - z0) * k) : g.moveTo((p[0] - x0) * k, (p[1] - z0) * k)));
        g.fill();
      }
    }
    const u = W / 330;
    g.font = `700 ${this.thin ? 25 : 27}px "IS Chu","Segoe UI",sans-serif`;
    g.textAlign = "center";
    g.lineJoin = "round";
    g.lineWidth = 5;
    g.strokeStyle = "#efe8d3d0";
    for (const P of w.provs) {
      const a = (P.x - x0) * k;
      const b = (P.z - z0) * k;
      g.strokeText(P.name, a, b - 13 * u);
      g.fillStyle = "#29261d";
      g.fillText(P.name, a, b - 13 * u);
    }
    const dot = (px: number, pz: number, color: string, big: boolean): void => {
      g.fillStyle = color;
      g.strokeStyle = big ? "#fff" : "#10191f";
      g.lineWidth = big ? 3 : 1.6;
      g.beginPath();
      g.rect((px - x0) * k - 12 * u, (pz - z0) * k - 8 * u, 24 * u, 16 * u);
      g.fill();
      g.stroke();
    };
    for (const s of w.recon.sights[me].values()) dot(s.x, s.z, NATION[w.divs[s.div]?.nation ?? 1], false);
    for (const d of w.divs) if (d.side === me && !d.dead) dot(d.c.x, d.c.z, NATION[d.nation], Math.hypot(d.c.x - x, d.c.z - z) < 1);
    c.onclick = (e) => {
      const r = c.getBoundingClientRect();
      this.to(x0 + ((e.clientX - r.left) / r.width) * R * 2, z0 + ((e.clientY - r.top) / r.height) * h);
    };
    return c;
  }
}
