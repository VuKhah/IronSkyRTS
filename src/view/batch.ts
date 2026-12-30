/** GOM VẼ: mọi thứ cùng một mô hình được vẽ trong một lần gọi. Mỗi khung hình: begin(), put() từng vật thấy được, end(). */
import * as THREE from "three";
import type { Assets } from "./assets";

interface Entry {
  mesh: THREE.InstancedMesh;
  ghost: THREE.InstancedMesh | null;
  edge: THREE.InstancedMesh | null;
  extra: THREE.InstancedBufferAttribute;
  geo: THREE.BufferGeometry[];
  n: number;
  cap: number;
}

export class Pool {
  readonly group = new THREE.Group();
  private readonly kinds = new Map<string, Entry>();
  lod = 0;
  constructor(
    private readonly A: Assets,
    private readonly mat: THREE.Material,
    private readonly ghostMat: THREE.Material | null = null,
    private readonly shadow = true,
    private readonly edgeMat: THREE.Material | null = null
  ) {}
  /** có vẽ viền màu phe không (chỉ ở mức chơi chính) */
  edges = false;
  begin(): void {
    for (const e of this.kinds.values()) e.n = 0;
  }
  private make(model: string, part: string, cap: number, old?: Entry): Entry {
    const p = this.A.models[model].parts[part];
    const extra = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    extra.setUsage(THREE.DynamicDrawUsage);
    const geo = p.lod.map((g) => {
      const c = new THREE.BufferGeometry();
      for (const k in g.attributes) c.setAttribute(k, g.attributes[k]);
      c.setIndex(g.index);
      c.setAttribute("aI", extra);
      c.boundingSphere = g.boundingSphere;
      return c;
    });
    const mesh = new THREE.InstancedMesh(geo[this.lod], this.mat, cap);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = this.shadow;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.renderOrder = 3;
    if (old) {
      (mesh.instanceMatrix.array as Float32Array).set(old.mesh.instanceMatrix.array as Float32Array);
      (extra.array as Float32Array).set(old.extra.array as Float32Array);
      this.drop(old);
    }
    this.group.add(mesh);
    let ghost: THREE.InstancedMesh | null = null;
    if (this.ghostMat) {
      ghost = new THREE.InstancedMesh(geo[geo.length - 1], this.ghostMat, 1);
      ghost.instanceMatrix = mesh.instanceMatrix;
      ghost.frustumCulled = false;
      ghost.renderOrder = 5;
      this.group.add(ghost);
    }
    let edge: THREE.InstancedMesh | null = null;
    if (this.edgeMat) {
      edge = new THREE.InstancedMesh(geo[geo.length - 1], this.edgeMat, 1);
      edge.instanceMatrix = mesh.instanceMatrix;
      edge.frustumCulled = false;
      edge.renderOrder = 2.5;
      this.group.add(edge);
    }
    const e: Entry = { mesh, ghost, edge, extra, geo, n: old?.n ?? 0, cap };
    this.kinds.set(model + "/" + part, e);
    return e;
  }
  private drop(e: Entry): void {
    this.group.remove(e.mesh);
    e.mesh.dispose();
    if (e.ghost) this.group.remove(e.ghost);
    if (e.edge) this.group.remove(e.edge);
  }
  /** side: màu phe; burn 0..1: cháy xém; seed: khác nhau cho mỗi vật; lit: đèn sáng ban đêm */
  put(model: string, part: string, m: THREE.Matrix4, side: number, burn = 0, seed = 0, lit = 0): void {
    let e = this.kinds.get(model + "/" + part);
    if (!e) e = this.make(model, part, 16);
    if (e.n >= e.cap) e = this.make(model, part, e.cap * 2, e);
    m.toArray(e.mesh.instanceMatrix.array as Float32Array, e.n * 16);
    const a = e.extra.array as Float32Array;
    const i = e.n * 4;
    a[i] = side;
    a[i + 1] = burn;
    a[i + 2] = seed;
    a[i + 3] = lit;
    e.n++;
  }
  /** Vẽ trọn một mô hình đứng yên (mọi phần theo khớp gốc). */
  putAll(model: string, m: THREE.Matrix4, side: number, burn = 0, seed = 0, lit = 0, spin = 0): void {
    const P = this.A.models[model].parts;
    for (const k in P) {
      this.t.copy(m);
      const chain: string[] = [];
      for (let q: string | null = k; q; q = P[q].parent) chain.unshift(q);
      for (const q of chain) {
        const v = P[q].pivot;
        if (v.x || v.y || v.z) this.t.multiply(this.s.makeTranslation(v.x, v.y, v.z));
        if (spin && (q === "quay" || q === "thap" || q === "rada")) this.t.multiply(this.s.makeRotationY(spin));
      }
      this.put(model, k, this.t, side, burn, seed, lit);
    }
  }
  private readonly t = new THREE.Matrix4();
  private readonly s = new THREE.Matrix4();
  end(lod: number): void {
    this.lod = lod;
    for (const e of this.kinds.values()) {
      e.mesh.visible = e.n > 0;
      if (e.ghost) e.ghost.visible = e.n > 0;
      if (e.edge) e.edge.visible = e.n > 0 && this.edges;
      if (!e.n) continue;
      e.mesh.count = e.n;
      const g = e.geo[Math.min(lod, e.geo.length - 1)];
      if (e.mesh.geometry !== g) e.mesh.geometry = g;
      if (e.ghost) e.ghost.count = e.n;
      if (e.edge) e.edge.count = e.n;
      e.mesh.instanceMatrix.clearUpdateRanges();
      e.mesh.instanceMatrix.addUpdateRange(0, e.n * 16);
      e.mesh.instanceMatrix.needsUpdate = true;
      e.extra.clearUpdateRanges();
      e.extra.addUpdateRange(0, e.n * 4);
      e.extra.needsUpdate = true;
    }
  }
  dispose(): void {
    for (const e of this.kinds.values()) this.drop(e);
    this.kinds.clear();
  }
}
