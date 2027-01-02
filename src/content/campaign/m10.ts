import { hurtOf } from "../../sim/provinces";
import { addDivision } from "../../sim/spawn";
import type { Division } from "../../sim/types";
import { BINH_NGUYEN_LO } from "../maps/binh-nguyen-lo";
import { around, drive, foeSide, type Mission, mine, only, pv } from "./kit";

const END = 1080;
const HOLD = 60;

export const M10: Mission = {
  id: "lenh-gia", n: 10, chapter: 3, title: "Lệnh giả", month: "Tháng 3", season: "mild", pin: [470, 140],
  gist: "Bốn sư đoàn địch giữ Phố Lò. Ta có ba. Nhưng lần này ta biết ai đang đọc lệnh của mình.",
  brief: () => [
    ["Lam", "Tôi xin lỗi vì báo chuyện này trước giờ họp. Ba lần địch tới đúng chỗ, đúng lúc đổi gác. Cả ba lệnh đều qua tay Thiếu tá Dung."],
    ["Lam", "Con của Dung kẹt ở Phố Lò từ Đêm Sắt. Chúng gửi ảnh cho Dung mỗi tháng một lần."],
    ["Old Fox", "Đừng bắt vội. Một người đưa thư mà địch tin là thứ quý nhất ta có tháng này."],
    ["Pincer", "Bốn sư đoàn ở Phố Lò thì ta không vào được. Hai thì được. Một thì tôi vào ngay."]
  ],
  tasks: [{ text: "Chiếm Phố Lò và giữ 60 giây, trước phút 18", main: true }, { text: "Dụ ít nhất hai sư đoàn địch rời đi", main: false }, { text: "Phố Lò không bị hư nặng", main: false }],
  force: "Sư đoàn 1 hỗn hợp (Sledgehammer), Sư đoàn 2 bộ binh (Alley Cat), Sư đoàn 3 thiết giáp (Pincer), Không đoàn 1 (Thunderclap)",
  hint: "Đưa Dung tờ lệnh giả, rồi cho nó giống thật: cho tàu chạy tuyến bắc, và để Sư đoàn 1 lên Gò Bắc cho địch thấy. Ba dấu hiệu là ba sư đoàn địch bị kéo lên bắc. Lúc đó từ Gò Nam đánh Phố Lò: cho thiết giáp của Sư đoàn 3 đi trước, chừng 40 giây sau mới cho bộ binh của Sư đoàn 2 theo vào. Đi cùng lúc thì bộ binh tới trước và bị đánh lẻ.",
  unlock: [],
  gift: "Từ nay địch không còn đọc được lệnh của ta. Mọi màn sau, chúng chỉ biết những gì chúng tự thấy.",
  setup: (c) => ({
    map: BINH_NGUYEN_LO, seed: c.seed, seasons: ["mild"], start: 6,
    fronts: [{ wave: "rain", from: 700, to: 800 }],
    rules: { points: false, hq: false, ports: false, raise: false, build: true, recon: true, income: true },
    sides: [{ money: 260, generals: c.generals, missiles: 0, helis: 2 }, foeSide({ money: 200, brain: { name: "Ashgrave", temper: "steady", level: 0, mode: "quiet", mole: false } })],
    build(w, s) {
      only(w, { ability: ["repair", "surge"], recon: ["scan", "team", "sweep", "spy"], build: ["depot", "station", "radar", "flak", "sam", "tower"] });
      addDivision(w, { side: 0, template: "mixed", name: "Sư đoàn 1", general: "Sledgehammer", x: 136, z: 270, prov: pv(w, "trai").id });
      addDivision(w, { side: 0, template: "infantry", name: "Sư đoàn 2", general: "Alley Cat", x: 368, z: 474, prov: pv(w, "gnam").id });
      addDivision(w, { side: 0, template: "armor", name: "Sư đoàn 3", general: "Pincer", x: 128, z: 340, prov: pv(w, "trai").id });
      w.air.addWing({ side: 0, name: "Không đoàn 1", general: "Thunderclap", base: "bay", falcon: 4, valk: 3 });
      const foe = (template: string, name: string, general: string, x: number, z: number, prov: string, size: number): Division => {
        const d = addDivision(w, { side: 1, template, name, general, x, z, prov: pv(w, prov).id, size });
        drive(w, d, "hold", prov);
        return d;
      };
      const stay = foe("infantry", "Sư đoàn 31", "Bulwark", 676, 462, "lo", 0.6);
      // thứ tự bị kéo đi
      const queue = [foe("mixed", "Sư đoàn 32", "Duty Officer", 700, 430, "lo", 0.8), foe("armor", "Sư đoàn 33", "Duty Officer", 720, 470, "lo", 0.8), foe("mixed", "Sư đoàn 34", "Pincer", 830, 306, "dong", 0.8)];
      foe("infantry", "Trung đoàn 35", "Duty Officer", 656, 96, "dap", 0.35);

      const lo = s.goal("lo", "Chiếm Phố Lò và giữ 60 giây", { until: END, hold: 0, need: HOLD, x: 676, z: 456 });
      const dich = s.goal("dich", "Dụ hai sư đoàn địch rời Phố Lò", { main: false, n: 0, of: 2 });
      s.goal("nha", "Phố Lò không hư nặng", { main: false });

      // ---------- lệnh giả và ba dấu hiệu ----------
      s.at(8, () => s.ask({
        id: "gia", who: "Lam", title: "Tờ lệnh cho Thiếu tá Dung", time: 90, otherwise: 1,
        text: "Tờ này viết rằng ba hôm nữa ta tổng công kích Đập Bắc. Dung sẽ chuyển nó đi trong vòng một phút, như mọi lần. Nhưng Ashgrave không tin một tờ giấy. Hắn sẽ nhìn xem ray bắc có bận không, và có quân thật đi lên đó không.",
        options: [{ text: "Đưa Dung tờ lệnh giả", about: "Mỗi dấu hiệu đi kèm (tàu chạy tuyến bắc, quân ở Gò Bắc, quân áp sát Đập Bắc) kéo đi một sư đoàn địch." }, { text: "Không dùng Dung", about: "Đánh thẳng. Địch giữ nguyên bốn sư đoàn." }]
      }));
      let lie = -1;
      let rail = false;
      s.when(() => s.picked.gia === 0, () => {
        lie = w.t + 40;
        s.say("Dung", "Vâng, tôi chuyển ngay. Tư lệnh uống nước đi ạ, nước sắp nguội rồi.");
        s.at(w.t + 14, () => s.ask({
          id: "tau", who: "Quartermaster", title: "Cho tàu chạy tuyến bắc", time: 70, otherwise: 1,
          text: "Muốn giống thật thì ray bắc phải bận. Tôi xếp mười hai toa rỗng, phủ bạt, cho chạy ban ngày. Tốn 70 quân phí, và mỗi toa chạy lên đó là một toa không chở đạn cho Phố Lò.",
          options: [{ text: "Cho chạy", about: "Thêm một dấu hiệu." }, { text: "Thôi, để dành", about: "Giữ 70 quân phí." }]
        }));
      });
      s.when(() => s.picked.tau === 0, () => {
        w.sides[0].money = Math.max(0, w.sides[0].money - 70);
        rail = true;
        s.say("Quartermaster", "Mười hai toa đầy không khí đang lên đường.", { x: 200, z: 260 });
      });
      s.when(() => s.picked.gia === 1, () => s.say("Lam", "Rõ. Dung vẫn ngồi ngoài kia. Tôi sẽ cho người đứng gần cửa."));

      const signs = (): { rail: number; north: number; dam: number } => ({
        rail: rail ? 1 : 0,
        north: around(w, 0, pv(w, "gbac"), 90) >= 3 || around(w, 0, pv(w, "dap"), 150) >= 3 ? 1 : 0,
        dam: around(w, 0, pv(w, "dap"), 130) >= 2 ? 1 : 0
      });
      let moved = 0;
      let next = 0;
      let alarm = false;
      const told: Record<string, boolean> = {};
      s.every(4, () => {
        if (alarm) return;
        const g = signs();
        // không có lệnh giả thì chỉ quân áp sát Đập Bắc mới kéo được một sư đoàn
        const want = lie > 0 && w.t > lie ? g.rail + g.north + g.dam : g.dam;
        if (lie > 0 && w.t > lie) {
          if (!told.zero && !want) {
            told.zero = true;
            s.say("Lam", "Hắn đã đọc tờ lệnh, nhưng chưa động đậy. Hắn đang chờ một dấu hiệu. Cho quân thật lên Gò Bắc đi.", { x: 376, z: 124 });
          }
          if (!told.north && g.north) {
            told.north = true;
            s.say("Old Fox", "Trinh sát địch vừa đếm xe của ta ở Gò Bắc. Để họ đếm cho kỹ.", { x: 376, z: 124 });
          }
        }
        if (moved >= Math.min(3, want) || w.t < next) return;
        const d = queue[moved++];
        next = w.t + 24;
        if (d.dead) return;
        drive(w, d, "hold", "dap");
        dich.n = Math.min(2, moved);
        if (moved === 2) s.done("dich");
        s.say("Lam", ["Một sư đoàn địch đang rời Phố Lò lên phía bắc. Hắn cắn câu rồi.", "Sư đoàn thứ hai cũng đi. Phố Lò đang trống dần.", "Ga Đông cũng dồn quân lên Đập Bắc. Giờ hoặc không bao giờ."][moved - 1], { x: d.c.x, z: d.c.z });
      }, 20);
      // tới lúc nổ súng ở Phố Lò thì hắn biết mình bị lừa, và quay lại
      s.when(() => around(w, 0, pv(w, "lo"), 74) >= 2, () => {
        alarm = true;
        s.say("Ashgrave", moved >= 2 ? "Phố Lò. Dĩ nhiên rồi. Quay lại hết đi, và cho tôi biết tên người đưa thư." : "Phố Lò. Tôi đã đoán vậy. Tôi vẫn ngồi đây.");
        // sư đoàn đã bị dụ thì mất thời gian quay đầu; còn quân ta áp sát Đập Bắc thì một sư đoàn phải ở lại
        const pinned = moved > 0 && signs().dam ? queue[0] : null;
        if (pinned) s.say("Old Fox", "Sư đoàn 1 vẫn bám Đập Bắc, nên một sư đoàn của hắn không dám quay lưng.", { x: 656, z: 98 });
        queue.forEach((d, i) => {
          if (d.dead || d === pinned) return;
          s.at(w.t + (i < moved ? 60 + i * 35 : 30), () => !d.dead && drive(w, d, pv(w, "lo").owner === 0 ? "attack" : "hold", "lo"));
        });
      }, 3);

      s.every(1, () => {
        const P = pv(w, "lo");
        if (P.owner === 0) {
          if (!lo.hold) {
            s.say("Lam", "Phố Lò là của ta. Giữ một phút, để người trong phố ra được.", { x: P.x, z: P.z });
            if (!stay.dead) drive(w, stay, "attack", "lo");
          }
          lo.hold = (lo.hold ?? 0) + 1;
          if (lo.hold === HOLD) {
            s.done("lo");
            if (moved < 2) s.fail("dich");
            if (hurtOf(w, P) <= 0.3) s.done("nha");
            s.ask({
              id: "dung", who: "Lam", title: "Thiếu tá Dung", time: 90, otherwise: 1,
              text: "Tìm thấy đứa bé trong hầm trường học, còn sống. Dung biết tin rồi. Dung đặt thẻ lên bàn, không xin gì. Tôi để hai tờ ở đây.",
              options: [{ text: "Đưa ra tòa", about: "Cấp trên yên tâm: thêm quân phí ở hai màn cuối." }, { text: "Ở lại phòng cơ yếu", about: "Dung quen cách địch viết điện: hai màn cuối có sẵn một lần Thám báo mỗi màn." }]
            });
          }
        } else if (lo.state === "open") lo.hold = 0;
        if (s.isOpen("nha") && hurtOf(w, P) > 0.3) s.fail("nha");
      });
      s.when(() => s.picked.dung !== undefined && lo.state === "done", () => {
        s.memory.dung = s.picked.dung;
        s.win("Phố Lò đã được giải phóng. Lần đầu từ tháng năm, địch tới sai chỗ.");
      });
      s.at(880, () => s.isOpen("lo") && s.say("Lam", "Còn ba phút. Sáng mai tờ lệnh giả sẽ hết hạn tin được."));
      s.at(END, () => {
        if (s.isOpen("lo")) s.lose("Hết giờ. Tới ngày ghi trong lệnh mà không có gì xảy ra, Ashgrave hiểu ngay.");
      });
      s.when(() => mine(w).length <= 1, () => s.isOpen("lo") && s.lose("Đã mất hai sư đoàn. Không còn đủ quân để vào Phố Lò."), 2);
    }
  }),
  end: (o) => (o.win ? (o.memory.dung ? [["Dung", "Tôi về bàn cũ. Tư lệnh đừng cho ai tắt đèn phòng cơ yếu, tôi quen có đèn."], ["Lam", "Tôi đã thay khóa. Và đã đưa cho Dung một chìa."]] : [["Lam", "Dung đi rồi. Đứa bé hỏi mẹ đi công tác bao lâu."], ["Lam", "Tôi trả lời là lâu. Tôi vốn không giỏi nói dối."]]) : [["Ashgrave", "Thư của ngài viết hay. Nhưng ngài quên cho ai đó đóng vai."], ["Lam", "Tờ giấy một mình thì không ai tin. Phải có tàu chạy, và có quân đi lên thật."]]),
  play(w, order) {
    if (w.tick % 20) return;
    const D = (n: number): Division | undefined => mine(w).find((d) => d.name === `Sư đoàn ${n}`);
    const q = w.script!.question;
    if (q) order({ k: "pick", id: q.id, n: q.id === "dung" ? 1 : 0 });
    const hold = (d: Division | undefined, id: string): void => {
      const P = pv(w, id);
      if (d && !(d.order.k === "hold" && d.order.prov === P.id)) order({ k: "hold", d: d.id, prov: P.id });
    };
    const go = (d: Division | undefined, id: string): void => {
      const P = pv(w, id);
      if (!d || d.strength < 0.3) return;
      if (P.owner === 0) hold(d, id);
      else if (!(d.order.k === "attack" && d.order.prov === P.id)) order({ k: "attack", d: d.id, prov: P.id });
    };
    const n = w.script!.get("dich").n ?? 0;
    const later = n >= 2 && w.t > 260;
    if (w.t < 200) hold(D(3), "gnam");
    if (w.t < 240 || !later) hold(D(1), "gbac");
    if (later || w.t > 500) {
      // thiết giáp mở đường, bộ binh theo sau: đi cùng lúc thì bộ binh băng đồng tới trước, bị đánh lẻ
      const van = D(3);
      go(van, "lo");
      if (!van || pv(w, "lo").owner === 0 || (van.order.k === "attack" && w.t - van.order.t >= 40)) go(D(2), "lo");
    }
    if (w.t > 330 && pv(w, "lo").owner === 0) go(D(1), "gbac");
  }
};
