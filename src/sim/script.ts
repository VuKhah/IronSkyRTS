/** KỊCH BẢN: khung cho mã của từng màn. Màn nào cũng chỉ là "tới lúc này", "khi điều này xảy ra", rồi làm gì đó. Chạy mỗi giây. */
import { QUESTION_TIME } from "../content/rules";
import type { Proposal, Side } from "./types";
import type { World } from "./world";

export interface Goal {
  id: string;
  text: string;
  main: boolean;
  state: "open" | "done" | "failed";
  /** đếm: đã được mấy trên mấy */
  n?: number;
  of?: number;
  /** hạn chót (giây trong ván) */
  until?: number;
  /** chỗ trên bàn cần nhìn */
  x?: number;
  z?: number;
  /** giữ được mấy giây trên mấy giây */
  hold?: number;
  need?: number;
}
export interface Question {
  id: string;
  who: string;
  title: string;
  text: string;
  options: { text: string; about: string }[];
  until: number;
  otherwise: number;
}
interface Rule {
  when: () => boolean;
  run: () => void;
  /** phải đúng liền mấy giây */
  need: number;
  n: number;
  every: number;
  next: number;
  done: boolean;
}
export interface Outcome {
  win: boolean;
  why: string;
  stars: number;
  /** việc xảy ra trong màn mà các màn sau nhớ */
  memory: Record<string, number>;
}

export class Script {
  readonly goals: Goal[] = [];
  question: Question | null = null;
  readonly picked: Record<string, number> = {};
  readonly memory: Record<string, number> = {};
  outcome: Outcome | null = null;
  /** biến riêng của màn */
  readonly v: Record<string, number> = {};
  private readonly rules: Rule[] = [];
  private winAt = -1;
  private loseAt = -1;
  private why = "";

  constructor(readonly w: World) {}

  // ---------- việc phải làm ----------
  goal(id: string, text: string, o: Partial<Goal> = {}): Goal {
    const g: Goal = { id, text, main: true, state: "open", ...o };
    this.goals.push(g);
    this.w.ev.push({ k: "goal", text, kind: "new", side: 0 });
    return g;
  }
  get(id: string): Goal {
    return this.goals.find((g) => g.id === id)!;
  }
  isOpen(id: string): boolean {
    return this.goals.some((g) => g.id === id && g.state === "open");
  }
  done(id: string): void {
    const g = this.get(id);
    if (!g || g.state !== "open") return;
    g.state = "done";
    this.w.ev.push({ k: "goal", text: g.text, kind: "done", side: 0, ok: g.main });
  }
  fail(id: string): void {
    const g = this.get(id);
    if (!g || g.state !== "open") return;
    g.state = "failed";
    this.w.ev.push({ k: "goal", text: g.text, kind: "failed", side: 0, ok: g.main });
  }

  // ---------- luật của màn ----------
  at(t: number, run: () => void): void {
    this.when(() => this.w.t >= t, run);
  }
  /** Lần đầu điều kiện đúng (liền `need` giây) thì chạy một lần. */
  when(when: () => boolean, run: () => void, need = 1): void {
    this.rules.push({ when, run, need, n: 0, every: 0, next: 0, done: false });
  }
  every(sec: number, run: () => void, from = 0): void {
    this.rules.push({ when: () => true, run, need: 1, n: 0, every: sec, next: from, done: false });
  }
  say(who: string, text: string, o: { x?: number; z?: number; pri?: number } = {}): void {
    this.w.ev.push({ k: "talk", who, text, x: o.x, z: o.z, pri: o.pri ?? 5, side: 0 });
  }
  /** Chỉ cho người mới: giao diện tự làm sáng đúng nút cần bấm, từng bước một. kind = "none" là thôi. */
  hint(kind: "attack" | "move" | "sign" | "tab" | "look" | "none", o: { id?: number; prov?: number; x?: number; z?: number } = {}): void {
    this.w.ev.push({ k: "hint", kind, id: o.id, n: o.prov, x: o.x, z: o.z, side: 0 });
  }
  /** Nhiều câu liền nhau, cách nhau vài giây. */
  talk(lines: [string, string][], gap = 5): void {
    const t0 = this.w.t;
    lines.forEach(([who, text], i) => (i ? this.at(t0 + i * gap, () => this.say(who, text)) : this.say(who, text)));
  }
  ask(q: Omit<Question, "until" | "otherwise"> & { time?: number; otherwise?: number }): void {
    this.question = { ...q, until: this.w.t + (q.time ?? QUESTION_TIME), otherwise: q.otherwise ?? q.options.length - 1 };
    this.w.ev.push({ k: "ask", text: q.title, side: 0 });
  }
  pick(id: string, n: number): string {
    if (!this.question || this.question.id !== id) return "Tờ này không còn hiệu lực.";
    this.picked[id] = n;
    this.question = null;
    return "";
  }
  /** Đặt sẵn một tờ trình của tướng (dùng cho dạy việc và cho biến cố). */
  propose(d: { proposal: Proposal | null; proposeAt?: number }, p: Omit<Proposal, "id" | "born" | "intelAt"> & { intelAt?: number }): void {
    d.proposal = { ...p, id: this.w.staff.nextId(), born: this.w.t, intelAt: p.intelAt ?? this.w.t };
    if (d.proposeAt !== undefined) d.proposeAt = this.w.t + 60;
    this.w.ev.push({ k: "proposal", id: d.proposal.id, side: 0, text: p.title, x: p.x, z: p.z });
  }

  // ---------- kết thúc ----------
  /** Việc chính và điều kiện thua xảy ra cùng giây thì tính là thắng. */
  win(why: string): void {
    if (this.winAt < 0 && !this.outcome) {
      this.winAt = this.w.t;
      this.why = why;
    }
  }
  lose(why: string): void {
    if (this.loseAt < 0 && this.winAt < 0 && !this.outcome) {
      this.loseAt = this.w.t;
      this.why = why;
    }
  }
  tick(): void {
    const { w } = this;
    if (this.outcome) return;
    if (this.question && w.t >= this.question.until) this.pick(this.question.id, this.question.otherwise);
    for (let i = 0; i < this.rules.length; i++) {
      const r = this.rules[i];
      if (r.done) continue;
      if (r.every) {
        if (w.t >= r.next) {
          r.next = w.t + r.every;
          r.run();
        }
        continue;
      }
      if (!r.when()) {
        r.n = 0;
        continue;
      }
      if (++r.n < r.need) continue;
      r.done = true;
      r.run();
    }
    // luật chung (giữ điểm, chiếm Tòa Tư Lệnh) đã phân thắng bại thì màn cũng kết theo
    if (w.over && this.winAt < 0 && this.loseAt < 0) {
      this.why = w.over.why;
      this.end(w.over.winner === 0);
    } else if (this.winAt >= 0 || this.loseAt >= 0) this.end(this.winAt >= 0);
  }
  private end(win: boolean): void {
    const { w } = this;
    if (win) for (const g of this.goals) if (g.main && g.state === "open") g.state = "done";
    const side = this.goals.filter((g) => !g.main);
    const stars = win ? 1 + side.filter((g) => g.state !== "failed" && (g.state === "done" || g.until === undefined)).length : 0;
    for (const g of side) if (win && g.state === "open") g.state = g.until === undefined ? "done" : "failed";
    this.outcome = { win, why: this.why, stars: Math.min(3, stars), memory: { ...this.memory } };
    w.over = { winner: win ? 0 : 1, why: this.why, at: w.t };
    w.ev.push({ k: "over", side: (win ? 0 : 1) as Side, text: this.why });
  }
}
