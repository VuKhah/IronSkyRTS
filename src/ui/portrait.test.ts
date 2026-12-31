import { expect, it } from "vitest";
import { GENERALS } from "../content/generals";
import { PEOPLE } from "../content/people";
import { bust, FACES, hasFace, portrait } from "./portrait";

it("mọi tướng và nhân vật đều có đủ ảnh mặt và ảnh bán thân", () => {
  for (const id of [...Object.keys(GENERALS), ...Object.keys(PEOPLE)]) expect(hasFace(id), id).toBe(true);
  for (const id of FACES) {
    expect(portrait(id), id).toMatch(/-mat/);
    expect(bust(id), id).not.toContain('src=""');
  }
});
