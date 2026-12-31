/**
 * MẶT ĐẤT. Màu đất (cỏ, đất trọc, lá rừng, ruộng, đường, sân phố, bờ cát) được card đồ họa tô sẵn MỘT LẦN vào một tấm ảnh lớn lúc vào trận,
 * nên mỗi khung hình chỉ còn đọc ảnh. Vết cháy và hố bom vẽ dồn vào một tấm riêng, bóng cây một tấm riêng, chỉ vẽ lại khi có thay đổi.
 */
import * as THREE from "three";
import { CELL, COARSE, type Terrain, WATER_Y } from "../sim/terrain";
import type { Province } from "../sim/types";
import type { Assets } from "./assets";
import { ENV, SEE_GLSL, SUN } from "./material";

const CHUNK = 64;
const FULL_VS = "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}";

interface Chunk {
  i: number;
  j: number;
  mesh: THREE.Mesh;
  near: THREE.BufferGeometry;
  far: THREE.BufferGeometry;
}

export class Ground {
  readonly group = new THREE.Group();
  readonly water: THREE.Mesh | null = null;
  readonly tint: THREE.DataTexture;
  private readonly base: THREE.WebGLRenderTarget;
  private readonly scar: THREE.WebGLRenderTarget;
  private readonly shade: THREE.WebGLRenderTarget;
  private readonly chunks: Chunk[] = [];
  private readonly normal: Int8Array;
  private readonly marks: { x: number; z: number; r: number; burn: number; dirt: number }[] = [];
  private readonly markScene = new THREE.Scene();
  private readonly markMesh: THREE.InstancedMesh;
  private readonly flat: THREE.OrthographicCamera;
  private readonly own: Int8Array;
  private readonly material: THREE.MeshStandardMaterial;
  shadeDirty = true;

