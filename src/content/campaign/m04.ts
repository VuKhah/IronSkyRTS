import { addDivision } from "../../sim/spawn";
import type { Division } from "../../sim/types";
import type { World } from "../../sim/world";
import { HAI_CAY_CAU } from "../maps/hai-cay-cau";
import { drive, far, foeSide, type Mission, mine, only, pv } from "./kit";

const END = 1080;
const HOLD = 180;
/** Quân ta mà Warhound đang thấy quanh một cây cầu, cộng thêm tiếng ồn của Old Fox nếu có. */
const noise = new WeakMap<World, { side: string; until: number }>();
const crowd = (w: World, id: "bac" | "nam"): number => {
  const b = w.map.bridges.find((q) => q.id === id)!;
  const n = noise.get(w);
  return w.power(w.foes(1, b.x, b.z, 150, 25)) + (n && n.side === id && w.t < n.until ? 34 : 0);
};

export const M04: Mission = {
  id: "hai-cay-cau", n: 4, chapter: 1, title: "Hai cây cầu", month: "Tháng 9", season: "wet", pin: [450, 215],
  gist: "Muốn đẩy Karveth về bên kia sông thì phải có một cây cầu còn nguyên. Có hai cây, và Warhound chỉ có một đội dự bị.",
  brief: () => [
    ["Lam", "Hai cây cầu cách nhau bốn cây số. Warhound để một trung đoàn ở mỗi đầu cầu, còn sư đoàn xe tăng thì giữ ở giữa."],
    ["Pincer", "Nó sẽ chạy tới chỗ nào nó thấy ta đông hơn. Vậy cho nó thấy cái ta muốn."],
    ["Old Fox", "Tôi là Old Fox. Đánh thẳng thì dũng cảm. Đánh chỗ nó vừa bỏ đi thì sống lâu."],
    ["Sledgehammer", "Đi vòng làm gì. Nhưng thôi, cứ chỉ cầu, tôi qua."]
  ],
  tasks: [{ text: "Chiếm một trong hai đầu cầu và giữ ba phút, trước phút 18", main: true }, { text: "Không cây cầu nào sập", main: false }, { text: "Chiếm đầu cầu lúc trời tối", main: false }],
  force: "Sư đoàn 1 hỗn hợp (Sledgehammer), Sư đoàn 2 bộ binh (Bulwark), Sư đoàn 3 hỗn hợp (Pincer), Không đoàn 1 (Thunderclap)",
  hint: "Cho Sư đoàn 2 đứng ở Gò Bắc cho địch thấy, rồi ký kế nghi binh của Old Fox ở Cầu Bắc. Khi đoàn xe tăng địch chạy lên bắc, Sư đoàn 1 và 3 cùng đánh Đầu Cầu Nam. Chiếm được rồi thì tử thủ, giữ tên lửa phòng không của sư đoàn ở gần cầu.",
  unlock: ["Beachhead", "Broadside"],
  gift: "Tướng Beachhead và Đô đốc Broadside về dưới quyền. Từ màn sau ta xây được công trình, lập được sư đoàn, và có tàu.",
  setup: (c) => ({
    map: HAI_CAY_CAU, seed: c.seed, seasons: ["wet"], start: 6,
    fronts: [{ wave: "rain", from: 0, to: 360 }, { wave: "rain", from: 760, to: 860 }],
    rules: { points: false, hq: true, ports: false, raise: false, build: false, recon: true, income: true, fixBridges: false },
    sides: [{ money: 260, generals: c.generals, missiles: 0, helis: 2 }, foeSide({ scale: { supply: 0.3 }, brain: { name: "Warhound", temper: "bold", level: 0, mode: "quiet", mole: false } })],
    build(w, s) {
      only(w, { ability: ["repair", "surge"], recon: ["scan", "team", "sweep", "spy"] });
      addDivision(w, { side: 0, template: "mixed", name: "Sư đoàn 1", general: "Sledgehammer", x: 236, z: 292, prov: pv(w, "cho").id });
      addDivision(w, { side: 0, template: "infantry", name: "Sư đoàn 2", general: "Bulwark", x: 186, z: 270, prov: pv(w, "cho").id });
      addDivision(w, { side: 0, template: "mixed", name: "Sư đoàn 3", general: "Pincer", x: 140, z: 300, prov: pv(w, "cho").id });
      w.air.addWing({ side: 0, name: "Không đoàn 1", general: "Thunderclap", base: "bay", falcon: 4, valk: 3 });
      const g1 = addDivision(w, { side: 1, template: "infantry", name: "Trung đoàn 61", general: "Duty Officer", x: 462, z: 94, prov: pv(w, "bac").id, size: 0.5 });
      const g2 = addDivision(w, { side: 1, template: "infantry", name: "Trung đoàn 62", general: "Duty Officer", x: 464, z: 466, prov: pv(w, "nam").id, size: 0.5 });
      const du = addDivision(w, { side: 1, template: "armor", name: "Sư đoàn 6", general: "Sledgehammer", x: 596, z: 284, prov: pv(w, "da").id });
      for (const [d, id] of [[g1, "bac"], [g2, "nam"], [du, "da"]] as const) drive(w, d, "hold", id);
      const bom = w.air.addWing({ side: 1, name: "Phi đội Karveth", general: "Duty Officer", edge: { x: 870, z: 280 }, falcon: 0, valk: 2 });
      bom.hold = true;

      const cau = s.goal("cau", "Chiếm một đầu cầu và giữ ba phút", { until: END, hold: 0, need: HOLD });
      s.goal("nguyen", "Không cây cầu nào sập", { main: false });
      s.goal("dem", "Chiếm đầu cầu lúc trời tối", { main: false });
      const [B, N] = w.map.bridges;

      // ---------- đội dự bị chạy theo chỗ thấy đông ----------
      let at = "da";
      let movedAt = -99;
      s.every(6, () => {
        if (du.dead || s.v.taken) return;
        const b = crowd(w, "bac");
        const n = crowd(w, "nam");
        const to = Math.max(b, n) < 16 ? "da" : b > n * 1.35 ? "bac" : n > b * 1.35 ? "nam" : at;
        if (to === at || w.t - movedAt < 45) return;
        at = to;
        movedAt = w.t;
        drive(w, du, "hold", to);
        if (to !== "da" && w.recon.sights[0].has(du.id)) s.say("Lam", `Sư đoàn xe tăng địch đang chạy ${to === "bac" ? "lên bắc" : "xuống nam"}.`, { x: du.c.x, z: du.c.z });
      }, 20);

      // ---------- lời và biến cố ----------
      s.at(4, () => s.say("Lam", "Warhound nhìn ta qua mắt lính gác đầu cầu. Đứng ở Gò Bắc hay Gò Nam là chúng thấy."));
      s.at(60, () => s.say("Warhound", "Tôi có một cái búa và hai cái đinh. Ngài cứ chọn đinh."));
      s.at(180, () => s.ask({
        id: "ke", who: "Old Fox", title: "Kế nghi binh", time: 70,
        text: "Cho tôi một tiểu đội, mười cái loa và hai xe thả khói. Trong ba phút, Warhound sẽ nghe thấy cả một sư đoàn ở đầu cầu Tư lệnh chọn. Tốn 40 quân phí.",
        options: [{ text: "Làm ồn ở Cầu Bắc", about: "Đội dự bị địch bị kéo lên bắc. Ta đánh Cầu Nam." }, { text: "Làm ồn ở Cầu Nam", about: "Đội dự bị địch bị kéo xuống nam. Ta đánh Cầu Bắc." }, { text: "Không cần", about: "Giữ tiền, tự lo bằng quân thật." }]
      }));
      s.when(() => s.picked.ke !== undefined, () => {
        if (s.picked.ke > 1) return s.say("Old Fox", "Tùy Tư lệnh. Loa để đó, lúc nào cần thì gọi.");
        const side = s.picked.ke ? "nam" : "bac";
        w.sides[0].money = Math.max(0, w.sides[0].money - 40);
        noise.set(w, { side, until: w.t + 190 });
        const b = side === "bac" ? B : N;
        s.say("Old Fox", "Bật loa. Đừng ai cười to quá.", { x: b.x - 60, z: b.z });
        for (let i = 0; i < 12; i++) s.at(w.t + i * 14, () => w.putSmoke(b.x - 44 - (i % 3) * 9, b.z - 26 + (i % 4) * 17, 8));
      });
      s.at(361, () => s.say("Lam", "Mưa tạnh. Máy bay lên được, của cả hai bên."));
      s.at(900, () => {
        if (s.isOpen("cau")) s.say("Lam", "Còn ba phút là hết giờ. Phải có một đầu cầu trong tay ngay bây giờ.");
      });

      // ---------- chiếm, phản công, giữ ----------
      let help: Division | null = null;
      let first = "";
      const strikeAt: Record<string, number> = {};
      s.every(1, () => {
        const own = (["bac", "nam"] as const).filter((id) => pv(w, id).owner === 0 && (id === "bac" ? B : N).ok);
        if (!own.length) {
          if (cau.hold! > 0) s.say("Lam", "Mất đầu cầu rồi. Đồng hồ ba phút phải tính lại từ đầu.");
          cau.hold = 0;
        } else {
          if (++cau.hold! >= HOLD) return s.win("Đầu cầu đã đứng vững. Quân ta đang qua sông.");
          if (!first) {
            first = own[0];
            s.v.taken = 1;
            const P = pv(w, first);
            w.night ? s.done("dem") : s.fail("dem");
            s.say("Warhound", "Đúng cái đinh tôi không nhìn. Được. Giờ tôi mang búa tới.", { x: P.x, z: P.z });
            s.say("Lam", "Hắn dồn hết về đây. Giữ ba phút.", { x: P.x, z: P.z });
          }
          const id = own[0];
          if (!du.dead && !(du.order.k === "attack" && du.order.prov === pv(w, id).id)) drive(w, du, "attack", id);
          if (!help) {
            help = addDivision(w, { side: 1, template: "mixed", name: "Sư đoàn 8", general: "Duty Officer", x: 784, z: 282, prov: pv(w, "war").id, size: 0.6 });
            drive(w, help, "attack", id);
          }
          // một phút sau khi mất cầu thì chúng cho máy bay ra phá: đủ để người chơi đưa tiêm kích lên canh trời
          if (strikeAt[id] === undefined) {
            strikeAt[id] = w.t + 60;
            s.at(w.t + 22, () => s.say("Lam", "Có tiếng động cơ ở Trại Warhound. Chúng sẽ ném cầu. Cho tiêm kích lên canh trời đi.", { x: pv(w, id).x, z: pv(w, id).z }));
          }
          if (w.t > strikeAt[id]) {
            const b = id === "bac" ? B : N;
            strikeAt[id] = w.t + 110;
            if (!w.air.order(bom, { x: b.x, z: b.z, name: b.name, bridge: b.i }, true)) w.news(0, "ask", `Máy bay ném bom Karveth đang nhằm vào ${b.name}.`, 8, b.x, b.z);
          }
        }
        if (!B.ok || !N.ok) s.fail("nguyen");
        if (!B.ok && !N.ok) s.lose("Cả hai cây cầu đều sập. Không còn đường nào qua sông trước mùa đông.");
      });
      s.when(() => !B.ok || !N.ok, () => s.say("Lam", `${B.ok ? "Cầu Nam" : "Cầu Bắc"} sập rồi. Còn đúng một cây.`));
      s.at(END, () => {
        if (!s.outcome) s.lose("Hết giờ. Karveth đã kịp đào kín bờ đông.");
      });
      s.when(() => mine(w).length === 0, () => s.lose("Không còn sư đoàn nào ở bờ tây."), 2);
    }
  }),
  end: (o) => (o.win ? [["Lam", "Warhound chết trong xe chỉ huy. Ông ta đi trước sư đoàn của mình."], ["Ashgrave", "Tôi mất một người nóng nảy. Từ nay ngài sẽ gặp tôi."]] : [["Warhound", "Hai cái đinh, một cái búa. Tôi nói rồi mà."], ["Lam", "Hắn thấy ta trước khi ta đánh. Lần sau phải cho hắn thấy chỗ khác."]]),
  play(w, order) {
    if (w.tick % 20) return;
    const D = (n: number): Division | undefined => mine(w).find((d) => d.name === `Sư đoàn ${n}`);
    const q = w.script!.question;
    if (q?.id === "ke") order({ k: "pick", id: "ke", n: 0 });
    const hold = (d: Division | undefined, id: string): void => {
      const P = pv(w, id);
      if (d && d.order.prov !== P.id) order({ k: "hold", d: d.id, prov: P.id });
    };
    const go = (d: Division | undefined, id: string): void => {
      const P = pv(w, id);
      if (d && d.strength > 0.4) P.owner === 0 ? hold(d, id) : !(d.order.k === "attack" && d.order.prov === P.id) && order({ k: "attack", d: d.id, prov: P.id });
    };
    if (w.t < 200) hold(D(2), "gbac");
    const ok = w.map.bridges[1].ok ? "nam" : "bac";
    if (w.t > 215) {
      go(D(1), ok);
      go(D(3), ok);
    }
    if (pv(w, ok).owner === 0 && w.t > 260) hold(D(2), ok === "nam" ? "gnam" : "gbac");
    const K = w.air.wings[0];
    if (!K.cap && pv(w, ok).owner === 0) order({ k: "cap", wing: K.id, x: 450, z: ok === "nam" ? 460 : 100 });
    void far;
  }
};
