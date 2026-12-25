import { createField, TURNS, clamp, smooth, mix } from './field.js';
import { createLetters } from './letters.js';
import { createSky } from './sky.js';
import { createBasket } from './basket.js';
import { puffs } from './cloud.js';
import { mornings, to, NAMES, LIMIT } from './winds.js';
import * as sound from './sound.js';

const $ = (s) => document.querySelector(s), stage = $('#stage'), burn = $('#burn'), label = $('#burn-t'), say = $('#say'), back = $('#back'), slip = $('#slip'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const SEAT = 285, CAMH = 1.12, FRONT = 6, BACK = 8.3, wait = (ms) => new Promise((r) => setTimeout(r, ms));
let W, H, D, tall, field, sky, valley = null, letters, words, live = true, days = [], els = [], pick = -1, over = -1, step = 'field', scale = 1;
let open = calm ? 1 : .5, k = 0, kTo = 0, rise = 0, held = false, hold = 0, heat = 0, panX = 0, panTo = 0, last = 0, layoutSky = null, basketAt = null, foc, gap;
const load = (f) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(f)); i.src = f; });
const from = (d) => NAMES[Math.round(d / 45) % 8], clock = (t, add = 0) => { const [h, m] = t.split(':').map(Number), v = h * 60 + m + add; return `${(v / 60 | 0) % 12 || 12}:${String(v % 60).padStart(2, '0')} am`; };
const html = (big, small) => { say.innerHTML = ''; const b = document.createElement('b'); b.textContent = big; say.append(b, small); };

