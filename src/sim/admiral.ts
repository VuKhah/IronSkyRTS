/** ĐÔ ĐỐC: nghĩ cho cả hạm đội mỗi giây một lần. Đi thành đội hình, dàn hàng quay mạn, đánh gọng kìm bằng ngư lôi, rút khi yếu; tàu ngầm thì rình. */
import { TORP } from "../content/weapons";
import { clamp, dcos, dist, dsin, headingTo, type P2, wrap } from "./fmath";
import type { Contact, Fleet, Navy, Ship } from "./naval";
import type { Side } from "./types";

const at = (p: P2, a: number, r: number): P2 => ({ x: p.x + dsin(a) * r, z: p.z + dcos(a) * r });
const might = (L: readonly Ship[]): number => L.reduce((s, q) => s + (q.H.meek ? 0 : q.H.worth * (0.35 + (0.65 * q.hp) / q.hp0)), 0);
const mightC = (n: Navy, L: readonly Contact[]): number => L.reduce((s, c) => s + (n.ships[c.id].H.meek ? 1 : n.ships[c.id].H.worth * (0.35 + (0.65 * c.hp) / n.ships[c.id].hp0)), 0);

/** Đi đường thì né tầm pháo bờ đã biết. */
function dread(n: Navy, f: Side): ((x: number, z: number) => number) | undefined {
  const L = n.w.structs.filter((s) => s.kind === "coast" && s.side === 1 - f && s.hp > 0 && s.seen[f] >= 0 && !n.w.peace.has(s.nation));
  if (!L.length) return undefined;
  return (x, z) => (L.some((s) => (s.x - x) * (s.x - x) + (s.z - z) * (s.z - z) < 188 * 188) ? 1.6 : 0);
}

export function thinkFleet(n: Navy, f: Fleet): void {
  const { w } = n;
  const S = n.team(f);
  if (!S.length) {
    f.dead = true;
    return;
  }
  const O = f.order;
  // hộ tống một tàu của ta: điểm giữ đi theo nó
  if (O.act === "guard" && O.ship >= 0 && n.ships[O.ship].side === f.side) {
    const e = n.ships[O.ship];
    if (e.hp > 0 && !e.gone) {
      const q = n.sea.snap(e.x + dsin(e.a) * 48, e.z + dcos(e.a) * 48, 10) ?? e;
      O.x = q.x;
      O.z = q.z;
    } else O.ship = -1;
  }
  const top = S.filter((s) => !s.H.dives);
  const flag = n.ships[f.flag]?.hp > 0 ? n.ships[f.flag] : S[0];
  f.flag = flag.id;
  const c = top.length ? top : S;
  f.c = { x: c.reduce((a, s) => a + s.x, 0) / c.length, z: c.reduce((a, s) => a + s.z, 0) / c.length };
  chaseSubs(n, f, top);
  if (!top.length) {
    f.doing = S.some((s) => s.mood === "lurk") ? "Nằm im, rình" : S.some((s) => s.mood === "load") ? "Về nhận ngư lôi" : "Đi ngầm";
    return;
  }
  const T = top.filter((s) => !single(n, s));
  if (!T.length) return;
  const E = pickFoe(n, f);
  if (E && O.act !== "port" && O.act !== "netAir" && O.act !== "fire") {
    fight(n, f, T, E);
    return;
  }
  if (f.plan) f.plan = null;
  if (O.act === "netAir") {
    f.doing = "Đứng yên, giăng lưới phòng không";
    T.forEach((s, i) => station(n, s, O, i, 0.8));
    return;
  }
  if (O.act === "fire") {
    const R = Math.min(...T.map((s) => s.H.range || 999).filter((r) => r < 999), 300) * 0.86;
    f.doing = "Bắn vào vùng đã chỉ";
    if (dist(f.c, O) > R) {
      march(n, f, T, O.x, O.z, 1);
      return;
    }
    for (const s of T) n.halt(s);
    if (w.t - O.t > 70) f.order = { ...O, act: "guard", x: f.c.x, z: f.c.z, t: w.t };
    return;
  }
  const d = dist(flag, O);
  if (d > 26) {
    f.doing = O.act === "port" ? "Về cảng" : O.act === "attack" || O.act === "hunt" ? "Đi tìm địch" : "Đang di chuyển";
    march(n, f, T, O.x, O.z, 1);
    return;
  }
  if (O.act === "go") f.order = { ...O, act: "guard", t: w.t };
  if (O.act === "hunt" || O.act === "attack") {
    // tới nơi mà chưa thấy ai: rà vùng nghi vấn, rồi rà quanh
    const z = n.zones.filter((v) => v.side === f.side && dist(v, O) < 260).sort((a, b) => dist(a, flag) - dist(b, flag) || a.id - b.id)[0];
    const k = Math.floor(w.t / 26);
    const q = z ?? n.sea.snap(O.x + dsin(k * 2.4) * 95, O.z + dcos(k * 2.4) * 95, 12);
    f.doing = z ? "Rà vùng nghi vấn" : "Lùng quanh đây";
    if (q) {
      const g = { ...f.order };
      march(n, f, T, q.x, q.z, 0.8);
      f.order = g;
    }
    return;
  }
  f.doing = O.act === "port" ? "Sửa chữa ở cảng" : "Giữ vùng nước";
  T.forEach((s, i) => station(n, s, O, i, 1));
}

