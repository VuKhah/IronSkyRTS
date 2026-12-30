/** BẢN ĐỒ GIẤY: mức nhìn xa nhất. Vẽ một lần bằng canvas: đường đồng mức, rừng chấm, sông viền mực, phố là khối nhỏ. Rẻ hơn cảnh thật rất nhiều. */
import * as THREE from "three";
import { CELL, type Terrain } from "../sim/terrain";

export function drawPaper(map: Terrain, width: number): HTMLCanvasElement {
  const k = width / map.w;
  const c = document.createElement("canvas");
  c.width = width;
  c.height = Math.round(map.h * k);
  const x = c.getContext("2d", { willReadFrequently: false })!;
  x.fillStyle = "#d9cfb4";
  x.fillRect(0, 0, c.width, c.height);
  let s = map.def.seed * 97 + 5;
  const rnd = (): number => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  // thớ giấy
  for (let i = 0; i < 2600; i++) {
    x.fillStyle = rnd() < 0.5 ? "rgba(120,98,60,.05)" : "rgba(255,250,230,.07)";
    const r = 4 + rnd() * 34;
    x.beginPath();
    x.ellipse(rnd() * c.width, rnd() * c.height, r, r * (0.3 + rnd() * 0.6), rnd() * 3, 0, 7);
    x.fill();
  }
  const { nx, nz, height: H } = map;
  const cell = CELL * k;
  // nước: tô phẳng từng ô, rồi viền
  const paint = (f: (q: number) => boolean, color: string): void => {
    x.fillStyle = color;
    for (let j = 0; j < nz; j++) {
      let a = -1;
      for (let i = 0; i <= nx; i++) {
        const on = i < nx && f(j * nx + i);
        if (on && a < 0) a = i;
        if (!on && a >= 0) {
          x.fillRect(a * cell - 0.3, j * cell - 0.3, (i - a) * cell + 0.6, cell + 0.6);
          a = -1;
        }
      }
    }
  };
  /** Đường mức của một trường số: nối các điểm cắt trong từng ô vuông. */
  const contour = (F: (i: number, j: number) => number, lv: number, step: number): void => {
    x.beginPath();
    for (let j = 0; j + step <= nz; j += step)
      for (let i = 0; i + step <= nx; i += step) {
        const a = F(i, j) - lv;
        const b = F(i + step, j) - lv;
        const d = F(i + step, j + step) - lv;
        const e = F(i, j + step) - lv;
        const p: number[] = [];
        if (a > 0 !== b > 0) p.push(i + (step * a) / (a - b), j);
        if (b > 0 !== d > 0) p.push(i + step, j + (step * b) / (b - d));
        if (d > 0 !== e > 0) p.push(i + (step * e) / (e - d), j + step);
        if (e > 0 !== a > 0) p.push(i, j + (step * a) / (a - e));
        for (let q = 0; q + 3 < p.length; q += 4) {
          x.moveTo(p[q] * cell, p[q + 1] * cell);
          x.lineTo(p[q + 2] * cell, p[q + 3] * cell);
        }
      }
    x.stroke();
  };
  const wet = (i: number, j: number): number => (map.water[Math.min(nz - 1, j) * nx + Math.min(nx - 1, i)] >= 1 ? 1 : 0);
  paint((q) => map.water[q] >= 2, "#a9b9b4");
  paint((q) => map.water[q] === 1, "#b4bfb2");
  paint((q) => map.block[0][q] === 2, "#c2b492");
  const soft = (i: number, j: number): number => {
    const q = j * (nx + 1) + i;
    return H[q];
  };
  x.lineWidth = Math.max(0.6, k * 0.26);
  for (let l = 1.5; l < 34; l += 1.5) {
    x.strokeStyle = Math.round(l / 1.5) % 4 === 0 ? "rgba(122,92,52,.62)" : "rgba(140,110,66,.34)";
    contour(soft, l, 2);
  }
  // sóng nước
  x.strokeStyle = "rgba(70,96,98,.35)";
  x.lineWidth = Math.max(0.6, k * 0.24);
  for (let n = 0; n < map.w * map.h * 0.012; n++) {
    const a = rnd() * map.w;
    const b = rnd() * map.h;
    if (map.water[map.cell(a, b)] !== 3) continue;
    x.beginPath();
    x.moveTo(a * k, b * k);
    x.lineTo((a + 5 + rnd() * 6) * k, b * k);
    x.stroke();
  }
  x.strokeStyle = "rgba(48,62,62,.8)";
  x.lineWidth = Math.max(1, k * 0.5);
  contour(wet, 0.5, 1);
  // rừng: chấm nhỏ
  x.fillStyle = "rgba(74,92,52,.62)";
  for (const t of map.trees) {
    if (t.lone) continue;
    if (t.c > 0.62) continue;
    x.beginPath();
    x.arc(t.x * k, t.z * k, k * (0.7 + t.k * 0.55), 0, 7);
    x.fill();
  }
  paint((q) => map.swamp[q] === 1 && Math.floor(q / nx) % 3 === 0, "rgba(92,112,92,.55)");
  // đường, ray
  const line = (L: [number, number][][] | undefined, w: number, color: string, dash: number[] = []): void => {
    x.setLineDash(dash.map((d) => d * k));
    x.strokeStyle = color;
    x.lineWidth = w * k;
    x.lineJoin = x.lineCap = "round";
    for (const p of L ?? []) {
      x.beginPath();
      p.forEach(([a, b], i) => (i ? x.lineTo(a * k, b * k) : x.moveTo(a * k, b * k)));
      x.stroke();
    }
    x.setLineDash([]);
  };
  line(map.def.roads, 2.3, "rgba(96,76,48,.85)");
  line(map.def.roads, 1.3, "#e6dcc0");
  x.lineCap = "butt";
  line(map.def.rails, 0.7, "rgba(44,38,30,.9)");
  x.lineCap = "butt";
  for (const p of map.def.rails ?? []) {
    x.strokeStyle = "rgba(44,38,30,.85)";
    x.lineWidth = 0.5 * k;
    for (let i = 1; i < p.length; i++) {
      const dx = p[i][0] - p[i - 1][0];
      const dz = p[i][1] - p[i - 1][1];
      const L = Math.sqrt(dx * dx + dz * dz);
      for (let d = 2; d < L; d += 4) {
        const a = p[i - 1][0] + (dx * d) / L;
        const b = p[i - 1][1] + (dz * d) / L;
        x.beginPath();
        x.moveTo((a - (dz / L) * 1.3) * k, (b + (dx / L) * 1.3) * k);
        x.lineTo((a + (dz / L) * 1.3) * k, (b - (dx / L) * 1.3) * k);
        x.stroke();
      }
    }
  }
  // nhà
  for (const p of map.props) {
    if (p.kind !== "house") continue;
    x.fillStyle = p.h > 7 ? "#4a4236" : "#6d604c";
    x.fillRect((p.x - p.w / 2) * k, (p.z - p.d / 2) * k, p.w * k, p.d * k);
  }
  for (const b of map.bridges) {
    x.strokeStyle = "#3a3126";
    x.lineWidth = 0.8 * k;
    for (const s2 of [-1, 1]) {
      x.beginPath();
      x.moveTo((b.x - b.hx * (b.half + 2) - b.hz * 3 * s2) * k, (b.z - b.hz * (b.half + 2) + b.hx * 3 * s2) * k);
      x.lineTo((b.x + b.hx * (b.half + 2) - b.hz * 3 * s2) * k, (b.z + b.hz * (b.half + 2) + b.hx * 3 * s2) * k);
      x.stroke();
    }
  }
  // lưới ô 1 km và khung
  x.strokeStyle = "rgba(90,72,46,.16)";
  x.lineWidth = 1;
  for (let a = 100; a < map.w; a += 100) {
    x.beginPath();
    x.moveTo(a * k, 0);
    x.lineTo(a * k, c.height);
    x.stroke();
  }
  for (let b = 100; b < map.h; b += 100) {
    x.beginPath();
    x.moveTo(0, b * k);
    x.lineTo(c.width, b * k);
    x.stroke();
  }
  return c;
}

