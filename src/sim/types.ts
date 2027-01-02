/** Kiểu dữ liệu chung của lõi. Không có luật ở đây. */
import { RIFLE } from "../content/weapons";
import { DIV_SUPPLY } from "../content/economy";
import { MORALE } from "../content/effects";
import type { UnitKind } from "../content/units";
import { type P2 } from "./fmath";
import type { ProvinceKind, Pt } from "./mapdef";
import type { Cover } from "./terrain";

/** 0 là phe người chơi, 1 là phe địch (kể cả đồng minh của địch). */
export type Side = 0 | 1;
/** 0 Lạc Hà, 1 Karveth, 2 Sorenna, 3 nước trung lập */
export type Nation = number;

export type Role = "lead" | "mg" | "at" | "medic" | "rifle";

/** Chỗ bắn của xe: đứng ở (x, z) quay về (hx, hz); n là chỗ thụt vào để nạp đạn. */
export interface Spot {
  x: number;
  z: number;
  hx: number;
  hz: number;
  score: number;
  seen: number;
  risk: number;
  n: P2 | null;
}

export type ActKind = "idle" | "cover" | "move" | "dive" | "throw" | "drag" | "treat" | "dig" | "down" | "getup" | "dead";
/** Việc đang làm của một người lính. */
export interface Act {
  k: ActKind;
  t: number;
  phase?: "duck" | "fire" | "reload";
  dur?: number;
  path?: Pt[];
  i?: number;
  speed?: number;
  why?: "advance" | "save" | "follow" | "dig" | "column" | "flee";
  x?: number;
  z?: number;
  hx?: number;
  hz?: number;
  cover?: Cover;
  thrown?: boolean;
  mark?: { x: number; z: number; t: number };
  tries?: number;
}

export type VehicleMode = "go" | "column" | "back" | "charge";

export class Unit {
  px: number;
  pz: number;
  pa: number;
  ta: number;
  pta: number;
  v = 0;
  hp: number;
  hp0: number;
  seen: number[] = [];
  reload = 0;
  hitAt = -9;
  shotAt = -9;
  kills = 0;
  smoke = 1;
  // --- xe ---
  path: Pt[] | null = null;
  pi = 0;
  mode: VehicleMode = "go";
  spot: Spot | null = null;
  dest: P2 | null = null;
  back = false;
  limit = 1;
  goAt = -9;
  target = -1;
  /** 1: đang ở chỗ bắn, 0: đang thụt vào nạp đạn */
  peek = 1;
  bound = false;
  hurt = 0;
  flankAt = -9;
  hitBy = -1;
  dodgeAt = 0;
  pickAt = 0;
  mgAt = 0;
  stun = 0;
  elev = 0;
  ahead = -1;
  col = 0;
  stuck = 0;
  stuckN = 0;
  mark: { x: number; z: number; t: number; p: Pt[] } | null = null;
  ghost = 0;
  /** ụ đất che xe: chỉ số công sự, -1 là chỗ này không đắp được */
  berm: number | null = null;
  volley: { m: FireMission; n: number; t: number } | null = null;
  shotsSince = 0;
  offX = 0;
  offZ = 0;
  radar = false;
  missiles = 0;
  // --- lính ---
  role: Role = "rifle";
  squad = 0;
  sup = 0;
  stand = 1;
  ammo: number = RIFLE.mag;
  nx: number;
  nz = 0;
  cover: Cover | null = null;
  act: Act = { k: "idle", t: 0 };
  sign: { k: "point" | "go"; t: number; x: number; z: number } | null = null;
  thinkAt = 0;
  helper = -1;
  helping = -1;
  bleed = 0;
  downed = false;
  dodge = -1;
  /** xe đang lao tới: bước sang (x, z) bao xa thì thoát; tính lại mỗi nhịp */
  lane: { x: number; z: number; need: number } | null = null;
  lookAt = 0;
  burst = 0;
  work = -1;
  workSlot = 0;
  /** đang bắn phá công trình nào của địch, -1 là không */
  siege = -1;
  /** đang ngồi xe: id xe chở, -2 là xe tải */
  ride = -1;
  /** độ cao khi bay hoặc nhảy dù */
  alt = 0;
  /** đã rời bàn (rút về hậu phương, nhập đội): không vẽ xác */
  gone = false;

