// Xưởng mô hình, bản thử Titan (bản thứ tư: bố cục theo ảnh mẫu người dùng gửi, hình xe lấy mô hình Titan bản cũ).
// Đóng gói: node ban-thu/tran-quan-dao/src-xuong/dong-goi.cjs
import * as THREE from "three";
import { buildTitan } from "../../../src/render/models/units/titan";
import { palette } from "../../../src/render/models/kit";
import { moVuKhi } from "../src-vu-khi/giao-dien.js";

// ======================= DỮ LIỆU (số tạm) =======================
const TARGETS = ["Lính", "Xe nhẹ", "Xe nặng", "Công sự", "Bay thấp"];
const HULLS = [
  { id: "std", name: "Thân Titan", hp: 100, spd: 42, fuel: 1.0, cap: 8, slots: 4, cost: 40, armor: 60 },
  { id: "era", name: "Thân giáp phản ứng", hp: 130, spd: 36, fuel: 1.3, cap: 6, slots: 4, cost: 55, armor: 85, tag: "Chịu đòn" },
  { id: "cage", name: "Thân lồng chắn", hp: 105, spd: 40, fuel: 1.05, cap: 7, slots: 4, cost: 46, armor: 70, tag: "Chống tên lửa" },
];
const GUNS = [
  { id: "g120", name: "Pháo tăng 120 mm", slots: 2, mass: 4, cost: 30, range: 2000, dmg: 60, rof: "1 / 6 s", rpm: 10, store: "Đạn",
    ammo: { id: "ap", name: "Xuyên giáp", eff: [0, 2, 3, 1, 0], col: "#c9c9c9", shape: "dart" } },
  { id: "g152", name: "Pháo nặng 152 mm", slots: 3, mass: 5.5, cost: 42, range: 2500, dmg: 95, rof: "1 / 12 s", rpm: 5, store: "Đạn",
    ammo: { id: "hx", name: "Nổ phá", eff: [3, 1, 0, 2, 0], col: "#d9a441", shape: "round" } },
  { id: "g40", name: "Pháo tự động 40 mm", slots: 1, mass: 2, cost: 18, range: 1500, dmg: 25, rof: "6 / 3 s", rpm: 120, store: "Đạn",
    ammo: { id: "ap", name: "Xuyên giáp", eff: [0, 3, 1, 0, 1], col: "#c9c9c9", shape: "dart" } },
  { id: "atgm", name: "Bệ tên lửa chống tăng", slots: 1, mass: 2, cost: 34, range: 3500, dmg: 80, rof: "1 / 8 s", rpm: 7.5, store: "Tên lửa",
    eff: [0, 3, 3, 1, 0], fixed: "Tên lửa dẫn dây" },
];
const ROOFS = [
  { id: "none", name: "Không gắn", slots: 0, mass: 0, cost: 0 },
  { id: "mg", name: "Súng máy 12,7 mm", slots: 1, mass: 0.3, cost: 4, range: 1000, dmg: 8, rof: "liên tục", rpm: 600, store: "Đạn", eff: [2, 1, 0, 0, 1], fixed: "Đạn súng thường" },
  { id: "aa", name: "Phòng không 2 nòng 23 mm", slots: 1, mass: 1.5, cost: 14, range: 1200, dmg: 18, rof: "loạt dài", rpm: 400, store: "Đạn",
    ammo: { id: "fz", name: "Nổ mảnh hẹn giờ", eff: [1, 0, 0, 0, 3], col: "#d97a41", shape: "round" } },
  { id: "sam", name: "Hộp tên lửa phòng không", slots: 1, mass: 0.8, cost: 16, range: 3000, dmg: 40, rof: "1 / 6 s", rpm: 10, store: "Tên lửa", eff: [0, 0, 0, 0, 3], fixed: "Tên lửa tầm nhiệt" },
];
const PART_LABEL = { roof: "THÁP TRÊN", gun: "NÒNG", hull: "THÂN" };
// biểu tượng thay chữ ở đầu các ô (phần được tô sáng là bộ phận ô đó nói tới)
const PART_ICON = (() => {
  const dim = "#3c5a55", hi = "#3fd6c0";
  const tank = (h, g, r) => `<svg viewBox="0 0 30 18" width="30" height="18"><rect x="2" y="10" width="24" height="6" rx="3" fill="${h}"/><rect x="9" y="6" width="10" height="4" fill="${g}"/><rect x="18" y="7.3" width="10" height="1.6" fill="${g}"/><rect x="12" y="3" width="4" height="3" fill="${r}"/></svg>`;
  return { hull: tank(hi, dim, dim), gun: tank(dim, hi, dim), roof: tank(dim, dim, hi),
    ammo: `<svg viewBox="0 0 20 18" width="20" height="18"><rect x="3" y="7" width="10" height="5" fill="#b89a5a"/><path d="M13 7 Q19 9.5 13 12 Z" fill="#e3b250"/></svg>` };
})();
const SEG_COLORS = ["#e3b250", "#7fe0a0", "#6ac3e6"];

// ======================= CHIẾN HẠM SỐ 1 (người dùng 22/12) =======================
// Chỗ gắn của tàu có LOẠI (Ngư lôi / Pháo / Tên lửa) và HỆ SỐ = số bệ giống nhau trong cụm, cả hai do khung quyết định.
// Người chơi chọn loại bệ. Mọi vũ khí trừ tên lửa đều có tỉ lệ hụt (hit); tên lửa đuổi theo mục tiêu (guided);
// tên lửa ở chỗ Tên lửa là tên lửa LỚN (big: bị đánh chặn được), tên lửa trên tháp pháo là loại thường.
const SHIP_TARGETS = ["Tàu nổi", "Tàu ngầm", "Máy bay", "Tên lửa", "Bờ"];
const SHIP_TART = [
  `<path d="M1 10 H19 L16 14 H4 Z"/><rect x="7" y="6" width="6" height="4"/><rect x="9.3" y="2.5" width="1.4" height="3.5"/>`,
  `<path d="M2 11 Q2 8 6 8 H15 Q19 8 19 11 Q19 13 15 13 H6 Q2 13 2 11 Z"/><rect x="8.5" y="5" width="3" height="3"/><path d="M1 3 Q5 1 9 3 T19 3" fill="none" stroke-width="1.2"/>`,
  `<path d="M2 9 H17 L20 10 L17 11 H2 Z"/><path d="M8 9 L11 3 H13 L11.5 9 Z M8 11 L11 17 H13 L11.5 11 Z"/><path d="M2 9 L1 6.5 H3 L4 9 Z"/>`,
  `<rect x="4" y="7" width="11" height="3"/><path d="M15 7 L19 8.5 L15 10 Z"/><path d="M4 7 L1.5 4 H4.5 L6.5 7 Z M4 10 L1.5 13 H4.5 L6.5 10 Z"/>`,
  `<path d="M1 14 L6 7 L10 10.5 L14 5 L19 14 Z"/>`,
];
const NONE_W = { id: "none", name: "Không gắn", barrels: 0, cost: 0 };
const TORP = [
  { id: "tt3", name: "Ống lôi 3 ống", barrels: 3, cost: 14, range: 2500, dmg: 40, rof: "3 quả, nạp 60 s", rpm: 3, hit: 0.6, store: "Tên lửa", eff: [3, 3, 0, 0, 0], fixed: "Ngư lôi dẫn đường" },
  { id: "tt4", name: "Ống lôi 4 ống tầm xa", barrels: 4, cost: 20, range: 4000, dmg: 40, rof: "4 quả, nạp 75 s", rpm: 3.2, hit: 0.5, store: "Tên lửa", eff: [3, 2, 0, 0, 0], fixed: "Ngư lôi dẫn đường" },
  NONE_W,
];
const NGUN = [
  { id: "n3", name: "Pháo hạm 3 nòng 130 mm", barrels: 3, cost: 22, range: 5000, dmg: 45, rof: "3 / 5 s", rpm: 36, hit: 0.35, store: "Đạn",
    ammo: { id: "he", name: "Nổ mạnh", eff: [2, 0, 0, 0, 3], col: "#d9a441", shape: "round" } },
  { id: "n2", name: "Pháo hạm 2 nòng 152 mm", barrels: 2, cost: 26, range: 6500, dmg: 70, rof: "2 / 8 s", rpm: 15, hit: 0.3, store: "Đạn",
    ammo: { id: "ap", name: "Xuyên giáp", eff: [3, 0, 0, 0, 1], col: "#c9c9c9", shape: "dart" } },
  { id: "n1", name: "Pháo hạm 100 mm đa năng", barrels: 1, cost: 12, range: 4000, dmg: 30, rof: "1 / 2 s", rpm: 30, hit: 0.45, store: "Đạn",
    ammo: { id: "fz", name: "Nổ mảnh hẹn giờ", eff: [1, 0, 2, 1, 1], col: "#d97a41", shape: "blunt" } },
  { id: "aa2", name: "Pháo phòng không 2 nòng 40 mm", barrels: 2, cost: 10, range: 2500, dmg: 12, rof: "loạt dài", rpm: 240, hit: 0.25, store: "Đạn",
    ammo: { id: "fz", name: "Nổ mảnh hẹn giờ", eff: [0, 0, 3, 1, 0], col: "#d97a41", shape: "round" } },
  { id: "ciws", name: "Pháo 6 nòng quay 30 mm", barrels: 6, cost: 14, range: 1500, dmg: 6, rof: "liên tục", rpm: 4000, hit: 0.2, store: "Đạn", eff: [0, 0, 2, 3, 0], fixed: "Đạn xuyên vonfram" },
  { id: "rim", name: "Tháp tên lửa phòng không tầm gần", barrels: 8, cost: 16, range: 3000, dmg: 30, rof: "1 / 4 s", rpm: 15, guided: true, store: "Tên lửa", eff: [0, 0, 3, 2, 0], fixed: "Tên lửa đuổi thường" },
  NONE_W,
];
const NMIS = [
  { id: "sam", name: "Tên lửa phòng không tầm xa", barrels: 8, cost: 24, range: 8000, dmg: 50, rof: "1 / 3 s", rpm: 20, guided: true, big: true, store: "Đặc biệt", eff: [0, 0, 3, 2, 0], fixed: "Tên lửa lớn" },
  { id: "ash", name: "Tên lửa chống hạm", barrels: 4, cost: 28, range: 6000, dmg: 120, rof: "1 / 10 s", rpm: 6, guided: true, big: true, store: "Đặc biệt", eff: [3, 0, 0, 0, 1], fixed: "Tên lửa lớn" },
  { id: "cru", name: "Tên lửa hành trình", barrels: 2, cost: 34, range: 6000, dmg: 90, rof: "1 / 20 s", rpm: 3, guided: true, big: true, store: "Đặc biệt", eff: [1, 0, 0, 0, 3], fixed: "Tên lửa lớn" },
  NONE_W,
];
// khung số 1: thứ tự chỗ gắn; type = loại chỗ, mult = hệ số (số bệ), at = vị trí từng bệ trên boong [x, y, z, hướng]
const SHIP_SLOTS = [
  { k: "p1", type: "Pháo", mult: 2, opts: NGUN, at: [[3.85, 0.85, 0, "f"], [2.85, 1.15, 0, "f"]] },
  { k: "p3", type: "Pháo", mult: 2, opts: NGUN, at: [[0.25, 0.85, 0.5, "f"], [0.25, 0.85, -0.5, "f"]] },
  { k: "t1", type: "Ngư lôi", mult: 2, opts: TORP, at: [[-1.55, 0.85, 0.42, "f"], [-1.55, 0.85, -0.42, "f"]] },
  { k: "m1", type: "Tên lửa", mult: 2, opts: NMIS, at: [[-2.4, 0.85, 0.32, "f"], [-2.4, 0.85, -0.32, "f"]] },
  { k: "p2", type: "Pháo", mult: 3, opts: NGUN, at: [[-3.05, 1.15, 0, "a"], [-4.05, 0.85, 0, "a"], [-4.95, 0.85, 0, "a"]] },
];
const SHIP_HULL = { name: "Khung số 1", hp: 1200, armor: 120, spd: 54, fuel: 3, cost: 200 };
const SLOT_COL = { "Pháo": "#e3b250", "Ngư lôi": "#6ac3e6", "Tên lửa": "#e0604f" };

