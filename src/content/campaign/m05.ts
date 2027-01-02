import { addDivision } from "../../sim/spawn";
import type { Division } from "../../sim/types";
import { VINH_LANG } from "../maps/vinh-lang";
import { drive, foeSide, type Mission, mine, only, pv, st } from "./kit";

const END = 1080;

export const M05: Mission = {
  id: "dau-cau", n: 5, chapter: 2, title: "Đầu cầu", month: "Tháng 10", season: "mild", pin: [700, 480],
  gist: "Sorenna đã tham chiến và khóa Biển Thiếc. Muốn mở lại đường biển thì trước hết phải có một chỗ đứng trên bờ của họ.",
  brief: () => [
    ["Lam", "Sorenna nợ Karveth sáu năm tiền thép. Tháng trước họ trả nợ bằng cách khóa biển của ta."],
    ["Beachhead", "Tôi là Beachhead. Đổ bộ thì có ba việc: lên được bờ, ở lại được, và có cái mà ăn. Người ta hay quên việc thứ ba."],
    ["Broadside", "Broadside, hải quân. Pháo bờ ở Mũi Kiếm nhìn thẳng xuống cửa vịnh. Cho tôi năm phút dập nó, hoặc cho tôi lý do để không dập."],
    ["Lam", "Còn Bãi Dài ở phía nam thì ngoài tầm pháo, nhưng phải đi bộ thêm một cây rưỡi. Người giữ bờ này là Đô đốc Tidewall. Ông ta không liều, cũng không vội."]
  ],
  tasks: [{ text: "Chiếm Bến Chài", main: true }, { text: "Đưa Sư đoàn 2 lên bờ", main: true }, { text: "Chiếm ngã ba Ga Muối trước phút 18", main: true }, { text: "Dựng được trạm tiếp tế trên bờ trong 90 giây sau khi có bến", main: false }, { text: "Không mất tàu nào", main: false }],
  force: "Sư đoàn 1 bộ binh (Beachhead) đã ở trên tàu, Sư đoàn 2 hỗn hợp (Sledgehammer) ở Đảo Đèn, Hạm đội 1 (Broadside), Không đoàn 1 (Thunderclap)",
  hint: "Cho hạm đội bắn Mũi Kiếm từ phía tây bắc, cùng lúc Không đoàn 1 ném trận địa pháo. Pháo im rồi mới cho Sư đoàn 1 vào vịnh. Có bến thì đặt ngay một trạm tiếp tế ở Bến Chài, rồi chở Sư đoàn 2 sang. Hai sư đoàn cùng đánh Ga Muối.",
  unlock: ["Canopy", "Kestrel"],
  gift: "Tướng Canopy và Kestrel về dưới quyền. Từ màn sau ta xây được phòng không và ra đa.",
  setup: (c) => ({
    map: VINH_LANG, seed: c.seed, seasons: ["mild"], start: 2,
    fronts: [{ wave: "rain", from: 560, to: 680 }], sea: true,
    rules: { points: false, hq: false, ports: false, raise: true, build: true, recon: true, income: true },
    sides: [{ money: 260, generals: c.generals, missiles: 0, helis: 2 }, foeSide({ money: 200, brain: { name: "Tidewall", temper: "steady", level: 0, mode: "quiet", mole: false } })],
    build(w, s) {
      const N = w.navy!;
      only(w, { ability: ["repair", "surge"], recon: ["scan", "team", "sweep", "spy"], build: ["depot", "station", "tower", "coast"] });
      const d1 = addDivision(w, { side: 0, template: "infantry", name: "Sư đoàn 1", general: "Beachhead", x: 96, z: 262, prov: 0 });
      const d2 = addDivision(w, { side: 0, template: "mixed", name: "Sư đoàn 2", general: "Sledgehammer", x: 86, z: 284, prov: 0 });
      N.landing.embark(d1, { x: 226, z: 288 });
      const hd = N.addFleet({ side: 0, name: "Hạm đội 1", general: "Broadside", ships: ["gunship", "gunship", "frigate", "aaship"], x: 270, z: 250 });
      w.air.addWing({ side: 0, name: "Không đoàn 1", general: "Thunderclap", base: "bay", falcon: 4, valk: 3 });

      const foe = (template: string, name: string, x: number, z: number, prov: string, size: number, general = "Duty Officer"): Division => {
        const d = addDivision(w, { side: 1, nation: 2, template, name, general, x, z, prov: pv(w, prov).id, size });
        drive(w, d, "hold", prov);
        return d;
      };
      foe("infantry", "Trung đoàn bờ biển 4", 488, 272, "ben", 0.42);
      foe("infantry", "Tiểu đoàn Mũi Kiếm", 392, 156, "kiem", 0.22);
      foe("mixed", "Sư đoàn Sorenna 2", 662, 286, "muoi", 0.9, "Bulwark");
      const doi = foe("infantry", "Trung đoàn 5", 566, 160, "thong", 0.5);
      st(w, "phao-bo").seen[0] = 0;
      w.marked.add(st(w, "phao-bo").i);

      const gBen = s.goal("ben", "Chiếm Bến Chài", { x: 476, z: 272 });
      const gHai = s.goal("hai", "Đưa Sư đoàn 2 lên bờ", { x: 476, z: 272 });
      const gGa = s.goal("ga", "Chiếm ngã ba Ga Muối", { until: END, x: 666, z: 288 });
      s.goal("tuyen", "Có trạm tiếp tế trên bờ trong 90 giây sau khi có bến", { main: false });
      s.goal("tau", "Không mất tàu nào", { main: false });

      // ---------- mở đầu ----------
      s.at(3, () => s.say("Lam", "Sư đoàn 1 đang ở trên tàu, chờ ngoài cửa vịnh. Bấm vào họ, chọn Đổ bộ, rồi chỉ một chỗ trên bờ."));
      s.at(14, () => s.say("Broadside", "Pháo Mũi Kiếm với tới giữa cửa vịnh. Tàu chở quân mà vào lúc này là đi tắm.", { x: 362, z: 166 }));
      s.at(26, () => s.ask({
        id: "du", who: "Beachhead", title: "Nhảy dù xuống Mũi Kiếm", time: 80,
        text: "Tôi có một tiểu đoàn dù. Nhảy đêm, xuống sau lưng trận địa pháo, đánh bằng lựu đạn. Được thì cửa vịnh mở mà không mất một quả đạn nào của tàu. Hỏng thì mất cả tiểu đoàn. Tốn 50 quân phí.",
        options: [{ text: "Cho nhảy", about: "Đơn vị dù xuống Mũi Kiếm sau chừng nửa phút. Pháo phòng không ở đó mỏng." }, { text: "Không, để tàu dập pháo", about: "Chậm hơn, nhưng chắc hơn." }]
      }));
      s.when(() => s.picked.du === 0, () => {
        w.sides[0].money = Math.max(0, w.sides[0].money - 50);
        N.landing.jump({ side: 0, name: "Tiểu đoàn dù 1", general: "Beachhead", x: 404, z: 158, from: { x: 120, z: 60 }, attack: pv(w, "kiem").id });
        s.say("Beachhead", "Họ lên máy bay rồi. Từ giờ chỉ còn trọng lực.");
      });
      s.when(() => s.picked.du === 1, () => s.say("Broadside", "Vậy để tôi. Cho hạm đội bắn vào Mũi Kiếm."));
      s.when(() => st(w, "phao-bo").hp <= 0 || !st(w, "phao-bo").ok || st(w, "phao-bo").side === 0, () => s.say("Broadside", "Pháo Mũi Kiếm im rồi. Cửa vịnh mở.", { x: 362, z: 166 }));
      s.at(88, () => {
        if (pv(w, "ben").owner !== 0) s.say("Tidewall", "Dân Bến Chài đang lên xe. Tôi cần thêm vài phút. Tôi không xin, tôi chỉ báo cho ngài biết.", { x: 478, z: 268 });
      });

      // ---------- lên bờ, giữ bến, phản công ----------
      let port = -1;
      let tank: Division | null = null;
      s.when(() => pv(w, "ben").owner === 0, () => {
        port = w.t;
        s.done("ben");
        s.say("Lam", "Ta có bến rồi. Đường biển từ Đảo Đèn đã thông. Bấm mục Xây, đặt một trạm tiếp tế ở Bến Chài ngay đi.", { x: 476, z: 272 });
        s.say("Beachhead", "Thị trấn trống không. Cơm còn nóng trên bàn. Họ đi trước ta chừng mười phút.");
        s.hint("tab", { id: 5 });
        s.at(w.t + 40, () => s.hint("none"));
        s.at(w.t + 75, () => {
          if (!doi.dead) drive(w, doi, "attack", "ben");
          tank = addDivision(w, { side: 1, nation: 2, template: "mixed", name: "Sư đoàn Sorenna 3", general: "Duty Officer", x: 846, z: 284, prov: pv(w, "don").id, size: 0.7 });
          drive(w, tank, "attack", "ben");
          s.say("Tidewall", "Dân đi hết rồi. Bây giờ tới lượt chúng ta.");
          s.say("Lam", "Quân Đồi Thông và một sư đoàn từ Đồn Đông cùng kéo xuống bến. Tử thủ, và đưa Sư đoàn 2 sang nhanh lên.", { x: 560, z: 230 });
        });
        // phản công không xong thì họ lui về giữ ga
        s.at(w.t + 290, () => {
          for (const d of [doi, tank]) if (d && !d.dead) drive(w, d, "hold", "muoi");
        });
      });
      const depot = (): boolean => w.structs.some((q) => q.side === 0 && q.x > 330 && (q.kind === "depot" || q.kind === "station") && q.built >= 1 && q.hp > 0 && w.supply.links.some((l) => !l.gone && (l.a === q.i || l.b === q.i) && w.supply.linkOk(l)));
      s.every(1, () => {
        const T = s.get("tuyen");
        if (port >= 0 && s.isOpen("tuyen")) {
          T.until ??= port + 90;
          if (depot()) {
            s.done("tuyen");
            s.say("Beachhead", "Trạm chạy rồi. Có cái mà ăn. Giờ thì ta ở lại được.");
          } else if (w.t > port + 90) s.fail("tuyen");
        }
        if (s.isOpen("hai") && !d2.away && d2.c.x > 330 && !d2.dead) {
          s.done("hai");
          s.say("Sledgehammer", "Say sóng cả sư đoàn. Cho chúng tôi cái gì đó đứng yên để bắn.");
        }
        if (s.isOpen("ga") && pv(w, "muoi").owner === 0) s.done("ga");
        if (N.ships.some((q) => q.side === 0 && q.sunkAt >= 0)) s.fail("tau");
        if (gBen.state === "done" && gHai.state === "done" && gGa.state === "done") s.win("Đầu cầu đã thành một cánh cửa. Tàu ta vào được Biển Thiếc.");
      });
      // hai khu trục Sorenna ra dò xem hạm đội ta mạnh yếu thế nào
      s.at(330, () => {
        const q = N.addFleet({ side: 1, nation: 2, name: "Hải đội tuần tiễu", general: "Duty Officer", ships: ["frigate", "frigate"], x: 250, z: 30, a: 0 });
        N.order(1, { f: q.id, act: "attack", x: hd.c.x, z: hd.c.z });
        s.say("Broadside", "Hai khu trục Sorenna từ phía bắc xuống. Đừng để tàu chở quân ra biển lúc này.", { x: 250, z: 40 });
      });
      s.at(900, () => {
        if (!s.outcome) s.say("Lam", "Còn ba phút. Sorenna đang gom quân ở phía đông.");
      });
      s.every(3, () => {
        const shore = w.divs.some((d) => d.side === 0 && !d.dead && !d.away && d.c.x > 330);
        if (w.t > 240 && !shore && (s.v.was || w.t > 420)) s.lose(s.v.was ? "Đầu cầu đã bị đẩy xuống biển." : "Chờ quá lâu. Sorenna đã bịt kín cửa vịnh.");
        if (shore) s.v.was = 1;
      });
      s.at(END, () => {
        if (!s.outcome) s.lose("Hết giờ. Viện binh Sorenna đã đứng kín đường ra.");
      });
      s.when(() => mine(w).length === 0, () => s.lose("Không còn sư đoàn nào."), 2);
    }
  }),
  end: (o) => (o.win ? [["Lam", "Tidewall cho dân đi hết rồi mới cho quân bắn. Lần đầu tôi thấy địch chờ dân đi."], ["Tidewall", "Ngài giữ được bờ. Bờ thì dễ. Biển mới là nhà tôi."]] : [["Tidewall", "Về đi. Nước đang rút, thuyền còn ra được."], ["Beachhead", "Lên bờ thì dễ. Ở lại mới khó. Tôi nói rồi."]]),
  play(w, order) {
    if (w.tick % 20) return;
    const N = w.navy!;
    const D = (n: number): Division | undefined => mine(w).find((d) => d.name === `Sư đoàn ${n}`);
    const q = w.script!.question;
    if (q?.id === "du") order({ k: "pick", id: "du", n: 1 });
    const gun = w.structs.find((x) => x.sid === "phao-bo")!;
    const quiet = gun.hp <= 0 || !gun.ok || gun.side === 0;
    const f = N.fleets[0];
    if (!f.dead && !quiet && f.order.act !== "fire") order({ k: "fleet", f: 0, act: "fire", x: gun.x, z: gun.z });
    if (!f.dead && quiet && f.order.act === "fire") order({ k: "fleet", f: 0, act: "guard", x: 330, z: 290 });
    const K = w.air.wings[0];
    if (!quiet && !K.strike && w.t > 12 && w.tick % 100 === 0) order({ k: "strike", wing: K.id, x: gun.x, z: gun.z, struct: gun.i, force: true });
    const d1 = D(1);
    const d2 = D(2);
    const ben = pv(w, "ben");
    if (d1 && d1.away && quiet && N.canLand(d1)) order({ k: "land", d: d1.id, x: 456, z: 322 });
    const go = (d: Division | undefined, id: string): void => {
      const P = pv(w, id);
      if (!d || d.away || d.c.x < 330) return;
      if (P.owner === 0) d.order.prov !== P.id && order({ k: "hold", d: d.id, prov: P.id });
      else if (!(d.order.k === "attack" && d.order.prov === P.id)) order({ k: "attack", d: d.id, prov: P.id });
    };
    if (ben.owner !== 0) go(d1, "ben");
    if (ben.owner === 0 && d2 && !d2.away && d2.c.x < 330 && N.canLand(d2)) order({ k: "land", d: d2.id, x: 456, z: 322 });
    if (ben.owner === 0 && !w.structs.some((x) => x.side === 0 && x.kind === "depot" && x.x > 330)) order({ k: "build", kind: "depot", x: 500, z: 300 });
    if (ben.owner === 0 && d2 && !d2.away && d2.c.x > 330) {
      // như Lam dặn: còn quân phản công nhắm vào bến thì tử thủ, kể cả khi chúng đang dừng chờ nhau ở xa
      const calm = !w.divs.some((d) => d.side === 1 && !d.dead && (Math.hypot(d.c.x - ben.x, d.c.z - ben.z) < 90 || (d.order.k === "attack" && d.order.prov === ben.id)));
      if (calm || w.t > 640) {
        go(d1, "muoi");
        go(d2, "muoi");
      } else {
        go(d1, "ben");
        go(d2, "ben");
      }
    }
  }
};
