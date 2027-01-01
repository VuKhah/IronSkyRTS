import { addStruct } from "../../sim/bases";
import { addDivision } from "../../sim/spawn";
import type { World } from "../../sim/world";
import type { Pt } from "../../sim/mapdef";
import { RUNG_MAY } from "../maps/rung-may";
import { drive, far, foeSide, type Mission, mine, only, pv, sail, st } from "./kit";

const END = 720;
/** Mưa tạnh, đường băng ráo: từ đây mới có máy bay ném bom. */
const DRY = 545;
const SITES = ["lo", "nong", "cua", "phan"];
/** Ba dấu hiệu. Nhà thật có đủ cả ba, mỗi nhà mồi thiếu đúng một. */
const SIGNS = ["dien", "xe", "den"] as const;
type Sign = (typeof SIGNS)[number];
const YES: Record<Sign, string> = { dien: "có trạm điện", xe: "xe ra vào đều", den: "đêm sáng đèn" };
const NO: Record<Sign, string> = { dien: "không có trạm điện", xe: "không bóng xe nào", den: "đêm tối om" };
interface Site {
  i: number;
  has: Record<Sign, boolean>;
  know: Record<Sign, number>;
  watch: number;
  said: boolean;
}
/** Nhà nào thật, nhà nào thiếu gì: theo số bốc của ván, nên đánh lại lần sau có thể khác. */
const deal = (seed: number): Site[] => {
  // căn gần nhất luôn là mồi, nếu không thì xong trước khi kịp trinh sát
  const real = 1 + (seed % 3);
  let k = seed % 3;
  return SITES.map((_, i) => {
    const has = { dien: true, xe: true, den: true };
    if (i !== real) has[SIGNS[k++ % 3]] = false;
    return { i, has, know: { dien: -1, xe: -1, den: -1 }, watch: 0, said: false };
  });
};
const book = new WeakMap<World, Site[]>();

