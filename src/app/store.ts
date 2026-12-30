/** LƯU: tiến trình chiến dịch, ván đang dở, cài đặt. Tất cả nằm ở localStorage của máy, không có tài khoản. */
import type { Entry } from "../sim/game";
import type { Ctx } from "../content/campaign/kit";
import { FIRST_GENERALS, MISSIONS } from "../content/campaign";
import type { Settings } from "../ui/desk";

/** Dấu vân tay của toàn bộ luật và dữ liệu, tính lúc build. Luật đổi thì sổ lệnh cũ chạy lại sẽ ra trận khác, nên phải biết mà báo. */
declare const __RULES__: string;
export const RULES = typeof __RULES__ === "undefined" ? "dev" : __RULES__;

export interface Progress {
  /** màn nào đã thắng, mấy sao */
  stars: Record<string, number>;
  memory: Record<string, number>;
  /** thua liền mấy lần */
  fails: Record<string, number>;
  /** đã xem cái kết nào */
  endings: string[];
}
export interface Saved {
  v: string;
  kind: "man" | "tu-do";
  id: string;
  title: string;
  seed: number;
  /** những gì cần để dựng lại đúng ván này */
  ctx: Ctx;
  opt?: unknown;
  log: Entry[];
  tick: number;
  at: number;
}
const KEY = { progress: "ironsky.chien-dich", saved: "ironsky.van-do", settings: "ironsky.cai-dat" };
const read = <T>(k: string, or: T): T => {
  try {
    const s = localStorage.getItem(k);
    return s ? { ...or, ...(JSON.parse(s) as T) } : or;
  } catch {
    return or;
  }
};
const write = (k: string, v: unknown): boolean => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
};

export const progress: Progress = read(KEY.progress, { stars: {}, memory: {}, fails: {}, endings: [] });
export const settings: Settings = read(KEY.settings, { sound: 0.8, music: 0.5, quality: "auto" as const, bubbles: true, shake: true });
export const keepProgress = (): boolean => write(KEY.progress, progress);
export const keepSettings = (): boolean => write(KEY.settings, settings);
export function clearProgress(): void {
  Object.assign(progress, { stars: {}, memory: {}, fails: {}, endings: [] });
  keepProgress();
  dropSaved();
}

export function saved(): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY.saved) ?? "null") as Saved | null;
    return s && typeof s.tick === "number" && Array.isArray(s.log) && s.id ? s : null;
  } catch {
    return null;
  }
}
export const keepSaved = (s: Saved): boolean => write(KEY.saved, s);
export const dropSaved = (): void => {
  try {
    localStorage.removeItem(KEY.saved);
  } catch {
    // máy không cho ghi thì cũng không có gì để xóa
  }
};

/** Màn kế tiếp phải đánh: màn đầu tiên chưa thắng. Đã xong hết thì là màn cuối. */
export const nextMission = (): number => {
  const i = MISSIONS.findIndex((m) => !(m.id in progress.stars));
  return i < 0 ? MISSIONS.length - 1 : i;
};
export const allDone = (): boolean => MISSIONS.every((m) => m.id in progress.stars);
/** Những gì màn này được biết về các màn trước. */
export function ctxFor(i: number, seed: number): Ctx {
  const m = MISSIONS[i];
  return { memory: { ...progress.memory }, generals: [...FIRST_GENERALS, ...MISSIONS.slice(0, i).flatMap((q) => q.unlock)], fails: progress.fails[m.id] ?? 0, seed };
}
