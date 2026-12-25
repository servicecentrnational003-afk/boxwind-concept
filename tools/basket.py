"""The basket outline, traced by hand on a 3.4x crop of cold.jpg whose corner is at (1230, 790)."""
import cv2, numpy as np
from PIL import Image
S = 3.4; m = cv2.imread('img/matte.webp', 0); X, Y, W, H = 1230, 790, 170, 185
k = np.zeros((int(H * S), int(W * S)), np.uint8)
P = lambda *p: cv2.fillPoly(k, [np.array(p, np.int32)], 255, cv2.LINE_AA)
def Ln(w, *p):
    cv2.polylines(k, [np.array(p, np.int32)], False, 255, w, cv2.LINE_AA)
P((128, 347), (170, 350), (250, 371), (298, 378), (378, 363), (428, 349), (437, 362), (441, 470), (440, 546), (402, 554), (290, 558), (180, 556), (131, 547), (127, 440))   # wicker
Ln(17, (196, 200), (182, 352)); Ln(15, (212, 200), (211, 358)); Ln(15, (351, 198), (374, 360)); Ln(9, (337, 200), (343, 250))   # posts
Ln(9, (194, 185), (356, 185))                                                              # burner frame
P((235, 124), (271, 124), (273, 175), (268, 212), (240, 212), (236, 175)); P((281, 124), (319, 124), (321, 175), (314, 214), (286, 214), (280, 175))
P((238, 212), (260, 212), (262, 255), (285, 285), (302, 272), (338, 274), (361, 312), (360, 368), (298, 380), (271, 368), (270, 308), (246, 278), (238, 250))   # pilot
cv2.ellipse(k, (317, 256), (19, 21), 0, 0, 360, 255, -1, cv2.LINE_AA); cv2.ellipse(k, (174, 330), (28, 27), 0, 0, 360, 255, -1, cv2.LINE_AA)
for a, b in (((172, 142), (204, 184)), ((190, 140), (206, 184)), ((372, 142), (346, 184)), ((352, 140), (344, 184))): Ln(3, a, b)
k = cv2.resize(k, (W, H), interpolation=cv2.INTER_AREA)
crop = m[Y:Y + H, X:X + W]; cut = int(139 / S); crop[cut:] = 0
yy = np.arange(100, cut)[:, None]; c = crop[:cut]                                          # nothing beside the mouth of the envelope
for y in range(int(90 / S), cut):
    t = (y * S - 0) / 139; l, r = (82 + t * 78) / S, (470 - t * 105) / S; c[y, :int(l) - 1] = 0; c[y, int(r) + 1:] = 0
crop[:] = np.maximum(crop, k); m[Y + H - 5:] = 0
Image.fromarray(m).save('img/matte.webp', quality=94, method=6)
cold = cv2.resize(cv2.imread('src/cold.jpg'), (1920, 1080), interpolation=cv2.INTER_AREA); lit = cv2.resize(cv2.imread('src/b.jpg'), (1920, 1080), interpolation=cv2.INTER_AREA); s = np.s_[Y:Y + H, X:X + W]; a = (m[s] / 255.)[..., None]
f = lambda i: cv2.resize((i[s] * a + np.array([120, 90, 60]) * (1 - a)).astype(np.uint8), None, fx=5, fy=5, interpolation=cv2.INTER_CUBIC); cv2.imwrite('src/bk.jpg', np.hstack([f(cold), f(lit)]))
