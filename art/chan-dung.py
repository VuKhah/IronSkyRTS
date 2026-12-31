"""CẮT CHÂN DUNG: từ tấm ảnh 23 nhân vật ra từng tướng.
Chạy: python art/chan-dung.py   (cần Pillow, numpy, opencv)
Vào:  art/nguon/chan-dung.webp
Ra:   src/assets/tuong/<tên>.webp      bán thân, nền trong, đứng trong khung sư đoàn
      src/assets/tuong/<tên>-mat.webp  khuôn mặt vuông, nền theo màu riêng của nhân vật
"""
import pathlib
import sys

import cv2
import numpy as np
from PIL import Image

GOC = pathlib.Path(__file__).resolve().parent.parent
RA = GOC / "src/assets/tuong"
RONG, CAO, BIEN_TEN, MAT = 308, 292, 243, 184
COT = (75, 383, 691, 1000, 1308, 1616)
# mép trên của bảng tên từng hàng, rồi tên kèm màu nền của khuôn mặt (trái sang phải)
HANG = [
    (461, [("sledgehammer", "#8a5a2c"), ("pincer", "#5f7440"), ("grinder", "#6b6058"), ("old-fox", "#8a4c2f"), ("alley-cat", "#5b4a6b"), ("canopy", "#2f6b73")]),
    (830, [("bulwark", "#3f5a74"), ("quartermaster", "#7a6a3c"), ("beachhead", "#2f6288"), ("whiteout", "#6f8594"), ("broadside", "#34557c"), ("fathom", "#2c5a66")]),
    (1203, [("kestrel", "#3f6a94"), ("thunderclap", "#8a6a24"), ("duty-officer", "#5c665c")]),
    (1645, [("lam", "#4a665c"), ("dung", "#4f6b45"), ("hoai", "#66664c"), ("ashgrave", "#6e2c29"), ("warhound", "#7a3227"), ("magpie", "#5e3a4c")]),
    (2017, [("tidewall", "#514680"), ("maren", "#64528a")]),
]


def tach_nen(a: np.ndarray, loang: int, mo: int) -> np.ndarray:
    """Nền chuyển màu mượt, người có viền đen: loang từ mép vào, gặp viền thì dừng. Trả về độ đục 0..1."""
    g = cv2.bilateralFilter(a, 5, 12, 3)
    h, w = g.shape[:2]
    m = np.zeros((h + 2, w + 2), np.uint8)
    do = (loang,) * 3
    for x, y in [(x, 0) for x in range(0, w, 4)] + [(x, y) for y in range(0, h - 30, 4) for x in (0, w - 1)]:
        if not m[y + 1, x + 1]:
            cv2.floodFill(g, m, (x, y), 0, do, do, 4 | (255 << 8) | cv2.FLOODFILL_MASK_ONLY)
    nguoi = (m[1:-1, 1:-1] == 0).astype(np.uint8)
    nguoi = cv2.morphologyEx(nguoi, cv2.MORPH_OPEN, np.ones((mo, mo), np.uint8))
    _, nhan, tk, _ = cv2.connectedComponentsWithStats(nguoi, connectivity=4)
    nguoi = (nhan == 1 + int(np.argmax(tk[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
    # lấp lỗ bên trong người
    vien, _ = cv2.findContours(nguoi, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    dac = cv2.drawContours(np.zeros_like(nguoi), vien, -1, 1, -1)
    return np.clip((cv2.GaussianBlur(dac.astype(np.float32), (0, 0), 0.8) - 0.35) / 0.55, 0, 1)


def nen_mat(mau: str, n: int) -> np.ndarray:
    c = np.array([int(mau[i : i + 2], 16) for i in (1, 3, 5)], np.float32)
    y, x = np.mgrid[0:n, 0:n] / n
    k = np.clip(np.hypot(x - 0.35, y - 0.35) / 0.95, 0, 1)[..., None]
    return c * (1.05 - 0.75 * k)


# (độ loang, cỡ chổi gọt vụn); Whiteout có bụi tuyết quanh người nên phải mạnh tay hơn
CHUNG, RIENG = (3, 3), {"whiteout": (6, 3)}
anh = np.asarray(Image.open(sys.argv[1] if len(sys.argv) > 1 else GOC / "art/nguon/chan-dung.webp").convert("RGB"))
RA.mkdir(parents=True, exist_ok=True)
for day, ds in HANG:
    for cot, (ten, mau) in zip(COT, ds):
        x = cot + BIEN_TEN // 2 - RONG // 2
        a = anh[day - CAO : day - 4, x : x + RONG].copy()
        k = tach_nen(a, *RIENG.get(ten, CHUNG))
        Image.fromarray(np.dstack([a, (k * 255).astype(np.uint8)])).save(RA / f"{ten}.webp", quality=90, method=4)
        # khuôn mặt: ô vuông từ đỉnh mũ xuống, canh giữa theo phần đầu
        dinh = int(np.argmax((k > 0.5).sum(1) > 3))
        giua = int(np.median(np.nonzero(k[dinh : dinh + 100] > 0.5)[1]))
        t, l = max(0, dinh - 8), min(max(0, giua - MAT // 2), RONG - MAT)
        o, q = a[t : t + MAT, l : l + MAT], k[t : t + MAT, l : l + MAT, None]
        Image.fromarray((o * q + nen_mat(mau, MAT) * (1 - q)).astype(np.uint8)).save(RA / f"{ten}-mat.webp", quality=88, method=4)
