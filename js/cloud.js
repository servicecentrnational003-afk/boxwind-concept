// Turns a few lines of type into puffs of vapour. Every puff has a home inside a letter and starts on the
// middle line of its stroke, so the headline begins as a thread of mist and swells into cloud.
function random(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function puffs(lines, font, lead, spacing) {
  const E = 96, pad = 24, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), set = () => { g.font = font(E); g.letterSpacing = `${spacing * E}px`; g.textBaseline = 'alphabetic'; };
  set(); const W = c.width = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width))) + pad * 2, H = c.height = Math.ceil(E * (lead * (lines.length - 1) + 1.25)) + pad * 2; set();
  lines.forEach((l, i) => g.fillText(l, pad, pad + E * (.80 + i * lead)));
  const a = g.getImageData(0, 0, W, H).data, d = new Float32Array(W * H), D = Math.SQRT2;
  for (let i = 0; i < d.length; i++) d[i] = a[i * 4 + 3] > 127 ? 1e6 : 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - W] + 1, d[i - W - 1] + D, d[i - W + 1] + D); }
  for (let y = H - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; if (d[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + W] + 1, d[i + W + 1] + D, d[i + W - 1] + D); }
  const inside = []; for (let i = 0; i < d.length; i++) if (d[i] > 0) inside.push(i);
  const R = random(7), out = [], grid = new Map(), cell = 8, near = (x, y, r) => { for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) for (const q of grid.get(((y / cell | 0) + j) * 4096 + (x / cell | 0) + k) || []) if ((q[0] - x) ** 2 + (q[1] - y) ** 2 < Math.min(r, q[2]) ** 2) return true; return false; };
  for (let n = 0; n < 9000 && out.length < 2600 * 8; n++) {
    const i = inside[R() * inside.length | 0], x = i % W, y = i / W | 0, r = Math.max(E * .046, Math.min(E * .16, d[i] * .98 + E * .016)) * (.74 + .62 * R() ** 2);
    if (near(x, y, r * .46)) continue; const key = (y / cell | 0) * 4096 + (x / cell | 0); (grid.get(key) || grid.set(key, []).get(key)).push([x, y, r * .46]);
    let j = i; for (let s = 0; s < 30; s++) { let b = j; for (const o of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) if (d[j + o] > d[b]) b = j + o; if (b === j) break; j = b; }
    out.push((x + R() - .5 - pad) / E, (y + R() - .5 - pad) / E, (j % W - pad) / E, ((j / W | 0) - pad) / E, r / E, R(), R(), 0);
  }
  return { data: new Float32Array(out), w: (W - pad * 2) / E, h: (H - pad * 2) / E };   // all in ems
}

// tileable cauliflower noise: r = billows, g = slow drift one way, b = drift the other way
export function billows(N = 256) {
  const o = new Uint8Array(N * N * 4), R = random(21);
  const worley = (c) => { const p = Array.from({ length: c * c }, () => [R(), R()]), v = new Float32Array(N * N), s = c / N; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x * s, Y = y * s, i = X | 0, j = Y | 0; let m = 9; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const q = p[((j + b + c) % c) * c + (i + a + c) % c], u = i + a + q[0] - X, w = j + b + q[1] - Y; m = Math.min(m, u * u + w * w); } v[y * N + x] = 1 - Math.min(1, Math.sqrt(m)); } return v; };
  const value = (c) => { const p = Array.from({ length: c * c }, R), v = new Float32Array(N * N), s = c / N, f = (t) => t * t * (3 - 2 * t); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x * s, Y = y * s, i = X | 0, j = Y | 0, u = f(X - i), w = f(Y - j), q = (a, b) => p[(b % c) * c + a % c]; v[y * N + x] = (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w; } return v; };
  const w1 = worley(6), w2 = worley(13), w3 = worley(27), a1 = value(5), a2 = value(11), b1 = value(5), b2 = value(11);
  for (let i = 0; i < N * N; i++) { o[i * 4] = 255 * (w1[i] * .52 + w2[i] * .31 + w3[i] * .17); o[i * 4 + 1] = 255 * (a1[i] * .66 + a2[i] * .34); o[i * 4 + 2] = 255 * (b1[i] * .66 + b2[i] * .34); o[i * 4 + 3] = 255; }
  return { N, data: o };
}
