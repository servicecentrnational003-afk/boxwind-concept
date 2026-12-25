"""Pictures for the booking page: basket from above, eight people, grass, the balloon lying on the field, and which colour band each pixel of the standing balloon belongs to."""
import cv2, numpy as np
from PIL import Image, ImageDraw
G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
def save(rgb, a, f, size, q=86): Image.fromarray(np.dstack([rgb, a]).clip(0, 255).astype(np.uint8)).resize(size, Image.LANCZOS).save(f, quality=q, method=4)
def clean(rgb, a):                                                                   # no white fringe: colours spread outwards from the solid part
    w = (a > 250).astype(np.float32); o = rgb.astype(np.float32); s = G(o * w[..., None], 4) / np.maximum(G(w, 4)[..., None], 1e-3); return np.where(w[..., None] > 0, o, s)
def largest(m):
    n, l, s, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8)); m = (l == 1 + np.argmax(s[1:, 4])).astype(np.uint8)
    c, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); return cv2.drawContours(np.zeros_like(m), c, -1, 1, -1)
# basket
b = np.asarray(Image.open('src/basket-top.jpg').convert('RGB')); h = cv2.cvtColor(b, cv2.COLOR_RGB2HSV); m = largest(h[..., 1] > 70); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9))); m = cv2.erode(m, np.ones((5, 5))); a = G(m * 255., 1.6)
y, x = np.where(m); x0, x1, y0, y1 = x.min() - 12, x.max() + 13, y.min() - 12, y.max() + 13; print('basket', x0, x1, y0, y1); save(clean(b, a)[y0:y1, x0:x1], a[y0:y1, x0:x1], 'img/basket.webp', (1200, round(1200 * (y1 - y0) / (x1 - x0))))
# people
p = np.asarray(Image.open('src/people.jpg').convert('RGB')); d = 255 - p.min(2).astype(int); sm = cv2.resize(p, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); sheet = Image.new('RGBA', (1024, 512))
for i in range(8):
    cx, cy = 400 + (i % 4) * 638, 415 + (i // 4) * 690; X, Y = cx - 330, max(0, cy - 345); c = p[Y:Y + 690, X:X + 660]; s = cv2.resize(c, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); far = s.min(2)
    gm = np.full(s.shape[:2], cv2.GC_PR_BGD, np.uint8); gm[far < 238] = cv2.GC_PR_FGD; gm[far < 190] = cv2.GC_FGD; gm[far > 252] = cv2.GC_BGD; gm[:8] = gm[-8:] = cv2.GC_BGD; gm[:, :8] = gm[:, -8:] = cv2.GC_BGD
    cv2.grabCut(cv2.cvtColor(s, cv2.COLOR_RGB2BGR), gm, None, np.zeros((1, 65)), np.zeros((1, 65)), 3, cv2.GC_INIT_WITH_MASK); m = largest(cv2.morphologyEx(((gm == 1) | (gm == 3)).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9)))); m = cv2.resize(m * 255, (c.shape[1], c.shape[0]))
    if i: m[cv2.dilate(((c.min(2) > 205) & (c.max(2).astype(int) - c.min(2) < 34)).astype(np.uint8), np.ones((5, 5))) > 0] = 0; m[int(.62 * m.shape[0]):] = np.maximum(m[int(.62 * m.shape[0]):], largest(m > 0)[int(.62 * m.shape[0]):] * 255)   # paper left between hair and shoulders
    m = (G(m.astype(np.float32), 3) > 150).astype(np.uint8); m = cv2.erode(m, np.ones((3, 3))); a = G(m * 255., 1.5)
    y, x = np.where(m); mx, my = (x.min() + x.max()) / 2, (y.min() + y.max()) / 2; q = 330; o = np.zeros((660, 660, 4)); C = clean(c, a)
    for yy in range(660):
        sy = int(my) - q + yy
        if 0 <= sy < c.shape[0]:
            sx0 = int(mx) - q; l, r = max(0, -sx0), min(660, c.shape[1] - sx0); o[yy, l:r, :3] = C[sy, sx0 + l:sx0 + r]; o[yy, l:r, 3] = a[sy, sx0 + l:sx0 + r]
    sheet.paste(Image.fromarray(o.clip(0, 255).astype(np.uint8)).resize((256, 256), Image.LANCZOS), (i % 4 * 256, i // 4 * 256))
sheet.save('img/people.webp', quality=88, method=4)
# grass, mirrored so that its shadows fall to the lower left like everyone else's
g = Image.open('src/grass.jpg').convert('RGB').transpose(Image.FLIP_LEFT_RIGHT); g.resize((2048, 1152), Image.LANCZOS).save('img/grass.webp', quality=72, method=4)
# lying balloon
f = np.asarray(Image.open('img/rise/000.webp').convert('RGB')); P = lambda l: [((x / 1.33333 + 330) * 4, ((y - 222) / 1.33333 + 830) * 4) for x, y in l]; big = Image.new('L', (1920 * 4, 1080 * 4)); dr = ImageDraw.Draw(big)
dr.polygon(P([(70,379),(78,362),(100,348),(135,338),(185,338),(215,350),(420,347),(590,351),(775,355),(960,360),(1060,354),(1205,336),(1216,374),(1245,381),(1245,392),(960,394),(480,391),(300,389),(100,381)]), 255); dr.polygon(P([(1248,325),(1283,305),(1365,286),(1455,282),(1466,300),(1471,396),(1285,396),(1250,372)]), 255)
a = np.asarray(big.resize((1920, 1080), Image.LANCZOS)).astype(np.float32); a = G(a, 1.1); X0, X1, Y0, Y1 = 374, 1442, 868, 966; save(f[Y0:Y1, X0:X1], a[Y0:Y1, X0:X1], 'img/lying.webp', (X1 - X0, Y1 - Y0))
# colour bands of the standing balloon: 1 ultra 2 mint 3 marigold 4 poppy, 0 basket
s = np.asarray(Image.open('img/stand-cold.webp')); hsv = cv2.cvtColor(s[..., :3], cv2.COLOR_RGB2HSV); hu = hsv[..., 0].astype(int); H = s.shape[0]; yy = np.arange(H)[:, None] / H
i = np.zeros(hu.shape, np.uint8); i[(hu > 95) & (hu < 150)] = 1; i[(hu > 28) & (hu <= 95)] = 2; i[(hu > 13) & (hu <= 28)] = 3; i[(hu <= 13) | (hu >= 150)] = 4
i[np.broadcast_to(yy > .845, i.shape)] = 0; i = cv2.medianBlur(i, 11); i[np.broadcast_to(yy > .845, i.shape)] = 0; i[s[..., 3] < 8] = 0; k = cv2.dilate(i, np.ones((9, 9))); i = np.where((i == 0) & np.broadcast_to(yy < .84, i.shape), k, i).astype(np.uint8)
for n in range(1, 5): print(n, s[i == n][:, :3].mean(0).round(), int((i == n).sum()))
Image.fromarray(i * 60).save('img/stand-id.png', optimize=True)
o = Image.new('RGB', (1640, 900), (60, 90, 70)); q = Image.open('img/basket.webp'); q.thumbnail((560, 400)); o.paste(q, (0, 0), q); q = Image.open('img/people.webp'); q = q.resize((840, 420)); o.paste(q, (580, 0), q); q = Image.open('img/lying.webp'); o.paste(q, (0, 440), q); o.paste(Image.open('img/stand-id.png').convert('RGB').resize((350, 440)), (0, 460 + 90)); o.save('src/shots/cut.jpg', quality=90)
