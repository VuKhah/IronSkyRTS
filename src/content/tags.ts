/**
 * NHÃN NHÓM: việc chính của một loại quân, lắp trang bị nào cũng không đổi. Một loại mang được nhiều nhãn.
 * Nhãn do trang bị mà có ("Chống tăng"...) là chuyện khác, không khai ở đây. Hệ số của cả nhóm: GROUP_FX trong effects.ts.
 */
export type Force = "Lục quân" | "Hải quân" | "Không quân" | "Công trình";
/** "Trận Địa": hiệu quả khi đứng yên, và là điều kiện vào cụm của lữ đoàn. */
export type Role = "Đột kích" | "Bộ binh" | "Pháo binh" | "Phòng không" | "Trận Địa" | "Hậu cần";
export type Tag = Force | Role;
/** Quân chủng đứng đầu, rồi tới các nhóm việc. */
export type Tags = readonly [Force, ...Role[]];