// ======================= LỚP: mỗi lớp có bộ chỗ gắn, danh sách biến thể và cách vẽ riêng =======================
const CLASSES = {
  titan: {
    id: "titan", name: "Titan", parts: { hull: HULLS, gun: GUNS, roof: ROOFS }, keys: ["roof", "gun", "hull"], wkeys: ["gun", "roof"],
    targets: TARGETS, battalion: true, H: 9.4, look: [0.6, 1.3, 0], pad: 0.78, thumbH: 7.2, thumbLook: [0.4, 1.2, 0],
    designs: [
      { name: "Titan", origin: true, hull: 0, gun: 0, roof: 1, locked: false },
      // hai biến thể soạn sẵn, đã khóa, để thử thanh chia và chế độ tiểu đoàn ngay khi mở (người dùng 22/12)
      { name: "Titan B", origin: false, hull: 1, gun: 3, roof: 2, locked: true },
      { name: "Titan C", origin: false, hull: 2, gun: 1, roof: 1, locked: true },
    ], cur: 0,
  },
  ship: {
    id: "ship", name: "Chiến hạm", parts: Object.fromEntries(SHIP_SLOTS.map(x => [x.k, x.opts])), keys: SHIP_SLOTS.map(x => x.k), wkeys: SHIP_SLOTS.map(x => x.k),
    slot: Object.fromEntries(SHIP_SLOTS.map(x => [x.k, x])),
    targets: SHIP_TARGETS, tart: SHIP_TART, battalion: false, H: 17, look: [-0.3, 1.0, 0], pad: 1.5, thumbH: 12, thumbLook: [0, 1.0, 0],
    // mặc định (người dùng 22/12): đã gắn ngư lôi; Pháo 2x và 3x là pháo hạm 3 nòng; Pháo 2x còn lại phòng không; Tên lửa 2x phòng không
    designs: [{ name: "Chiến hạm 1", origin: true, p1: 0, p2: 0, p3: 3, t1: 0, m1: 0, locked: false }],
    cur: 0,
  },
};
let C = CLASSES.titan, PARTS = C.parts, designs = C.designs, cur = 0, split = [];
const D = () => designs[cur];
const partOf = (d, k) => PARTS[k][d[k]];
const TART = () => C.tart || TARGET_ART;
function effOf(d, k) { const p = partOf(d, k); return p.ammo ? p.ammo.eff : (p.eff || null); } // mỗi súng đúng một loại đạn (27/12)
function stats(d) { return C.id === "ship" ? shipStats(d) : titanStats(d); }
function titanStats(d) {
  const h = partOf(d, "hull"), g = partOf(d, "gun"), r = partOf(d, "roof");
  const slots = g.slots + r.slots, mass = +(g.mass + r.mass).toFixed(1);
  const over = mass > h.cap || slots > h.slots;
  const spd = Math.round(h.spd * (1 - 0.25 * Math.min(1, mass / h.cap)));
  return { h, g, r, slots, mass, over, spd, cost: h.cost + g.cost + r.cost };
}
function shipStats(d) {
  const h = SHIP_HULL; let cost = h.cost, barrels = 0, range = 0;
  for (const x of SHIP_SLOTS) { const p = partOf(d, x.k); cost += p.cost * x.mult; barrels += p.barrels * x.mult; range = Math.max(range, p.range || 0); }
  return { h, cost, barrels, range, spd: h.spd, over: false };
}
function tags(d) {
  if (C.id === "ship") {
    const t = [], add = s => { if (!t.includes(s)) t.push(s); };
    for (const k of C.keys) {
      const e = effOf(d, k); if (!e) continue;
      if (e[0] >= 3) add("Chống hạm"); if (e[1] >= 3) add("Săn tàu ngầm"); if (e[2] >= 3) add("Phòng không");
      if (e[3] >= 2) add("Đánh chặn tên lửa"); if (e[4] >= 3) add("Bắn phá bờ");
    }
    if (shipStats(d).range >= 6000) add("Bắn xa");
    return { w: t, h: [] };
  }
  const t = []; const add = s => { if (!t.includes(s)) t.push(s); };
  for (const k of ["gun", "roof"]) {
    const e = effOf(d, k); if (!e) continue;
    if (e[2] >= 3) add("Chống tăng");
    if (e[1] >= 3) add("Chống xe nhẹ");
    if (e[3] >= 3) add("Phá công sự");
    if (e[0] >= 2) add("Diệt bộ binh");
    if (e[4] >= 2) add("Phòng không tầm thấp");
  }
  if (partOf(d, "gun").range >= 3000) add("Bắn xa");
  const h = partOf(d, "hull");
  return { w: t, h: h.tag ? [h.tag] : [] };
}

// ======================= KHUNG 3D =======================
const $ = id => document.getElementById(id);
const stage = $("stage"), cv = $("cv"), bgcv = $("bg");
// Hai lớp: lớp NỀN (sàn, lưới, đĩa tròn: không đổi khi ráp, chỉ vẽ lại khi đổi góc nhìn) và lớp XE (vẽ lại khi có thay đổi).
function mkRenderer(canvas, shadows) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  if (shadows) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; }
  return r;
}
const renderer = mkRenderer(cv, true), bgRenderer = mkRenderer(bgcv, false);
// tôn xe: nền tối và nhạt màu hơn xe (giảm phơi sáng lớp nền), xe sáng hơn một chút
bgRenderer.toneMappingExposure = 0.75; renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene(), bgScene = new THREE.Scene();
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
const DIST = 120, LOOK = new THREE.Vector3();
let ASPECT = 1.6;
const VIEWS = [
  { name: "8 giờ", dir: 210, elev: 38 },
  { name: "10 giờ", dir: 150, elev: 38 },
  { name: "2 giờ", dir: 30, elev: 38 },
  { name: "4 giờ", dir: 330, elev: 38 },
  { name: "Ngang", dir: 180, elev: 6, H: 9 },
  { name: "Từ trên", dir: 180, elev: 86, H: 11 },
];
const MODES = [{ name: "Đơn vị" }, { name: "Tiểu đoàn" }];
const view = { v: 0, mode: 0 };
function placeCam(az, elev) {
  cam.position.set(LOOK.x + Math.cos(az) * Math.cos(elev) * DIST, LOOK.y + Math.sin(elev) * DIST, LOOK.z + Math.sin(az) * Math.cos(elev) * DIST);
  cam.up.set(0, 1, 0); cam.lookAt(LOOK); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
}
function setFrustum(H) { cam.left = -H * ASPECT / 2; cam.right = H * ASPECT / 2; cam.top = H / 2; cam.bottom = -H / 2; cam.updateProjectionMatrix(); }
// mũi xe = +X: dò góc đặt máy để mũi chĩa đúng hướng mong muốn trên màn hình
function azFor(V) {
  LOOK.set(0, 0, 0); setFrustum(10);
  const want = V.dir * Math.PI / 180, el = V.elev * Math.PI / 180; let best = 0, bestErr = 9;
  for (let a = 0; a < 360; a += 0.25) {
    const az = a * Math.PI / 180; placeCam(az, el);
    const p0 = new THREE.Vector3(0, 0, 0).project(cam), p1 = new THREE.Vector3(1, 0, 0).project(cam);
    const ang = Math.atan2((p1.y - p0.y), (p1.x - p0.x) * ASPECT);
    const err = Math.abs(((ang - want + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (err < bestErr) { bestErr = err; best = az; }
  }
  return best;
}
let AZ = [];
const camRight = new THREE.Vector3();

scene.add(new THREE.HemisphereLight(0xe2f2ee, 0x10302e, 1.0));
const sun = new THREE.DirectionalLight(0xfff2de, 3.0);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight(0x9fe8ff, 0.6); fill.position.set(-10, 6, -8); scene.add(fill);
// đèn viền: chiếu từ phía sau xe (ngược máy quay) để mép xe sáng lên, tách khỏi nền
const rim = new THREE.DirectionalLight(0xcff6ff, 1.6); scene.add(rim); scene.add(rim.target);
bgScene.add(new THREE.HemisphereLight(0xe2f2ee, 0x10302e, 1.0));
const bgSun = new THREE.DirectionalLight(0xfff2de, 1.8); bgScene.add(bgSun);
// lớp xe chỉ giữ bóng đổ của xe (mặt phẳng trong suốt hứng bóng), sàn thật nằm ở lớp nền
const catcher = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.5 }));
catcher.rotation.x = -Math.PI / 2; catcher.position.y = 0.03; catcher.receiveShadow = true; scene.add(catcher);
// nền công nghệ xanh lục lam + bệ tròn phát sáng
const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x0a1c1c, roughness: 0.95, metalness: 0.05 }));
floor.rotation.x = -Math.PI / 2; bgScene.add(floor);
const gridFine = new THREE.GridHelper(200, 200, 0x15403c, 0x123835); gridFine.position.y = 0.002; bgScene.add(gridFine);
const gridMain = new THREE.GridHelper(200, 40, 0x24716a, 0x1f625c); gridMain.position.y = 0.004; bgScene.add(gridMain);
for (const g of [gridFine, gridMain]) { g.material.transparent = true; g.material.opacity = g === gridMain ? 0.35 : 0.2; }
const pad = new THREE.Group(); pad.scale.setScalar(0.78); bgScene.add(pad); // người dùng 22/12: vòng nhỏ lại cho khỏi nổi hơn xe
{
  const glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });
  // vũng sáng dưới xe: sáng ở giữa, tắt dần ra mép, như đèn rọi từ trên xuống
  const tc = document.createElement("canvas"); tc.width = tc.height = 256;
  const cx2 = tc.getContext("2d"), gr = cx2.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(120,170,165,0.55)"); gr.addColorStop(0.45, "rgba(70,120,115,0.32)"); gr.addColorStop(0.8, "rgba(30,70,66,0.12)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  cx2.fillStyle = gr; cx2.fillRect(0, 0, 256, 256);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(6.4, 64), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(tc), transparent: true, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.01; pad.add(disc);
  const r1 = new THREE.Mesh(new THREE.RingGeometry(4.97, 5.05, 96), glow(0x3fd6c0, 0.4)); r1.rotation.x = -Math.PI / 2; r1.position.y = 0.02; pad.add(r1);
  for (let i = 0; i < 64; i++) { // vành chia vạch như đồng hồ
    if (i % 16 === 15) continue;
    const a0 = i / 64 * Math.PI * 2, seg = new THREE.Mesh(new THREE.RingGeometry(5.4, 5.85, 3, 1, a0, Math.PI * 2 / 64 * 0.72), glow(0x3fd6c0, 0.13));
    seg.rotation.x = -Math.PI / 2; seg.position.y = 0.02; pad.add(seg);
  }
  const r3 = new THREE.Mesh(new THREE.RingGeometry(6.3, 6.35, 96), glow(0x3fd6c0, 0.15)); r3.rotation.x = -Math.PI / 2; r3.position.y = 0.02; pad.add(r3);
}

function applyView() {
  const V = VIEWS[view.v], el = V.elev * Math.PI / 180, bat = view.mode === 1;
  if (bat) LOOK.set(-3.8, 0.8, 0); else LOOK.set(...C.look); // tiểu đoàn: nhìn vào trọng tâm đội hình mũi tên
  setFrustum(bat ? 22 : (V.H ? V.H * C.H / 9.4 : C.H));
  placeCam(AZ[view.v], el);
  camRight.setFromMatrixColumn(cam.matrixWorld, 0).normalize();
  const back = new THREE.Vector3().subVectors(cam.position, LOOK).setY(0).normalize();
  const p = back.applyAxisAngle(new THREE.Vector3(0, 1, 0), -1.5).multiplyScalar(14); p.y = 22;
  sun.position.copy(p).add(LOOK); sun.target.position.copy(LOOK);
  rim.position.copy(back).multiplyScalar(-16).add(LOOK); rim.position.y += 9; rim.target.position.copy(LOOK);
  const S = bat ? 20 : C.H;
  Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 80 }); sun.shadow.camera.updateProjectionMatrix();
  pad.visible = !bat; pad.scale.setScalar(C.pad);
  bgSun.position.copy(sun.position);
  dirty = true; bgDirty = true;
}

// ======================= HÌNH XE: TITAN BẢN CŨ + LINH KIỆN GHÉP =======================
// Mô hình cũ: mũi xe theo +Z, thân thu S = 0,69. Ở đây xoay cho mũi theo +X và phóng K lần cho khớp khung hình.
const PAL = palette("lam");
const K = 1.75, S_OLD = 0.69;
const M = (c, r = 0.6, m = 0.3) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, flatShading: true });
const MAT = { hull: PAL.hull, dark: PAL.hullDark, metal: PAL.metal, team: PAL.team, glass: PAL.glass, olive: M(0x56603e, 0.8, 0.1), slat: M(0x2c3138, 0.6, 0.5) };
function mbox(w, h, d, mat, x, y, z, par, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); par.add(m); return m; }
function mcyl(r1, r2, len, axis, mat, x, y, z, par, seg = 12) {
  const g = new THREE.CylinderGeometry(r2, r1, len, seg);
  if (axis === "z") g.rotateX(Math.PI / 2); else if (axis === "x") g.rotateZ(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); par.add(m); return m;
}
function tag(obj, part) { obj.traverse(m => { if (m.isMesh) { m.userData.part = part; m.castShadow = m.receiveShadow = true; } }); }
function findPart(root, name) { let f = null; root.traverse(o => { if (!f && o.userData.part === name) f = o; }); return f; }
function wrapper(scale) { const W = new THREE.Group(); W.rotation.y = Math.PI / 2; W.scale.setScalar(scale); return W; }

