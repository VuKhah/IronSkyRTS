import { addDivision } from "../../sim/spawn";
import type { Division } from "../../sim/types";
import type { StructKind } from "../../sim/mapdef";
import { whyNotBuild } from "../../sim/orders";
import { THANH_VONG } from "../maps/thanh-vong";
import { FLAK } from "../weapons";
import { far } from "../words";
import { foeSide, type Mission, mine, only, pv, st } from "./kit";

const END = 600;
const NOI = ["dien", "ga", "vien", "dai", "dau"];
/** Mỗi đợt: lúc nào, từ hướng nào, bao nhiêu máy bay, nhằm vào đâu. Đợt mồi chỉ có tiêm kích. */
const WAVES: { t: number; from: string; x: number; z: number; falcon: number; valk: number; aim: string[] }[] = [
  { t: 62, from: "bắc", x: 250, z: -420, falcon: 2, valk: 3, aim: ["dien"] },
  { t: 160, from: "đông", x: 1200, z: 200, falcon: 5, valk: 0, aim: [] },
  { t: 184, from: "tây nam", x: 160, z: 960, falcon: 1, valk: 5, aim: ["ga", "vien"] },
  { t: 290, from: "đông nam", x: 1200, z: 560, falcon: 3, valk: 4, aim: ["dau"] },
  { t: 395, from: "đông bắc", x: 800, z: -400, falcon: 2, valk: 4, aim: ["dai", "ga"] },
  { t: 408, from: "tây", x: -420, z: 420, falcon: 1, valk: 3, aim: ["vien"] }
];

