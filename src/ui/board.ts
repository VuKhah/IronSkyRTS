/**
 * BÀN CHIẾN LƯỢC: mọi ký hiệu vẽ đè lên cảnh trận (canvas 2D). Chỉ đọc lõi, không bao giờ sửa.
 * Lớp 2: mạng tiếp tế, công trình, điểm chiếm. Lớp 3: sư đoàn, không đoàn, hạm đội, địch đã thấy. Trên cùng: báo động, nhiệt hạch, mũi tên đang ngắm.
 */
import { BOLT } from "../content/seasons";
import { RECON } from "../content/recon";
import { BASE_TIME, TAKE_TIME } from "../content/rules";
import { ORBITAL } from "../content/strategic";
import { ABILITIES } from "../content/abilities";
import { SIZE_NAME, type Sighting } from "../sim/recon";
import type { Struct } from "../sim/bases";
import type { P2 } from "../sim/fmath";
import type { Pt } from "../sim/mapdef";
import type { Division, Province, Side } from "../sim/types";
import type { World } from "../sim/world";
import type { Camera } from "../view/camera";
import { mmss } from "./dom";
import { stamp, STRUCT_ICON } from "./icons";
import { faceImage } from "./portrait";
import { outlines } from "./regions";

export type SelKind = "div" | "wing" | "fleet" | "hull" | "struct" | "prov" | "foe" | "rig";
export interface Sel {
  k: SelKind;
  id: number;
}
/** Đang chờ người chơi chỉ một chỗ trên bàn. */
export interface Aim {
  text: string;
  /** vùng nào chọn được; không có là chọn một điểm */
  prov?: (id: number) => boolean;
  r?: number;
  r2?: number;
  color?: string;
  from?: P2;
  /** chữ dưới con trỏ */
  label?: (x: number, z: number, prov: number) => string;
  pick(x: number, z: number, prov: number): void;
  /** những thứ đánh được, sáng lên trên bàn để khỏi phải dò */
  spots?: () => { x: number; z: number }[];
  /** có hàm này thì kéo một ngón là vẽ đường chứ không phải kéo bàn */
  draw?: (pts: Pt[], px: number, py: number) => void;
  /** đường của máy bay: vẽ ở tầng bay, để nét vẽ, con trỏ và máy bay trùng nhau trên màn hình */
  sky?: boolean;
  /** đang chọn chỗ cho máy bay: kéo từ ký hiệu không đoàn vẫn vẽ được đường */
  air?: boolean;
  /** đích của đường đang vẽ */
  goal?: P2;
  cancel?: () => void;
}
/** Lệnh đã ra nhưng lõi chưa nhận (đang tạm dừng): vẽ nét đứt để người chơi biết là đã ghi. */
export interface Pending {
  d: number;
  x: number;
  z: number;
  text: string;
}
interface Hit {
  x: number;
  y: number;
  r: number;
  top: number;
  f: () => void;
  /** sư đoàn của ta: nắm vào rồi kéo là vẽ mũi tên lệnh */
  own?: number;
  /** không đoàn của ta: kéo ra là vẽ đường bay */
  wing?: number;
  /** Xe Tên lửa Quỹ đạo của ta: kéo ra là chỉ chỗ bắn hoặc chỗ dời */
  rig?: number;
}
interface Mark {
  key: string;
  x: number;
  y: number;
  /** chỗ thật trên bàn */
  ax: number;
  ay: number;
  w: number;
  h: number;
  draw(x: number, y: number): void;
  hit: () => void;
  top: number;
  own?: number;
  rig?: number;
  wing?: number;
}
export const NATION = ["#6aa8e0", "#de6457", "#a894d8", "#d6b45e"];
const NATION_DIM = ["#3f6c96", "#8d3f36", "#6c5f93", "#8d7436"];
const INK = "#10191f";
const FONT = '"IS Chu","Bahnschrift","Roboto Condensed","Segoe UI",sans-serif';

export class Board {
  readonly cv = document.createElement("canvas");
  private readonly g = this.cv.getContext("2d")!;
  private hits: Hit[] = [];
  /** chỗ các ký hiệu công trình vừa vẽ, để tên vùng né */
  private readonly icons: { x: number; y: number; r: number }[] = [];
  private readonly slide = new Map<string, { x: number; y: number }>();
  readonly lines: Pt[][][];
  private readonly linkPts = new Map<number, Pt[]>();
  net = true;
  units = true;
  /** nút Tầm nhìn: vẽ thêm vùng trời phòng không che và vùng ra đa quét */
  see = false;
  sel: Sel | null = null;
  /** tàu đang chọn trong hạm đội, -1 là cả đội */
  pickShip = -1;
  aim: Aim | null = null;
  /** đường đang vẽ dở bằng tay */
  trail: Pt[] = [];
  /** con trỏ (điểm ảnh); null khi không có chuột */
  hover: { x: number; y: number } | null = null;
  pending: Pending[] = [];
  alerts: { x: number; z: number; t: number; kind: "spot" | "bad" }[] = [];
  /** lời tướng nổi cạnh ký hiệu */
  bubbles: { d: number; text: string; t: number }[] = [];
  /** tờ đang mở: vẽ mũi tên của nó */
  paper: { line?: Pt[]; x: number; z: number; color?: string; sky?: boolean } | null = null;
  focus: { x: number; z: number } | null = null;
  me: Side = 0;
  reveal = false;
  calm = false;
  private t = 0;
  private W = 1;
  private H = 1;
  onSelect: (s: Sel) => void = () => {};
  onPaper: (id: number) => void = () => {};
  onAlert: (x: number, z: number) => void = () => {};

  constructor(
    readonly w: World,
    readonly cam: Camera
  ) {
    this.cv.className = "ban";
    this.lines = outlines(w.map);
  }
  resize(w: number, h: number): void {
    const k = Math.min(1.75, window.devicePixelRatio || 1);
    this.W = w;
    this.H = h;
    this.cv.width = Math.round(w * k);
    this.cv.height = Math.round(h * k);
    this.g.setTransform(k, 0, 0, k, 0, 0);
  }
  private get small(): boolean {
    return this.H <= 480;
  }
  private s(x: number, z: number, up = 0): { x: number; y: number } {
    return this.cam.screen(x, this.w.map.ground(x, z) + up, z);
  }
  private on(p: { x: number; y: number }, m = 60): boolean {
    return p.x > -m && p.y > -m && p.x < this.W + m && p.y < this.H + m;
  }