function buildHull(i) {
  const h = HULLS[i], rig = buildTitan(PAL);
  const turret = findPart(rig.root, "Tháp pháo"); turret.parent.remove(turret);
  const W = wrapper(K); W.add(rig.root);
  const hullG = rig.root.children[0].children[0]; // body → hull (đã thu S)
  if (h.id === "era") {
    for (const s of [-1, 1]) for (let row = 0; row < 2; row++) for (let k = 0; k < 7; k++)
      mbox(0.12, 0.24, 0.5, k % 2 ? MAT.dark : MAT.hull, s * 1.82, 0.62 + row * 0.27, -1.55 + k * 0.52, hullG);
    for (let k = 0; k < 4; k++) mbox(0.5, 0.1, 0.42, MAT.hull, -0.75 + k * 0.5, 1.12, 1.62, hullG, 0.55);
  }
  if (h.id === "cage") {
    for (const s of [-1, 1]) {
      for (let z = -2.3; z <= 2.31; z += 0.18) mbox(0.04, 0.95, 0.04, MAT.slat, s * 2.0, 0.85, z, hullG);
      for (const y of [0.4, 0.85, 1.3]) mbox(0.05, 0.05, 4.7, MAT.slat, s * 2.0, y, 0, hullG);
      for (let z = -2; z <= 2.1; z += 1) mbox(0.32, 0.05, 0.05, MAT.slat, s * 1.86, 1.28, z, hullG);
    }
    for (let x = -1.4; x <= 1.41; x += 0.2) mbox(0.04, 0.8, 0.04, MAT.slat, x, 0.9, -2.75, hullG);
    mbox(2.9, 0.05, 0.05, MAT.slat, 0, 1.28, -2.75, hullG);
  }
  tag(W, "hull");
  return W;
}
// tháp + nòng theo loại pháo; trả về tháp (để gắn tháp trên) và điểm gắn
const CUPOLA = new THREE.Vector3(0.52, 0.94, -0.25);
function buildGun(i) {
  const gun = GUNS[i], rig = buildTitan(PAL);
  const turret = findPart(rig.root, "Tháp pháo"); turret.parent.remove(turret);
  const b = findPart(turret, "Pháo chính 120mm");
  // nòng mẫu cũ bị cắt ngắn cho vừa đế chiến trường; ở xưởng cho dài ra theo loại pháo
  if (gun.id === "g120") b.scale.set(1, 1, 1.9);
  if (gun.id === "g152") b.scale.set(1.45, 1.45, 1.6);
  if (gun.id === "g40") {
    b.scale.set(0.5, 0.5, 1.0);
    mcyl(0.06, 0.05, 3.0, "z", MAT.metal, 0, 0.36, 2.7, turret, 10);
    mbox(0.12, 0.12, 0.25, MAT.dark, 0, 0.36, 4.2, turret);
    mbox(0.5, 0.3, 0.7, MAT.olive, -1.1, 0.55, -0.3, turret);
  }
  if (gun.id === "atgm") {
    b.visible = false;
    mbox(0.5, 0.4, 0.4, MAT.dark, 0, 0.32, 1.25, turret);
    mcyl(0.035, 0.03, 0.8, "z", MAT.metal, 0.12, 0.3, 1.7, turret, 8);
    // hộp phóng bên trái tháp
    mbox(0.14, 0.4, 0.2, MAT.dark, -1.18, 0.72, 0, turret);
    mbox(0.5, 0.48, 1.9, MAT.hull, -1.35, 1.05, 0.15, turret);
    mbox(0.52, 0.06, 1.92, MAT.team, -1.35, 1.3, 0.15, turret);
    for (const y of [0.93, 1.17]) mcyl(0.15, 0.15, 0.05, "z", MAT.metal, -1.35, y, 1.11, turret, 14);
    mbox(0.3, 0.26, 0.26, MAT.dark, 0.55, 0.85, 0.75, turret); mbox(0.2, 0.12, 0.04, MAT.glass, 0.55, 0.85, 0.89, turret);
  }
  const G = wrapper(K * S_OLD); turret.position.set(0, 1.32, 0); G.add(turret);
  tag(G, "gun");
  return { G, turret };
}
function buildRoof(i) {
  const r = ROOFS[i], G = new THREE.Group(); G.position.copy(CUPOLA);
  if (r.id === "mg") {
    mcyl(0.04, 0.04, 0.3, "y", MAT.metal, 0, 0.15, 0, G, 8);
    mbox(0.14, 0.14, 0.6, MAT.dark, 0, 0.35, 0.1, G);
    mcyl(0.035, 0.03, 0.95, "z", MAT.metal, 0, 0.37, 0.85, G, 8);
    mbox(0.16, 0.16, 0.22, MAT.olive, 0.17, 0.32, -0.02, G);
    mbox(0.55, 0.36, 0.05, MAT.hull, 0, 0.38, 0.42, G);
  } else if (r.id === "aa") {
    mcyl(0.4, 0.4, 0.12, "y", MAT.dark, 0, 0.06, 0, G, 18);
    mbox(0.55, 0.4, 0.55, MAT.hull, 0, 0.32, 0, G);
    mbox(0.56, 0.06, 0.56, MAT.team, 0, 0.53, 0, G);
    for (const s of [-1, 1]) mbox(0.16, 0.3, 0.34, MAT.olive, s * 0.36, 0.32, -0.05, G);
    const P = new THREE.Group(); P.position.set(0, 0.45, 0.2); P.rotation.x = -0.5; G.add(P);
    for (const s of [-1, 1]) { mcyl(0.04, 0.035, 1.5, "z", MAT.metal, s * 0.12, 0, 0.75, P, 8); mbox(0.09, 0.09, 0.14, MAT.dark, s * 0.12, 0, 1.5, P); }
  } else if (r.id === "sam") {
    mcyl(0.05, 0.05, 0.4, "y", MAT.metal, 0, 0.2, 0, G, 8);
    const P = new THREE.Group(); P.position.set(0, 0.55, 0); P.rotation.x = -0.25; G.add(P);
    mbox(0.5, 0.42, 1.0, MAT.hull, 0, 0, 0, P);
    mbox(0.52, 0.05, 1.02, MAT.team, 0, 0.22, 0, P);
    for (const x of [-0.12, 0.12]) for (const y of [-0.1, 0.1]) mcyl(0.08, 0.08, 0.04, "z", MAT.metal, x, y, 0.51, P, 10);
  }
  tag(G, "roof");
  return G;
}

// ======================= LẮP RÁP: KHO LINH KIỆN DỰNG SẴN =======================
// Mỗi linh kiện dựng MỘT lần lúc mở trang. Ráp / lướt chỉ bật tắt và dời vị trí, không dựng lại.
const root = new THREE.Group(); scene.add(root); CLASSES.titan.root = root;
const cache = { hull: [], gun: [], roof: [] }; // roof[g][r]: mỗi tháp có sẵn đủ bộ tháp trên
const BASE = { hull: new THREE.Vector3(), gun: new THREE.Vector3(), roof: CUPOLA.clone() };
CLASSES.titan.base = BASE;
function buildCache() { buildTitanCache(); buildShipCache(); }
function buildTitanCache() {
  HULLS.forEach((_, i) => { const h = buildHull(i); h.visible = false; root.add(h); cache.hull[i] = h; });
  GUNS.forEach((_, g) => {
    const t = buildGun(g); t.G.visible = false; root.add(t.G); cache.gun[g] = t;
    cache.roof[g] = ROOFS.map((_, r) => { const R = buildRoof(r); R.visible = false; R.userData.roofIdx = r; t.turret.add(R); return R; });
  });
}
function objOf(k, idx) { if (C.id === "ship") return shipCache[k][idx]; const d = D(); return k === "hull" ? cache.hull[idx] : k === "gun" ? cache.gun[idx].G : cache.roof[d.gun][idx]; }
const live = {};
function assemble(d) {
  if (C.id === "ship") {
    for (const x of SHIP_SLOTS) shipCache[x.k].forEach((g, i) => { g.visible = i === d[x.k]; g.position.set(0, 0, 0); });
    buildBattalion(); dirty = true; return;
  }
  cache.hull.forEach((h, i) => { h.visible = i === d.hull; h.position.copy(BASE.hull); });
  cache.gun.forEach((t, g) => {
    t.G.visible = g === d.gun; t.G.position.copy(BASE.gun);
    cache.roof[g].forEach((R, r) => { R.visible = r === d.roof; R.position.copy(BASE.roof); });
  });
  live.hull = cache.hull[d.hull]; live.gun = cache.gun[d.gun].G; live.turret = cache.gun[d.gun].turret; live.roof = cache.roof[d.gun][d.roof];
  buildBattalion();
  dirty = true;
}
// một chiếc xe hoàn chỉnh = bản sao (dùng chung hình học) của các linh kiện trong kho
function makeTank(d) {
  if (d.p1 !== undefined) return makeShip(d);
  const G = new THREE.Group();
  const h = cache.hull[d.hull].clone(); h.visible = true; h.position.set(0, 0, 0); G.add(h);
  const t = cache.gun[d.gun].G.clone(); t.visible = true; t.position.set(0, 0, 0);
  t.traverse(o => { if (o.userData.roofIdx !== undefined) { o.visible = o.userData.roofIdx === d.roof; o.position.copy(CUPOLA); } });
  G.add(t); return G;
}
// ---------- chiến hạm: thân cố định + kho bệ vũ khí theo từng chỗ gắn ----------
const shipRoot = new THREE.Group(); shipRoot.visible = false; scene.add(shipRoot); CLASSES.ship.root = shipRoot;
const shipCache = {}; CLASSES.ship.base = {};
const MAT_DECK = M(0x3a4650, 0.85, 0.15), MAT_WL = M(0x6b2a24, 0.7, 0.2);
const FACE = { f: 0, a: Math.PI, pz: -Math.PI / 2, nz: Math.PI / 2 };
function hullShape(sc) {
  const P = [[5.9, 0], [4.3, 0.6], [2.6, 0.78], [-4.4, 0.78], [-5.55, 0.62], [-5.8, 0.42]];
  const sh = new THREE.Shape(); sh.moveTo(P[0][0] * sc, 0);
  for (const [x, z] of P.slice(1)) sh.lineTo(x * sc, z * sc);
  for (const [x, z] of P.slice(1).reverse()) sh.lineTo(x * sc, -z * sc);
  return sh;
}
function slab(sc, y0, h, mat, par) {
  const g = new THREE.ExtrudeGeometry(hullShape(sc), { depth: h, bevelEnabled: false });
  g.rotateX(Math.PI / 2); g.translate(0, y0 + h, 0);
  const m = new THREE.Mesh(g, mat); par.add(m); return m;
}
function buildShipHull() {
  const G = new THREE.Group();
  slab(1.0, 0, 0.85, MAT.hull, G);                 // thân
  slab(1.012, 0, 0.26, MAT_WL, G);                 // vạch ngấn nước
  slab(0.965, 0.85, 0.03, MAT_DECK, G);            // mặt boong
  slab(1.006, 0.7, 0.06, MAT.team, G);             // vạch màu phe dọc mạn
  // bệ nâng cho tháp bắn vượt đầu (tháp pháo thứ hai ở mũi, thứ nhất ở đuôi)
  mcyl(0.36, 0.36, 0.3, "y", MAT.hull, 2.85, 1.0, 0, G, 20); mcyl(0.36, 0.36, 0.3, "y", MAT.hull, -3.05, 1.0, 0, G, 20);
  // thượng tầng, đài chỉ huy, cột radar, ống khói
  mbox(1.3, 0.85, 1.05, MAT.hull, 1.5, 1.3, 0, G); mbox(0.85, 0.35, 1.25, MAT.hull, 1.75, 1.9, 0, G);
  mbox(0.05, 0.12, 1.05, MAT.glass, 2.18, 1.95, 0, G);
  mcyl(0.05, 0.04, 1.7, "y", MAT.metal, 1.35, 2.9, 0, G, 8); mbox(0.12, 0.32, 0.9, MAT.dark, 1.35, 3.3, 0, G, 0, 0.3);
  mbox(0.1, 0.06, 0.7, MAT.metal, 1.35, 2.7, 0, G);
  mbox(0.75, 0.95, 0.55, MAT.dark, -0.6, 1.35, 0, G); mbox(0.8, 0.08, 0.6, MAT.metal, -0.6, 1.85, 0, G);
  for (const z of [-0.76, 0.76]) { for (let x = -4.4; x <= 2.6; x += 0.5) mbox(0.03, 0.16, 0.03, MAT.metal, x, 0.95, z, G); mbox(7.0, 0.025, 0.025, MAT.metal, -0.9, 1.02, z, G); }
  tag(G, "shiphull"); return G;
}
function shipMount(id) {
  const G = new THREE.Group(), barrel = (r, len, x, y, z, par = G) => mcyl(r, r * 0.85, len, "x", MAT.metal, x, y, z, par, 10);
  if (id === "n3" || id === "n2" || id === "n1") {
    const big = id === "n2", sm = id === "n1", w = big ? 0.86 : sm ? 0.5 : 0.72;
    mcyl(w * 0.5, w * 0.5, 0.1, "y", MAT.dark, 0, 0.05, 0, G, 20);
    mbox(w, big ? 0.38 : 0.3, w * 0.85, MAT.hull, 0, 0.27, 0, G);
    mbox(w * 0.45, 0.2, w * 0.86, MAT.hull, w * 0.5, 0.2, 0, G, 0, 0, -0.5);
    mbox(w + 0.02, 0.05, w * 0.87, MAT.team, 0, big ? 0.47 : 0.43, 0, G);
    const n = big ? 2 : sm ? 1 : 3, step = big ? 0.3 : 0.18, len = big ? 1.25 : sm ? 0.9 : 1.05, r = big ? 0.055 : 0.038;
    for (let i = 0; i < n; i++) barrel(r, len, w * 0.4 + len / 2, 0.3, (i - (n - 1) / 2) * step);
  } else if (id === "aa2") {
    mcyl(0.26, 0.26, 0.08, "y", MAT.dark, 0, 0.04, 0, G, 16);
    mbox(0.3, 0.22, 0.4, MAT.hull, -0.05, 0.19, 0, G); mbox(0.06, 0.28, 0.46, MAT.hull, 0.16, 0.26, 0, G);
    const P = new THREE.Group(); P.position.set(0.1, 0.3, 0); P.rotation.z = 0.55; G.add(P);
    for (const z of [-0.09, 0.09]) { barrel(0.03, 0.75, 0.38, 0, z, P); mbox(0.07, 0.07, 0.07, MAT.dark, 0.75, 0, z, P); }
  } else if (id === "ciws") {
    mcyl(0.22, 0.24, 0.22, "y", MAT.dark, 0, 0.11, 0, G, 16);
    mcyl(0.19, 0.19, 0.4, "y", MAT.hull, 0, 0.42, 0, G, 16); mcyl(0.19, 0.01, 0.16, "y", MAT.hull, 0, 0.7, 0, G, 16);
    mcyl(0.08, 0.08, 0.55, "x", MAT.metal, 0.36, 0.3, 0, G, 8);
  } else if (id === "rim") {
    mcyl(0.18, 0.2, 0.22, "y", MAT.dark, 0, 0.11, 0, G, 14);
    const P = new THREE.Group(); P.position.set(0, 0.42, 0); P.rotation.z = 0.32; G.add(P);
    mbox(0.75, 0.32, 0.42, MAT.hull, 0, 0, 0, P); mbox(0.76, 0.04, 0.43, MAT.team, 0, 0.17, 0, P);
    for (const y of [-0.08, 0.08]) for (const z of [-0.15, -0.05, 0.05, 0.15]) mcyl(0.035, 0.035, 0.02, "x", MAT.dark, 0.38, y, z, P, 8);
  } else if (id === "tt3" || id === "tt4") {
    const n = id === "tt4" ? 4 : 3, len = id === "tt4" ? 1.1 : 0.9;
    mcyl(0.24, 0.24, 0.08, "y", MAT.dark, 0, 0.04, 0, G, 16);
    mbox(0.2, 0.14, 0.3, MAT.dark, -0.2, 0.15, 0, G);
    for (let i = 0; i < n; i++) mcyl(0.055, 0.055, len, "x", MAT.hull, 0.05, 0.2, (i - (n - 1) / 2) * 0.12, G, 10);
    mbox(0.06, 0.16, 0.12 * n, MAT.team, -0.42, 0.2, 0, G);
  } else if (id === "sam") {
    mbox(0.66, 0.1, 0.46, MAT.hull, 0, 0.05, 0, G);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) mbox(0.13, 0.03, 0.17, MAT.dark, -0.23 + i * 0.155, 0.11, -0.1 + j * 0.2, G);
  } else if (id === "ash" || id === "cru") {
    const cr = id === "cru", P = new THREE.Group(); P.position.set(0, 0.2, 0); P.rotation.z = cr ? 0.45 : 0.3; G.add(P);
    mbox(0.3, 0.2, 0.4, MAT.dark, -0.15, 0.1, 0, G);
    const rows = cr ? [[0, 0]] : [[-0.07, -0.1], [-0.07, 0.1], [0.07, -0.1], [0.07, 0.1]];
    for (const [y, z] of rows) { mbox(cr ? 1.0 : 0.85, cr ? 0.22 : 0.12, cr ? 0.22 : 0.12, MAT.hull, 0.2, y, z, P); mbox(0.02, cr ? 0.2 : 0.1, cr ? 0.2 : 0.1, MAT.team, cr ? 0.71 : 0.63, y, z, P); }
  }
  return G;
}
function buildShipCache() {
  shipRoot.add(buildShipHull());
  for (const x of SHIP_SLOTS) {
    CLASSES.ship.base[x.k] = new THREE.Vector3();
    shipCache[x.k] = x.opts.map(o => {
      const G = new THREE.Group();
      for (const [px, py, pz, f] of x.at) { const m = shipMount(o.id); m.position.set(px, py, pz); m.rotation.y = FACE[f]; G.add(m); }
      tag(G, x.k); G.userData.slot = x.k; G.visible = false; shipRoot.add(G); return G;
    });
  }
}
function makeShip(d) {
  const G = new THREE.Group();
  for (const c of shipRoot.children) if (!c.userData.slot) { const h = c.clone(); h.visible = true; G.add(h); }
  for (const x of SHIP_SLOTS) { const g = shipCache[x.k][d[x.k]].clone(); g.visible = true; g.position.set(0, 0, 0); G.add(g); }
  return G;
}
let bat = null;
const FIG = 5; // số hình minh họa ở chế độ tiểu đoàn (người dùng 22/12: khoảng 5 chiếc); 1 hình = 40 / FIG xe
function battalionMix() {
  const L = lockedList();
  if (!L.length) return { list: Array(FIG).fill(D()), txt: `Tiểu đoàn 40 xe · toàn ${D().name} (chưa khóa biến thể nào)` };
  if (split.length !== L.length) buildSplit();
  // 10 phần chia ra FIG hình: lấy phần nguyên trước, hình còn thiếu cho khúc có phần dư lớn nhất (bằng nhau thì khúc đứng trước)
  const per = 10 / FIG, n = split.map(x => Math.floor(x / per)), rem = split.map((x, i) => [x / per - n[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0, left = FIG - n.reduce((a, b) => a + b, 0); k < left; k++) n[rem[k][1]]++;
  const list = []; L.forEach((d, i) => { for (let k = 0; k < n[i]; k++) list.push(d); });
  return { list, txt: "Tiểu đoàn 40 xe · " + L.map((d, i) => `${d.name} ${split[i] * 4} xe`).join(" · ") };
}
function buildBattalion() {
  if (bat) { scene.remove(bat); bat = null; }
  const on = view.mode === 1 && C.battalion;
  root.visible = C.id === "titan" && !on; shipRoot.visible = C.id === "ship";
  if (!on) return;
  bat = new THREE.Group(); scene.add(bat);
  const { list, txt } = battalionMix(), proto = new Map();
  list.forEach((d, i) => {
    if (!proto.has(d)) proto.set(d, makeTank(d));
    // đội hình mũi tên: xe giữa đi đầu, hai cánh lùi dần
    const t = proto.get(d).clone(), c = i - (FIG - 1) / 2;
    t.position.set(-Math.abs(c) * 3.2, 0, c * 5.6);
    bat.add(t);
  });
  $("battxt").textContent = txt + ` · 1 hình = ${40 / FIG} xe`;
}

let dirty = true, bgDirty = true;
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false); bgRenderer.setSize(w, h, false);
  const a = w / h;
  if (Math.abs(a - ASPECT) > 0.01 || !AZ.length) { ASPECT = a; AZ = VIEWS.map(azFor); }
  applyView();
}
function loop() {
  if (bgDirty) { bgDirty = false; bgRenderer.render(bgScene, cam); }
  if (dirty) { dirty = false; renderer.render(scene, cam); placeOverlays(); }
  requestAnimationFrame(loop);
}

