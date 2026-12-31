import { describe, expect, it } from "vitest";
import { battle } from "./run";

describe("Màn 9", () => {
  it("đánh theo cách đánh mẫu thì thắng", () => {
    const { out } = battle(9, 1, "play");
    expect(out?.win, out?.why).toBe(true);
    expect(out?.memory.ky).toBe(1);
  }, 120000);
  it("ngồi im thì thua", () => {
    const { out } = battle(9, 1, "idle");
    expect(out?.win, out?.why).toBe(false);
  }, 120000);
});
