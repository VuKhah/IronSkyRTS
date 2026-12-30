/** 12 màn theo thứ tự. Màn nào cũng là một tệp dữ liệu riêng trong thư mục này. */
import type { Mission } from "./kit";
import { M01 } from "./m01";

export const MISSIONS: Mission[] = [M01];
export const missionById = (id: string): Mission | undefined => MISSIONS.find((m) => m.id === id);
/** Tướng có từ đầu chiến dịch. */
export const FIRST_GENERALS = ["Sledgehammer", "Bulwark", "Thunderclap"];
