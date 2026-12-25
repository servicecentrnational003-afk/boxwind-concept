import { createView } from './view.js';
import { puffs } from './cloud.js';
import { winds, to } from './winds.js';
import * as sound from './sound.js';
import { createFlight } from './flight.js';

const $ = (s) => document.querySelector(s), stage = $('#stage'), burn = $('#burn'), label = $('#burn-t'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const LINES = ['Up is', 'how you', 'steer'], FIRE = .44;          // the burner lights here
// band centre and right edge on the standing balloon, bottom to top, in picture units
const BANDS = [[.730, .688, 'poppy'], [.806, .525, 'pink'], [.836, .402, 'marigold'], [.834, .285, 'mint'], [.794, .178, 'ultra']];

let W, H, D, tall, box, ext, img, view, held = false, p = 0, dir = 1, heat = 0, warm = 0, alt = 0, vel = 0, up = false, last = 0, tx, data, flight = null, rise = 0;   // rise: 0 on the field, .5 inside the cloud, 1 over the valley
const type = puffs.bind(null, LINES, (e) => `680 extra-expanded ${e}px Anybody`, .98, .012); let words;

function layout() {
  W = innerWidth; H = innerHeight; tall = W / H < 1; D = Math.min(devicePixelRatio || 1, tall ? 2 : 1.75, 2560 / Math.max(W, H)) * scale;
  stage.classList.toggle('tall', tall); stage.classList.toggle('wide', !tall);
  view.size(Math.round(W * D), Math.round(H * D)); frameBox();
  // headline: a cloud in the sky left of the balloon, clear of it when it stands
  words ??= type(); const x = tall ? 20 : Math.max(20, Math.min(56, W * .029));
  const size = tall ? Math.min((W - 2 * x) * .86 / words.w, H * .115) : Math.min((toX(.515) - x) / words.w, H * .185);
  tx = { x, size, y: tall ? Math.max(70, H * .088) : Math.max(86, H * .125) };
  view.cloud(words, x * D, tx.y * D, size * D); frameBox(); place(); flight?.layout();
}
function frameBox() {
  const a = W / H, A = 16 / 9;
  if (tall) {
    // the picture is lowered and the camera follows the balloon from the grass up
    const low = H - 246, high = tx ? tx.y + tx.size * 3.15 : 200, h = clamp(.772 * H / (low - high), 1.45, 2.3), w = h * a / A, c = .47 + (.683 - .47) * smooth(.42, .78, p); box = [clamp(c - w / 2, 0, 1 - w), (.897 - low / H * h) - alt * .7, w, h]; ext = [0, 0, .925, 1];
  } else {
    const v0 = .055, h = Math.min(.93, 1 - v0), w = h * a / A;
    if (w <= 1) { box = [Math.max(0, 1 - w), v0 - alt * .72, w, h]; ext = [0, 0, 1, 0]; }
    else { const e = Math.min(w - 1, .36), k = w - 1 > .36 ? 1.36 / w : 1, r = Math.min(.05, e * .28); box = [-(e - r), v0 + h * (1 - k) * .5 - alt * .72, w * k, h * k]; ext = [e - r, r, 1, 0]; }
  }
  img = box;
}
// picture units to screen, right of the stretched part
const toX = (u) => (u - img[0]) / img[2] * W, toY = (v) => (v - img[1]) / img[3] * H;

function place() {
  if (!data) return; const ol = $('#bands');
  if (tall) { ol.querySelectorAll('li').forEach((li) => li.style.transform = ''); return; }
  const lx = Math.min(toX(.875), W - 212), top = 112, bottom = H * .74, step = Math.min(84, (bottom - top - 40) / 4); let s = '';
  ol.classList.toggle('brief', W - lx < 235);
  BANDS.forEach(([x, y, c], i) => {
    const li = ol.children[4 - i], y1 = toY(y - alt), y0 = top + 34 + (4 - i) * step, x1 = toX(x) + 3, bend = Math.max(x1 + 6, lx - 30);
    li.style.transform = `translate(${lx + 14}px,${y0 - 19}px)`; s += `<path stroke="var(--${c})" d="M${x1} ${y1}L${bend} ${y0}H${lx + 4}"/>`;
  });
  $('#lines').innerHTML = s; $('#winds-t').style.cssText = `left:${lx + 14}px;top:${top - 34}px`; $('#verdict').style.cssText = `left:${lx + 14}px;top:${top + 34 + 4 * step + 34}px`;
}

function say() {
  if (rise > .5) { const s = flight.state, t = s !== 'air' ? 'Fly again' : held ? 'Burner on' : 'Hold to climb'; if (label.textContent !== t) label.textContent = t; return; }
  const t = up ? (held ? 'Burner on' : alt > .004 ? 'Hold to climb' : 'Hold to lift off') : held ? (p < FIRE ? 'Cold air first' : 'Now the flame') : p > .01 ? 'Keep holding' : 'Hold to inflate';
  if (label.textContent !== t) label.textContent = t;
}

// slower computers get fewer pixels; the words and buttons are not part of the canvas and stay sharp
let scale = 1, slow = [], odd = 0;
function pace(ms) {
  slow.push(ms); if (slow.length < 36) return; const mid = slow.sort((a, b) => a - b)[18]; slow = [];
  if (mid > 21 && scale > .75) { scale = Math.max(.75, scale - .125); layout(); }
}
function tick(now) {
  // at rest only the cloud drifts, half the refreshes are enough
  if (!rise && !held && (p === 0 || (up && alt === 0 && heat < .01)) && (odd ^= 1)) return requestAnimationFrame(tick);
  const gap = now - last, dt = Math.min(.05, gap / 1000 || 0); last = now; if ((held || rise) && gap < 200) pace(gap);
  if (rise > 0) { rise = Math.min(1, rise + dt / (calm ? .6 : 4.2)); if (rise >= .5) return over(now, dt); }
  if (!up) {
    const sp = held ? 1 / 7.2 : p > .86 ? 1 / 6 : p > 0 ? -1 / 15 : 0; dir = sp < 0 ? -1 : 1;
    p = clamp(p + sp * dt, 0, Math.max(p, view.loaded)); if (p >= .999) { p = 1; up = true; stage.classList.add('up'); }
  }
  const fire = smooth(FIRE - .015, FIRE + .05, p), want = held ? 1 : up || p < FIRE ? 0 : .0;
  heat += (want - heat) * (1 - Math.exp(-dt * (held ? 9 : 1.7)));
  if (up) {   // hot air lifts, cooling air sinks, the grass stops it
    warm += ((held ? 1 : 0) - warm) * (1 - Math.exp(-dt * (held ? .75 : .30)));
    vel += ((warm - .42) * .062 - vel * 1.15) * dt; if (alt > .10) { if (held && flight && data && !rise) leave(); if (!rise) vel -= (alt - .10) * 1.6 * dt; }
    if (rise) vel += .16 * dt * (1 + rise * 6);
    alt += vel * dt; if (alt < 0) { alt = 0; vel = Math.max(0, vel) * .2; }
  }
  frameBox();
  const flick = held ? 1 - .07 * Math.abs(Math.sin(now * .021) * Math.sin(now * .0137)) : 1, t = now / 1000, sway = Math.sin(t * .55) * .006 * smooth(0, .03, alt);
  // the flame travels with the mouth of the balloon while it swings up
  const s = smooth(FIRE, .8, p);
  view.draw({ f: view.index(p), dir, still: smooth(.955, 1, p), heat: heat * flick, fire, alt, puff: smooth(.1, .95, p), time: calm ? 3 : t % 3600, grow: p, sway, fx: .63 + .053 * s, fy: .83 - .06 * s - alt, box, ext });
  if (rise > 0) flight.fog(rise, calm ? 3 : t % 3600);
  sound.set(held && p < FIRE ? 1 : 0, held || rise ? fire : 0);
  stage.style.setProperty('--p', up ? 0 : p.toFixed(3)); stage.style.setProperty('--heat', heat.toFixed(2)); if (up) place(); say();
  requestAnimationFrame(tick);
}

// print the chart and lay out the panel while the visitor still looks at the field, so nothing stumbles inside the cloud
let laid = false;
function prepare() { if (laid || rise || !flight || !data) return; if (arrive) { arrive = false; history.replaceState(null, '', './'); up = true; p = 1; rise = .5; stage.classList.remove('arriving'); return; } flight.begin(data); flight.frame(3, .5, true); const f = $('#fly'); f.inert = true; laid = true; setTimeout(() => f.classList.add('rest'), 400); }   // drawn once almost invisibly, then put away
// into the headline's cloud and out above it
function leave() { rise = .001; stage.classList.add('rising'); }
function over(now, dt) {
  if (!stage.classList.contains('flying')) { stage.classList.add('flying'); stage.classList.remove('up'); if (!laid) flight.begin(data); laid = false; $('#fly').inert = false; $('#fly').classList.remove('rest'); }
  const t = calm ? 3 : now / 1000 % 3600; if (rise > .72) flight.step(dt, held && flight.state === 'air'); flight.frame(t, rise);
  stage.classList.toggle('there', rise > .8); sound.set(0, flight.heat); stage.style.setProperty('--heat', flight.heat.toFixed(2)); say(); requestAnimationFrame(tick);
}
const again = () => { stage.classList.remove('there'); held = false; rise = .5; flight.begin(data); };

const press = (v) => { if (v === held) return; held = v; stage.classList.toggle('on', v); if (v) sound.wake(); };
stage.addEventListener('pointerdown', (e) => {
  if (e.button || e.target.closest('a,.go-book,.next,.sound,#picks,#down,#chart')) return; if (rise > .5) { if (flight.state !== 'air') { if (e.target.closest('.burn')) again(); return; } if (flight.open && !e.target.closest('.burn')) return flight.shut(); } if (calm && !up) { p = .999; return; } if (calm && !rise) { if (flight && data) leave(); return; }
  try { stage.setPointerCapture(e.pointerId); } catch {} press(true);
});
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(n, () => press(false));
addEventListener('blur', () => press(false)); document.addEventListener('visibilitychange', () => press(false)); stage.addEventListener('contextmenu', (e) => e.preventDefault());
burn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (e.repeat) return; if (rise > .5 && flight.state !== 'air') again(); else if (calm && !up) p = .999; else if (calm && !rise) { if (flight && data) leave(); } else press(true); } });
burn.addEventListener('keyup', () => press(false)); burn.addEventListener('blur', () => press(false));
addEventListener('keydown', (e) => { if (rise < .8) return; const n = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (n) { e.preventDefault(); flight.nudge(n); } else if (e.key === 'Escape') flight.shut(); });
let wheel = 0; stage.addEventListener('wheel', (e) => { e.preventDefault(); if (rise > .8) { if (performance.now() - wheel > 260 && Math.abs(e.deltaY) > 3) { wheel = performance.now(); flight.nudge(e.deltaY < 0 ? 1 : -1); } } else if (up && !rise && flight && data && e.deltaY < 0) leave(); }, { passive: false });
$('#sound').addEventListener('click', (e) => { const on = sound.toggle(); e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.textContent = on ? 'Sound on' : 'Sound off'; });

