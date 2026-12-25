"""Our valley photo and its four neighbours -> one big picture of the land.
Each neighbour is laid on the valley by matched points, bent a little so roads meet, given the valley's colours and joined along a soft seam.
Output: src/land/world.png (5120 x 3400, valley pixels start at 1200, 980) and a small preview."""
import cv2, numpy as np, sys
sys.path.insert(0, 'tools')
from fit import fit
X0, Y0, WW, HH = -1200, -980, 5120, 3400
V = cv2.imread('src/valley.jpg'); VH, VW = V.shape[:2]
G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
yy, xx = np.mgrid[0:HH, 0:WW].astype(np.float32); vx, vy = xx + X0, yy + Y0               # place in valley pixels
inside = (vx >= 0) & (vx < VW) & (vy >= 0) & (vy < VH)
base = np.zeros((HH, WW, 3), np.float32); base[-Y0:-Y0 + VH, -X0:-X0 + VW] = V

def rm(im, x, y, m): return cv2.remap(im, x.astype(np.float32), y.astype(np.float32), m, borderMode=cv2.BORDER_REPLICATE)

def spread(field, w, r=4, far=330.):
    """fill a field known where w>0 outwards, smoothly, fading to its mean"""
    s = 1 / 8; f = cv2.resize(field * w[..., None], None, fx=s, fy=s, interpolation=cv2.INTER_AREA); k = cv2.resize(w, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    mean = f.sum((0, 1)) / max(k.sum(), 1e-6); out = np.zeros_like(f); left = np.ones_like(k)
    for sg in (r, r * 3, r * 9, r * 24):
        a, b = G(f, sg), G(k, sg); t = np.clip(b / .02, 0, 1) * left; out += (a / np.maximum(b, 1e-5)[..., None]) * t[..., None]; left *= 1 - np.clip(b / .02, 0, 1)
    out += mean * left[..., None]; return cv2.resize(out, (WW, HH), interpolation=cv2.INTER_CUBIC)

def lay(name):
    f = f'src/land/{name}.jpg'; M = fit('src/valley.jpg', f)[0]; T = M.copy(); T[:, 2] -= (X0, Y0); im = cv2.imread(f); h, w = im.shape[:2]
    I = cv2.invertAffineTransform(T); mx, my = I[0, 0] * xx + I[0, 1] * yy + I[0, 2], I[1, 0] * xx + I[1, 1] * yy + I[1, 2]
    has = ((mx > 3) & (my > 3) & (mx < w - 4) & (my < h - 4)); a = rm(im, mx, my, cv2.INTER_LINEAR)
    both = (has & inside).astype(np.uint8); y, x = np.where(both); y0, y1, x0, x1 = y.min(), y.max() + 1, x.min(), x.max() + 1
    # small bends: how far does each spot still sit from the valley photo?
    g = lambda p: cv2.createCLAHE(3, (8, 8)).apply(cv2.cvtColor(np.clip(p[y0:y1, x0:x1], 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY)); s = .5
    A, B = [cv2.resize(g(p), None, fx=s, fy=s, interpolation=cv2.INTER_AREA) for p in (base, a)]
    d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); fl, bk = d.calc(A, B, None), d.calc(B, A, None)
    hh, ww = A.shape; gy, gx = np.mgrid[0:hh, 0:ww].astype(np.float32); back = cv2.remap(bk, gx + fl[..., 0], gy + fl[..., 1], cv2.INTER_LINEAR); good = (np.abs(fl + back).max(2) < 1.5) & (np.abs(fl).max(2) < 22)
    F = np.zeros((HH, WW, 2), np.float32); K = np.zeros((HH, WW), np.float32)
    F[y0:y1, x0:x1] = cv2.resize(fl, (x1 - x0, y1 - y0)) / s; K[y0:y1, x0:x1] = cv2.resize(good.astype(np.float32), (x1 - x0, y1 - y0)); K *= both; D = spread(F, K, 3)
    px, py = xx + D[..., 0], yy + D[..., 1]; mx, my = I[0, 0] * px + I[0, 1] * py + I[0, 2], I[1, 0] * px + I[1, 1] * py + I[1, 2]
    a = rm(im, mx, my, cv2.INTER_CUBIC).astype(np.float32); has = (mx > 3) & (my > 3) & (mx < w - 4) & (my < h - 4)
    # the valley's light
    b2 = (has & inside).astype(np.float32); R = np.log((G(base, 14) + 6) / (G(a, 14) + 6)); a = (a + 6) * np.exp(np.clip(spread(R, b2, 6), -.4, .4)) - 6
    e = np.abs(G(a, 2) - G(base, 2)).mean(2)[(b2 > 0) & (np.minimum(np.minimum(vx, VW - vx), np.minimum(vy, VH - vy)) < 60)].mean()
    print(name, 'bend px mean', round(float(np.abs(D[b2 > 0]).mean()), 1), 'difference at the seam', round(float(e), 1), flush=True)
    return np.clip(a, 0, 255), has

def depth(m): return cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 5)
if __name__ == '__main__':
    names = sys.argv[1:] or ['west2', 'south2', 'north2', 'east1']; out, W = np.zeros_like(base), np.zeros((HH, WW), np.float32); got = np.zeros((HH, WW), bool)
    for n in names:                                                      # later ones lie on top, with a soft edge
        a, has = lay(n); t = np.clip(depth(has) / 70, 0, 1) if got.any() else np.ones((HH, WW), np.float32); t = np.where(has, np.where(got, t * t * (3 - 2 * t), 1), 0)[..., None]
        out = out * (1 - t) + a * t; got |= has
    t = np.clip(depth(inside) / 46, 0, 1); t = (t * t * (3 - 2 * t))[..., None]; out = out * (1 - t) + base * t; got |= inside
    out[~got] = 0; cv2.imwrite('src/land/world.png', np.clip(out, 0, 255).astype(np.uint8)); cv2.imwrite('src/land/got.png', got.astype(np.uint8) * 255)
    cv2.imwrite('src/shots/world.jpg', cv2.resize(out, (1536, 1020), interpolation=cv2.INTER_AREA), [1, 88])
    o = out[-Y0 - 300:-Y0 + 700, -X0 + VW - 700:-X0 + VW + 700]; p = out[-Y0 + VH - 600:-Y0 + VH + 400, -X0 - 700:-X0 + 700]; cv2.imwrite('src/shots/seams.jpg', np.hstack([o, p]), [1, 86])
