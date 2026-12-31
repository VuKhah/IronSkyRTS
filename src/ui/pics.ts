/** Ảnh nút bấm: chụp từ chính mô hình trong trận (art/nut.ts), nên thấy ở nút sao thì trên bàn vậy. */
const L = import.meta.glob("../assets/nut/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
export const picUrl = (id: string): string => L[`../assets/nut/${id}.webp`] ?? "";
export const pic = (id: string, c = "anh"): string => `<img class="${c}" src="${picUrl(id)}" alt="" draggable="false">`;
