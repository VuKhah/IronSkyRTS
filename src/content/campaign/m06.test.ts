import { describe, expect, it } from "vitest";
import { battle } from "./run";

describe("Màn 6", () => {
  it("đánh theo cách đánh mẫu thì thắng", () => {
    const { out } = battle(6, 1, "play");
    expect(out?.win, out?.why).toBe(true);
  });
  it("ngồi im thì thua", () => {
    const { out } = battle(6, 1, "idle");
    expect(out?.win, out?.why).toBe(false);
  });
});
