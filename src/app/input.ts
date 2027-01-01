/** Chuột và ngón tay trên bàn chiến lược: kéo bàn, phóng, bấm chọn, kéo mũi tên từ một sư đoàn. */
import type { Battle } from "./battle";

interface Finger {
  x: number;
  y: number;
  x0: number;
  y0: number;
  button: number;
  moved: boolean;
}
export function listen(b: Battle): () => void {
  const e = b.board.cv;
  const F = new Map<number, Finger>();
  let grab = -1;
  let drawing = false;
  let hold = 0;
  let held = false;
  let gap = 0;
  const stopHold = (): void => {
    clearTimeout(hold);
    hold = 0;
  };
  /** đang vẽ đường bay bằng ngón này */
  let pen = false;
  /** không đoàn đang được kéo đường bay ra từ ký hiệu của nó */
  let wing = -1;
  /** Xe Tên lửa Quỹ đạo đang được kéo mũi tên ra từ ký hiệu của nó */
  let rig = -1;
  const ink = (x: number, y: number): void => {
    const p = b.board.aim?.sky ? b.cam.pick(x, y, (a, c) => b.w.air.height(a, c)) : b.cam.pick(x, y);
    const T = b.board.trail;
    const l = T[T.length - 1];
    if (p && (!l || Math.hypot(p.x - l[0], p.z - l[1]) > 6)) T.push([p.x, p.z]);
  };
  const endDraw = (): void => {
    pen = false;
    b.board.trail = [];
    if (drawing) b.board.aim = null;
    drawing = false;
    wing = -1;
    grab = -1;
    rig = -1;
  };
  const at = (ev: MouseEvent): [number, number] => [ev.clientX, ev.clientY];

  const down = (ev: PointerEvent): void => {
    const [x, y] = at(ev);
    e.setPointerCapture(ev.pointerId);
    F.set(ev.pointerId, { x, y, x0: x, y0: y, button: ev.button, moved: false });
    b.board.hover = ev.pointerType === "mouse" ? { x, y } : b.board.hover;
    stopHold();
    held = false;
    if (F.size === 2) {
      endDraw();
      const [p, q] = [...F.values()];
      gap = Math.hypot(p.x - q.x, p.y - q.y);
      p.moved = q.moved = true;
      return;
    }
    if (F.size === 1 && ev.button === 0 && b.board.aim?.draw) {
      pen = true;
      b.board.trail = [];
      ink(x, y);
      return;
    }
    wing = F.size === 1 && ev.button === 0 && (!b.board.aim || b.board.aim.air) && !b.hud.busy && !b.ended ? b.board.grabWing(x, y) : -1;
    rig = wing < 0 && F.size === 1 && ev.button === 0 && !b.board.aim && !b.hud.busy && !b.ended ? b.board.grabRig(x, y) : -1;
    if (wing < 0 && rig < 0 && F.size === 1 && ev.button === 0 && !b.board.aim && !b.hud.busy && !b.ended) grab = b.board.grab(x, y);
    // chạm giữ thay cho chuột phải
    if (ev.pointerType !== "mouse" && F.size === 1 && grab < 0 && wing < 0 && rig < 0)
      hold = window.setTimeout(() => {
        const f = F.get(ev.pointerId);
        if (!f || f.moved || F.size > 1) return;
        held = true;
        b.quick(f.x, f.y);
      }, 480);
  };
  const move = (ev: PointerEvent): void => {
    const [x, y] = at(ev);
    const f = F.get(ev.pointerId);
    if (ev.pointerType === "mouse" || b.board.aim) b.board.hover = { x, y };
    if (!f) {
      b.root.classList.toggle("tro", !b.board.aim && b.board.over(x, y));
      return;
    }
    if (F.size >= 2) {
      const L = [...F.values()].slice(0, 2);
      const mx = (L[0].x + L[1].x) / 2;
      const my = (L[0].y + L[1].y) / 2;
      f.x = x;
      f.y = y;
      const nx = (L[0].x + L[1].x) / 2;
      const ny = (L[0].y + L[1].y) / 2;
      const g = Math.hypot(L[0].x - L[1].x, L[0].y - L[1].y);
      b.cam.pan(nx - mx, ny - my);
      if (gap > 20 && g > 20) b.cam.zoom(gap / g, nx, ny);
      gap = g;
      return;
    }
    const slop = ev.pointerType === "mouse" ? 5 : 11;
    if (!f.moved && Math.hypot(x - f.x0, y - f.y0) > slop) {
      f.moved = true;
      stopHold();
      f.x = x;
      f.y = y;
      if (wing >= 0) {
        pen = drawing = true;
        b.board.aim = b.hud.drawFlight(wing);
        const R = b.w.air.runway(b.w.air.wings[wing]);
        b.board.trail = [[R.x, R.z]];
      } else if (rig >= 0) {
        drawing = true;
        b.board.aim = b.hud.drawRig(rig);
        b.board.hover = { x, y };
      } else if (grab >= 0) {
        drawing = true;
        const d = b.w.divs[grab];
        b.board.aim = b.hud.drawAim(d);
        b.board.hover = { x, y };
      }
    }
    if (!f.moved || held) return;
    if (pen) {
      b.board.hover = { x, y };
      // ký hiệu nằm lệch khỏi đường băng: nét chỉ bắt đầu khi đã kéo ra khỏi ký hiệu
      if (wing >= 0 && b.board.trail.length < 2 && Math.hypot(x - f.x0, y - f.y0) < 44) return;
      // chuột quét nhanh thì trình duyệt gộp nhiều điểm vào một lần báo: lấy lại đủ để nét không bị gãy
      for (const q of ev.getCoalescedEvents?.() ?? []) ink(q.clientX, q.clientY);
      ink(x, y);
    }
    else if (drawing) b.board.hover = { x, y };
    else {
      b.cam.pan(x - f.x, y - f.y);
      b.root.classList.add("keo");
    }
    f.x = x;
    f.y = y;
  };
  const up = (ev: PointerEvent): void => {
    const f = F.get(ev.pointerId);
    F.delete(ev.pointerId);
    stopHold();
    b.root.classList.remove("keo");
    if (!f) return;
    const [x, y] = at(ev);
    if (pen) {
      const T = b.board.trail;
      const draw = b.board.aim?.draw;
      endDraw();
      if (ev.type === "pointerup" && f.moved) draw?.(T, x, y);
      else if (ev.type === "pointerup") b.tap(x, y);
      return;
    }
    if (drawing) {
      const d = b.w.divs[grab];
      const q = rig;
      endDraw();
      if (q >= 0) {
        if (ev.type === "pointerup") b.hud.dropRig(q, x, y);
        return;
      }
      if (ev.type === "pointerup" && d && !d.dead) b.send(d, x, y);
      return;
    }
    grab = wing = rig = -1;
    if (ev.type !== "pointerup" || f.moved || held) return;
    if (f.button === 2) b.quick(x, y);
    else b.tap(x, y);
    if (ev.pointerType !== "mouse" && !b.board.aim) b.board.hover = null;
  };
  const wheel = (ev: WheelEvent): void => {
    ev.preventDefault();
    const k = ev.deltaMode === 1 ? 26 : 1;
    b.cam.zoom(Math.exp(Math.max(-130, Math.min(130, ev.deltaY * k)) * 0.0021), ev.clientX, ev.clientY);
  };
  const leave = (): void => {
    if (!F.size && !b.board.aim) b.board.hover = null;
  };
  const no = (ev: Event): void => ev.preventDefault();
  const L: [string, EventListener, AddEventListenerOptions?][] = [
    ["pointerdown", down as EventListener],
    ["pointermove", move as EventListener],
    ["pointerup", up as EventListener],
    ["pointercancel", up as EventListener],
    ["pointerleave", leave],
    ["wheel", wheel as EventListener, { passive: false }],
    ["contextmenu", no]
  ];
  for (const [k, f, o] of L) e.addEventListener(k, f, o);
  b.root.addEventListener("contextmenu", no);
  return () => {
    stopHold();
    for (const [k, f] of L) e.removeEventListener(k, f);
    b.root.removeEventListener("contextmenu", no);
  };
}
