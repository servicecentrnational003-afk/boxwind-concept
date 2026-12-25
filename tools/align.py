import cv2, numpy as np
im = {k: cv2.imread(f'src/{k}.jpg') for k in ('a', 'b', 'cold', 'empty')}
im['f1'], im['f192'] = cv2.imread('src/f/001.png'), cv2.imread('src/f/192.png')
g = {k: cv2.resize(cv2.cvtColor(v, cv2.COLOR_BGR2GRAY), (1920, 1080), interpolation=cv2.INTER_AREA).astype(np.float32) for k, v in im.items()}
print({k: v.shape for k, v in im.items()})
hp = lambda a: a - cv2.GaussianBlur(a, (0, 0), 6)
for p, q in (('a', 'f1'), ('b', 'f192'), ('b', 'cold'), ('b', 'empty'), ('f1', 'f192')):
    r = []
    for x in (0, 380, 760, 1540):
        s = np.s_[840:930, x:x + 380]; w = cv2.createHanningWindow((380, 90), cv2.CV_32F); d, c = cv2.phaseCorrelate(hp(g[p])[s], hp(g[q])[s], w); r.append('%.2f,%.2f(%.2f)' % (*d, c))
    print(p, q, r)
for q in ('cold', 'f192'):   # the balloon itself
    s = np.s_[60:760, 940:1660]; w = cv2.createHanningWindow((720, 700), cv2.CV_32F); print('balloon', q, cv2.phaseCorrelate(hp(g['b'])[s], hp(g[q])[s], w))
