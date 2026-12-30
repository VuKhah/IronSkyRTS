/** Chạy trọn một màn không giao diện, dùng cho kiểm thử: đánh theo cách đánh mẫu, hoặc ngồi im. */
import { Game } from "../../sim/game";
import type { Outcome } from "../../sim/script";
import { FIRST_GENERALS, MISSIONS } from "./index";
import type { Ctx } from "./kit";

export const ctxOf = (n: number, seed: number, memory: Ctx["memory"] = {}): Ctx => ({ memory, generals: [...FIRST_GENERALS, ...MISSIONS.slice(0, n - 1).flatMap((m) => m.unlock)], fails: 0, seed });

export function battle(n: number, seed: number, how: "play" | "idle", memory: Ctx["memory"] = {}, until = 2400): { game: Game; out: Outcome | null } {
  const m = MISSIONS[n - 1];
  const game = new Game(m.setup(ctxOf(n, seed, memory)));
  const { w } = game;
  while (!w.over && w.t < until) {
    if (how === "play") m.play!(w, (o) => game.submit(0, o));
    game.step();
    w.ev.length = 0;
  }
  return { game, out: w.script!.outcome };
}
