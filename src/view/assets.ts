/** NẠP HÌNH: mô hình, lính, vân bề mặt, cây. Mọi thứ do xưởng nướng hình (art/) làm sẵn, ở đây chỉ mở gói và đưa cho card đồ họa. */
import * as THREE from "three";
import modelsUrl from "../assets/models.bin.gz?url";
import soldiersUrl from "../assets/soldiers.bin.gz?url";
import treesJson from "../assets/trees.json";
import treeColorUrl from "../assets/trees-color.webp?url";
import treeLightUrl from "../assets/trees-light.webp?url";
import surfUrl from "../assets/tex/surf.webp?url";
import surfNUrl from "../assets/tex/surf_n.webp?url";
import groundUrl from "../assets/tex/ground.webp?url";
import groundNUrl from "../assets/tex/ground_n.webp?url";
import noiseUrl from "../assets/tex/noise.webp?url";
import smokeUrl from "../assets/tex/smoke.webp?url";
import { TEX } from "./matlist";

export interface ModelPart {
  /** ba mức chi tiết: gần, thường, xa (mức cuối có thể trùng mức giữa) */
  lod: THREE.BufferGeometry[];
  pivot: THREE.Vector3;
  parent: string | null;
}
export interface Model {
  name: string;
  parts: Record<string, ModelPart>;
  box: number[];
  /** kích thước nền nhà [rộng, sâu, cao] nếu có */
  size?: [number, number, number];
  tall?: number;
  /** nòng dài bao nhiêu */
  len?: number;
  /** tọa độ ụ súng của tàu */
  rig?: Record<string, unknown>;
}
export interface SoldierRole {
  role: string;
  lod: THREE.BufferGeometry[];
  muzzle: THREE.Vector3;
}
export interface SoldierKit {
  bones: number;
  frames: number;
  /** động tác: bắt đầu ở khung nào, mấy khung, dài mấy giây, có lặp không */
  clips: Record<string, { off: number; n: number; dai: number; lap: boolean }>;
  pose: THREE.DataTexture;
  roles: Record<string, SoldierRole>;
}
export interface Assets {
  models: Record<string, Model>;
  soldiers: SoldierKit;
  surf: THREE.DataArrayTexture;
  surfN: THREE.DataArrayTexture;
  ground: THREE.DataArrayTexture;
  groundN: THREE.DataArrayTexture;
  noise: THREE.Texture;
  smoke: THREE.Texture;
  treeColor: THREE.Texture;
  treeLight: THREE.Texture;
  trees: { cot: number; hang: number; loai: { w: number; y0: number; y1: number; h: number }[] };
}

async function unzip(url: string): Promise<ArrayBuffer> {
  const r = await fetch(url);
  if (!r.ok) throw new Error("không tải được " + url);
  const raw = await r.arrayBuffer();
  const b = new Uint8Array(raw);
  // vài máy chủ tự mở gói sẵn: chỉ mở khi còn dấu hiệu gzip
  if (b[0] !== 0x1f || b[1] !== 0x8b) return raw;
  return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}