export const M06: Mission = {
  id: "luoi-lua", n: 6, chapter: 2, title: "Lưới lửa", month: "Tháng 11", season: "cool", pin: [400, 420],
  gist: "Trời quang ba đêm liền. Ashgrave làm lại Đêm Sắt, lần này nhằm cả Thành Vọng.",
  brief: () => [
    ["Lam", "Dự báo nói trời quang ba đêm. Người ta thường mừng vì chuyện đó."],
    ["Canopy", "Tôi là Canopy, phòng không. Thành phố có năm nơi không được mất: điện, ga, bệnh viện, đài, kho dầu. Tôi che được hai. Khéo thì ba."],
    ["Kestrel", "Kestrel, tiêm kích. Phi công của tôi bay được hai lượt thì máy bay đói. Đừng tung hết ở lượt đầu."],
    ["Lam", "Chúng sẽ có đợt giả. Nếu một đợt chỉ toàn tiêm kích thì chúng muốn ta nhìn sang đó."]
  ],
  tasks: [{ text: "Đứng vững 10 phút, còn ít nhất ba trong năm nơi", main: true }, { text: "Còn đủ cả năm nơi", main: false }, { text: "Bệnh viện không trúng quả nào", main: false }],
  force: "Sư đoàn Thủ Đô bộ binh (Bulwark), Không đoàn 2 toàn tiêm kích (Kestrel), hai trận địa tên lửa, hai trận địa pháo phòng không, 420 quân phí để xây thêm",
  hint: "Hai phút đầu xây ngay một trận địa tên lửa giữa Bệnh viện và Ga trung tâm, một ở Đồi Phát Thanh, rồi thêm pháo phòng không cạnh Bệnh viện. Để tiêm kích canh trời giữa thành phố, đừng đuổi theo đợt chỉ có tiêm kích. Đưa một biệt đội tới Kho dầu trước phút 5.",
  unlock: ["Fathom"],
  gift: "Đô đốc Fathom về dưới quyền, mang theo tàu ngầm.",
  setup: (c) => ({
    map: THANH_VONG, seed: c.seed, seasons: ["cool"], start: 34, fronts: [], sea: true,
    rules: { points: false, hq: false, ports: false, raise: false, build: true, recon: false, income: true },
    sides: [{ money: 420, generals: c.generals, missiles: 0, helis: 1 }, foeSide({ money: 0, brain: { name: "Ashgrave", temper: "steady", level: 0, mode: "quiet", mole: false } })],
    build(w, s) {
      only(w, { ability: ["repair"], recon: [], build: ["flak", "sam", "radar", "decoy"] });
      addDivision(w, { side: 0, template: "infantry", name: "Sư đoàn Thủ Đô", general: "Bulwark", x: 360, z: 290, prov: pv(w, "tay").id });
      const K = w.air.addWing({ side: 0, name: "Không đoàn 2", general: "Kestrel", base: "bay", falcon: 6, valk: 0, reserve: [3, 0] });
      void K;
      for (const id of NOI) w.marked.add(st(w, id).i);
      const alive = (id: string): boolean => st(w, id).hp > 0 && !st(w, id).gone && st(w, id).side === 0;
      const gNoi = s.goal("noi", "Giữ ít nhất ba trong năm nơi", { n: 5, of: 5, until: END });
      s.goal("nam", "Còn đủ cả năm nơi", { main: false });
      s.goal("vien", "Bệnh viện không trúng quả nào", { main: false, x: 236, z: 420 });

      s.at(3, () => s.say("Canopy", `Chúng tới sau một phút nữa. Bấm mục Xây: tên lửa phòng không với xa ${far(FLAK.sam.sam).replace("km", "cây số")}, pháo thì gần hơn nhưng rẻ.`));
      s.at(9, () => s.hint("tab", { id: 5 }));
      s.at(45, () => s.hint("none"));
      s.at(30, () => s.say("Ashgrave", "Tư lệnh. Tôi đã hứa với dân tôi là chiến tranh này sẽ ngắn. Xin ngài giúp tôi giữ lời."));

      // ---------- các đợt ----------
      for (const [i, v] of WAVES.entries()) {
        s.at(v.t - 16, () => s.say("Canopy", v.valk ? `Ra đa thấy một tốp từ phía ${v.from}. Có máy bay ném bom.` : `Một tốp từ phía ${v.from}, đông, bay cao và chậm. Lạ thật.`, { x: Math.max(20, Math.min(780, v.x)), z: Math.max(20, Math.min(540, v.z)) }));
        s.at(v.t, () => {
          const k = w.air.addWing({ side: 1, name: `Phi đội ${i + 1}`, general: "Duty Officer", edge: { x: v.x, z: v.z }, falcon: v.falcon, valk: v.valk, reserve: [0, 0] });
          k.hold = true;
          if (!v.valk) return void w.air.patrol(k, 620, 230, 70);
          const go = (): void => {
            const id = v.aim.find(alive) ?? NOI.find((n) => n !== "vien" && alive(n));
            if (!id) return;
            const q = st(w, id);
            w.air.order(k, { x: q.x, z: q.z, struct: q.i, name: q.name }, true);
          };
          go();
          s.at(w.t + 3, () => !k.strike && go());
        });
      }
      s.at(206, () => s.say("Lam", "Tốp phía đông không có bom. Đó là mồi."));
      s.at(300, () => {
        w.navy!.landing.jump({ side: 1, name: "Trung đoàn dù Karveth", general: "Pincer", template: "para", size: 0.5, x: 640, z: 442, from: { x: 890, z: 520 }, attack: pv(w, "kho").id });
        s.say("Bulwark", "Dù! Chúng nhảy xuống gần Kho dầu. Cho tôi một mũi tên tới đó.", { x: 620, z: 430 });
      });
      // lính dù vào được kho thì đốt kho
      s.when(() => alive("dau") && w.units.filter((u) => u.side === 1 && u.up && Math.hypot(u.x - 596, u.z - 412) < 16).length >= 4, () => {
        const q = st(w, "dau");
        q.hp = Math.min(q.hp, 1);
        for (let i = 0; i < 4; i++) w.ev.push({ k: "boom", x: q.x + i * 4 - 6, z: q.z + (i % 2) * 6 - 3, n: 3, kind: "bomb" });
        w.blast?.(q.x, q.z, 9, 90, 90, w.units.find((u) => u.side === 1 && u.up)!, 1);
      }, 6);
      // để chúng đóng luôn ở khu kho thì tới lượt nhà ga
      s.when(() => alive("ga") && pv(w, "kho").owner === 1 && w.units.some((u) => u.side === 1 && u.up && u.alt < 1), () => {
        const q = st(w, "ga");
        s.say("Bulwark", "Toán dù đã men theo đường ray vào Ga. Chúng đặt thuốc nổ rồi.", { x: q.x, z: q.z });
        s.at(w.t + 25, () => {
          if (pv(w, "kho").owner !== 1) return s.say("Bulwark", "Khu kho lại là của ta. Gỡ được thuốc nổ ở Ga rồi.", { x: q.x, z: q.z });
          q.hp = Math.min(q.hp, 1);
          for (let i = 0; i < 4; i++) w.ev.push({ k: "boom", x: q.x + i * 4 - 6, z: q.z + (i % 2) * 6 - 3, n: 3, kind: "bomb" });
          w.blast?.(q.x, q.z, 9, 90, 90, w.units.find((u) => u.side === 1 && u.up)!, 1);
        });
      }, 40);
      s.at(480, () => s.say("Ashgrave", "Phi công của tôi đã mệt. Tên lửa thì không biết mệt."));
      s.at(500, () => {
        const L = NOI.filter((id) => id !== "vien" && alive(id));
        s.say("Canopy", "Tên lửa hành trình, bay sát đất, từ phía bắc! Chỉ pháo và tiêm kích đuổi kịp. Pháo, xoay hết ra!", { x: 400, z: 20 });
        L.slice(0, 4).forEach((id, i) => {
          const q = st(w, id);
          s.at(w.t + i * 7, () => w.air.volley(1, { x: 300 + i * 90, y: 20, z: 6 }, { x: q.x, z: q.z, struct: q.i }, 6));
        });
      });

      const known: Record<string, boolean> = {};
      s.every(1, () => {
        const n = NOI.filter(alive).length;
        gNoi.n = n;
        for (const id of NOI)
          if (!alive(id) && !known[id]) {
            known[id] = true;
            s.fail("nam");
            s.say("Lam", id === "vien" ? "Bệnh viện trúng bom. Tôi không có số liệu nào để đọc lúc này." : `Mất ${st(w, id).name}.${n > 2 ? ` Còn ${n} nơi.` : ""}`, { x: st(w, id).x, z: st(w, id).z });
          }
        if (st(w, "vien").hp < st(w, "vien").hp0 - 1) s.fail("vien");
        if (n < 3) s.lose("Mất nơi thứ ba. Thành phố không còn điện, không còn tiếng, không còn đường ra.");
      });
      s.at(END, () => {
        if (s.outcome || NOI.filter(alive).length < 3) return;
        s.done("noi");
        s.done("nam");
        s.done("vien");
        s.win("Trời sáng. Thành Vọng còn đứng.");
      });
    }
  }),
  end: (o) => (o.win ? [["Lam", "Sáng nay trẻ con nhặt mảnh đạn phòng không dưới phố. Chúng gọi đó là vảy trời."], ["Canopy", "Hôm nay bầu trời là của mình. Bằng sắt, nhưng của mình."]] : [["Ashgrave", "Đáng lẽ chuyện này xong từ tháng năm. Tôi xin lỗi vì đã để ngài phải chờ."], ["Canopy", "Tôi che được hai nơi. Tôi nói từ đầu rồi. Phải chọn hai nơi nào."]]),
  play(w, order) {
    if (w.tick % 20) return;
    const plan: [StructKind, number, number][] = [["sam", 270, 380], ["sam", 530, 200], ["flak", 262, 396], ["flak", 480, 356], ["flak", 540, 186], ["flak", 610, 386], ["sam", 590, 370], ["flak", 226, 396]];
    const n = w.structs.filter((q) => q.side === 0 && !NOI.includes(q.sid) && !["hq", "bay", "rada", "sam1", "sam2", "flak1", "flak2", "tram"].includes(q.sid)).length;
    if (plan[n] && w.t > 2) {
      const [kind, x, z] = plan[n];
      // chỗ định đặt vướng nhà thì nhích dần ra
      for (let k = 0; k < 40; k++) {
        const a = k * 2.4;
        const q = { x: Math.round(x + Math.cos(a) * k), z: Math.round(z + Math.sin(a) * k) };
        if (whyNotBuild(w, 0, kind, q.x, q.z)) continue;
        order({ k: "build", kind, ...q });
        break;
      }
    }
    const K = w.air.wings[0];
    if (w.t > 40 && !K.cap) order({ k: "cap", wing: 0, x: 400, z: 270 });
    if (w.t > 66 && NOI.some((id) => st(w, id).hp < st(w, id).hp0 * 0.6 && st(w, id).hp > 0)) {
      const q = st(w, NOI.find((id) => st(w, id).hp < st(w, id).hp0 * 0.6 && st(w, id).hp > 0)!);
      if (!w.abilities.why(0, "repair")) order({ k: "ability", id: "repair", x: q.x, z: q.z });
    }
    const d: Division | undefined = mine(w)[0];
    const kho = pv(w, "kho").id;
    if (d && w.t > 230 && d.order.prov !== kho) order({ k: "hold", d: d.id, prov: kho });
  }
};