// ---------- chiếu ra màn hình ----------
const tmpB = new THREE.Box3(), tmpV = new THREE.Vector3();
function screenBox(obj, part) {
  const out = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
  obj.updateMatrixWorld(true);
  obj.traverseVisible(m => {
    if (!m.isMesh || (part && m.userData.part !== part)) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    tmpB.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
    for (let k = 0; k < 8; k++) {
      tmpV.set(k & 1 ? tmpB.max.x : tmpB.min.x, k & 2 ? tmpB.max.y : tmpB.min.y, k & 4 ? tmpB.max.z : tmpB.min.z).project(cam);
      const x = (tmpV.x + 1) / 2 * stage.clientWidth, y = (1 - tmpV.y) / 2 * stage.clientHeight;
      out.x0 = Math.min(out.x0, x); out.x1 = Math.max(out.x1, x); out.y0 = Math.min(out.y0, y); out.y1 = Math.max(out.y1, y);
    }
  });
  return out;
}
function screenPt(obj, local) { const v = (local || new THREE.Vector3()).clone(); obj.updateMatrixWorld(true); obj.localToWorld(v).project(cam); return { x: (v.x + 1) / 2 * stage.clientWidth, y: (1 - v.y) / 2 * stage.clientHeight }; }
const pxToWorld = () => (cam.right - cam.left) / cam.zoom / stage.clientWidth;

