/**
 * BỀ MẶT CHUNG: một chương trình vẽ cho mọi nhà, xe, tàu, công trình. Bẩn chân tường, mòn cạnh, gỉ, bụi mặt trên đều tính lúc vẽ,
 * số liệu lấy từ bảng vật liệu (matlist.ts). Thời tiết (tuyết phủ, ướt mưa), đêm và vùng ngoài tầm nhìn cũng nằm ở đây.
 */
import * as THREE from "three";
import type { Assets } from "./assets";
import { MATS, TEX } from "./matlist";

/** Biến dùng chung của cả cảnh: đổi một chỗ, mọi vật liệu đổi theo. */
export const ENV = {
  uTime: { value: 0 },
  uSnow: { value: 0 },
  uWet: { value: 0 },
  uNight: { value: 0 },
  /** 0 = cảnh thật, 1 = bản đồ giấy */
  uPaper: { value: 0 },
  uNoise: { value: null as THREE.Texture | null },
  /** ảnh tầm nhìn: đỏ = đang thấy, lục = đã từng thấy */
  uSee: { value: null as THREE.Texture | null },
  /** 1 = bật lớp tầm nhìn */
  uSeeOn: { value: 0 },
  uMap: { value: new THREE.Vector4(-200, -140, 400, 280) },
  /** màu phe: ta, địch, bên thứ ba, trung lập */
  uTeam: { value: [new THREE.Color(0x3f7fc0), new THREE.Color(0xb8392c), new THREE.Color(0xb9a13c), new THREE.Color(0x8f9088)] },
  /** màu sơn xe từng bên */
  uPaint: { value: [new THREE.Color(0.86, 0.88, 0.8), new THREE.Color(0.94, 0.83, 0.66), new THREE.Color(0.8, 0.86, 0.72), new THREE.Color(0.9, 0.9, 0.88)] }
};
export const SUN = new THREE.Vector3(-0.72, 0.8, 0.44).normalize();

/** Bớt rực, tối ngả lạnh, sáng ngả ấm; lửa và màu phe giữ độ rực (cùng công thức bản thử chiến địa đã được duyệt). */
let toned = false;
export function installTone(): void {
  if (toned) return;
  toned = true;
  THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
    "vec3 CustomToneMapping( vec3 color ) { return color; }",
    `vec3 CustomToneMapping(vec3 c){c=ACESFilmicToneMapping(c);float l=dot(c,vec3(.2126,.7152,.0722)),r=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));c=mix(vec3(l),c,mix(.74,1.,smoothstep(.22,.55,r)));c*=mix(vec3(.92,.98,1.07),vec3(1.05,1.,.93),smoothstep(.02,.4,l));return clamp(c,0.,1.);}`
  );
}

const f = (x: number): string => x.toFixed(4);
const table = (): string => {
  const a = MATS.map((m) => `vec4(${f(TEX.indexOf(m.tex))},${f(m.rough)},${f(m.metal)},${f(m.bump)})`);
  const b = MATS.map((m) => `vec4(${f(m.dirt)},${f(m.dirtH)},${f(m.top)},${f(m.wear)})`);
  const c = MATS.map((m) => `vec4(${f(m.blotch)},${f(m.rust)},${f(m.glow)},${m.key === "phe" ? "1." : m.key === "xe" ? "2." : m.key === "trong" ? "3." : "0."})`);
  const d = MATS.map((m) => `vec3(${m.mul.map(f).join(",")})`);
  const n = MATS.length;
  return `const vec4 MA[${n}]=vec4[${n}](${a.join(",")});const vec4 MB[${n}]=vec4[${n}](${b.join(",")});const vec4 MC[${n}]=vec4[${n}](${c.join(",")});const vec3 MD[${n}]=vec3[${n}](${d.join(",")});\n`;
};
/** Mã che bớt vùng ngoài tầm nhìn, dùng chung cho đất, cây, nhà. */
export const SEE_GLSL = `uniform sampler2D uSee;uniform float uSeeOn;uniform vec4 uMap;
vec3 seeMix(vec3 c,vec2 p){if(uSeeOn<.01)return c;float s=texture2D(uSee,(p-uMap.xy)/uMap.zw).r;float l=dot(c,vec3(.3,.59,.11));return mix(c,mix(vec3(l),c,.35)*vec3(.34,.38,.46),(1.-smoothstep(.2,.8,s))*uSeeOn);}\n`;

