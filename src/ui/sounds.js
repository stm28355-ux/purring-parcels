// 音：段ボールをたたく音・テープ・猫の声・木琴とつまびく弦の曲。全部その場で作る。
import { setSounds, sfxOut, bgmOut } from './audio.js';
import { IDS } from '../core/cats.js';

let nb = null;
const noiseBuf = (c) => { if (nb?.rate === c.sampleRate) return nb.b; const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); let q = 7; for (let i = 0; i < d.length; i++) { q = (q * 48271) % 2147483647; d[i] = (q / 2147483647) * 2 - 1; } nb = { b, rate: c.sampleRate }; return b; };
function noise(at, dur, { f = 800, q = 1, vol = 0.5, type = 'bandpass', to = 0, atk = 0.002 } = {}, o = sfxOut()) {
  if (!o) return; const { ctx, out } = o, t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf(ctx); s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(out); s.start(t, at % 0.5); s.stop(t + dur + 0.02);
}
function osc(at, f, dur, { type = 'sine', vol = 0.4, to = 0, atk = 0.003 } = {}, o = sfxOut()) {
  if (!o) return; const { ctx, out } = o, t = ctx.currentTime + at, s = ctx.createOscillator(), g = ctx.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); if (to) s.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(g).connect(out); s.start(t); s.stop(t + dur + 0.02);
}
// 木琴：基音＋4倍音＋10倍音のごく短い音
export function mallet(at, f, vol = 0.4, o = sfxOut(), len = 0.55) { osc(at, f, len, { vol, atk: 0.002 }, o); osc(at, f * 3.98, len * 0.28, { vol: vol * 0.32, atk: 0.001 }, o); osc(at, f * 10.1, 0.04, { vol: vol * 0.12, atk: 0.001 }, o); }
const pluck = (at, f, vol, o, len = 0.4) => { osc(at, f, len, { type: 'triangle', vol, atk: 0.003 }, o); osc(at, f * 2, len * 0.4, { type: 'triangle', vol: vol * 0.3, atk: 0.002 }, o); };
const box = (at = 0, v = 1, p = 1) => { osc(at, 170 * p, 0.13, { vol: 0.75 * v, to: 70 * p }); noise(at, 0.07, { f: 900 * p, q: 0.8, vol: 0.5 * v }); noise(at, 0.022, { f: 3200, q: 0.7, vol: 0.28 * v }); };
// 猫の声：のこぎり波を2つの口の形（フォルマント）に通す
function meow(at, base, dur = 0.34, vol = 0.5, up = 1.35) {
  const o = sfxOut(); if (!o) return; const { ctx, out } = o, t = ctx.currentTime + at, s = ctx.createOscillator(), g = ctx.createGain(); s.type = 'sawtooth'; s.frequency.setValueAtTime(base * 0.86, t); s.frequency.linearRampToValueAtTime(base * up, t + dur * 0.35); s.frequency.linearRampToValueAtTime(base * 0.78, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.18); g.gain.setValueAtTime(vol, t + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  for (const [a, b, c, q, v] of [[420, 1050, 480, 5, 1], [2300, 1500, 1000, 7, 0.55]]) { const f = ctx.createBiquadFilter(), k = ctx.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.linearRampToValueAtTime(b, t + dur * 0.4); f.frequency.linearRampToValueAtTime(c, t + dur); k.gain.value = v * 1.6; s.connect(f).connect(k).connect(g); }
  g.connect(out); s.start(t); s.stop(t + dur + 0.03);
}
const N = (n) => 440 * 2 ** ((n - 69) / 12);
const PENTA = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86];
export const catPitch = (k) => { const i = IDS.indexOf(k); return 430 + ((i * 7) % 24) * 17; };
setSounds({
  ok: () => { box(0, 0.45, 1.7); },
  back: () => { box(0, 0.4, 1.2); },
  open: () => { noise(0, 0.16, { f: 700, to: 1900, q: 0.8, vol: 0.4 }); box(0.1, 0.4, 1.5); },
  no: () => { box(0, 0.6, 0.7); box(0.09, 0.45, 0.6); },
  ghost: () => { noise(0, 0.08, { f: 1500, q: 0.8, vol: 0.35 }); mallet(0.01, N(72), 0.16); },
  step: () => { osc(0, 210, 0.06, { vol: 0.34, to: 120 }); noise(0, 0.035, { f: 1300, q: 0.9, vol: 0.2 }); },
  wait: () => { osc(0, 160, 0.09, { vol: 0.3, to: 130 }); osc(0.12, 160, 0.09, { vol: 0.26, to: 130 }); },
  hop: () => { osc(0, 330, 0.13, { type: 'triangle', vol: 0.18, to: 620 }); },
  box: () => box(0, 1),
  in: (n) => { box(0, 0.8, 1 + Math.min(n, 9) * 0.05); const q = Math.min(PENTA.length - 3, n - 1); [0, 1, 2].forEach((i) => mallet(0.03 + i * 0.06, N(PENTA[q + i]), 0.42)); },
  meow: (n) => meow(0.05, 430 + ((n * 7) % 24) * 17, 0.3 + (n % 3) * 0.05, 0.5),
  miss: () => { noise(0, 0.2, { f: 1600, to: 500, q: 0.8, vol: 0.4 }); osc(0.02, 300, 0.24, { type: 'triangle', vol: 0.3, to: 150 }); },
  tape: () => { for (let i = 0; i < 7; i++) noise(i * 0.022, 0.03, { f: 1700 + i * 330, q: 1.4, vol: 0.5 }); box(0.17, 0.5, 1.2); },
  peel: () => { for (let i = 0; i < 26; i++) noise(i * 0.024, 0.032, { f: 1100 + i * 115, q: 1.6, vol: 0.34 + (i % 3) * 0.07 }); box(0.72, 0.9, 0.8); },
  ship: (n) => { for (let i = 0; i < Math.min(8, n + 1); i++) mallet(0.05 + i * 0.05, N(PENTA[i]), 0.3); noise(0.2, 0.5, { f: 500, to: 2600, q: 0.7, vol: 0.25, atk: 0.2 }); },
  learn: () => { [67, 72, 76, 79, 84].forEach((n, i) => mallet(i * 0.07, N(n), 0.42)); noise(0.36, 0.07, { f: 420, q: 0.9, vol: 0.8 }); osc(0.36, 120, 0.12, { vol: 0.6, to: 70 }); },
  dial: (n) => { mallet(0, N(60 + (n % 24)), 0.2, undefined, 0.2); },
  good: () => { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => { mallet(i * 0.08, N(n), 0.4); pluck(i * 0.08, N(n - 12), 0.2, sfxOut()); }); [72, 76, 79, 84].forEach((n) => mallet(0.68, N(n), 0.32, undefined, 1)); },
  bad: () => { mallet(0, N(64), 0.34); mallet(0.16, N(60), 0.34); mallet(0.34, N(57), 0.34); },
  nushi: () => { meow(0, 175, 0.62, 0.7, 1.3); },
  end: () => { [60, 64, 67, 72, 76, 79, 84, 88].forEach((n, i) => mallet(i * 0.13, N(n), 0.4, undefined, 1)); meow(1.15, 175, 0.8, 0.7); },
});

