/** Đổi số thành lời. Câu giới thiệu trong game gọi mấy hàm này để luôn khớp với bảng số: sửa số là lời tự đổi theo. */
const WORDS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"];
/** 3 thành "ba"; số lớn hoặc lẻ thì giữ nguyên chữ số. */
export const word = (n: number): string => WORDS[n] ?? String(n);
/** Viết hoa chữ đầu câu. */
export const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
/** 0.15 thành "15%". */
export const pct = (k: number): string => `${Math.round(k * 100)}%`;
/** 2 trên 3 thành "hai phần ba". */
export const part = (a: number, b: number): string => `${word(a)} phần ${word(b)}`;
/** Giây thành "90 giây" hoặc "ba phút". */
export const long = (s: number): string => (s < 60 || (s < 180 && s % 60) ? `${s} giây` : `${word(Math.round(s / 60))} phút`);
/** Khoảng cách trên bản đồ (1 là 10 m) thành "500 m" hoặc "1,3 km". */
export const far = (d: number): string => (d < 100 ? `${Math.round(d * 10)} m` : `${String(Math.round(d) / 100).replace(".", ",")} km`);