/** Tàu nhận lệnh riêng của Tư lệnh. true: đô đốc không đụng vào. */
function single(n: Navy, s: Ship): boolean {
  const { w } = n;
  const o = s.own;
  if (!o) return false;
  if (w.t > o.until) {
    s.own = null;
    return false;
  }
  if (o.act === "stop") n.halt(s);
  else if (o.act === "go" || o.act === "port") dist(s, o) > 10 ? n.steer(s, o.x, o.z) : n.halt(s);
  else if (o.act === "fire") dist(s, o) > (s.H.range || 200) * 0.9 ? n.steer(s, o.x, o.z) : n.halt(s);
  else {
    const e = n.ships[o.ship];
    const c = n.known[s.side].get(o.ship);
    if (!e || e.hp <= 0 || !c) {
      s.own = null;
      return false;
    }
    const p = ring(n, s, c, headingTo(c, s) + 0.35, s.H.keep);
    n.steer(s, p.x, p.z, { pass: true, thr: 0.9, broad: 22, foe: e.id });
    if (s.torps && !s.torpAt && w.t > s.tubeAt && dist(s, c) < TORP.run * 0.6) s.torpAt = { id: e.id, x: c.x, z: c.z, until: w.t + 8 };
  }
  return true;
}
function station(n: Navy, s: Ship, p: P2, i: number, k: number): void {
  const a = i * 2.399;
  const r = i ? (28 + Math.sqrt(i) * 24) * k : 0;
  const q = n.sea.snap(p.x + dsin(a) * r, p.z + dcos(a) * r, s.H.B + 7) ?? p;
  if (dist(s, q) > 13) n.steer(s, q.x, q.z, { thr: 0.8 });
  else n.halt(s);
}
/** Cả đội đi: tàu chỉ huy dẫn đường, chờ chiếc chậm; chỗ hẹp thì tự nối thành hàng dọc. */
function march(n: Navy, f: Fleet, T: Ship[], x: number, z: number, thr: number): void {
  const flag = T.find((s) => s.id === f.flag) ?? T[0];
  const slow = Math.min(...T.map((s) => s.H.speed * s.engine));
  const lag = Math.max(...T.map((s) => dist(s, flag)));
  const D = dread(n, f.side);
  n.steer(flag, x, z, { thr: thr * clamp(slow / (flag.H.speed * flag.engine), 0.3, 1) * (lag > 150 ? 0.45 : T.length > 1 ? 0.9 : 1), dread: D });
  let i = 1;
  let ahead: Ship = flag;
  for (const s of T) {
    if (s === flag) continue;
    const o = n.slot(i++);
    const lead = Math.max(0, flag.v) * 4;
    const fx = dsin(flag.a);
    const fz = dcos(flag.a);
    let p: P2 = { x: flag.x + fx * (o.z + lead) + fz * o.x, z: flag.z + fz * (o.z + lead) - fx * o.x };
    if (!n.sea.ok(p.x, p.z, s.H.B + 9) || !n.wet(flag, p)) p = at(ahead, ahead.a + 3.14159, ahead.H.L + s.H.L + 12);
    const d = dist(s, p);
    if (!n.sea.ok(p.x, p.z, s.H.B + 5)) dist(s, ahead) > ahead.H.L + s.H.L + 18 ? n.steer(s, ahead.x, ahead.z, { thr: 0.9, pass: true }) : n.halt(s);
    else n.steer(s, p.x, p.z, { thr: clamp((Math.max(0, flag.v) / s.H.speed) * 1.05 + (d - 8) * 0.012, 0.25, 1), pass: Math.abs(flag.v) > 2 });
    ahead = s;
  }
}