function layout() {
  W = innerWidth; H = innerHeight; tall = W / H < 1; D = Math.min(devicePixelRatio || 1, tall ? 2 : 1.75, 2400 / Math.max(W, H)) * scale; stage.classList.toggle('tall', tall); stage.classList.toggle('wide', !tall);
  field.size(Math.round(W * D), Math.round(H * D));
  const px = tall ? Math.min(W * .40, H * .205) : Math.min(W * .122, H * .285); foc = px * FRONT; gap = tall ? px * .66 : Math.min(W * .090, px * 1.05);
  days.forEach((d, i) => { d.z = i % 2 ? BACK : FRONT; d.x = (i - (days.length - 1) / 2) * gap * d.z / foc; d.turn = TURNS[i]; });
  words ??= puffs(['Pick a', 'morning'], (e) => `680 extra-expanded ${e}px Anybody`, .98, .012);
  const x = tall ? 20 : Math.max(20, Math.min(56, W * .029)), size = tall ? Math.min((W - 2 * x) * .74 / words.w, H * .085) : Math.min(W * .28 / words.w, H * .112); letters.place(words, x * D, (tall ? Math.max(66, H * .085) : Math.max(74, H * .105)) * D, size * D);
  // the basket, the people round it and the slip
  const r = 757 / 1200; let bw, bx, by, s, places;
  if (tall) {
    const slipH = slip.offsetHeight, low = 170, top = 62, room = H - top - low - slipH - 14; bw = Math.min(W - 40, (room * .60) / r); by = top + bw * r / 2; bx = W / 2; s = Math.min(W / 4.05, (room - bw * r) / 1.75, 104);
    places = Array.from({ length: 8 }, (_, i) => [W / 2 + (i % 4 - 1.5) * (W - 14) / 4, by + bw * r / 2 + s * .50 + (i >> 2) * s * .84 + 4, (i * 37 % 11 - 5) * 1.6]); Object.assign(slip.style, { left: '14px', width: W - 28 + 'px', top: H - low - slipH + 'px', right: 'auto', transform: '' });
  } else {
    const sw = clamp(W * .21, 300, 350), left = W * .025, mid = W - sw - W * .045; bw = Math.min(W * .37, (H - 150) / r * .86, 700); s = Math.min(bw * .205, 142); bx = Math.max(left + s * 2.15 + bw / 2 + 22, (left + s * 2 + mid) / 2); if (bx + bw / 2 > mid - 14) { bw = (mid - 14 - left - s * 2.15 - 22); bx = mid - 14 - bw / 2; } by = Math.max(74 + bw * r / 2, H * .45);
    const y0 = Math.max(74 + s * .5, H * .16); places = Array.from({ length: 8 }, (_, i) => [left + s * (.52 + (i % 2) * 1.02) + (i >> 1) % 2 * s * .10, y0 + (i >> 1) * Math.min(s * 1.0, (H - 186 - s * .44 - y0) / 3) + (i % 2) * s * .16, (i * 37 % 11 - 5) * 2.2]);
    Object.assign(slip.style, { left: W - sw - W * .03 + 'px', width: sw + 'px', top: Math.max(66, H * .47 - slip.offsetHeight / 2) + 'px' }); slip.style.setProperty('--turn', '1.6deg');
  }
  Object.assign($('#basket').style, { left: bx - bw / 2 + 'px', top: by - bw * r / 2 + 'px', width: bw + 'px', height: bw * r + 'px' }); basketAt = [bx, by, bw]; cargo.layout(places, s);
}
// the camera: k 0 on the grass, 1 straight above the chosen balloon; rise lifts it away
function scene() {
  const d = days[pick] || { x: 0, z: FRONT }, a = k * k * (3 - 2 * k), hy = tall ? .40 : .455, up = smooth(0, .5, k), to2 = smooth(.05, .85, k), h0 = mix(mix(CAMH, 5.2, up), 2.35, smooth(.55, 1, k)), go = smooth(0, .5, rise), lean = d.lean || 0;
  const eye = [mix(panX, d.x, smooth(0, .7, k)), h0 + go * go * 11, mix(0, d.z, to2)], look = Math.atan2(eye[1] - .62, Math.max(0, d.z - eye[2])), mid = [mix(W / 2, basketAt[0], a), mix(H * hy, basketAt[1], a)];
  const big = Math.max(3.1, 2.42 * W / foc, 2.42 * H / foc * 1.78 * 1.05); return { W, H, foc, hor: hy, ref: CAMH, eye, mid, pit: look * smooth(0, .42, k), day: smooth(.25, 1, k), big, org: [d.x + (W / 2 - basketAt[0]) / foc * 2.35, d.z - (H / 2 - basketAt[1]) / foc * 2.35] };
}
const bend = (d) => { const a = (d.from + 180) * Math.PI / 180, side = -Math.cos(a); return (Math.sign(side) || 1) * Math.max(.45, Math.abs(side)) * d.mph / LIMIT * .62; };   // we look east: north is on the left