  constructor(
    readonly id: number,
    readonly kind: UnitKind,
    readonly side: Side,
    readonly nation: Nation,
    public bn: Battalion,
    readonly i: number,
    public x: number,
    public z: number,
    public a: number,
    hp: number
  ) {
    this.px = x;
    this.pz = z;
    this.pa = a;
    this.ta = a;
    this.pta = a;
    this.hp = hp;
    this.hp0 = hp;
    this.nx = side ? -1 : 1;
  }
  get vehicle(): boolean {
    return this.kind !== "inf";
  }
  /** còn đánh được */
  get up(): boolean {
    return this.hp > 0 && this.act.k !== "down";
  }
}

export type TaskKind = "march" | "hold" | "pin" | "assault" | "charge" | "fallback" | "follow";
/** Việc tướng giao cho một tiểu đoàn: làm gì, ở đâu, quay mặt về đâu. */
export interface Task {
  k: TaskKind;
  x: number;
  z: number;
  hx: number;
  hz: number;
  /** tới nơi thì chuyển sang việc này */
  then?: TaskKind;
  /** đi kín, né chỗ bị nhìn thấy */
  quiet?: boolean;
  holdFire?: boolean;
  hide?: boolean;
  hard?: boolean;
  bait?: boolean;
  path?: Pt[] | null;
  delay?: number;
  R?: number;
  follow?: Battalion;
  /** Tử thủ: không tan hàng, không lùi */
  stand?: boolean;
  // --- trạng thái chạy ---
  at?: number;
  started?: boolean;
  set?: boolean;
  setAt?: number;
  face?: number;
  dug?: boolean;
  sq0?: boolean;
  sq1?: boolean;
}

export interface FireMission {
  x: number;
  z: number;
  r: number;
  n: number;
  kind: "he" | "smoke";
  /** bắn thử: gọi lại khi biết viên thử rơi ở đâu */
  spot?: (x: number, z: number) => void;
  done?: number[];
  load?: Volley;
}

/** Một loạt oanh tạc hay một dải bom, để đếm kết quả. */
export interface Volley {
  side: Side;
  x: number;
  z: number;
  left: number;
  until: number;
  cars: number;
  men: number;
  works: number;
  houses: number;
  bomb: boolean;
}

/** Điều phe mình biết về một đơn vị địch: chỗ thấy cuối, lúc nào, đang đi đâu. */
export interface Intel {
  id: number;
  x: number;
  z: number;
  t: number;
  kind: UnitKind | "ghost";
  a: number;
  hp: number;
  v: number;
  back: boolean;
  div: number;
  /** điểm ngờ, chưa thấy ai */
  guess?: boolean;
}

export class Battalion {
  units: Unit[] = [];
  task: Task;
  queue: FireMission[] = [];
  foes: Intel[] = [];
  c: P2 = { x: 0, z: 0 };
  hot = false;
  hotAt = -99;
  there = false;
  /** đã lộ hoặc được phép nổ súng */
  loud = false;
  turnAt = 0;
  smokeAt = 0;
  spreadAt = -99;
  target = -1;
  turn = 0;
  digAt = 0;
  refillAt = 0;
  fleeAt = 0;
  calmAt = 0;
  shoutAt = 0;
  morale: number = MORALE.start;
  /** tan hàng tới lúc nào */
  routed = 0;
  /** tiểu đoàn cơ giới: phần lính / phần xe đi cùng */
  mate: Battalion | null = null;
  mounted = false;
  passive = false;
  /** vừa ăn pháo bom nặng tới lúc nào; bị soi rõ tới lúc nào */
  shakenUntil = -9;
  exposedUntil = -9;
  /** đang vượt sông: 0 không, 1 có cầu bên cạnh, 2 không cầu */
  wading: 0 | 1 | 2 = 0;
  wadedAt = -99;
  strength = 1;
  atk = 1;
  guard = 1;
  pace = 1;
  notes: [string, number][] = [];
  constructor(
    readonly id: number,
    readonly side: Side,
    readonly nation: Nation,
    readonly kind: UnitKind,
    public div: Division,
    readonly name: string,
    readonly full: number,
    x: number,
    z: number,
    hx: number
  ) {
    this.task = { k: "hold", x, z, hx, hz: 0, set: true };
    this.c = { x, z };
  }
}

