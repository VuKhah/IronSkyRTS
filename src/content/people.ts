/** Nhân vật có lời thoại. Tướng Lạc Hà chỉ gọi bằng mật danh, nên không cần chức danh ở đây. */
export interface Person {
  /** tên hiện trên khung thoại */
  name: string;
  role: string;
  side: 0 | 1 | 2;
}
export const PEOPLE: Record<string, Person> = {
  Lam: { name: "Đại tá Lam", role: "Tham mưu trưởng", side: 0 },
  Dung: { name: "Thiếu tá Dung", role: "Phòng cơ yếu", side: 0 },
  Hoài: { name: "Đại tướng Hoài", role: "Tư lệnh cũ", side: 0 },
  Ashgrave: { name: "Thống chế Ashgrave", role: "Tư lệnh Karveth", side: 1 },
  Warhound: { name: "Tướng Warhound", role: "Mũi xâm lược Karveth", side: 1 },
  Magpie: { name: "Tướng Magpie", role: "Quân đoàn rừng Karveth", side: 1 },
  Tidewall: { name: "Đô đốc Tidewall", role: "Hạm đội Sorenna", side: 2 },
  Maren: { name: "Thủ tướng Maren", role: "Sorenna", side: 2 }
};
export const nameOf = (id: string): string => PEOPLE[id]?.name ?? id;
