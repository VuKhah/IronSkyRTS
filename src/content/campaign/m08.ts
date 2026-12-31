import { THANH_MUOI } from "../maps/thanh-muoi";
import { foeSide, type Mission, only, st } from "./kit";

const END = 600;
const CUA = { x: 840, z: 338 };
const R = 115;
const HOLD = 60;

export const M08: Mission = {
  id: "thuy-chien", n: 8, chapter: 2, title: "Thủy chiến", month: "Tháng 1", season: "bitter", pin: [800, 450],
  gist: "Bão tuyết, không máy bay nào cất cánh. Hạm đội Sorenna ra khỏi Thành Muối. Chỉ còn tàu với tàu.",
  brief: () => [
    ["Lam", "Bão cấp chín. Sân bay đóng cửa từ Thành Vọng tới Karveth. Tôi chưa bao giờ thấy bầu trời yên thế này."],
    ["Whiteout", "Tôi là Whiteout. Trong bão, người ta thấy nhau ở nửa cây số thay vì hai. Ai quen rét thì thắng."],
    ["Broadside", "Tidewall sẽ ra. Ông ta không để cảng nhà bị khóa mà ngồi trong bờ. Chúng tôi biết nhau từ thời còn tập trận chung."],
    ["Fathom", "Hai bên cửa biển có tàu ngầm. Tôi cá cây tẩu của tôi."]
  ],
  tasks: [{ text: "Làm chủ vùng nước Cửa Muối trong 60 giây, trước phút 10", main: true }, { text: "Kỳ hạm của Tidewall còn nổi: đuổi đi, đừng đánh chìm", main: false }, { text: "Không mất Thiết giáp hạm Hải Âu", main: false }],
  force: "Hạm đội 1 (Broadside): một Thiết giáp hạm, hai pháo hạm, một khu trục, một Phòng không hạm. Hạm đội 2 (Fathom): hai tàu tên lửa, một khu trục, một tàu ngầm",
  hint: "Đừng chia đôi. Cho cả hai hạm đội cùng đánh từ phía tây, ngoài tầm pháo bờ, để Tidewall ra tới ta. Khi ông ta mất nửa số tàu thì kỳ hạm sẽ rút, để ông ta đi. Rồi bắn sập hai trận địa pháo bờ mới vào Cửa Muối.",
  unlock: ["Alley Cat"],
  gift: "Tướng Alley Cat về dưới quyền, người đánh trong phố mà không làm vỡ phố.",
  setup: (c) => ({
    map: THANH_MUOI, seed: c.seed, seasons: ["bitter"], start: 4, sea: true,
    fronts: [{ wave: "blizzard", from: 0, to: 900 }],
    rules: { points: false, hq: false, ports: false, raise: false, build: false, recon: false, income: false },
    sides: [{ money: 100, generals: c.generals, missiles: 0, helis: 0 }, foeSide({ money: 0, brain: { name: "Tidewall", temper: "steady", level: 0, mode: "quiet", mole: false } })],
    build(w, s) {
      const N = w.navy!;
      only(w, { ability: [], recon: [] });
      const h1 = N.addFleet({ side: 0, name: "Hạm đội 1", general: "Broadside", ships: ["battleship", "gunship", "gunship", "frigate", "aaship"], x: 230, z: 300, names: ["Hải Âu"] });
      N.addFleet({ side: 0, name: "Hạm đội 2", general: "Fathom", ships: ["missile", "missile", "frigate", "sub"], x: 210, z: 440 });
      const big = N.ships[h1.ships[0]];
      const van = N.addFleet({ side: 1, nation: 2, name: "Hạm đội Thành Muối", general: "Broadside", ships: ["battleship", "gunship", "frigate", "missile", "aaship"], x: 850, z: 340, names: ["Thủy Triều"] });
      const flank = N.addFleet({ side: 1, nation: 2, name: "Hải đội Cổng Nam", general: "Duty Officer", ships: ["gunship", "frigate"], x: 860, z: 470 });
      for (const [x, z] of [[700, 230], [690, 480]]) N.addFleet({ side: 1, nation: 2, name: "Tàu ngầm Sorenna", general: "Fathom", ships: ["sub"], x, z, brave: true });
      const flag = N.ships[van.ships[0]];
      const crew = [...van.ships, ...flank.ships].map((i) => N.ships[i]);
      for (const id of ["phao1", "phao2"]) st(w, id).seen[0] = 0;

      const cua = s.goal("cua", "Làm chủ Cửa Muối trong 60 giây", { until: END, hold: 0, need: HOLD, x: CUA.x, z: CUA.z });
      s.goal("ky", "Kỳ hạm Thủy Triều của Tidewall còn nổi", { main: false });
      s.goal("au", "Không mất Thiết giáp hạm Hải Âu", { main: false });

      s.at(4, () => s.say("Lam", "Làm chủ nghĩa là quanh Cửa Muối có tàu nổi của ta và không còn tàu nổi nào của địch."));
      s.at(16, () => s.say("Broadside", "Pháo bờ hai bên cửa với xa một cây chín. Đánh nhau ngoài tầm đó thì công bằng hơn.", { x: 960, z: 340 }));
      s.at(34, () => s.say("Tidewall", "Broadside. Tàu ông vẫn sơn màu cũ. Tôi mừng vì nhìn thấy nó, và tiếc vì nhìn thấy nó ở đây."));
      s.at(60, () => {
        N.order(1, { f: van.id, act: "attack", x: 620, z: 340 });
        N.order(1, { f: flank.id, act: "attack", x: 640, z: 440 });
        s.say("Fathom", "Chân vịt lớn, nhiều chiếc, từ phía đông. Ông ta ra rồi.", { x: 800, z: 340 });
      });
      let away = false;
      const leave = (): void => {
        if (away || flag.hp <= 0) return;
        away = true;
        van.brave = true;
        N.order(1, { f: van.id, act: "go", x: 940, z: 24 });
        s.say("Tidewall", "Đủ rồi. Thủy Triều quay mũi. Ai còn chạy được thì theo tôi.", { x: flag.x, z: flag.z });
        s.say("Lam", "Kỳ hạm của ông ta đang rút lên bắc. Ta để ông ta đi được. Tùy Tư lệnh.", { x: flag.x, z: flag.z });
      };
      s.every(1, () => {
        const left = crew.filter((q) => q.hp > 0);
        if (left.length <= 4 || flag.hp < flag.hp0 * 0.62) leave();
        if (away) for (const i of van.ships) {
          const q = N.ships[i];
          if (q.hp > 0 && q.z < 70) N.remove(q);
        }
        if (flag.sunkAt >= 0) s.fail("ky");
        if (big.sunkAt >= 0) s.fail("au");
        if (s.isOpen("cua")) {
          const own = N.control(CUA, R);
          if (own === 0) {
            if (cua.hold === 0) s.say("Lam", "Cửa Muối là của ta. Giữ thêm một phút.", CUA);
            cua.hold = (cua.hold ?? 0) + 1;
            if (cua.hold >= HOLD) {
              s.done("cua");
              s.done("au");
              s.ask({
                id: "vot", who: "Broadside", title: "Cờ xin vớt người", time: 60, otherwise: 1,
                text: "Tidewall kéo cờ trắng ở cột sau. Ông ta xin cho xuồng ra vớt người dưới nước, cả người của họ lẫn của ta. Nước hai độ. Người ta sống được chừng mười phút.",
                options: [{ text: "Cho vớt", about: "Ngừng bắn nửa giờ. Sorenna sẽ nhớ." }, { text: "Không cho", about: "Giữ cửa biển, không để tàu nào của họ tới gần." }]
              });
            }
          } else cua.hold = Math.max(0, (cua.hold ?? 0) - (own === 1 ? 60 : 2));
        }
        const float = N.ships.some((q) => q.side === 0 && q.hp > 0 && !q.H.dives);
        if (!float) s.lose("Không còn tàu nổi nào của ta trên Biển Thiếc.");
      });
      s.when(() => s.picked.vot !== undefined, () => {
        s.memory.vot = s.picked.vot === 0 ? 1 : 0;
        if (flag.sunkAt < 0) s.done("ky");
        s.win(s.picked.vot === 0 ? "Hai bên tắt máy. Xuồng cứu sinh ra tới tận khuya." : "Cửa Muối đã khóa. Không ai nói gì trên tần số chung.");
      });
      s.at(420, () => s.isOpen("cua") && s.say("Whiteout", "Bão chưa tan đâu. Còn ba phút. Vào đi."));
      s.at(END, () => {
        if (s.isOpen("cua")) s.lose("Hết giờ. Bão tan, và máy bay Karveth cất cánh.");
      });
    }
  }),
  end: (o) => (o.win ? (o.memory.vot ? [["Lam", "Ba trăm mười hai người được kéo lên. Người ta không đếm riêng bên nào."], ["Tidewall", "Broadside, nói với Tư lệnh của ông: tôi nợ một lần."]] : [["Lam", "Sáng nay biển yên. Không ai hỏi gì về đêm qua."], ["Broadside", "Tôi biết tên nhiều người trong số họ. Thôi. Tùy Tư lệnh."]]) : [["Tidewall", "Tàu ông sơn đẹp, Broadside. Đáng lẽ nên để nó trong cảng."], ["Lam", "Ta vào từng nhóm một. Ông ta thì ra cả đội."]]),
  play(w, order) {
    if (w.tick % 20) return;
    const N = w.navy!;
    if (w.script!.question?.id === "vot") order({ k: "pick", id: "vot", n: 0 });
    const [a, b] = N.fleets;
    const step = w.t < 210 ? { x: 560, z: 330 } : { x: CUA.x - 20, z: CUA.z };
    const gun = w.structs.find((q) => q.kind === "coast" && q.hp > 0 && q.ok);
    for (const [f, dz] of [[a, -22], [b, 40]] as const) {
      if (f.dead) continue;
      const near = gun && w.t > 230 && Math.hypot(f.c.x - gun.x, f.c.z - gun.z) < 200 && N.control(CUA, 200) !== 1 && N.control(f.c, 200) === 0;
      const act = near ? "fire" : "attack";
      const x = near ? gun.x : step.x;
      const z = near ? gun.z : step.z + dz;
      if (f.order.act !== act || Math.hypot(f.order.x - x, f.order.z - z) > 60) order({ k: "fleet", f: f.id, act, x, z });
    }
  }
};