export type OrderKind = "attack" | "hold" | "move" | "retreat";
export interface DivOrder {
  k: OrderKind;
  /** tỉnh đích, -1 là một điểm bất kỳ */
  prov: number;
  x: number;
  z: number;
  t: number;
  /** đợi trời tối mới nổ súng */
  night?: boolean;
  stand?: boolean;
  /** điểm địch giữ chắn giữa đường: phải lấy trước rồi mới tới đích */
  via?: number;
  /** đã chờ sư đoàn có tăng xong rồi, từ giờ tự đi */
  alone?: boolean;
  /** ai ra lệnh: người (hoặc Tư lệnh máy) hay tướng tự làm */
  by: "commander" | "general";
}

export interface PlanLine {
  bn: number;
  pts: Pt[];
  kind: "pin" | "flank" | "gather" | "thrust" | "attack" | "fire" | "back" | "ambush" | "march";
}
export interface Phase {
  name: string;
  max: number;
  /** bước này mở màn bằng pháo: tướng đợi pháo vào trận địa rồi mới bắt đầu */
  guns?: boolean;
  enter(): void;
  done(): boolean;
}
export interface Plan {
  k: string;
  name: string;
  P: P2 & { name: string };
  /** hướng đánh và hướng ngang */
  a: P2;
  l: P2;
  phases: Phase[];
  i: number;
  phase: string;
  t0: number;
  phaseAt: number;
  lines: PlanLine[];
  power0: number;
  hold: boolean;
  blown?: boolean;
  sprung?: boolean;
  counterAt?: number;
  /** bắt đầu đợi pháo vào trận địa từ lúc nào */
  gunsAt?: number;
  counterRest?: number;
  chaseAt?: number;
  q2?: P2;
  s?: number;
  wait?: number;
  need?: number;
}

/** Tờ trình: 5 dòng như luật 13. */
export interface Proposal {
  id: number;
  kind: string;
  title: string;
  what: string;
  gain: string;
  price: string;
  sure: "Chắc" | "Ngang ngửa" | "Liều" | "Chưa rõ địch";
  intelAt: number;
  born: number;
  /** mũi tên vẽ trên bàn */
  line?: Pt[];
  x: number;
  z: number;
  prov?: number;
  data?: unknown;
  urgent?: boolean;
}

export interface Supply {
  fuel: number;
  ammo: number;
  missile: number;
  food: number;
}
export const SUPPLY_KEYS = ["fuel", "ammo", "missile", "food"] as const;