/** Kẻ địch đáng đánh nhất, trong phạm vi lệnh cho phép. */
function pickFoe(n: Navy, f: Fleet): Contact | null {
  const O = f.order;
  const own = O.act === "guard" ? 250 : O.act === "go" ? 135 : 340;
  let b: Contact | null = null;
  let m = -1e9;
  for (const c of n.foes(f.side, 14)) {
    const e = n.ships[c.id];
    const d = dist(c, f.c);
    if (c.id !== O.ship && d > own && dist(c, O) > own) continue;
    const p = (c.id === O.ship ? 300 : 0) + (1 - c.hp / e.hp0) * 60 + (e.H.meek ? 25 : 0) - d * 0.5 + (f.plan?.foe === c.id ? 30 : 0);
    if (p > m) {
      m = p;
      b = c;
    }
  }
  return b;
}
/** Điểm trên vòng tròn quanh địch, đứng được và bắn thông; vướng đảo thì xê dịch. */
function ring(n: Navy, s: Ship, E: P2, a: number, R: number): P2 {
  for (const r of [R, R * 0.78, R * 1.15]) for (const o of [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8]) {
    const p = at(E, a + o, r);
    if (n.sea.ok(p.x, p.z, s.H.B + 8) && n.los(p, E)) return p;
  }
  return n.sea.snap(E.x + dsin(a) * R, E.z + dcos(a) * R, s.H.B + 7) ?? s;
}

