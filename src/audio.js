// Dźwięk liczony na żywo, bez plików. Rozbłysk gra coraz wyżej w skali pentatonicznej.
let ctx, master, wet, pad, on = true;
const SCALE = [0, 2, 4, 7, 9], ROOT = { dom: 220, biuro: 293.66, neon: 246.94, park: 196, dworzec: 261.63 };
const note = (root, i) => root * Math.pow(2, (SCALE[i % 5] + 12 * Math.floor(i / 5)) / 12);

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended' && on) ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = on ? 0.8 : 0;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; master.connect(comp).connect(ctx.destination);
  // pogłos z szumu
  const len = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  const conv = ctx.createConvolver(); conv.buffer = ir; wet = ctx.createGain(); wet.gain.value = 0.34; wet.connect(conv).connect(master);
  ambient();
}
export function setSound(v) { on = v; if (ctx) { master.gain.setTargetAtTime(v ? 0.8 : 0, ctx.currentTime, 0.08); if (v) ctx.resume(); } }

function ambient() {
  pad = ctx.createGain(); pad.gain.value = 0; pad.gain.setTargetAtTime(0.05, ctx.currentTime, 4); pad.connect(master); pad.connect(wet);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.connect(pad);
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.05; lg.gain.value = 170; lfo.connect(lg).connect(lp.frequency); lfo.start();
  for (const [f, d] of [[110, -4], [110, 5], [164.81, 3], [220, -6], [277.18, 4]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; g.gain.value = 0.16; o.connect(g).connect(lp); o.start(); }
}
function tone(f, { t = 0, dur = 0.5, vol = 0.2, type = 'sine', send = 0.5, slide = 0 } = {}) {
  if (!ctx || !on) return; const a = ctx.currentTime + t, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, a); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), a + dur);
  g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(vol, a + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, a + dur);
  o.connect(g); g.connect(master); if (send) { const s = ctx.createGain(); s.gain.value = send; g.connect(s).connect(wet); } o.start(a); o.stop(a + dur + 0.05);
}
function noise({ t = 0, dur = 0.2, vol = 0.2, freq = 800, q = 1, type = 'bandpass', to = 0 } = {}) {
  if (!ctx || !on) return; const a = ctx.currentTime + t, n = Math.ceil(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = type; f.frequency.setValueAtTime(freq, a); if (to) f.frequency.exponentialRampToValueAtTime(to, a + dur); f.Q.value = q;
  g.gain.setValueAtTime(vol, a); g.gain.exponentialRampToValueAtTime(0.0001, a + dur); s.connect(f).connect(g); g.connect(master); g.connect(wet); s.start(a);
}
export const sfx = {
  hover: () => tone(880, { dur: 0.05, vol: 0.018, send: 0.1 }),
  pick: () => { tone(520, { dur: 0.09, vol: 0.07, type: 'triangle' }); },
  drop: () => { tone(92, { dur: 0.28, vol: 0.4, slide: 0.55, send: 0.15 }); noise({ dur: 0.07, vol: 0.10, freq: 1800 }); },
  ping: (kind, i) => { const f = note(ROOT[kind] || 220, i + 2); tone(f, { dur: 0.75, vol: 0.115, type: 'triangle' }); tone(f * 2.01, { dur: 0.4, vol: 0.035 }); },
  park: i => { tone(note(392, i), { dur: 0.6, vol: 0.10 }); tone(note(392, i) * 1.5, { t: 0.03, dur: 0.6, vol: 0.05 }); },
  magnet: i => { noise({ dur: 0.035, vol: 0.16, freq: 3200, q: 3 }); tone(note(587, i), { dur: 0.35, vol: 0.08, type: 'square', send: 0.7 }); },
  total: big => { for (let i = 0; i < (big ? 5 : 3); i++) tone(note(440, i * 2), { t: i * 0.045, dur: 1, vol: 0.075, type: 'triangle', send: 0.9 }); if (big) tone(110, { dur: 0.9, vol: 0.22 }); },
  star: i => [0, 2, 4].forEach((n, k) => tone(note(523, n + i * 2), { t: k * 0.07, dur: 0.9, vol: 0.09, type: 'triangle', send: 1 })),
  chime: () => { tone(622, { dur: 1.3, vol: 0.13, send: 0.6 }); tone(494, { t: 0.42, dur: 1.6, vol: 0.13, send: 0.6 }); },
  tear: () => noise({ dur: 0.3, vol: 0.22, freq: 2600, to: 5200, q: 0.8 }),
  stamp: () => { tone(70, { dur: 0.22, vol: 0.55, slide: 0.6, send: 0.1 }); noise({ dur: 0.09, vol: 0.26, freq: 500, q: 0.7 }); },
  coin: i => { tone(1180 + i * 60, { dur: 0.22, vol: 0.05, type: 'square', send: 0.3 }); tone(1770 + i * 60, { t: 0.05, dur: 0.3, vol: 0.04, type: 'square' }); },
  no: () => tone(150, { dur: 0.18, vol: 0.14, type: 'triangle', slide: 0.8 }),
  whoosh: () => noise({ dur: 1.7, vol: 0.13, freq: 240, to: 1200, q: 0.5 }),
  fail: () => [4, 2, 1, 0].forEach((n, i) => tone(note(220, n), { t: i * 0.16, dur: 1, vol: 0.09, type: 'triangle', send: 0.9 })),
};
