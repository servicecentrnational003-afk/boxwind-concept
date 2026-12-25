"""Balloon masks for every frame: where the picture is not sky. The sky is smooth, so it is modelled per frame."""
import cv2, numpy as np, os, sys
from concurrent.futures import ProcessPoolExecutor
W, H = 960, 540
HOR = 0.79          # the tree line starts a little lower
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); xx = xx / W * 2 - 1; yy = yy / H * 2 - 1
B = np.stack([xx**i * yy**j for i in range(5) for j in range(6) if i + j <= 6], -1)

def run(i):
    im = cv2.resize(cv2.imread(f'src/f/{i:03d}.png'), (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
    lab = cv2.cvtColor(im / 255, cv2.COLOR_BGR2LAB)
    ref = cv2.cvtColor(cv2.resize(cv2.imread('src/f/001.png'), (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255, cv2.COLOR_BGR2LAB)
    # sky pixels of the empty first frame: above the mountains
    top = np.zeros((H, W), bool); top[:int(.66 * H)] = True
    ok = top.copy()
    for _ in range(7):
        idx = np.flatnonzero(ok)[::7]
        c, *_ = np.linalg.lstsq(B.reshape(-1, B.shape[-1])[idx], lab.reshape(-1, 3)[idx], rcond=None)
        d = np.linalg.norm(lab - B @ c, axis=-1)
        t = max(2.2, np.percentile(d[ok], 72) * 2.2); ok = top & (d < t)
        ok = cv2.erode(ok.astype(np.uint8), np.ones((9, 9))).astype(bool) if ok.mean() > .2 else ok
    m = ((d > 3.2) & top).astype(np.uint8)
    # below the sky: compare with the first frame, brightness-matched
    low = np.linalg.norm((lab - ref) * [.5, 1, 1], axis=-1); m[int(.66 * H):] = (low[int(.66 * H):] > 9)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(2, (13, 13)))
    n, lb, st, _ = cv2.connectedComponentsWithStats(m)
    out = np.zeros_like(m)
    if n > 1:
        k = 1 + st[1:, 4].argmax()
        if st[k, 4] > 900:
            cs, _ = cv2.findContours((lb == k).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
            cv2.drawContours(out, cs, -1, 1, -1)
    cv2.imwrite(f'src/m/{i:03d}.png', out * 255); return i, int(out.sum())
if __name__ == '__main__':
    os.makedirs('src/m', exist_ok=True)
    with ProcessPoolExecutor(6) as p: r = list(p.map(run, range(1, 193), chunksize=8))
    print([a for _, a in r][::12])
    sh = np.zeros((4 * 270, 6 * 480, 3), np.uint8)
    for k in range(24):
        i = 1 + round(k * 191 / 23); f = cv2.resize(cv2.imread(f'src/f/{i:03d}.png'), (480, 270)); m = cv2.resize(cv2.imread(f'src/m/{i:03d}.png', 0), (480, 270))
        f[m < 128] = f[m < 128] // 4; y, x = k // 6 * 270, k % 6 * 480; sh[y:y + 270, x:x + 480] = f
    cv2.imwrite('src/masks.jpg', sh)
