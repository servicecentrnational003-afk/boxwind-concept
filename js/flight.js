// The flight: no steering, only heights. Climb or sink until the wind there goes your way, then come down by the cross.
import { createSky, FEET, WORLD, land as inland } from './sky.js';
import { createChart, INNER, PAPER } from './chart.js';
import { to } from './winds.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const COL = ['poppy', 'pink', 'marigold', 'mint', 'ultra'], INKS = ['#d8342f', '#e4577c', '#e08a0c', '#7f9a55', '#4a52d6'];
const FIELDS = [[.272, .165], [.455, .168], [.690, .392], [.335, .150], [.735, .440], [.968, .3015], [1.180, .285], [.600, -.130], [.164, .748], [-.141, .179]];     // open grass in the photos
const DIALS = [[259.4, 204.1], [601.4, 204.6], [941, 203.5]], $ = (s) => document.querySelector(s);
const load = async (src) => { for (let n = 0; ; n++) try { const i = new Image(); i.src = src; await i.decode(); return i; } catch (e) { if (n > 3) throw e; await new Promise((r) => setTimeout(r, 400 * 2 ** n)); } };

export async function createFlight(view, calm) {
  const [val, riv, crn, map, cld, lnd] = await Promise.all(['valley', 'river', 'crown', 'map', 'clouds', 'land', 'panel'].map((n) => load(`img/${n}.webp`)));
  const sky = createSky(view), chart = createChart(map); sky.put('val', val); sky.put('riv', riv); sky.put('lnd', lnd); sky.put('crn', crn); sky.put('cld', cld); sky.put('pap', chart.canvas); sky.warm();
  // the same mask tells the landing what lies under the basket
  const MW = 1024, MH = 680, mc = document.createElement('canvas'); mc.width = MW; mc.height = MH; const mx = mc.getContext('2d', { willReadFrequently: true }); mx.drawImage(riv, 0, 0, MW, MH); const land = mx.getImageData(0, 0, MW, MH).data;
  const under = (x, y) => { const i = (clamp(Math.round((y - WORLD[1]) / WORLD[3] * MH), 0, MH - 1) * MW + clamp(Math.round((x - WORLD[0]) / WORLD[2] * MW), 0, MW - 1)) * 4; return land[i] > 128 ? 'river' : land[i + 2] > 128 ? 'woods' : 'grass'; };

  const ui = { fly: $('#fly'), rays: $('#rays'), picks: $('#picks'), aim: $('#aim'), chart: $('#chart'), down: $('#down'), say: $('.say'), burn: $('#burn-t'), nums: null };
  let W, H, tall, data, bands, dirs, top, k, pos, aim, truck, h, vel, auto, track, off, state = 'off', map01 = 0, open = false, cam, span, heat = 0, el = 0, miss = 0, inked = 0, tags = [], turn = 0, near = 0, said = '', flock = null, flown = 0;
  const ftOf = (h) => h <= 0 ? (1 + h) * bands[0].ft : mix(bands[Math.min(3, Math.floor(h))].ft, bands[Math.min(3, Math.floor(h)) + 1].ft, h - Math.min(3, Math.floor(h)));
  const windAt = (h) => { const i = clamp(Math.floor(h), 0, 3), t = clamp(h - i), a = dirs[i], b = dirs[i + 1]; return [mix(a[0] * a[2], b[0] * b[2], t), mix(a[1] * a[2], b[1] * b[2], t)]; };   // world units per second

  // a start and a cross that today's winds can join: some seconds on one height, then some on another
  function lay() {
    let best = null;
    for (const T of FIELDS) for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      if (i === j) continue; const a = dirs[i], b = dirs[j], cross = Math.abs(a[0] * b[1] - a[1] * b[0]);
      for (const la of [.2, .32, .46, .62]) for (const lb of [.16, .28, .42]) {
        const S = [T[0] - a[0] * la - b[0] * lb, T[1] - a[1] * la - b[1] * lb], E = [S[0] + a[0] * la, S[1] + a[1] * la], M = [S[0] + a[0] * la / 2, S[1] + a[1] * la / 2], N = [(E[0] + T[0]) / 2, (E[1] + T[1]) / 2], in0 = Math.min(...[S, E, M, N].map((p) => inland(...p)));
        if (in0 < .1) continue;
        const sc = cross * 2 + (la + lb) * 1.3 - Math.abs(la / a[2] + lb / b[2] - 40) * .02 - (j > i ? .15 : 0) - Math.max(0, .2 - in0) * 5; if (!best || sc > best.sc) best = { sc, S, T };
      }
    }
    return best || { S: [.5, .28], T: FIELDS[0] };
  }
  function begin(d) {
    data = d; bands = d.bands; top = Math.max(...bands.map((b) => b.mph)); k = clamp(FEET / 13 / (Math.max(top, 6) * 1.467), 8, 40);
    dirs = bands.map((b) => { const r = (b.from + 180) * Math.PI / 180; return [Math.sin(r), -Math.cos(r), Math.max(b.mph, 1) * 1.467 * k / FEET]; });
    const L = lay(); pos = L.S.slice(); aim = L.T; const a = Math.atan2(aim[1] - pos[1], aim[0] - pos[0]); truck = [aim[0] + .016, aim[1] + .010, -.4]; void a;
    h = 2.4; vel = 0; auto = 2; track = [[pos[0], pos[1], INKS[2]]]; off ??= bands.map(() => [0, 0]); cam = null; open = false; map01 = 0; el = 0; heat = 0; near = 0; state = 'air'; inked = 0; flock = null; flown = 4;
    chart.print({ bands, colors: INKS, day: d.day, live: d.live, from: pos.slice(), target: aim }); sky.put('pap', chart.canvas, false);
    ui.picks.innerHTML = bands.map((b, i) => `<button type="button" data-i="${i}" style="--c:var(--${COL[i]})" aria-label="Go to ${b.ft.toLocaleString('en-US')} feet, the wind there blows ${to(b.from)} at ${b.mph} miles an hour"><b>${b.mph} mph</b><small>${b.ft.toLocaleString('en-US')} ft</small></button>`).join('');
    tags = [...ui.picks.children].map((e) => ({ e, x: 0, y: 0 })); ui.rays.innerHTML = COL.map((c) => `<path stroke="var(--${c})"/>`).join(''); dials(); ui.fly.hidden = false; layout();
  }
  // needles and numbers on the photographed panel
  function dials() {
    const tick = (n, a0, a1, big) => { let s = ''; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180, r = i % big ? 97 : 90; s += `M${Math.sin(a) * 105} ${-Math.cos(a) * 105}L${Math.sin(a) * r} ${-Math.cos(a) * r}`; } return `<path d="${s}" stroke="#e6eef0" stroke-width="3" opacity=".75"/>`; };
    const lim = Math.ceil(bands[4].ft / 1000) * 1000, ang = (ft) => -140 + 280 * clamp(ft / lim), P = (a, r) => [Math.sin(a * Math.PI / 180) * r, -Math.cos(a * Math.PI / 180) * r];
    const arcs = bands.map((b, i) => { const lo = ang(i ? (bands[i - 1].ft + b.ft) / 2 : 0) + 1, hi = ang(i < 4 ? (bands[i + 1].ft + b.ft) / 2 : lim) - 1, a = P(lo, 98), c = P(hi, 98); return `<path d="M${a}A98 98 0 ${hi - lo > 180 ? 1 : 0} 1 ${c}" fill="none" stroke="var(--${COL[i]})" stroke-width="13"/>`; }).join('');
    const num = (t, a, r) => { const p = P(a, r); return `<text x="${p[0]}" y="${p[1] + 9}" class="n">${t}</text>`; };
    const needle = (id, c = '#ffb45e') => `<g id="${id}"><path d="M-4 16L-2.500 -80L0 -86L2.500 -80L4 16Z" fill="${c}"/><circle r="9" fill="${c}"/></g>`;
    let ths = ''; for (let t = 1; t < lim / 1000; t++) ths += num(t, ang(t * 1000), 68);
    $('#dials').innerHTML = [`${arcs}${ths}${needle('n-ft')}<text y="60" class="v" id="v-ft"></text><text y="84" class="u">feet</text>`,
      `${tick(20, -230, 50, 5)}<text y="-44" class="u">up</text><text x="-68" y="-8" class="n">0</text>${needle('n-up')}<text y="60" class="v" id="v-up"></text><text y="84" class="u">ft a minute</text>`,
      `${tick(36, 0, 360, 9)}${num('N', 0, 78)}${num('E', 90, 79)}${num('S', 180, 78)}${num('W', 270, 79)}<g id="n-to"><path d="M0 -100L21 -56Q0 -66 -21 -56Z" fill="var(--now,#ffb45e)" stroke="#12304f" stroke-width="5" paint-order="stroke"/></g><text y="10" class="v" id="v-mph"></text><text y="34" class="u">mph</text>`]
      .map((s, i) => `<g transform="translate(${DIALS[i]})">${s}<ellipse cx="-28" cy="-52" rx="66" ry="38" transform="rotate(-32 -28 -52)" fill="url(#shine)"/></g>`).join('') + '<defs><linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".20"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>';
    ui.nums = Object.fromEntries(['n-ft', 'n-up', 'n-to', 'v-ft', 'v-up', 'v-mph'].map((i) => [i, document.getElementById(i)])); ui.lim = lim;
  }
  function layout() { W = innerWidth; H = innerHeight; tall = W / H < 1; }
  const set = (e, t) => { if (e.textContent !== t) e.textContent = t; };

  function step(dt, held) {
    const wasAir = state === 'air';
    if (wasAir) {
      if (held) auto = null;
      const want = held ? .95 : auto != null ? clamp((auto - h) * 1.7, -.8, .9) : h > .2 ? -.46 : -.36; vel += (want - vel) * (1 - Math.exp(-dt * 2.2));
      const f0 = ftOf(h); h += vel * dt; if (h > 4.12) { h = 4.12; vel = Math.min(vel, 0); }
      const w = windAt(h), calmer = smooth(-1, -.35, h); pos[0] += w[0] * calmer * dt; pos[1] += w[1] * calmer * dt; el += dt * k;
      heat += (((held || (auto != null && vel > .18)) ? 1 : 0) - heat) * (1 - Math.exp(-dt * 6)); miss = Math.hypot(pos[0] - aim[0], pos[1] - aim[1]) * FEET;
      step.climb = mix(step.climb || 0, (ftOf(Math.max(-1, h)) - f0) / Math.max(dt, .001) * 60 / k, 1 - Math.exp(-dt * 5));
      const l = track[track.length - 1]; if (Math.hypot(pos[0] - l[0], pos[1] - l[1]) > .004) track.push([pos[0], pos[1], INKS[clamp(Math.round(h), 0, 4)]]);
      if (h <= -1) { h = -1; vel = 0; step.climb = 0; heat = 0; state = 'down'; const u = under(...pos); miss = Math.hypot(pos[0] - aim[0], pos[1] - aim[1]) * FEET; near = miss < 260 ? 2 : u === 'grass' ? 1 : 0; step.place = u; ui.fly.classList.add('landed'); }
      if (inland(...pos) < -.004) { state = 'lost'; ui.fly.classList.add('landed'); open = false; }
    } else { heat *= Math.exp(-dt * 4); vel = 0; }
    // the crew drives over to wherever you came down
    if (state === 'down') { const d = [pos[0] - truck[0], pos[1] - truck[1]], n = Math.hypot(...d); if (n > .024) { const v = Math.min(.05, n * .8) * dt / n; truck[0] += d[0] * v; truck[1] += d[1] * v; let a = -Math.atan2(d[1], d[0]) - truck[2]; a = Math.atan2(Math.sin(a), Math.cos(a)); truck[2] += a * (1 - Math.exp(-dt * 4)); } }
    for (let i = 0; i < 5; i++) { const s = calm ? 0 : dt * (state === 'air' ? 1 : .25); off[i][0] += dirs[i][0] * dirs[i][2] * s; off[i][1] += dirs[i][1] * dirs[i][2] * s; }
    // now and then cranes cross the picture, each time from another side
    if (!calm && span) { flown += dt; if (!flock && flown > 9) { const a = (Math.random() < .5 ? 0 : Math.PI) + (Math.random() - .5) * 1.1, o = (Math.random() < .5 ? -1 : 1) * (.20 + Math.random() * .12) * Math.min(1, H / W); flock = { a, v: .115 * span, d: [Math.cos(a), Math.sin(a)], left: 15.500, p: [pos[0] - Math.cos(a) * .80 * span - Math.sin(a) * o * span, pos[1] - Math.sin(a) * .80 * span + Math.cos(a) * o * span] }; }
      if (flock) { const w = state === 'air' ? windAt(h) : [0, 0]; flock.p[0] += (flock.d[0] * flock.v + w[0]) * dt; flock.p[1] += (flock.d[1] * flock.v + w[1]) * dt; if ((flock.left -= dt) < 0) { flock = null; flown = 0; } } }
    map01 = clamp(map01 + (open ? 1 : -1) * dt / (calm ? .01 : 1.25)); if (map01 > 0 && track.length !== inked && (performance.now() - (step.t || 0) > 220)) { inked = track.length; step.t = performance.now(); chart.ink(track); sky.put('pap', chart.canvas, false); }
  }

  const WORDS = {
    down: () => near === 2 ? [miss < 70 ? 'On the cross.' : `On the grass, ${Math.round(miss / 10) * 10} ft from the cross.`, 'The crew already has the coffee out.'] : near === 1 ? [`Down in a field, ${Math.round(miss / 50) * 50} ft from the cross.`, 'The truck is on its way to you.'] : step.place === 'river' ? ['Wet feet.', `The Rio Grande is shallow here. The cross was ${Math.round(miss / 50) * 50} ft away.`] : ['In the cottonwoods.', `A real pilot would have climbed again. The cross was ${Math.round(miss / 50) * 50} ft away.`],
    lost: () => ['The wind took you out of the valley.', 'Change height sooner and the next wind brings you back.']
  };
  function frame(t, r, quiet) {   // quiet: place the panel and the tags, draw nothing
    // picture: balloon in the middle, wider the higher we are; with the chart open the whole sheet fits
    const e = (h + 1) / 5, m = map01 * map01 * (3 - 2 * map01), C = tall ? [.5, .37] : [.5, .435], f = tall ? Math.max(.38, W / H / 1.9) : 1, asp = H / W, want = mix(.335, 1, smooth(0, 1, e)) * f * mix(1, 1, r);
    span = span == null || !cam ? want : mix(span, want, .12); if (!cam) cam = [0, 0]; const free = [pos[0] - (C[0] - .5) * span, pos[1] - (C[1] - .5) * span * asp];
    // the sheet: [left, top, width, height] in screen px
    const bx = tall ? [12, 74, W - 24, H - 74 - 330] : [Math.min(W * .30, 470), 66, W - Math.min(W * .30, 470) - Math.max(20, W * .026), H - 66 - 22], q = Math.min(bx[2] / PAPER[0], bx[3] / PAPER[1]), sw = PAPER[0] * q, shh = PAPER[1] * q, sx = bx[0] + (bx[2] - sw) / 2, sy = bx[1] + (bx[3] - shh) / 2;
    const ms = W / (INNER[2] * sw), ml = [sx + INNER[0] * sw, sy + INNER[1] * shh], mapCam = [(W / 2 - ml[0]) / W * ms, (H / 2 - ml[1]) / W * ms];
    const S = Math.exp(mix(Math.log(span), Math.log(ms), m)), c = [mix(free[0], mapCam[0], m), mix(free[1], mapCam[1], m)], cw = [c[0], c[1], S, S * asp];
    const scr = (x, y) => [((x - c[0]) / S + .5) * W, ((y - c[1]) / (S * asp) + .5) * H], b = scr(...pos);
    const R = mix(mix(.0150 / (.335 * f) * W, tall ? W * .255 : Math.min(W * .094, H * .20), Math.pow(e, .8)), tall ? 30 : 38, m) * (state === 'lost' ? .8 : 1);
    turn = calm ? 0 : Math.sin(t * .23) * .10 + pos[0] * .5; const pk = ui.chart.getBoundingClientRect(), from = [(pk.left + pk.width / 2) / W, (pk.top + pk.height / 2) / H, pk.width / W, pk.height / H];
    const hi = clamp(ftOf(h) / bands[4].ft);
    if (!quiet) sky.draw({ cam: cw, wind: dirs.flatMap((d, i) => [d[0], d[1], off[i][0], off[i][1]]), lay: bands.map((x) => x.ft / bands[4].ft), time: t, high: hi, idx: h, bal: [pos[0], pos[1], .0145, hi], aim, truck, flock: flock && m < .01 ? [...flock.p, -flock.a, 1] : [0, 0, 0, 0], dim: m, map: map01, from, flat: [(sx + sw / 2) / W, (sy + shh / 2) / H, sw / W, shh / H], at: [b[0] / W, b[1] / H, R / W, R / H], turn, heat: heat * (1 - .08 * Math.abs(Math.sin(t * 21) * Math.sin(t * 13.7))) });
    if (r < 1 && !quiet) sky.fog(r, { cam: cw, wind: dirs.flatMap((d) => [d[0], d[1], 0, 0]), lay: [0, 0, 0, 0, 0], time: t, high: hi });
    overlay(b, R, scr, m, quiet);
  }
  function overlay(b, R, scr, m, quiet) {
    const act = clamp(Math.round(h), 0, 4), paths = ui.rays.children, show = 1 - smooth(0, .35, m), free = state === 'air' ? show : 0;
    ui.rays.style.opacity = free; ui.picks.style.opacity = tall ? (state === 'air' ? 1 : 0) : free; ui.picks.style.pointerEvents = (tall ? state === 'air' : free > .5) ? '' : 'none';
    // rays start at the edge of the crown and point where each wind goes, longer for a faster one
    const unit = Math.min(W, H) * (tall ? .13 : .13);
    tags.forEach((T, i) => {
      const d = dirs[i], on = i === act, L = 16 + unit * (.25 + .75 * bands[i].mph / top), x0 = b[0] + d[0] * (R + 9), y0 = b[1] + d[1] * (R + 9), x1 = x0 + d[0] * L, y1 = y0 + d[1] * L, w = on ? 9 : 4, n = on ? 13 : 8;
      paths[i].setAttribute('d', `M${x0} ${y0}L${x1} ${y1}M${x1 - d[0] * n - d[1] * n} ${y1 - d[1] * n + d[0] * n}L${x1} ${y1}L${x1 - d[0] * n + d[1] * n} ${y1 - d[1] * n - d[0] * n}`); paths[i].setAttribute('stroke-width', w);
      T.e.classList.toggle('now', on && state === 'air'); T.e.classList.toggle('goal', auto === i); if (tall) return;
      T.w ??= T.e.offsetWidth; T.hh ??= T.e.offsetHeight; T.x = x1 + d[0] * (T.w / 2 + 14); T.y = y1 + d[1] * (T.hh / 2 + 14);
    });
    if (!tall) {
      for (let n = 0; n < 24; n++) for (let i = 0; i < 5; i++) { const A = tags[i];
        for (let j = i + 1; j < 5; j++) { const B = tags[j], ox = (A.w + B.w) / 2 + 8 - Math.abs(A.x - B.x), oy = (A.hh + B.hh) / 2 + 7 - Math.abs(A.y - B.y); if (ox > 0 && oy > 0) { if (oy < ox) { const s = (A.y < B.y ? -1 : 1) * oy / 2; A.y += s; B.y -= s; } else { const s = (A.x < B.x ? -1 : 1) * ox / 2; A.x += s; B.x -= s; } } }
        A.x = clamp(A.x, A.w / 2 + 12, W - A.w / 2 - 12); A.y = clamp(A.y, 84 + A.hh / 2, H - 218); }
      tags.forEach((T, i) => { T.sx = T.sx == null ? T.x : mix(T.sx, T.x, .25); T.sy = T.sy == null ? T.y : mix(T.sy, T.y, .25); T.e.style.transform = `translate(${T.sx - T.w / 2}px,${T.sy - T.hh / 2}px)`; });
    }
    // the cross: a name beside it, or an arrow at the edge of the screen
    const x = scr(...aim), edge = tall ? [20, 186, W - 20, H - 318] : [30, 88, W - 30, H - 196], inside = x[0] > edge[0] && x[0] < edge[2] && x[1] > edge[1] && x[1] < edge[3], ft = `${(Math.round(miss / (miss > 1000 ? 100 : 10)) * (miss > 1000 ? 100 : 10)).toLocaleString('en-US')} ft`;
    ui.aim.style.opacity = state === 'air' && m < .5 ? 1 - m * 2 : 0; set(ui.aim.lastElementChild, inside ? `Land here, ${ft}` : `The cross, ${ft}`); ui.aim.classList.toggle('far', !inside);
    const dx = x[0] - b[0], dy = x[1] - b[1]; let ax = x[0], ay = x[1] - 26; if (!inside) { const q = Math.min(dx > 0 ? (edge[2] - b[0]) / dx : dx < 0 ? (edge[0] - b[0]) / dx : 9, dy > 0 ? (edge[3] - b[1]) / dy : dy < 0 ? (edge[1] - b[1]) / dy : 9); ax = b[0] + dx * q; ay = b[1] + dy * q; }
    const aw = ui.aim.offsetWidth, ah = ui.aim.offsetHeight; ui.aim.style.transform = tall ? 'translate(16px,74px)' : `translate(${clamp(ax - aw / 2, 12, W - aw - 12)}px,${clamp(ay - (inside ? ah : ah / 2), 70, H - 150)}px)`; ui.aim.firstElementChild.style.transform = `rotate(${Math.atan2(dx, -dy)}rad)`;
    ui.chart.classList.toggle('out', map01 > .03); ui.fly.classList.toggle('reading', open); ui.chart.setAttribute('aria-expanded', open);
    // panel
    const ft0 = ftOf(h), up1 = Math.abs(step.climb || 0) < 25 ? 0 : step.climb, cl = clamp(up1, -1000, 1000), w = windAt(h), sp = Math.hypot(...w) / k * FEET / 1.467 * (state === 'air' ? smooth(-1, -.35, h) : 0), N = ui.nums;
    N['n-ft'].setAttribute('transform', `rotate(${-140 + 280 * clamp(ft0 / ui.lim)})`); N['n-up'].setAttribute('transform', `rotate(${cl * .14 - 90})`); N['n-to'].setAttribute('transform', `rotate(${Math.atan2(w[0], -w[1]) * 57.2958})`); N['n-to'].style.setProperty('--now', `var(--${COL[act]})`);
    set(N['v-ft'], (Math.round(ft0 / 10) * 10).toLocaleString('en-US')); set(N['v-up'], (Math.round(up1 / 10) * 10 || 0).toLocaleString('en-US').replace('-', '−')); set(N['v-mph'], `${Math.round(sp)}`);
    if (quiet) return;
    // words
    let line; if (state !== 'air') { const [a, c] = WORDS[state](); line = `<b>${a}</b> ${c}`; }
    else { const d = [aim[0] - pos[0], aim[1] - pos[1]], n = Math.hypot(...d), good = dirs.map((q) => (q[0] * d[0] + q[1] * d[1]) / n), best = good.indexOf(Math.max(...good)), where = to((Math.atan2(d[0], -d[1]) * 57.2958 + 540) % 360);
      line = n * FEET < 420 ? '<b>You are over the meadow.</b> Come down now.' : el < 40 * k / 10 ? `<b>Land on the white cross,</b> ${where} of you. Pick the wind that goes there. One second here is ${Math.round(k)} in the air.` : good[act] > .8 ? `<b>Good wind.</b> It takes you ${to(bands[act].from)}, towards the cross.` : good[best] > .35 ? `<b>Wrong way.</b> The wind at ${bands[best].ft.toLocaleString('en-US')} ft goes closer to the cross.` : reach(d) ? '<b>No wind goes straight there.</b> Use two, one after the other.' : '<b>The cross is upwind now.</b> No height goes back to it today. Come down where the grass is open.'; }
    if (line !== said) { said = line; ui.say.innerHTML = line; }
  }
  // can any two winds, one after the other, still bring us there?
  const reach = (d) => dirs.some((a, i) => dirs.some((b, j) => { const D = a[0] * b[1] - a[1] * b[0]; if (j <= i || Math.abs(D) < .05) return false; return (d[0] * b[1] - d[1] * b[0]) / D >= 0 && (a[0] * d[1] - a[1] * d[0]) / D >= 0; }));
  const aimAt = (i) => { if (state !== 'air') return; auto = clamp(i, -1.3, 4); };
  ui.picks.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) aimAt(+b.dataset.i); });
  ui.down.addEventListener('click', () => aimAt(-1.3)); ui.chart.addEventListener('click', () => { if (state !== 'lost') { open = !open; inked = -1; } });
  return {
    begin(d) { ui.fly.classList.remove('landed'); tags = []; span = null; said = ''; begin(d); }, layout, step, frame, get state() { return state; }, get heat() { return heat; }, get open() { return open; }, shut() { open = false; },
    nudge(n) { if (state === 'air') aimAt((auto ?? Math.round(h)) + n < 0 ? -1.3 : Math.round(auto ?? h) + n); },
    fog(r, t) { sky.fog(r, { cam: [.5, .28, .7, .4], wind: new Array(20).fill(0), lay: [0, 0, 0, 0, 0], time: t, high: 0 }); },
    test: { set: (o) => { if (o.cranes) { flown = 99; flock = null; } if (o.pos) pos = o.pos; if ('h' in o) { h = o.h; auto = o.h; vel = 0; } if ('auto' in o) auto = o.auto; if ('open' in o) open = o.open; if ('map' in o) map01 = o.map; }, winds: () => dirs.map((d) => [d[0] * d[2], d[1] * d[2]]), get: () => ({ state, h, flock: flock && flock.p, span, pos, aim, miss, auto, near, track: track?.length, k, open }) }
  };
}