  constructor(
    private readonly r: THREE.WebGLRenderer,
    private readonly A: Assets,
    private readonly map: Terrain,
    maxTex: number
  ) {
    const { w, h } = map;
    ENV.uMap.value.set(0, 0, w, h);
    const k = Math.min(maxTex / w, (maxTex * 0.75) / h, 7);
    const size = (q: number): [number, number] => [Math.round((w * k) / q), Math.round((h * k) / q)];
    const target = (q: number, mip: boolean): THREE.WebGLRenderTarget => {
      const [a, b] = size(q);
      const t = new THREE.WebGLRenderTarget(a, b, { depthBuffer: false, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter });
      t.texture.anisotropy = mip ? 4 : 1;
      return t;
    };
    this.base = target(1, true);
    this.scar = target(2, false);
    this.shade = target(2, false);
    this.flat = new THREE.OrthographicCamera(0, w, h, 0, -10, 10);
    this.normal = new Int8Array((map.nx + 1) * (map.nz + 1) * 4);
    this.own = new Int8Array(map.def.provinces.length).fill(-9);
    this.calcNormals(0, 0, map.nx, map.nz);
    this.paintBase();
    this.tint = new THREE.DataTexture(new Uint8Array(map.cx * map.cz * 4), map.cx, map.cz);
    this.tint.magFilter = this.tint.minFilter = THREE.LinearFilter;

    // dấu cháy: mỗi dấu một tấm tròn mềm, vẽ cộng dồn
    const g = new THREE.PlaneGeometry(2, 2);
    this.markMesh = new THREE.InstancedMesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcColorFactor,
        uniforms: { uN: { value: A.noise } },
        vertexShader: "varying vec2 u;varying vec3 c;varying float s;void main(){u=position.xy;c=instanceColor;s=instanceMatrix[3].x*.13+instanceMatrix[3].y*.07;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
        fragmentShader: "varying vec2 u;varying vec3 c;varying float s;uniform sampler2D uN;void main(){float d=length(u);vec3 n=texture2D(uN,u*.22+s).rgb;float ray=texture2D(uN,vec2(atan(u.y,u.x)*.8+s,.3)).g;float e=1.-smoothstep(.25+ray*.35,.7+n.r*.4,d);float k=1.-smoothstep(.1,.5+n.g*.4,d);gl_FragColor=vec4(c.r*e*(.6+n.b*.7),c.g*k*(.5+n.r*.9),0.,1.);}"
      }),
      64
    );
    this.markMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(64 * 3), 3);
    this.markMesh.frustumCulled = false;
    this.markScene.add(this.markMesh);
    this.clear(this.scar);
    this.clear(this.shade);

    this.material = this.groundMaterial();
    this.buildChunks();
    if (map.def.sea?.length || map.def.rivers?.length) {
      this.water = this.buildWater();
      this.group.add(this.water);
    }
    this.group.add(this.skirt());
  }

  private clear(t: THREE.WebGLRenderTarget): void {
    const old = this.r.getRenderTarget();
    const c = this.r.getClearColor(new THREE.Color());
    const a = this.r.getClearAlpha();
    this.r.setRenderTarget(t);
    this.r.setClearColor(0, 1);
    this.r.clear(true, false, false);
    this.r.setRenderTarget(old);
    this.r.setClearColor(c, a);
  }

  // ---------- hình khối ----------
  private calcNormals(i0: number, j0: number, i1: number, j1: number): void {
    const { nx, nz, height: H } = this.map;
    const W = nx + 1;
    for (let j = Math.max(0, j0); j <= Math.min(nz, j1); j++)
      for (let i = Math.max(0, i0); i <= Math.min(nx, i1); i++) {
        const k = j * W + i;
        const dx = (H[i < nx ? k + 1 : k] - H[i > 0 ? k - 1 : k]) / (CELL * (i > 0 && i < nx ? 2 : 1));
        const dz = (H[j < nz ? k + W : k] - H[j > 0 ? k - W : k]) / (CELL * (j > 0 && j < nz ? 2 : 1));
        const l = 1 / Math.sqrt(dx * dx + dz * dz + 1);
        this.normal[k * 4] = -dx * l * 127;
        this.normal[k * 4 + 1] = l * 127;
        this.normal[k * 4 + 2] = -dz * l * 127;
      }
  }
  private grid(ci: number, cj: number, step: number): THREE.BufferGeometry {
    const { nx, nz, height: H } = this.map;
    const i0 = ci * CHUNK;
    const j0 = cj * CHUNK;
    const a = Math.min(CHUNK, nx - i0) / step;
    const b = Math.min(CHUNK, nz - j0) / step;
    const n = (a + 1) * (b + 1);
    const pos = new Float32Array(n * 3);
    const nor = new Int8Array(n * 4);
    const idx = new Uint16Array(a * b * 6);
    let q = 0;
    for (let j = 0; j <= b; j++)
      for (let i = 0; i <= a; i++) {
        const k = (j0 + j * step) * (nx + 1) + i0 + i * step;
        pos[q * 3] = (i0 + i * step) * CELL;
        pos[q * 3 + 1] = H[k];
        pos[q * 3 + 2] = (j0 + j * step) * CELL;
        for (let c = 0; c < 3; c++) nor[q * 4 + c] = this.normal[k * 4 + c];
        q++;
      }
    q = 0;
    for (let j = 0; j < b; j++)
      for (let i = 0; i < a; i++) {
        const k = j * (a + 1) + i;
        idx.set([k, k + a + 1, k + 1, k + 1, k + a + 1, k + a + 2], q);
        q += 6;
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(nor, 4), 3, 0, true));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    return g;
  }
  private buildChunks(): void {
    const { nx, nz } = this.map;
    for (let j = 0; j < Math.ceil(nz / CHUNK); j++)
      for (let i = 0; i < Math.ceil(nx / CHUNK); i++) {
        const near = this.grid(i, j, 1);
        const far = this.grid(i, j, 4);
        const mesh = new THREE.Mesh(near, this.material);
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        this.chunks.push({ i, j, mesh, near, far });
        this.group.add(mesh);
      }
  }
  /** Đất vừa bị cày: dựng lại những mảng có ô đổi. */
  refresh(cells: Iterable<number>): void {
    const { cx, nx, nz } = this.map;
    const touch = new Set<Chunk>();
    const s = COARSE / CELL;
    for (const c of cells) {
      const i = (c % cx) * s;
      const j = Math.floor(c / cx) * s;
      this.calcNormals(i - 1, j - 1, i + s + 1, j + s + 1);
      for (const k of this.chunks) if (i + s >= k.i * CHUNK && i <= (k.i + 1) * CHUNK && j + s >= k.j * CHUNK && j <= (k.j + 1) * CHUNK) touch.add(k);
    }
    void nx;
    void nz;
    for (const k of touch) {
      const was = k.mesh.geometry === k.near;
      k.near.dispose();
      k.near = this.grid(k.i, k.j, 1);
      if (was) k.mesh.geometry = k.near;
    }
  }
  lod(far: boolean): void {
    for (const k of this.chunks) k.mesh.geometry = far ? k.far : k.near;
  }

  // ---------- tô màu một lần ----------
  private masks(): [THREE.DataTexture, THREE.DataTexture, THREE.DataTexture] {
    const { map } = this;
    const { nx, nz } = map;
    const n = nx * nz;
    const a = new Uint8Array(n * 4);
    const b = new Uint8Array(n * 4);
    const c = new Uint8Array(n * 4);
    const W = nx + 1;
    // khoảng cách tới nước (ô), để làm bờ cát và đất ẩm
    const dist = new Uint8Array(n).fill(255);
    const q: number[] = [];
    for (let k = 0; k < n; k++)
      if (map.water[k]) {
        dist[k] = 0;
        q.push(k);
      }
    for (let h = 0; h < q.length; h++) {
      const k = q[h];
      const d = dist[k] + 1;
      if (d > 12) break;
      const i = k % nx;
      if (i > 0 && dist[k - 1] > d) (dist[k - 1] = d), q.push(k - 1);
      if (i < nx - 1 && dist[k + 1] > d) (dist[k + 1] = d), q.push(k + 1);
      if (k >= nx && dist[k - nx] > d) (dist[k - nx] = d), q.push(k - nx);
      if (k < n - nx && dist[k + nx] > d) (dist[k + nx] = d), q.push(k + nx);
    }
    const farms = [...(map.def.towns ?? []).map((t) => [t.x, t.z, t.r + 62]), ...map.def.provinces.filter((p) => p.kind === "wild").map((p) => [p.x, p.z, 46])];
    if (map.def.sym) for (const f of farms.slice()) farms.push([map.w - f[0], map.h - f[1], f[2]]);
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        const h = j * W + i;
        const slope = Math.abs(map.height[h + 1] - map.height[h]) + Math.abs(map.height[h + W] - map.height[h]);
        a[k * 4] = map.road[k] === 1 ? 255 : map.road[k] === 2 ? 150 : 0;
        a[k * 4 + 1] = map.town[k] ? 255 : 0;
        a[k * 4 + 2] = Math.max(0, 255 - dist[k] * 24);
        a[k * 4 + 3] = map.water[k] * 85;
        b[k * 4] = map.swamp[k] ? 255 : 0;
        b[k * 4 + 1] = Math.min(255, Math.max(map.block[0][k] === 2 ? 255 : 0, (slope - 0.55) * 230));
        b[k * 4 + 2] = map.forest[k] ? 255 : 0;
        b[k * 4 + 3] = map.water[k] === 3 || (dist[k] < 6 && this.nearSea(k)) ? 255 : 0;
        let f = 0;
        const x = (i + 0.5) * CELL;
        const z = (j + 0.5) * CELL;
        if (slope < 0.35 && !map.forest[k] && dist[k] > 2 && !map.swamp[k]) for (const [fx, fz, fr] of farms) f = Math.max(f, 1 - Math.sqrt((x - fx) ** 2 + (z - fz) ** 2) / fr);
        c[k * 4] = Math.min(255, Math.max(0, f * 900));
        c[k * 4 + 1] = Math.min(255, Math.max(0, map.height[h] * 16));
        c[k * 4 + 3] = 255;
      }
    // sân bê tông quanh công trình
    for (const s of map.def.structs ?? [])
      for (let j = -5; j <= 5; j++)
        for (let i = -5; i <= 5; i++) {
          const d = Math.sqrt(i * i + j * j);
          const k = map.cell(s.x + i * CELL, s.z + j * CELL);
          if (d < 5.5 && !map.water[k]) c[k * 4 + 2] = Math.max(c[k * 4 + 2], d < 3.5 ? 200 : 90);
        }
    return [a, b, c].map((d) => {
      const t = new THREE.DataTexture(d, nx, nz);
      t.minFilter = t.magFilter = THREE.LinearFilter;
      t.needsUpdate = true;
      return t;
    }) as [THREE.DataTexture, THREE.DataTexture, THREE.DataTexture];
  }
  private nearSea(k: number): boolean {
    const { nx, nz, water } = this.map;
    const i = k % nx;
    const j = Math.floor(k / nx);
    for (const [a, b] of [[6, 0], [-6, 0], [0, 6], [0, -6], [4, 4], [-4, 4], [4, -4], [-4, -4]]) {
      const x = i + a;
      const z = j + b;
      if (x >= 0 && z >= 0 && x < nx && z < nz && water[z * nx + x] === 3) return true;
    }
    return false;
  }
  private paintBase(): void {
    const { map } = this;
    const [a, b, c] = this.masks();
    const m = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { tA: { value: a }, tB: { value: b }, tC: { value: c }, tG: { value: this.A.ground }, uN: { value: this.A.noise }, uS: { value: new THREE.Vector2(map.w, map.h) } },
      vertexShader: FULL_VS,
      // các lớp vân: 0 cỏ khô, 1 cỏ xanh, 2 đất rừng, 3 đất, 4 bê tông, 5 lá rụng, 6 cỏ khô thưa, 7 gạch vụn
      fragmentShader: `precision highp float;precision highp sampler2DArray;varying vec2 u;uniform sampler2D tA,tB,tC,uN;uniform sampler2DArray tG;uniform vec2 uS;
      float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      // mỗi mảng đất lệch vân đi một quãng khác nhau, để nhìn xa không thấy ô gạch lặp lại
      vec2 H(float i){return fract(sin(vec2(i*127.1,i*311.7))*43.7);}
      vec3 G(float l,vec2 p){float k=texture2D(uN,u*uS*.011).r*13.;float i=floor(k);vec2 dx=dFdx(p),dy=dFdy(p);
       return mix(textureGrad(tG,vec3(p+H(i),l),dx,dy).rgb,textureGrad(tG,vec3(p+H(i+1.),l),dx,dy).rgb,smoothstep(.15,.85,k-i));}
      vec3 N(vec2 p){float k=texture2D(uN,u*uS*.0137+.37).g*13.;float i=floor(k);vec2 dx=dFdx(p),dy=dFdy(p);
       return mix(textureGrad(uN,p+H(i),dx,dy).rgb,textureGrad(uN,p+H(i+1.),dx,dy).rgb,smoothstep(.15,.85,k-i));}
      void main(){vec2 p=u*uS;vec2 q=mat2(.8,-.6,.6,.8)*p;vec3 n1=texture2D(uN,p*.0045).rgb,n2=texture2D(uN,q*.031).rgb,n3=N(p*.19);
      vec2 w=u+(n3.rg-.5)*vec2(3.2)/uS+(n2.gb-.5)*vec2(3.)/uS;vec4 A=texture2D(tA,w),B=texture2D(tB,w),C=texture2D(tC,w);
      float lum=dot(mix(G(0.,p*.16),G(0.,q*.061),.45),vec3(.33))*2.3;
      vec3 kho=mix(vec3(.175,.152,.085),vec3(.215,.185,.108),smoothstep(.4,.62,n2.r)),dam=mix(vec3(.078,.092,.038),vec3(.112,.122,.052),n2.g);
      float am=A.b*.55+n1.r*1.25-.42+(n2.r-.5)*.7-C.g*.5;vec3 col=mix(kho,dam,smoothstep(.18,.72,am))*mix(1.,lum,.9)*(.8+n2.b*.26+n1.g*.2);col*=1.+(n3.g-.5)*.4;
      // ruộng: chia thửa theo ô xoay, mỗi thửa một màu, một hướng luống
      {float ang=floor(n1.b*3.)*.5;mat2 R=mat2(cos(ang),-sin(ang),sin(ang),cos(ang));vec2 f=R*p;vec2 sz=vec2(34.,21.);f.x+=floor(f.y/sz.y)*11.;vec2 id=floor(f/sz),fr=fract(f/sz)*sz;float hs=h2(id+floor(ang*9.));float edge=min(min(fr.x,sz.x-fr.x),min(fr.y,sz.y-fr.y));
       vec3 lua=hs<.3?vec3(.235,.19,.095):hs<.52?vec3(.15,.12,.075):hs<.75?vec3(.12,.135,.055):vec3(.19,.165,.085);float row=hs<.5?fr.x:fr.y;lua*=.86+.24*smoothstep(.2,.8,abs(fract(row*.42+(n3.r-.5)*.25)-.5)*2.);lua*=mix(1.,lum,.55)*(.86+n2.b*.3);
       lua=mix(lua,dam*lum*.95,smoothstep(1.1,.35,edge+(n3.b-.5)*.8));float k=smoothstep(.32,.5,C.r+(n2.r-.5)*.25)*step(.2,h2(id*1.7+3.));col=mix(col,lua,k*.92);}
      vec3 dat=mix(G(3.,p*.12),G(3.,q*.05),.4);dat=mix(vec3(dot(dat,vec3(.33))),dat,.38)*vec3(.96,.92,.82)*(.8+n2.r*.45);
      // rừng: đất ẩm và lá
      {float f=smoothstep(.25,.75,B.b+(n2.g-.5)*.5);vec3 r=mix(G(2.,p*.12),G(5.,q*.13),smoothstep(.35,.65,n2.b))*vec3(.62,.6,.5);col=mix(col,r*(.75+n1.g*.4),f*.86);}
      // sườn dốc và núi: đá xám
      {float r=smoothstep(.3,.75,B.g+(n3.b-.5)*.4+(n2.r-.5)*.3);vec3 d=mix(G(4.,p*.07),G(7.,q*.05),.3);d=vec3(dot(d,vec3(.33)))*vec3(.72,.69,.63)*(.7+n1.b*.6);col=mix(col,d,r*.9);}
      // đầm lầy
      col=mix(col,vec3(.055,.06,.032)*(.7+n3.g*.7),smoothstep(.3,.7,B.r+(n2.b-.5)*.5)*.85);
      // bờ nước: bùn ven sông, cát ven biển
      {float s=smoothstep(.62,.9,A.b+(n3.r-.5)*.12);vec3 bun=dat*vec3(.62,.6,.55),cat=vec3(.31,.27,.195)*(.72+dot(G(3.,p*.2),vec3(.33))*.9)*(.9+n3.g*.2);float sea=smoothstep(.4,.6,B.a);col=mix(col,mix(bun,cat,sea),mix(s,smoothstep(.36,.66,A.b+(n2.g-.5)*.2),sea));}
      // phố: nền đất nện lẫn gạch, sân bê tông của công trình
      {float t=smoothstep(.25,.7,A.g+(n2.r-.5)*.6);vec3 pho=mix(dat*.95,G(7.,p*.13)*vec3(.62,.58,.52),smoothstep(.42,.6,n2.b+n3.r*.2))*(.8+n1.r*.3);col=mix(col,pho,t*.8);
       float s=smoothstep(.28,.55,C.b+(n3.g-.5)*.12);vec3 san=G(4.,p*.16)*vec3(.62,.61,.6)*(.8+n2.g*.35);vec2 o=abs(fract(p/5.)-.5)*5.;san*=1.-.3*smoothstep(2.36,2.46,max(o.x,o.y));col=mix(col,mix(dat*.9,san,smoothstep(.4,.62,C.b+(n2.b-.5)*.2)),s);}
      // đường: đất nện, hai vệt bánh; đường ray: đá dăm
      {float k=smoothstep(.34,.52,A.r+(n3.r-.5)*.16);float ray=smoothstep(.44,.5,A.r)*(1.-smoothstep(.62,.68,A.r));vec3 d=mix(dat*vec3(1.3,1.24,1.12),G(4.,p*.12)*vec3(.6,.57,.52),A.g*.8)*(.86+n3.b*.26);col=mix(col,d,k*.9);}
      gl_FragColor=vec4(sqrt(clamp(col,0.,1.)),1.);}`
    });
    const s = new THREE.Scene();
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
    q.frustumCulled = false;
    s.add(q);
    const old = this.r.getRenderTarget();
    this.r.setRenderTarget(this.base);
    this.r.render(s, new THREE.Camera());
    this.r.setRenderTarget(old);
    m.dispose();
    q.geometry.dispose();
    a.dispose();
    b.dispose();
    c.dispose();
  }

  private groundMaterial(): THREE.MeshStandardMaterial {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, ENV, { tBase: { value: this.base.texture }, tScar: { value: this.scar.texture }, tShade: { value: this.shade.texture }, tTint: { value: this.tint }, tG: { value: this.A.ground }, tGN: { value: this.A.groundN } });
      s.vertexShader = "varying vec3 vW;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvW=transformed;");
      s.fragmentShader =
        `precision highp sampler2DArray;varying vec3 vW;uniform sampler2D tBase,tScar,tShade,tTint,uNoise;uniform sampler2DArray tG,tGN;uniform float uSnow,uWet,uNight;uniform vec3 uTeam[4];float gShade,gScorch,gSnow;\n` +
        SEE_GLSL +
        s.fragmentShader
          .replace(
            "#include <color_fragment>",
            `vec2 uv0=(vW.xz-uMap.xy)/uMap.zw;{vec3 t=texture2D(tBase,uv0).rgb;vec3 c=t*t;vec2 p=vW.xz;vec4 sc=texture2D(tScar,vec2(uv0.x,uv0.y));vec3 n=texture2D(uNoise,p*.12).rgb;
        gShade=texture2D(tShade,uv0).r;gScorch=sc.r;
        float near=1.-smoothstep(200.,400.,length(vViewPosition));if(near>.01){vec2 r=mat2(.83,-.56,.56,.83)*p;float d=dot(texture(tG,vec3(p*.31,2.)).rgb*.55+texture(tG,vec3(r*.117,2.)).rgb*.45,vec3(.33))*4.2;c*=mix(1.,d,.42*near);}
        vec3 dirt=vec3(.115,.088,.06)*(.7+n.r*.7);c=mix(c,dirt,clamp(sc.g*1.2,0.,.9));c=mix(c,vec3(.024,.022,.02)*(.8+n.g*.6),clamp(sc.r*1.05*(.6+n.b*.7),0.,.9));
        float up=normalize(vNormal).y;gSnow=smoothstep(1.-uSnow,1.3-uSnow,texture2D(uNoise,p*.021).r*.6+n.g*.35+.32)*(1.-clamp(sc.r+sc.g,0.,1.)*.85)*smoothstep(.02,.2,uSnow);c=mix(c,vec3(.7,.74,.8)*(.88+n.b*.16),gSnow*.93);
        c*=1.-uWet*.34*(1.-gSnow);
        vec4 q=texture2D(tTint,uv0);float a=q.r+q.g;if(a>.02){vec3 own=(uTeam[0]*q.r+uTeam[1]*q.g)/a;float line=smoothstep(.3,.5,a)*(1.-smoothstep(.5,.7,a));c=mix(c,own*(.25+dot(c,vec3(.33))*1.4),(.07*smoothstep(.3,.7,a)+line*.34));}
        c=mix(c,c*.72,smoothstep(.45,.8,q.b)*.55);
        diffuseColor.rgb=c;}`
          )
          .replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(.97,.5,uWet*(1.-gSnow));")
          .replace("#include <normal_fragment_maps>", `{vec2 p=vW.xz;float near=1.-smoothstep(150.,320.,length(vViewPosition));if(near>.01){vec2 r=mat2(.83,-.56,.56,.83)*p;vec3 n=(texture(tGN,vec3(p*.23,2.)).xyz+texture(tGN,vec3(r*.09,2.)).xyz)-1.;normal=normalize(normal+mat3(viewMatrix)*vec3(n.x,0.,-n.y)*.75*near*(1.-gSnow*.6));}}`)
          .replace("#include <aomap_fragment>", "reflectedLight.directDiffuse*=1.-gShade*.8;reflectedLight.indirectDiffuse*=1.-gShade*.3;")
          .replace("#include <opaque_fragment>", "outgoingLight=seeMix(outgoingLight,vW.xz);\n#include <opaque_fragment>");
    };
    m.customProgramCacheKey = () => "dat-moi";
    return m;
  }

  // ---------- nước ----------
  private buildWater(): THREE.Mesh {
    const { map } = this;
    const { nx, nz } = map;
    const n = nx * nz;
    const d = new Uint8Array(n * 4);
    const dist = new Uint8Array(n).fill(255);
    const q: number[] = [];
    for (let k = 0; k < n; k++)
      if (!map.water[k]) {
        dist[k] = 0;
        const i = k % nx;
        if ((i > 0 && map.water[k - 1]) || (i < nx - 1 && map.water[k + 1]) || (k >= nx && map.water[k - nx]) || (k < n - nx && map.water[k + nx])) q.push(k);
      }
    for (let h = 0; h < q.length; h++) {
      const k = q[h];
      const e = dist[k] + 1;
      if (e > 30) break;
      const i = k % nx;
      for (const v of [i > 0 ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k >= nx ? k - nx : -1, k < n - nx ? k + nx : -1])
        if (v >= 0 && dist[v] > e) {
          dist[v] = e;
          q.push(v);
        }
    }
    for (let k = 0; k < n; k++) {
      d[k * 4] = Math.min(255, dist[k] * 8.2);
      d[k * 4 + 1] = map.water[k] === 3 ? 255 : map.water[k] === 2 ? 120 : 0;
      d[k * 4 + 3] = 255;
    }
    const t = new THREE.DataTexture(d, nx, nz);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    const m = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { ...ENV, tW: { value: t }, uSun: { value: SUN }, uLight: { value: new THREE.Color(1, 0.86, 0.66) }, uSky: { value: new THREE.Color(0.36, 0.42, 0.5) } },
      vertexShader: "varying vec3 vW;varying vec3 vV;void main(){vec4 q=modelMatrix*vec4(position,1.);vW=q.xyz;vV=cameraPosition-q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}",
      fragmentShader: `varying vec3 vW,vV;uniform sampler2D tW,uNoise;uniform float uTime,uNight,uSnow;uniform vec3 uSun,uLight,uSky;
      ${SEE_GLSL}
      void main(){vec2 p=vW.xz;vec2 uv=(p-uMap.xy)/uMap.zw;vec4 w=texture2D(tW,uv);bool out_=any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.)));float land=0.;if(out_){land=1.-step(.5,texture2D(tW,clamp(uv,.003,.997)).g);w=vec4(1.);}
      float t=uTime;vec3 a=texture2D(uNoise,p*.021+vec2(t*.012,t*.006)).rgb,b=texture2D(uNoise,p*.047-vec2(t*.014,-t*.01)).rgb,c=texture2D(uNoise,p*.13+vec2(-t*.03,t*.021)).rgb;
      vec2 g=(a.rg-.5)*.5+(b.gb-.5)*.42+(c.rb-.5)*.3;vec3 N=normalize(vec3(g.x*.55,1.,g.y*.55));vec3 V=normalize(vV);
      float deep=w.r,sea=w.g;vec3 col=mix(vec3(.105,.125,.095),mix(vec3(.05,.078,.075),vec3(.026,.05,.062),smoothstep(.25,1.,deep)),smoothstep(.05,.45,deep)*mix(.6,1.,sea));
      float fr=.03+.6*pow(1.-max(dot(N,V),0.),4.);col=mix(col,uSky*.62,fr);float sp=pow(max(dot(reflect(-uSun,N),V),0.),90.);col+=uLight*sp*.9*(1.-uNight*.8);
      col*=.86+a.b*.3;
      float f=smoothstep(.17,.02,deep+(b.r-.5)*.12+sin(t*.7+a.r*9.)*.018)*sea;float line=smoothstep(.46,.6,c.g*.55+texture2D(uNoise,p*.27-vec2(t*.03,0.)).b*.5)*f;col=mix(col,vec3(.42,.44,.42),line*.6);
      vec3 e=texture2D(uNoise,p*.31+vec2(t*.05,-t*.02)).rgb;float cap=smoothstep(.6,.7,a.g*.3+c.r*.35+e.g*.35)*smoothstep(.56,.66,b.b)*smoothstep(.4,.9,deep)*sea;col=mix(col,vec3(.36,.4,.42),cap*.4);
      col*=mix(1.,.2,uNight);col=mix(col,vec3(.55,.6,.66),uSnow*.18*(1.-sea));
      if(out_)col*=smoothstep(140.,0.,max(max(-uv.x,uv.x-1.)*uMap.z,max(-uv.y,uv.y-1.)*uMap.w))*.8+.2;
      col=mix(col,vec3(.021,.0225,.0205)*(.8+a.r*.4),land);
      col=seeMix(col,p);gl_FragColor=vec4(col,max(land,mix(.72,.97,smoothstep(0.,.35,deep))));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
    });
    const pad = map.def.sea?.length ? 260 : 0;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(map.w + pad * 2, map.h + pad * 2).rotateX(-Math.PI / 2).translate(map.w / 2, WATER_Y, map.h / 2), m);
    mesh.renderOrder = 2;
    return mesh;
  }
  /** Mép bản đồ: viền tối như mép bàn, để mắt không thấy đất bị cắt cụt. */
  private skirt(): THREE.Mesh {
    const { w, h } = this.map;
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      uniforms: { s: { value: new THREE.Vector2(w, h) } },
      vertexShader: "varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 p;uniform vec2 s;void main(){vec2 d=max(-p,p-s);float o=max(d.x,d.y);float a=smoothstep(-16.,0.,o);gl_FragColor=vec4(vec3(.045,.048,.045),${this.map.def.sea?.length ? "a*.55*(1.-smoothstep(0.,4.,o))+smoothstep(60.,240.,o)" : "a"});}`
    });
    const g = new THREE.PlaneGeometry(w + 1600, h + 1600).rotateX(-Math.PI / 2).translate(w / 2, 1, h / 2);
    const k = new THREE.Mesh(g, m);
    k.renderOrder = 60;
    return k;
  }

  // ---------- thay đổi trong trận ----------
  /** Vết cháy, đất cày. Dồn lại rồi vẽ một lượt. */
  mark(x: number, z: number, r: number, burn: number, dirt: number): void {
    this.marks.push({ x, z, r, burn, dirt });
  }
  flush(): void {
    if (!this.marks.length) return;
    const M = new THREE.Matrix4();
    while (this.marks.length) {
      const L = this.marks.splice(0, 64);
      L.forEach((m, i) => {
        M.makeScale(m.r, m.r, 1).setPosition(m.x, m.z, 0);
        this.markMesh.setMatrixAt(i, M);
        this.markMesh.instanceColor!.setXYZ(i, m.burn, m.dirt, 0);
      });
      this.markMesh.count = L.length;
      this.markMesh.instanceMatrix.needsUpdate = true;
      this.markMesh.instanceColor!.needsUpdate = true;
      this.pass(this.scar, this.markScene);
    }
  }
  /** Vẽ một cảnh phẳng (x, z) vào tấm ảnh, giữ những gì đã có. */
  private pass(t: THREE.WebGLRenderTarget, s: THREE.Scene, clear = false): void {
    const old = this.r.getRenderTarget();
    const auto = this.r.autoClear;
    const sh = this.r.shadowMap.enabled;
    this.r.autoClear = false;
    this.r.shadowMap.enabled = false;
    if (clear) this.clear(t);
    this.r.setRenderTarget(t);
    this.r.render(s, this.flat);
    this.r.setRenderTarget(old);
    this.r.autoClear = auto;
    this.r.shadowMap.enabled = sh;
  }
  /** Bóng cây: vẽ mọi bóng vào một tấm, chỉ làm lại khi cây đổi. */
  drawShade(s: THREE.Scene): void {
    this.pass(this.shade, s, true);
    this.shadeDirty = false;
  }
  /** Đất của nước đang đứng ngoài thì không tô: tô đỏ là mời người chơi đánh nhầm. */
  setOwners(P: readonly Province[], peace: ReadonlySet<number>): boolean {
    let change = false;
    P.forEach((p, i) => {
      const o = p.owner >= 0 && peace.has(p.nation) ? -1 : p.owner;
      if (this.own[i] !== o) {
        this.own[i] = o;
        change = true;
      }
    });
    if (!change) return false;
    const { cx, cz, prov } = this.map;
    const d = this.tint.image.data as Uint8Array;
    for (let j = 0; j < cz; j++)
      for (let i = 0; i < cx; i++) {
        const k = j * cx + i;
        const p = prov[k];
        const o = p === 255 ? -1 : this.own[p];
        d[k * 4] = o === 0 ? 255 : 0;
        d[k * 4 + 1] = o === 1 ? 255 : 0;
        const e = (q: number): boolean => q >= 0 && q < prov.length && prov[q] !== p && prov[q] !== 255;
        d[k * 4 + 2] = p !== 255 && ((i < cx - 1 && e(k + 1)) || (j < cz - 1 && e(k + cx))) ? 255 : 0;
        d[k * 4 + 3] = 255;
      }
    // làm mịn mép cho khỏi răng cưa
    const t = new Uint8Array(d.length);
    for (let n = 0; n < 2; n++) {
      t.set(d);
      for (let j = 1; j < cz - 1; j++)
        for (let i = 1; i < cx - 1; i++) {
          const k = (j * cx + i) * 4;
          for (const c of [0, 1]) d[k + c] = (t[k + c] * 4 + (t[k + c - 4] + t[k + c + 4] + t[k + c - cx * 4] + t[k + c + cx * 4]) * 2 + t[k + c - 4 - cx * 4] + t[k + c + 4 - cx * 4] + t[k + c - 4 + cx * 4] + t[k + c + 4 + cx * 4]) / 16;
        }
    }
    this.tint.needsUpdate = true;
    return true;
  }
  dispose(): void {
    for (const c of this.chunks) {
      c.near.dispose();
      c.far.dispose();
    }
    this.base.dispose();
    this.scar.dispose();
    this.shade.dispose();
    this.tint.dispose();
    this.material.dispose();
    this.markMesh.dispose();
    this.water?.geometry.dispose();
  }
}