interface RawMesh {
  n: number;
  i: number;
  big: number;
  s: number;
  su: number;
  p: number;
  nn: number;
  c: number;
  a: number;
  u: number;
  x: number;
}
function split(buf: ArrayBuffer): { head: unknown; base: number } {
  const n = new DataView(buf).getUint32(0, true);
  return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base: 4 + n };
}
function mesh(buf: ArrayBuffer, base: number, r: RawMesh): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const P = new Int16Array(buf, base + r.p, r.n * 4);
  const U = new Int16Array(buf, base + r.u, r.n * 2);
  const N = new Int8Array(buf, base + r.nn, r.n * 4);
  const pos = new Float32Array(r.n * 3);
  const nor = new Int8Array(r.n * 4);
  const uv = new Float32Array(r.n * 2);
  for (let i = 0; i < r.n; i++) {
    for (let q = 0; q < 3; q++) {
      pos[i * 3 + q] = P[i * 4 + q] * r.s;
      nor[i * 4 + q] = N[i * 4 + q];
    }
    uv[i * 2] = U[i * 2] * r.su;
    uv[i * 2 + 1] = U[i * 2 + 1] * r.su;
  }
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(nor, 4), 3, 0, true));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setAttribute("aC", new THREE.BufferAttribute(new Uint8Array(buf, base + r.c, r.n * 4), 4, true));
  g.setAttribute("aA", new THREE.BufferAttribute(new Uint8Array(buf, base + r.a, r.n * 4), 4, false));
  g.setIndex(new THREE.BufferAttribute(r.big ? new Uint32Array(buf, base + r.x, r.i) : new Uint16Array(buf, base + r.x, r.i), 1));
  g.computeBoundingSphere();
  return g;
}
async function loadModels(): Promise<Record<string, Model>> {
  const buf = await unzip(modelsUrl);
  const { head, base } = split(buf);
  const out: Record<string, Model> = {};
  type RawPart = { goc: number[]; cha: string | null; gan: RawMesh; xa: RawMesh; xa2?: RawMesh };
  for (const m of head as { ten: string; hop: number[]; co?: [number, number, number]; cao?: number; dai?: number; ve?: Record<string, unknown>; phan: Record<string, RawPart> }[]) {
    const parts: Record<string, ModelPart> = {};
    for (const k in m.phan) {
      const p = m.phan[k];
      const mid = p.xa.i > 0 ? mesh(buf, base, p.xa) : mesh(buf, base, p.gan);
      parts[k] = { lod: [mesh(buf, base, p.gan), mid, p.xa2 && p.xa2.i > 0 ? mesh(buf, base, p.xa2) : mid], pivot: new THREE.Vector3(p.goc[0], p.goc[1], p.goc[2]), parent: p.cha };
    }
    out[m.ten] = { name: m.ten, parts, box: m.hop, size: m.co, tall: m.cao, len: m.dai, rig: m.ve };
  }
  return out;
}
async function loadSoldiers(): Promise<SoldierKit> {
  const buf = await unzip(soldiersUrl);
  const { head, base } = split(buf);
  type RawS = { n: number; i: number; big: number; p: number; nn: number; c: number; si: number; sw: number; r: number; k: number; x: number };
  const h = head as { nb: number; khung: number; clip: SoldierKit["clips"]; x: number; L: { vai: string; gan: RawS; xa: RawS; xa2: RawS; nong: number[] }[] };
  const one = (r: RawS): THREE.BufferGeometry => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(buf, base + r.p, r.n * 3), 3));
    g.setAttribute("normal", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(buf, base + r.nn, r.n * 4), 4), 3, 0, true));
    g.setAttribute("aC", new THREE.BufferAttribute(new Uint8Array(buf, base + r.c, r.n * 4), 4, true));
    g.setAttribute("aSI", new THREE.BufferAttribute(new Uint8Array(buf, base + r.si, r.n * 4), 4, false));
    g.setAttribute("aSW", new THREE.BufferAttribute(new Uint8Array(buf, base + r.sw, r.n * 4), 4, true));
    g.setAttribute("aR", new THREE.BufferAttribute(new Float32Array(buf, base + r.r, r.n * 3), 3));
    g.setAttribute("aK", new THREE.BufferAttribute(new Uint8Array(buf, base + r.k, r.n), 1, false));
    g.setIndex(new THREE.BufferAttribute(r.big ? new Uint32Array(buf, base + r.x, r.i) : new Uint16Array(buf, base + r.x, r.i), 1));
    return g;
  };
  // mỗi khung một hàng, mỗi xương ba điểm ảnh (ma trận 3 x 4)
  const pose = new THREE.DataTexture(new Float32Array(buf, base + h.x, h.nb * h.khung * 12), h.nb * 3, h.khung, THREE.RGBAFormat, THREE.FloatType);
  pose.needsUpdate = true;
  const roles: SoldierKit["roles"] = {};
  for (const l of h.L) roles[l.vai] = { role: l.vai, lod: [one(l.gan), one(l.xa), one(l.xa2)], muzzle: new THREE.Vector3(l.nong[0], l.nong[1], l.nong[2]) };
  return { bones: h.nb, frames: h.khung, clips: h.clip, pose, roles };
}
async function bitmap(url: string): Promise<ImageBitmap> {
  const r = await fetch(url);
  return createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
}
/** Tấm ảnh nhiều ô thành một chồng lớp vân. */
async function stack(url: string, n: number, cols: number, size: number, srgb: boolean): Promise<THREE.DataArrayTexture> {
  const b = await bitmap(url);
  const cell = b.width / cols;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.imageSmoothingQuality = "high";
  const data = new Uint8Array(size * size * 4 * n);
  for (let i = 0; i < n; i++) {
    x.drawImage(b, (i % cols) * cell, Math.floor(i / cols) * cell, cell, cell, 0, 0, size, size);
    data.set(x.getImageData(0, 0, size, size).data, i * size * size * 4);
  }
  const t = new THREE.DataArrayTexture(data, size, size, n);
  t.format = THREE.RGBAFormat;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
async function flat(url: string, repeat: boolean, srgb: boolean): Promise<THREE.Texture> {
  const t = new THREE.Texture((await bitmap(url)) as unknown as HTMLImageElement);
  t.flipY = false;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}

let kept: Promise<Assets> | null = null;
/** Nạp một lần, dùng cho mọi trận. progress nhận 0..1. */
export function loadAssets(small: boolean, progress: (k: number) => void = () => {}): Promise<Assets> {
  kept ??= (async () => {
    const size = small ? 256 : 512;
    let done = 0;
    const step = <T>(p: Promise<T>): Promise<T> => p.then((v) => (progress(++done / 10), v));
    const [models, soldiers, surf, surfN, ground, groundN, noise, smoke, treeColor, treeLight] = await Promise.all([
      step(loadModels()),
      step(loadSoldiers()),
      step(stack(surfUrl, TEX.length, 4, size, true)),
      step(stack(surfNUrl, TEX.length, 4, size, false)),
      step(stack(groundUrl, 8, 4, size, true)),
      step(stack(groundNUrl, 8, 4, 256, false)),
      step(flat(noiseUrl, true, false)),
      step(flat(smokeUrl, false, false)),
      step(flat(treeColorUrl, false, true)),
      step(flat(treeLightUrl, false, false))
    ]);
    return { models, soldiers, surf, surfN, ground, groundN, noise, smoke, treeColor, treeLight, trees: treesJson };
  })();
  return kept;
}