function fight(n: Navy, f: Fleet, T: Ship[], c: Contact): void {
  const { w } = n;
  const e = n.ships[c.id];
  const E = { x: c.x + dsin(c.a) * c.v * Math.min(8, w.t - c.t), z: c.z + dcos(c.a) * c.v * Math.min(8, w.t - c.t) };
  const war = T.filter((s) => !s.H.meek);
  const meek = T.filter((s) => s.H.meek);
  // tàu không vũ khí lánh ra sau lưng đồng đội; đang chở hàng thì vẫn đi tiếp
  for (const s of meek) {
    if (s.kind === "tanker" || !war.length) {
      if (f.order.act !== "guard") n.steer(s, f.order.x, f.order.z);
      continue;
    }
    const p = n.sea.snap(f.c.x + dsin(headingTo(E, f.c)) * 120, f.c.z + dcos(headingTo(E, f.c)) * 120, s.H.B + 8);
    if (p) n.steer(s, p.x, p.z, { thr: 0.8 });
  }
  if (!war.length) {
    f.doing = "Đi tiếp, không có gì tự vệ";
    return;
  }
  const near = n.foes(f.side, 14).filter((q) => dist(q, E) < 210);
  const ratio = might(war) / Math.max(1, mightC(n, near));
  let P = f.plan;
  if (P?.k === "back" && w.t - P.t0 < 40) {
    const h = n.port(f.side, f.c);
    const q = h ?? at(f.c, headingTo(E, f.c), 200);
    f.doing = "Đang rút";
    march(n, f, war, q.x, q.z, 1);
    return;
  }
  if (!f.brave && ratio < 0.42 && f.order.act !== "attack") {
    f.plan = { k: "back", foe: c.id, t0: w.t, s: 1, phase: 0, a: 0, left: [] };
    n.tell(f, "Chúng đông hơn hẳn. Thả khói, rút ra!", 7);
    return;
  }
  const tubes = war.filter((s) => s.torps > 0 && w.t > s.tubeAt - 12);
  if (!P || P.foe !== c.id || (P.k === "fork" && w.t - P.t0 > 60)) {
    const fork = P?.k !== "fork" && tubes.length >= 2 && war.length >= 3 && dist(f.c, E) > 90 && (f.general === "Fathom" ? w.rng.next() < 0.85 : f.general === "Broadside" ? false : w.rng.next() < 0.35);
    const a = headingTo(E, f.c);
    const L = [...war].sort((p, q) => wrap(headingTo(E, p) - a) - wrap(headingTo(E, q) - a));
    P = f.plan = { k: fork ? "fork" : "line", foe: c.id, t0: w.t, s: w.rng.next() < 0.5 ? 1 : -1, phase: 0, a, left: L.slice(0, Math.ceil(L.length / 2)).map((s) => s.id) };
    if (w.t > f.sayAt) {
      f.sayAt = w.t + 22;
      n.tell(f, fork ? `Chia hai mũi. Phóng ngư lôi cùng lúc, ${e.name} lách bên này thì trúng bên kia.` : `Dàn hàng, quay mạn cho đủ pháo! Mục tiêu ${e.name}.`, 7);
    }
  }
  const D = dread(n, f.side);
  if (P.k === "fork" && P.phase === 0) {
    f.doing = `Gọng kìm vào ${e.name}`;
    let ok = 0;
    war.forEach((s, i) => {
      const k = P.left.includes(s.id) ? -1 : 1;
      const p = ring(n, s, E, P.a + k * (0.85 + (i % 3) * 0.12), 132);
      n.steer(s, p.x, p.z, { pass: true, dread: D });
      if (dist(s, p) < 45 || dist(s, E) < 130) ok++;
    });
    if (ok >= war.length * 0.7 || w.t - P.t0 > 34) {
      P.phase = 1;
      n.tell(f, "Hai mũi vào vị trí. Phóng!", 8);
      for (const s of war) if (s.torps) s.torpAt = { id: c.id, x: E.x, z: E.z, until: w.t + 12 };
    }
    return;
  }
  // dàn hàng: mỗi tàu một chỗ trên vòng cung quanh địch, cả hàng trôi dần theo một chiều nên không ai đứng yên chịu đạn
  f.doing = `Đánh ${e.name}`;
  const a0 = headingTo(E, f.c);
  const L = [...war].sort((p, q) => wrap(headingTo(E, p) - a0) - wrap(headingTo(E, q) - a0) || p.id - q.id);
  let bad = 0;
  L.forEach((s, i) => {
    const R = s.H.keep * (e.H.meek ? 0.7 : 1);
    const a = a0 + ((i - (L.length - 1) / 2) * 50) / R + P.s * 0.32;
    if (!n.sea.ok(at(E, a, R).x, at(E, a, R).z, 10)) bad++;
    const p = ring(n, s, E, a, R);
    n.steer(s, p.x, p.z, { pass: true, thr: dist(s, E) > R * 1.5 ? 1 : 0.8, broad: s.H.guns.length ? 22 : 0, foe: c.id, dread: dist(s, E) > 240 ? D : undefined });
  });
  if (bad * 2 > L.length && w.t - P.t0 > 12) {
    P.s *= -1;
    P.t0 = w.t;
  }
  // thấy cửa thì phóng ngư lôi vào con tàu đang bị ghìm
  if (w.t > f.torpAt && w.t - c.t < 3) {
    const s = tubes.filter((q) => !q.torpAt && w.t > q.tubeAt && dist(q, E) < TORP.run * 0.62 && n.wet(q, E)).sort((p, q) => dist(p, E) - dist(q, E) || p.id - q.id)[0];
    if (s) {
      f.torpAt = w.t + 10;
      s.torpAt = { id: c.id, x: E.x, z: E.z, until: w.t + 9 };
    }
  }
}

