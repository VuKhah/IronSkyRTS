/**
 * MẪU SƯ ĐOÀN: mỗi mẫu 10 ô tiểu đoàn. a, b là hai mũi đánh; tướng giao cho mỗi mũi một vai (ghìm, vòng, dự bị...).
 * "ifv" là tiểu đoàn cơ giới: ba xe và mười hai lính ngồi trong xe, tới gần địch thì xuống đi bộ sau xe.
 */
import type { UnitKind } from "./units";

export interface DivisionTemplate {
  id: string;
  name: string;
  about: string;
  a: UnitKind[];
  b: UnitKind[];
  inf: number;
  arty: number;
  rocket: number;
  aa: number;
  heli: number;
  /** lính đi bằng xe tải khi hành quân xa */
  cost: number;
  para?: boolean;
  /** chỉ kịch bản dùng, không lập được */
  script?: boolean;
}

export const DIVISIONS: Record<string, DivisionTemplate> = {
  mixed: { id: "mixed", name: "Hỗn hợp", about: "Việc gì cũng làm được.", a: ["tank", "ifv"], b: ["tank", "ifv"], inf: 1, arty: 1, rocket: 1, aa: 1, heli: 1, cost: 600 },
  armor: { id: "armor", name: "Thiết giáp", about: "Mũi đột phá. Kém trong phố, trong rừng.", a: ["tank", "tank", "ifv"], b: ["tank", "ifv"], inf: 0, arty: 1, rocket: 0, aa: 1, heli: 0, cost: 720 },
  infantry: { id: "infantry", name: "Bộ binh", about: "Giữ thành phố, đào công sự, ẩn trong rừng.", a: ["inf", "inf"], b: ["inf", "inf"], inf: 1, arty: 2, rocket: 0, aa: 1, heli: 0, cost: 460 },
  para: { id: "para", name: "Dù", about: "Nhảy xuống sau lưng địch. Không có xe, phải được nối tuyến sớm.", a: ["inf", "inf"], b: ["inf", "inf"], inf: 1, arty: 1, rocket: 0, aa: 0, heli: 0, cost: 520, para: true },
  raid: { id: "raid", name: "Đặc công", about: "Một nhúm người đi đêm, mang thuốc nổ.", a: ["inf"], b: [], inf: 0, arty: 0, rocket: 0, aa: 0, heli: 0, cost: 0, script: true }
};
