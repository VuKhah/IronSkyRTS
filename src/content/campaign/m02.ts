import { addDivision } from "../../sim/spawn";
import type { Division } from "../../sim/types";
import { TUYEN_DOC_DAO } from "../maps/tuyen-doc-dao";
import { drive, foeSide, type Mission, mine, only, pv, raidBridge, st } from "./kit";

const END = 600;

export const M02: Mission = {
  id: "tuyen-doc-dao", n: 2, chapter: 1, title: "Tuyến độc đạo", month: "Tháng 7", season: "wet", pin: [430, 300],
  gist: "Hai thị trấn bờ đông sông Trầm phải đứng tới phút thứ mười. Sau lưng họ chỉ có một đường ray.",
  brief: () => [
    ["Lam", "Mưa mười ngày rồi. Hai thị trấn Bắc Hà và Nam Lâm còn ở bờ đông. Mất cả hai thì Karveth ngồi rửa chân ở sông Trầm."],
    ["Quartermaster", "Tôi là Quartermaster. Mỗi viên đạn hai thị trấn ấy bắn ra đều đi qua Cầu Trầm. Cầu Gỗ phía nam chỉ chịu nổi xe tải."],
    ["Lam", "Địch không cần đánh sập hai sư đoàn. Chúng chỉ cần cắt cái cầu rồi chờ."],
    ["Quartermaster", "Trung đoàn 3 của tôi đang ở Bờ Đông. Ít người thôi. Tư lệnh muốn họ gác cầu hay ra mặt trận, chỉ được chọn một."]
  ],
  tasks: [{ text: "Bắc Hà và Nam Lâm còn là của ta ở phút 10", main: true }, { text: "Không sư đoàn nào bị hết đạn", main: false }, { text: "Cầu Trầm không sập lần nào", main: false }],
  force: "Sư đoàn 1 hỗn hợp (Sledgehammer) ở Bắc Hà, Sư đoàn 2 bộ binh (Bulwark) ở Nam Lâm, Trung đoàn 3 (Quartermaster) ở Bờ Đông",
  hint: "Đặc công luôn đi trong rừng sát bờ sông và tới lúc trời tối. Phút 3 đưa Trung đoàn 3 ra đầu Cầu Trầm, phút 5 đưa xuống Cầu Gỗ. Hai sư đoàn ở thị trấn thì cứ để tử thủ, đừng đem quân ra ngoài đánh.",
  unlock: ["Pincer"],
  gift: "Tướng Pincer về dưới quyền. Từ màn sau, Tư lệnh có máy bay quét và đội trinh sát.",
  setup: (c) => ({
    map: TUYEN_DOC_DAO, seed: c.seed, seasons: ["wet"], start: 4,
    fronts: [{ wave: "rain", from: 0, to: 250 }, { wave: "storm", from: 250, to: 345 }, { wave: "rain", from: 345, to: 900 }],
    rules: { points: false, hq: false, ports: false, raise: false, build: false, recon: false, income: true },
    sides: [{ money: 120, generals: c.generals, missiles: 0, helis: 2 }, foeSide({ scale: { supply: 0.15 }, brain: { name: "Warhound", temper: "bold", level: 0, mode: "quiet", mole: false } })],
    build(w, s) {
      only(w, { ability: ["repair"] });
      const bac = pv(w, "bac");
      const nam = pv(w, "nam");
      const d1 = addDivision(w, { side: 0, template: "mixed", name: "Sư đoàn 1", general: "Sledgehammer", x: 528, z: 158, prov: bac.id, strength: 0.9 });
      const d2 = addDivision(w, { side: 0, template: "infantry", name: "Sư đoàn 2", general: "Bulwark", x: 540, z: 392, prov: nam.id, strength: 0.95 });
      const d3 = addDivision(w, { side: 0, template: "infantry", name: "Trung đoàn 3", general: "Quartermaster", x: 402, z: 266, prov: pv(w, "dong").id, size: 0.5 });
      for (const id of ["tram-bac", "tram-nam"]) st(w, id).stock = [6, 6, 6, 6];
      const d11 = addDivision(w, { side: 1, template: "infantry", name: "Sư đoàn 11", general: "Grinder", x: 690, z: 112, prov: pv(w, "khoi").id, size: 0.7 });
      const d12 = addDivision(w, { side: 1, template: "mixed", name: "Sư đoàn 12", general: "Duty Officer", x: 690, z: 268, prov: pv(w, "bun").id, size: 0.8 });
      drive(w, d11, "hold", "khoi");
      drive(w, d12, "hold", "bun");
      const bom = w.air.addWing({ side: 1, name: "Phi đội Karveth", general: "Duty Officer", edge: { x: 800, z: 240 }, falcon: 0, valk: 2 });
      bom.hold = true;

      const giu = s.goal("giu", "Giữ Bắc Hà và Nam Lâm tới phút 10", { until: END, x: 536, z: 274 });
      s.goal("dan", "Không sư đoàn nào hết đạn", { main: false });
      s.goal("cau", "Cầu Trầm không sập", { main: false });
      const cau = w.map.bridges[0];
      const go = w.map.bridges[1];

      // ---------- lời và biến cố ----------
      s.at(3, () => s.say("Quartermaster", "Tàu ra tới Ga Bờ Đông rồi chia hai ngả. Bảng Hậu cần cho Tư lệnh biết chỗ nào đang nghẽn.", { x: 392, z: 250 }));
      s.at(68, () => w.air.order(bom, { x: 352, z: 254, name: "đường ray", spot: true }, true));
      s.when(() => w.supply.links.some((l) => l.cutUntil > w.t), () => {
        s.say("Quartermaster", "Chúng ném trúng ray. Thợ của tôi đang ra. Nếu gấp thì ký cho họ Dồn sức sửa, ở tab Chiêu thức.");
        s.hint("tab", { id: 4 });
        s.at(w.t + 14, () => s.hint("none"));
      });
      let probe: Division | null = null;
      s.at(105, () => {
        probe = addDivision(w, { side: 1, template: "infantry", name: "Trung đoàn 40", general: "Duty Officer", x: 760, z: 180, prov: pv(w, "khoi").id, size: 0.38 });
        drive(w, probe, "attack", "bac");
        s.say("Sledgehammer", "Có khách. Một trung đoàn thôi, chúng thử xem mình còn thức không.", { x: 600, z: 146 });
      });
      s.at(165, () => raidBridge(w, { name: "Đặc công 1", size: 1.5, x: 432, z: 14, bridge: "chinh", at: [312, 246] }));
      s.at(180, () => {
        s.say("Lam", "Người dân ở bìa rừng phía bắc nghe tiếng chân. Hướng Cầu Trầm, chừng một trung đội.", { x: 366, z: 150 });
        w.news(0, "ask", "Đặc công địch đang tới Cầu Trầm.", 7, 350, 170);
      });
      s.when(() => w.t > 230 && cau.ok && !w.divs.some((d) => d.name === "Đặc công 1" && !d.dead && d.menNow > 0), () => s.say("Lam", "Chúng tới cầu đúng lúc ta đổi gác. Tôi ghi lại, chưa hiểu vì sao."));
      let fell = false; // cầu chính đã sập: Karveth thấy ta đói đạn nên tung xe tăng sớm và đông hơn
      s.when(() => !cau.ok, () => {
        fell = true;
        s.fail("cau");
        s.say("Quartermaster", "Cầu Trầm gãy rồi. Còn một thằng địch quanh đó là thợ không làm được. Dọn chỗ cho họ.", { x: cau.x, z: cau.z });
        s.say("Lam", "Chúng tới cầu đúng lúc ta đổi gác. Tôi ghi lại, chưa hiểu vì sao.");
      });
      s.at(262, () => s.say("Lam", "Giông tới. Pháo của chúng dồn về phía trước. Đây mới là đợt thật."));
      s.at(270, () => {
        drive(w, d11, "attack", "bac");
        drive(w, d12, "attack", "nam");
        w.news(0, "ask", "Hai sư đoàn Karveth cùng tấn công.", 8, 620, 270);
      });
      s.at(300, () => raidBridge(w, { name: "Đặc công 2", x: 462, z: 514, bridge: "go", at: [318, 426] }));
      s.at(318, () => {
        s.say("Lam", "Lại tiếng chân, lần này ở phía nam. Chúng muốn Cầu Gỗ.", { x: 372, z: 470 });
        w.news(0, "ask", "Đặc công địch đang tới Cầu Gỗ.", 7, 372, 470);
      });
      s.when(() => !go.ok, () => s.say("Quartermaster", "Cầu Gỗ cháy. Từ giờ chỉ còn trông vào ray."));
      s.at(400, () => w.air.order(bom, { x: 420, z: 252, name: "đường ray", spot: true }, true));
      s.when(() => w.t >= (fell ? 400 : 455), () => {
        s.say("Warhound", fell ? "Cầu của các anh gãy rồi. Tôi không cần chờ đủ mười phút nữa." : "Tôi cho các anh mười phút. Các anh dùng hết bảy phút rưỡi rồi.");
        const weak = d1.strength * (bac.owner === 0 ? 1 : 0.4) <= d2.strength * (nam.owner === 0 ? 1 : 0.4) ? "bac" : "nam";
        const d14 = addDivision(w, { side: 1, template: "armor", name: "Sư đoàn 14", general: "Duty Officer", x: 786, z: 268, prov: pv(w, "do").id, size: fell ? 1 : 0.45 });
        drive(w, d14, "attack", weak);
        w.news(0, "ask", `Xe tăng Karveth đang tiến về ${pv(w, weak).name}.`, 8, 740, 268);
      });
      s.when(() => mine(w).some((d) => d.sup.ammo < 1.6), () => s.say("Quartermaster", "Có đơn vị sắp hết đạn. Tôi đang đẩy xe tải lên trước, nhưng cầu phải còn."));

      // ---------- được mất ----------
      const lost: Record<string, number> = { bac: 0, nam: 0 };
      s.every(1, () => {
        if (mine(w).some((d) => d.sup.ammo <= 0)) s.fail("dan");
        for (const id of ["bac", "nam"]) {
          const P = pv(w, id);
          if (P.owner === 0) lost[id] = 0;
          else if (++lost[id] === 1) s.say("Lam", `Mất ${P.name}. Có hai phút để lấy lại, sau đó chúng bám chắc.`, { x: P.x, z: P.z });
          if (lost[id] >= 120) s.lose(`${P.name} mất quá hai phút. Karveth đã bám chắc bờ đông.`);
        }
        if (bac.owner !== 0 && nam.owner !== 0) s.lose("Mất cả hai thị trấn. Bờ đông sông Trầm không còn ai của ta.");
        giu.need = lost.bac || lost.nam ? 120 : undefined;
        giu.hold = lost.bac || lost.nam ? 120 - Math.max(lost.bac, lost.nam) : undefined;
        if (w.t >= END && bac.owner === 0 && nam.owner === 0) s.win("Mười phút đã qua. Bắc Hà và Nam Lâm vẫn đứng.");
      });
      s.when(() => d3.dead, () => s.say("Lam", "Trung đoàn 3 không còn trả lời."));
    }
  }),
  end: (o) => (o.win ? [["Quartermaster", "Lính nhớ người cho họ ăn lâu hơn người cho họ huy chương."], ["Lam", "Hai lần đặc công tới cầu đều trúng giờ đổi gác. Một lần thì tôi cho là may."]] : [["Lam", "Ta thua vì đói chứ không vì yếu. Tờ này tôi sẽ để trên cùng."]]),
  play(w, order) {
    if (w.tick % 30) return;
    const d3 = w.divs.find((d) => d.name === "Trung đoàn 3" && !d.dead);
    const point = (d: Division, x: number, z: number): void => {
      if (Math.abs(d.order.x - x) + Math.abs(d.order.z - z) > 4) order({ k: "point", d: d.id, x, z });
    };
    if (d3) {
      if (w.t > 178 && w.t < 292) point(d3, 330, 226);
      else if (w.t >= 292 && w.t < 420) point(d3, 336, 436);
      else if (w.t >= 420) {
        const P = pv(w, "nam").owner !== 0 ? pv(w, "nam") : pv(w, "bac").owner !== 0 ? pv(w, "bac") : mine(w)[0].strength < (mine(w)[1]?.strength ?? 0) ? pv(w, "bac") : pv(w, "nam");
        if (d3.order.prov !== P.id) order(P.owner === 0 ? { k: "hold", d: d3.id, prov: P.id } : { k: "attack", d: d3.id, prov: P.id });
      }
    }
    for (const [i, id] of [[0, "bac"], [1, "nam"]] as const) {
      const d = mine(w).find((q) => q.name === `Sư đoàn ${i + 1}`);
      const P = pv(w, id);
      if (d && P.owner !== 0 && !(d.order.k === "attack" && d.order.prov === P.id)) order({ k: "attack", d: d.id, prov: P.id });
    }
    const S = w.supply;
    const cut = S.links.find((l) => !S.linkOk(l) && w.structs[l.a].side === 0);
    if (cut && !w.abilities.why(0, "repair")) {
      const b = cut.bridges.find((q) => !w.map.bridges[q.b].ok);
      const p = b ? w.map.bridges[b.b] : cut.way.at(cut.cutS);
      order({ k: "ability", id: "repair", x: p.x, z: p.z });
    }
  }
};