function tick(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0), ms = now - last, t = calm ? 3 : now / 1000 % 3600; last = now; if (ms < 200 && !shown) pace(ms);
  if (open < 1) open = Math.min(1, open + dt / 3.4);
  k += clamp(kTo - k, -dt / (calm ? .05 : 2.3), dt / (calm ? .05 : 2.9)); panX += (panTo - panX) * (1 - Math.exp(-dt * 6));
  if (step === 'basket' && !rise) { const can = ready(); hold = clamp(hold + (held && can ? dt / (calm ? .3 : 2.1) : -dt * 1.6)); if (hold >= 1) depart(); }
  if (rise > 0) rise = Math.min(1, rise + dt / (calm ? .5 : 6.2));
  heat += ((held && step === 'basket' ? 1 : 0) - heat) * (1 - Math.exp(-dt * 8)); sound.set(0, step === 'field' ? .10 * (pick >= 0 && awake ? days[pick].heat : 0) : Math.max(heat, rise > 0 && rise < .8 ? .55 : 0));
  stage.style.setProperty('--heat', Math.max(heat, 0).toFixed(2)); stage.style.setProperty('--p', step === 'basket' ? hold.toFixed(3) : 0);
  const s = scene(), flick = calm ? 1 : 1 - .09 * Math.abs(Math.sin(t * 13) * Math.sin(t * 8.3));
  for (const [i, d] of days.entries()) {
    const want = i === pick ? (d.ok ? 1 : .3) : i === over ? .30 : 0; d.heat = (d.heat || 0) + (want - (d.heat || 0)) * (1 - Math.exp(-dt * (want > (d.heat || 0) ? 3.2 : 2.2)));
    d.lean = bend(d) * (1 - smooth(.3, .75, k) * (i === pick)) + (calm ? 0 : Math.sin(t * (.6 + d.mph * .09) + i * 1.7) * (.012 + d.mph * .0035)); d.down = d.ok ? 0 : (bend(d) > 0 ? 1 : -1);
    const mine = i === pick, r = rise; if (mine) d.y = s.eye[1] > 2.4 && rise ? (s.eye[1] - 2.35) * .95 : 0; d.fade = mine ? 1 - smooth(.74, .95, k) + smooth(.02, .11, r) : 1 - smooth(.72, .95, k);
  }
  const still = k === 1 && kTo === 1 && !rise && shown === `${W} ${H} ${D}`; if (k === 1 && !rise) shown = `${W} ${H} ${D}`; else shown = '';
  if (still) { lift(s); return requestAnimationFrame(tick); }
  if (rise < .5) field.draw(s, days.map((d) => ({ ...d, heat: d.heat * flick })), D);
  if (k < .5 && rise === 0) { const f = days[pick], p = f ? field.project(s, f.x, .7, f.z) : [W * .6, H * .5]; letters.draw({ grow: calm ? 1 : smooth(.5, 1, open), puff: 1, time: t, heat: f ? f.heat * .75 * flick : 0, fx: p[0] / W, fy: p[1] / H }, 1 - smooth(.04, .24, k)); field.gl.useProgram(null); }
  const wind = [.9, -.3, t * .012, t * -.004, .8, .5, t * .009, 0, .3, .9, 0, t * .008, 1, .2, t * .014, 0, .7, -.7, t * .01, 0], fly = { cam: [0, 0, 1, 1], wind, lay: [.05, .15, .3, .55, 1], time: t, high: 1, idx: 2, bal: [0, 0, .0145, 1], aim: [.46, .19], truck: [.47, .2, 0], flock: [0, 0, 0, 0], dim: 0, map: 0, from: [0, 0, 1, 1], flat: [0, 0, 1, 1], at: [.5, .5, .1, .1], turn: 0, heat: 0 };
  if (rise >= .5) {
    const e = smooth(.5, 1, rise), cw = mix(.10, tall ? .34 : .62, e), R = Math.min(W, H) * mix(.38, tall ? .17 : .135, e), pos = [.52 + t * .0006, .26], cx = tall ? .5 : mix(basketAt[0] / W, .45, e), cy = tall ? .36 : mix(basketAt[1] / H, .47, e);
    Object.assign(fly, { cam: [pos[0] + (.5 - cx) * cw, pos[1] + (.5 - cy) * cw * H / W, cw, cw * H / W], bal: [...pos, .0145, mix(.3, 1, e)], high: mix(.3, 1, e), at: [cx, cy, R / W, R / H], turn: t * .03, tint: days[pick].turn, heat: .4 * flick * (1 - e) }); sky.draw(fly);
  }
  const fog = rise > 0 ? (rise < .12 ? 0 : rise < .5 ? (rise - .12) / .76 : rise) : open < 1 ? open : 0; if (fog > .001 && fog < 1) { if (rise === 0 || rise < .5) fly.cam = [.5, .28, .5, .5 * H / W]; if (rise) sky.fog(fog, fly); else sky.fog(open, fly); }
  if (step === 'field') tags(s); lift(s);
  requestAnimationFrame(tick);
}
var slow = [], shown = '';
function pace(ms) { slow.push(ms); if (slow.length < 40) return; const m = slow.sort((a, b) => a - b)[20]; slow = []; if (m > 21 && scale > .7) { scale = Math.max(.7, scale - .1); layout(); } }

