// 段ボール箱（猫が入る箱）。4枚のふたが開き閉じする。中の猫は積み上がる。
import { T } from './assets.js';
import { tex, rimToon, inkMat } from './toon.js';
import { kraft, stencil } from './paper.js';
let shared = null;
function mats() {
  if (shared) return shared;
  const side = (seed, f) => tex(kraft(256, 160, { seed, base: '#dba968', print: f }));
  const front = side(1, (g, w, h) => { stencil(g, '箱ねこ便', w * 0.5, h * 0.36, 40, '#7d3f2a'); g.fillStyle = '#7d3f2a'; for (const k of [0, 1]) { const x = w * (0.2 + k * 0.13), y = h * 0.76; g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x - 11, y - 4); g.lineTo(x + 11, y - 4); g.fill(); g.fillRect(x - 4, y - 5, 8, 19); } paw(g, w * 0.76, h * 0.77, 13); });
  const plain = side(2, (g, w, h) => { paw(g, w * 0.5, h * 0.5, 26); });
  const flap = tex(kraft(200, 100, { seed: 5, base: '#e6bb7e' })), inner = tex(kraft(200, 160, { seed: 7, base: '#b98449' }));
  const m = (map) => rimToon({ map, vertexColors: false });
  shared = { front: m(front), plain: m(plain), flap: m(flap), inner: m(inner), tape: rimToon({ color: '#fff0cf', vertexColors: false }), ink: inkMat(0.013) };
  return shared;
}
export function paw(g, x, y, r) { g.beginPath(); g.ellipse(x, y + r * 0.3, r * 0.85, r * 0.7, 0, 0, 7); g.fill(); for (const [a, b] of [[-0.95, -0.35], [-0.35, -0.85], [0.35, -0.85], [0.95, -0.35]]) { g.beginPath(); g.ellipse(x + a * r, y + b * r, r * 0.3, r * 0.38, 0, 0, 7); g.fill(); } }
const W = 0.78, H = 0.42, TH = 0.028;
const geo = { side: new T.BoxGeometry(W, H, TH), lr: new T.BoxGeometry(TH, H, W), bot: new T.BoxGeometry(W, TH, W), fb: new T.BoxGeometry(W, 0.02, 0.3).translate(0, 0, 0.15), flr: new T.BoxGeometry(0.3, 0.02, W).translate(0.15, 0, 0), tape: new T.BoxGeometry(W * 1.02, 0.012, 0.13), tapeS: new T.BoxGeometry(0.012, 0.16, 0.13), dot: new T.CylinderGeometry(0.052, 0.052, 0.02, 18).rotateX(Math.PI / 2) };
// 猫の席：3匹までは箱の中、あとは上に積む
export function seat(i, n) {
  const L = Math.floor(i / 3), k = i % 3, c = Math.min(3, n - L * 3), r = c === 1 ? 0 : 0.19, a = L * 1.1 + (k / c) * Math.PI * 2 + (c === 2 ? 0 : Math.PI / 2);
  return { x: Math.cos(a) * r, z: Math.sin(a) * r * 0.85 + 0.02, y: 0.1 + L * 0.36, r: Math.cos(a) * 0.35 };
}
export class Carton {
  constructor(ghost = false) {
    const m = mats(); this.g = new T.Group(); this.body = new T.Group(); this.g.add(this.body); const cast = (o) => { o.castShadow = o.receiveShadow = !ghost; return o; };
    const M = ghost ? new T.MeshBasicMaterial({ color: '#ffc46a', transparent: true, opacity: 0.6, depthWrite: false }) : null; this.ghostMat = M;
    const add = (g, mat, x, y, z) => { const o = cast(new T.Mesh(g, M ?? mat)); o.position.set(x, y, z); this.body.add(o); if (!ghost) { const i = new T.Mesh(g, m.ink); o.add(i); } return o; };
    add(geo.bot, m.inner, 0, 0.02, 0); add(geo.side, [m.inner, m.inner, m.flap, m.inner, m.front, m.inner], 0, H / 2 + 0.01, W / 2); add(geo.side, [m.inner, m.inner, m.flap, m.inner, m.inner, m.plain], 0, H / 2 + 0.01, -W / 2); add(geo.lr, [m.plain, m.inner, m.flap, m.inner, m.inner, m.inner], W / 2, H / 2 + 0.01, 0); add(geo.lr, [m.inner, m.plain, m.flap, m.inner, m.inner, m.inner], -W / 2, H / 2 + 0.01, 0);
    this.fl = [[geo.fb, 0, W / 2, 0], [geo.fb, 0, -W / 2, Math.PI], [geo.flr, W / 2, 0, 0], [geo.flr, -W / 2, 0, Math.PI]].map(([g, x, z, ry], i) => { const p = new T.Group(); p.position.set(x, H + 0.02, z); p.rotation.y = ry; const q = new T.Group(); p.add(q); const o = cast(new T.Mesh(g, M ?? m.flap)); q.add(o); if (!ghost) o.add(new T.Mesh(g, m.ink)); this.body.add(p); q.userData.ax = i < 2 ? 'x' : 'z'; return q; });
    this.open = 1; this.openTo = 1; this.tape = new T.Group(); const tp = new T.Mesh(geo.tape, m.tape); tp.position.y = H + 0.045; this.tape.add(tp); for (const s of [-1, 1]) { const q = new T.Mesh(geo.tapeS, m.tape); q.position.set(s * (W / 2 + 0.02), H - 0.035, 0); this.tape.add(q); } this.tape.visible = false; this.body.add(this.tape);
    this.dots = []; if (!ghost) for (let i = 0; i < 4; i++) { const d = new T.Mesh(geo.dot, new T.MeshBasicMaterial({ color: '#e2483c' })); d.position.set(-0.02 + i * 0.115, 0.09, W / 2 + 0.022); this.body.add(d); this.dots.push(d); }
    this.squash = 0; this.vs = 0; this.size = 1; this.sizeTo = 1; this.cats = []; this.set();
  }
  set() { const a = this.open; this.fl.forEach((f, i) => { const s = i < 2 ? 1 : -1; const down = i < 2 ? 0.95 : 0.8; f.rotation[f.userData.ax] = s * (Math.PI - (Math.PI - down) * a) * (1) + (i < 2 ? (1 - a) * 0.0 : 0); f.position.y = (1 - a) * (i < 2 ? 0.012 : 0); }); }
  timer(t) { this.dots.forEach((d, i) => { d.material.color.set(i < t ? '#e2483c' : '#a97b49'); d.scale.setScalar(i < t ? 1 : 0.7); }); }
  hit(v = 1) { this.vs -= 3.4 * v; }
  update(dt) { this.open += (this.openTo - this.open) * Math.min(1, dt * 13); this.set(); this.vs += (-this.squash * 190 - this.vs * 11) * dt; this.squash += this.vs * dt; this.size += (this.sizeTo - this.size) * Math.min(1, dt * 10); const q = Math.max(-0.35, Math.min(0.35, this.squash)); this.body.scale.set(this.size * (1 - q * 0.5), (0.9 + this.size * 0.1) * (1 + q), this.size * (1 - q * 0.5)); }
}
