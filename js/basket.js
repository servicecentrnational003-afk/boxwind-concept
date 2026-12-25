// Eight people on the grass and a basket with four corners, two places each. Tap someone and they climb in on the light side; drag them and you decide.
export const PEOPLE = ['a white hat', 'a red knit hat', 'a patterned coat', 'a dark blue jacket', 'an orange jacket', 'a teal coat', 'a black beret', 'a plaid shirt'];
const ROOM = [[.215, .275], [.788, .275], [.215, .725], [.788, .725]], WHERE = ['front left', 'front right', 'back left', 'back right'];   // corners, in shares of the basket
export function createBasket({ party, deck, basket, load, change, calm }) {
  const seats = Array.from({ length: 4 }, () => [null, null]), who = [], home = []; let size = 90, drag = null;
  const spots = ROOM.map(([x, y]) => { const s = document.createElement('div'); s.className = 'spot'; s.style.cssText = `left:${x * 100}%;top:${y * 100}%`; deck.append(s); return s; });
  PEOPLE.forEach((n, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'who'; b.style.cssText = `--c:${i % 4};--l:${i >> 2}`; b.innerHTML = '<i></i>'; b.dataset.i = i; party.append(b); who.push(b);
    b.addEventListener('pointerdown', (e) => { if (e.button) return; e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch {} drag = { i, x: e.clientX, y: e.clientY, moved: false }; });
    b.addEventListener('pointermove', (e) => { if (drag?.i !== i) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(dx, dy) < 7) return; if (!drag.moved) { drag.moved = true; b.classList.add('held'); load.classList.add('lift'); } b.style.setProperty('--dx', dx + 'px'); b.style.setProperty('--dy', dy + 'px'); const o = over(e.clientX, e.clientY); spots.forEach((s, k) => { s.classList.toggle('free', seats[k].includes(null) || seats[k].includes(i)); s.classList.toggle('over', k === o); }); });
    const drop = (e) => { if (drag?.i !== i) return; const d = drag; drag = null; b.classList.remove('held'); load.classList.remove('lift'); if (!d.moved) return; d.done = true; b.dataset.skip = 1; setTimeout(() => delete b.dataset.skip, 60); const o = e.type === 'pointerup' ? over(e.clientX, e.clientY) : -1; if (o >= 0) sit(i, o); else if (e.type === 'pointerup') sit(i, -1); else glide(i, () => {}); };
    b.addEventListener('pointerup', drop); b.addEventListener('pointercancel', drop);
    b.addEventListener('click', () => { if (b.dataset.skip) return; sit(i, at(i) >= 0 ? -1 : best()); });
  });
  const at = (i) => seats.findIndex((s) => s.includes(i)), count = (k) => seats[k].filter((x) => x !== null).length;
  const tilt = () => { const n = [0, 1, 2, 3].map(count); return { x: n[1] + n[3] - n[0] - n[2], y: n[2] + n[3] - n[0] - n[1], left: n[0] + n[2], right: n[1] + n[3], n: n[0] + n[1] + n[2] + n[3] }; };
  function best() { const t = tilt(); let b = -1, m = 1e9; for (let k = 0; k < 4; k++) { if (count(k) > 1) continue; const v = Math.abs(t.x + (k % 2 ? 1 : -1)) * 2 + Math.abs(t.y + (k > 1 ? 1 : -1)) + count(k) * .1; if (v < m) { m = v; b = k; } } return b; }
  function over(x, y) { const r = basket.getBoundingClientRect(), u = (x - r.left) / r.width, v = (y - r.top) / r.height; if (u < 0 || u > 1 || v < 0 || v > 1) return -1; return (u > .5 ? 1 : 0) + (v > .5 ? 2 : 0); }
  // move the button to its new parent and let it travel there from where it was
  function glide(i, move) {
    const b = who[i], a = b.getBoundingClientRect(), had = document.activeElement === b; b.style.transition = 'none'; b.style.setProperty('--dx', '0px'); b.style.setProperty('--dy', '0px'); move(); put(i); const z = b.getBoundingClientRect();
    b.style.setProperty('--dx', a.left + a.width / 2 - z.left - z.width / 2 + 'px'); b.style.setProperty('--dy', a.top + a.height / 2 - z.top - z.height / 2 + 'px'); b.getBoundingClientRect(); b.style.transition = ''; b.style.setProperty('--dx', '0px'); b.style.setProperty('--dy', '0px'); if (had) b.focus({ preventScroll: true });
  }
  function sit(i, k) {
    const was = at(i); if (k >= 0 && k !== was && !seats[k].includes(null)) k = was;      // that corner is full
    glide(i, () => { if (was >= 0) seats[was][seats[was].indexOf(i)] = null; if (k >= 0) { seats[k][seats[k].indexOf(null)] = i; deck.append(who[i]); } else party.append(who[i]); });
    if (was >= 0 && was !== k) seats[was].forEach((x) => x !== null && put(x)); if (k >= 0) seats[k].forEach((x) => x !== null && put(x)); lean(); change(tilt());
  }
  function put(i) {
    const b = who[i], k = at(i); b.setAttribute('aria-pressed', k >= 0); b.setAttribute('aria-label', `Passenger in ${PEOPLE[i]}, ${k >= 0 ? 'in the basket, ' + WHERE[k] : 'on the grass'}`);
    if (k >= 0) { const s = seats[k].indexOf(i), alone = count(k) === 1; Object.assign(b.style, { left: (ROOM[k][0] + (alone ? 0 : s ? .077 : -.077)) * 100 + '%', top: ROOM[k][1] * 100 + '%', width: '19.5%', height: '30.9%' }); b.style.setProperty('--r', (k > 1 ? 180 : 0) + (i % 3 - 1) * 5 + 'deg'); }
    else if (home[i]) { Object.assign(b.style, { left: home[i][0] + 'px', top: home[i][1] + 'px', width: size + 'px', height: size + 'px' }); b.style.setProperty('--r', home[i][2] + 'deg'); }
  }
  function lean() { const t = tilt(), s = basket.style, h = (v) => Math.sign(v) * Math.min(4, Math.abs(v)); s.setProperty('--rx', h(t.x) * 4.2); s.setProperty('--ry', -h(t.y) * 4.2); s.setProperty('--tx', -h(t.x) * 1.6); s.setProperty('--ty', -h(t.y) * 1.6); }
  return { tilt, sit, count, layout(places, s) { size = s; places.forEach((p, i) => home[i] = p); who.forEach((_, i) => put(i)); }, get list() { return seats.map((s) => s.slice()); }, clear() { for (let i = 0; i < 8; i++) if (at(i) >= 0) sit(i, -1); }, who };
}