export class Division {
  a: Battalion[] = [];
  b: Battalion[] = [];
  inf: Battalion[] = [];
  arty: Battalion[] = [];
  rk: Battalion[] = [];
  aa: Battalion[] = [];
  heli: Battalion[] = [];
  all: Battalion[] = [];
  hqBn!: Battalion;
  hq!: Unit;
  order: DivOrder;
  plan: Plan | null = null;
  proposal: Proposal | null = null;
  proposeAt = 6;
  c: P2;
  power = 0;
  full = 1;
  foePower = 0;
  menNow = 0;
  menFull = 1;
  shellAt = 0;
  rocketAt = 0;
  ranging: { x: number; z: number; t0: number; hit: { x: number; z: number; t: number } | null } | null = null;
  doneFor = 0;
  failed = "";
  headDead = false;
  headDeadAt = -99;
  /** hiện việc tướng đang tự làm */
  doing = "";
  sup: Supply = { fuel: DIV_SUPPLY.full, ammo: DIV_SUPPLY.full, missile: DIV_SUPPLY.full, food: DIV_SUPPLY.full };
  supMax: number = DIV_SUPPLY.full;
  /** trạm đang nuôi sư đoàn (chỉ số công trình), -1 là không ai nuôi */
  feeder = -1;
  dead = false;
  tags = new Set<string>();
  helpAt = 0;
  retreatOk = false;
  /** biệt đội: id sư đoàn mẹ, -1 là sư đoàn chính */
  parent = -1;
  /** nếp đánh của tướng: 1 đúng kiểu, -1 sai kiểu */
  style = 0;
  styleWhy = "";
  /** bị đánh từ mấy hướng, tính cho nếp Vây của phe kia */
  hitFrom: number[] = [];
  lastHitAt = -99;
  shelledAt = -99;
  /** phần quân còn lại, 0..1 */
  strength = 1;
  landedAt = -999;
  /** vừa đổi tướng lúc nào */
  leaderAt = -999;
  marchAt = -99;
  /** quân dù còn trên trời, quân đang trên tàu: chưa nhận lệnh đánh */
  away = false;
  constructor(
    readonly id: number,
    readonly side: Side,
    readonly nation: Nation,
    public name: string,
    readonly template: string,
    public general: string,
    public deputy: string,
    x: number,
    z: number
  ) {
    this.c = { x, z };
    this.order = { k: "hold", prov: -1, x, z, t: 0, by: "commander" };
  }
}

export interface Province {
  id: number;
  name: string;
  x: number;
  z: number;
  kind: ProvinceKind;
  value: number;
  owner: -1 | Side;
  nation: Nation;
  /** ai đang chiếm, đã giữ được mấy giây */
  taker: -1 | Side;
  hold: number;
  /** bán kính vùng quanh điểm chiếm */
  r: number;
  near: number[];
  /** lần cuối hai bên cùng có mặt */
  foughtAt: number;
  takenAt: number;
  /** thành phố trúng bom pháo: ngừng viện trợ tới lúc này */
  hurtUntil: number;
  /** vùng cháy sau nhiệt hạch tới lúc này */
  burnUntil: number;
}

export type Pack = "mech" | "garrison" | "landing" | "none";
/** Những thứ thuộc về cả một phe. */
export interface SideState {
  side: Side;
  pack: Pack;
  money: number;
  /** quân phí mỗi phút, tính lại mỗi giây */
  income: number;
  spent: number;
  /** danh tiếng -1..100 */
  rep: number;
  justiceUntil: number;
  justiceUsed: boolean;
  /** có Nhà Nghiên Cứu Năng Lượng */
  energy: boolean;
  /** quân bù còn trong kho: xe, lính */
  cars: number;
  men: number;
  /** tên lửa trong kho chung */
  missiles: number;
  /** số lô trực thăng hậu cần, mỗi lô bay một chuyến một lúc */
  helis: number;
  /** không quân làm chủ bầu trời tới lúc nào, ở đâu */
  skyUntil: number;
  /** tướng phe này dùng được, và tướng đã mất trong ván */
  generals: string[];
  fallen: string[];
  /** hệ số do màn chơi đặt: hiệu ứng nào nhân bao nhiêu */
  scale: Record<string, number>;
}

export type Season = "mild" | "hot" | "wet" | "cool" | "cold" | "bitter";
export type Wave = "none" | "heat" | "rain" | "storm" | "snow" | "blizzard";
export interface Sky {
  season: Season;
  wave: Wave;
  waveUntil: number;
  /** ngày thứ mấy, giờ trong ngày 0..24 */
  day: number;
  hour: number;
  /** 0 đêm đen .. 1 ngày sáng */
  light: number;
  night: boolean;
  winter: boolean;
}

/** Sự kiện: lõi báo ra ngoài, phần vẽ và âm thanh đọc rồi bỏ. Lõi không bao giờ đọc lại. */
export interface Ev {
  k: string;
  x?: number;
  z?: number;
  id?: number;
  to?: number;
  side?: Side;
  text?: string;
  /** mức quan trọng 0..9 */
  pri?: number;
  n?: number;
  r?: number;
  kind?: string;
  tx?: number;
  tz?: number;
  y?: number;
  ok?: boolean;
  who?: string;
}