function tags(s) {
  days.forEach((d, i) => { const e = els[i], p = field.project(s, d.x, 0, d.z), w = d.w ||= e.offsetWidth; e.style.transform = `translate(${(p[0] - w / 2).toFixed(1)}px,${(p[1] + 9).toFixed(1)}px)`; d.at = p; });
}
// which balloon is under the pointer, nearest row first
function under(x, y) { let hit = -1; for (const [i, d] of days.entries()) { if (!d.at || hit >= 0 && days[hit].z <= d.z) continue; const [px, py, u] = d.at, h = (py - y) / u; if (d.ok ? h > -.05 && h < field.tall + .03 && Math.abs(x - px - d.lean * h * .75 * u) < u * (h < .35 ? .2 : .5) : h > -.12 && h < .22 && Math.abs(x - px) < u * .82) hit = i; } return hit; }
// the basket leaves the ground together with the camera
function lift(s) {
  const l = $('#load'); if (step === 'field') return; const come = smooth(.80, 1, k), g = 1 - smooth(.03, .11, rise), up = 1 + hold * .05 * (rise ? 0 : 1) - smooth(0, .24, rise) * .25, shake = held && !rise && !calm ? Math.sin(last * .05) * hold * 1.6 : 0;
  l.style.transformOrigin = `${basketAt[0]}px ${basketAt[1]}px`; l.style.transform = `translate(${shake}px,0) scale(${(mix(.72, 1, come) * up).toFixed(4)})`; l.style.opacity = step === 'basket' ? come : g * come;
}

const facts = (d) => d.ok ? (d.mph < 1 ? 'No wind at all.' : `${d.mph} mph from the ${from(d.from)}, so it ${d.mph < 4 ? 'hardly moves' : d.mph < 6 ? 'leans a little' : 'leans hard'}.`) : '';
let awake = false, landed = false;
function choose(i, focus) {
  if (step !== 'field' || i < 0 || i >= days.length) return; pick = i; const d = days[i]; els.forEach((e, j) => { e.setAttribute('aria-checked', j === i); e.tabIndex = j === i ? 0 : -1; e.style.zIndex = j === i ? 3 : j % 2 ? 1 : 2; }); if (focus) els[i].focus({ preventScroll: true });
  panTo = tall ? d.x : d.x * .05;
  if (d.ok) html(`${d.weekday}, ${d.date}`, `${facts(d)} ${d.temp} degrees, sunrise at ${clock(d.sun)}.${live ? '' : ' The live forecast did not load, so this is an example.'}`);
  else html(`${d.weekday} stays on the grass`, `${d.mph > LIMIT ? `${d.mph} mph` : `Gusts to ${d.gust} mph`} at 7 am. We fly up to ${LIMIT} mph, with gusts to 15. Pick a balloon that stands.`);
  label.textContent = d.ok ? 'Take this morning' : 'Too windy'; burn.setAttribute('aria-disabled', !d.ok);
}
// words on the slip are written letter by letter
const pens = new Map();
function write(id, text) { const e = $(id); if (e.dataset.t === text) return; e.dataset.t = text; clearInterval(pens.get(id)); if (calm) { e.textContent = text; return; } let n = 0; e.textContent = '\u00a0'; pens.set(id, setInterval(() => { e.textContent = text.slice(0, ++n) || '\u00a0'; if (n >= text.length) clearInterval(pens.get(id)); }, 24)); }
const ready = () => { const t = cargo.tilt(); return t.n > 0 && Math.abs(t.x) < 2; };
function crew(t) {
  const n = t.n, d = days[pick]; write('#s-crew', n ? `${n} ${n === 1 ? 'person' : 'people'} and a pilot` : 'Only the pilot'); write('#s-sum', n ? `$${(n * SEAT).toLocaleString('en-US')}` : '$0'); if (step !== 'basket') return;
  const off = Math.abs(t.x) > 1; burn.setAttribute('aria-disabled', !ready()); label.textContent = 'Hold to book';
  if (!n) html('Who is flying?', `Tap people to put them in, or drag them to a corner. $${SEAT} a place, eight places.`);
  else if (off) html(`Heavy on the ${t.x > 0 ? 'right' : 'left'}`, 'The basket would lift crooked. Move someone across.');
  else html(n === 8 ? 'Full basket' : t.x ? 'Good enough to fly' : 'Level', n === 8 ? 'Hold the burner and we are off.' : `Room for ${8 - n} more. Hold the burner when everyone is in.`);
}
function tap(i) { if (step !== 'field' || $('#days').dataset.skip || i < 0) return; awake = true; sound.wake(); if (pick === i && days[i].ok) act(); else choose(i); }
stage.addEventListener('click', (e) => { if (!e.target.closest('.day,.low,.top')) tap(under(e.clientX, e.clientY)); });
stage.addEventListener('pointermove', (e) => { if (step !== 'field' || e.pointerType === 'touch') { over = -1; return; } const t = e.target.closest?.('.day'); over = t ? els.indexOf(t) : e.target.closest?.('.low,.top') ? -1 : under(e.clientX, e.clientY); stage.style.cursor = over >= 0 ? 'pointer' : ''; });
stage.addEventListener('pointerleave', () => over = -1);
const cargo = createBasket({ party: $('#party'), deck: $('#deck'), basket: $('#basket'), load: $('#load'), change: crew, calm });

