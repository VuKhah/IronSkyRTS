// Một người lính đứng ngắm bắn cho ảnh nút: tính da theo tư thế trên CPU, vì chỉ cần một khung.
import * as THREE from "three";
import type { SoldierKit } from "../src/view/assets";
export const MARKS_NONE = null;
export class Soldiers {
  readonly group = new THREE.Group();
  constructor(private readonly kit: SoldierKit, _m: null, private readonly shadow: boolean) {}
  private one(role: string, clip: string, x: number, z: number, turn: number): THREE.Vector3[] {
    const K = this.kit;
    const g = K.roles[role].lod[0];
    const X = K.pose.image.data as Float32Array;
    const row = (K.clips[clip].off) * K.bones * 12;
    const [P, N, I, W, C, Kk] = ["position", "normal", "aSI", "aSW", "aC", "aK"].map((k) => g.getAttribute(k));
    const pos = new Float32Array(P.count * 3);
    const nor = new Float32Array(P.count * 3);
    const col = new Float32Array(P.count * 3);
    const pts: THREE.Vector3[] = [];
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    for (let i = 0; i < P.count; i++) {
      const p = [0, 0, 0];
      const n = [0, 0, 0];
      for (let j = 0; j < 4; j++) {
        const w = W.getComponent(i, j);
        if (w < 0.01) continue;
        const o = row + I.getComponent(i, j) * 12;
        for (let q = 0; q < 3; q++) {
          p[q] += w * (X[o + q * 4] * P.getX(i) + X[o + q * 4 + 1] * P.getY(i) + X[o + q * 4 + 2] * P.getZ(i) + X[o + q * 4 + 3]);
          n[q] += w * (X[o + q * 4] * N.getX(i) + X[o + q * 4 + 1] * N.getY(i) + X[o + q * 4 + 2] * N.getZ(i));
        }
      }
      pos.set([p[0] * c + p[2] * s + x, p[1], -p[0] * s + p[2] * c + z], i * 3);
      nor.set([n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c], i * 3);
      const k = Kk.getX(i);
      const team = [0.05, 0.21, 0.53];
      for (let q = 0; q < 3; q++) col[i * 3 + q] = k > 5.5 ? team[q] : C.getComponent(i, q) ** 2 * 1.35;
      if (i % 3 === 0) pts.push(new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]));
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    G.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    G.setAttribute("color", new THREE.BufferAttribute(col, 3));
    G.setIndex(g.index);
    const m = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
    m.castShadow = m.receiveShadow = this.shadow;
    this.group.add(m);
    return pts;
  }
  pose(_k: string): THREE.Vector3[] {
    return [...this.one("sung", "ngamquy", 0.62, 0.5, -0.5), ...this.one("truong", "ngamdung", 0, -0.2, -0.5), ...this.one("at", "ngamnua", -0.85, 0.25, -0.5)];
  }
}