// booking is the next page; #fly comes back from it straight into the cloud
for (const a of document.querySelectorAll('.go-book,.next')) a.addEventListener('click', (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); sound.set(0, 0); stage.classList.add('leaving'); setTimeout(() => location.href = a.href, calm ? 0 : 430); });
addEventListener('pageshow', (e) => { if (e.persisted) stage.classList.remove('leaving'); });
let arrive = location.hash === '#fly'; if (arrive) { stage.classList.add('arriving'); setTimeout(() => stage.classList.remove('arriving'), 20000); }
winds().then((d) => {
  data = d; const col = BANDS.map((b) => b[2]);
  $('#bands').innerHTML = d.bands.map((b, i) => `<li style="--c:var(--${col[i]})"><svg viewBox="0 0 30 30" aria-hidden="true"><g transform="rotate(${(b.from + 180) % 360} 15 15)"><path d="M15 27V4M6 13l9-9 9 9" fill="none" stroke="currentColor" stroke-width="4"/></g></svg><b>${b.mph} mph</b><small>${b.ft.toLocaleString('en-US')} ft<i>, blows ${to(b.from)}</i></small></li>`).reverse().join('');
  $('#when').textContent = d.live ? `${d.day}, 7 am` : 'a sample morning';
  const g = d.bands[0].mph; $('#verdict').textContent = d.live ? (g <= 8 ? `Good to fly: ${g} mph on the grass, our limit is 8.` : `Too windy: ${g} mph on the grass, our limit is 8.`) : 'The live forecast did not load, so these winds are an example.';
  if (view && W) place(); prepare();
});
try {
  await document.fonts.load('900 extra-expanded 100px Anybody', 'Up'); view = await createView($('#view'), innerWidth < 900 && innerHeight > innerWidth);
  layout(); addEventListener('resize', layout); view.ready.catch(() => { label.textContent = 'Pictures did not load'; }); requestAnimationFrame(tick);
  view.ready.then(() => createFlight(view, calm)).then((f) => { flight = f; prepare(); }).catch((e) => console.error(e));   // the valley is fetched after the first screen
  window.__bw = { get scale() { return scale; }, set: (o) => { if ('p' in o) { p = o.p; up = false; stage.classList.remove('up'); alt = vel = 0; } if ('hold' in o) press(o.hold); }, get: () => ({ p, up, alt, heat, loaded: view.loaded, rise, flight: flight?.state ? flight.test.get() : !!flight }), view, get flight() { return flight; }, go: (r = 1) => { up = true; p = 1; rise = r; } };
} catch (e) { console.error(e); document.documentElement.classList.add('plain'); }