// ---- 曲。1小節 8 つ。音の並びは [小節の和音の根, 旋律（. は休み、数字はペンタの段）]
const TUNES = {
  town: { bpm: 104, scale: [0, 2, 4, 7, 9], root: 65, bars: [[0, '2.4.5.4.'], [5, '3.5.6.5.'], [7, '4.2.1.2.'], [0, '2...0...'], [9, '4.5.7.5.'], [5, '6.5.3.5.'], [7, '4.4.3.1.'], [0, '0.......']], bass: 'x..x..x.' },
  lane: { bpm: 122, scale: [0, 2, 4, 7, 9], root: 67, bars: [[0, '4..42.4.'], [9, '5..54.2.'], [5, '3.35..6.'], [7, '4...2.1.'], [0, '4..42.4.'], [9, '7.6.5.4.'], [5, '3.5.4.2.'], [0, '0...0.1.']], bass: 'x.x.x.x.' },
  slip: { bpm: 114, scale: [0, 3, 5, 7, 10], root: 62, bars: [[0, '0.2.3.4.'], [8, '5..4..3.'], [3, '2.3.4.2.'], [10, '1.......'], [0, '5.4.3.2.'], [8, '3..4..6.'], [10, '5.4.3.1.'], [0, '0...2...']], bass: 'x..xx.x.' },
  high: { bpm: 130, scale: [0, 2, 4, 7, 9], root: 60, bars: [[9, '5.7.5.4.'], [5, '6..5..3.'], [0, '4.5.7.9.'], [7, '8...7.6.'], [9, '5.5.7.5.'], [2, '6.5.3.1.'], [5, '3.4.5.6.'], [7, '4...1...']], bass: 'xx.xx.x.' },
};
const OF = ['lane', 'slip', 'lane', 'slip', 'high', 'high'], KEY = [0, 0, 5, 3, 0, -3];
let cur = null, timer = 0;
export function music(name, place = 0) {
  const id = name === 'run' ? `${OF[place]}:${KEY[place]}` : name; if (cur?.id === id) return; cur = name ? { id, tune: TUNES[name === 'run' ? OF[place] : name], key: name === 'run' ? KEY[place] : 0, next: 0, i: 0 } : null; if (!timer) timer = setInterval(tick, 90);
}
function tick() {
  const o = bgmOut(); if (!o || !cur || o.ctx.state !== 'running' || document.hidden) return; const now = o.ctx.currentTime; if (cur.next < now) cur.next = now + 0.12; const st = 60 / cur.tune.bpm / 2;
  while (cur.next < now + 0.35) {
    const { tune, key, i } = cur, bar = Math.floor(i / 8) % tune.bars.length, k = i % 8, round = Math.floor(i / 8 / tune.bars.length) % 4; const [r, mel] = tune.bars[bar]; const at = cur.next - now + (k % 2 ? st * 0.12 : 0); const deg = (d) => N(tune.root + key + tune.scale[d % 5] + 12 * Math.floor(d / 5)); const q = { ctx: o.ctx, out: o.out };
    if (tune.bass[k] === 'x') pluck(at, N(tune.root + key + r - (r > 5 ? 36 : 24)), 0.34, q, 0.32); if (k === 2 || k === 6) for (const d of [4, 7]) pluck(at, N(tune.root + key + r + d - (r > 5 ? 24 : 12) - (tune.scale[1] === 3 && d === 4 && r === 0 ? 1 : 0)), 0.09, q, 0.16);
    if (round !== 3 && mel[k] !== '.') mallet(at, deg(Number(mel[k])), 0.26, q); if (round === 2 && mel[k] !== '.' && k % 4 === 0) mallet(at, deg(Number(mel[k]) + 5), 0.09, q); if (round === 3 && k % 4 === 0) mallet(at, deg((bar * 2 + k / 2) % 7), 0.18, q);
    if (k % 2 === 1) noise(at, 0.03, { f: 6500, q: 0.8, vol: 0.05 }, q); if (k === 4) noise(at, 0.05, { f: 1400, q: 0.9, vol: 0.1 }, q); cur.next += st; cur.i++;
  }
}