/** Tấm giấy phủ lên cảnh thật, đậm dần khi phóng ra xa. Màu chủ đất loang nhẹ trên giấy. */
export function paperPlane(map: Terrain, tint: THREE.Texture, width: number, team: THREE.Color[]): THREE.Mesh {
  const t = new THREE.CanvasTexture(drawPaper(map, width));
  t.flipY = false;
  t.anisotropy = 4;
  t.colorSpace = THREE.NoColorSpace;
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { t: { value: t }, tTint: { value: tint }, a: { value: 0 }, uTeam: { value: team }, uNight: { value: 0 } },
    vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 u;uniform sampler2D t,tTint;uniform float a,uNight;uniform vec3 uTeam[4];void main(){vec3 c=texture2D(t,u).rgb;vec4 q=texture2D(tTint,u);float s=q.r+q.g;if(s>.02){vec3 o=sqrt((uTeam[0]*q.r+uTeam[1]*q.g)/s);float line=smoothstep(.3,.5,s)*(1.-smoothstep(.5,.7,s));c=mix(c,c*(o*.55+.6),smoothstep(.35,.65,s)*.55);c=mix(c,o*.6,line*.7);}c=mix(c,c*.8,smoothstep(.5,.9,q.b)*.4);c*=mix(vec3(1.),vec3(.62,.68,.82),uNight);gl_FragColor=vec4(c,a);}`
  });
  const g = new THREE.PlaneGeometry(map.w, map.h).rotateX(-Math.PI / 2).translate(map.w / 2, 0, map.h / 2);
  // ảnh canvas có gốc ở góc trên trái, trùng hướng x phải, z xuống
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  const p = new THREE.Mesh(g, m);
  p.renderOrder = 50;
  p.frustumCulled = false;
  return p;
}
