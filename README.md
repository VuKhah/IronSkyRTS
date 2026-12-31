# Iron Sky: Tổng chỉ huy chiến trường

Game chiến lược thời gian thực chạy ngay trên trình duyệt, máy tính lẫn điện thoại nằm ngang. Bạn không lái xe tăng. Bạn ngồi trước một tấm bản đồ, đọc tờ trình của các tướng rồi ký: đánh đâu, đánh lúc nào, và chịu trách nhiệm về chữ ký đó.

**Chơi ngay:** https://vukhah.github.io/IronSkyRTS/

## Có gì trong game
- **Chiến dịch 12 màn** về một năm chiến tranh quanh Biển Thiếc. Quyết định ở màn này theo bạn sang màn sau, và có ba cái kết.
- **Trận tự do:** ba chiến trường, ba gói khởi đầu, mười bốn tướng, sáu kiểu mùa, ba Tư lệnh địch với ba mức khó.
- **Quân tự biết đánh:** tướng tự lập kế hoạch, xe tự nấp và vòng sườn, lính tự băng bó cho nhau. Bạn ra lệnh cho cả sư đoàn.
- **Hậu cần chạy thật:** tàu hỏa, xe tải, máy bay chở từng chuyến hàng. Ray đứt hay cầu sập thì mặt trận đói.
- Ngày đêm, bão tuyết, hải chiến, tàu ngầm, thám báo, nội gián, ngoại giao.
- Lưu giữa trận, cài được lên màn hình chính và chơi khi mất mạng. Không tài khoản, không thu thập dữ liệu.

## Cách chơi trong một phút
1. Kéo từ ký hiệu sư đoàn tới vùng đất muốn đánh, rồi chọn đánh ngay hay đợi trời tối.
2. Dấu `...` cạnh ký hiệu là tướng có đề xuất. Bấm vào để đọc và ký.
3. Nút **Chỉ huy** ở mép trên có mọi thứ còn lại: quân, hậu cần, tình báo, chiêu thức, xây dựng, ngoại giao.
4. Phím cách để tạm dừng. Đang dừng vẫn ra lệnh được.

## Chạy trên máy mình
```
npm install
npm run dev
```
Mở http://localhost:5173.

| Lệnh | Việc |
|---|---|
| `npm run check` | Kiểm tra kiểu |
| `npm test` | Kiểm thử: lõi mô phỏng, và máy đánh thử cả 12 màn (vài phút) |
| `npm run build`, `npm run preview` | Đóng gói và xem bản đóng gói |

## Mã nguồn
| Thư mục | Việc |
|---|---|
| `src/sim/` | Lõi mô phỏng, 10 nhịp mỗi giây. Tất định: cùng hạt giống và cùng dãy lệnh thì ra cùng một trận, nên lưu ván chỉ cần lưu dãy lệnh |
| `src/content/` | Số liệu, bản đồ, kịch bản từng màn |
| `src/view/` | Phần vẽ 3D (Three.js) |
| `src/ui/`, `src/app/` | Giao diện trong trận, sảnh, phòng họp, lưu ván |
| `src/sound/` | Âm thanh, tổng hợp bằng Web Audio |
| `src/ban-cu/` | Bản game đầu tiên, đã ngừng phát triển |
