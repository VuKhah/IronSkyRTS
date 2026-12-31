// ẢNH NÚT BẤM: chụp chính mô hình trong game thành ảnh nền trong suốt cho giao diện. Chạy: npm run dev, rồi node art/nut.mjs
import * as THREE from "three";
import { HULLS } from "../src/content/ships";
import { loadAssets } from "../src/view/assets";
import { ENV, installTone, surface } from "../src/view/material";
import { MARKS_NONE, Soldiers } from "./linh-nut";
installTone();
const A = await loadAssets(false);
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setClearColor(0, 0);
r.toneMapping = THREE.CustomToneMapping;
r.toneMappingExposure = 1.5;
r.shadowMap.enabled = true;
r.shadowMap.type = THREE.PCFShadowMap;
const e = new THREE.Scene();
e.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ color: 0x9aa2ac, side: 1 })));
const envMap = new THREE.PMREMGenerator(r).fromScene(e, 0.03).texture;
const mat = surface(A);
void ENV;
type Put = [string, string, THREE.Matrix4];
const M4 = THREE.Matrix4;
const T = (x: number, y: number, z: number): THREE.Matrix4 => new M4().makeTranslation(x, y, z);
const RX = (a: number): THREE.Matrix4 => new M4().makeRotationX(a);
const RY = (a: number): THREE.Matrix4 => new M4().makeRotationY(a);
const SC = (s: number): THREE.Matrix4 => new M4().makeScale(s, s, s);