export const M03: Mission = {
  id: "bong-ma", n: 3, chapter: 1, title: "Bóng ma", month: "Tháng 8", season: "wet", pin: [370, 210],
  gist: "Đâu đó trong Rừng Mây, một nhà máy đang dẫn đường cho tên lửa Karveth. Có bốn chỗ khả nghi. Ba chỗ là mồi.",
  brief: () => [
    ["Lam", "Tuần này tên lửa của chúng rơi trúng cửa sổ, không phải trúng nhà. Muốn được thế phải có Nhà Công Nghệ ở gần. Không ảnh nói là trong Rừng Mây."],
    ["Lam", "Có bốn căn nhà lạ. Tướng Magpie thích bày mồi, nên ba căn chỉ là vỏ gỗ."],
    ["Pincer", "Nhà máy thật thì phải có điện, phải có xe chở hàng ra vào, và đêm phải sáng đèn. Nhà mồi nào cũng thiếu một thứ."],
    ["Dung", "Tôi là Thiếu tá Dung, phòng cơ yếu. Có tin gì tôi chuyển ngay. Tư lệnh nhớ chợp mắt một chút."]
  ],
  tasks: [{ text: "Tìm và phá Nhà Công Nghệ thật trước phút 12", main: true }, { text: "Không phá nhầm căn nhà mồi nào", main: false }, { text: "Không mất đội trinh sát nào", main: false }],
  force: "Sư đoàn 1 hỗn hợp (Pincer), Sư đoàn 2 bộ binh (Bulwark), Không đoàn 1 (Thunderclap, nằm đất tới khi tạnh mưa). Máy bay quét và đội trinh sát ở tab Tình báo",
  hint: "Cử ba đội trinh sát đi ngay phút đầu, tới ba căn khác nhau, còn căn thứ tư thì cho máy bay quét qua lại. Đội trinh sát nằm lại tới đêm mới biết nhà có đèn không. Căn nào đủ cả ba dấu hiệu thì Sư đoàn 1 đánh thẳng tới đó.",
  unlock: ["Old Fox"],
  gift: "Tướng Old Fox về dưới quyền. Từ màn sau có chiêu Dồn hỏa lực, và Thám báo.",
  setup: (c) => ({
    map: RUNG_MAY, seed: c.seed, seasons: ["wet"], start: 6,
    fronts: [{ wave: "rain", from: 0, to: 540 }],
    rules: { points: false, hq: true, ports: false, raise: false, build: false, recon: true, income: true },
    sides: [{ money: 160, generals: c.generals, missiles: 0, helis: 2 }, foeSide({ scale: { supply: 0.3 }, brain: { name: "Magpie", temper: "cunning", level: 0, mode: "defend", mole: false } })],
    build(w, s) {
      only(w, { ability: ["repair"], recon: ["scan", "team"] });
      const L = deal(c.seed);
      book.set(w, L);
      const real = L.find((q) => SIGNS.every((k) => q.has[k]))!;
      addDivision(w, { side: 0, template: "mixed", name: "Sư đoàn 1", general: "Pincer", x: 196, z: 326, prov: pv(w, "ngua").id });
      addDivision(w, { side: 0, template: "infantry", name: "Sư đoàn 2", general: "Bulwark", x: 128, z: 402, prov: pv(w, "trai").id });
      w.air.addWing({ side: 0, name: "Không đoàn 1", general: "Thunderclap", base: "bay", falcon: 4, valk: 3 }).wet = { until: DRY, why: "Đường băng ngập, tạnh mưa mới cất cánh được." };
      SITES.forEach((id, i) => {
        const P = pv(w, id);
        const d = addDivision(w, { side: 1, template: "infantry", name: `Trung đoàn ${51 + i}`, general: i % 2 ? "Old Fox" : "Duty Officer", x: P.x - 6, z: P.z + 12, prov: P.id, size: 0.36 });
        drive(w, d, "hold", id);
        const h = st(w, `nha${i}`);
        h.lamp = L[i].has.den;
        if (L[i].has.dien) addStruct(w, { id: `dien${i}`, kind: "power", name: "Trạm điện", x: P.x + (i % 2 ? -26 : 26), z: P.z - 22, side: 1 }).seen[0] = -1;
      });
      const d21 = addDivision(w, { side: 1, template: "infantry", name: "Sư đoàn 21", general: "Old Fox", x: 408, z: 232, prov: pv(w, "kiem").id, size: 0.55 });
      drive(w, d21, "hold", "kiem");

      s.goal("nha", "Tìm và phá Nhà Công Nghệ thật", { until: END });
      s.goal("nham", "Không phá nhầm nhà mồi", { main: false });
      s.goal("doi", "Không mất đội trinh sát nào", { main: false });

      // xe tải chở hàng ra vào những căn có dấu hiệu "xe"
      const ways = L.map((q) => {
        const h = st(w, `nha${q.i}`);
        const from: Pt = q.i === 0 ? [330, 300] : [712, q.i === 3 ? 404 : 222];
        const r = q.has.xe ? w.route(0, 1, { x: from[0], z: from[1] }, h.x, h.z + 12) : null;
        return r ? ([from, ...r.pts] as Pt[]) : null;
      });
      s.every(24, () => {
        for (const p of ways) if (p) sail(w, 1, 1, "truck", w.t % 48 < 24 ? p : [...p].reverse());
      }, 6);

      // ---------- đọc dấu hiệu ----------
      const learn = (q: Site, k: Sign): void => {
        if (q.know[k] >= 0) return;
        q.know[k] = q.has[k] ? 1 : 0;
        const h = st(w, `nha${q.i}`);
        h.seen[0] = Math.max(0, h.seen[0]);
        const text = SIGNS.filter((n) => q.know[n] >= 0).map((n) => (q.know[n] ? YES[n] : NO[n]));
        h.note = text.map((t, i) => (i ? t : t[0].toUpperCase() + t.slice(1))).join(", ");
        const P = pv(w, SITES[q.i]);
        if (!q.has[k]) s.say("Lam", `${P.name}: ${text.join(", ")}.`, { x: h.x, z: h.z });
        else if (SIGNS.every((n) => q.know[n] === 1) && !q.said) {
          q.said = true;
          s.say("Lam", `${P.name} có đủ cả ba: điện, xe, đèn. Phần còn lại là của Tư lệnh.`, { x: h.x, z: h.z });
        }
      };
      s.every(1, () => {
        const clear = w.sky.wave === "none" || w.sky.wave === "heat";
        for (const q of L) {
          const h = st(w, `nha${q.i}`);
          if (h.gone) continue;
          const P = pv(w, SITES[q.i]);
          const plane = w.recon.looked(0, h, "scan") > w.t - 1.5;
          const eyes = w.recon.scouts.some((t) => t.side === 0 && !t.dead && t.job === "watch" && far(t, h) < 66) || w.near(0, P.x, P.z, 62).length > 2;
          if (!plane && !eyes) continue;
          q.watch += plane && clear ? 2 : 1;
          if (q.watch >= 3) learn(q, "dien");
          if (q.watch >= 14) learn(q, "xe");
          if (w.night && q.watch >= 4) learn(q, "den");
        }
      });

      // ---------- lời và biến cố ----------
      s.at(3, () => {
        s.say("Lam", "Mở tab Tình báo. Đội trinh sát đi bộ, chậm mà thấy hết. Máy bay quét nhanh nhưng mưa che mất nửa mắt.");
        s.at(w.t + 9, () => s.say("Thunderclap", "Đường băng ngập tới mắt cá. Mưa tạnh tôi mới cất cánh được. Trước đó phải nhờ lính bộ."));
        s.hint("tab", { id: 3 });
        s.at(w.t + 16, () => s.hint("none"));
      });
      for (const q of L) st(w, `nha${q.i}`).seen[0] = 0;
      s.when(() => w.recon.scouts.some((q) => q.side === 0 && q.job === "watch"), () => s.say("Lam", "Đội trinh sát đã tới nơi. Cứ để họ nằm đó. Càng lâu họ càng thấy nhiều."));
      s.at(120, () => s.say("Magpie", "Ngài thích hộp quà nào? Tôi gói cả bốn cái bằng cùng một loại giấy."));
      s.at(240, () => {
        const out = (q: Site): boolean => SIGNS.some((k) => q.know[k] === 0);
        const no = L.find((q) => q !== real && !out(q)) ?? L.find((q) => q !== real)!;
        if (out(no)) s.at(w.t + 9, () => s.say("Lam", "Lạ. Trinh sát của ta vừa nằm ở đó, và không thấy gì."));
        const P = pv(w, SITES[no.i]);
        s.say("Dung", `Báo cáo Tư lệnh, phòng cơ yếu bắt được một bức điện: nhà máy ở ${P.name}. Tôi thấy tin này khá chắc.`, { x: P.x, z: P.z });
        w.recon.rumor(0, P.id, `Phòng cơ yếu bắt được điện: nhà máy nằm ở ${P.name}.`, 0.7, false);
      });
      s.at(420, () => {
        // trạm phòng không của một nhà mồi được dời về nhà thật: ai để ý sẽ hiểu
        const no = L.filter((q) => q !== real && st(w, `pk${q.i}`).hp > 0)[0];
        const h = st(w, `nha${real.i}`);
        if (!no || h.gone) return;
        const old = st(w, `pk${no.i}`);
        old.hp = 0;
        old.ok = false;
        old.gone = true;
        const p = w.map.snap(0, h.x + (h.x > 400 ? -34 : 34), h.z + 26, 60);
        addStruct(w, { id: "pk-moi", kind: "sam", x: p.x, z: p.z, side: 1 });
        const P = pv(w, SITES[no.i]);
        s.say("Lam", `Trạm tên lửa ở ${P.name} vừa nhổ trại. Chúng cần nó ở chỗ khác hơn.`, { x: old.x, z: old.z });
      });
      s.at(541, () => {
        s.say("Lam", "Tạnh rồi. Máy bay quét nhìn rõ hơn hẳn.");
        if (s.isOpen("nha")) s.say("Thunderclap", "Đường băng ráo rồi. Tư lệnh cứ chỉ nhà, tôi ném.");
      });
      s.at(600, () => {
        if (s.isOpen("nha")) s.say("Lam", "Còn hai phút. Đêm nay chúng lại bắn vào Thành Vọng.");
      });

      // ---------- được mất ----------
      let teams = new Set<number>();
      s.every(1, () => {
        const now = new Set(w.recon.scouts.filter((q) => q.side === 0 && !q.dead).map((q) => q.id));
        for (const id of teams) if (!now.has(id)) s.fail("doi");
        teams = now;
        for (const q of L) {
          const h = st(w, `nha${q.i}`);
          if (h.hp > 0 || q.said) continue;
          if (q === real) {
            s.done("nha");
            w.ev.push({ k: "boom", x: h.x, z: h.z, n: 3, kind: "bomb" });
            s.win(`Nhà Công Nghệ ở ${pv(w, SITES[q.i]).name} đã cháy.`);
          } else {
            q.said = true;
            s.fail("nham");
            s.say("Magpie", "Gỗ thông, sơn hai lớp. Đẹp không?", { x: h.x, z: h.z });
          }
        }
        // căn thật bị phá sau khi đã đủ dấu hiệu
        if (st(w, `nha${real.i}`).hp <= 0) s.win(`Nhà Công Nghệ ở ${pv(w, SITES[real.i]).name} đã cháy.`);
        // chiếm được chỗ đó thì lính vào tận nhà: thật thì đốt, giả thì biết là giả, không ai bị phạt
        for (const q of L) {
          const h = st(w, `nha${q.i}`);
          const P = pv(w, SITES[q.i]);
          if (P.owner !== 0 || h.hp <= 0 || s.v[`vao${q.i}`]) continue;
          s.v[`vao${q.i}`] = 1;
          s.at(w.t + 5, () => {
            if (h.hp <= 0) return;
            if (q === real) {
              h.hp = 0;
              return;
            }
            q.said = true;
            h.gone = true;
            h.ok = false;
            for (const k of SIGNS) q.know[k] = q.has[k] ? 1 : 0;
            s.say("Lam", `Lính vào tận nơi. ${P.name} chỉ có vỏ gỗ và một cái máy phát điện.`, { x: h.x, z: h.z });
          });
        }
      });
      s.at(END, () => s.lose("Hết giờ. Tên lửa Karveth lại rơi trúng từng cửa sổ một."));
      s.when(() => mine(w).length === 0, () => s.lose("Không còn sư đoàn nào trong Rừng Mây."), 2);
    }
  }),
  end: (o) => (o.win ? [["Lam", "Trong đống đổ nát có một bản chép lịch gác. Lịch gác của ta, tuần này."], ["Lam", "Tôi gấp nó lại rồi. Tư lệnh cứ coi như tôi chưa nói gì."]] : [["Magpie", "Đừng buồn. Ai cũng thích hộp quà to nhất."], ["Lam", "Ta nhìn chưa đủ lâu. Lần sau để đội trinh sát nằm lại tới đêm."]]),
  play(w, order) {
    if (w.tick % 20) return;
    const L = book.get(w)!;
    const teams = w.recon.scouts.filter((q) => q.side === 0 && !q.dead);
    const full = L.find((q) => SIGNS.every((k) => q.know[k] === 1)) ?? (L.filter((q) => SIGNS.some((k) => q.know[k] === 0)).length === 3 ? L.find((q) => !SIGNS.some((k) => q.know[k] === 0)) : undefined);
    if (!full && w.t < 400)
      for (const q of L) {
        const h = st(w, `nha${q.i}`);
        const doubt = !SIGNS.some((k) => q.know[k] === 0);
        if (doubt && teams.length < 3 && !teams.some((t) => far(t, h) < 66 || (t.path.length && far({ x: t.path[t.path.length - 1][0], z: t.path[t.path.length - 1][1] }, h) < 66))) {
          order({ k: "team", x: h.x, z: h.z });
          return;
        }
      }
    const [a, b] = mine(w);
    const go = (d: typeof a | undefined, id: string): void => {
      const P = pv(w, id);
      if (d && d.strength > 0.45 && P.owner !== 0 && !(d.order.k === "attack" && d.order.prov === P.id)) order({ k: "attack", d: d.id, prov: P.id });
    };
    if (!full) {
      if (w.t > 60) go(a, "suoi");
      return;
    }
    // Đồn Kiểm Lâm nằm giữa ba căn phía đông: hai sư đoàn cùng lấy nó trước
    const mid = full.i !== 0 && pv(w, "kiem").owner !== 0;
    go(a, mid ? "kiem" : SITES[full.i]);
    go(b, mid ? "kiem" : SITES[full.i]);
    const K = w.air.wings[0];
    const h = st(w, `nha${full.i}`);
    if (!K.strike && !w.air.stuck(K) && w.air.ready(K, "valk").length && h.hp > 0) order({ k: "strike", wing: K.id, x: h.x, z: h.z, struct: h.i });
  }
};
