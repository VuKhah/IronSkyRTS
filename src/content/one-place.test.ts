/**
 * CANH GÁC: mọi con số để chỉnh cân bằng nằm trong src/content/ (mục lục: README.md cùng thư mục).
 * Hỏng ở đây nghĩa là có số vừa bị viết thẳng vào code trận đánh hay vào câu chữ. Cách sửa: đặt số vào file cùng nhóm, rồi gọi bằng tên.
 */
import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

interface Line {
  at: string;
  text: string;
}
function read(dir: string): Line[] {
  const out: Line[] = [];
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".ts") || f.endsWith(".test.ts")) continue;
    readFileSync(`${dir}/${f}`, "utf8").split(/\r?\n/).forEach((text, i) => {
      if (!/^\s*(\/\/|\/?\*)/.test(text)) out.push({ at: `${dir}/${f}:${i + 1}`, text });
    });
  }
  return out;
}
const SIM = read("src/sim");
const TEXT = [...SIM, ...read("src/ui"), ...read("src/app")];
const show = (L: Line[]): string[] => L.map((l) => `${l.at}  ${l.text.trim().slice(0, 150)}`);

/** Hằng số được phép đứng ở src/sim/: hình học, lưới, mã số, nhịp máy, cách tướng nghĩ. Không phải thứ để cân bằng. */
const STAY = new Set([
  "PI", "TAU", "HALF_PI", "DT", "HASH", "CELL", "COARSE", "WATER_Y", "RAMP_SLOPE", "STRIP_HALF", "ABOARD", "STRUCT_KEY", "SHIP_KEY", "DIRS", "STEP", "STEPS", "HULL2", "HULL3", "HALF_W", "HALF_L",
  "HOME_PAD", "RUN_IN", "RUN_MIN", "FAR", "FORM_UP", "BRIDGE_PAD", "GUN_WAIT"
]);

it("không có bảng số mới ở đầu file trong src/sim", () => {
  const bad = SIM.filter((l) => {
    const m = /^(?:export )?const (\w+)(?:\s*:[^=]+)?\s*=\s*(.*)$/.exec(l.text);
    return !!m && !m[2].includes("=>") && /(^|[\s:[(*/-])-?\d*\.?\d+\s*([,;\]}*/]|$)/.test(m[2]) && !STAY.has(m[1]);
  });
  expect(show(bad)).toEqual([]);
});

it("sát thương, nhịp bắn, tiền, máu, tinh thần, danh tiếng không viết số thẳng vào code", () => {
  // 0, 1, 2 là cờ kiểu nổ; 60 đổi phút ra giây; 999 và 9999 là "chắc chắn chết"
  const plain = (s: string): string[] => (s.replace(/"[^"]*"/g, "").match(/(?<![\w.$\]])\d+(?:\.\d+)?(?![\w.])/g) ?? []).filter((n) => !["0", "1", "2", "60", "999", "9999"].includes(n));
  const bad = SIM.filter((l) => {
    const call = /\b(?:explode|hurtMan|hurtVehicle|hurtStruct|hurtBridge|strafe)\((.*)/.exec(l.text);
    const gain = /\b(?:money|spent|morale|rep)\s*[+-]=\s*(.*)/.exec(l.text) ?? /\bhp\s*-=\s*(.*)/.exec(l.text) ?? /\b(?:reload|stun)\s*=(?!=)\s*(.*)/.exec(l.text);
    return !/function /.test(l.text) && ((call && plain(call[1]).length > 0) || (gain && plain(gain[1].split(";")[0]).length > 0));
  });
  expect(show(bad)).toEqual([]);
});

it("xác suất, tốc độ quay và tăng tốc không viết số thẳng vào code", () => {
  // Bỏ qua: sinh bản đồ, cách hạm trưởng nghĩ, cảm giác bay lượn; 0.5 là tung đồng xu chọn trái hay phải; dòng chỉ phát hình ảnh cũng không tính
  const bad = SIM.filter((l) => {
    const odds = /next\(\) < \(?(?:[^)]*\? )?0?\.(?!5\b)\d+/.test(l.text) && !/sim\/(terrain|admiral)\.ts/.test(l.at) && !/ev\.push|sink/.test(l.text);
    const turn = /-\d+(?:\.\d+)? \* DT, \d/.test(l.text) && !/sim\/(air|helis)\.ts/.test(l.at);
    return odds || turn;
  });
  expect(show(bad)).toEqual([]);
});

it("câu chữ trong game không chép tay con số của luật", () => {
  const bad = TEXT.filter((l) => (l.text.match(/"[^"]*"|`[^`]*`/g) ?? []).some((s) => /(?<![\w$#{.])\d+(?:,\d+)? ?(?:giây|phút|quân phí|%(?= )|km\b|tiểu đoàn|biệt đội)/.test(s)));
  expect(show(bad)).toEqual([]);
});
