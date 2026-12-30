/** Mười hai màn theo thứ tự. */
import type { Mission } from "./kit";
import { M01 } from "./m01";
import { M02 } from "./m02";
import { M03 } from "./m03";
import { M04 } from "./m04";

export const MISSIONS: Mission[] = [M01, M02, M03, M04];
export const missionById = (id: string): Mission | undefined => MISSIONS.find((m) => m.id === id);
/** Tướng có từ đầu chiến dịch. */
export const FIRST_GENERALS = ["Sledgehammer", "Bulwark", "Thunderclap"];