// ======================= Ô THÔNG TIN QUANH XE =======================
// Trái: thân / nòng / tháp trên (lướt ngang trên ô hoặc trên chính linh kiện để đổi). Phải: đạn nòng, đạn tháp trên (lướt dọc), khung.
const co = {};
function mkCo(id, side, top) {
  const el = document.createElement("div"); el.className = "co " + side; el.style.top = top; $("cos").appendChild(el); co[id] = el; return el;
}
// một ô cho mỗi chỗ gắn của lớp đang soạn; đổi lớp thì dựng lại
function mkCos() {
  for (const k in co) delete co[k];
  $("cos").innerHTML = "";
  C.keys.forEach((k, i) => {
    const el = mkCo(k, "left", (4 + i * 18) + "%");
    el.addEventListener("pointerdown", e => startDrag(e, k, el));
    el.addEventListener("pointermove", moveDrag); el.addEventListener("pointerup", endDrag); el.addEventListener("pointercancel", endDrag);
  });
  coKey = ""; coFirst = true;
}
// Bố trí ba ô vào chỗ trống quanh xe (không cố định một cột): thử mọi chỗ trên lưới 20 px,
// phạt chỗ đè lên xe / ký hiệu / thanh dưới, cộng quãng tới điểm neo của linh kiện; ba ô không chồng nhau.
// Chỉ xếp lại khi đổi góc nhìn, cỡ khung hay chiều cao ô, để ô không nhảy khi đang lướt.
let coKey = "";
function layoutCos(pts) {
  const W = stage.clientWidth, H = stage.clientHeight, ids = Object.keys(co).filter(id => pts[id]);
  const size = ids.map(id => [co[id].offsetWidth, co[id].offsetHeight]);
  const key = [C.id, view.v, W, H, ...size.flat()].join(",");
  if (key === coKey) return; coKey = key;
  // chướng ngại: từng khối của xe chiếu lên màn hình, ô ký hiệu, cụm thanh góc nhìn / chế độ
  const obs = [];
  C.root.updateMatrixWorld(true);
  C.root.traverseVisible(m => {
    if (!m.isMesh) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const wb = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld), sz = wb.getSize(new THREE.Vector3());
    // khối dài (thân tàu) chiếu ra một hình chữ nhật chéo rất to: cắt thành từng lát 1 m dọc chiều dài để chỉ chặn đúng chỗ có thân
    const n = Math.max(1, Math.ceil(sz.x / 1.0));
    for (let i = 0; i < n; i++) {
      const sl = wb.clone(); sl.min.x = wb.min.x + sz.x * i / n; sl.max.x = wb.min.x + sz.x * (i + 1) / n;
      const o = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
      for (let k = 0; k < 8; k++) {
        tmpV.set(k & 1 ? sl.max.x : sl.min.x, k & 2 ? sl.max.y : sl.min.y, k & 4 ? sl.max.z : sl.min.z).project(cam);
        const x = (tmpV.x + 1) / 2 * W, y = (1 - tmpV.y) / 2 * H;
        o.x0 = Math.min(o.x0, x); o.x1 = Math.max(o.x1, x); o.y0 = Math.min(o.y0, y); o.y1 = Math.max(o.y1, y);
      }
      if (o.x1 > o.x0) obs.push([o.x0, o.y0, o.x1, o.y1, 1]);
    }
  });
  const sr = stage.getBoundingClientRect(), rel = el => { const r = el.getBoundingClientRect(); return [r.left - sr.left - 8, r.top - sr.top - 8, r.right - sr.left + 8, r.bottom - sr.top + 8, 40]; };
  for (const el of [$("sym"), document.querySelector(".hreels")]) if (el) obs.push(rel(el));
  const ov = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const cost = (r, id, placed) => {
    // ô đè nhau: phạt rất nặng nhưng không cấm hẳn, để khung chật (nhiều ô, màn hình nhỏ) vẫn xếp được
    let c = 0; for (const q of placed) { const o = ov([r[0] - 26, r[1] - 10, r[2] + 26, r[3] + 10], q); if (o) c += 1e4 + o * 5; } for (const o of obs) c += ov(r, o) * o[4] * (C.id === "ship" ? 0.6 : 0.2);
    const p = pts[id], cx = Math.max(r[0], Math.min(p.x, r[2])), cy = Math.max(r[1], Math.min(p.y, r[3]));
    return c + Math.hypot(p.x - cx, p.y - cy);
  };
  let best = null, bestC = Infinity;
  // thứ tự đặt ô: 3 ô thì thử đủ 6 cách; nhiều hơn thì thử theo vài cách sắp xếp điểm neo
  const idx = ids.map((_, i) => i), by = f => idx.slice().sort((a, b) => f(a) - f(b));
  const orders = ids.length <= 3 ? [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(o => o.filter(i => i < ids.length))
    : [idx, idx.slice().reverse(), by(i => pts[ids[i]].x), by(i => -pts[ids[i]].x), by(i => pts[ids[i]].y), by(i => -pts[ids[i]].y)];
  for (const ord of orders) {
    const placed = [], out = {}; let tot = 0;
    for (const i of ord) {
      const [w, h] = size[i]; let bc = Infinity, br = null;
      for (let y = 8; y + h <= H - 8; y += 20) for (let x = 10; x + w <= W - 10; x += 20) {
        const r = [x, y, x + w, y + h], c = cost(r, ids[i], placed); if (c < bc) { bc = c; br = r; }
      }
      if (!br) { tot = Infinity; break; } placed.push(br); out[ids[i]] = br; tot += bc;
    }
    if (tot < bestC) { bestC = tot; best = out; }
  }
  if (best) moveCos(best);
}
// Ô trượt mượt tới chỗ mới (0,3 s); mỗi khung hình vẽ lại dây nối nên dây luôn bám theo ô.
let coTw = 0, coFirst = true;
function moveCos(target) {
  const from = {}; for (const id in target) from[id] = [co[id].offsetLeft, co[id].offsetTop];
  const set = t => { for (const id in target) { const [x0, y0] = from[id], [x1, y1] = target[id]; co[id].style.left = (x0 + (x1 - x0) * t) + "px"; co[id].style.top = (y0 + (y1 - y0) * t) + "px"; } };
  cancelAnimationFrame(coTw);
  if (coFirst) { coFirst = false; set(1); return; }   // lần đầu mở trang thì đặt thẳng, không trượt
  const t0 = performance.now();
  const step = now => { const t = Math.min(1, (now - t0) / 300), e = 1 - Math.pow(1 - t, 3); set(e); drawWires(); if (t < 1) coTw = requestAnimationFrame(step); };
  coTw = requestAnimationFrame(step);
}
// ô đạn không còn trên khung ráp: chọn đạn bằng thanh cuộn ngang ngay dưới khung vũ khí ở cột phải
// Kiểu chung của mọi thanh cuộn ngang: ô giữa to nhất, càng ra hai đầu càng nhỏ và mờ dần, không viền.
// off = khoảng cách (tính bằng ô) từ ô tới giữa thanh, có thể lẻ khi đang lướt.
// Kiểu chung của thanh cuộn ngang: hai món bên giữ cỡ thường (s), món giữa phóng to (c, mặc định 1,8 lần);
// vị trí giãn theo cỡ để món giữa to không đè lên hai món bên.
const reelLook = (off, s = 1, c = 1.8 * s, cy = c) => { const a = Math.min(Math.abs(off), 2.5); const sc = a < 1 ? c + (s - c) * a : s * (1 - 0.12 * (a - 1)), sy = a < 1 ? cy + (s - cy) * a : sc; return `transform:scale(${sc.toFixed(3)},${sy.toFixed(3)});opacity:${Math.max(0, a < 1 ? 1 - 0.3 * a : 0.7 - 0.45 * (a - 1)).toFixed(2)};z-index:${10 - Math.round(a * 2)}`; };
const reelX = (off, cell, s = 1, c = 1.8 * s) => { const a = Math.abs(off), gap = (c + s) / 2 * cell; return Math.sign(off) * (a < 1 ? a * gap : gap + (a - 1) * s * cell * 1.05); };
// hàng tên linh kiện là một thanh cuộn ngang (như thanh góc nhìn): ô giữa là linh kiện đang lắp,
// hai bên lộ mờ linh kiện kế tiếp → nhìn là biết lướt ngang được; khi lướt, thanh chạy theo ngón tay.
const PCELL = 96;
// ảnh nhỏ của từng linh kiện: chụp chính mô hình 3D trong kho một lần lúc mở trang, cùng góc nhìn 8 giờ
const partImgs = { titan: { hull: [], gun: [], roof: [] }, ship: {} };
let partImg = partImgs.titan;
function buildPartImgs() {
  const c = document.createElement("canvas"); c.width = 192; c.height = 96;
  const R = mkRenderer(c, false); R.setPixelRatio(1); R.setSize(192, 96, false); R.toneMappingExposure = 1.45;
  const S = new THREE.Scene(); S.add(new THREE.HemisphereLight(0xe2f2ee, 0x10302e, 1.3));
  const L = new THREE.DirectionalLight(0xfff2de, 2.6); S.add(L);
  const rimL = new THREE.DirectionalLight(0xcff6ff, 1.4); S.add(rimL);
  const C = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 500), el = VIEWS[0].elev * Math.PI / 180, az = AZ[0];
  const dir = new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
  const snap = obj => {
    obj.visible = true; obj.position.set(0, 0, 0); S.add(obj); obj.updateMatrixWorld(true);
    const b = new THREE.Box3(); obj.traverseVisible(m => { if (m.isMesh) b.expandByObject(m); });
    const ctr = b.getCenter(new THREE.Vector3());
    C.position.copy(ctr).addScaledVector(dir, 100); C.lookAt(ctr); C.updateMatrixWorld(true);
    // khung ôm sát: chiếu từng đỉnh của các khối đang hiện vào mặt phẳng máy quay
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const q = new THREE.Vector3();
    obj.traverseVisible(m => {
      if (!m.isMesh) return; const P = m.geometry.attributes.position;
      for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).applyMatrix4(C.matrixWorldInverse); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
    });
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; let hx = (x1 - x0) / 2, hy = (y1 - y0) / 2;
    hx = Math.max(hx, hy * 2) * 1.06; hy = hx / 2;
    Object.assign(C, { left: mx - hx, right: mx + hx, top: my + hy, bottom: my - hy }); C.updateProjectionMatrix();
    L.position.copy(ctr).add(new THREE.Vector3(-6, 12, 8)); L.target.position.copy(ctr); S.add(L.target);
    rimL.position.copy(ctr).addScaledVector(dir, -20).add(new THREE.Vector3(0, 8, 0)); rimL.target.position.copy(ctr); S.add(rimL.target);
    R.render(S, C); S.remove(obj); return c.toDataURL();
  };
  const T = partImgs.titan;
  HULLS.forEach((_, i) => T.hull[i] = snap(cache.hull[i].clone()));
  GUNS.forEach((_, g) => { const t = cache.gun[g].G.clone(); t.traverse(o => { if (o.userData.roofIdx !== undefined) o.visible = false; }); T.gun[g] = snap(t); });
  ROOFS.forEach((r, i) => T.roof[i] = r.id === "none" ? null : snap(cache.roof[0][i].clone()));
  // tàu: ảnh của cả cụm (đủ số bệ của chỗ gắn), để nhìn là thấy hệ số 2x / 3x
  for (const x of SHIP_SLOTS) partImgs.ship[x.k] = x.opts.map((o, i) => o.id === "none" ? null : snap(shipCache[x.k][i].clone()));
  R.dispose();
}
function prHTML() { return `<div class="pr"><div class="frame"></div><div class="strip"></div></div>`; }
function drawPartReel(k, pos) {
  const el = co[k] && co[k].querySelector(".pr .strip"); if (!el) return;
  const L = PARTS[k], n = L.length, base = Math.round(pos), w = el.parentElement.clientWidth || 162, cx = (w - PCELL) / 2;
  let h = "";
  for (let j = -2; j <= 2; j++) {
    const off = j - (pos - base), near = Math.max(0, 1 - Math.abs(off));
    h += `<div class="cell" style="left:${cx + reelX(off, PCELL, 0.78, 1.0)}px;${reelLook(off, 0.78, 1.64)}">${cellArt(k, ((base + j) % n + n) % n)}</div>`;
  }
  el.innerHTML = h;
}
function cellArt(k, i) {
  const src = partImg[k][i], nm = PARTS[k][i].name;
  return src ? `<img src="${src}" alt="${nm}" title="${nm}" draggable="false">` : `<span class="emp" title="${nm}"></span>`;
}
function dotsHTML(k) { const d = D(); return PARTS[k].map((_, i) => `<i class="${i === d[k] ? "on" : ""}"></i>`).join(""); }
const km = m => (m / 1000).toLocaleString("vi-VN") + " km";
// đầu ô của tàu: chip loại chỗ (màu theo loại) + hệ số, thay cho hình xe nhỏ của Titan
const slotChip = x => `<span class="sc" style="--c:${SLOT_COL[x.type]}">${x.type} <b>${x.mult}×</b></span>`;
function fillCos() {
  const d = D();
  if (C.id === "ship") {
    for (const x of SHIP_SLOTS) {
      const p = partOf(d, x.k);
      co[x.k].innerHTML = `<div class="h">${slotChip(x)}<span class="dots">${dotsHTML(x.k)}</span></div>${prHTML()}<div class="ld"><b>${p.name}</b>${p.barrels ? `<span>${x.mult} × ${p.barrels} ${p.store === "Đạn" ? "nòng" : "ống"}</span>` : ""}</div>`;
    }
  } else {
    const s = stats(d), g = s.g, r = s.r, h = s.h;
    co.hull.innerHTML = `<div class="h"><span class="hi" title="Thân">${PART_ICON.hull}</span><span class="dots">${dotsHTML("hull")}</span></div>${prHTML()}<div class="ld"><b>${h.name}</b></div>`;
    co.gun.innerHTML = `<div class="h"><span class="hi" title="Nòng">${PART_ICON.gun}</span><span class="dots">${dotsHTML("gun")}</span></div>${prHTML()}${loadRow(g)}`;
    co.roof.innerHTML = `<div class="h"><span class="hi" title="Tháp trên">${PART_ICON.roof}</span><span class="dots">${dotsHTML("roof")}</span></div>${prHTML()}${loadRow(r)}`;
  }
  for (const k of C.keys) drawPartReel(k, d[k]);
}
// dây nối ô → linh kiện
function placeOverlays() {
  stage.classList.toggle("bat", view.mode === 1);
  if (view.mode === 1) return;
  let pts;
  if (C.id === "ship") {
    // neo của mỗi chỗ gắn: tâm các bệ của cụm, nhấc lên nửa mét
    pts = {};
    for (const x of SHIP_SLOTS) { const c = x.at.reduce((a, q) => [a[0] + q[0] / x.at.length, a[1] + q[1] / x.at.length, a[2] + q[2] / x.at.length], [0, 0, 0]); pts[x.k] = screenPt(shipRoot, new THREE.Vector3(c[0], c[1] + 0.45, c[2])); }
  } else {
    const hb = screenBox(live.hull, "hull");
    pts = {
      hull: { x: (hb.x0 + hb.x1) / 2 - (hb.x1 - hb.x0) * 0.15, y: hb.y1 - (hb.y1 - hb.y0) * 0.3 },
      gun: screenPt(live.turret, new THREE.Vector3(0, 0.4, 0)),
      roof: screenPt(live.roof, new THREE.Vector3(0, 0.4, 0)),
    };
  }
  lastPts = pts; layoutCos(pts); drawWires();
}
let lastPts = null;
function drawWires() {
  const pts = lastPts, W = stage.clientWidth; if (!pts) return;
  let svg = "";
  for (const id in co) {
    const el = co[id], p = pts[id]; if (!p) continue;
    // dây đi thẳng từ điểm gần neo nhất trên mép ô tới linh kiện, vì ô giờ có thể ở bất kỳ phía nào của xe
    const x = Math.max(el.offsetLeft, Math.min(p.x, el.offsetLeft + el.offsetWidth)), y = Math.max(el.offsetTop, Math.min(p.y, el.offsetTop + el.offsetHeight));
    svg += `<line x1="${x}" y1="${y}" x2="${p.x}" y2="${p.y}" stroke="#3fd6c0" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="2.5" fill="#3fd6c0"/><circle cx="${p.x}" cy="${p.y}" r="3.5" fill="#0a2422" stroke="#3fd6c0" stroke-width="1.5"/>`;
    // điểm neo của linh kiện đổi được có ‹ › hai bên: đánh dấu ngay trên xe rằng chỗ này lướt ngang được
    if (PARTS[id] && !D().locked) svg += `<g class="chev" transform="translate(${p.x},${p.y})"><path d="M-10 -7 L-17 0 L-10 7" /><path d="M10 -7 L17 0 L10 7" /></g>`;
  }
  $("wires").setAttribute("viewBox", `0 0 ${W} ${stage.clientHeight}`);
  $("wires").innerHTML = svg;
}
function shellSVG(a, w = 30) {
  const c = a.col || "#cfd8d6"; let body;
  if (a.shape === "dart") body = `<path d="M4 9 L30 9 L38 12 L30 15 L4 15 Z" fill="${c}"/><path d="M4 6 L10 9 L10 15 L4 18 Z" fill="#888"/>`;
  else if (a.shape === "round") body = `<rect x="4" y="7" width="22" height="10" fill="#b89a5a"/><path d="M26 7 Q40 12 26 17 Z" fill="${c}"/>`;
  else if (a.shape === "missile") body = `<rect x="6" y="9" width="26" height="6" rx="1" fill="${c}"/><path d="M32 9 Q40 12 32 15 Z" fill="#e0604f"/><path d="M6 9 L2 5 H9 L11 9 Z M6 15 L2 19 H9 L11 15 Z" fill="#8a9a98"/>`;
  else if (a.shape === "bullet") body = `<rect x="6" y="8.5" width="18" height="7" fill="#b89a5a"/><path d="M24 8.5 Q36 12 24 15.5 Z" fill="${c}"/><rect x="2" y="8.5" width="4" height="7" fill="#b89a5a"/>`;
  else body = `<rect x="4" y="7" width="22" height="10" fill="#b89a5a"/><path d="M26 7 L36 9 L36 15 L26 17 Z" fill="${c}"/>`;
  const base = a.shape === "missile" || a.shape === "bullet" ? "" : `<rect x="4" y="7" width="3" height="10" fill="#6b5a33"/>`;
  return `<svg width="${w}" height="${w * 24 / 42}" viewBox="0 0 42 24">${body}${base}</svg>`;
}
// ======================= LƯỚT ĐỔI LINH KIỆN =======================
const ray = new THREE.Raycaster();
let drag = null, animating = false;
function pickPart(e) {
  const r = cv.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const hit = ray.intersectObjects([C.root], true).find(h => PARTS[h.object.userData.part] && shown(h.object));
  return hit ? hit.object.userData.part : null;
}
const neighborIdx = (k, dir) => { const len = PARTS[k].length; return (D()[k] + dir + len) % len; };
function moveBy(obj, baseLocal, worldDelta) {
  const par = obj.parent; par.updateMatrixWorld(true);
  const w = par.localToWorld(baseLocal.clone()).add(worldDelta);
  obj.position.copy(par.worldToLocal(w));
}
function setOffset(k, px) {
  const d = D(), W = stage.clientWidth, dir = px < 0 ? 1 : -1;
  drawPartReel(k, d[k] - px / W);
  moveBy(objOf(k, d[k]), C.base[k], camRight.clone().multiplyScalar(px * pxToWorld()));
  const ni = neighborIdx(k, dir);
  if (drag.ghostIdx !== undefined && (drag.ghostIdx !== ni || px === 0)) hideGhost();
  if (px !== 0) {
    const g = objOf(k, ni); g.visible = true; drag.ghostIdx = ni;
    moveBy(g, C.base[k], camRight.clone().multiplyScalar((px + dir * W) * pxToWorld()));
  }
  dirty = true;
}
function hideGhost() { if (drag && drag.ghostIdx !== undefined) { const g = objOf(drag.k, drag.ghostIdx); g.visible = false; g.position.copy(C.base[drag.k]); drag.ghostIdx = undefined; } }
function dropGhost() { hideGhost(); }
function animateTo(k, from, to, done) {
  animating = true; const t0 = performance.now(), dur = 230;
  function step(now) {
    const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 3);
    setOffset(k, from + (to - from) * e);
    if (t < 1) requestAnimationFrame(step); else { animating = false; done && done(); }
  }
  requestAnimationFrame(step);
}
function commitPart(k, dir) {
  const d = D();
  d[k] = neighborIdx(k, dir);
  hideGhost(); drag = null;
  assemble(d); refreshInfo(false);
}
function startDrag(e, k, el) {
  if (animating || !k) return;
  if (view.mode === 1) { toast("Chế độ tiểu đoàn chỉ để xem. Lướt chế độ về Đơn vị để ráp xe."); return; }
  drag = { k, el, x0: e.clientX, y0: e.clientY, pid: e.pointerId, mode: null, px: 0 };
}
function moveDrag(e) {
  if (!drag || e.pointerId !== drag.pid) return;
  const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
  if (!drag.mode) {
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
    drag.mode = Math.abs(dx) > Math.abs(dy) ? "h" : "v";
    if (drag.mode === "h") {
      if (D().locked) { toast("Đã khóa. Lướt thanh khóa về trái để sửa."); drag = null; return; }
      try { drag.el.setPointerCapture(drag.pid); } catch (_) { } cv.classList.add("drag"); co[drag.k].classList.add("act");
    } else { drag = null; return; }
  }
  drag.px = dx; setOffset(drag.k, dx);
}
function endDrag(e) {
  if (!drag || e.pointerId !== drag.pid) return;
  cv.classList.remove("drag"); for (const id in co) co[id].classList.remove("act");
  if (drag.mode !== "h") { drag = null; return; }
  const k = drag.k, px = drag.px, W = stage.clientWidth;
  if (Math.abs(px) > Math.min(W * 0.08, 70)) { const dir = px < 0 ? 1 : -1; animateTo(k, px, -dir * W, () => commitPart(k, dir)); }
  else animateTo(k, px, 0, () => { dropGhost(); drag = null; dirty = true; });
}
cv.addEventListener("pointerdown", e => startDrag(e, pickPart(e), cv));
cv.addEventListener("pointermove", moveDrag); cv.addEventListener("pointerup", endDrag); cv.addEventListener("pointercancel", endDrag);

