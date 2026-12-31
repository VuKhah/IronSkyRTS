/** BA CÁI KẾT. Mỗi kết là một cảnh trong phòng, không có cảnh chiến trường nào. */
export interface Ending {
  id: string;
  /** khi nào ra kết này, nói cho người chơi biết sau khi đã xem */
  why: string;
  lines: string[];
  last: string;
}
export const ENDINGS: Ending[] = [
  {
    id: "Trời sáng",
    why: "Thắng, không dùng nhiệt hạch, Sorenna đứng ngoài.",
    lines: [
      "Lễ ký diễn ra trong nhà kho của Ga Trung Tâm, vì đó là căn phòng duy nhất trong thành phố còn đủ bốn bức tường.",
      "Người của Karveth mang theo ba bản. Thống chế Ashgrave không tới. Ông gửi một lá thư, viết rằng mình đã tính sai đúng một đêm.",
      "Lam đặt cây bút của Đại tướng Hoài lên bàn. Tư lệnh ký bản thứ nhất, bản thứ hai. Ở bản thứ ba, nét cuối cùng chỉ còn là một vết xước trên giấy.",
      "\"Hết mực rồi\", Lam nói. \"Ông ấy bảo còn đủ mà.\"",
      "Tư lệnh nhìn vết xước, rồi đẩy tờ giấy sang bên kia bàn. Không ai bảo phải ký lại."
    ],
    last: "Ngoài cửa, trời đang sáng."
  },
  {
    id: "Người thắng",
    why: "Thắng, không dùng nhiệt hạch, Sorenna bị hạ bằng quân.",
    lines: [
      "Có hai buổi lễ. Một ở Vòm Thép, đông người và có nhạc. Một ở Thành Sor, trong tòa thị chính không còn kính cửa.",
      "Ở buổi thứ hai, Maren ký tên mình rất nhanh. Bà đẩy tờ giấy lại và không nhìn cây bút.",
      "\"Ngài sẽ cần người giữ trật tự ở đây\", bà nói. \"Nhiều năm.\"",
      "Trên đường về, Lam mở sổ ra rồi lại gấp vào.",
      "\"Mình có hòa bình\", Lam nói. \"Hàng xóm thì không.\""
    ],
    last: "Bản đồ Biển Thiếc được in lại. Người ta dùng màu xanh cho cả ba nước, để đỡ tốn mực."
  },
  {
    id: "Trời sắt",
    why: "Thắng, có dùng nhiệt hạch.",
    lines: [
      "Không có buổi lễ nào. Chỉ có một bức điện, tới lúc bốn giờ mười hai phút sáng.",
      "Người trực đọc to lên, rồi đọc lại lần nữa vì tưởng mình đọc thiếu. Bức điện chỉ có một câu.",
      "\"Vậy là ngài đã hiểu tôi. Ashgrave.\"",
      "Lam cất cây bút vào hộp, dán giấy niêm phong, ghi ngày tháng.",
      "\"Để dành cho lần sau ạ?\", người trực hỏi. Lam không trả lời."
    ],
    last: "Suốt mùa hè năm đó, hoàng hôn ở Biển Thiếc rất đẹp. Không ai ra xem."
  }
];
