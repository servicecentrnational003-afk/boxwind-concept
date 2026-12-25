"""src/land/world.png -> img/land.webp, img/river.webp (r river, g open water, b woods) and img/map.webp, the printed chart of the whole land."""
import cv2, numpy as np
from PIL import Image
im = cv2.imread('src/land/world.png'); got = cv2.imread('src/land/got.png', 0) > 0; H0, W0 = im.shape[:2]; G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
# --- the picture: empty corners and the middle (drawn from valley.webp) are smoothed so they cost nothing
def fill(a, m):
    s = cv2.resize(a.astype(np.float32) * m[..., None], (512, 340), interpolation=cv2.INTER_AREA); k = cv2.resize(m.astype(np.float32), (512, 340), interpolation=cv2.INTER_AREA); o = np.zeros_like(s); l = np.ones_like(k)
    for r in (3, 9, 27, 80): t = np.clip(G(k, r) / .03, 0, 1) * l; o += G(s, r) / np.maximum(G(k, r), 1e-4)[..., None] * t[..., None]; l *= 1 - np.clip(G(k, r) / .03, 0, 1)
    return cv2.resize(o, (W0, H0), interpolation=cv2.INTER_CUBIC)
big = np.where(got[..., None], im, fill(im, got)); mid = np.zeros((H0, W0), np.uint8); mid[980 + 130:980 + 1530 - 130, 1200 + 130:1200 + 2720 - 130] = 1; big = np.where(mid[..., None] > 0, G(im, 24), big)
Image.fromarray(np.clip(big, 0, 255).astype(np.uint8)[..., ::-1]).resize((4096, 2720), Image.LANCZOS).save('img/land.webp', quality=74, method=4)
# --- river and woods
W, H = W0 // 2, H0 // 2; s = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA); ok = cv2.resize(got.astype(np.uint8), (W, H)) > 0
P = lambda l: np.array([(x * W / 1536, y * H / 1020) for x, y in l], np.int32)
main = P([(0,745),(60,745),(130,775),(240,795),(330,780),(400,755),(440,690),(470,640),(520,600),(600,580),(680,550),(750,515),(830,510),(900,510),(950,500),(985,450),(1010,400),(1050,350),(1100,320),(1180,308),(1260,318),(1330,305),(1400,300),(1470,298),(1536,290)])
north = P([(1175,20),(1130,25),(1095,45),(1095,90),(1110,140),(1150,175),(1170,215),(1172,260)])
near, core = np.zeros((H, W), np.uint8), np.zeros((H, W), np.uint8); cv2.polylines(near, [main], False, 255, 170); cv2.polylines(near, [north], False, 255, 84); cv2.polylines(core, [main, north], False, 255, 14)
b = G(s, 2.2); hb = cv2.cvtColor(b, cv2.COLOR_BGR2HSV); sand = (hb[..., 1] < 112) & (hb[..., 2] > 88)
gm = np.full((H, W), cv2.GC_BGD, np.uint8); gm[near > 0] = cv2.GC_PR_BGD; gm[(near > 0) & sand] = cv2.GC_PR_FGD; gm[(core > 0) & sand] = cv2.GC_FGD; gm[~ok] = cv2.GC_BGD
cv2.grabCut(s, gm, None, np.zeros((1, 65)), np.zeros((1, 65)), 3, cv2.GC_INIT_WITH_MASK)
r = np.where((gm == 1) | (gm == 3), 255, 0).astype(np.uint8); r = cv2.morphologyEx(r, cv2.MORPH_OPEN, np.ones((5, 5))); r = cv2.morphologyEx(r, cv2.MORPH_CLOSE, np.ones((9, 9))); r = cv2.threshold(G(r, 5), 127, 255, cv2.THRESH_BINARY)[1]
west = np.zeros((H, W), np.uint8); cv2.polylines(west, [P([(0,748),(70,745),(135,772),(235,795),(330,782),(400,757),(440,700),(462,650)])], False, 255, 56); r = cv2.threshold(G(np.maximum(r, west & (ok * 255).astype(np.uint8)), 7), 127, 255, cv2.THRESH_BINARY)[1]   # shadowed bends
n, l, st, _ = cv2.connectedComponentsWithStats(r); r = np.isin(l, [i for i in range(1, n) if st[i, 4] > 1500]).astype(np.uint8) * 255
g = cv2.cvtColor(b, cv2.COLOR_BGR2GRAY).astype(np.float32); water = np.clip((G(g, 22) - g + 6) / 22, 0, 1) * (r / 255.)
hue = hb[..., 0]; wood = ((((hue > 14) & (hue < 60) & (hb[..., 1] > 118)) | (hb[..., 2] < 70)) & (r == 0) & ok).astype(np.uint8) * 255; woods = ((G(wood, 7) > 120) & (r == 0)).astype(np.uint8) * 255
Image.fromarray(np.dstack([G(r, 1.6), (G(water.astype(np.float32), 1.2) * 255).astype(np.uint8), G(woods, 2)])).save('img/river.webp', quality=78, method=4)
# --- the chart, flat printed colours; farms are pale green, bare mesa is sand with soft relief
fld = cv2.pyrMeanShiftFiltering(cv2.resize(s, (W // 2, H // 2)), 12, 26); fg = cv2.cvtColor(fld, cv2.COLOR_BGR2GRAY)
mz = np.zeros((H, W), np.uint8)                                          # bare land, outlined by hand on the picture
for q in ([(0,0),(1010,0),(980,45),(880,90),(820,165),(780,195),(650,262),(470,265),(420,285),(415,330),(240,385),(185,440),(110,540),(60,600),(0,650)], [(1180,0),(1536,0),(1536,284),(1180,284)],
          [(1536,335),(1505,345),(1440,470),(1330,560),(1345,600),(1300,690),(1255,760),(1175,770),(1130,775),(1000,775),(905,810),(890,830),(700,900),(660,950),(610,1020),(1536,1020)], [(0,862),(355,800),(362,1020),(0,1020)]): cv2.fillPoly(mz, [P(q)], 255)
mesa = cv2.resize(G(mz, 9), (W // 2, H // 2)) > 127
e = cv2.Canny(G(fg, 1.6), 22, 60); e[mesa] = 0; n, l, st, _ = cv2.connectedComponentsWithStats(e, connectivity=8); e = np.isin(l, [i for i in range(1, n) if max(st[i, 2], st[i, 3]) > 34 and st[i, 4] < 3.2 * max(st[i, 2], st[i, 3])]).astype(np.uint8) * 255; e = cv2.resize(e, (W, H))
tone = cv2.resize(G(fg, 3), (W, H)).astype(np.float32); ms = cv2.resize(mesa.astype(np.float32), (W, H)) > .5; m = np.zeros((H, W, 3), np.float32); m[:] = (226, 226, 196); m[tone < 95] = (208, 219, 178); m[tone > 150] = (238, 226, 188)
rel = np.clip((G(g, 5) - G(g, 40)) / 40, -1, 1) * np.clip(G(ok.astype(np.float32), 40) * 2 - 1, 0, 1) * ok; m[ms] = np.array((238, 226, 190), np.float32) + rel[ms][:, None] * np.array((16, 20, 26))
sm = lambda a: (G(a, 2.4) > 127); m[sm(woods) & ~ms] = (166, 196, 146); ln = (e > 60) & ~sm(woods) & ~sm(r); m[ln] = m[ln] * .74
R0 = r.copy(); cv2.polylines(R0, [P([(1152,176),(1176,215),(1194,262),(1200,300)])], False, 255, 36); cv2.polylines(R0, [P([(1150,306),(1260,302),(1390,296),(1545,286)])], False, 255, 44);   # where the pictures end the river goes on
cv2.polylines(R0, [P([(1175,20),(1210,14),(1260,-10)])], False, 255, 34); R = sm(R0); c, _ = cv2.findContours(R.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
m[R] = (168, 208, 226); m = np.ascontiguousarray(m); cv2.drawContours(m, c, -1, (54, 112, 158), 4, cv2.LINE_AA); wl = G(water.astype(np.float32), 3) > .5; m[wl & R] = (128, 182, 212)
pond = np.zeros((H, W), np.uint8); cv2.fillPoly(pond, [P([(1252,592),(1276,589),(1309,612),(1300,634),(1281,645),(1247,628)])], 255); m[pond > 0] = (128, 182, 212)
mp = Image.fromarray(np.clip(m, 0, 255).astype(np.uint8)).resize((1800, 1195), Image.LANCZOS); mp.save('img/map.webp', quality=82, method=4)
mask = Image.fromarray(np.dstack([r, (water * 255).astype(np.uint8), woods])).resize((900, 598)); o = Image.new('RGB', (1800, 598)); o.paste(mask, (0, 0)); o.paste(mp.resize((900, 598)), (900, 0)); o.save('src/shots/print.jpg', quality=88)
