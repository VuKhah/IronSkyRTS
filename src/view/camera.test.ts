/** CON TRỎ: điểm trên đất dưới con trỏ, chiếu ngược lên màn hình phải về đúng chỗ con trỏ. */
import { expect, it } from "vitest";
import { MISSIONS } from "../content/campaign";
import { ctxOf } from "../content/campaign/run";
import { Game } from "../sim/game";
import { Camera } from "./camera";

it("con trỏ chỉ đúng chỗ ở mọi màn, mọi mức phóng, cả hai góc nhìn, trên đất lẫn trên tầng bay", () => {
  for (const n of [1, 5, 9, 11]) {
    const { w } = new Game(MISSIONS[n - 1].setup(ctxOf(n, 1)));
    for (const up of [(x: number, z: number): number => w.map.ground(x, z), (x: number, z: number): number => w.air.height(x, z)])
      for (const span of [100, 260, 450, 900])
        for (const a of [0, 1] as const) {
          const c = new Camera(w.map.w, w.map.h, (x, z) => w.map.ground(x, z));
          c.resize(1707, 781);
          c.angle = a;
          c.jump(w.map.w / 2, w.map.h / 2, span);
          c.snap();
          for (let i = 0; i < 24; i++)
            for (let j = 0; j < 12; j++) {
              const px = i * 70 + 20;
              const py = j * 62 + 20;
              const q = c.pick(px, py, up);
              if (!q || !w.map.inside(q.x, q.z)) continue;
              const s = c.screen(q.x, up(q.x, q.z), q.z);
              const e = Math.hypot(s.x - px, s.y - py);
              if (e > 2) throw new Error(`màn ${n} span ${span} góc ${a}: lệch ${e.toFixed(1)}px ở ${px},${py}`);
            }
        }
  }
  expect(true).toBe(true);
}, 60000);
