"""How well does a new picture of the land line up with a known one? python tools/fit.py known new"""
import cv2, numpy as np, sys
def fit(a, b, n=12000):
    s = cv2.SIFT_create(n); g = lambda f: cv2.cvtColor(cv2.imread(f), cv2.COLOR_BGR2GRAY)
    A, B = g(a), g(b); ka, da = s.detectAndCompute(A, None); kb, db = s.detectAndCompute(B, None)
    m = [p for p, q in cv2.BFMatcher().knnMatch(db, da, k=2) if p.distance < .78 * q.distance]
    P = np.float32([kb[x.queryIdx].pt for x in m]); Q = np.float32([ka[x.trainIdx].pt for x in m])
    M, ok = cv2.estimateAffinePartial2D(P, Q, ransacReprojThreshold=14, maxIters=20000); ok = ok.ravel() > 0
    e = np.linalg.norm(P[ok] @ M[:, :2].T + M[:, 2] - Q[ok], axis=1)
    return M, int(ok.sum()), len(m), float(np.median(e)), P[ok], Q[ok], B.shape
if __name__ == '__main__':
    for f in sys.argv[2:]:
        M, n, t, e, P, Q, sh = fit(sys.argv[1], f); k = np.hypot(M[0, 0], M[1, 0]); h, w = sh; c = np.array([[0, 0], [w, 0], [w, h], [0, h]]) @ M[:, :2].T + M[:, 2]
        print(f, sh, 'inliers', n, '/', t, 'median px', round(e, 1), 'scale', round(k, 3), 'turn', round(float(np.degrees(np.arctan2(M[1, 0], M[0, 0]))), 2), 'corners', c.round().astype(int).tolist())
