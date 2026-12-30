import { addDivision } from "../../sim/spawn";
import { CANG_SA } from "../maps/cang-sa";
import { down, drive, foeSide, type Mission, mine, only, pv, sail, st } from "./kit";

const BEN = ["ben1", "ben2", "ben3"];
const HAN = 660;

export const M01: Mission = {
  id: "pha-cang", n: 1, chapter: 1, title: "Phá cảng", month: "Tháng 5", season: "hot", pin: [566, 322],
  gist: "Karveth đổ quân qua Cảng Sa. Chừng nào ba bến tàu còn chạy, quân chúng còn tới.",
  brief: () => [
    ["Lam", "Tôi là Đại tá Lam, tham mưu trưởng. Sau đêm mùng bốn, trong danh sách những người còn sống và có quyền ký, tên Tư lệnh đứng đầu. Và đứng cuối."],
    ["Lam", "Đây là bút của Đại tướng Hoài. Người ta tìm thấy nó trong túi áo ông ấy. Ông ấy hay nói: mực vẫn còn."],
    ["Lam", "Karveth đổ quân qua Cảng Sa. Ba bến tàu. Đoàn tàu thứ hai sẽ cập trong mười một phút nữa."],
    ["Sledgehammer", "Cho tôi một mũi tên trên bản đồ. Phần còn lại để tôi."],
    ["Bulwark", "Đường ven biển ngắn, nhưng pháo bờ ở Mũi Sa nhìn thẳng xuống đó. Đường qua Đồi Sương dài gấp rưỡi, có rừng che. Tư lệnh chọn."]
  ],
  tasks: [{ text: "Phá hoặc chiếm cả ba bến tàu trước khi đoàn tàu thứ hai cập cảng (phút 11)", main: true }, { text: "Xong trước phút 8", main: false }, { text: "Không sư đoàn nào còn dưới một nửa quân", main: false }],
  force: "Sư đoàn 1 hỗn hợp (Sledgehammer), Sư đoàn 2 bộ binh (Bulwark), Không đoàn 1 (Thunderclap)",
  hint: "Đưa Sư đoàn 1 lên Đồi Sương trước, đừng đi ven biển. Có Đồi Sương rồi thì máy bay thấy được phòng không của cảng. Dập xong hai trận địa tên lửa mới ném bến. Sư đoàn 2 đánh Ngã ba Cát để chúng phải chia quân.",
  unlock: ["Quartermaster"],
  gift: "Tướng Quartermaster về dưới quyền. Từ màn sau, đường ray có thể đứt, và ta có chiêu Dồn sức sửa.",
  setup: (c) => ({
    map: CANG_SA, seed: c.seed, seasons: ["hot"], start: 4,
    rules: { points: false, hq: false, ports: false, raise: false, build: false, recon: false, income: true },
    sides: [{ money: 160, generals: c.generals, missiles: 0, helis: 1 }, foeSide({ money: 200, brain: { name: "Warhound", temper: "bold", level: 0, mode: "defend", mole: false } })],
    build(w, s) {
      only(w, { ability: [] });
      const d1 = addDivision(w, { side: 0, template: "mixed", name: "Sư đoàn 1", general: "Sledgehammer", x: 112, z: 286, prov: 0 });
      const d2 = addDivision(w, { side: 0, template: "infantry", name: "Sư đoàn 2", general: "Bulwark", x: 196, z: 344, prov: 1 });
      const k1 = w.air.addWing({ side: 0, name: "Không đoàn 1", general: "Thunderclap", base: "bay", falcon: 4, valk: 3 });
      const d7 = addDivision(w, { side: 1, template: "infantry", name: "Sư đoàn 7", general: "Bulwark", x: 494, z: 236, prov: pv(w, "cang").id, size: 0.75 });
      // sư đoàn giữ cảng không ra cứu hai chốt ngoài: người mới phải được thắng trận đầu tiên của mình
      drive(w, d7, "hold", "cang");
      addDivision(w, { side: 1, template: "infantry", name: "Trung đoàn 21", general: "Duty Officer", x: 334, z: 152, prov: pv(w, "doi").id, size: 0.4 });
      addDivision(w, { side: 1, template: "infantry", name: "Trung đoàn 22", general: "Duty Officer", x: 372, z: 284, prov: pv(w, "cat").id, size: 0.4 });
      d1.proposeAt = d2.proposeAt = 75;
      // tờ không kích đầu tiên để dành tới phút 2, khi người chơi đã quen tay
      w.staff.locked.add("bigstrike");
      s.at(118, () => w.staff.locked.delete("bigstrike"));
      for (const id of BEN) {
        const b = st(w, id);
        w.marked.add(b.i);
        b.seen[0] = 0;
      }
      st(w, "phao-bo").seen[0] = 0;

      const ben = s.goal("ben", "Phá hoặc chiếm ba bến tàu ở Cảng Sa", { n: 0, of: 3, until: HAN, x: 540, z: 236 });
      s.goal("nhanh", "Xong trước phút 8", { main: false, until: 480 });
      s.goal("quan", "Không sư đoàn nào dưới nửa quân", { main: false });

      // ---------- mở đầu và dạy việc ----------
      s.at(2, () => s.say("Lam", "Tàu cập lúc phút mười một. Trước lúc đó, ba bến phải im."));
      s.at(8, () => {
        s.say("Lam", "Bấm vào Sư đoàn 1, chọn Tấn công, rồi chỉ Đồi Sương. Hoặc kéo thẳng một mũi tên từ ký hiệu của họ.");
        s.hint("attack", { id: d1.id, prov: pv(w, "doi").id });
      });
      s.when(() => mine(w).some((d) => d.order.k === "attack"), () => {
        s.hint("none");
        s.say("Lam", "Lệnh đã ra mặt trận. Đánh thế nào là việc của tướng. Đánh đâu, lúc nào, là việc của Tư lệnh.");
      });
      s.at(70, () => {
        if (!mine(w).some((d) => d.order.k === "attack")) s.say("Lam", "Tướng có thể đề xuất, nhưng không ai tự ý mở mặt trận. Họ đang chờ chữ ký.");
      });
      s.when(() => k1.proposal !== null, () => {
        s.say("Lam", "Thunderclap có tờ trình. Dấu ba chấm cạnh ký hiệu. Đọc dòng Giá trước khi ký.");
        s.hint("sign");
        s.at(w.t + 40, () => s.hint("none"));
      });
      s.when(() => w.recon.sights[0].size > 0, () => s.at(w.t + 14, () => s.say("Lam", "Ký hiệu đỏ viền liền là đang thấy. Viền đứt là thấy đã lâu, có khi nó đi rồi.")));
      s.when(() => pv(w, "doi").owner === 0, () => s.say("Lam", "Đồi Sương là của ta. Từ đó nhìn thẳng xuống cảng.", { x: 330, z: 150 }));
      s.when(() => pv(w, "cat").owner === 0, () => s.say("Lam", "Ngã ba Cát về tay ta. Cảng chỉ còn một đường lùi."));
      s.when(() => w.night, () => s.say("Lam", "Trời tối. Xe nhìn gần hơn, phòng không của chúng cũng vậy. Bộ binh thích đêm."));

      // ---------- biến cố ----------
      s.at(95, () => s.say("Warhound", "Ai ngồi vào ghế của Hoài đấy? Bộ Tư lệnh của các anh là một cái hố. Tôi đứng cạnh nó sáng nay."));
      s.at(300, () => {
        const d = addDivision(w, { side: 1, template: "infantry", name: "Trung đoàn 30", general: "Duty Officer", x: 420, z: 18, hx: 0, hz: 1, size: 0.5 });
        drive(w, d, pv(w, "doi").owner === 0 ? "attack" : "hold", pv(w, "doi").owner === 0 ? "doi" : "cang");
        s.say("Warhound", "Tôi gửi thêm người xuống. Tôi có nhiều người lắm.");
        w.news(0, "ask", "Viện binh Karveth xuống từ phía bắc.", 7, 420, 30);
      });
      const ships: { x: number; z: number }[] = [];
      s.at(540, () => {
        if (!s.isOpen("ben")) return;
        s.say("Lam", "Tàu ở chân trời. Hai phút.", { x: 620, z: 330 });
        w.news(0, "ask", "Đoàn tàu Karveth đã hiện ở chân trời.", 7, 622, 330);
        for (let i = 0; i < 3; i++) ships.push(sail(w, 1, 1, "container", [[634, 446 - i * 4], [618 - i * 3, 360], [596, 290 - i * 14], [562 + i * 4, 266 - i * 32]].map(([x, z]) => [x, z] as [number, number])));
        for (const c of w.supply.convoys) if (c.kind === "container" && c.side === 1) c.wait = 0;
      });

      // ---------- bến ----------
      const said = new Set<string>();
      s.every(1, () => {
        const n = BEN.filter((id) => down(w, id)).length;
        ben.n = n;
        for (const id of BEN) {
          if (said.has(id) || !down(w, id)) continue;
          said.add(id);
          const b = st(w, id);
          b.gone = b.side !== 0;
          if (n < 3) s.say("Lam", n === 1 ? `${b.name} im rồi. Còn hai.` : `${b.name} xong. Còn một.`, { x: b.x, z: b.z });
        }
        if (n === 3) {
          s.done("ben");
          if (w.t < 480) s.done("nhanh");
          if (mine(w).length < 2 || mine(w).some((d) => d.strength < 0.5)) s.fail("quan");
          s.win("Ba bến tàu ở Cảng Sa đã im.");
        }
        if (w.t > 480 && s.isOpen("nhanh")) s.fail("nhanh");
      });
      s.at(HAN, () => {
        if (!s.isOpen("ben")) return;
        const left = BEN.filter((id) => !down(w, id)).length;
        const a = st(w, BEN.find((id) => !down(w, id))!);
        const q = { x: a.x - 34, z: a.z };
        addDivision(w, { side: 1, template: "mixed", name: "Sư đoàn 9", general: "Grinder", x: q.x, z: q.z, prov: pv(w, "cang").id, size: Math.min(1, 0.45 + left * 0.2) });
        ben.until = 960;
        ben.text = "Phá nốt các bến trước khi chúng bám chắc";
        s.say("Lam", "Chúng cập rồi. Một sư đoàn nữa. Còn năm phút trước khi chúng bám chắc, vẫn phải phá cho xong.", { x: q.x, z: q.z });
        w.news(0, "ask", "Đoàn tàu đã cập cảng, một sư đoàn Karveth lên bờ.", 8, q.x, q.z);
      });
      s.at(960, () => s.lose("Quân Karveth đã bám chắc Cảng Sa. Tàu của chúng cập bến mỗi đêm."));
      s.when(() => mine(w).length === 0, () => s.lose("Cả hai sư đoàn đã tan. Không còn ai để ra lệnh."), 2);
    }
  }),
  end: (o) => (o.win ? [["Warhound", "Người giữ ca đêm. Tôi sẽ nhớ."], ["Lam", "Hắn gọi thẳng vào tần số của ta. Chúng biết Tư lệnh còn sống rồi."]] : [["Lam", "Đại tướng Hoài cũng từng thua trận đầu. Ông ấy bảo: xé tờ giấy đi, đừng xé tấm bản đồ."]]),
  play(w, order) {
    const d = mine(w);
    const go = (i: number, id: string): void => {
      const q = d[i];
      const P = pv(w, id);
      if (q && P.owner !== 0 && !(q.order.k === "attack" && q.order.prov === P.id) && q.strength > 0.4) order({ k: "attack", d: q.id, prov: P.id });
    };
    if (w.tick % 50) return;
    if (pv(w, "doi").owner !== 0 && w.t < 260) go(0, "doi");
    else go(0, "cang");
    if (pv(w, "cat").owner !== 0) go(1, "cat");
    else go(1, "cang");
    const K = w.air.wings.find((k) => k.side === 0);
    if (K && !K.strike && w.t > 150 && w.air.ready(K, "valk").length) {
      const t = ["sam1", "sam2", ...BEN].map((id) => st(w, id)).find((s) => s.hp > 0 && s.side === 1 && s.seen[0] >= 0);
      if (t) order({ k: "strike", wing: K.id, x: t.x, z: t.z, struct: t.i });
    }
  }
};