/** Khu trục nghe thấy tàu ngầm thì phóng ngư lôi; nó tắt máy thì phóng dò vào chỗ vừa mất tiếng. */
function chaseSubs(n: Navy, f: Fleet, T: Ship[]): void {
  const { w } = n;
  const best = (p: P2): Ship | null =>
    T.filter((s) => s.torps > 0 && !s.torpAt && w.t > s.tubeAt && dist(s, p) < TORP.run * 0.7 && dist(s, p) > 22 && n.wet(s, p)).sort((a, b) => Math.abs(dcos(headingTo(a, p) - a.a)) - Math.abs(dcos(headingTo(b, p) - b.a)) + (dist(a, p) - dist(b, p)) * 0.004)[0] ?? null;
  for (const c of n.foes(f.side, 2.5, true)) {
    const e = n.ships[c.id];
    if (n.torps.some((t) => t.side === f.side && dist(t, e) < 120) || T.some((s) => s.torpAt?.id === c.id)) continue;
    const s = best(c);
    if (!s) continue;
    s.torpAt = { id: c.id, x: c.x, z: c.z, until: w.t + 9 };
    n.say(s, "Tàu ngầm! Phóng ngư lôi diệt nó!", 6, 6);
  }
  for (const z of n.zones) {
    if (z.side !== f.side || z.src !== "sub" || z.probed || w.t - z.t0 < 1.5) continue;
    const s = best(z);
    if (!s) continue;
    z.probed = true;
    s.torpAt = { id: -1, x: z.x, z: z.z, until: w.t + 9 };
    n.say(s, "Nó vừa tắt máy quanh đây. Phóng dò!", 5, 8);
  }
}

