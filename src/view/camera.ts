/** MÁY QUAY: nhìn chéo từ trên xuống, góc nghiêng không đổi, hai hướng nhìn A và B, phóng to thu nhỏ quanh chỗ con trỏ. */
import * as THREE from "three";

export const TILT = 0.87;
const FOV = 24;
/** cao hơn mọi ngọn núi và mọi tầng bay, sâu hơn mọi đáy biển */
const TOP = 160;
export type ZoomLevel = "near" | "main" | "far";

export class Camera {
  readonly cam = new THREE.PerspectiveCamera(FOV, 1, 10, 6000);
  readonly at = new THREE.Vector3(100, 0, 100);
  /** bề ngang thấy được ở giữa màn hình, tính bằng đơn vị */
  span = 340;
  private spanTo = 340;
  private readonly atTo = new THREE.Vector3(100, 0, 100);
  angle: 0 | 1 = 0;
  yaw = 0;
  w = 1;
  h = 1;
  /** bảng che phần dưới màn hình: cho nhìn lùi xuống thêm chừng này đơn vị */
  low = 0;
  /** bảng che phần bên trái màn hình (điện thoại) */
  left = 0;
  /** rung khi có nổ lớn gần chỗ nhìn */
  shake = 0;
  private glide = 0;
  constructor(
    private readonly mw: number,
    private readonly mh: number,
    private readonly ground: (x: number, z: number) => number
  ) {}
  get min(): number {
    return 80;
  }
  /** xa nhất: thấy trọn bản đồ */
  get max(): number {
    const a = this.w / this.h;
    return Math.max(this.mw * 1.06, this.mh * Math.sin(TILT) * 1.12 * a);
  }
  /** từ mức này trở ra là bản đồ giấy */
  get paperFrom(): number {
    return Math.min(620, this.max * 0.78);
  }
  get paper(): number {
    const a = this.paperFrom;
    return Math.max(0, Math.min(1, (this.span - a) / (a * 0.12)));
  }
  get level(): ZoomLevel {
    return this.span < 190 ? "near" : this.span < this.paperFrom * 1.06 ? "main" : "far";
  }
  resize(w: number, h: number): void {
    this.w = w;
    this.h = h;
    this.cam.aspect = w / h;
    this.spanTo = Math.min(this.spanTo, this.max);
  }
  private clampAt(): void {
    const s = this.spanTo;
    // gần thì giữ mép bản đồ ở ngoài màn hình, xa thì nới ra để xem được cả góc bàn
    const far = Math.min(1, s / this.max);
    const mx = Math.min(this.mw / 2, s * (0.47 - 0.17 * far));
    const mz = Math.min(this.mh / 2, (s / this.cam.aspect / Math.sin(TILT)) * (0.44 - 0.1 * far));
    this.atTo.x = Math.max(mx - this.left, Math.min(this.mw - mx, this.atTo.x));
    this.atTo.z = Math.max(mz, Math.min(this.mh - mz + this.low, this.atTo.z));
  }
  /** Kéo bản đồ theo tay: (dx, dy) tính bằng điểm ảnh. */
  pan(dx: number, dy: number, soft = false): void {
    const k = this.span / this.w;
    const X = -dx * k;
    const Z = (-dy * k) / Math.sin(TILT);
    const c = Math.cos(this.yaw);
    const s = Math.sin(this.yaw);
    this.atTo.x += X * c + Z * s;
    this.atTo.z += -X * s + Z * c;
    this.clampAt();
    if (!soft) this.at.copy(this.atTo);
    this.glide = 0;
  }
  zoom(f: number, px = this.w / 2, py = this.h / 2): void {
    const a = this.pick(px, py);
    const old = this.spanTo;
    this.spanTo = Math.max(this.min, Math.min(this.max, this.spanTo * f));
    const k = 1 - this.spanTo / old;
    if (a && f < 1) {
      this.atTo.x += (a.x - this.atTo.x) * k;
      this.atTo.z += (a.z - this.atTo.z) * k;
    }
    this.clampAt();
    this.glide = 0;
  }
  setSpan(s: number): void {
    this.spanTo = Math.max(this.min, Math.min(this.max, s));
    this.clampAt();
  }
  jump(x: number, z: number, span?: number): void {
    if (span) this.spanTo = Math.max(this.min, Math.min(this.max, span));
    this.atTo.set(x, 0, z);
    this.clampAt();
    this.glide = 1;
  }
  /** Chỗ đang nhìn, để sau này quay lại. */
  view(): { x: number; z: number; span: number; angle: 0 | 1 } {
    return { x: this.atTo.x, z: this.atTo.z, span: this.spanTo, angle: this.angle };
  }
  snap(): void {
    this.at.copy(this.atTo);
    this.span = this.spanTo;
    this.yaw = this.angle * (Math.PI / 3);
    this.place();
  }
  setAngle(a: 0 | 1): void {
    this.angle = a;
  }
  update(dt: number): void {
    const k = 1 - Math.exp(-dt * (this.glide ? 5 : 14));
    this.at.lerp(this.atTo, k);
    this.span += (this.spanTo - this.span) * (1 - Math.exp(-dt * 11));
    this.yaw += (this.angle * (Math.PI / 3) - this.yaw) * (1 - Math.exp(-dt * 7));
    this.shake *= Math.exp(-dt * 5);
    this.place();
  }
  private place(): void {
    const D = this.span / 2 / Math.tan((FOV * Math.PI) / 360) / this.cam.aspect;
    const e = TILT;
    const y = this.ground(this.at.x, this.at.z);
    const q = this.shake > 0.01 ? this.shake * Math.min(1, this.span / 200) : 0;
    const jx = q * Math.sin(performance.now() * 0.071);
    const jz = q * Math.sin(performance.now() * 0.093);
    this.cam.position.set(this.at.x + Math.sin(this.yaw) * Math.cos(e) * D + jx, y + Math.sin(e) * D, this.at.z + Math.cos(this.yaw) * Math.cos(e) * D + jz);
    this.cam.near = Math.max(4, D * 0.3);
    this.cam.far = D * 2.6 + 400;
    this.cam.updateProjectionMatrix();
    this.cam.lookAt(this.at.x + jx, y, this.at.z + jz);
    this.cam.updateMatrixWorld();
  }
  private readonly ray = new THREE.Raycaster();
  private readonly v = new THREE.Vector3();
  /**
   * Điểm đầu tiên tia nhìn qua con trỏ chạm phải: mặt đất, hoặc mặt `up` nếu đưa vào (tầng máy bay bay).
   * Đi dọc tia từng bước rồi chia đôi; đoán dần độ cao thì trật ở sườn dốc.
   */
  pick(px: number, py: number, up = this.ground): { x: number; z: number } | null {
    this.ray.setFromCamera(new THREE.Vector2((px / this.w) * 2 - 1, 1 - (py / this.h) * 2), this.cam);
    const { origin: o, direction: d } = this.ray.ray;
    if (d.y > -0.05) return null;
    const over = (t: number): number => o.y + d.y * t - up(o.x + d.x * t, o.z + d.z * t);
    let a = (TOP - o.y) / d.y;
    const end = (-TOP - o.y) / d.y;
    let b = a;
    while (b < end && over(b) > 0) {
      a = b;
      b += 1.5;
    }
    for (let i = 0; i < 12; i++) {
      const m = (a + b) / 2;
      if (over(m) > 0) a = m;
      else b = m;
    }
    return { x: o.x + d.x * b, z: o.z + d.z * b };
  }
  /** Điểm trên màn hình của một chỗ trên đất. */
  screen(x: number, y: number, z: number): { x: number; y: number } {
    const v = this.v.set(x, y, z).project(this.cam);
    return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h };
  }
  /** Điểm ảnh trên một đơn vị ở giữa màn hình. */
  get px(): number {
    return this.w / this.span;
  }
}
