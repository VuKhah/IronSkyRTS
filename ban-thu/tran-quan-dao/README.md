# Trận Quần Đảo và Xưởng

Bản thử hải chiến, cùng hướng chơi với [Trận Cầu Đá](../tran-cau-da/). Tải file HTML về rồi bấm đúp là chạy, không cần cài gì, không cần mạng. Mọi con số đều là số tạm.

## `tran-bien.html`: Trận Quần Đảo
- **Ngồi xem hai bên tự đá** hoặc **Tôi chỉ huy quân xanh**: hai hạm đội giữa các đảo, có tàu sân bay, khu trục, tàu ngầm, máy bay.
- **Bãi thử chiến hạm**: thử riêng bốn chiến hạm. Khu trục pháo hạm, Tàu tên lửa X-24, Thiết giáp hạm, Phòng không hạm. Trong trận hiện mới có Khu trục pháo hạm.

## `xuong-mo-hinh.html`: Xưởng
- **Đơn vị**: ráp thử xe tăng Titan và chiến hạm.
- **Vũ khí**: trường bắn của 27 khẩu súng. Mỗi súng chỉ có một loại đạn, mỗi loại đạn có một kiểu bay. Nút **Bảng chung** cho xem tất cả trên một màn hình.

## Mã nguồn
- `src-tran-bien/`: bộ não (các file `.mjs`) chạy được bằng Node, tách khỏi phần vẽ. Cùng seed cho cùng trận.
- `src-vu-khi/bang.mjs`: bảng vũ khí chung. Thêm một khẩu súng thường chỉ là thêm một dòng.
- `src-xuong/`: giao diện xưởng.
- Đóng gói lại: chạy `npm install` ở gốc kho, rồi `node ban-thu/tran-quan-dao/src-tran-bien/dong-goi.cjs` và `node ban-thu/tran-quan-dao/src-xuong/dong-goi.cjs`.
- Kiểm nhanh, không cần giao diện: `node src-vu-khi/thu-bang.mjs` (bảng vũ khí), `node src-tran-bien/so-cu.mjs 1` (so trận mẫu, seed 1 đến 3).

Mô hình, địa hình và hiệu ứng dựng bằng code của Iron Sky.