async function go() {
  const d = days[pick]; if (step !== 'field' || !d?.ok) return; step = 'basket'; stage.dataset.step = step; kTo = 1; hold = 0; held = false; back.hidden = false; els.forEach((e) => e.tabIndex = -1); $('#days').inert = true;
  write('#s-day', `${tall ? d.short : d.weekday}, ${d.date}`); write('#s-time', `${clock(d.sun)}, at sunrise`); write('#s-wind', d.mph ? `${d.mph} mph, ${from(d.from)}` : 'None'); write('#s-temp', `${d.temp} degrees at 7 am`); crew(cargo.tilt());
  $('#load').inert = slip.inert = false; valley ??= Promise.all(['valley', 'river', 'land'].map((n) => fetch(`img/${W < 700 && n === 'valley' ? 'valley-s' : n}.webp`).then((r) => { if (!r.ok) throw r.status; return r.blob(); }).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none' })))).then(async ([a, b, c]) => { if (!calm) await wait(3200); sky.put('val', a); await wait(120); sky.put('lnd', c); await wait(60); sky.put('riv', b); sky.warm(); return true; }).catch(() => false);
}
function leaveBasket() {
  if (rise) return; step = 'field'; stage.dataset.step = step; kTo = 0; hold = 0; held = false; back.hidden = true; $('#days').inert = false; $('#load').inert = slip.inert = true; $('#load').style.opacity = ''; choose(pick, true);
}
async function depart() {
  if (rise || step !== 'basket') return; const d = days[pick], n = cargo.tilt().n, name = $('#name').value.trim(); rise = .0001; held = false; stage.classList.add('done'); step = 'sky'; stage.dataset.step = step; $('#stamp').textContent = `${d.short} ${d.num}`; $('#load').inert = true; $('#name').readOnly = true; burn.classList.add('gone'); back.classList.add('gone');
  html(`${name ? name + ', ' : ''}${name ? 'see' : 'See'} you on ${d.weekday}`, `Lift-off at ${clock(d.sun)}. This is a concept site, so nothing was booked and nobody is waiting on the grass.`);
  const ok = await valley; await wait(calm ? 300 : 5200); label.textContent = 'Fly the valley'; burn.setAttribute('aria-disabled', false); for (const b of [burn, back]) b.classList.remove('gone'); back.textContent = 'Pick again'; landed = true; if (!ok) console.warn('valley pictures did not load'); burn.focus({ preventScroll: true });
}
const away = (url) => { sound.set(0, 0); stage.classList.add('leaving'); setTimeout(() => location.href = url, calm ? 0 : 430); };

addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });

const act = () => { sound.wake(); awake = true; if (step === 'field') go(); else if (step === 'sky' && landed) away('./#fly'); };
burn.addEventListener('click', () => { if (step !== 'basket') act(); });
burn.addEventListener('pointerdown', (e) => { if (step !== 'basket' || e.button) return; sound.wake(); try { burn.setPointerCapture(e.pointerId); } catch {} held = ready(); stage.classList.toggle('on', held); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) burn.addEventListener(n, () => { held = false; stage.classList.remove('on'); });
burn.addEventListener('keydown', (e) => { if (step === 'basket' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) { sound.wake(); held = ready(); } } });
burn.addEventListener('keyup', () => held = false); addEventListener('blur', () => held = false); burn.addEventListener('contextmenu', (e) => e.preventDefault());
back.addEventListener('click', () => { if (step === 'sky') away('book.html'); else leaveBasket(); });
slip.addEventListener('submit', (e) => { e.preventDefault(); burn.focus(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && step === 'basket') leaveBasket(); });
$('#sound').addEventListener('click', (e) => { const on = sound.toggle(); e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.textContent = on ? 'Sound on' : 'Sound off'; });
$('#days').addEventListener('keydown', (e) => { const n = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (n) { e.preventDefault(); choose((pick + n + days.length) % days.length, true); } else if (e.key === 'Enter') { e.preventDefault(); act(); } });
// on a phone the field is wider than the screen: drag it sideways
let sw = null; stage.addEventListener('pointerdown', (e) => { if (step === 'field' && tall && !e.target.closest('.low,.top')) sw = { x: e.clientX, p: panTo, far: 0 }; });
addEventListener('pointermove', (e) => { if (!sw) return; const dx = e.clientX - sw.x; sw.far = Math.max(sw.far, Math.abs(dx)); panTo = clamp(sw.p - dx * FRONT / foc, days[0].x, days.at(-1).x); });
const end = () => { if (!sw) return; const f = sw.far; sw = null; if (f < 9) return; let b = 0; days.forEach((d, i) => { if (Math.abs(d.x * FRONT / d.z - panTo) < Math.abs(days[b].x * FRONT / days[b].z - panTo)) b = i; }); choose(b); $('#days').dataset.skip = 1; setTimeout(() => delete $('#days').dataset.skip, 50); }; addEventListener('pointerup', end); addEventListener('pointercancel', end);

try {
  const [f, m, cl, cr] = await Promise.all([createField($('#view')), mornings(), load('img/clouds.webp'), load('img/crown.webp'), document.fonts.load('680 extra-expanded 100px Anybody', 'Pick'), document.fonts.load('650 16px Anybody')]);
  field = f; letters = createLetters(f.gl, f.quad, f.prog, [5, 6, 7]); sky = createSky(f); sky.put('cld', cl); sky.put('crn', cr); days = m.list; live = m.live;
  $('#days').innerHTML = days.map((d, i) => `<button type="button" class="day${i % 2 ? ' far' : ''}${d.ok ? '' : ' no'}" role="radio" aria-checked="false" aria-label="${d.weekday}, ${d.date}, ${d.ok ? `${d.mph} mph` : 'too windy'}"><span><b>${d.short} ${d.num}</b>${d.ok ? `${d.mph} mph` : 'too windy'}</span></button>`).join(''); els = [...document.querySelectorAll('.day')];
  els.forEach((e, i) => { e.addEventListener('click', () => tap(i)); });
  layout(); addEventListener('resize', layout); const good = days.map((d, i) => [d.ok ? d.mph + d.gust * .3 : 99, i]).sort((a, b) => a[0] - b[0])[0][1]; choose(good); panX = panTo; requestAnimationFrame(tick);
  window.__book = { get: () => ({ step, k, rise, open, pick, scale, hold, seats: cargo.list, live, days: days.map((d) => [d.iso, d.mph, d.gust, d.ok]) }), set: (o) => { if ('k' in o) k = kTo = o.k; if ('open' in o) open = o.open; if ('rise' in o) rise = o.rise; }, choose, go, cargo, depart };
} catch (e) { console.error(e); document.documentElement.classList.add('plain'); html('The field did not load', 'Your browser could not draw it. Reload the page to try again.'); burn.hidden = true; }
