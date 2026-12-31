import { describe, expect, it } from "vitest";
import { battle } from "./run";

describe("Màn 10", () => {
  it("đánh theo cách đánh mẫu thì thắng", () => {
    const { out } = battle(10, 1, "play");
    expect(out?.win, out?.why).toBe(true);
    expect(out?.memory.dung).toBeDefined();
  }, 120000);
  it("ngồi im thì thua", () => {
    const { out } = battle(10, 1, "idle");
    expect(out?.win, out?.why).toBe(false);
  }, 120000);
});
