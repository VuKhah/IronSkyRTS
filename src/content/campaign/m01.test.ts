import { describe, expect, it } from "vitest";
import { battle } from "./run";

describe("Màn 1", () => {
  it("đánh theo cách đánh mẫu thì thắng", () => {
    const { out } = battle(1, 1, "play");
    expect(out?.win, out?.why).toBe(true);
  });
  it("ngồi im thì thua", () => {
    const { out } = battle(1, 1, "idle");
    expect(out?.win, out?.why).toBe(false);
  });
});
