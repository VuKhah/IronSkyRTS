/** Khung hải quân (đang dựng). */
import type { Division, Side } from "./types";
import type { World } from "./world";

export interface Ship {
  id: number;
  side: Side;
  x: number;
  z: number;
  a: number;
  hp: number;
}
export interface Fleet {
  id: number;
  side: Side;
  general: string;
  name: string;
  dead: boolean;
}
export class Navy {
  readonly ships: Ship[] = [];
  readonly fleets: Fleet[] = [];
  constructor(readonly w: World) {}
  tick(): void {}
  hitBy(_id: number, _dmg: number, _side: Side): void {}
  blast(_x: number, _z: number, _r: number, _dmg: number, _by: Side | -1): void {}
  order(_side: Side, _o: unknown): string {
    return "";
  }
  shipOrder(_side: Side, _o: unknown): string {
    return "";
  }
  canLand(_d: Division): boolean {
    return false;
  }
  whyNotLand(_side: Side, _d: number, _x: number, _z: number): string {
    return "Không có tàu đổ bộ.";
  }
  land(_side: Side, _d: number, _x: number, _z: number): string {
    return "";
  }
}