export function surface(A: Assets, kind: "inst" | "one" = "inst"): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  ENV.uNoise.value = A.noise;
  m.defines = { USE_UV: "" };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, ENV, { tS: { value: A.surf }, tSN: { value: A.surfN } });
    s.vertexShader =
      `attribute vec4 aC;attribute vec4 aA;attribute vec4 aI;varying vec3 vCol;varying vec3 vL;varying vec3 vNL;varying vec3 vW;varying vec2 vT;varying vec2 vAW;flat varying int vM;varying vec4 vI;uniform vec3 uTeam[4];uniform vec3 uPaint[4];\n` +
      table() +
      s.vertexShader
        .replace("#include <uv_vertex>", "vT=uv;")
        .replace(
          "#include <project_vertex>",
          `#include <project_vertex>
      {int k=int(aA.x+.5);vM=k;vI=aI;vec3 c=aC.rgb*aC.rgb;int s=int(aI.x+.5);if(MC[k].w==1.)c=uTeam[s]*(.75+.25*step(.02,c.b));else if(MC[k].w==2.)c*=uPaint[s];vCol=c*MD[k];vAW=vec2(aA.y,aA.z)/255.;vL=transformed;vNL=objectNormal;vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        q=instanceMatrix*q;
      #endif
      vW=(modelMatrix*q).xyz;}`
        );
    s.fragmentShader =
      `precision highp sampler2DArray;varying vec3 vCol;varying vec3 vL;varying vec3 vNL;varying vec3 vW;varying vec2 vT;varying vec2 vAW;flat varying int vM;varying vec4 vI;uniform sampler2DArray tS,tSN;uniform sampler2D uNoise;uniform float uSnow,uWet,uNight,uTime;\n` +
      table() +
      SEE_GLSL +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `vec4 mA=MA[vM],mB=MB[vM],mC=MC[vM];float snowK=0.;
      {vec3 L=vL,an=abs(vNL);vec2 nu=an.y>.6?L.xz:(an.x>an.z?L.zy:L.xy);nu+=vI.zz*7.3;vec3 n1=texture2D(uNoise,nu*.045).rgb,n2=texture2D(uNoise,nu*.31+.37).rgb;
      vec3 c=vCol*texture(tS,vec3(vT,mA.x)).rgb;
      c*=1.+(n1.r-.5)*mC.x*2.+(n2.g-.5)*mC.x;
      if(an.y<.6){float v=texture2D(uNoise,vec2(nu.x*.9,nu.y*.05)).g*.5+texture2D(uNoise,vec2(nu.x*2.3,nu.y*.09)).r*.5;c*=1.-smoothstep(.46,.72,v)*smoothstep(.3,.62,n1.g*.6+n2.r*.4)*min(.42,mC.x*1.7);}
      c=mix(c,vec3(.13,.08,.05)*(.6+n2.b),smoothstep(.52,.72,n2.r*.6+n1.g*.4+vAW.y*.12)*mC.y);
      c=mix(c,c*1.7+.05,min(1.,clamp(vAW.y*1.5+n2.b*.9-1.02,0.,1.)*2.4)*mB.w);
      c=mix(c,vec3(.19,.16,.11)*(.7+n2.g*.7),smoothstep(mB.y,0.,L.y+(n2.r-.5)*1.5*mB.y)*mB.x*step(-.6,L.y));
      float up=normalize(vNL).y;c=mix(c,vec3(.17,.155,.105)*(.7+n2.b*.6),smoothstep(.45,.95,up)*smoothstep(.34,.62,n2.r*.55+n1.r*.45)*mB.z);
      // cháy xém khi hư hại
      float ch=clamp(vI.y*1.5-(n1.b*.7+n2.r*.5)*.9,0.,1.);c=mix(c,vec3(.028,.025,.022)*(.6+n2.g),ch*.92);
      snowK=mC.z>.5?0.:smoothstep(.5,.85,up+(n2.r-.5)*.5)*smoothstep(1.-uSnow,1.25-uSnow,n1.g*.5+n2.b*.4+.3)*smoothstep(.02,.2,uSnow)*(1.-ch*.6);c=mix(c,vec3(.74,.78,.84)*(.86+n2.g*.2),snowK);
      c*=1.-uWet*.32*(1.-snowK);
      diffuseColor.rgb=c;}`
        )
        .replace("#include <roughnessmap_fragment>", `float roughnessFactor=mix(mA.y,mix(mA.y,.34,.6),uWet*(1.-snowK));roughnessFactor=mix(roughnessFactor,.95,snowK);`)
        .replace("#include <metalnessmap_fragment>", `float metalnessFactor=mA.z*(1.-snowK);`)
        .replace(
          "#include <normal_fragment_maps>",
          `{vec3 nt=texture(tSN,vec3(vT,mA.x)).xyz*2.-1.;nt.xy*=mA.w*(1.-snowK);vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vT),s1=dFdy(vT);vec3 S=normalize(q0*s1.t-q1*s0.t+1e-6),T_=normalize(-q0*s1.s+q1*s0.s+1e-6);normal=normalize(S*nt.x+T_*nt.y+normal*max(nt.z,.2));}`
        )
        .replace("#include <emissivemap_fragment>", `totalEmissiveRadiance+=vCol*mC.z*(1.4+uNight*5.)*(1.-vI.y);if(vM==16||(mA.y<.2&&mC.w==0.)){float w=fract(sin(dot(floor(vL.xz*.7+vI.z*9.),vec2(12.9,78.2)))*437.5);totalEmissiveRadiance+=vec3(1.,.66,.3)*uNight*step(.45,w)*vI.w*.9*(1.-vI.y);}`)
        .replace("#include <aomap_fragment>", `{float ao=vAW.x;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(1.,ao,.42);}`)
        .replace("#include <opaque_fragment>", `outgoingLight=seeMix(outgoingLight,vW.xz);\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "mat-chung-" + kind;
  return m;
}
/** Bóng màu phe hiện xuyên qua tán cây và nóc nhà: chỉ vẽ nơi cây đã ghi dấu (xem flora.ts). */
export function ghost(): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthFunc: THREE.GreaterDepth, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp });
  m.stencilRef = 1;
  // mỗi điểm ảnh chỉ tô một lần: tô xong ghi dấu 0
  m.stencilZPass = THREE.ZeroStencilOp;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTeam: ENV.uTeam, uNight: ENV.uNight });
    s.vertexShader = "attribute vec4 aI;varying vec3 vG;uniform vec3 uTeam[4];\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvG=uTeam[int(aI.x+.5)];");
    s.fragmentShader = "varying vec3 vG;uniform float uNight;\n" + s.fragmentShader.replace("#include <color_fragment>", "diffuseColor=vec4((vG*1.15+.01)*mix(1.,.42,uNight),.55);");
  };
  m.customProgramCacheKey = () => "bong-xuyen";
  return m;
}
/** Viền màu phe quanh quân ở mức chơi chính: cùng khối đó phồng ra một chút, chỉ vẽ mặt sau. */
export const OUTLINE = { value: 0 };
export function outline(patch?: (s: { uniforms: Record<string, unknown>; vertexShader: string }) => void, side = "int(aI.x+.5)"): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    patch?.(s as never);
    Object.assign(s.uniforms, { uTeam: ENV.uTeam, uOut: OUTLINE, uNight: ENV.uNight });
    s.vertexShader = (patch ? "" : "attribute vec4 aI;") + "varying vec3 vG;uniform vec3 uTeam[4];uniform float uOut;\n" + s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
      {vec3 n=OUT_N;
      #ifdef USE_INSTANCING
        n=mat3(instanceMatrix)*n;
      #endif
      vec4 v=viewMatrix*vec4(normalize(n),0.);gl_Position=projectionMatrix*(mvPosition+vec4(normalize(v.xyz)*uOut,0.));}
      vG=uTeam[${side}];`);
    s.fragmentShader = "varying vec3 vG;uniform float uNight;\n" + s.fragmentShader.replace("#include <color_fragment>", "diffuseColor=vec4(vG*(.92-uNight*.3)+.01,1.);");
  };
  m.defines = { OUT_N: patch ? "(R*(mat3(B)*normal))" : "normal" };
  m.customProgramCacheKey = () => "vien" + (patch ? "-linh" : "");
  return m;
}
