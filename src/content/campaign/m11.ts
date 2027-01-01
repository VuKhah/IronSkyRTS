import { addDivision } from "../../sim/spawn";
import type { Division } from "../../sim/types";
import { THACH_MON } from "../maps/thach-mon";
import { around, down, drive, foeSide, type Mission, mine, only, pv, st } from "./kit";

const HAN = 720;

export const M11: Mission = {
  id: "dong-ho-hat-nhan", n: 11, chapter: 3, title: "Đồng hồ hạt nhân", month: "Cuối tháng 3", season: "mild", pin: [290, 110],
  gist: "Hai nhà trong dãy Thạch Môn. Nếu cả hai còn chạy tới phút 12, Ashgrave có nhiệt hạch.",
  brief: (c) => [
    ["Lam", "Nhà Công Nghệ làm đầu dẫn. Nhà Năng Lượng làm lõi. Thiếu một nhà thì hắn chỉ có một cục sắt rất đắt."],
    ["Lam", c.memory.dung === 1 ? "Dung vừa giải xong điện của phòng kỹ thuật bên đó. Mười hai phút nữa, theo đồng hồ của họ." : "Thám báo báo về: mười hai phút nữa, theo đồng hồ của họ."],
    ["Quartermaster", "Người Thạch Lĩnh giữ con đèo phía nam. Họ không theo ai. Cho họ lương thực thì họ cho mượn đường, và mượn cả kho."],
    ["Pincer", "Hai thung lũng. Dồn vào một thì chắc hơn. Nhưng quân dự bị của hắn đứng đúng chỗ hai thung lũng gặp nhau."]
  ],
  tasks: [{ text: "Phá Nhà Công Nghệ hoặc Nhà Năng Lượng trước phút 12", main: true }, { text: "Phá cả hai nhà", main: false }, { text: "Được Thạch Lĩnh cho mượn đường (hiệp định Quá cảnh)", main: false }],
  force: "Sư đoàn 1 hỗn hợp (Sledgehammer), Sư đoàn 2 bộ binh (Bulwark), Sư đoàn 3 thiết giáp (Pincer), Không đoàn 1 (Thunderclap), một Xe Tên lửa Quỹ đạo với bốn quả",
  hint: "Sư đoàn 2 đánh Lũng Sương trước để kéo quân dự bị địch lên bắc. Một phút sau, Sư đoàn 1 và 3 cùng đi Lũng Gió vào Khu Năng Lượng. Để dành Xe Tên lửa Quỹ đạo cho cái nhà mà ta không tới kịp: hai quả mới sập một nhà, giữa hai quả phải chờ nạp.",
  unlock: [],
  gift: "Hai quả đã lắp xong nằm trong kho của ta, hoặc không còn nằm ở đâu cả. Tùy tờ sổ đã ký.",
  setup: (c) => ({
    map: THACH_MON, seed: c.seed, seasons: ["mild"], start: 0, diplomacy: true, fronts: [],
    rules: { points: false, hq: false, ports: false, raise: false, build: true, recon: true, income: true, dip: true },
    sides: [{ money: c.memory.dung === 0 ? 420 : 300, rep: 60, generals: c.generals, missiles: 4, helis: 2 }, foeSide({ money: 200, brain: { name: "Ashgrave", temper: "steady", level: 0, mode: "quiet", mole: false } })],
    build(w, s) {
      only(w, { ability: ["repair", "surge", "emp"], recon: ["scan", "team", "sweep", "spy"], build: ["depot", "radar", "flak", "sam", "tower"] });
      if (c.memory.dung === 1) w.recon.freeSpy[0] = 1;
      const linh = w.diplomacy!.add(3, "Thạch Lĩnh", [46, 40]);
      addDivision(w, { side: 0, template: "mixed", name: "Sư đoàn 1", general: "Sledgehammer", x: 306, z: 460, prov: pv(w, "nam").id });
      addDivision(w, { side: 0, template: "infantry", name: "Sư đoàn 2", general: "Bulwark", x: 314, z: 196, prov: pv(w, "bac").id });
      addDivision(w, { side: 0, template: "armor", name: "Sư đoàn 3", general: "Pincer", x: 150, z: 330, prov: pv(w, "trai").id });
      w.air.addWing({ side: 0, name: "Không đoàn 1", general: "Thunderclap", base: "bay", falcon: 4, valk: 4 });
      const foe = (template: string, name: string, general: string, x: number, z: number, prov: string, size: number): Division => {
        const d = addDivision(w, { side: 1, template, name, general, x, z, prov: pv(w, prov).id, size });
        drive(w, d, "hold", prov);
        return d;
      };
      foe("infantry", "Trung đoàn 41", "Duty Officer", 544, 186, "lung1", 0.45);
      foe("infantry", "Trung đoàn 42", "Duty Officer", 560, 498, "lung2", 0.4);
      foe("infantry", "Sư đoàn cận vệ 1", "Bulwark", 760, 144, "cn", 0.8);
      foe("infantry", "Sư đoàn cận vệ 2", "Duty Officer", 766, 500, "nl", 0.55);
      const res = foe("armor", "Sư đoàn thiết giáp 1", "Sledgehammer", 780, 326, "mon", 0.9);
      for (const id of ["tech", "energy"]) {
        st(w, id).seen[0] = 0;
        w.marked.add(st(w, id).i);
      }

      const nha = s.goal("nha", "Phá Nhà Công Nghệ hoặc Nhà Năng Lượng", { until: HAN, n: 0, of: 1, x: 796, z: 324 });
      const hai = s.goal("hai", "Phá cả hai nhà", { main: false, n: 0, of: 2 });
      s.goal("duong", "Thạch Lĩnh cho mượn đường", { main: false, x: 290, z: 562 });

      s.at(3, () => s.say("Lam", "Đồng hồ góc trên là đồng hồ của họ. Hai nhà đã có trên bản đồ, đánh dấu vàng."));
      s.at(20, () => s.say("Ashgrave", "Ngài nghĩ tôi muốn dùng nó. Tôi muốn không phải dùng nó. Đó là toàn bộ ý nghĩa của nó."));
      s.at(36, () => s.say("Quartermaster", "Thạch Lĩnh đòi thiện cảm 60 mới cho mượn đường. Ta đang ở 46. Hai chuyến lương thực là đủ.", { x: 290, z: 562 }));
      s.when(() => !!linh.treaty[0], () => {
        s.done("duong");
        const q = st(w, "tram-linh");
        q.side = 0;
        q.nation = 0;
        w.supply.addLink(st(w, "tram-nam").i, q.i, "road");
        w.eyes.push({ x: 600, z: 500, r: 90, side: 0, until: 1e9 } as (typeof w.eyes)[number]);
        w.sides[0].missiles += 2;
        s.say("Lam", "Thạch Lĩnh mở đèo. Ta có thêm một kho ở phía nam, người dẫn đường cho Lũng Gió, và hai tên lửa họ nhặt được từ mùa thu.", { x: 336, z: 540 });
      });
      // quân dự bị chạy tới thung lũng nào bị đánh trước
      let at = "mon";
      let since = -99;
      s.every(5, () => {
        if (res.dead || w.t - since < 80) return;
        const n = Math.max(around(w, 0, pv(w, "lung1"), 90), around(w, 0, pv(w, "cn"), 110));
        const m = Math.max(around(w, 0, pv(w, "lung2"), 90), around(w, 0, pv(w, "nl"), 110));
        const to = Math.max(n, m) < 2 ? "mon" : n >= m ? "cn" : "nl";
        if (to === at) return;
        at = to;
        since = w.t;
        drive(w, res, "hold", to);
        if (to !== "mon") s.say("Lam", `Quân dự bị địch rời Phố Môn, chạy sang ${to === "cn" ? "thung lũng bắc" : "thung lũng nam"}.`, { x: res.c.x, z: res.c.z });
      }, 20);

      let dead = 0;
      s.every(1, () => {
        const n = (down(w, "tech") ? 1 : 0) + (down(w, "energy") ? 1 : 0);
        if (n === dead) return;
        dead = n;
        hai.n = n;
        nha.n = Math.min(1, n);
        if (n === 1) {
          const left = down(w, "tech") ? "energy" : "tech";
          s.done("nha");
          s.v.one = w.t;
          s.say("Lam", `Một nhà đã xong. Đồng hồ dừng lại. ${st(w, left).name} vẫn còn đó: phá nốt trước phút 12, hoặc dừng ở đây cũng được.`, { x: st(w, left).x, z: st(w, left).z });
          s.at(w.t + 8, () => s.ask({
            id: "tiep", who: "Lam", title: "Đánh tiếp hay dừng", time: 40, otherwise: 0,
            text: "Việc chính đã xong. Đánh tiếp thì có cơ hội không bao giờ phải lo chuyện này nữa, nhưng mất thêm người.",
            options: [{ text: "Đánh tiếp", about: "Còn tới phút 12 để phá nốt nhà kia." }, { text: "Dừng ở đây", about: "Kết thúc màn." }]
          }));
        } else s.done("hai");
      });
      const so = (): void => {
        if (s.v.so) return;
        s.v.so = 1;
        if (dead < 2) s.fail("hai");
        s.fail("duong");
        s.ask({
          id: "so", who: "Lam", title: "Ghi vào sổ", time: 120, otherwise: 0,
          text: "Trong kho có hai quả đã lắp xong, và một bản đồ Thành Vọng có vẽ vòng tròn. Quân ta đang giữ cả hai. Ghi vào sổ là phá hủy, hay là thu được?",
          options: [{ text: "Phá hủy", about: "Hai quả được tháo ngay đêm nay. Không ai có nó nữa." }, { text: "Thu được", about: "Hai quả về kho của ta. Ở trận cuối, từ phút 12, Tư lệnh có thể dùng một mình." }]
        });
      };
      s.when(() => dead === 2, so);
      s.when(() => s.picked.tiep === 1 && dead < 2, so);
      s.at(HAN, () => {
        if (dead > 0) return so();
        nha.until = HAN + 60;
        nha.text = "Phá Bệ phóng ở Phố Môn trước khi nó rời bệ";
        const b = st(w, "be");
        b.seen[0] = w.t;
        w.marked.add(b.i);
        s.say("Ashgrave", "Mười hai phút. Tôi đã báo trước cho ngài, và cho Thành Vọng. Tôi không phải kẻ dã man.");
        s.say("Lam", "Nó đang được dựng lên ở Phố Môn. Còn sáu mươi giây. Mọi thứ ta có, vào đó.", { x: b.x, z: b.z });
      });
      s.when(() => w.t >= HAN && dead === 0 && st(w, "be").hp <= 0, () => {
        s.done("nha");
        s.say("Lam", "Bệ phóng gãy rồi. Quả đạn nằm nghiêng trên đất, chưa mồi. Tôi vừa nhận ra là mình nín thở.");
        so();
      });
      s.at(HAN + 60, () => {
        if (s.isOpen("nha")) s.lose("Nó đã rời bệ. Thành Vọng có sáu phút.");
      });
      s.when(() => s.picked.so !== undefined, () => {
        s.memory.nhiet = s.picked.so;
        s.win(s.picked.so ? "Đồng hồ đã dừng. Hai quả nằm trong kho của ta." : "Đồng hồ đã dừng. Hai quả đã được tháo.");
      });
      s.when(() => mine(w).length === 0, () => s.isOpen("nha") && s.lose("Không còn sư đoàn nào trong dãy Thạch Môn."), 2);
    }
  }),
  end: (o) => (o.win ? (o.memory.nhiet ? [["Lam", "Tôi đã ghi: thu được, hai quả. Tôi ghi bằng bút chì."], ["Ashgrave", "Vậy là bây giờ ngài cũng có một cái đồng hồ."]] : [["Lam", "Tôi đã ghi: phá hủy, hai quả. Người ta tháo nó dưới đèn dầu, tay run hết cả."], ["Ashgrave", "Ngài vứt đi thứ duy nhất làm người ta phải nghe mình. Tôi thật lòng không hiểu."]]) : [["Lam", "Ở Thành Vọng, đồng hồ dừng lúc bốn giờ mười hai."], ["Ashgrave", "Tôi đã nói tôi muốn nó ngắn."]]),
  play(w, order) {
    if (w.tick % 20) return;
    const D = (n: number): Division | undefined => mine(w).find((d) => d.name === `Sư đoàn ${n}`);
    const q = w.script!.question;
    if (q) order({ k: "pick", id: q.id, n: q.id === "tiep" ? 0 : 0 });
    const go = (d: Division | undefined, L: string[]): void => {
      if (!d) return;
      const id = L.find((i) => pv(w, i).owner !== 0) ?? L[L.length - 1];
      const P = pv(w, id);
      if (P.owner === 0) d.order.prov !== P.id && order({ k: "hold", d: d.id, prov: P.id });
      else if (d.strength > 0.28 && !(d.order.k === "attack" && d.order.prov === P.id)) order({ k: "attack", d: d.id, prov: P.id });
    };
    if (w.t > 8) go(D(2), ["lung1"]);
    if (w.t > 70) go(D(1), ["lung2", "nl"]);
    if (w.t > 70) go(D(3), ["lung2", "nl"]);
    const c = w.diplomacy!.of(3)!;
    if (!c.treaty[0] && c.mood[0] >= 60) order({ k: "treaty", nation: 3, t: "transit" });
    else if (!c.treaty[0] && w.sides[0].money > w.diplomacy!.giftCost(c, 0) && w.tick % 100 === 0) order({ k: "gift", nation: 3 });
    const e = st(w, "energy");
    const xe = w.orbital.pick(0, e);
    if (w.t > 420 && e.hp > 0 && xe && w.tick % 100 === 0) order({ k: "orbital", id: xe.id, act: "fire", x: e.x, z: e.z, struct: e.i });
    const K = w.air.wings[0];
    if (w.t > 300 && e.hp > 0 && !K.strike && w.tick % 200 === 0) order({ k: "strike", wing: 0, x: e.x, z: e.z, struct: e.i, force: true });
  }
};
