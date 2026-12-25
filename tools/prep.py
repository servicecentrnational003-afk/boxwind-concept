"""Turns the Flow clip and stills into site layers.
rise/NN.webp : 1920x1350, the frame with its balloon mask packed under it (1920x270, vertical quarter size)
lit, cold, empty .webp : the standing balloon with the burner on, off, and the field without it; matte.webp : its outline"""
import cv2, numpy as np, os
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
W, H = 1920, 1080; w, h = 960, 540
FR = list(range(16, 80, 2)) + list(range(80, 152)) + list(range(152, 185, 2))   # every frame while the balloon swings up
lab = lambda im: cv2.cvtColor(im.astype(np.float32) / 255, cv2.COLOR_BGR2LAB)
rd = lambda p, s: cv2.resize(cv2.imread(p), s, interpolation=cv2.INTER_AREA)
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); xx = xx / w * 2 - 1; yy = yy / h * 2 - 1
el = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))

def biggest(m):
    n, lb, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8)); o = np.zeros(m.shape, np.uint8)
    if n > 1:
        cs, _ = cv2.findContours((lb == 1 + st[1:, 4].argmax()).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); cv2.drawContours(o, cs, -1, 1, -1)
    return o

REF = {}
def refs():
    if not REF:
        for n, f in (('A', 'src/f/001.png'), ('C', 'src/empty.jpg')): REF[n] = lab(cv2.GaussianBlur(rd(f, (w, h)), (0, 0), 3))
    return REF['A'], REF['C']

def save(p, im, q): Image.fromarray(im[..., ::-1]).save(p, quality=q, method=2)