// ======================= BẢNG PHẢI =======================
let toastT = 0;
function toast(s) { const t = $("toast"); t.textContent = s; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 1800); }
// dấu vũ trang của một biến thể, vẽ trong hệ tọa độ khung chính (x 8..56, y 14..46)
function weaponMarks(d) {
  const g = partOf(d, "gun").id, r = partOf(d, "roof").id, h = partOf(d, "hull").id; let m = "";
  if (g === "g152") m += `<circle cx="32" cy="30" r="3" fill="#0d1620"/>`;
  if (g === "atgm") m += `<path d="M22 41 L32 34 L42 41" fill="none" stroke="#0d1620" stroke-width="2"/>`;
  if (g === "g40") m += `<line x1="17" y1="30" x2="47" y2="30" stroke="#0d1620" stroke-width="1.6"/>`;
  if (r === "aa" || r === "sam") m += `<path d="M18 21 Q32 12 46 21" fill="none" stroke="#0d1620" stroke-width="2"/>`;
  if (r === "sam") m += `<circle cx="32" cy="17" r="1.8" fill="#0d1620"/>`;
  if (h !== "std") m += `<line x1="8" y1="45" x2="56" y2="45" stroke="#0d1620" stroke-width="${h === "era" ? 4 : 2}" ${h === "cage" ? 'stroke-dasharray="3 2"' : ""}/>`;
  return m;
}
const OVAL = `<ellipse cx="32" cy="30" rx="15" ry="7" fill="none" stroke="#0d1620" stroke-width="2"/>`;
// Ký hiệu tiểu đoàn. Một loại xe: khung chính mang luôn dấu vũ trang.
// Hai, ba loại xe: khung chính chỉ còn phân lớp (bầu dục thiết giáp, "II"); mỗi loại xe là một khung thứ cấp
// nhỏ bên dưới, viền màu theo khúc của nó trên thanh chia, mang dấu vũ trang của loại đó.
function unitSymbol(list) {
  let m = `<rect x="8" y="14" width="48" height="32" fill="#8fc3f0" stroke="#0d1620" stroke-width="2"/>`;
  m += `<text x="32" y="11" text-anchor="middle" font-size="10" font-weight="700" fill="#e3efe9" font-family="Segoe UI,Arial">II</text>` + OVAL;
  if (list.length === 1) m = `<g transform="translate(0,8)">${m}${weaponMarks(list[0].d)}</g>`;
  else {
    const gap = 4, w = Math.min(30, (62 - gap * (list.length - 1)) / list.length), x0 = 32 - (list.length * w + (list.length - 1) * gap) / 2;
    list.forEach(({ d, color }, i) => {
      const x = x0 + i * (w + gap), sc = w / 48;
      m += `<g transform="translate(${x},53)"><rect x="0" y="0" width="${w}" height="${32 * sc}" fill="#8fc3f0" stroke="${color}" stroke-width="2"/>`
        + `<g transform="scale(${sc}) translate(-8,-14)">${OVAL}${weaponMarks(d)}</g></g>`;
    });
  }
  return `<svg viewBox="0 0 64 74">${m}</svg>`;
}
const ICON = {
  hp: `<path d="M12 21 L3 12 A5 5 0 0 1 12 6 A5 5 0 0 1 21 12 Z" fill="#e0604f"/>`,
  armor: `<path d="M12 2 L21 6 V12 C21 17 17 20 12 22 C7 20 3 17 3 12 V6 Z" fill="#6ac3e6"/>`,
  spd: `<path d="M3 6 L11 12 L3 18 Z M12 6 L20 12 L12 18 Z" fill="#7fe0a0"/>`,
  fuel: `<path d="M6 3 H15 V21 H6 Z M15 8 L19 10 V18" fill="#c9b37a" stroke="#c9b37a" stroke-width="1.5"/>`,
  cost: `<rect x="4" y="4" width="16" height="16" rx="3" fill="#e3b250"/><text x="12" y="16" text-anchor="middle" font-size="11" font-weight="700" fill="#3a2a08">$</text>`,
  range: `<circle cx="12" cy="12" r="8" fill="none" stroke="#3fd6c0" stroke-width="2"/><circle cx="12" cy="12" r="2.5" fill="#3fd6c0"/>`,
};
const icon = k => `<svg width="22" height="22" viewBox="0 0 24 24">${ICON[k]}</svg>`;
// ---------- hình minh họa cho khung trang bị (ít chữ) ----------
const pips = n => `<span class="pips">${"<i></i>".repeat(n)}</span>`;
function loadRow(p) { return `<div class="ld"><b>${p.name}</b>${p.slots ? `${pips(p.slots)}<span>${String(p.mass).replace(".", ",")} t</span>` : ""}</div>`; }
// hình nhìn ngang của từng vũ khí (64 × 24)
const WEAPON_ART = {
  g120: `<path d="M3 10 H22 L27 13 V19 H3 Z"/><rect x="26" y="12" width="35" height="3"/><rect x="41" y="11" width="6" height="5"/>`,
  g152: `<path d="M2 8 H24 L30 12 V20 H2 Z"/><rect x="29" y="11" width="27" height="5"/><rect x="55" y="9.5" width="7" height="8"/>`,
  g40: `<path d="M6 12 H20 L23 14 V19 H6 Z"/><rect x="22" y="13.5" width="38" height="2"/><rect x="8" y="7" width="8" height="5"/>`,
  atgm: `<path d="M8 17 L40 5 L44 12 L12 22 Z"/><path d="M44 8 L58 3 L59 5 L45 10 Z"/><rect x="4" y="18" width="16" height="3"/>`,
  mg: `<rect x="10" y="10" width="20" height="5"/><rect x="29" y="11.5" width="30" height="2"/><path d="M16 15 L10 22 M20 15 L26 22" stroke-width="2"/><rect x="14" y="5" width="8" height="5"/>`,
  aa: `<path d="M6 15 H26 V21 H6 Z"/><path d="M16 15 L50 2 L51 4 L18 17 Z"/><path d="M18 17 L55 7 L56 9 L20 19 Z"/>`,
  tt3: `<rect x="6" y="6" width="46" height="3.6" rx="1.6"/><rect x="6" y="10.6" width="46" height="3.6" rx="1.6"/><rect x="6" y="15.2" width="46" height="3.6" rx="1.6"/><rect x="24" y="19" width="12" height="3"/>`,
  tt4: `<rect x="4" y="4" width="54" height="3.2" rx="1.5"/><rect x="4" y="8.2" width="54" height="3.2" rx="1.5"/><rect x="4" y="12.4" width="54" height="3.2" rx="1.5"/><rect x="4" y="16.6" width="54" height="3.2" rx="1.5"/><rect x="24" y="20" width="12" height="3"/>`,
  n3: `<path d="M4 11 H24 L30 14 V20 H4 Z"/><rect x="29" y="13" width="31" height="2.2"/><rect x="29" y="16" width="31" height="1.6" class="h"/>`,
  n2: `<path d="M2 9 H24 L31 13 V21 H2 Z"/><rect x="30" y="12" width="31" height="3.4"/><rect x="30" y="16.4" width="31" height="2.6" class="h"/>`,
  n1: `<path d="M10 12 H26 L30 15 V20 H10 Z"/><rect x="29" y="14.5" width="26" height="2"/>`,
  aa2: `<path d="M8 15 H26 V21 H8 Z"/><rect x="24" y="9" width="3" height="10"/><path d="M18 14 L50 4 L51 6 L19 16 Z"/><path d="M19 17 L54 8 L55 10 L21 19 Z"/>`,
  ciws: `<rect x="12" y="13" width="18" height="9"/><path d="M13 13 V7 Q21 1 29 7 V13 Z"/><rect x="29" y="9" width="27" height="4"/>`,
  rim: `<rect x="22" y="16" width="10" height="6"/><g transform="rotate(-14 30 12)"><rect x="10" y="6" width="38" height="11" rx="1"/><circle cx="46" cy="9" r="1.6" class="h"/><circle cx="46" cy="14" r="1.6" class="h"/></g>`,
  vls: `<rect x="6" y="13" width="52" height="8"/><rect x="9" y="10" width="9" height="3"/><rect x="21" y="10" width="9" height="3"/><rect x="33" y="10" width="9" height="3"/><rect x="45" y="10" width="9" height="3"/>`,
  ash: `<rect x="20" y="17" width="10" height="5"/><g transform="rotate(-14 32 12)"><rect x="6" y="6" width="50" height="4.6"/><rect x="6" y="11.6" width="50" height="4.6"/></g>`,
  cru: `<rect x="20" y="17" width="10" height="5"/><g transform="rotate(-20 32 12)"><rect x="4" y="7" width="56" height="8" rx="1"/></g>`,
  sam: `<rect x="8" y="6" width="44" height="14" rx="1"/><circle cx="17" cy="13" r="3.5" class="h"/><circle cx="26" cy="13" r="3.5" class="h"/><circle cx="35" cy="13" r="3.5" class="h"/><circle cx="44" cy="13" r="3.5" class="h"/>`,
};
// biểu tượng 5 loại mục tiêu (20 × 16), tô theo mức hiệu quả
const TARGET_ART = [
  `<circle cx="10" cy="3.5" r="2.5"/><path d="M6 7 H14 L13 12 H11 V16 H9 V12 H7 Z"/>`,
  `<path d="M2 8 L5 4 H13 L17 8 H19 V12 H1 V8 Z"/><circle cx="5.5" cy="13" r="2.2"/><circle cx="14.5" cy="13" r="2.2"/>`,
  `<rect x="5" y="4" width="8" height="4"/><rect x="12" y="5.2" width="8" height="1.6"/><path d="M1 8 H18 L16 14 H3 Z"/>`,
  `<path d="M2 14 V9 A8 6 0 0 1 18 9 V14 Z"/><rect x="6" y="9" width="8" height="1.6" class="h"/>`,
  `<rect x="2" y="2" width="16" height="1.4"/><rect x="9.3" y="3" width="1.4" height="3"/><path d="M5 6 H14 L17 9 L14 12 H7 L5 9 Z"/><path d="M16 8.5 H20 V10 H16 Z"/>`,
];
const seg = (n, of = 5) => `<span class="seg5">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`;
const rpmLevel = r => r <= 6 ? 1 : r <= 12 ? 2 : r <= 60 ? 3 : r <= 300 ? 4 : 5;
const MI = {
  dmg: `<svg viewBox="0 0 16 16"><path d="M8 1 L9.6 6 L15 6.2 L10.6 9.3 L12.2 14.6 L8 11.4 L3.8 14.6 L5.4 9.3 L1 6.2 L6.4 6 Z"/></svg>`,
  rng: `<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke-width="1.6"/><circle cx="8" cy="8" r="2"/></svg>`,
  rof: `<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.2" fill="none" stroke-width="1.6"/><path d="M8 4 V8 L11 10" fill="none" stroke-width="1.6"/></svg>`,
};
const artId = p => C.id === "ship" && p.id === "sam" ? "vls" : p.id;
function eqBlock(d, k) {
  const p = partOf(d, k), sl = C.slot ? C.slot[k] : null;
  if (p.id === "none") return `<div class="eq empty"><div class="eqh"><svg class="wa" viewBox="0 0 64 24"><rect x="8" y="10" width="48" height="6" rx="1" fill="none" stroke-dasharray="3 3"/></svg><b>${sl ? `${sl.type} ${sl.mult}× trống` : "Tháp trên trống"}</b></div></div>`;
  const e = effOf(d, k), a = p.ammo || null;
  // tàu: vũ khí có tỉ lệ hụt thì ghi tỉ lệ trúng; tên lửa đuổi thì ghi "đuổi", tên lửa lớn thêm "bị chặn được"
  const hit = !sl ? "" : p.guided ? `<i class="hit g">đuổi${p.big ? " · bị chặn được" : ""}</i>` : `<i class="hit">trúng ~${Math.round(p.hit * 100)}%</i>`;
  return `<div class="eq">
    <div class="eqh"><svg class="wa" viewBox="0 0 64 24">${WEAPON_ART[artId(p)]}</svg><div class="nm"><b>${sl ? `<em class="mx">${sl.mult}×</em> ` : ""}${p.name}</b><span class="am">${a ? shellSVG(a) : ""}${a ? a.name : p.fixed}${hit}</span></div>${sl ? "" : pips(p.slots)}</div>
    <div class="mt">
      <span title="Sát thương ${p.dmg}">${MI.dmg}${seg(Math.ceil(p.dmg / 20))}</span>
      <span title="Tầm ${km(p.range)}">${MI.rng}<span class="rbar"><i style="width:${Math.min(100, p.range / 40)}%"></i></span><em>${km(p.range)}</em></span>
      <span title="Nhịp bắn ${p.rof}">${MI.rof}${seg(rpmLevel(p.rpm))}</span>
    </div>
    <div class="tg">${C.targets.map((t, i) => `<svg class="l${e[i]}" viewBox="0 0 20 16"><title>${t}</title>${TART()[i]}</svg>`).join("")}</div>
</div>`;
}
// Chế độ Đơn vị: ký hiệu và tab của xe đang soạn. Chế độ Tiểu đoàn: của cả tiểu đoàn theo thanh chia
// (ký hiệu nhiều khung thứ cấp, tab gộp của mọi loại xe trong tiểu đoàn).
function battalionTypes() {
  const L = lockedList();
  if (view.mode !== 1 || !L.length) return [{ d: D(), color: "#8fc3f0" }];
  if (split.length !== L.length) buildSplit();
  return L.map((d, i) => ({ d, color: SEG_COLORS[i], n: split[i] })).filter(x => x.n > 0);
}
// hồ sơ năng lực: 5 trục là 5 loại mục tiêu, giá trị = mức hiệu quả cao nhất trong các vũ khí của xe.
// Tiểu đoàn trộn: mỗi loại xe một đa giác, màu theo khúc của nó trên thanh chia.
function radarSVG(list) {
  const W = 230, H = 190, cx = W / 2, cy = 102, R = 68, n = 5;
  const pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  const poly = r => Array.from({ length: n }, (_, i) => pt(i, r).map(v => v.toFixed(1)).join(",")).join(" ");
  let g = "";
  for (let l = 1; l <= 3; l++) g += `<polygon points="${poly(R * l / 3)}" fill="none" stroke="#3fd6c0${l === 3 ? "55" : "22"}" stroke-width="1"/>`;
  for (let i = 0; i < n; i++) { const [x, y] = pt(i, R); g += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#3fd6c022"/>`; }
  for (const { d, color } of list) {
    const v = C.targets.map((_, i) => Math.max(...C.wkeys.map(k => (effOf(d, k) || [0, 0, 0, 0, 0])[i])));
    const pts = v.map((x, i) => pt(i, R * Math.max(0.08, x / 3)).map(q => q.toFixed(1)).join(",")).join(" ");
    const c = list.length > 1 ? color : "#e3b250";
    g += `<polygon points="${pts}" fill="${c}33" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>`;
    v.forEach((x, i) => { const [px, py] = pt(i, R * Math.max(0.08, x / 3)); g += `<circle cx="${px}" cy="${py}" r="2.6" fill="${c}"/>`; });
  }
  for (let i = 0; i < n; i++) { const [x, y] = pt(i, R + 17); g += `<g transform="translate(${x - 10},${y - 8})" fill="#8fb8b0" stroke="#8fb8b0" stroke-width="0"><title>${C.targets[i]}</title>${TART()[i]}</g>`; }
  return `<svg viewBox="0 0 ${W} ${H}">${g}</svg>`;
}
// ký hiệu tàu chiến: khung phe ta, hình thân tàu; dấu theo vũ trang (vòm = phòng không, mũi tên = tên lửa, sóng = ngư lôi, chấm = số tháp pháo hạm)
function shipSymbol(d) {
  let m = `<rect x="8" y="14" width="48" height="32" fill="#8fc3f0" stroke="#0d1620" stroke-width="2"/>`;
  m += `<path d="M13 33 H51 L47 39 H17 Z" fill="none" stroke="#0d1620" stroke-width="2"/><rect x="28" y="28" width="8" height="5" fill="none" stroke="#0d1620" stroke-width="1.6"/>`;
  const ids = C.keys.map(k => partOf(d, k)), has = f => ids.some(f);
  const ef = k => effOf(d, k) || [0, 0, 0, 0, 0];
  if (C.keys.some(k => ef(k)[2] >= 3)) m += `<path d="M24 26 Q32 18 40 26" fill="none" stroke="#0d1620" stroke-width="1.8"/>`;
  if (has(p => p.big)) m += `<path d="M15 29 V20 M12 23 L15 19 L18 23" fill="none" stroke="#0d1620" stroke-width="1.6"/>`;
  if (has(p => p.id === "tt3" || p.id === "tt4")) m += `<path d="M16 43 Q20 41 24 43 T32 43 T40 43 T48 43" fill="none" stroke="#0d1620" stroke-width="1.4"/>`;
  const guns = SHIP_SLOTS.reduce((a, x) => a + (/^n/.test(partOf(d, x.k).id) ? x.mult : 0), 0);
  for (let i = 0; i < guns; i++) m += `<circle cx="${42 + (i % 4) * 3.4}" cy="${20 + Math.floor(i / 4) * 3.4}" r="1.2" fill="#0d1620"/>`;
  return `<svg viewBox="0 0 64 74"><g transform="translate(0,8)">${m}</g></svg>`;
}
function renderSymTabs() {
  const list = battalionTypes(), w = [], h = [];
  $("radar").innerHTML = radarSVG(list);
  for (const { d } of list) { const t = tags(d); t.w.forEach(x => w.includes(x) || w.push(x)); t.h.forEach(x => h.includes(x) || h.push(x)); }
  $("sym").innerHTML = C.id === "ship" ? shipSymbol(D()) : unitSymbol(list);
  $("chips").innerHTML = (w.length ? w : ["Chưa có vai trò"]).map(x => `<span class="chip">${x}</span>`).join("") + h.map(x => `<span class="chip h">${x}</span>`).join("");
}
function refreshInfo(full = true) {
  const d = D(), s = stats(d), t = tags(d);
  renderSymTabs();
  if (document.activeElement !== $("name")) $("name").value = d.name;
  $("clsTxt").textContent = `${C.name} · ${d.origin ? "gốc" : "biến thể"}`;
  if (C.id === "ship") shipPanel(d, s); else titanPanel(d, s);
  fillCos();
  stage.classList.toggle("locked", d.locked);
  setLockUI();
  buildVariants();
  $("nvar").textContent = `${designs.length} biến thể`;
  if (d.origin) updateThumb(C);
  dirty = true;
}
// tàu: sơ đồ chỗ gắn = mỗi chỗ một khối rộng theo hệ số, viền màu theo loại chỗ, có hình bệ đang gắn và "2×"
function shipPanel(d, s) {
  $("slots").innerHTML = SHIP_SLOTS.map(x => { const p = partOf(d, x.k); return `<i class="sl" style="flex:${x.mult};--c:${SLOT_COL[x.type]}" title="${x.type} ${x.mult}×: ${p.name}">${p.id === "none" ? "" : `<svg viewBox="0 0 64 24">${WEAPON_ART[artId(p)]}</svg>`}<em>${x.mult}×</em></i>`; }).join("");
  $("slotTxt").textContent = `${SHIP_SLOTS.length} chỗ`;
  $("massTxt").textContent = `${s.barrels} nòng / ống`;
  $("massBar").style.width = Math.min(100, s.barrels / 60 * 100) + "%"; $("massBar").classList.remove("over");
  $("stats").innerHTML = [["hp", s.h.hp, "Máu"], ["armor", s.h.armor, "Giáp"], ["spd", s.spd, "km/h"], ["fuel", "×" + s.h.fuel, "Dầu"], ["cost", s.cost, "Giá / tàu"], ["range", km(s.range), "Tầm xa nhất"]]
    .map(([k, v, l]) => `<div class="st">${icon(k)}<div><b>${v}</b><span>${l}</span></div></div>`).join("");
  $("eq").innerHTML = SHIP_SLOTS.map(x => eqBlock(d, x.k)).join("");
}
function titanPanel(d, s) {
  // sơ đồ chỗ gắn: mỗi món chiếm một khối rộng đúng số chỗ của nó, có hình vũ khí; chỗ trống để mờ
  const cell = (p, cls) => `<i class="${cls}" style="flex:${p.slots}"><svg viewBox="0 0 64 24">${WEAPON_ART[p.id]}</svg></i>`;
  $("slots").innerHTML = cell(s.g, "g") + (s.r.slots ? cell(s.r, "r") : "") + `<i class="e"></i>`.repeat(Math.max(0, s.h.slots - s.slots));
  $("slotTxt").textContent = `${s.slots}/${s.h.slots}`;
  const mb = $("massBar"); mb.style.width = Math.min(100, s.mass / s.h.cap * 100) + "%"; mb.classList.toggle("over", s.mass > s.h.cap);
  $("massTxt").textContent = `${s.mass}/${s.h.cap} t`;
  const best = Math.max(s.g.range, s.r.range || 0);
  $("stats").innerHTML = [["hp", s.h.hp, "Máu"], ["armor", s.h.armor, "Giáp"], ["spd", s.spd, "km/h"], ["fuel", "×" + s.h.fuel, "Dầu"], ["cost", s.cost, "Giá / xe"], ["range", km(best), "Tầm xa nhất"]]
    .map(([k, v, l]) => `<div class="st">${icon(k)}<div><b>${v}</b><span>${l}</span></div></div>`).join("");
  $("eq").innerHTML = eqBlock(d, "gun") + eqBlock(d, "roof");
}

// ---------- thanh trượt khóa ----------
const lockEl = $("lock"), knob = lockEl.querySelector(".knob"), lfill = lockEl.querySelector(".fill"), ltxt = lockEl.querySelector(".lt");
const knobMax = () => lockEl.clientWidth - knob.offsetWidth - 6;
function setKnob(x) { knob.style.left = (3 + x) + "px"; lfill.style.width = (x + knob.offsetWidth / 2 + 3) + "px"; }
function setLockUI() {
  const d = D(), over = stats(d).over;
  lockEl.classList.toggle("on", d.locked); lockEl.classList.toggle("dis", !d.locked && over);
  ltxt.textContent = d.locked ? "Đã khóa · lướt về để mở" : over ? "Quá tải, chưa khóa được" : "Lướt sang phải để khóa";
  knob.textContent = d.locked ? "✓" : "🔒";
  knob.style.transition = "left .18s"; lfill.style.transition = "width .18s";
  setKnob(d.locked ? knobMax() : 0);
}
{
  let x0 = null, k0 = 0, pid = null;
  knob.addEventListener("pointerdown", e => {
    const d = D(); if (!d.locked && stats(d).over) { toast("Quá tải trọng của thân: bỏ bớt đồ nặng."); return; }
    x0 = e.clientX; k0 = d.locked ? knobMax() : 0; pid = e.pointerId; knob.setPointerCapture(pid);
    knob.style.transition = "none"; lfill.style.transition = "none";
  });
  knob.addEventListener("pointermove", e => { if (x0 === null || e.pointerId !== pid) return; setKnob(Math.max(0, Math.min(knobMax(), k0 + e.clientX - x0))); });
  const up = e => {
    if (x0 === null || e.pointerId !== pid) return;
    const x = Math.max(0, Math.min(knobMax(), k0 + e.clientX - x0)); x0 = null;
    const d = D(), want = x > knobMax() * 0.8 ? true : x < knobMax() * 0.2 ? false : d.locked;
    if (want !== d.locked) {
      d.locked = want; split = []; buildSplit(); if (view.mode === 1) buildBattalion();
      toast(want ? (d.origin ? `Đã khóa: ${C.name} vào trận sẽ mặc định như thế này.` : `Đã khóa ${d.name}.`) : "Đã mở khóa.");
    }
    refreshInfo(false);
  };
  knob.addEventListener("pointerup", up); knob.addEventListener("pointercancel", up);
}

// ---------- trái: danh sách lớp quân; trên sân khấu: các biến thể ----------
const thumbScene = new THREE.Scene(), thumbCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
thumbScene.add(new THREE.HemisphereLight(0xe2f2ee, 0x10302e, 1.2));
const thumbSun = new THREE.DirectionalLight(0xfff2de, 2.6); thumbScene.add(thumbSun);
const thumbR = {};
function updateThumb(K) {
  const c = $("thumb-" + K.id); if (!c) return;
  // mỗi canvas một bộ vẽ riêng; danh sách bên trái dựng lại thì canvas mới, nên dựng lại bộ vẽ theo canvas
  if (!thumbR[K.id] || thumbR[K.id].domElement !== c) { thumbR[K.id] = mkRenderer(c, false); thumbR[K.id].setPixelRatio(1); thumbR[K.id].setSize(c.width, c.height, false); }
  const H = K.thumbH, a = c.width / c.height, el = VIEWS[0].elev * Math.PI / 180, az = AZ[0];
  Object.assign(thumbCam, { left: -H * a / 2, right: H * a / 2, top: H / 2, bottom: -H / 2 });
  const L = new THREE.Vector3(...K.thumbLook);
  thumbCam.position.set(L.x + Math.cos(az) * Math.cos(el) * 100, L.y + Math.sin(el) * 100, L.z + Math.sin(az) * Math.cos(el) * 100);
  thumbCam.lookAt(L); thumbCam.updateProjectionMatrix(); thumbSun.position.copy(sun.position).sub(LOOK);
  const o = K.designs.find(d => d.origin), t = K.id === "ship" ? makeShip(o) : makeTank(o); thumbScene.add(t);
  thumbR[K.id].render(thumbScene, thumbCam); thumbScene.remove(t);
}
// danh sách lớp bên trái: lớp đã dựng thì chạm để mở (chọn lớp là "chọn xe nào cần sửa", nên dùng chạm)
const UNITS = [["Titan", "titan"], ["Chiến hạm", "ship"], ["Lynx", null], ["Pháo tự hành", null], ["SkyGuard", null]];
function buildUnits() {
  $("units").innerHTML = UNITS.map(([n, id]) => `<div class="unit ${id ? "ok" : "off"} ${id === C.id ? "on" : ""}" ${id ? `data-c="${id}"` : ""}>${id ? `<canvas id="thumb-${id}" width="148" height="84"></canvas>` : `<div class="ph">🔒</div>`}<div><b>${n.toUpperCase()}</b><div class="sub" ${id === C.id ? 'id="nvar"' : ""}>${id ? (id === C.id ? "" : `${CLASSES[id].designs.length} biến thể`) : "chưa dựng"}</div></div></div>`).join("");
  $("units").querySelectorAll("[data-c]").forEach(u => u.onclick = () => switchClass(u.dataset.c));
  if (AZ.length) for (const id in CLASSES) updateThumb(CLASSES[id]);
}
function switchClass(id) {
  if (C.id === id || drag || animating) return;
  C.cur = cur; C = CLASSES[id]; PARTS = C.parts; designs = C.designs; cur = C.cur; split = [];
  partImg = partImgs[C.id];
  view.mode = 0; $("modeRow").querySelectorAll(".mb").forEach((x, i) => x.classList.toggle("on", i === 0));
  document.body.classList.toggle("ship", C.id === "ship");
  mkCos(); buildUnits(); buildSplit(); applyView(); selectDesign(cur);
}
function buildVariants() {
  const el = $("variants");
  el.innerHTML = designs.map((d, i) => `<div class="var ${i === cur ? "on" : ""}" data-i="${i}">${d.name}<span class="lk ${d.locked ? "on" : ""}">${d.locked ? "đã khóa" : "đang soạn"}</span>${d.origin ? "" : `<button class="x" data-del="${i}" title="Xóa">✕</button>`}</div>`).join("")
    + `<div class="var add" id="dup">＋ Nhân bản</div>`;
  el.querySelectorAll(".var[data-i]").forEach(v => v.onclick = () => selectDesign(+v.dataset.i));
  el.querySelectorAll("[data-del]").forEach(b => b.onclick = ev => { ev.stopPropagation(); designs.splice(+b.dataset.del, 1); if (cur >= designs.length) cur = designs.length - 1; split = []; buildSplit(); selectDesign(cur); });
  $("dup").onclick = () => {
    const d = D(), letters = "BCDEFGHIJK", base = C.id === "ship" ? "Chiến hạm 1" : "Titan"; let n = 0; while (designs.some(x => x.name === base + " " + letters[n])) n++;
    const nd = { name: base + " " + letters[n], origin: false, locked: false };
    for (const k of C.keys) nd[k] = d[k];
    designs.push(nd);
    toast("Đã nhân bản. Biến thể mới chưa khóa."); selectDesign(designs.length - 1);
  };
}
function selectDesign(i) { cur = i; assemble(D()); refreshInfo(true); }

// ---------- thanh 10 phần ----------
const lockedList = () => designs.filter(d => d.locked).slice(0, 3);
function buildSplit() {
  const L = lockedList(), bar = $("bar10");
  if (split.length !== L.length) { split = []; if (L.length) { const b = Math.floor(10 / L.length); for (let i = 0; i < L.length; i++) split.push(b); split[0] += 10 - b * L.length; } }
  bar.innerHTML = "";
  if (!L.length) { bar.innerHTML = `<div class="seg" style="flex:1;color:var(--dim);font-weight:400">chưa khóa biến thể nào</div>`; $("splitTxt").textContent = ""; return; }
  L.forEach((d, i) => { const s = document.createElement("div"); s.className = "seg"; s.style.flex = split[i]; s.style.background = SEG_COLORS[i]; s.textContent = `${d.name} ${split[i] * 10}%`; bar.appendChild(s); });
  for (let k = 1; k < 10; k++) { const t = document.createElement("div"); t.className = "tick"; t.style.left = k * 10 + "%"; bar.appendChild(t); }
  let acc = 0;
  for (let i = 0; i < L.length - 1; i++) {
    acc += split[i];
    const dv = document.createElement("div"); dv.className = "div"; dv.style.left = acc * 10 + "%";
    dv.addEventListener("pointerdown", e => {
      dv.setPointerCapture(e.pointerId);
      const move = ev => {
        const r = bar.getBoundingClientRect(); let pos = Math.round((ev.clientX - r.left) / r.width * 10);
        const before = split.slice(0, i).reduce((a, b) => a + b, 0), pair = split[i] + split[i + 1];
        pos = Math.max(before + 1, Math.min(before + pair - 1, pos));
        if (pos - before !== split[i]) { split[i] = pos - before; split[i + 1] = pair - split[i]; buildSplit(); if (view.mode === 1) { buildBattalion(); dirty = true; } }
      };
      dv.addEventListener("pointermove", move); dv.addEventListener("pointerup", () => dv.removeEventListener("pointermove", move), { once: true });
    });
    bar.appendChild(dv);
  }
  $("splitTxt").textContent = L.map((d, i) => `${d.name}: ${split[i] * 4} xe`).join(" · ");
  if (view.mode === 1 && $("chips")) renderSymTabs();
}

// ---------- thanh góc nhìn: cuộn vòng (kéo mãi thì quay lại góc đầu); chế độ: hai nút ----------
const HCELL = 86;
function cycReel(host, items, get, set, opt = {}) {
  const el = document.createElement("div"); el.className = "hreel";
  el.innerHTML = `<div class="win"><div class="frame"></div><div class="strip"></div></div>`;
  host.appendChild(el);
  const strip = el.querySelector(".strip"), win = el.querySelector(".win"), n = items.length, mod = i => ((i % n) + n) % n;
  let pos = get(), tw = 0;
  function draw(p) {
    pos = p; const base = Math.round(p), W = win.clientWidth, cell = opt.quarter ? W / 4 : (opt.cell || HCELL), cx = (W - cell) / 2; let h = "";
    for (let k = -3; k <= 3; k++) { const off = k - (p - base); h += `<div class="cell${k === 0 ? " on" : ""}" style="width:${cell}px;left:${cx + reelX(off, cell, 1, opt.c)}px;${reelLook(off, 1, opt.c, opt.cy)}">${items[mod(base + k)].name}</div>`; }
    strip.innerHTML = h;
    // opt.clip: chỉ cho thấy món giữa và một phần hai món bên (cắt bằng clip-path quanh tâm)
    if (opt.clip) strip.style.clipPath = `inset(0 ${Math.max(0, W / 2 - opt.clip)}px)`;
  }
  function snap(target) {
    const from = pos, t0 = performance.now(); cancelAnimationFrame(tw);
    const step = now => { const t = Math.min(1, (now - t0) / 160); draw(from + (target - from) * (1 - Math.pow(1 - t, 3))); if (t < 1) tw = requestAnimationFrame(step); else if (mod(target) !== get()) set(mod(target)); };
    tw = requestAnimationFrame(step);
  }
  let x0 = null, p0 = 0, pid = null;
  el.addEventListener("pointerdown", e => { e.stopPropagation(); cancelAnimationFrame(tw); x0 = e.clientX; p0 = pos; pid = e.pointerId; el.setPointerCapture(pid); });
  el.addEventListener("pointermove", e => { if (x0 === null || e.pointerId !== pid) return; draw(p0 - (e.clientX - x0) / (opt.quarter ? win.clientWidth * 0.375 : (opt.cell || HCELL) * 1.4)); });
  const up = e => { if (x0 === null || e.pointerId !== pid) return; x0 = null; snap(Math.round(pos)); };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  el.addEventListener("wheel", e => { e.preventDefault(); snap(Math.round(pos) + (e.deltaY > 0 ? 1 : -1)); }, { passive: false });
  requestAnimationFrame(() => draw(pos));
}
cycReel($("viewRow"), VIEWS, () => view.v, i => { view.v = i; applyView(); }, { cell: 62 });
$("modeRow").innerHTML = MODES.map((m, i) => `<button class="mb${i === view.mode ? " on" : ""}" data-m="${i}">${m.name}</button>`).join("");
$("modeRow").querySelectorAll(".mb").forEach(b => b.onclick = () => {
  view.mode = +b.dataset.m; $("modeRow").querySelectorAll(".mb").forEach(x => x.classList.toggle("on", x === b));
  applyView(); buildBattalion(); renderSymTabs();
});

$("name").addEventListener("input", e => { D().name = e.target.value || "Không tên"; buildVariants(); buildSplit(); });
window.addEventListener("resize", () => { resize(); });

buildCache(); mkCos(); resize(); buildUnits(); buildPartImgs(); buildSplit(); selectDesign(0); loop();
// gợi ý một lần lúc mở: các thanh tên linh kiện hé sang ô kế bên rồi trở về, lần lượt từ trên xuống
(function hint() {
  C.keys.forEach((k, i) => setTimeout(() => {
    const t0 = performance.now(), base = D()[k];
    const step = now => { const t = Math.min(1, (now - t0) / 700); drawPartReel(k, base + 0.32 * Math.sin(t * Math.PI)); if (t < 1) requestAnimationFrame(step); else drawPartReel(k, D()[k]); };
    requestAnimationFrame(step);
  }, 500 + i * 180));
})();
window.__xuong = { get designs() { return designs; }, selectDesign, D, view, applyView, buildBattalion, switchClass, setDirty: () => { dirty = true; } };
// tab Vũ khí: trường bắn thử, đọc bảng vũ khí chung (src-vu-khi/bang.mjs)
const doiTab = t => { document.querySelectorAll("#tabChinh .tab").forEach(b => b.classList.toggle("on", b.dataset.tab === t)); moVuKhi(t === "vk"); if (t !== "vk") resize(); };
document.querySelectorAll("#tabChinh .tab").forEach(b => b.onclick = () => doiTab(b.dataset.tab));
if (location.hash === "#vu-khi") doiTab("vk");
