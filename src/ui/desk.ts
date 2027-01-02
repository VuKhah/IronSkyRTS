/** Cầu nối giữa giao diện và ván đang chơi, cùng vài câu hỏi giao diện hay hỏi lõi. Chỉ đọc, không sửa lõi. */
import { ODDS } from "../content/generals";
import type { Game } from "../sim/game";
import { assess } from "../sim/general";
import type { Order } from "../sim/orders";
import type { Division, Proposal, Province, Side } from "../sim/types";
import type { World } from "../sim/world";
import type { Camera } from "../view/camera";
import type { Board } from "./board";
import { mmss } from "./dom";

export interface Settings {
  sound: number;
  music: number;
  quality: "auto" | "high" | "low";
  /** lời tướng nổi cạnh ký hiệu */
  bubbles: boolean;
  shake: boolean;
}
export interface Desk {
  readonly game: Game;
  readonly w: World;
  readonly me: Side;
  readonly cam: Camera;
  readonly board: Board;
  readonly set: Settings;
  readonly layer: { net: boolean; units: boolean; see: boolean };
  paused: boolean;
  speed: number;
  order(o: Order): void;
  pause(on: boolean): void;
  pace(n: number): void;
  toggle(l: "net" | "units" | "see"): void;
  turn(): void;
  menu(): void;
  sound(name: string): void;
}

export type Odds = Proposal["sure"];
/** Thế trận nếu sư đoàn này đánh vào vùng kia: cùng phép tính tướng dùng khi lập kế hoạch. */
export function odds(w: World, d: Division, P: Province): { sure: Odds; ratio: number; known: number } {
  const W = assess(w, d, { x: P.x, z: P.z, name: P.name, prov: P.id });
  const seen = W.known > 0 || w.recon.looked(d.side, P) > w.t - 90;
  const sure: Odds = P.owner < 0 && !W.known ? "Chắc" : !seen ? "Chưa rõ địch" : W.ratio >= ODDS.sure ? "Chắc" : W.ratio >= ODDS.even ? "Ngang ngửa" : "Liều";
  return { sure, ratio: W.ratio, known: W.known };
}
export const SURE_COLOR: Record<Odds, string> = { Chắc: "chac", "Ngang ngửa": "ngang", Liều: "lieu", "Chưa rõ địch": "mo" };
/** Tin cũ mới thế nào, nói bằng lời. */
export const freshness = (w: World, at: number): string => (at < 0 ? "Chưa có tin" : w.t - at < 15 ? "Tin mới" : `Tin ${mmss(w.t - at)} trước`);
export const placeOf = (w: World, x: number, z: number): string => {
  let best = "";
  let m = 1e9;
  for (const p of w.provs) {
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < m) {
      m = d;
      best = p.name;
    }
  }
  return best;
};
