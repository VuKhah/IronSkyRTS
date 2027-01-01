import { describe, expect, it } from "vitest";
import { battle } from "./run";

describe("Màn 3", () => {
  it("đánh theo cách đánh mẫu thì thắng", () => {
    // màn này có phần may rủi (khoảng một trên mười ván thua), nên lấy hai trên ba
    const L = [1, 2, 3].map((seed) => battle(3, seed, "play").out);
    expect(L.filter((o) => o?.win).length, L.map((o) => o?.why).join(" | ")).toBeGreaterThanOrEqual(2);
  });
  it("ngồi im thì thua", () => {
    const { out } = battle(3, 1, "idle");
    expect(out?.win, out?.why).toBe(false);
  });
});
