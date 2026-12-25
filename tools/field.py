"""Cuts the standing balloon (cold and lit) and the lying one out of our own frames, for the field of ten mornings."""
import cv2, numpy as np
from PIL import Image
r = lambda f: np.asarray(Image.open(f).convert('RGB')).astype(np.float32)
lit, cold, mat, emp = r('img/lit.webp'), r('img/cold.webp'), r('img/matte.webp')[..., 0], r('img/empty.webp')
x0, x1, y0, y1 = 966, 1650, 112, 972
a = mat[y0:y1, x0:x1]
for n, im in (('cold', cold), ('lit', lit)):
    c = im[y0:y1, x0:x1]; w = (a > 250).astype(np.float32); b = cv2.GaussianBlur(c * w[..., None], (0, 0), 5) / np.maximum(cv2.GaussianBlur(w, (0, 0), 5)[..., None], 1e-3)
    c = np.where((a > 250)[..., None], c, b)            # no sky in the soft edge
    Image.fromarray(np.dstack([c, a]).clip(0, 255).astype(np.uint8)).resize((513, 645), Image.LANCZOS).save(f'img/stand-{n}.webp', quality=86, method=4)
f = np.asarray(Image.open('img/rise/000.webp').convert('RGB')).astype(np.float32)[:1080]; print(f.shape)
X0, X1, Y0, Y1 = 330, 1480, 850, 990; p = f[Y0:Y1, X0:X1]; e = emp[Y0:Y1, X0:X1]
d = cv2.GaussianBlur(np.abs(cv2.GaussianBlur(p, (0, 0), 1.2) - cv2.GaussianBlur(e, (0, 0), 1.2)).max(2), (0, 0), 2)
m = (d > 13).astype(np.uint8) * 255; m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 25))); n, l, s, _ = cv2.connectedComponentsWithStats(m); k = [i for i in range(1, n) if s[i, 4] > 1500]; print([tuple(s[i]) for i in k])
m = np.isin(l, k).astype(np.uint8) * 255; m = cv2.GaussianBlur(cv2.dilate(m, np.ones((5, 9))), (0, 0), 2.6)
Image.fromarray(np.dstack([p, m]).clip(0, 255).astype(np.uint8)).save('img/lying.webp', quality=86, method=4)
bg = Image.new('RGB', (1500, 800), (20, 50, 90))
for i, n in enumerate(('cold', 'lit')): s = Image.open(f'img/stand-{n}.webp'); bg.paste(s, (i * 520, 0), s)
s = Image.open('img/lying.webp'); bg.paste(s, (0, 655), s); bg.save('src/shots/field.jpg', quality=88)