// ==================== TÀU NGẦM ====================
/** Đoán đường con mồi, tới trước nằm im, chờ vào tầm mới phóng, xong thì chuồn. */
export function thinkSub(n: Navy, s: Ship): void {
  const { w } = n;
  const f = n.fleets[s.fleet];
  if (single(n, s)) return;
  const O = f?.order ?? { act: "hunt", x: s.x, z: s.z, ship: -1, t: 0 };
  const set = (m: Ship["mood"]): void => {
    s.mood = m;
    s.moodAt = w.t;
  };
  const listeners = n.foes(s.side, 14).filter((c) => n.ships[c.id].H.sonar > 0 && dist(c, s) < n.ships[c.id].H.sonar + 18);
  if (n.torps.some((t) => t.side !== s.side && t.heard && !t.lure && t.t > 0 && (t.foe === s.id || (dist(t, s) < 110 && dcos(headingTo(t, s) - t.a) > 0.75)))) {
    if (s.mood !== "flee") {
      n.say(s, "Ngư lôi tìm tới! Hết máy, lách!", 6, 6);
      flee(n, s, listeners);
      set("flee");
    }
    return;
  }
  if (s.torps <= 0 || s.mood === "load") {
    if (s.mood !== "load") {
      set("load");
      n.say(s, "Hết ngư lôi. Về cảng nhận thêm!", 4, 9);
    }
    const p = n.port(s.side, s);
    if (s.torps >= s.H.torps || !p) {
      s.under = true;
      set("go");
      s.spot = null;
      if (!p) n.halt(s);
      return;
    }
    if (dist(s, p) > 88) n.steer(s, p.x, p.z);
    else {
      n.halt(s);
      if (s.under) n.say(s, "Nổi lên nhận ngư lôi. Canh chừng giúp tôi!", 5, 9);
      s.under = false;
    }
    return;
  }
  // con mồi đáng nhất đang trong tầm phóng?
  const D = n.foes(s.side, 24);
  if (s.mood !== "flee" || w.t - s.moodAt > 12) {
    let b: Contact | null = null;
    let m = -1e9;
    for (const c of D) {
      const d = dist(c, s);
      if (w.t - c.t > 3 || d > 172 || d < 24 || !n.wet(s, c)) continue;
      const e = n.ships[c.id];
      const p = e.H.worth * 2 + (e.H.meek ? 30 : 0) + (1 - c.hp / e.hp0) * 20 - d * 0.25 + (O.ship === c.id ? 60 : 0);
      if (p > m) {
        m = p;
        b = c;
      }
    }
    if (b && w.t > s.tubeAt) {
      if (n.torpedo(s, b.id, b.x, b.z)) {
        flee(n, s, listeners);
        set("flee");
      } else if (Math.abs(wrap(headingTo(s, b) - s.a)) > 0.8) {
        // xoay mũi rất chậm, gần như không tiếng động
        s.a = wrap(s.a + clamp(wrap(headingTo(s, b) - s.a), -0.09, 0.09));
      }
      return;
    }
  }
  if (O.act === "port") {
    const p = n.port(s.side, s);
    if (p && dist(s, p) > 88) n.steer(s, p.x, p.z);
    else n.halt(s);
    return;
  }
  if (s.mood === "flee") {
    if ((w.t - s.moodAt > 10 && !listeners.length) || w.t - s.moodAt > 24 || (s.dest && dist(s, s.dest) < 18)) {
      n.halt(s);
      set("lurk");
      n.say(s, "Tắt máy, nằm im!", 3, 12);
    }
    return;
  }
  if (s.mood === "lurk") {
    n.halt(s);
    const soon = D.some((c) => w.t - c.t < 8 && dist(c, s) < 220);
    if (w.t - s.moodAt > (soon ? 34 : 9) && !listeners.length) {
      if (O.act !== "guard" && O.act !== "netAir" && O.act !== "go" ? true : D.length > 0) {
        set("go");
        s.spot = null;
      }
    }
    return;
  }
  if (listeners.length && w.t > s.loud) {
    n.halt(s);
    set("lurk");
    n.say(s, "Sonar địch! Tắt máy, nằm im!", 4, 14);
    return;
  }
  if (!s.spot || w.t - s.moodAt > 8) {
    s.moodAt = w.t;
    s.spot = lair(n, s, O, D);
    n.steer(s, s.spot.x, s.spot.z);
  }
  if (dist(s, s.spot) < 20) {
    n.halt(s);
    set("lurk");
    n.say(s, "Tới chỗ phục. Tắt máy, chờ.", 3, 14);
  } else n.steer(s, s.spot.x, s.spot.z);
}
function lair(n: Navy, s: Ship, O: { act: string; x: number; z: number; ship: number }, D: Contact[]): P2 {
  const { w } = n;
  const reach = O.act === "guard" || O.act === "go" || O.act === "netAir" ? 190 : 420;
  const M = D.filter((c) => w.t - c.t < 20 && dist(c, O) < reach).sort((a, b) => dist(a, s) - n.ships[a.id].H.worth * 4 - dist(b, s) + n.ships[b.id].H.worth * 4 || a.id - b.id)[0];
  const mates = n.ships.filter((q) => q.side === s.side && q !== s && q.hp > 0 && q.H.dives);
  if (M) {
    const T = clamp(dist(M, s) / 7, 8, 30);
    const Q = { x: M.x + dsin(M.a) * M.v * T, z: M.z + dcos(M.a) * M.v * T };
    let b: P2 | null = null;
    let m = -1e9;
    for (const r of [80, 120]) for (let k = 0; k < 12; k++) {
      const p = at(Q, k * 0.5236, r);
      if (!n.sea.ok(p.x, p.z, 9)) continue;
      let v = -dist(s, p) * 0.5 + dcos(headingTo(M, p) - M.a) * 34 + (n.sea.at(p.x, p.z) < 34 ? 16 : 0);
      for (const q of mates) if (dist(q.spot ?? q, p) < 80) v -= 40;
      if (v > m) {
        m = v;
        b = p;
      }
    }
    if (b) return b;
  }
  const i = n.fleets[s.fleet]?.ships.indexOf(s.id) ?? 0;
  const g = at(O, i * 2.1 + 0.6, i || O.act !== "go" ? 46 : 0);
  return n.sea.snap(g.x, g.z, 9) ?? O;
}
function flee(n: Navy, s: Ship, L: Contact[]): void {
  let b: P2 | null = null;
  let m = -1e9;
  for (let k = 0; k < 16; k++) {
    const p = at(s, k * 0.3927, 110);
    if (!n.sea.ok(p.x, p.z, 8)) continue;
    let v = dcos(k * 0.3927 - s.a) * 16;
    for (const c of L) v += Math.min(190, dist(c, p)) * 0.3 + (n.wet(c, p) ? 0 : 34);
    if (v > m) {
      m = v;
      b = p;
    }
  }
  if (b) n.steer(s, b.x, b.z, { pass: true });
}
