# Trận Cầu Đá

Bản thử của hướng chơi mới: người chơi là Tư lệnh, tướng và lính tự nghĩ, tự đánh. Tải `tran-dau.html` về rồi bấm đúp là chơi, không cần cài gì, không cần mạng.

- **Ngồi xem hai bên tự đánh**: máy quay tự tìm chỗ đang có việc. **Chỉ nhìn** để tắt hết chữ, **Chậm** để soi kỹ.
- **Tôi chỉ huy quân xanh**: chọn điểm cần đánh hoặc giữ, chọn điểm ném bom, ký hoặc không ký tờ trình của tướng.
- **Trận mới**: đổi tướng cho mỗi bên. Mỗi tướng có nếp đánh riêng.

Mỗi bên có 2 sư đoàn và một tướng không quân: xe tăng, bộ binh kiêm công binh, pháo, xe oanh tạc, phòng không, trực thăng, Falcon, Valkyrie.

## Mã nguồn
- `src-tran-dau/`: bộ não (`nao.mjs`, `tuong.mjs`, `khong.mjs`, `cong-su.mjs`, `dia-hinh.mjs`) chạy được bằng Node, tách khỏi phần vẽ. Cùng seed cho cùng trận.
- Đóng gói lại: chạy `npm install` ở gốc kho, rồi `node ban-thu/tran-cau-da/src-tran-dau/dong-goi.cjs`.
- Thử không cần giao diện, chạy trong `src-tran-dau/`: `node thu-nao.mjs 420 1 2` (số giây, số trận, seed đầu), `node thu-cau.mjs 2 200` và `node thu-cs.mjs 2 240` (seed, số giây).

## Nguồn mỹ thuật
Người lính (Ultimate Modular Men Pack) và hoạt ảnh nền (Universal Animation Library 1 và 2) của Quaternius, giấy phép CC0: https://quaternius.com. Xe, máy bay, địa hình và hiệu ứng dựng bằng code của Iron Sky.
