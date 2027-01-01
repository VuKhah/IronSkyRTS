import { describe, expect, it } from "vitest";
import { battle } from "./run";

describe("Màn 12", () => {
  it("đánh theo cách đánh mẫu thì thắng", () => {
    const { out } = battle(12, 1, "play", { ky: 1, sor: 0, nhiet: 0 });
    expect(out?.win, out?.why).toBe(true);
    expect(out?.memory.ket).toBe(1);
  }, 300000);
  it("ngồi im thì thua", () => {
    const { out } = battle(12, 1, "idle");
    expect(out?.win, out?.why).toBe(false);
  }, 300000);
});
