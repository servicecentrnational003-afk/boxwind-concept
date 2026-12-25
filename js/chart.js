// The paper chart of the valley: printed once per flight, then the track is inked on it as we go.
import { WORLD, TALL } from './sky.js';
const S = 1500, M = 40, FOOT = 128, U = S / WORLD[2], HT = U * WORLD[3]; export const PAPER = [S + 2 * M, Math.round(HT) + M + FOOT];   // U: sheet px for one world unit
export const INNER = [(M - WORLD[0] * U) / PAPER[0], (M - WORLD[1] * U) / PAPER[1], U / PAPER[0], U * TALL / PAPER[1]];   // where the unit square of the world lies on the sheet, 0..1
export const MARKS = { chapel: [.406, .705], pond: [1.127, .394], round: [-.108, .158] };
const INK = '#17324d', RED = '#c8322c', X = (x) => M + (x - WORLD[0]) * U, Y = (y) => M + (y - WORLD[1]) * U, END = M + HT;
export function createChart(base) {
  const sheet = document.createElement('canvas'), out = document.createElement('canvas'); [sheet, out].forEach((c) => { [c.width, c.height] = PAPER; });
  const g = sheet.getContext('2d'), o = out.getContext('2d'), font = (w, s, k = 'normal') => `${w} ${k} ${s}px Anybody`;
  const arrow = (c, x, y, dir, len, col, w) => { c.save(); c.translate(x, y); c.rotate(dir); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(0, len / 2); c.lineTo(0, -len / 2); c.moveTo(-w * 2, -len / 2 + w * 2.200); c.lineTo(0, -len / 2); c.lineTo(w * 2, -len / 2 + w * 2.200); c.stroke(); c.restore(); };
  let start, aim;
  return {
    canvas: out,
    print({ bands, colors, day, live, from, target }) {
      start = from; aim = target; g.fillStyle = '#efe9d6'; g.fillRect(0, 0, ...PAPER); g.drawImage(base, M, M, S, HT);
      g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(M, M, S, HT);
      // a frame of 500 ft steps
      const st = U * 500 / 5280; g.fillStyle = INK; for (let i = 0; i * st < S; i++) if (i % 2) { const w = Math.min(st, S - i * st); g.fillRect(M + i * st, M - 11, w, 11); g.fillRect(M + i * st, END, w, 11); } for (let i = 0; i * st < HT; i++) if (i % 2) { const h = Math.min(st, HT - i * st); g.fillRect(M - 11, M + i * st, 11, h); g.fillRect(M + S, M + i * st, 11, h); }
      // a grid of 1,000 ft squares
      g.strokeStyle = 'rgba(38,92,140,.34)'; g.lineWidth = 1.5; g.beginPath(); for (let i = 2 * st; i < S; i += 2 * st) { g.moveTo(M + i, M); g.lineTo(M + i, END); } for (let i = 2 * st; i < HT; i += 2 * st) { g.moveTo(M, M + i); g.lineTo(M + S, M + i); } g.stroke();
      // names
      const name = (t, x, y, r, s, col, w = 560) => { g.save(); g.translate(X(x), Y(y)); g.rotate(r); g.font = font(w, s, 'extra-expanded'); g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = 'rgba(239,233,214,.72)'; g.strokeText(t, 0, 0); g.fillStyle = col; g.fillText(t, 0, 0); g.restore(); };
      name('Rio Grande', .40, .345, -.36, 36, '#245f8c'); name('cottonwoods', .43, .425, -.5, 24, '#3f6b36'); name('orchard', -.142, .350, -.1, 24, '#3f6b36'); name('vineyard', .553, -.055, .1, 24, '#3f6b36');
      name('old fields', .165, .105, -.2, 24, '#6d6247'); name('west mesa', .24, -.215, -.12, 40, '#8d6f3c'); name('east mesa', 1.22, .515, .3, 32, '#8d6f3c'); name('dry wash', .76, .76, .5, 28, '#8d6f3c');
      const spot = (t, x, y) => { const p = X(x), q = Y(y); g.fillStyle = INK; g.fillRect(p - 5, q - 5, 10, 10); g.font = font(650, 25); g.textAlign = 'left'; g.lineWidth = 6; g.strokeStyle = 'rgba(239,233,214,.8)'; g.strokeText(t, p + 14, q + 8); g.fillText(t, p + 14, q + 8); };
      spot('chapel', ...MARKS.chapel); spot('pond', ...MARKS.pond); spot('round field', ...MARKS.round);
      // the target
      const x = X(aim[0]), y = Y(aim[1]); g.strokeStyle = RED; for (const [f, w] of [[250, 3], [500, 2]]) { g.lineWidth = w; g.setLineDash(f > 300 ? [9, 7] : []); g.beginPath(); g.arc(x, y, f / 5280 * U, 0, 7); g.stroke(); } g.setLineDash([]);
      g.lineWidth = 9; g.beginPath(); for (const k of [-1, 1]) { g.moveTo(x - 16, y - 16 * k); g.lineTo(x + 16, y + 16 * k); } g.stroke();
      // foot of the sheet
      const by = END + 30; g.fillStyle = INK; g.textAlign = 'left'; g.font = font(800, 38, 'extra-expanded'); g.fillText('Boxwind', M, by + 34); g.font = font(480, 20); g.fillText('The valley and both mesas. One square is 1,000 ft', M, by + 66);
      g.font = font(480, 19); g.fillText(live ? `Winds on ${day}, 7 am` : 'Sample winds', (M + S * .345), by + 14);
      bands.forEach((b, i) => { const bx = (M + S * .345) + i * 172; arrow(g, bx + 17, by + 52, (b.from + 180) * Math.PI / 180, 38, colors[i], 7); g.fillStyle = INK; g.font = font(750, 24); g.fillText(`${b.mph} mph`, bx + 48, by + 50); g.font = font(480, 18); g.fillText(`${b.ft.toLocaleString('en-US')} ft`, bx + 48, by + 72); });
      this.ink([]);
    },
    // track: [x, y, colour] points
    ink(track) {
      o.drawImage(sheet, 0, 0); o.lineCap = o.lineJoin = 'round';
      for (const [w, dark] of [[13, true], [7, false]]) for (let i = 1; i < track.length; i++) { const a = track[i - 1], b = track[i]; o.strokeStyle = dark ? INK : b[2]; o.lineWidth = w; o.beginPath(); o.moveTo(X(a[0]), Y(a[1])); o.lineTo(X(b[0]), Y(b[1])); o.stroke(); }
      o.fillStyle = '#efe9d6'; o.strokeStyle = INK; o.lineWidth = 4; o.beginPath(); o.arc(X(start[0]), Y(start[1]), 9, 0, 7); o.fill(); o.stroke();
    }
  };
}
