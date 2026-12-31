/** Mười hai màn theo thứ tự. */
import type { Mission } from "./kit";
import { M01 } from "./m01";
import { M02 } from "./m02";
import { M03 } from "./m03";
import { M04 } from "./m04";
import { M05 } from "./m05";
import { M06 } from "./m06";
import { M07 } from "./m07";
import { M08 } from "./m08";
import { M09 } from "./m09";
import { M10 } from "./m10";
import { M11 } from "./m11";
import { M12 } from "./m12";

export const MISSIONS: Mission[] = [M01, M02, M03, M04, M05, M06, M07, M08, M09, M10, M11, M12];
export const missionById = (id: string): Mission | undefined => MISSIONS.find((m) => m.id === id);
/** Tướng có từ đầu chiến dịch. */
export const FIRST_GENERALS = ["Sledgehammer", "Bulwark", "Thunderclap"];
