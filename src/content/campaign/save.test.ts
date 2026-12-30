import { describe, expect, it } from "vitest";
import { Game } from "../../sim/game";
import { MISSIONS } from "./index";
import { battle, ctxOf } from "./run";

describe("Lưu ván", () => {
  it("chạy lại dãy lệnh thì ra đúng ván cũ", () => {
    const { game } = battle(2, 3, "play", {}, 150);
    const again = new Game(MISSIONS[1].setup(ctxOf(2, 3)));
    const run = again.replay(JSON.parse(JSON.stringify(game.log)), game.w.tick);
    while (!run.next().done);
    expect(again.w.tick).toBe(game.w.tick);
    expect(again.w.hashState()).toBe(game.w.hashState());
  });
});