  // ---------- bấm ----------
  tap(px: number, py: number): boolean {
    let best: Hit | null = null;
    let m = 1e9;
    for (const h of this.hits) {
      const d = Math.hypot(h.x - px, h.y - py);
      if (d > h.r) continue;
      const v = d - h.top * 1000;
      if (v < m) {
        m = v;
        best = h;
      }
    }
    if (!best) return false;
    best.f();
    return true;
  }
  /** Sư đoàn của ta đang nằm dưới con trỏ, -1 là không có. */
  grab(px: number, py: number): number {
    let m = 1e9;
    let id = -1;
    for (const h of this.hits) {
      const d = Math.hypot(h.x - px, h.y - py);
      if (d < h.r && d - h.top * 1000 < m) {
        m = d - h.top * 1000;
        id = h.own ?? -1;
      }
    }
    return id;
  }
  /** Không đoàn của ta dưới con trỏ: kéo từ đó ra là vẽ đường bay. */
  grabWing(px: number, py: number): number {
    const h = this.hits.filter((q) => Math.hypot(q.x - px, q.y - py) < q.r).sort((a, b) => b.top - a.top || Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py))[0];
    return h?.wing ?? -1;
  }
  grabRig(px: number, py: number): number {
    const h = this.hits.filter((q) => Math.hypot(q.x - px, q.y - py) < q.r).sort((a, b) => b.top - a.top || Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py))[0];
    return h?.rig ?? -1;
  }
  over(px: number, py: number): boolean {
    return this.hits.some((h) => Math.hypot(h.x - px, h.y - py) < h.r);
  }

  // ---------- chữ ----------
  private text(t: string, x: number, y: number, size: number, color = "#fff", o: { w?: number; halo?: string; align?: CanvasTextAlign } = {}): void {
    const { g } = this;
    g.font = `${o.w ?? 600} ${size}px ${FONT}`;
    g.textAlign = o.align ?? "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    g.lineWidth = 3.4;
    g.strokeStyle = o.halo ?? "#10181ccc";
    g.strokeText(t, x, y);
    g.fillStyle = color;
    g.fillText(t, x, y);
  }
  private path(L: readonly Pt[], close = false): void {
    const { g } = this;
    g.beginPath();
    L.forEach((p, i) => {
      const q = this.s(p[0], p[1]);
      i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y);
    });
    if (close) g.closePath();
  }
  /** Vòng tròn nằm trên đất, nên trên màn hình là hình bầu dục. */
  private disc(x: number, z: number, r: number): void {
    const { g } = this;
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const q = this.cam.screen(x + Math.sin(a) * r, 0, z + Math.cos(a) * r);
      i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y);
    }
    g.closePath();
  }
  private arrow(L: { x: number; y: number }[], color: string, width: number, dash: number[] = []): void {
    const { g } = this;
    if (L.length < 2) return;
    const b = L[L.length - 1];
    let a = L[L.length - 2];
    for (let i = L.length - 2; i >= 0 && Math.hypot(a.x - b.x, a.y - b.y) < width * 3.4; i--) a = L[i];
    const q = Math.atan2(b.y - a.y, b.x - a.x);
    const h = width * 3.2;
    const draw = (c: string, w: number, hh: number): void => {
      g.strokeStyle = g.fillStyle = c;
      g.lineWidth = w;
      g.lineCap = "butt";
      g.lineJoin = "round";
      g.setLineDash(dash);
      g.beginPath();
      L.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : i === L.length - 1 ? g.lineTo(b.x - Math.cos(q) * h * 0.8, b.y - Math.sin(q) * h * 0.8) : g.lineTo(p.x, p.y)));
      g.stroke();
      g.setLineDash([]);
      g.beginPath();
      g.moveTo(b.x + Math.cos(q) * (hh - h) * 0.6, b.y + Math.sin(q) * (hh - h) * 0.6);
      g.lineTo(b.x - Math.cos(q - 0.5) * hh, b.y - Math.sin(q - 0.5) * hh);
      g.lineTo(b.x - Math.cos(q + 0.5) * hh, b.y - Math.sin(q + 0.5) * hh);
      g.fill();
    };
    draw("#10191fa8", width + 3, h + 4);
    draw(color, width, h);
  }
  /** Nét của đường bay, ở đúng tầng máy bay bay. `down` thì quãng cuối chúc dần xuống mặt đất, như bom rơi. */
  private flight(L: readonly Pt[], down = true): { x: number; y: number }[] {
    const e = L[L.length - 1];
    return L.map((q) => {
      const k = down ? Math.min(1, Math.hypot(q[0] - e[0], q[1] - e[1]) / 45) : 1;
      const y = this.w.map.ground(q[0], q[1]);
      return this.cam.screen(q[0], y + (this.w.air.height(q[0], q[1]) - y) * k, q[1]);
    });
  }
  /** Mũi tên cong nhẹ giữa hai chỗ. */
  private bow(a: P2, b: P2, color: string, width: number, dash: number[] = []): void {
    const p = this.s(a.x, a.z, 1);
    const q = this.s(b.x, b.z, 1);
    const L = Math.hypot(q.x - p.x, q.y - p.y);
    if (L < 26) return;
    const nx = -(q.y - p.y) / L;
    const ny = (q.x - p.x) / L;
    const k = Math.min(46, L * 0.12) * (nx * 0.3 + ny > 0 ? -1 : 1);
    this.arrow(Array.from({ length: 15 }, (_, i) => {
      const t = i / 14;
      const e = 4 * t * (1 - t) * k;
      return { x: p.x + (q.x - p.x) * t + nx * e, y: p.y + (q.y - p.y) * t + ny * e };
    }), color, width, dash);
  }

  // ==================== VẼ ====================
  draw(dt: number): void {
    const { g, cam } = this;
    this.t += dt;
    g.clearRect(0, 0, this.W, this.H);
    this.hits = [];
    this.icons.length = 0;
    const level = cam.level;
    if (this.see) this.drawCover();
    if (this.aim) this.drawAim();
    if (this.net) this.drawNet(level !== "near");
    this.drawProvinces();
    if (this.net) this.drawStructs(level);
    this.drawNames(level !== "near");
    this.drawZones();
    if (this.units) this.drawUnits();
    this.drawPaper();
    this.drawNukes();
    this.drawAlerts(dt);
    this.drawEdges();
    if (this.aim) this.drawCursor();
    this.bubbles = this.bubbles.filter((b) => (b.t += dt) < 5.5);
  }

  /** Các vòng tô chung một mảng, nên chỗ chồng nhau không đậm lên và chỗ hở thấy ngay. */
  private drawCover(): void {
    const { g } = this;
    const C = this.w.air.flak.cover(this.me);
    const rings = (L: readonly { x: number; z: number; r: number }[]): Path2D => {
      const P = new Path2D();
      for (const o of L) {
        for (let i = 0; i <= 40; i++) {
          const a = (i / 40) * Math.PI * 2;
          const q = this.cam.screen(o.x + Math.sin(a) * o.r, 0, o.z + Math.cos(a) * o.r);
          i ? P.lineTo(q.x, q.y) : P.moveTo(q.x, q.y);
        }
        P.closePath();
      }
      return P;
    };
    const R = rings(C.radars);
    g.lineWidth = 1.4;
    g.strokeStyle = "#d9e6ea99";
    g.setLineDash([9, 8]);
    g.stroke(R);
    g.setLineDash([]);
    const A = rings(C.guns);
    g.fillStyle = "#5fb4ff2b";
    g.fill(A);
    g.lineWidth = 1.8;
    g.strokeStyle = "#8fcaffcc";
    g.stroke(A);
  }

  // ---------- lớp 2 ----------
  private pts(i: number): Pt[] {
    let L = this.linkPts.get(i);
    if (!L) {
      const { way } = this.w.supply.links[i];
      const n = Math.max(2, Math.ceil(way.len / 9));
      L = Array.from({ length: n + 1 }, (_, k): Pt => {
        const p = way.at((k / n) * way.len);
        return [p.x, p.z];
      });
      this.linkPts.set(i, L);
    }
    return L;
  }
  private drawNet(show: boolean): void {
    const { g, w } = this;
    const S = w.supply;
    const flow = (this.t * 16) % 22;
    if (show)
      for (const l of S.links) {
        const a = w.structs[l.a];
        const b = w.structs[l.b];
        if (l.gone || (!this.reveal && a.side !== this.me) || a.side !== b.side) continue;
        const ok = S.linkOk(l);
        this.path(this.pts(l.i));
        g.lineCap = "butt";
        g.lineJoin = "round";
        if (l.by === "sea") {
          g.strokeStyle = ok ? "#d3e6e8" : "#ff8a74";
          g.lineWidth = 2;
          g.setLineDash([3, 8]);
          g.lineDashOffset = -flow;
          g.stroke();
        } else {
          g.setLineDash([]);
          g.strokeStyle = "#10191fb0";
          g.lineWidth = l.by === "rail" ? 7 : 5.5;
          g.stroke();
          g.strokeStyle = ok ? (l.by === "rail" ? "#e9dfc4" : "#cdb27a") : "#c4594a";
          g.lineWidth = l.by === "rail" ? 4 : 2.6;
          g.stroke();
          if (l.by === "rail") {
            g.strokeStyle = "#2b2620";
            g.lineWidth = 2.4;
            g.setLineDash([5, 6]);
            g.stroke();
          }
          if (ok) {
            g.strokeStyle = "#8fd0ff";
            g.lineWidth = 2;
            g.setLineDash([4, 18]);
            g.lineDashOffset = -flow;
            g.stroke();
          }
        }
        g.setLineDash([]);
        g.lineDashOffset = 0;
        if (!ok && w.t < l.cutUntil) {
          const p = l.way.at(l.cutS);
          const q = this.s(p.x, p.z);
          if (this.on(q)) {
            stamp(g, "hong", q.x, q.y, 24, INK, 7);
            stamp(g, "hong", q.x, q.y, 24, "#ff5a45", 4);
            if (l.cutUntil < 1e8) this.text(`sửa còn ${mmss(l.cutUntil - w.t)}`, q.x, q.y + 20, 12, "#ffc4b8");
          }
        }
      }
    // chuyến hàng: nhìn xa là một chấm nhỏ có hình
    if (this.cam.span > 260)
      for (const c of S.convoys) {
        if (c.dead || (!this.reveal && c.side !== this.me && w.t - c.seen[this.me] > 2)) continue;
        const q = this.s(c.x, c.z, 2);
        if (!this.on(q)) continue;
        g.fillStyle = c.side === this.me ? "#2c4a63" : "#6b2f28";
        g.strokeStyle = "#e8e2cf";
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(q.x, q.y, 8, 0, 7);
        g.fill();
        g.stroke();
        stamp(g, c.kind === "train" ? "ga" : c.kind === "truck" ? "kho" : c.kind === "heli" ? "truc" : c.kind === "ship" || c.kind === "container" ? "tau" : "may", q.x, q.y, 11, "#fff", 2.4);
      }
  }
  private drawProvinces(): void {
    const { g, w } = this;
    for (const P of w.provs) {
      const q = this.s(P.x, P.z);
      if (!this.on(q, 90)) continue;
      const own = P.owner < 0 ? "#b9b6a8" : NATION[P.nation];
      if (P.taker >= 0 && P.hold > 0) {
        // vòng chiếm đóng: đầy dần theo giây
        const need = P.kind === "base" ? BASE_TIME : TAKE_TIME;
        const k = Math.min(1, P.hold / need);
        g.lineWidth = 5;
        g.strokeStyle = "#10191fc0";
        g.beginPath();
        g.arc(q.x, q.y, 19, 0, 7);
        g.stroke();
        g.strokeStyle = NATION[P.taker === this.me ? 0 : 1];
        g.beginPath();
        g.arc(q.x, q.y, 19, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2);
        g.stroke();
      }
      const main = P.kind !== "wild";
      const r = main ? 7 : 5;
      g.fillStyle = own;
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.beginPath();
      if (P.kind === "base") g.rect(q.x - r, q.y - r, r * 2, r * 2);
      else g.arc(q.x, q.y, r, 0, 7);
      g.fill();
      g.stroke();
      if (w.t - P.foughtAt < 2.5) stamp(g, "hong", q.x, q.y, 17, "#fff", 3.4);
      if (w.t < P.burnUntil) stamp(g, "hatnhan", q.x, q.y - 40, 18, "#ff9a3c");
      if (!this.aim) this.hits.push({ x: q.x, y: q.y - 6, r: 24, top: 0, f: () => this.onSelect({ k: "prov", id: P.id }) });
    }
  }
  /** Tên vùng nằm trên mọi công trình, và tự né sang chỗ trống quanh điểm chiếm để không đè lên ký hiệu. */
  private readonly nameAt = new Map<number, number>();
  private drawNames(show: boolean): void {
    const { g, w } = this;
    const paper = this.cam.paper > 0.5;
    if (paper || this.cam.span > 420)
      for (const L of w.map.def.labels ?? []) {
        const q = this.s(L.x, L.z);
        if (this.on(q, 120)) {
          g.font = `italic 500 ${L.big ? 22 : 14}px "IS Giay",Georgia,serif`;
          g.textAlign = "center";
          g.fillStyle = paper ? "#3f5a60cc" : "#dfe9ea99";
          g.fillText(L.name, q.x, q.y);
        }
      }
    if (!show && this.sel?.k !== "prov") return;
    for (const P of w.provs) {
      if (!show && this.sel?.id !== P.id) continue;
      const q = this.s(P.x, P.z);
      if (!this.on(q, 90)) continue;
      const main = P.kind !== "wild";
      const size = (main ? 15 : 13) * (this.small ? 0.92 : 1);
      const t = P.name.toUpperCase();
      g.font = `${main ? 700 : 600} ${size}px ${FONT}`;
      const W = g.measureText(t).width / 2 + 2;
      // bốn chỗ: trên, dưới, phải, trái
      const at = [[0, -18], [0, 20], [W + 13, 0], [-W - 13, 0]];
      const bad = at.map(([dx, dy], i) => {
        let n = i * 0.6 - (this.nameAt.get(P.id) === i ? 1.4 : 0);
        for (const b of this.icons) {
          const ox = Math.min(q.x + dx + W, b.x + b.r) - Math.max(q.x + dx - W, b.x - b.r);
          const oy = Math.min(q.y + dy + 8, b.y + b.r) - Math.max(q.y + dy - 8, b.y - b.r);
          if (ox > 0 && oy > 0) n += 1 + (ox * oy) / 60;
        }
        return n;
      });
      const k = bad.indexOf(Math.min(...bad));
      this.nameAt.set(P.id, k);
      const peace = w.peace.has(P.nation) && P.owner >= 0;
      this.text(t, q.x + at[k][0], q.y + at[k][1], size, paper ? "#2b271d" : peace ? "#e9d9ae" : "#fff", { w: main ? 700 : 600, halo: paper ? "#e9e0c8e0" : "#12181ab8" });
    }
  }
  private seenStruct(s: Struct): boolean {
    return this.reveal || s.side === this.me || s.seen[this.me] >= 0;
  }
  private drawStructs(level: "near" | "main" | "far"): void {
    const { g, w } = this;
    const r = level === "far" ? 9 : level === "main" ? 12.5 : 11;
    for (const s of w.structs) {
      if (s.gone || !this.seenStruct(s)) continue;
      const q = this.s(s.x, s.z, level === "near" ? 9 : 4);
      if (!this.on(q)) continue;
      const picked = this.sel?.k === "struct" && this.sel.id === s.i;
      const minor = s.kind === "flak" || s.kind === "tower" || s.kind === "sam" || s.kind === "radar" || s.kind === "decoy";
      if (level === "far" && minor && !picked && s.side === this.me) continue;
      this.icons.push({ x: q.x, y: q.y, r: r + 1 });
      const c = s.side < 0 ? NATION[3] : NATION[s.nation];
      const off = !s.ok || w.t < s.offUntil;
      if (s.lamp && w.night && s.note) {
        const G = g.createRadialGradient(q.x, q.y, r * 0.6, q.x, q.y, r * 3);
        G.addColorStop(0, "#ffd98aa8");
        G.addColorStop(1, "#ffd98a00");
        g.fillStyle = G;
        g.fillRect(q.x - r * 3, q.y - r * 3, r * 6, r * 6);
      }
      g.globalAlpha = off ? 0.75 : 1;
      g.fillStyle = off ? "#3a2a27" : "#232c30";
      g.strokeStyle = picked ? "#fff" : c;
      g.lineWidth = picked ? 3 : 2;
      g.beginPath();
      if (minor) g.roundRect(q.x - r * 0.86, q.y - r * 0.86, r * 1.72, r * 1.72, 4);
      else g.arc(q.x, q.y, r, 0, 7);
      g.fill();
      g.stroke();
      stamp(g, STRUCT_ICON[s.kind], q.x, q.y, r * 1.3, off ? "#d98e80" : "#fff", 2.3);
      g.globalAlpha = 1;
      if (s.built < 1 || (s.hp < s.hp0 * 0.98 && s.hp > 0)) {
        const k = s.built < 1 ? s.built : s.hp / s.hp0;
        g.fillStyle = INK;
        g.fillRect(q.x - r, q.y + r + 3, r * 2, 4.5);
        g.fillStyle = s.built < 1 ? "#ece5d0" : k < 0.4 ? "#ff6a52" : "#9bd6a4";
        g.fillRect(q.x - r + 0.7, q.y + r + 3.7, (r * 2 - 1.4) * k, 3.1);
      }
      if (s.note && level !== "far") this.text(s.note, q.x, q.y + r + 12, 12);
      if (picked || (level === "near" && !minor)) this.text(s.built < 1 ? `${s.name}, đang xây` : s.name, q.x, q.y - r - 11, 13);
      if (!this.aim) this.hits.push({ x: q.x, y: q.y, r: r + 8, top: 1, f: () => this.onSelect({ k: "struct", id: s.i }) });
    }
  }

  // ---------- vùng chiêu thức, trinh sát, thời tiết ----------
  private drawZones(): void {
    const { g, w } = this;
    for (const z of w.abilities.zones) {
      if (z.side !== this.me && z.id !== "emp" && !this.reveal) continue;
      this.disc(z.x, z.z, z.r);
      const c = z.id === "emp" ? "#7fc4ff" : z.id === "surge" ? "#f2c230" : "#9bd6a4";
      g.fillStyle = `${c}22`;
      g.strokeStyle = c;
      g.lineWidth = 2;
      g.setLineDash([8, 6]);
      g.fill();
      g.stroke();
      g.setLineDash([]);
      const q = this.s(z.x, z.z);
      if (this.on(q)) this.text(`${ABILITIES[z.id].name} ${mmss(z.until - w.t)}`, q.x, q.y - 14, 13);
    }
    const R = w.recon;
    for (const s of R.sats)
      if (s.side === this.me && !s.done) {
        this.disc(s.x, s.z, RECON.sat.r);
        g.strokeStyle = "#a9d7ff";
        g.setLineDash([10, 8]);
        g.lineWidth = 1.6;
        g.stroke();
        g.setLineDash([]);
      }
    if (this.units) {
      for (const f of R.flights) {
        if (f.side !== this.me && !this.reveal && !w.air.flak.sky[this.me].has(f)) continue;
        if (f.state === "over" && f.side === this.me) {
          this.disc(f.goal.x, f.goal.z, RECON[f.kind].r);
          g.strokeStyle = "#a9d7ff88";
          g.lineWidth = 1.4;
          g.stroke();
        }
        this.flyer(f.x, f.z, f.y, f.a, f.side, f.kind === "scan" ? "may" : "truc");
      }
      for (const s of R.scouts) {
        if (s.dead || (s.side !== this.me && !this.reveal && w.t > s.shown)) continue;
        const q = this.s(s.x, s.z);
        if (!this.on(q)) continue;
        g.fillStyle = s.side === this.me ? NATION[0] : NATION[1];
        g.strokeStyle = w.t < s.shown && s.side === this.me ? "#ff5a45" : INK;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(q.x, q.y, 10, 0, 7);
        g.fill();
        g.stroke();
        stamp(g, "ongnhom", q.x, q.y, 13, INK, 2.6);
        if (s.job === "mine") this.text("đang đặt mìn", q.x, q.y + 18, 12);
      }
      if (this.cam.paper > 0.3 || this.cam.span > 420) {
        for (const p of w.air.planes) if (p.live && (this.reveal || p.side === this.me || w.air.flak.sky[this.me].has(p))) this.flyer(p.x, p.z, p.y, p.a, p.side, "bay");
        for (const m of w.air.flak.missiles) if (m.kind === "cruise" || m.kind === "nuke" || (m.kind === "orbital" && !m.climb && (this.reveal || m.side === this.me || w.air.flak.sky[this.me].has(m)))) this.flyer(m.x, m.z, m.y, m.a, m.side, "tenlua");
      }
    }
    const T = w.weather.twister;
    if (T) {
      const q = this.s(T.x, T.z);
      if (this.on(q)) {
        stamp(g, "bao", q.x, q.y, 34, INK, 5);
        stamp(g, "bao", q.x, q.y, 34, "#dfe9ea", 2.4);
        this.text(w.t < T.at ? `Lốc xoáy, quét sau ${mmss(T.at - w.t)}` : "Lốc xoáy", q.x, q.y + 24, 13);
      }
    }
    for (const b of w.weather.bolts)
      if (!b.done) {
        const q = this.s(b.x, b.z);
        if (!this.on(q)) continue;
        this.disc(b.x, b.z, BOLT.r + (Math.sin(this.t * 9) + 1) * 1.5);
        g.strokeStyle = "#ffe58a";
        g.lineWidth = 2;
        g.stroke();
        stamp(g, "dien", q.x, q.y - 22, 20, "#ffe58a", 2.6);
      }
  }
  private flyer(x: number, z: number, y: number, a: number, side: Side, icon: string): void {
    const q = this.cam.screen(x, y, z);
    if (!this.on(q, 20)) return;
    const { g } = this;
    const f = this.cam.screen(x + Math.sin(a) * 6, y, z + Math.cos(a) * 6);
    g.save();
    g.translate(q.x, q.y);
    g.rotate(Math.atan2(f.y - q.y, f.x - q.x) + (icon === "bay" ? Math.PI / 4 : Math.PI / 2));
    stamp(g, icon, 0, 0, 20, INK, 5);
    stamp(g, icon, 0, 0, 20, side === this.me ? "#a9d7ff" : "#ff9a8c", 2.4);
    g.restore();
  }

  // ---------- lớp 3: ký hiệu ----------
  private drawUnits(): void {
    const { g, w, cam } = this;
    const near = cam.level === "near";
    const L: Mark[] = [];
    const lift = near ? 74 : cam.level === "main" ? 54 : 0;
    // mũi tên lệnh vẽ trước để nằm dưới ký hiệu
    for (const d of w.divs) {
      if (d.dead || (d.side !== this.me && !this.reveal)) continue;
      const mine = this.sel?.k === "div" && this.sel.id === d.id;
      const wait = this.pending.find((p) => p.d === d.id);
      if (wait) this.bow(d.c, wait, "#ece5d0", 5, [10, 6]);
      else if (d.order.k !== "hold" && (d.order.x - d.c.x) ** 2 + (d.order.z - d.c.z) ** 2 > 900) this.bow(d.c, d.order, d.order.k === "attack" ? (d.side === this.me ? "#8fc6ff" : "#ff9a8c") : "#dfe5df", mine ? 6 : 4.5);
      if (mine && d.plan && !wait)
        for (const l of d.plan.lines) {
          if (l.pts.length < 2 || !w.bns[l.bn]) continue;
          const c = { pin: "#e8e2cf", flank: "#ffd27a", gather: "#cfd8d2", thrust: "#ff9f5a", attack: "#8fc6ff", fire: "#d8b0ff", back: "#c9d2cc", ambush: "#9bd6a4", march: "#cfd8d2" }[l.kind];
          const p = l.pts.map((q) => this.s(q[0], q[1]));
          this.arrow(p, c, 2.2, l.kind === "gather" || l.kind === "march" ? [6, 5] : []);
        }
    }
    for (const k of w.air.wings) {
      if (k.side !== this.me && !this.reveal) continue;
      for (const D of k.strikes) {
        if (D.i >= 3) continue;
        for (const l of D.lines) this.arrow(this.flight(l.pts), l.kind === "sead" ? "#ffd27a" : "#a9d7ff", 2.4, [9, 6]);
      }
      for (const m of k.planes) if (m.state !== "gone" && m.job?.k === "scout" && !m.job.until) this.arrow(this.flight(m.job.line, false), "#9be0c4", 2.4, [9, 6]);
    }
    for (const s of w.recon.sights[this.me].values()) this.foeMark(L, s, lift);
    if (this.reveal) for (const d of w.divs) if (d.side !== this.me && !d.dead) this.divMark(L, d, lift, near);
    for (const d of w.divs) if (d.side === this.me && !d.dead) this.divMark(L, d, lift, near);
    for (const k of w.air.wings) {
      if (k.dead || (k.side !== this.me && !this.reveal)) continue;
      const R = w.air.runway(k);
      const q = this.s(R.x, R.z);
      const out = k.base === -1;
      const bx = Math.max(34, Math.min(this.W - 34, q.x));
      const by = Math.max(74, Math.min(this.H - 40, q.y - (near ? 60 : 38)));
      if (!out && !this.on(q)) continue;
      const up = k.planes.filter((p) => p.ok).length;
      const papers = k.proposal && k.side === this.me ? k.proposal.id : -1;
      L.push({ key: `k${k.id}`, x: out ? bx : q.x, y: by, ax: q.x, ay: q.y, w: 74, h: 50, top: 3, wing: k.side === this.me ? k.id : undefined, hit: () => this.onSelect({ k: "wing", id: k.id }), draw: (x, y) => this.box(x, y, { name: k.name.replace("Không đoàn ", "KĐ"), color: NATION[k.nation], glyph: "may", face: k.general, part: up / Math.max(1, k.planes.length), sel: this.sel?.k === "wing" && this.sel.id === k.id, paper: papers, small: near, note: k.strike ? "đang đánh" : k.cap ? "canh trời" : "" }) });
    }
    this.rigMarks(L, near);
    if (w.navy) this.seaMarks(L, lift, near);
    this.spread(L);
    for (const m of L) {
      const o = this.slide.get(m.key)!;
      const x = m.ax + o.x;
      const y = m.ay + o.y;
      if (Math.hypot(o.x, o.y + (m.ay - m.y)) > 20 || (lift && cam.level !== "far")) {
        g.strokeStyle = "#ffffffb0";
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(x, y + 14);
        g.lineTo(m.ax, m.ay);
        g.stroke();
        g.fillStyle = "#fff";
        g.beginPath();
        g.arc(m.ax, m.ay, 2.6, 0, 7);
        g.fill();
      }
      m.draw(x, y);
      if (!this.aim || (this.aim.air && m.wing !== undefined)) this.hits.push({ x, y, r: near ? 24 : 30, top: m.top, f: m.hit, own: m.own, wing: m.wing, rig: m.rig });
    }
    if (!this.calm) this.drawBubbles(L);
  }
  /** Xe Tên lửa Quỹ đạo: hình thoi, khác hẳn khung của sư đoàn. Xe địch hiện ở chỗ thấy lần cuối rồi mờ dần. */
  private rigMarks(L: Mark[], near: boolean): void {
    const { g, w } = this;
    for (const s of w.orbital.shots) {
      if (s.side !== this.me && !this.reveal) continue;
      this.disc(s.x, s.z, ORBITAL.r);
      g.strokeStyle = "#ff9a8c";
      g.lineWidth = 2;
      g.stroke();
      const q = this.s(s.x, s.z);
      if (this.on(q)) this.text(`Rơi sau ${Math.max(0, Math.ceil(s.at - w.t))} giây`, q.x, q.y - 16, 13);
    }
    for (const l of w.orbital.list) {
      const mine = l.side === this.me;
      const age = w.t - l.seenAt;
      if (l.dead || (!mine && !this.reveal && (l.seenAt < 0 || age > 25))) continue;
      const old = !mine && !this.reveal;
      const q = old ? this.s(l.sx, l.sz) : this.s(l.x, l.z);
      if (!this.on(q)) continue;
      if (mine && l.aim) this.bow(l, l.aim, "#ff9a8c", 4, [10, 7]);
      else if (mine && l.state === "move" && l.path.length) {
        const e = l.path[l.path.length - 1];
        this.bow(l, { x: e[0], z: e[1] }, "#dfe5df", 3, [8, 6]);
      }
      const on = mine && this.sel?.k === "rig" && this.sel.id === l.id;
      const left = l.readyAt - w.t;
      const note = !mine ? (old && age > 3 ? `${mmss(age)} trước` : "") : l.state === "raise" ? `phóng sau ${Math.ceil(l.until - w.t)}` : l.state === "fold" ? "thu bệ" : left > 0 ? `nạp ${Math.ceil(left)}` : l.state === "move" ? "đang chạy" : "";
      L.push({ key: `q${l.side}${l.id}`, x: q.x, y: q.y - (near ? 44 : 26), ax: q.x, ay: q.y, w: 40, h: 40, top: 4, rig: mine ? l.id : undefined, hit: () => mine && this.onSelect({ k: "rig", id: l.id }), draw: (x, y) => {
        g.globalAlpha = old ? Math.max(0.35, 1 - age / 30) : 1;
        g.beginPath();
        g.moveTo(x, y - 19);
        g.lineTo(x + 19, y);
        g.lineTo(x, y + 19);
        g.lineTo(x - 19, y);
        g.closePath();
        g.fillStyle = NATION[l.side];
        g.strokeStyle = on ? "#f2c230" : INK;
        g.lineWidth = on ? 3.5 : 2.4;
        g.fill();
        g.stroke();
        stamp(g, "tenlua", x, y, 19, INK, 2.8);
        if (note) this.text(note, x, y + 27, 12);
        g.globalAlpha = 1;
      } });
    }
  }
  /** Đẩy các ký hiệu chồng nhau ra xa, rồi trượt êm tới chỗ mới để không giật. */
  private spread(L: Mark[]): void {
    for (let n = 0; n < 10; n++) {
      let moved = false;
      for (let i = 1; i < L.length; i++)
        for (let j = 0; j < i; j++) {
          const a = L[i];
          const b = L[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const ox = (a.w + b.w) / 2 + 6 - Math.abs(dx);
          const oy = (a.h + b.h) / 2 + 4 - Math.abs(dy);
          if (ox <= 0 || oy <= 0) continue;
          moved = true;
          if (oy < ox) {
            const s = ((dy < 0 ? -1 : 1) * oy) / 2;
            a.y += s;
            b.y -= s;
          } else {
            const s = ((dx < 0 ? -1 : 1) * ox) / 2;
            a.x += s;
            b.x -= s;
          }
        }
      if (!moved) break;
    }
    const keep = new Set<string>();
    for (const m of L) {
      keep.add(m.key);
      const o = this.slide.get(m.key);
      const x = m.x - m.ax;
      const y = m.y - m.ay;
      if (!o) this.slide.set(m.key, { x, y });
      else {
        o.x += (x - o.x) * 0.16;
        o.y += (y - o.y) * 0.16;
      }
    }
    for (const k of this.slide.keys()) if (!keep.has(k)) this.slide.delete(k);
  }
  private divMark(L: Mark[], d: Division, lift: number, near: boolean): void {
    const q = this.s(d.c.x, d.c.z);
    if (!this.on(q, 40)) return;
    const mine = d.side === this.me;
    const small = d.parent >= 0;
    const cars = d.all.some((b) => (b.kind === "tank" || b.kind === "ifv") && this.w.alive(b).length);
    const men = d.all.some((b) => b.kind === "inf" && this.w.alive(b).length);
    L.push({
      key: `d${d.id}`, x: q.x, y: q.y - lift, ax: q.x, ay: q.y, w: near ? 62 : 86, h: near ? 40 : 62, top: 4, own: mine && !d.away ? d.id : undefined, hit: () => this.onSelect({ k: "div", id: d.id }),
      draw: (x, y) => this.box(x, y, { name: d.name.replace("Sư đoàn ", "SĐ"), color: NATION[d.nation], glyph: d.template === "para" ? "nhay" : cars && men ? "mech" : cars ? "armor" : "inf", face: d.general, part: d.strength, sup: near ? undefined : [d.sup.ammo / d.supMax, d.sup.fuel / d.supMax], warn: mine ? this.short(d) : "", sel: this.sel?.k === "div" && this.sel.id === d.id, paper: d.proposal && mine ? d.proposal.id : -1, urgent: d.proposal?.urgent, small: near || small, note: d.away ? "đang tới" : d.order.stand ? "tử thủ" : "", bad: d.headDead })
    });
  }
  private short(d: Division): string {
    if (d.sup.ammo <= 1.5) return "dan";
    if (d.sup.fuel <= 1.5) return "dau";
    if (d.sup.food <= 1 && this.w.sky.winter) return "luong";
    return "";
  }
  private box(x: number, y: number, o: { name: string; color: string; glyph: string; face?: string; part: number; sup?: [number, number]; warn?: string; sel?: boolean; paper: number; urgent?: boolean; small?: boolean; note?: string; bad?: boolean }): void {
    const { g } = this;
    const k = o.small ? 0.74 : this.small ? 0.86 : 1;
    const W = 46 * k;
    const H = 28 * k;
    if (o.sel) {
      g.strokeStyle = "#fff";
      g.lineWidth = 3;
      g.strokeRect(x - W / 2 - 5, y - H / 2 - 5, W + 10, H + 10);
    }
    // phần quân đã mất: ô rỗng dần từ bên phải
    g.fillStyle = "#1d262b";
    g.fillRect(x - W / 2, y - H / 2, W, H);
    g.fillStyle = o.color;
    g.fillRect(x - W / 2, y - H / 2, W * Math.max(0.04, Math.min(1, o.part)), H);
    g.strokeStyle = INK;
    g.lineWidth = 2.2;
    g.strokeRect(x - W / 2, y - H / 2, W, H);
    this.glyph(o.glyph, x, y, W, H, o.part > 0.5 ? INK : "#dfe7ea");
    if (o.face) {
      const r = 13 * k;
      const a = x - W / 2 - r + 1;
      const i = faceImage(o.face);
      g.save();
      g.beginPath();
      g.arc(a, y, r, 0, 7);
      g.fillStyle = "#2c3538";
      g.fill();
      g.clip();
      if (i) g.drawImage(i, a - r * 1.08, y - r * 1.02, r * 2.16, r * 2.16);
      g.restore();
      g.strokeStyle = o.bad ? "#ff6a52" : "#ece5d0";
      g.lineWidth = 1.7;
      g.beginPath();
      g.arc(a, y, r, 0, 7);
      g.stroke();
    }
    if (o.sup)
      o.sup.forEach((v, i) => {
        const b = y + H / 2 + 4 + i * 6.5;
        const low = v <= 0.25;
        g.fillStyle = INK;
        g.fillRect(x - W / 2 - 1, b - 1, W + 2, 6);
        g.fillStyle = low ? "#ff6a52" : i ? "#a9c9c3" : "#ece5d0";
        for (let n = 0; n < 6; n++) if (v * 6 > n + 0.15) g.fillRect(x - W / 2 + (n * W) / 6 + 0.5, b, W / 6 - 1.4, 4);
      });
    if (o.warn) {
      const wx = x + W / 2 + 11;
      const wy = y + H / 2 + 6;
      g.fillStyle = "#ff6a52";
      g.beginPath();
      g.arc(wx, wy, 9.5, 0, 7);
      g.fill();
      stamp(g, o.warn, wx, wy, 14, INK, 2.8);
    }
    this.text(o.name, x, y - H / 2 - 9, 13.5 * Math.max(0.86, k), "#fff", { w: 700 });
    if (o.note) this.text(o.note, x, y + H / 2 + (o.sup ? 23 : 10), 12, "#e9dfc4");
    if (o.paper >= 0) {
      const a = x + W / 2 + 17;
      const b = y - H / 2 - 7;
      g.fillStyle = o.urgent ? "#ffd9a8" : "#ece5d0";
      g.strokeStyle = "#29261d";
      g.lineWidth = 1.5;
      g.beginPath();
      g.roundRect(a - 17, b - 12, 36, 23, 3);
      g.fill();
      g.stroke();
      g.fillStyle = o.urgent ? "#a8322a" : "#29261d";
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.arc(a - 8 + i * 9, b - Math.max(0, Math.sin(this.t * 4 - i * 0.8)) * 3, 2.7, 0, 7);
        g.fill();
      }
      if (!this.aim) this.hits.push({ x: a, y: b, r: 24, top: 6, f: () => this.onPaper(o.paper) });
    }
  }
  /** Ký hiệu quân sự: bầu dục là thiết giáp, gạch chéo là bộ binh. */
  private glyph(k: string, x: number, y: number, W: number, H: number, color: string): void {
    const { g } = this;
    g.strokeStyle = color;
    g.lineWidth = 2;
    if (k === "inf" || k === "mech") {
      g.beginPath();
      g.moveTo(x - W / 2, y - H / 2);
      g.lineTo(x + W / 2, y + H / 2);
      g.moveTo(x + W / 2, y - H / 2);
      g.lineTo(x - W / 2, y + H / 2);
      g.stroke();
    }
    if (k === "armor" || k === "mech") {
      g.beginPath();
      g.ellipse(x, y, W * 0.32, H * 0.27, 0, 0, 7);
      g.stroke();
    }
    if (k === "may" || k === "nhay" || k === "tau" || k === "ngam") stamp(g, k, x, y, H * 0.86, color, 2.2);
  }
  /** Trên biển: hạm đội ta, tàu địch đã thấy, vùng nghi có địch. */
  private seaMarks(L: Mark[], lift: number, near: boolean): void {
    const { g, w, cam } = this;
    const N = w.navy!;
    for (const v of N.zones) {
      if (v.side !== this.me && !this.reveal) continue;
      this.disc(v.x, v.z, v.r);
      g.fillStyle = "#ffd27a1c";
      g.strokeStyle = "#ffd27a";
      g.lineWidth = 1.8;
      g.setLineDash([7, 6]);
      g.fill();
      g.stroke();
      g.setLineDash([]);
      const q = this.s(v.x, v.z);
      if (this.on(q, 0)) this.text(v.src === "order" ? "đang bắn dò" : v.src === "lost" ? "vừa mất dấu" : "nghi có tàu ngầm", q.x, q.y, 12.5, "#ffe2a6");
    }
    for (const f of N.fleets) {
      if (f.dead || (f.side !== this.me && !this.reveal)) continue;
      const S = f.ships.map((i) => N.ships[i]).filter((s) => s.hp > 0);
      if (!S.length) continue;
      const mine = this.sel?.k === "fleet" && this.sel.id === f.id;
      const O = f.order;
      const e = O.ship >= 0 ? N.known[this.me].get(O.ship) : null;
      const to = e ?? O;
      if (O.act !== "guard" && (to.x - f.c.x) ** 2 + (to.z - f.c.z) ** 2 > 1600) this.bow(f.c, to, O.act === "attack" || O.act === "fire" ? "#8fc6ff" : "#dfe5df", mine ? 6 : 4.5);
      for (const s of S) {
        if (s.own && s.own.act !== "stop") this.bow(s, s.own, "#c9d8dc", 2.4, [7, 5]);
        const q = this.s(s.x, s.z);
        if (!this.on(q)) continue;
        // bóng tàu nhỏ đúng chỗ, đúng hướng: đội hình phải nhìn ra được ngay trên bàn
        const p = cam.screen(s.x + Math.sin(s.a) * s.H.L, 0, s.z + Math.cos(s.a) * s.H.L);
        const a = Math.atan2(p.y - q.y, p.x - q.x);
        const picked = this.pickShip === s.id && mine;
        if (!near) {
          const z = s.H.L > 20 ? 11 : 8;
          g.save();
          g.translate(q.x, q.y);
          g.rotate(a);
          g.beginPath();
          g.moveTo(z, 0);
          g.lineTo(z * 0.35, -3);
          g.lineTo(-z, -3);
          g.lineTo(-z, 3);
          g.lineTo(z * 0.35, 3);
          g.closePath();
          g.fillStyle = picked ? "#fff" : NATION[f.nation];
          g.strokeStyle = INK;
          g.lineWidth = 1.5;
          g.globalAlpha = s.under ? 0.65 : 1;
          g.fill();
          g.stroke();
          g.restore();
        } else {
          this.text(s.name, q.x, q.y + 26, 12, picked ? "#fff" : "#cfe0ea");
          if (picked) {
            this.disc(s.x, s.z, s.H.L * 1.1);
            g.strokeStyle = "#fff";
            g.lineWidth = 2;
            g.stroke();
          }
        }
        if (!this.aim) this.hits.push({ x: q.x, y: q.y, r: near ? 30 : 13, top: 2, f: () => ((this.pickShip = s.id), this.onSelect({ k: "fleet", id: f.id })) });
      }
      const q = this.s(f.c.x, f.c.z);
      if (!this.on(q)) continue;
      const hp = S.reduce((a, s) => a + s.hp, 0) / f.ships.reduce((a, i) => a + N.ships[i].hp0, 0);
      L.push({ key: `f${f.id}`, x: q.x, y: q.y - (lift || 34), ax: q.x, ay: q.y, w: 86, h: 52, top: 4, hit: () => ((this.pickShip = -1), this.onSelect({ k: "fleet", id: f.id })), draw: (x, y) => this.box(x, y, { name: f.name.replace("Hạm đội ", "HĐ"), color: NATION[f.nation], glyph: S.every((s) => s.H.dives) ? "ngam" : "tau", face: f.general, part: hp, sel: mine, paper: -1, small: near, note: "" }) });
    }
    for (const c of N.known[this.me].values()) {
      const s = N.ships[c.id];
      if (s.hp <= 0 || s.side === this.me) continue;
      const q = this.s(c.x, c.z);
      if (!this.on(q)) continue;
      const age = w.t - c.t;
      const sel = this.sel?.k === "hull" && this.sel.id === c.id;
      L.push({
        key: `h${c.id}`, x: q.x, y: q.y - (near ? 40 : 0), ax: q.x, ay: q.y, w: 42, h: 32, top: 3, hit: () => this.onSelect({ k: "hull", id: c.id }), draw: (x, y) => {
          g.globalAlpha = age < 4 ? 1 : 0.6;
          this.box(x, y, { name: "", color: age < 4 ? NATION[s.nation] : NATION_DIM[s.nation], glyph: s.H.dives ? "ngam" : "tau", part: c.hp / s.hp0, sel, paper: -1, small: true, note: near || sel ? s.H.short : "" });
          g.globalAlpha = 1;
        }
      });
    }
  }
  private foeMark(L: Mark[], s: Sighting, lift: number): void {
    const { g, w } = this;
    const age = w.t - s.t;
    const q = this.s(s.x, s.z);
    const D = w.divs[s.div];
    const nation = D?.nation ?? 1;
    const spread = w.recon.spread(s);
    if (spread > 4 && this.on(q, 140)) {
      // quạt: nó có thể đã đi tới đâu
      const a = s.v > 0.8 ? 0.75 : Math.PI;
      const R = Math.max(14, spread);
      g.beginPath();
      if (a < 3) g.moveTo(q.x, q.y);
      for (let i = 0; i <= 18; i++) {
        const b = s.a - a + (i / 18) * a * 2;
        const p = this.cam.screen(s.x + Math.sin(b) * R, 0, s.z + Math.cos(b) * R);
        i || a < 3 ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y);
      }
      g.closePath();
      g.fillStyle = `${NATION[nation]}${age > 90 ? "18" : "30"}`;
      g.fill();
      g.strokeStyle = `${NATION[nation]}80`;
      g.lineWidth = 1;
      g.setLineDash([5, 5]);
      g.stroke();
      g.setLineDash([]);
    }
    if (!this.on(q, 40)) return;
    const fresh = age < 5;
    const cars = (s.kinds.tank ?? 0) + (s.kinds.ifv ?? 0);
    const men = s.kinds.inf ?? 0;
    const near = this.cam.level === "near";
    L.push({
      key: `s${s.div}`, x: q.x, y: q.y - lift, ax: q.x, ay: q.y, w: 66, h: near ? 38 : 48, top: 3, hit: () => this.onSelect({ k: "foe", id: s.div }),
      draw: (x, y) => {
        const k = near ? 0.74 : this.small ? 0.86 : 1;
        const W = 44 * k;
        const H = 27 * k;
        g.globalAlpha = fresh ? 1 : age < 60 ? 0.82 : 0.58;
        if (this.sel?.k === "foe" && this.sel.id === s.div) {
          g.strokeStyle = "#fff";
          g.lineWidth = 3;
          g.strokeRect(x - W / 2 - 5, y - H / 2 - 5, W + 10, H + 10);
        }
        g.fillStyle = fresh ? NATION[nation] : NATION_DIM[nation];
        g.strokeStyle = fresh ? INK : "#f0d8d3";
        g.lineWidth = 2;
        if (!fresh) g.setLineDash([5, 3]);
        g.fillRect(x - W / 2, y - H / 2, W, H);
        g.strokeRect(x - W / 2, y - H / 2, W, H);
        g.setLineDash([]);
        this.glyph(cars && men > 3 ? "mech" : cars ? "armor" : men ? "inf" : "?", x, y, W, H, fresh ? INK : "#f3e4e0");
        this.text(SIZE_NAME[s.size], x, y + H / 2 + 10, 13 * Math.max(0.9, k), "#ffd9d2");
        if (!fresh) this.text(`${mmss(age)} trước`, x, y - H / 2 - 9, 11.5, "#e8d3cd");
        g.globalAlpha = 1;
      }
    });
  }
  private drawBubbles(L: Mark[]): void {
    const { g } = this;
    let n = 0;
    for (const b of this.bubbles) {
      const m = L.find((q) => q.key === `d${b.d}` || q.key === `k${b.d - 1000}` || q.key === `f${b.d - 2000}`);
      if (!m || ++n > 3) continue;
      const o = this.slide.get(m.key)!;
      const a = Math.min(1, b.t * 5, (5.5 - b.t) * 2);
      g.font = `600 13px ${FONT}`;
      const words = b.text.split(" ");
      const rows = [""];
      for (const v of words) g.measureText(`${rows[rows.length - 1]} ${v}`).width > 190 && rows.length < 3 ? rows.push(v) : (rows[rows.length - 1] += (rows[rows.length - 1] ? " " : "") + v);
      const W = Math.max(...rows.map((r) => g.measureText(r).width)) + 16;
      const H = rows.length * 16 + 8;
      const x = Math.max(4, Math.min(this.W - W - 4, m.ax + o.x - W / 2));
      const y = m.ay + o.y - 44 - H;
      if (y < 50) continue;
      g.globalAlpha = a;
      g.fillStyle = "#1c2427e8";
      g.strokeStyle = "#7d8a8a";
      g.lineWidth = 1;
      g.beginPath();
      g.roundRect(x, y, W, H, 4);
      g.fill();
      g.stroke();
      g.fillStyle = "#f1ede1";
      g.textAlign = "left";
      g.textBaseline = "middle";
      rows.forEach((r, i) => g.fillText(r, x + 8, y + 12 + i * 16));
      g.globalAlpha = 1;
    }
  }

  // ---------- trên cùng ----------
  private drawPaper(): void {
    const p = this.paper;
    if (!p) return;
    if (p.line && p.line.length > 1) {
      const a = p.line[0];
      const b = p.line[p.line.length - 1];
      if (p.sky) {
        this.disc(b[0], b[1], 10);
        this.g.strokeStyle = p.color ?? "#ece5d0";
        this.g.lineWidth = 3;
        this.g.stroke();
        this.arrow(this.flight(p.line), p.color ?? "#ece5d0", 5, [12, 7]);
      } else if (p.line.length > 2) this.arrow(p.line.map((q) => this.s(q[0], q[1], 2)), p.color ?? "#ece5d0", 5, [12, 7]);
      else this.bow({ x: a[0], z: a[1] }, { x: b[0], z: b[1] }, "#ece5d0", 6, [12, 7]);
    } else {
      this.disc(p.x, p.z, 24);
      this.g.strokeStyle = "#ece5d0";
      this.g.lineWidth = 3;
      this.g.setLineDash([9, 6]);
      this.g.stroke();
      this.g.setLineDash([]);
    }
  }
  private drawNukes(): void {
    const { g, w } = this;
    for (const b of w.nukes.burns) {
      this.disc(b.x, b.z, b.r1);
      g.fillStyle = "#ff7a2e22";
      g.fill();
    }
    for (const p of w.nukes.pending) {
      const ours = p.side === this.me;
      const c = ours ? "#7cc0ff" : "#ff5a45";
      const left = Math.max(0, p.at - w.t);
      const beat = 0.5 + 0.5 * Math.sin(this.t * (left < 15 ? 12 : 5));
      this.disc(p.x, p.z, p.r2);
      g.strokeStyle = `${c}aa`;
      g.lineWidth = 2;
      g.setLineDash([12, 8]);
      g.stroke();
      g.setLineDash([]);
      this.disc(p.x, p.z, p.r1);
      g.fillStyle = c + Math.round(28 + beat * 34).toString(16).padStart(2, "0");
      g.strokeStyle = c;
      g.lineWidth = 4;
      g.fill();
      g.stroke();
      const q = this.s(p.x, p.z);
      this.text(mmss(left), q.x, q.y, 34, "#fff", { w: 700 });
      this.text(ours ? "Nhiệt hạch của ta" : "Nhiệt hạch địch", q.x, q.y + 28, 15);
    }
  }
  private drawAlerts(dt: number): void {
    const { g } = this;
    for (const a of this.alerts) {
      a.t += dt;
      const q = this.s(a.x, a.z);
      if (!this.on(q)) continue;
      const r = 13 + Math.max(0, 1 - a.t * 1.6) * 16;
      const y = q.y - 40;
      g.globalAlpha = Math.min(1, (9 - a.t) * 0.8);
      g.fillStyle = a.kind === "bad" ? "#ff6a52" : "#f2c230";
      g.strokeStyle = "#241c00";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(q.x, y - r);
      g.lineTo(q.x + r, y + r * 0.8);
      g.lineTo(q.x - r, y + r * 0.8);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = "#241c00";
      g.font = `700 ${r * 1.2}px ${FONT}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("!", q.x, y + r * 0.2);
      g.globalAlpha = 1;
    }
    this.alerts = this.alerts.filter((a) => a.t < 9);
    if (this.focus) {
      const r = 16 + (Math.sin(this.t * 5) + 1) * 4;
      this.disc(this.focus.x, this.focus.z, r);
      g.strokeStyle = "#ffe08a";
      g.lineWidth = 3.5;
      g.stroke();
    }
  }
  /** Chuyện xảy ra ngoài khung nhìn: mũi tên ở mép màn hình, bấm vào thì bàn chạy tới đó. */
  private drawEdges(): void {
    const { g, w } = this;
    const edge = (x: number, z: number, color: string, mark: string, f: () => void, top = 5): void => {
      const q = this.s(x, z);
      if (this.on(q, -10)) return;
      const a = Math.atan2(q.y - this.H / 2, q.x - this.W / 2);
      const l = Math.min((this.W / 2 - (this.small ? 72 : 88)) / Math.max(1e-6, Math.abs(Math.cos(a))), (this.H / 2 - (this.small ? 58 : 76)) / Math.max(1e-6, Math.abs(Math.sin(a))));
      const px = this.W / 2 + Math.cos(a) * l;
      const py = this.H / 2 + Math.sin(a) * l;
      g.save();
      g.translate(px, py);
      g.fillStyle = color;
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(0, 0, 15, 0, 7);
      g.fill();
      g.stroke();
      g.rotate(a);
      g.beginPath();
      g.moveTo(26, 0);
      g.lineTo(16, -7);
      g.lineTo(16, 7);
      g.fill();
      g.restore();
      g.fillStyle = INK;
      g.font = `700 15px ${FONT}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(mark, px, py + 1);
      this.hits.push({ x: px, y: py, r: 24, top, f });
    };
    if (this.aim) return;
    for (const p of w.nukes.pending) edge(p.x, p.z, p.side === this.me ? "#7cc0ff" : "#ff5a45", String(Math.ceil(Math.max(0, p.at - w.t))), () => this.onAlert(p.x, p.z), 8);
    for (const a of this.alerts) if (a.t < 6) edge(a.x, a.z, a.kind === "bad" ? "#ff6a52" : "#f2c230", "!", () => this.onAlert(a.x, a.z));
    for (const d of w.divs) if (d.side === this.me && !d.dead && d.proposal) edge(d.c.x, d.c.z, d.proposal.urgent ? "#ffd9a8" : "#ece5d0", "…", () => this.onPaper(d.proposal?.id ?? -1), 6);
  }

  // ---------- đang ngắm ----------
  private drawAim(): void {
    const { g, aim } = this;
    if (aim?.spots) {
      const k = this.calm ? 0.5 : 0.5 + 0.5 * Math.sin(this.t * 4);
      const c = aim.color ?? "#ece5d0";
      for (const q of aim.spots()) {
        const p = this.s(q.x, q.z, 2);
        if (!this.on(p)) continue;
        g.beginPath();
        g.arc(p.x, p.y, 17 + k * 4, 0, 7);
        g.fillStyle = `${c}30`;
        g.fill();
        g.lineWidth = 2.5;
        g.strokeStyle = c;
        g.stroke();
      }
    }
    if (!aim?.prov) return;
    const at = this.hover ? this.cam.pick(this.hover.x, this.hover.y) : null;
    const now = at && this.w.map.inside(at.x, at.z) ? this.w.map.provAt(at.x, at.z) : 255;
    this.w.provs.forEach((P) => {
      if (!aim.prov!(P.id)) return;
      const hot = P.id === now;
      for (const L of this.lines[P.id]) {
        this.path(L, true);
        g.fillStyle = hot ? "#ece5d045" : "#ece5d012";
        g.strokeStyle = hot ? "#fff" : "#ece5d088";
        g.lineWidth = hot ? 3 : 1.5;
        g.fill();
        g.stroke();
      }
    });
  }
  private drawCursor(): void {
    const { g, aim } = this;
    if (!aim) return;
    if (aim.draw) {
      const c = aim.color ?? "#ece5d0";
      if (aim.goal) {
        this.disc(aim.goal.x, aim.goal.z, 10);
        g.lineWidth = 3;
        g.strokeStyle = c;
        g.stroke();
      }
      if (this.trail.length > 1) this.arrow(aim.sky ? this.flight(this.trail, false) : this.trail.map((q) => this.s(q[0], q[1], 2)), c, 5);
      if (this.hover) {
        g.beginPath();
        g.arc(this.hover.x, this.hover.y, 7, 0, 7);
        g.lineWidth = 2.5;
        g.strokeStyle = c;
        g.stroke();
      }
      if (!aim.label || !this.hover) return;
    }
    const h = this.hover ?? { x: this.W / 2, y: this.H / 2 };
    const at = this.cam.pick(h.x, h.y);
    if (!at || !this.w.map.inside(at.x, at.z)) return;
    const pr = this.w.map.provAt(at.x, at.z);
    const P: Province | undefined = this.w.provs[pr];
    const c = aim.color ?? "#ece5d0";
    let end = at;
    if (aim.prov && P && aim.prov(pr)) end = { x: P.x, z: P.z };
    if (aim.from && (!aim.prov || (P && aim.prov(pr)))) this.bow(aim.from, end, c, 5, [12, 7]);
    for (const r of [aim.r2, aim.r]) {
      if (!r || aim.draw) continue;
      this.disc(at.x, at.z, r);
      g.fillStyle = `${c}1c`;
      g.strokeStyle = c;
      g.lineWidth = 2;
      g.fill();
      g.stroke();
    }
    if (!aim.prov && !aim.draw) stamp(g, "hong", h.x, h.y, 14, c, 2.4);
    const t = aim.label?.(at.x, at.z, pr);
    if (!t) return;
    // chữ nằm trên một nền tối dưới con trỏ, để không lẫn với tên vùng
    g.font = `700 16px ${FONT}`;
    const W = g.measureText(t).width + 18;
    const x = Math.max(W / 2 + 6, Math.min(this.W - W / 2 - 6, h.x));
    const y = h.y + (h.y > this.H - 130 ? -46 : 40);
    g.fillStyle = "#141b1eec";
    g.beginPath();
    g.roundRect(x - W / 2, y - 14, W, 28, 3);
    g.fill();
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(t, x, y + 1);
  }
  /** Tỉnh gần con trỏ nhất trong số chọn được: cho ngón tay to bấm lệch vẫn trúng. */
  snapProv(px: number, py: number): number {
    const at = this.cam.pick(px, py);
    if (!at || !this.w.map.inside(at.x, at.z)) return -1;
    const p = this.w.map.provAt(at.x, at.z);
    return p === 255 ? -1 : p;
  }
}
