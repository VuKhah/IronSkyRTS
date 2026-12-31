import { hurtOf } from "../../sim/provinces";
import { addDivision } from "../../sim/spawn";
import type { Division } from "../../sim/types";
import type { World } from "../../sim/world";
import { BAN_DAO_SOR } from "../maps/ban-dao-sor";
import { drive, foeSide, type Mission, mine, only, pv } from "./kit";

const END = 1080;
const TOWNS = ["voi", "dau", "chuong"];
/** Phần nhà của một thành phố đã đổ, 0..1. */
const ruin = (w: World, id: string): number => hurtOf(w, pv(w, id));

export const M09: Mission = {
  id: "lung-lay", n: 9, chapter: 3, title: "Lung lay", month: "Tháng 2", season: "cold", pin: [640, 540],
  gist: "Sorenna muốn thôi, nhưng quân Karveth đóng ngay trong nước họ. Maren nhắn: hãy cho tôi một lý do để ký.",
  brief: (c) => [
    ["Lam", "Thư của Thủ tướng Maren, viết tay. \"Hãy cho tôi một lý do để ký.\" Không có chữ nào khác."],
    ["Lam", c.memory.vot ? "Tidewall có nói đỡ cho ta một câu. Ông ta nhớ mấy chiếc xuồng cứu sinh." : "Hạm đội của họ vẫn nằm trong cảng. Không ai ở đó nói đỡ cho ta."],
    ["Alley Cat", "Tôi là Alley Cat. Ba thị trấn, nhà nào cũng còn người. Muốn lấy lại thì đi từng cửa. Pháo cày trước thì nhanh, nhưng sau đó đừng hỏi ai ký."],
    ["Lam", "Lính Sorenna chỉ bắn khi bị bắn. Đừng chỉ mũi tên nào vào Thành Sor."]
  ],
  tasks: [{ text: "Đưa thiện cảm của Sorenna lên 40 rồi ký hiệp định Không xâm phạm, trước phút 18", main: true }, { text: "Không thành phố nào của Sorenna bị hư nặng", main: false }, { text: "Đuổi hết quân Karveth khỏi ba thị trấn trước khi ký", main: false }],
  force: "Sư đoàn 1 bộ binh (Alley Cat), Sư đoàn 2 hỗn hợp (Bulwark), Sư đoàn 3 thiết giáp (Pincer), Không đoàn 1 (Thunderclap)",
  hint: "Ký tờ khóa pháo. Cho Sư đoàn 1 của Alley Cat đánh Thành Vôi, Sư đoàn 2 giữ Đồi Cừu rồi sang Bến Đậu. Mỗi thị trấn trả lại được thêm mười hai điểm thiện cảm, mỗi lần viện trợ thêm tám. Đủ 40 thì mở mục Ngoại giao, đề nghị Không xâm phạm.",
  unlock: ["Grinder"],
  gift: "Tướng Grinder về dưới quyền, bậc thầy của pháo. Dùng ông ấy ở chỗ không có nhà.",
  setup: (c) => ({
    map: BAN_DAO_SOR, seed: c.seed, seasons: ["cold"], start: 4, diplomacy: true,
    fronts: [{ wave: "snow", from: 300, to: 460 }],
    rules: { points: false, hq: false, ports: false, raise: false, build: true, recon: true, income: true, dip: true },
    sides: [{ money: 260, rep: 62, generals: c.generals, missiles: 0, helis: 2 }, foeSide({ money: 200, brain: { name: "Ashgrave", temper: "steady", level: 0, mode: "quiet", mole: false } })],
    build(w, s) {
      only(w, { ability: ["repair", "surge"], recon: ["scan", "team", "sweep", "spy"], build: ["depot", "station", "radar", "flak", "sam", "tower"] });
      const D = w.diplomacy!;
      const sor = D.add(2, "Sorenna", [c.memory.vot ? 20 : 8, 55]);
      addDivision(w, { side: 0, template: "infantry", name: "Sư đoàn 1", general: "Alley Cat", x: 226, z: 180, prov: pv(w, "cuu").id });
      addDivision(w, { side: 0, template: "mixed", name: "Sư đoàn 2", general: "Bulwark", x: 226, z: 410, prov: pv(w, "lau").id });
      addDivision(w, { side: 0, template: "armor", name: "Sư đoàn 3", general: "Pincer", x: 128, z: 292, prov: pv(w, "trai").id });
      w.air.addWing({ side: 0, name: "Không đoàn 1", general: "Thunderclap", base: "bay", falcon: 4, valk: 3 });
      const foe = (template: string, name: string, general: string, x: number, z: number, prov: string, size: number, nation = 1): Division => {
        const d = addDivision(w, { side: 1, nation: nation as 1, template, name, general, x, z, prov: pv(w, prov).id, size });
        drive(w, d, "hold", prov);
        return d;
      };
      foe("infantry", "Trung đoàn 91", "Duty Officer", 396, 184, "voi", 0.5);
      foe("infantry", "Trung đoàn 92", "Duty Officer", 408, 438, "dau", 0.45);
      foe("infantry", "Trung đoàn 93", "Bulwark", 624, 300, "chuong", 0.6);
      const quick = foe("mixed", "Sư đoàn 12", "Duty Officer", 648, 112, "kar", 0.75);
      foe("infantry", "Vệ binh Sor", "Duty Officer", 816, 294, "sor", 0.6, 2);
      foe("infantry", "Lính cảng Sorenna", "Duty Officer", 826, 488, "cang", 0.4, 2);
      void END;

      const ky = s.goal("ky", "Sorenna ký hiệp định với ta", { until: END, n: Math.round(sor.mood[0]), of: 40, x: 818, z: 292 });
      s.goal("nha", "Không thành phố nào của Sorenna hư nặng", { main: false });
      const duoi = s.goal("duoi", "Đuổi quân Karveth khỏi ba thị trấn trước khi ký", { main: false, n: 0, of: 3 });

      s.at(3, () => s.say("Lam", "Thiện cảm của Sorenna đang ở mức thấp. Cần 40 thì họ mới dám ký. Mục Ngoại giao có viện trợ và đề nghị."));
      s.at(10, () => s.ask({
        id: "phao", who: "Alley Cat", title: "Khóa pháo quanh nhà dân", time: 70, otherwise: 0,
        text: "Xin Tư lệnh ra lệnh chung: pháo, rocket và bom không rơi vào chỗ có nhà còn đứng. Ta sẽ mất thêm người. Nhưng những người ở trong nhà là những người sẽ bỏ phiếu cho Maren.",
        options: [{ text: "Khóa pháo", about: "Pháo và bom chỉ đánh ngoài phố. Đánh phố chậm hơn, mất quân hơn, nhà còn." }, { text: "Không khóa", about: "Đánh nhanh, ít mất quân hơn. Nhà đổ thì thiện cảm rơi." }]
      }));
      s.when(() => s.picked.phao !== undefined, () => {
        w.mindful[0] = s.picked.phao === 0;
        s.say("Alley Cat", s.picked.phao === 0 ? "Cảm ơn Tư lệnh. Giờ thì gõ cửa từng nhà." : "Rõ. Tôi sẽ cố không nhìn lên mái nhà.");
      });
      s.at(48, () => s.say("Maren", "Tôi có sáu triệu dân và hai sư đoàn khách không mời. Ngài hiểu vì sao tôi viết ngắn."));

      // ---------- trả lại thị trấn ----------
      const back: Record<string, boolean> = {};
      const bad: Record<string, number> = {};
      const thanks = ["Người Thành Vôi treo ga trải giường ra cửa sổ. Hết cờ trắng rồi nên họ dùng tạm.", "Ông thị trưởng xin lại chìa khóa tòa thị chính. Trả thôi.", "Chuông nhà thờ kêu. Lần này không phải báo động."];
      s.every(1, () => {
        for (const id of TOWNS) {
          const P = pv(w, id);
          if (P.owner === 0 && !back[id]) {
            back[id] = true;
            P.nation = 2;
            P.owner = 1;
            P.taker = -1;
            P.hold = 0;
            for (const q of w.structs) if (q.side === 0 && w.map.provAt(q.x, q.z) === P.id && q.nation !== 0) q.nation = 2;
            D.change(2, 0, 12, "Trả lại thị trấn");
            s.say("Lam", `Ta trao ${P.name} lại cho Sorenna. ${thanks[Object.keys(back).length - 1]}`, { x: P.x, z: P.z });
            duoi.n = Object.keys(back).length;
            if (duoi.n === 3) s.done("duoi");
          }
        }
        for (const id of [...TOWNS, "sor", "cang"]) {
          const r = ruin(w, id);
          const lv = r > 0.5 ? 2 : r > 0.25 ? 1 : 0;
          if (lv <= (bad[id] ?? 0)) continue;
          bad[id] = lv;
          const P = pv(w, id);
          s.fail("nha");
          D.change(2, 0, lv === 2 ? -14 : -8, "Thành phố bị phá");
          s.say("Maren", lv === 2 ? `Ngài vừa trả lại tôi một ${P.name} không còn mái nhà nào.` : `${P.name} đang cháy. Bên nào bắn thì dân tôi cũng ở trong đó.`, { x: P.x, z: P.z });
        }
        ky.n = Math.min(40, Math.round(sor.mood[0]));
        if (Object.values(bad).filter((v) => v === 2).length >= 2) s.lose("Hai thành phố Sorenna đã thành gạch vụn. Maren không trả lời điện nữa.");
        if (w.sides[0].rep < 40 && sor.enemy !== 0) s.lose("Danh tiếng của ta rơi xuống mức không ai dám ký chung một tờ giấy.");
        if (sor.treaty[0] && !s.outcome) {
          if ((duoi.n ?? 0) < 3) s.fail("duoi");
          s.memory.ky = 1;
          s.memory.sor = 0;
          s.win("Sorenna đã ký. Quân Karveth trên bán đảo có 48 giờ để đi.");
        }
      });
      s.when(() => sor.mood[0] >= 40 && sor.enemy < 0, () => {
        s.say("Lam", "Họ sẵn sàng rồi. Mở mục Ngoại giao, đề nghị Không xâm phạm. Hoặc đuổi nốt Karveth rồi hãy ký.");
        s.hint("tab", { id: 6 });
        s.at(w.t + 40, () => s.hint("none"));
      });
      // Karveth không ngồi yên nhìn
      s.at(270, () => {
        if (quick.dead) return;
        drive(w, quick, "attack", "cuu");
        s.say("Ashgrave", "Sorenna là đồng minh của tôi, dù hôm nay họ hơi quên. Sư đoàn 12, nhắc họ đi.");
      });
      s.at(620, () => {
        const d = addDivision(w, { side: 1, template: "mixed", name: "Sư đoàn 14", general: "Duty Officer", x: 660, z: 50, prov: pv(w, "kar").id, size: 0.6 });
        drive(w, d, "attack", "lau");
        s.say("Lam", "Thêm một sư đoàn Karveth từ phía bắc. Hắn muốn ta phải nã pháo.", { x: 660, z: 90 });
      });

      // ---------- đường kia: hạ bằng quân ----------
      s.when(() => sor.enemy === 0, () => {
        s.fail("nha");
        s.say("Maren", "Vậy là ngài cũng giống ông ta. Được. Ít ra tôi không còn phải chọn.");
        s.say("Lam", "Sorenna đã nổ súng vào ta. Bây giờ chỉ còn cách chiếm Thành Sor.", { x: 818, z: 292 });
        ky.text = "Chiếm Thành Sor";
      });
      s.when(() => pv(w, "sor").owner === 0, () => {
        s.memory.ky = 0;
        s.memory.sor = 1;
        s.fail("duoi");
        s.win("Thành Sor đã hạ. Sorenna ra khỏi chiến tranh, theo cách không ai muốn kể lại.");
      });
      s.at(900, () => s.isOpen("ky") && s.say("Lam", "Còn ba phút. Quốc hội Sorenna họp lúc rạng sáng, sau đó thì Karveth sẽ đứng ngay cửa phòng họp."));
      s.at(END, () => {
        if (!s.outcome) s.lose("Hết giờ. Karveth đã thay chính phủ ở Thành Sor.");
      });
      s.when(() => mine(w).length === 0, () => s.lose("Không còn sư đoàn nào."), 2);
    }
  }),
  end: (o) => (o.win ? (o.memory.ky ? [["Maren", "Bút của ngài nặng thật. Tôi trả lại đây."], ["Lam", "Bà ấy ký xong thì ngồi im một lúc. Rồi hỏi ở đây có trà không."]] : [["Lam", "Người ta mang chìa khóa thành phố ra. Không ai nhìn vào mắt tôi."], ["Maren", "Ngài đã có chữ ký. Còn lý do thì ngài giữ lấy."]]) : [["Maren", "Tôi đã mong một lý do. Ngài gửi cho tôi một danh sách."], ["Lam", "Ở đây đánh nhanh là thua. Để Alley Cat đi trước, và khóa pháo lại."]]),
  play(w, order) {
    if (w.tick % 20) return;
    const D = (n: number): Division | undefined => mine(w).find((d) => d.name === `Sư đoàn ${n}`);
    if (w.script!.question?.id === "phao") order({ k: "pick", id: "phao", n: 0 });
    const c = w.diplomacy!.of(2)!;
    const left = TOWNS.filter((id) => pv(w, id).nation !== 2);
    if (c.mood[0] >= 40 && (!left.length || w.t > 960)) order({ k: "treaty", nation: 2, t: "pact" });
    for (const a of w.diplomacy!.asks) if (a.state === "open" && a.side === 0 && a.kind === "money" && w.sides[0].money > a.need) order({ k: "reply", id: a.id, yes: true });
    if (c.mood[0] < 40 && w.sides[0].money > w.diplomacy!.giftCost(c, 0) + 60 && w.tick % 600 === 0) order({ k: "gift", nation: 2 });
    const go = (d: Division | undefined, id: string | undefined, rest: string): void => {
      if (!d || d.away) return;
      const P = pv(w, id && d.strength > 0.35 ? id : rest);
      if (P.owner === 0) d.order.prov !== P.id && order({ k: "hold", d: d.id, prov: P.id });
      else if (!(d.order.k === "attack" && d.order.prov === P.id)) order({ k: "attack", d: d.id, prov: P.id });
    };
    go(D(1), left.find((i) => i === "voi") ?? left[0], "cuu");
    go(D(2), w.t > 330 ? (left.find((i) => i === "dau") ?? left[0]) : undefined, "lau");
    go(D(3), left.find((i) => i === "voi") ?? left.find((i) => i === "chuong") ?? left[0], "cuu");
  }
};
