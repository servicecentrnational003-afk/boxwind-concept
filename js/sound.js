// A fan for the cold air, then the burner. Both are shaped noise, nothing is downloaded.
let ac, fan, roar, crack, on = true;
function build() {
  ac = new (window.AudioContext || window.webkitAudioContext)();
  const n = ac.sampleRate * 3, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let br = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; br = (br + .03 * w) / 1.03; d[i] = br * 3 + w * .16; }
  const out = ac.createDynamicsCompressor(); out.connect(ac.destination);
  const lane = (type, f, q) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const l = ac.createBiquadFilter(); l.type = type; l.frequency.value = f; l.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(l).connect(g).connect(out); s.start(0, Math.random() * 2); return g; };
  fan = lane('bandpass', 230, 1.1); roar = lane('lowpass', 760, .4); crack = lane('highpass', 2600, .3);
}
export const toggle = () => { on = !on; if (!on) set(0, 0); return on; };
export function wake() { if (!on) return; if (!ac) build(); if (ac.state === 'suspended') ac.resume(); }
export function set(air, fire) {
  if (!ac) return; const t = ac.currentTime, k = on ? 1 : 0;
  fan.gain.setTargetAtTime(air * .34 * k, t, .12); roar.gain.setTargetAtTime(fire * .62 * k, t, .07); crack.gain.setTargetAtTime(fire * .1 * k, t, .05);
}
