// The wind over Albuquerque at five heights, for the next flying morning (7 am local). Source: Open-Meteo.
const LAT = 35.19, LON = -106.65, KEYS = [['10m', 10], ['80m', 80], ['180m', 180], ['800hPa', 480], ['750hPa', 990]];
// used only if the forecast cannot be read; the page then says so
const SAMPLE = [[4, 170], [5, 195], [8, 230], [14, 285], [24, 310]].map(([mph, from], i) => ({ ft: Math.round(KEYS[i][1] * 3.281 / 10) * 10, mph, from }));

export async function winds() {
  const h = KEYS.flatMap(([k]) => [`wind_speed_${k}`, `wind_direction_${k}`]).concat('geopotential_height_800hPa', 'geopotential_height_750hPa');
  try {
    const c = new AbortController(); setTimeout(() => c.abort(), 7000);
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&hourly=${h}&wind_speed_unit=mph&timezone=America%2FDenver&forecast_days=3`, { signal: c.signal });
    if (!r.ok) throw r.status;
    const d = await r.json(), now = new Date().toLocaleString('sv-SE', { timeZone: 'America/Denver' }).replace(' ', 'T');
    const i = d.hourly.time.findIndex((t) => t.endsWith('T07:00') && t + ':00' > now), t = d.hourly.time[i];
    const bands = KEYS.map(([k, m]) => {
      const g = d.hourly[`geopotential_height_${k}`]; if (g) m = g[i] - d.elevation;
      const ft = m * 3.281; return { ft: Math.round(ft / (ft > 1000 ? 100 : 10)) * (ft > 1000 ? 100 : 10), mph: Math.round(d.hourly[`wind_speed_${k}`][i]), from: d.hourly[`wind_direction_${k}`][i] };
    });
    if (bands.some((b) => !Number.isFinite(b.mph + b.from + b.ft))) throw 'gap';
    return { live: true, bands, day: new Date(t + ':00Z').toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) };
  } catch { return { live: false, bands: SAMPLE, day: '' }; }
}
export const NAMES = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
export const to = (from) => NAMES[Math.round(((from + 180) % 360) / 45) % 8];

// The next ten mornings for booking: ground wind, gusts, warmth and sunrise. Our house rule: 8 mph on the grass, gusts to 15.
export const LIMIT = 8, GUST = 15;
const ROUGH = [[4, 110, 6, 31], [2, 50, 3, 34], [11, 330, 22, 30], [6, 20, 9, 36], [3, 180, 6, 38], [1, 45, 3, 39], [5, 70, 8, 40], [19, 300, 38, 35], [7, 350, 12, 31], [3, 200, 5, 29]];
export async function mornings(n = 10) {
  const day = (iso, o) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { ...o, timeZone: 'UTC' });
  const make = (iso, mph, from, gust, temp, cloud, sun) => ({ iso, mph: Math.round(mph), from, gust: Math.round(gust), temp: Math.round(temp), cloud, sun, ok: Math.round(mph) <= LIMIT && Math.round(gust) <= GUST, weekday: day(iso, { weekday: 'long' }), short: day(iso, { weekday: 'short' }), date: day(iso, { month: 'long', day: 'numeric' }), num: day(iso, { day: 'numeric' }) });
  const now = new Date().toLocaleString('sv-SE', { timeZone: 'America/Denver' }).replace(' ', 'T');
  try {
    const c = new AbortController(); setTimeout(() => c.abort(), 7000);
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m,temperature_2m,cloud_cover&daily=sunrise&wind_speed_unit=mph&temperature_unit=fahrenheit&timezone=America%2FDenver&forecast_days=${n + 2}`, { signal: c.signal });
    if (!r.ok) throw r.status; const { hourly: h, daily } = await r.json(), out = [];
    h.time.forEach((t, i) => { if (!t.endsWith('T07:00') || t + ':00' <= now || out.length === n) return; const iso = t.slice(0, 10), v = [h.wind_speed_10m[i], h.wind_direction_10m[i], h.wind_gusts_10m[i], h.temperature_2m[i], h.cloud_cover[i]]; if (v.every(Number.isFinite)) out.push(make(iso, ...v, daily.sunrise[daily.time.indexOf(iso)]?.slice(11) || '07:10')); });
    if (out.length < 6) throw 'gap'; return { live: true, list: out };
  } catch {
    const d0 = Date.parse(now.slice(0, 10) + 'T12:00:00Z') + (now.slice(11, 13) >= '07' ? 864e5 : 0);
    return { live: false, list: ROUGH.slice(0, n).map((v, i) => make(new Date(d0 + i * 864e5).toISOString().slice(0, 10), ...v, 30, '07:10')) };
  }
}
