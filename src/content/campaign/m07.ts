import type { Fleet } from "../../sim/naval";
import type { World } from "../../sim/world";
import type { Pt } from "../../sim/mapdef";
import { QUAN_DAO_CHUONG } from "../maps/quan-dao-chuong";
import { foeSide, type Mission, only } from "./kit";

const END = 1080;
const BEN = { x: 1000, z: 322 };
const LUONG: Pt[][] = [
  [[210, 180], [360, 118], [490, 128], [680, 140], [840, 150], [940, 230], [BEN.x, BEN.z]],
  [[220, 350], [390, 368], [520, 376], [640, 384], [760, 388], [900, 370], [BEN.x, BEN.z]],
  [[200, 480], [380, 530], [560, 540], [740, 540], [880, 500], [960, 400], [BEN.x, BEN.z]]
];
const TEN = ["Luồng Bắc", "Luồng Giữa", "Luồng Nam"];
/** Đoàn tàu dầu của trận này, để cách đánh mẫu tìm được. */
const tankers = (w: World): Fleet => w.navy!.fleets.find((f) => f.name === "Đoàn tàu dầu")!;

export const M07: Mission = {
  id: "doan-tau-dau", n: 7, chapter: 2, title: "Đoàn tàu dầu", month: "Tháng 12", season: "cold", pin: [720, 330],
  gist: "Dầu cả nước còn mười một ngày. Bốn tàu dầu phải qua Quần đảo Chuông, nơi tàu ngầm Sorenna đang nằm chờ.",
  brief: () => [
    ["Lam", "Mười một ngày. Đó là số dầu còn lại của cả nước, nếu không ai lái xe đi chơi."],
    ["Fathom", "Tôi là Fathom. Tôi sống nhờ việc nghĩ như tàu ngầm. Ba chiếc đang nằm trong quần đảo. Chúng không đuổi theo ta. Chúng chờ."],
    ["Broadside", "Ba luồng. Bắc thì ngắn, và hẹp như cổ chai. Giữa thì nhiều đảo. Nam thì rộng, dài, và máy bay Sorenna nhìn thấy từ sáng tới tối."],
    ["Lam", "Tàu dầu chậm, không có súng. Nhưng chúng khó chìm hơn người ta tưởng."]
  ],
  tasks: [{ text: "Đưa ít nhất hai trong bốn tàu dầu tới Bến Đông", main: true }, { text: "Đủ cả bốn tàu", main: false }, { text: "Diệt cả ba tàu ngầm", main: false }],
  force: "Đoàn tàu dầu bốn chiếc, Hải đội hộ tống (Broadside), Đội tàu ngầm 1 (Fathom), Không đoàn 2 (Kestrel) ở Bến Đông",
  hint: "Đi Luồng Giữa. Cho Hải đội hộ tống săn tàu ngầm ở chỗ đoàn tàu sắp tới, đi trước chừng một cây rưỡi, rồi mới cho tàu dầu đi. Nghe thấy ngư lôi thì tàu tự lách, đừng ra lệnh lúc đó.",
  unlock: ["Whiteout"],
  gift: "Tướng Whiteout về dưới quyền, người duy nhất thích bão tuyết.",
  setup: (c) => ({
    map: QUAN_DAO_CHUONG, seed: c.seed, seasons: ["cold"], start: 2, sea: true,
    fronts: [{ wave: "snow", from: 420, to: 560 }],
    rules: { points: false, hq: false, ports: false, raise: false, build: false, recon: true, income: true },
    sides: [{ money: 160, generals: c.generals, missiles: 0, helis: 1 }, foeSide({ money: 0, brain: { name: "Tidewall", temper: "steady", level: 0, mode: "quiet", mole: false } })],
    build(w, s) {
      const N = w.navy!;
      only(w, { ability: [], recon: ["scan", "sweep"] });
      const dau = N.addFleet({ side: 0, name: "Đoàn tàu dầu", general: "Duty Officer", ships: ["tanker", "tanker", "tanker", "tanker"], x: 120, z: 330, names: ["Bình Minh", "Mùa Gặt", "Sông Trầm", "Đất Sét"] });
      N.addFleet({ side: 0, name: "Hải đội hộ tống", general: "Broadside", ships: ["frigate", "frigate", "gunship", "aaship"], x: 200, z: 330 });
      N.addFleet({ side: 0, name: "Đội tàu ngầm 1", general: "Fathom", ships: ["sub"], x: 180, z: 420 });
      w.air.addWing({ side: 0, name: "Không đoàn 2", general: "Kestrel", base: "bay", falcon: 4, valk: 0 });
      const T = dau.ships.map((i) => N.ships[i]);

      // ba tàu ngầm, mỗi chiếc một chỗ nằm; seed khác thì chỗ nằm khác
      const nam: Pt[][] = [[[670, 130], [850, 160]], [[520, 378], [650, 386], [880, 384]], [[600, 520], [800, 530]]];
      const pick = (k: number): Pt => nam[k][Math.floor(w.rng.next() * nam[k].length)];
      const subs = [0, 1, 2].map((k) => {
        const [x, z] = pick(k);
        return N.addFleet({ side: 1, nation: 2, name: `Tàu ngầm ${k + 1}`, general: "Fathom", ships: ["sub"], x, z, act: "guard", brave: true });
      });
      const S = subs.map((f) => N.ships[f.ships[0]]);

      const ben = s.goal("ben", "Đưa ít nhất hai tàu dầu tới Bến Đông", { n: 0, of: 2, until: END, x: BEN.x, z: BEN.z });
      s.goal("bon", "Đủ cả bốn tàu dầu", { main: false });
      const ngam = s.goal("ngam", "Diệt ba tàu ngầm", { main: false, n: 0, of: 3 });

      s.at(2, () => s.ask({
        id: "luong", who: "Lam", title: "Đi luồng nào", time: 60, otherwise: 1,
        text: "Đoàn tàu dầu sẽ tự đi theo luồng Tư lệnh chọn, và đổi luồng lúc nào cũng được: chọn đoàn tàu rồi chỉ chỗ khác.",
        options: [{ text: "Luồng Bắc", about: "Ngắn nhất. Hẹp: lách ngư lôi khó, nhưng tàu ngầm cũng ít chỗ trốn." }, { text: "Luồng Giữa", about: "Dài vừa. Nhiều đảo che, nhiều góc khuất." }, { text: "Luồng Nam", about: "Dài nhất, trống. Dễ lách ngư lôi, nhưng máy bay thấy từ xa." }]
      }));
      let way: Pt[] = [];
      let leg = 0;
      let told = { x: 0, z: 0 };
      const go = (): void => {
        const p = way[leg];
        N.order(0, { f: dau.id, act: "go", x: p[0], z: p[1] });
        told = { x: dau.order.x, z: dau.order.z };
      };
      s.when(() => s.picked.luong !== undefined, () => {
        way = LUONG[s.picked.luong];
        go();
        s.say("Broadside", `Đi ${TEN[s.picked.luong]}. Đoàn tàu dầu nhổ neo. Cho hộ tống đi trước, đừng để chúng gặp gì trước ta.`);
        s.v.luong = s.picked.luong;
      });
      s.every(2, () => {
        if (!way.length || dau.dead) return;
        // người chơi đã tự chỉ đường thì thôi không lái hộ nữa
        if (Math.hypot(dau.order.x - told.x, dau.order.z - told.z) > 6) return void (way = []);
        if (Math.hypot(dau.c.x - way[leg][0], dau.c.z - way[leg][1]) < 52 && leg < way.length - 1) {
          leg++;
          go();
        }
      });
      // Phòng cơ yếu gửi lệnh đi, và một chiếc tàu ngầm đổi chỗ. Chưa ai để ý.
      s.at(150, () => {
        const k = s.v.luong ?? 1;
        const f = subs[(k + 1) % 3];
        const p = nam[k][nam[k].length - 1];
        N.order(1, { f: f.id, act: "guard", x: p[0], z: p[1] });
      });
      s.at(170, () => s.say("Dung", "Tư lệnh đã thức hai đêm rồi ạ. Tôi chuyển xong lệnh hành trình rồi. Tư lệnh nghỉ một chút đi."));
      s.at(20, () => s.say("Tidewall", "Tôi biết tàu của ngài chở gì. Tôi cũng biết mùa đông ở Thành Vọng lạnh cỡ nào. Tôi vẫn phải bắn."));
      s.at(230, () => {
        const k = s.v.luong ?? 1;
        const raid = w.air.addWing({ side: 1, nation: 2, name: "Phi đội Sorenna", general: "Duty Officer", edge: { x: 620, z: 1000 }, falcon: 1, valk: k === 2 ? 4 : 2, reserve: [0, 0] });
        raid.hold = true;
        s.say("Kestrel", k === 2 ? "Máy bay Sorenna từ phía nam. Chúng thấy đoàn tàu rồi. Cho chúng tôi lên!" : "Một tốp máy bay nhỏ từ phía nam đang tìm đoàn tàu.", { x: 620, z: 620 });
        const hit = (): void => {
          const e = T.find((q) => q.hp > 0 && !q.gone);
          if (e && !raid.strike) w.air.order(raid, { x: e.x, z: e.z, ship: e.id, name: e.name }, true);
        };
        hit();
        s.every(20, () => w.t < 520 && hit(), w.t + 20);
      });
      s.at(400, () => {
        const f = N.addFleet({ side: 1, nation: 2, name: "Tàu tập kích", general: "Duty Officer", ships: ["frigate", "missile"], x: 980, z: 40, a: 3.14 });
        N.order(1, { f: f.id, act: "attack", x: dau.c.x, z: dau.c.z });
        s.say("Fathom", "Hai tàu nổi từ đông bắc. Chúng muốn chặn trước cửa bến.", { x: 970, z: 60 });
        s.every(25, () => !f.dead && N.order(1, { f: f.id, act: "attack", x: dau.c.x, z: dau.c.z }), w.t + 25);
      });

      let sunk = 0;
      let in_ = 0;
      let sub = 0;
      s.every(1, () => {
        for (const q of T)
          if (!q.gone && q.hp > 0 && Math.hypot(q.x - BEN.x, q.z - BEN.z) < 46) {
            in_++;
            N.remove(q);
            ben.n = in_;
            s.say("Lam", in_ === 1 ? `Tàu ${q.name} đã vào bến. Thêm được bốn ngày.` : `Tàu ${q.name} đã vào bến. ${in_} chiếc rồi.`, { x: BEN.x, z: BEN.z });
          }
        const n = T.filter((q) => q.sunkAt >= 0).length;
        if (n > sunk) {
          sunk = n;
          s.fail("bon");
          const q = T.filter((z) => z.sunkAt >= 0).sort((a, b) => b.sunkAt - a.sunkAt)[0];
          s.say("Lam", n < 3 ? `Mất tàu ${q.name}. Còn ${4 - n} chiếc.` : `Mất tàu ${q.name}.`, { x: q.x, z: q.z });
          if (n >= 3) s.lose("Tàu dầu thứ ba đã chìm. Thành Vọng sẽ tối trước năm mới.");
        }
        const m = S.filter((q) => q.sunkAt >= 0).length;
        if (m !== sub) ngam.n = sub = m;
        if (m === 3) s.done("ngam");
        if (in_ >= 2) s.done("ben");
        if (in_ >= 2 && in_ + sunk === 4) {
          if (in_ === 4) s.done("bon");
          s.win("Dầu đã tới. Đèn trong thành phố sáng tới mùa xuân.");
        }
      });
      s.when(() => T.some((q) => q.hp > 0 && q.fire > 0.15), () => s.say("Broadside", "Một tàu dầu đang cháy. Thủy thủ xin không bỏ tàu.", { x: T[0].x, z: T[0].z }));
      s.at(END, () => {
        if (s.outcome) return;
        in_ >= 2 ? s.win("Hai chuyến dầu đã tới. Phần còn lại quay đầu.") : s.lose("Hết giờ. Dầu không tới kịp.");
      });
    }
  }),
  end: (o) => (o.win ? [["Lam", "Có một tàu dầu cháy suốt một giờ mà không chìm. Thủy thủ không ai bỏ tàu."], ["Broadside", "Tôi không có gì để nói. Cho tôi ngồi đây một lát."]] : [["Fathom", "Chúng nằm im, còn ta thì ồn. Lần sau cho tàu săn đi trước."], ["Tidewall", "Tôi cho vớt người của ngài rồi. Họ được uống trà nóng."]]),
  play(w, order) {
    if (w.tick % 20) return;
    const N = w.navy!;
    if (w.script!.question?.id === "luong") order({ k: "pick", id: "luong", n: 1 });
    const T = tankers(w);
    const H = N.fleets[1];
    // hộ tống đi trước đoàn tàu một đoạn, vừa đi vừa săn
    if (w.tick % 100 === 0 && !H.dead && !T.dead) {
      const L = LUONG[1];
      const p = L.find((q) => q[0] > T.c.x + 70) ?? L[L.length - 1];
      order({ k: "fleet", f: H.id, act: "hunt", x: p[0], z: p[1] });
    }
    const K = w.air.wings[0];
    if (w.t > 200 && !K.cap) order({ k: "cap", wing: 0, x: Math.max(500, T.c.x), z: 400 });
  }
};
