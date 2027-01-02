/**
 * TƯ LỆNH MÁY: liều tới đâu, mua gì lúc nào, mấy lâu một lần. Mọi con số là số tạm. Thời gian: giây.
 * Cách nó chấm điểm từng mục tiêu, chia quân nằm trong sim/commander.ts. Viện trợ theo độ khó: LEVEL_AID ở economy.ts. Đối thủ và độ khó của trận tự do: free.ts.
 */
export const FOE = {
  /** phải mạnh hơn địch mấy lần mới đánh, theo tính khí; mỗi bậc khó thì liều thêm oddsLevel */
  odds: { bold: 1.2, steady: 1.7, cunning: 1.4 },
  oddsLevel: 0.05,
  /** nội gián: tin đầu lúc nào, mấy giây một tin (hard: mức Khó); không có tin thì again giây sau dò lại. from, to: chỉ chép được lệnh đã ra trong khoảng này. trust: tin tới đâu */
  mole: { first: { hard: 80, other: 130 }, every: { hard: 150, other: 240 }, again: 20, from: 15, to: 120, trust: 0.75 },
  /** không kích: lần đầu, mấy giây xét một lần, đánh xong thì nghỉ */
  strike: { first: 60, every: 35, rest: 70 },
  /** mua sắm: lần đầu, mấy giây xét một lần. slots: dùng mấy suất quân (mức Khó dùng hết). Còn lại: có hơn chừng này quân phí mới lập sư đoàn, xây ra đa, trạm tên lửa phòng không, trinh sát; các nhà lớn thì từ giây thứ bigFrom */
  buy: { first: 40, every: 12, slots: { normal: 7, easy: 6 }, army: 700, radar: 120, sam: 200, recon: 300, big: 560, bigFrom: 240 },
  /** nhiệt hạch: chờ thêm mấy giây sau khi được phép; chưa thua điểm thì đợi tới giây thứ late. home: không bắn gần nhà mình hơn chừng này */
  nuke: { wait: 60, late: 960, home: 280 }
} as const;
