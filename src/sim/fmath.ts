/**
 * Toán học TẤT ĐỊNH cho lõi mô phỏng.
 *
 * Chuẩn JavaScript chỉ bảo đảm + - * / và Math.sqrt cho ra đúng từng bit trên mọi máy. Math.sin, Math.atan2, Math.hypot...
 * thì mỗi trình duyệt có thể lệch nhau ở chữ số cuối. Bản lưu của game là "hạt giống + dãy lệnh rồi chạy lại", nên lệch một
 * bit ở nhịp 100 là thành trận khác ở nhịp 5000. Vì vậy trong src/sim chỉ dùng phép cơ bản và các hàm dưới đây.
 */

export const PI = 3.141592653589793;
export const TAU = 6.283185307179586;
export const HALF_PI = 1.5707963267948966;

/** sin: thu góc về [-π/2, π/2] rồi dùng chuỗi Taylor, sai số khoảng 1e-8. */
export function dsin(x: number): number {
  const k = Math.floor(x / TAU + 0.5);
  let r = x - k * TAU;
  if (r > HALF_PI) r = PI - r;
  else if (r < -HALF_PI) r = -PI - r;
  const q = r * r;
  return r * (1 + q * (-0.16666666666666666 + q * (0.008333333333333333 + q * (-0.0001984126984126984 + q * (0.0000027557319223985893 + q * -2.505210838544172e-8)))));
}

export function dcos(x: number): number {
  return dsin(x + HALF_PI);
}

/** atan cho 0 ≤ t ≤ 1: tách ở tan(π/8) để chuỗi hội tụ nhanh, sai số khoảng 1e-7. */
function atan01(t: number): number {
  let base = 0;
  if (t > 0.4142135623730951) {
    base = 0.7853981633974483;
    t = (t - 1) / (t + 1);
  }
  const q = t * t;
  return base + t * (1 + q * (-0.3333333333333333 + q * (0.2 + q * (-0.14285714285714285 + q * (0.1111111111111111 + q * (-0.09090909090909091 + q * 0.07692307692307693))))));
}

export function datan2(y: number, x: number): number {
  const ax = x < 0 ? -x : x;
  const ay = y < 0 ? -y : y;
  if (ax < 1e-12 && ay < 1e-12) return 0;
  let r = ay > ax ? HALF_PI - atan01(ax / ay) : atan01(ay / ax);
  if (x < 0) r = PI - r;
  return y < 0 ? -r : r;
}

/** e^x: tách phần nguyên bằng nhân đôi, phần lẻ bằng chuỗi. Đủ chính xác cho hình dạng đồi và độ tắt dần. */
export function dexp(x: number): number {
  if (x < -40) return 0;
  if (x > 40) x = 40;
  const n = Math.floor(x);
  const f = x - n;
  let r = 1 + f * (1 + f * (0.5 + f * (0.16666666666666666 + f * (0.041666666666666664 + f * (0.008333333333333333 + f * 0.001388888888888889)))));
  let b = n < 0 ? 0.36787944117144233 : 2.718281828459045;
  for (let k = n < 0 ? -n : n; k > 0; k = Math.floor(k / 2)) {
    if (k % 2 === 1) r *= b;
    b *= b;
  }
  return r;
}

export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export const len = (x: number, z: number): number => Math.sqrt(x * x + z * z);

export interface P2 {
  x: number;
  z: number;
}
export const dist = (a: P2, b: P2): number => len(a.x - b.x, a.z - b.z);
export const dist2 = (a: P2, b: P2): number => (a.x - b.x) * (a.x - b.x) + (a.z - b.z) * (a.z - b.z);

/** Hướng nhìn từ a tới b. Góc 0 là +z, tăng dần về +x (giống hệ của phần vẽ). */
export const headingTo = (a: P2, b: P2): number => datan2(b.x - a.x, b.z - a.z);

/** Đưa góc về (-π, π]. */
export function wrap(a: number): number {
  while (a > PI) a -= TAU;
  while (a < -PI) a += TAU;
  return a;
}

export function centerOf(list: readonly P2[]): P2 {
  let x = 0;
  let z = 0;
  for (const p of list) {
    x += p.x;
    z += p.z;
  }
  const n = list.length || 1;
  return { x: x / n, z: z / n };
}

/** Khoảng cách từ điểm tới đoạn thẳng. */
export function segDist(x: number, z: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax;
  const dz = bz - az;
  const l = dx * dx + dz * dz || 1;
  const u = clamp(((x - ax) * dx + (z - az) * dz) / l, 0, 1);
  return len(x - ax - dx * u, z - az - dz * u);
}

/** Bộ sinh số ngẫu nhiên có hạt giống (mulberry32). */
export class Rng {
  s: number;
  constructor(seed: number) {
    this.s = seed | 0;
  }
  next(): number {
    let t = (this.s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number): number {
    return a + this.next() * (b - a);
  }
  int(n: number): number {
    return Math.floor(this.next() * n);
  }
  pick<T>(list: readonly T[]): T {
    return list[this.int(list.length)];
  }
}

/** Nhiễu mượt theo tọa độ, không giữ trạng thái: cùng (x, z, seed) luôn ra cùng số trong [-1, 1]. */
export function noise(x: number, z: number, seed: number): number {
  const i = Math.floor(x);
  const j = Math.floor(z);
  const u = x - i;
  const v = z - j;
  const h = (a: number, b: number): number => {
    let n = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(seed, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1;
  };
  const s = u * u * (3 - 2 * u);
  const t = v * v * (3 - 2 * v);
  const a = h(i, j) + (h(i + 1, j) - h(i, j)) * s;
  const b = h(i, j + 1) + (h(i + 1, j + 1) - h(i, j + 1)) * s;
  return a + (b - a) * t;
}
