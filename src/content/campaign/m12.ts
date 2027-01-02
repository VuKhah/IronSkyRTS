import { addStruct } from "../../sim/bases";
import { type BrainSetup, Commander } from "../../sim/commander";
import { addDivision } from "../../sim/spawn";
import type { Division } from "../../sim/types";
import type { World } from "../../sim/world";
import { VOM_THEP } from "../maps/vom-thep";
import { LEAD_NAME, LEAD_TIME } from "../rules";
import { foeSide, type Mission, mine, pv } from "./kit";

const SOM = 900;
/** người đánh mẫu: một Tư lệnh máy ngồi vào ghế của người chơi */
const chair = new WeakMap<World, { c: Commander; o: BrainSetup }>();

export const M12: Mission = {
  id: "tran-cuoi", n: 12, chapter: 3, title: "Trận cuối", month: "Tháng 4", season: "wet", pin: [400, 70],
  gist: "Cửa ngõ Vòm Thép. Không còn kịch bản nào nữa, chỉ còn hai người đã mệt ngồi trước hai tấm bản đồ.",
  brief: (c) => [
    ["Lam", "Sáu ngày nữa là tròn một năm. Phía trước là Vòm Thép."],
    ["Lam", c.memory.ky === 0 ? "Sorenna đã hạ súng ở Thành Sor, nhưng quân biên phòng của họ thì chưa. Ta có hai mặt trận." : "Sorenna đứng ngoài. Maren mở cảng cho tàu hàng của ta, và không hỏi trong thùng có gì."],
    ["Quartermaster", "Mọi thứ trong kho là của Tư lệnh. Tôi đã ký hết giấy xuất rồi, đỡ phải hỏi."],
    ["Lam", c.memory.nhiet ? "Có một dòng tôi phải đọc: hai quả ghi trong sổ, từ phút 12. Sẽ không ai trình Tư lệnh về nó. Kể cả tôi." : "Hai quả ở Thạch Môn đã tháo xong. Bên hắn không còn, bên ta cũng không."]
  ],
  tasks: [{ text: `Chiếm Vòm Thép, hoặc giữ ${LEAD_NAME} số điểm trong ${LEAD_TIME} giây`, main: true }, { text: "Không mất quá hai sư đoàn", main: false }, { text: "Kết thúc trước phút 15", main: false }],
  force: "Bốn sư đoàn, một không đoàn, một Xe Tên lửa Quỹ đạo với sáu quả. Lập thêm được tới tám đơn vị lớn.",
  hint: "Lấy Mỏ Đỏ và Suối Nâu ngay trong hai phút đầu khi còn chưa ai giữ, rồi lập thêm một sư đoàn. Giữ chặt Phố Cầu, để Tư lệnh địch đánh trước và hao quân, rồi mới sang Lò Cao và Ga Trung Tâm. Đủ hai phần ba số điểm thì chỉ cần giữ một phút.",
  unlock: [],
  setup: (c) => {
    const war = c.memory.ky === 0;
    const bomb = c.memory.nhiet === 1;
    return {
      map: VOM_THEP, seed: c.seed, seasons: ["wet", "mild"], start: 2, diplomacy: true,
      fronts: [{ wave: "rain", from: 0, to: 260 }],
      rules: { points: true, hq: true, ports: false, raise: true, build: true, recon: true, income: true, dip: true },
      sides: [
        { money: 320 + (c.memory.dung === 0 ? 150 : 0), rep: war ? 48 : 66, generals: c.generals, missiles: 6, helis: 2 },
        { ...foeSide({ money: 100, scale: { aid: 0.55, refill: 0.6 }, brain: { name: "Ashgrave", temper: "steady", level: c.fails >= 2 ? 0 : 1, mode: "free", mole: false, economy: true } }), missiles: 4 }
      ],
      build(w, s) {
        const D = w.diplomacy!;
        const sor = D.add(2, "Sorenna", war ? [10, 40] : [52, 30], war ? 0 : -1);
        if (c.memory.dung === 1) w.recon.freeSpy[0] = 1;
        w.nukes.allowed[0] = bomb;
        if (bomb) {
          addStruct(w, { id: "cn-ta", kind: "tech", name: "Xe thiết bị Thạch Môn", x: 40, z: 440, side: 0 });
          addStruct(w, { id: "nl-ta", kind: "energy", name: "Kho niêm phong số 7", x: 40, z: 650, side: 0 });
        }
        if (!war) {
          w.sides[0].money += 80;
          w.sides[0].missiles += 2;
        }
        const add = (side: 0 | 1, template: string, name: string, general: string, x: number, z: number, prov: string, size = 1, nation?: 2): Division =>
          addDivision(w, { side, nation, template, name, general, x, z, prov: pv(w, prov).id, size });
        const has = (g: string): string => (c.generals.includes(g) ? g : "Duty Officer");
        add(0, "armor", "Sư đoàn 1", "Sledgehammer", 420, 372, "cau");
        add(0, "mixed", "Sư đoàn 2", "Bulwark", 466, 346, "cau");
        add(0, "infantry", "Sư đoàn 3", has("Alley Cat"), 250, 596, "dam");
        add(0, "armor", "Sư đoàn 4", has("Pincer"), 262, 398, "khe");
        w.air.addWing({ side: 0, name: "Không đoàn 1", general: "Thunderclap", base: "bay", falcon: 5, valk: 4 });
        add(1, "armor", "Cận vệ 1", "Duty Officer", 850, 320, "ga", 0.75);
        add(1, "mixed", "Sư đoàn 51", "Duty Officer", 660, 250, "than", 0.75);
        add(1, "infantry", "Sư đoàn 52", "Duty Officer", 700, 480, "lo", 0.7);
        add(1, "infantry", "Vệ thành Vòm Thép", "Duty Officer", 1078, 184, "vom", 0.6);
        w.air.addWing({ side: 1, name: "Không đoàn Vòm Thép", general: "Kestrel", base: "bay-dich", falcon: 4, valk: 3 });
        if (war) add(1, "infantry", "Biên phòng Sorenna", "Duty Officer", 890, 596, "don", 0.7, 2);

        const chinh = s.goal("vom", "Chiếm Vòm Thép, hoặc giữ hai phần ba số điểm", { x: 1084, z: 178 });
        s.goal("quan", "Không mất quá hai sư đoàn", { main: false });
        s.goal("som", "Kết thúc trước phút 15", { main: false, until: SOM });
        void chinh;

        s.at(4, () => s.say("Lam", "Phố Cầu về tay ta từ tối qua. Mỏ Đỏ phía bắc thì chưa có ai giữ. Hắn sẽ qua sông trong vài phút nữa.", { x: 404, z: 160 }));
        s.at(30, () => s.say("Ashgrave", "Một năm trước tôi nghĩ sẽ gặp Đại tướng Hoài ở bàn ký. Hóa ra là ngài. Rất hân hạnh."));
        s.at(150, () => s.say("Lam", "Hắn đánh chắc, từng bước một. Hắn chỉ vội khi hết giờ."));
        if (war) {
          s.at(200, () => sor.enemy === 0 && s.ask({
            id: "ngung", who: "Lam", title: "Ngừng bắn với quân biên phòng Sorenna", time: 80, otherwise: 1,
            text: "Chỉ huy đồn Phố Sậy nhắn: lính của ông ấy chưa có lương ba tháng. Trả 180 quân phí thì họ về nhà, để lại đường qua sông.",
            options: [{ text: "Trả lương cho họ", about: "Mất 180 quân phí. Sorenna rời trận." }, { text: "Không", about: "Giữ tiền, giữ mặt trận phía nam." }]
          }));
          s.when(() => s.picked.ngung === 0, () => {
            if (w.sides[0].money < 180) return s.say("Lam", "Kho không đủ 180. Họ đã chờ, rồi thôi chờ.");
            w.sides[0].money -= 180;
            sor.enemy = -1;
            w.peace.add(2);
            s.say("Lam", "Họ xếp súng thành hàng rất thẳng rồi đi. Có người còn chào.", { x: 890, z: 602 });
          });
        }
        s.at(720, () => {
          w.brains[1]!.setup.temper = "bold";
          s.say("Ashgrave", bomb ? "Phút mười hai. Tôi biết ngài có gì trong kho. Tôi cũng biết ngài đang nhìn vào nó." : "Hết giờ của tôi rồi. Vậy thì tất cả cùng ra trận.");
        });
        s.when(() => w.nukes.used[0] > 0, () => {
          s.memory.nem = 1;
          s.say("Lam", "Tôi sẽ ghi giờ. Chỉ ghi giờ thôi.");
        });
        s.when(() => pv(w, "ga").owner === 0, () => s.say("Ashgrave", "Ga Trung Tâm. Tôi từng đón tàu ở đó đi học. Mời ngài ngồi."));
        let lost = 0;
        s.every(2, () => {
          // kết nào thì phải biết trước khi trận dứt
          s.memory.ket = w.nukes.used[0] > 0 ? 3 : c.memory.sor === 1 || war ? 2 : 1;
          lost = w.divs.filter((d) => d.side === 0 && d.dead && d.parent < 0).length;
          if (lost > 2) s.fail("quan");
          if (w.t > SOM) s.fail("som");
          if (w.t <= SOM && w.lead?.side === 0 && w.t - w.lead.since > 56) s.done("som");
          if (w.t <= SOM && pv(w, "vom").taker === 0) s.done("som");
        });
        s.when(() => mine(w).length === 0 && w.t > 60, () => s.lose("Không còn quân nào giữa hắn và Thành Vọng."), 3);
      }
    };
  },
  end: (o) => (o.win ? [["Lam", o.memory.ket === 3 ? "Đã có điện trả lời. Tôi để trên bàn. Tôi xin phép ra ngoài một lát." : "Hắn xin ngừng bắn. Lần đầu tiên trong một năm, chuông điện thoại reo mà không ai giật mình."]] : [["Ashgrave", "Ngài chơi hay. Chỉ là tôi đã bắt đầu sớm hơn một năm."], ["Lam", "Ta còn quân, và còn bản đồ. Làm lại."]]),
  play(w, order) {
    if (w.script!.question && w.tick % 20 === 0) order({ k: "pick", id: w.script!.question.id, n: 0 });
    if (w.tick % 10 !== 5) return;
    let c = chair.get(w);
    if (!c) {
      const o: BrainSetup = { name: "Đánh mẫu", temper: "bold", level: 1, mode: "defend", mole: false, economy: true };
      chair.set(w, (c = { o, c: new Commander(w, 0, o) }));
    }
    // để địch qua sông trước, hao quân rồi mới phản công
    c.o.mode = w.t < 330 ? "defend" : "free";
    c.c.tick();
  }
};