/** các khối của một mô hình; up: nòng ngẩng, turn: tháp quay */
function plain(name: string, up = 0, turn = 0): Put[] {
  const P = A.models[name].parts;
  const at = (k: string): THREE.Matrix4 => {
    const p = P[k];
    const m = p.parent ? at(p.parent) : new M4();
    m.multiply(T(p.pivot.x, p.pivot.y, p.pivot.z));
    if (k === "thap") m.multiply(RY(turn));
    if (k === "nong") m.multiply(RX(-up));
    return m;
  };
  return Object.keys(P).map((k) => [name, k, at(k)]);
}
function ship(id: keyof typeof HULLS): Put[] {
  const H = HULLS[id];
  const M = A.models[H.model];
  const R = M.rig as unknown as { phu?: number; thapY: number[]; thapC: number[]; nongX: number[][]; nongC: number[]; trucY?: number; trucZ?: number; rada: number[][] } | undefined;
  if (!R || !M.parts.truoc) return plain(H.model);
  const out: Put[] = [];
  for (const k of ["truoc", "sau", "cot", "canh"]) if (M.parts[k]) out.push([H.model, k, new M4()]);
  H.guns.forEach((G, i) => {
    const small = i >= (R.phu ?? 9);
    const X = T(G.x, R.thapY[i], G.z).multiply(RY(G.z < 0 ? Math.PI : 0)).multiply(SC(R.thapC[i]));
    out.push([H.model, small ? "thap2" : "thap", X]);
    for (const nx of R.nongX[i]) out.push([H.model, small ? "nong2" : "nong", X.clone().multiply(T(nx, R.trucY ?? 0.95, R.trucZ ?? 1.5)).multiply(RX(-0.12)).multiply(SC(R.nongC[i]))]);
  });
  for (const [x, y, z, c] of R.rada) out.push([H.model, "rada", T(x, y, z).multiply(SC(c))]);
  return out;
}
interface Shot { w: number; h: number; yaw: number; pitch: number; fill?: number; side?: number; shadow?: boolean; fov?: number; q?: number; soldier?: string; cut?: number }
const out: Record<string, string> = {};
async function shoot(id: string, L: Put[], o: Shot): Promise<void> {
  const S = new THREE.Scene();
  S.environment = envMap;
  S.environmentIntensity = 0.75;
  const box = new THREE.Box3();
  const pts: THREE.Vector3[] = [];
  const v = new THREE.Vector3();
  L.forEach(([m, k, X], i) => {
    const src = A.models[m].parts[k].lod[0];
    const g = src.clone();
    g.setAttribute("aI", new THREE.InstancedBufferAttribute(new Float32Array([o.side ?? 0, 0, 0.37 + i * 0, 1]), 4));
    const I = new THREE.InstancedMesh(g, mat, 1);
    I.setMatrixAt(0, X);
    I.castShadow = I.receiveShadow = true;
    I.frustumCulled = false;
    S.add(I);
    const p = src.getAttribute("position");
    for (let j = 0; j < p.count; j += 3) {
      v.fromBufferAttribute(p, j).applyMatrix4(X);
      if (v.y < -0.35 || v.y > (o.cut ?? 99)) continue;
      box.expandByPoint(v);
      pts.push(v.clone());
    }
  });
  if (o.soldier) {
    const K = new Soldiers(A.soldiers, MARKS_NONE, true);
    S.add(K.group);
    for (const p of K.pose(o.soldier)) { box.expandByPoint(p); pts.push(p); }
  }
  const c = box.getCenter(new THREE.Vector3());
  const R = box.getSize(new THREE.Vector3()).length() / 2;
  const dir = new THREE.Vector3(Math.sin(o.yaw) * Math.cos(o.pitch), Math.sin(o.pitch), Math.cos(o.yaw) * Math.cos(o.pitch));
  // nắng luôn từ phía trên bên trái của người xem
  const right = new THREE.Vector3(Math.cos(o.yaw), 0, -Math.sin(o.yaw));
  const sun = new THREE.DirectionalLight(0xffe0b8, 4.6);
  sun.position.copy(c).add(dir.clone().multiplyScalar(R * 1.6)).add(right.clone().multiplyScalar(-R * 2.2)).add(new THREE.Vector3(0, R * 2.6, 0));
  sun.target.position.copy(c);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -R * 1.3, right: R * 1.3, top: R * 1.3, bottom: -R * 1.3, near: 0.1, far: R * 8 });
  sun.shadow.normalBias = 0.04;
  sun.shadow.bias = -0.0005;
  const rim = new THREE.DirectionalLight(0x9fc4ff, 2.2);
  rim.position.copy(c).sub(dir.clone().multiplyScalar(R * 2)).add(right.clone().multiplyScalar(R * 2)).add(new THREE.Vector3(0, R * 2, 0));
  rim.target.position.copy(c);
  S.add(sun, sun.target, rim, rim.target, new THREE.HemisphereLight(0xc4d2e2, 0x6d5f49, 1.5));
  if (o.shadow !== false) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(R * 8, R * 8).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.42 }));
    g.position.y = Math.max(-0.02, box.min.y);
    g.receiveShadow = true;
    S.add(g);
  }
  const fov = o.fov ?? 14;
  const cam = new THREE.PerspectiveCamera(fov, o.w / o.h, 0.1, 4000);
  const look = c.clone();
  let D = (R / Math.tan((fov * Math.PI) / 360)) * 1.1;
  // vừa khít khung: đo bóng hình rồi chỉnh tâm và khoảng cách
  for (let n = 0; n < 6; n++) {
    cam.position.copy(look).add(dir.clone().multiplyScalar(D));
    cam.lookAt(look);
    cam.updateMatrixWorld();
    let a = 9, b = -9, y0 = 9, y1 = -9;
    for (const p of pts) {
      v.copy(p).project(cam);
      a = Math.min(a, v.x); b = Math.max(b, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
    }
    const half = D * Math.tan((fov * Math.PI) / 360);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    const rt = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
    look.add(rt.multiplyScalar(((a + b) / 2) * half * cam.aspect)).add(up.multiplyScalar(((y0 + y1) / 2) * half));
    D *= Math.max((b - a) / 2, (y1 - y0) / 2) / (o.fill ?? 0.94);
  }
  cam.position.copy(look).add(dir.clone().multiplyScalar(D));
  cam.lookAt(look);
  // chụp gấp đôi rồi thu lại cho mịn
  r.setSize(o.w * 2, o.h * 2, false);
  r.render(S, cam);
  r.render(S, cam);
  const cv = document.createElement("canvas");
  cv.width = o.w;
  cv.height = o.h;
  const x = cv.getContext("2d")!;
  x.imageSmoothingQuality = "high";
  x.drawImage(r.domElement, 0, 0, o.w, o.h);
  out[id] = cv.toDataURL("image/webp", o.q ?? 0.86);
  const im = new Image();
  im.src = out[id];
  im.title = id;
  document.body.append(im);
}
const car: Shot = { w: 132, h: 88, yaw: -0.95, pitch: 0.42, fill: 0.98 };
for (const [k, up] of [["tank", 0.03], ["ifv", 0.05], ["arty", 0.42], ["rocket", 0.4], ["aa", 0.5], ["hq", 0]] as const) await shoot(k, plain(k, up), { ...car, cut: k === "tank" || k === "hq" ? 2.6 : undefined });
await shoot("heli", plain("truc"), { ...car, yaw: -0.9, pitch: 0.36 });
await shoot("inf", [], { ...car, h: 88, w: 132, yaw: -0.7, pitch: 0.18, soldier: "x", fill: 1 });
for (const k of ["falcon", "valk"]) await shoot(k, plain(k), { ...car, yaw: -0.8, pitch: 0.62 });
for (const [id, m] of [["scan", "trinhsat"], ["cruise", "hanhtrinh"], ["nuke", "nhiethach"], ["truck", "xetai"]]) await shoot(id, plain(m), { ...car, yaw: -0.9, pitch: 0.5, shadow: id === "truck" });
for (const m of Object.keys(A.models)) if (m.startsWith("ct_") && m !== "ct_decoy") await shoot(m, plain(m, m === "ct_sam" || m === "ct_flak" ? 0.5 : 0.08), { w: 144, h: 108, yaw: -0.7, pitch: 0.6, fill: 0.96 });
for (const id of Object.keys(HULLS) as (keyof typeof HULLS)[]) await shoot("ship_" + id, ship(id), { w: 176, h: 72, yaw: -1.15, pitch: 0.26, shadow: false, fill: 0.97 });
await shoot("to_titan", plain("tank", 0.06, 0.18), { w: 1000, h: 620, yaw: 0.78, pitch: 0.2, fov: 26, q: 0.88 });
await shoot("to_falcon", plain("falcon"), { w: 820, h: 560, yaw: 0.85, pitch: 0.5, fov: 26, shadow: false, q: 0.88 });
Object.assign(window, { RA: out, xong: true });
