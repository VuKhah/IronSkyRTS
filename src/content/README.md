# Bảng số của Iron Sky

Mọi con số để chỉnh cân bằng nằm trong thư mục này. Muốn đổi sức mạnh, giá, thời gian hay luật thì chỉ sửa ở đây, không sửa trong `src/sim/` hay `src/ui/`. Lời hiển thị trong game đọc số từ các bảng này nên tự đổi theo.

## Muốn sửa gì thì mở file nào

| Muốn sửa | File | Bảng chính |
|---|---|---|
| Máu, giáp, tốc độ, tầm bắn, nhịp bắn của bộ binh và xe | `units.ts` | `UNITS` |
| Tốc độ lính chạy, bò, đào; lính bị thương, cứu thương, né pháo, ló bắn | `units.ts` | `FOOT`, `WOUND`, `RESCUE`, `ROLL`, `PEEK` |
| Xe tăng tốc, hãm, lùi; xe tự sửa; xe cháy nổ | `units.ts` | `CAR_DRIVE`, `CAR_FIX`, `WRECK` |
| Súng, pháo, rocket, tên lửa chống tăng: sát thương, xác suất trúng | `weapons.ts` | `TANK_GUN`, `RIFLE`, `SHELL`, `ROCKET`, `AT_MISSILE` |
| Giáp trước, hông, sau; vụ nổ; lính được che chắn; khói | `weapons.ts` | `ARMOR`, `EXPLOSION`, `HIDE`, `SMOKE` |
| Nòng súng quay nhanh chậm; vừa chạy vừa bắn; đạn trượt rơi đâu; pháo dời trận địa | `weapons.ts` | `GUN_TURN`, `MOVING`, `MISS`, `ARTY_MOVE` |
| May rủi mỗi phát bắn; lính bị ghìm | `weapons.ts` | `LUCK`, `PIN` |
| Phòng không, tên lửa, bom, súng máy bay | `weapons.ts` | `FLAK`, `MISSILES`, `WARHEAD`, `BOMB` |
| Vòng phòng không mà máy bay né; phòng không ưu tiên bắn gì | `weapons.ts` | `THREAT_R`, `AIR_PRIZE` |
| Pháo tàu, ngư lôi, mồi nhử | `weapons.ts` | `NAVAL_SHELL`, `NAVAL_AIM`, `TORP`, `SHIP_DECOY`, `TORP_DECOY` |
| Máy bay, trực thăng, tuần tra | `planes.ts` | `PLANES`, `PLANE_V`, `HELI`, `WING`, `PATROL` |
| Tàu, hạm đội, tàu chở quân | `ships.ts` | `HULLS`, `SHIP_SPOT`, `SHIP_DRIVE`, `DOUBT`, `CARRY` |
| Xe Tên lửa Quỹ đạo, nhiệt hạch | `strategic.ts` | `ORBITAL`, `NUKE` |
| Công trình: máu, giá, súng, đất được xây | `structures.ts` | `STRUCTS`, `STRUCT_GUNS`, `BUILD` |
| Hào, ụ đất, kẽm gai | `works.ts` | `WORKS`, `WORK_HP`, `WORK_TOLL` |
| Chiêu thức: giá, hồi, tác dụng | `abilities.ts` | `ABILITIES`, `REPAIR`, `SURGE`, `AID` |
| Tiền đầu ván, thu nhập, kho, xe tải, tàu hỏa, bù quân, cầu | `economy.ts` | `START`, `INCOME`, `REFILL`, `RIDES`, `BRIDGE` |
| Chiếm đất, điểm, thời gian ván, biệt đội, vỡ trận, danh tiếng, nước nhỏ | `rules.ts` | `TAKE_TIME`, `PROV_VALUE`, `MATCH_TIME`, `BREAK`, `REP` |
| Trinh sát, vệ tinh, thám báo; ai thấy ai | `recon.ts` | `RECON`, `SCOUT_HIDE`, `SIGHT`, `FOE_MEMORY` |
| Tinh thần, buff và debuff, hệ số chung của cả nhóm quân | `effects.ts` | `MORALE`, `EFFECTS`, `GROUP_FX`, `LIMIT` |
| Mùa, thời tiết, ngày đêm, sét, lốc | `seasons.ts` | `SEASONS`, `WAVE_SIGHT`, `BOLT`, `TWISTER` |
| Tốc độ trên từng loại đất, rừng che mắt, máu nhà | `terrain.ts` | `GROUND_COST`, `CAR_ON`, `MAN_ON`, `PROP_HP` |
| Tướng: giá, phong cách, tài riêng, mấy lâu gọi pháo một lần, bộ binh chờ sư đoàn tăng | `generals.ts` | `GENERAL_COST`, `STYLE`, `TALENT`, `GUN_CALL`, `JOIN` |
| Tư lệnh máy: liều tới đâu, mua gì lúc nào, nội gián, không kích | `foe.ts` | `FOE` |
| Các loại sư đoàn | `divisions.ts` | `DIVISIONS` |
| Gói khởi đầu | `forces.ts` | `PACKS` |
| Trận tự do: đối thủ, độ khó | `free.ts` | `RIVALS`, `LEVELS` |
| Số riêng của từng màn chiến dịch | `campaign/m01.ts` … `m12.ts` | |

`tags.ts` chứa nhãn nhóm quân, `people.ts` chứa nhân vật, `words.ts` đổi số thành lời ("một nửa", "30 giây").

## Cách sửa

1. Mở file, đọc dòng chú thích ngay trên bảng: nó nói từng số nghĩa là gì.
2. Đổi số, lưu. Khi đang chạy `npm run dev`, trình duyệt tự nạp lại.
3. Chạy `npm run check` và `npm test`.

Đổi số thì trận đánh khác đi, nên ván đang lưu dở từ trước không chơi tiếp được.

## Thứ không nằm ở đây

Những số sau nằm trong `src/sim/`, vì đó là cách máy chạy chứ không phải chỉ số:

- cách tướng, hạm trưởng, Tư lệnh máy chấm điểm và chọn việc; từng bước của mỗi kế hoạch đánh, kể cả số đạn pháo dọn đường của bước đó (`general.ts`, `admiral.ts`, `commander.ts`, `proposals.ts`);
- cách quân dàn hàng, tìm chỗ nấp, tránh nhau; cất cánh, hạ cánh, máy bay rơi;
- hình học, nhịp máy, cách sinh bản đồ.

`one-place.test.ts` canh không cho số quay lại code: bảng số mới ở `src/sim/`, sát thương, tiền, xác suất, tốc độ quay viết thẳng, hoặc câu chữ chép tay con số đều làm kiểm thử hỏng.