def frame(a):
    k, i = a; cv2.setNumThreads(1)
    A, C = refs()
    im = cv2.imread(f'src/f/{i:03d}.png'); L = lab(cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA))
    sky = np.zeros((h, w), bool); sky[:int(.735 * h)] = True; sky[int(.68 * h):, :int(.62 * w)] = False   # above the mountains
    ok = sky.copy(); d = None
    for _ in range(5):
        q = np.flatnonzero(ok)[::23]; d2 = np.zeros((h, w), np.float32)
        for c in range(3):
            X = np.stack([A[..., c], C[..., c], np.ones_like(xx), xx, yy, xx * yy, xx * xx, yy * yy], -1).reshape(-1, 8)
            s, *_ = np.linalg.lstsq(X[q], L[..., c].ravel()[q], rcond=1e-5); d2 += (L[..., c] - (X @ s).reshape(h, w)) ** 2
        d = np.sqrt(d2); t = max(1.6, np.median(d[ok]) * 3); ok = sky & (cv2.GaussianBlur(d, (0, 0), 2) < t); ok = cv2.erode(ok.astype(np.uint8), el(9)).astype(bool)
    core = (cv2.GaussianBlur(d, (0, 0), 1) > 3.2) & sky
    gr = np.linalg.norm(cv2.GaussianBlur(L - A, (0, 0), 1.2) * [.35, 1, 1], axis=-1) > 6; gr[:int(.68 * h)] = False; gr[int(.86 * h):] = False
    m = cv2.morphologyEx((core | gr).astype(np.uint8), cv2.MORPH_CLOSE, el(15)); up = m[:int(.70 * h)].any() and np.where(biggest(m))[0].min() < .45 * h
    m = cv2.morphologyEx(biggest(m), cv2.MORPH_OPEN, el(73 if up else 25)); m = biggest(m)
    if m[:int(.72 * h)].sum() < 200: m[:] = 0
    if m.any():   # let the colours decide the edge, inside a narrow band round the first guess
        sm = cv2.resize(cv2.imread(f'src/f/{i:03d}.png'), (w, h), interpolation=cv2.INTER_AREA); g = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
        hard = cv2.morphologyEx(biggest((d > 9) & sky), cv2.MORPH_OPEN, el(31)); g[m == 1] = cv2.GC_PR_FGD; g[cv2.erode(m, el(61)) == 1] = 1; g[cv2.erode(hard, el(5)) == 1] = 1; g[cv2.dilate(m, el(13)) == 0] = 0
        ys, xs = np.where(g != 0); b = np.s_[max(ys.min() - 20, 0):int(.8 * h), max(xs.min() - 20, 0):xs.max() + 20]; gg = g[b].copy()
        cv2.grabCut(sm[b], gg, None, np.zeros((1, 65)), np.zeros((1, 65)), 2, cv2.GC_INIT_WITH_MASK); r = m.copy(); r[b] = (gg == 1) | (gg == 3); r = biggest(cv2.morphologyEx(r, cv2.MORPH_OPEN, el(15)))
        if r.sum() > .7 * m.sum(): m = r
        cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); cv2.fillPoly(m, [cv2.convexHull(np.vstack(cs))], 1)   # a balloon has no dents
    m = cv2.GaussianBlur(cv2.resize(m.astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC), (0, 0), 1.6); m = np.clip((m - .32) / .36, 0, 1)
    strip = cv2.resize(m, (W, H // 4), interpolation=cv2.INTER_AREA)
    save(f'img/rise/{k:03d}.webp', np.vstack([im, np.repeat((strip * 255).astype(np.uint8)[..., None], 3, 2)]), 58)
    save(f'img/rise-s/{k:03d}.webp', np.vstack([cv2.resize(im, (960, 540), interpolation=cv2.INTER_AREA), np.repeat((cv2.resize(m, (960, 135), interpolation=cv2.INTER_AREA) * 255).astype(np.uint8)[..., None], 3, 2)]), 62)
    pv = cv2.resize(im, (480, 270)); mm = cv2.resize(m, (480, 270))[..., None]; return (pv * (mm * .85 + .15)).astype(np.uint8)

def clip(part=0, of=1):
    os.makedirs('img/rise', exist_ok=True)
    os.makedirs('img/rise-s', exist_ok=True)
    with ProcessPoolExecutor(9) as p: pv = list(p.map(frame, enumerate(FR), chunksize=2))
    s = [pv[round(j * (len(pv) - 1) / 23)] for j in range(24)]; cv2.imwrite('src/masks.jpg', np.vstack([np.hstack(s[r * 6:r * 6 + 6]) for r in range(4)]))

def still():
    # standing balloon: the burner-off photo against the empty field
    S = (W, H); cold, lit, emp = (rd(f'src/{n}.jpg', S) for n in ('cold', 'b', 'empty'))
    d = np.linalg.norm(cv2.GaussianBlur(lab(cold) - lab(emp), (0, 0), 1.0), axis=-1); m = d > 4.2; m[int(.895 * H):] = False; m[:, :int(.5 * W)] = False; m[:, int(.86 * W):] = False
    low = np.s_[int(.80 * H):]; keep = np.zeros_like(m); keep[:int(.80 * H)] = True; keep[int(.78 * H):int(.895 * H), int(.655 * W):int(.716 * W)] = True
    m = biggest(cv2.morphologyEx(cv2.morphologyEx((m & keep).astype(np.uint8), cv2.MORPH_CLOSE, el(11)), cv2.MORPH_OPEN, el(5)))
    y0, y1, x0, x1 = 80, 980, 960, 1660; g = np.full((y1 - y0, x1 - x0), cv2.GC_PR_FGD, np.uint8); c = m[y0:y1, x0:x1]
    g[cv2.dilate(c, el(7)) == 0] = cv2.GC_BGD; g[cv2.erode(c, el(25)) == 1] = cv2.GC_FGD; g[int(.80 * H) - y0:][c[int(.80 * H) - y0:] == 1] = cv2.GC_FGD
    cv2.grabCut(cold[y0:y1, x0:x1], g, None, np.zeros((1, 65)), np.zeros((1, 65)), 3, cv2.GC_INIT_WITH_MASK)
    m = np.zeros((H, W), np.uint8); m[y0:y1, x0:x1] = (g == 1) | (g == 3); m = biggest(cv2.morphologyEx(m, cv2.MORPH_OPEN, el(5))).astype(np.float32)
    m = np.clip((cv2.GaussianBlur(m, (0, 0), 1.5) - .5) / .42, 0, 1); ys, xs = np.where(m > .5); print('balloon box', xs.min() / W, xs.max() / W, ys.min() / H, ys.max() / H)
    for n, im in (('lit', lit), ('cold', cold), ('empty', emp)): cv2.imwrite(f'img/{n}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 86])
    cv2.imwrite('img/matte.webp', (m * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
    t = np.hstack([(cold * (m[..., None] * .9 + .1)).astype(np.uint8), lit])[:, ::1]; cv2.imwrite('src/still.jpg', cv2.resize(t, (1920, 540)))
    pass
def size(): print(len(FR), sum(os.path.getsize('img/rise/' + f) for f in os.listdir('img/rise')) / 1e6, 'MB')

if __name__ == '__main__':
    import sys
    {'clip': clip, 'still': still, 'size': size}[sys.argv[1]]()
