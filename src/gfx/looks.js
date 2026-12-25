// 猫の模様と顔。canvas に描いて立体へ写す。
//   body：横から見た絵（横 z -0.6〜0.45、縦 y 0〜0.95） head：左半分が正面・右半分が後ろ（横 x ±0.42、縦 y 0.2〜1.05）
//   face：表情8つ（0 ふつう 1 まばたき 2 にっこり 3 びっくり 4 わくわく 5 ねむい 6 むすっ 7 ぎゅっ）
export const LINE = '#3b2430';
const BW = 256;
const X = (z) => ((z + 0.6) / 1.05) * BW, Y = (y) => BW - (y / 0.95) * BW;
const HX = (x) => ((x + 0.42) / 0.84) * BW, HY = (y) => BW - ((y - 0.2) / 0.85) * BW;

// base 地・dark 模様・light 腹と口・eye 目・shape 目の形・draw 模様の関数の並び
export const LOOK = {
  masa: { base: '#f5a24a', dark: '#d9742a', light: '#fff4e0', eye: '#7cc24a', shape: 'almond', body: ['tabby', 'belly', 'socks'], head: ['m', 'muzzle'] },
  mochi: { base: '#fffaf2', dark: '#f3e2d4', light: '#ffffff', eye: '#5cb7e8', shape: 'dot', cheek: '#ffb3b0', body: ['belly'], head: ['muzzle'] },
  mane: { base: '#fffaf0', dark: '#3f3440', light: '#fffaf0', alt: '#f0954a', eye: '#f2b632', shape: 'round', body: ['calico'], head: ['calico', 'muzzle'] },
  ama: { base: '#4a4358', dark: '#352f44', light: '#6b6280', eye: '#ffd53d', shape: 'sharp', body: ['shine'], head: ['shine'] },
  bibi: { base: '#c9ccd8', dark: '#a6abbd', light: '#ffffff', eye: '#6fb7ef', shape: 'big', body: ['belly', 'socks'], head: ['muzzle', 'brow'] },
  guru: { base: '#3f3a4c', dark: '#2f2b3b', light: '#ffffff', eye: '#f0a83a', shape: 'round', body: ['belly', 'socks', 'tip'], head: ['hachi'] },
  oomata: { base: '#eebf62', dark: '#8a5528', light: '#fff1cf', eye: '#5fc09a', shape: 'almond', body: ['spots', 'belly', 'rings'], head: ['m', 'dots', 'muzzle'] },
  migi: { base: '#f0a04e', dark: '#453b4b', light: '#fff6e6', eye: '#8ed05a', eye2: '#ffc93c', shape: 'round', body: ['half', 'belly'], head: ['half', 'muzzle'] },
  yama: { base: '#a97a52', dark: '#5f4030', light: '#f6e4c8', eye: '#e0b43c', shape: 'almond', body: ['tabby', 'belly', 'rings'], head: ['m', 'muzzle'] },
  daruma: { base: '#d9604c', dark: '#a93f36', light: '#fff3e0', eye: '#4a3a3c', shape: 'dot', body: ['belly', 'tip'], head: ['daruma'] },
  koe: { base: '#f7ead6', dark: '#6b4a44', light: '#fff8ea', eye: '#4aa6f0', shape: 'almond', body: ['points'], head: ['mask'] },
  kana: { base: '#ffdca6', dark: '#eeb468', light: '#fffaf0', eye: '#7ab0e8', shape: 'big', body: ['tabby', 'belly', 'socks'], head: ['m', 'muzzle'] },
  mawa: { base: '#8fa3c0', dark: '#7186a8', light: '#c4d1e4', eye: '#f39a3c', shape: 'big', body: ['belly'], head: ['muzzle'] },
  ato: { base: '#ffffff', dark: '#4a4155', light: '#ffffff', eye: '#6ac28c', shape: 'round', body: ['paws', 'tip'], head: ['cap', 'muzzle'] },
  hako: { base: '#fff3df', dark: '#c88f58', light: '#ffffff', eye: '#b8793e', shape: 'big', body: ['saddle', 'belly', 'tip'], head: ['earcap', 'muzzle'] },
  chika: { base: '#d5dae2', dark: '#727b90', light: '#ffffff', eye: '#8fd06a', shape: 'sharp', body: ['tabby', 'belly', 'rings', 'tip'], head: ['m', 'muzzle'] },
  ikio: { base: '#ff9a3a', dark: '#3a2a35', light: '#fff6e4', eye: '#ffe04a', shape: 'sharp', body: ['tiger', 'belly', 'rings'], head: ['tiger', 'muzzle'] },
  tate: { base: '#9ed3c4', dark: '#3f8a84', light: '#f4fffa', eye: '#f5b53f', shape: 'round', body: ['tateyoko', 'belly'], head: ['lines', 'muzzle'] },
  kazo: { base: '#ffffff', dark: '#3f3a48', light: '#ffffff', eye: '#58a8dc', shape: 'round', body: ['dice'], head: ['ichi', 'muzzle'] },
  kira: { base: '#fffdf7', dark: '#38333f', light: '#ffd9d2', eye: '#a7d04c', shape: 'sharp', body: ['cow'], head: ['cow', 'muzzle'] },
  kima: { base: '#4b3b42', dark: '#e08a42', light: '#f3d2a2', eye: '#ffc23c', eye2: '#7fc86a', shape: 'round', body: ['sabi'], head: ['sabi'] },
  kei: { base: '#b56b42', dark: '#5a3229', light: '#fff4e2', eye: '#6b4a34', shape: 'almond', body: ['mane', 'socks', 'tip'], head: ['blaze'] },
  taishi: { base: '#efe6ff', dark: '#c3b0e6', light: '#ffffff', eye: '#58b8c9', shape: 'sleepy', body: ['belly', 'cloak'], head: ['crown', 'muzzle'] },
  futa: { base: '#fbf3ea', dark: '#8a6fc4', light: '#ffffff', eye: '#e8566a', shape: 'sharp', body: ['flame', 'belly'], head: ['flame', 'muzzle'] },
};
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const blob = (g, x, y, rx, ry, seed = 1, rot = 0) => { g.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2; const r = 1 + 0.13 * Math.sin(a * 3 + seed) + 0.08 * Math.sin(a * 5 + seed * 2.3); const u = Math.cos(a) * rx * r, v = Math.sin(a) * ry * r; g.lineTo(x + u * Math.cos(rot) - v * Math.sin(rot), y + u * Math.sin(rot) + v * Math.cos(rot)); } g.closePath(); g.fill(); };
const taper = (g, x0, y0, x1, y1, w, bend = 0) => { const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2; g.beginPath(); g.moveTo(x0 - w, y0); g.quadraticCurveTo(mx - w * 0.9, my, x1, y1); g.quadraticCurveTo(mx + w * 0.9, my, x0 + w, y0); g.closePath(); g.fill(); };

const BODY = {
  belly: (g, L, i) => { g.fillStyle = L.light; g.beginPath(); g.moveTo(X(0.32), Y(i.by + 0.12)); g.quadraticCurveTo(X(0.16), Y(i.by - 0.01), X(-0.05), Y(i.by - 0.055)); g.quadraticCurveTo(X(-0.2), Y(i.by - 0.09), X(-0.3), Y(i.by - 0.13)); g.lineTo(X(-0.3), Y(0.06)); g.lineTo(X(0.4), Y(0.0)); g.lineTo(X(0.45), Y(i.by + 0.2)); g.closePath(); g.fill(); g.fillStyle = L.base; g.fillRect(X(-0.29), Y(i.by - 0.1), X(-0.11) - X(-0.29), 200); g.fillRect(X(0.055), Y(i.by - 0.1), X(0.16) - X(0.055), 200); },
  socks: (g, L) => { g.fillStyle = L.light; g.fillRect(0, Y(0.075), BW, 200); },
  tip: (g, L) => { g.fillStyle = L.light === L.base ? L.dark : L.light; g.fillRect(0, 0, X(-0.335), Y(0.62)); },
  rings: (g, L) => { g.fillStyle = L.dark; for (let k = 0; k < 5; k++) g.fillRect(0, Y(0.44 + k * 0.1), X(-0.34), 11); },
  tabby: (g, L, i) => { g.fillStyle = L.dark; for (let k = 0; k < 7; k++) { const z = 0.12 - k * 0.068; taper(g, X(z), Y(i.by + 0.21 * i.fat), X(z - 0.015), Y(i.by - 0.06), 5.5, (k % 2 ? 4 : -4)); } for (const z of [0.115, -0.2]) for (const y of [0.1, 0.145]) g.fillRect(X(z - 0.06), Y(y), X(0.06) - X(0), 5); BODY.rings(g, L); },
  tiger: (g, L, i) => { g.fillStyle = L.dark; for (let k = 0; k < 6; k++) { const z = 0.13 - k * 0.08; taper(g, X(z), Y(i.by + 0.22 * i.fat), X(z + (k % 2 ? 0.03 : -0.03)), Y(i.by - 0.09), 9, k % 2 ? 9 : -9); } },
  spots: (g, L, i) => { for (let k = 0; k < 26; k++) { const z = 0.2 - (k % 9) * 0.06 - (k % 2) * 0.02, y = i.by + 0.14 - Math.floor(k / 9) * 0.085 + (k % 3) * 0.015; g.fillStyle = L.dark; blob(g, X(z), Y(y), 8.5, 7, k); g.fillStyle = '#d99a3e'; blob(g, X(z), Y(y), 4, 3, k + 2); } for (const z of [0.115, -0.2]) { g.fillStyle = L.dark; for (const y of [0.07, 0.13, 0.19]) blob(g, X(z), Y(y), 5, 4, y * 50); } },
  calico: (g, L, i) => { g.fillStyle = L.alt; blob(g, X(0.05), Y(i.by + 0.12), 34, 26, 1); g.fillStyle = L.dark; blob(g, X(-0.2), Y(i.by + 0.08), 28, 30, 3); g.fillStyle = L.alt; g.fillRect(0, 0, X(-0.34), Y(0.5)); g.fillStyle = L.dark; g.fillRect(0, 0, X(-0.34), Y(0.66)); },
  shine: (g, L, i) => { const q = g.createLinearGradient(0, Y(i.by + 0.2), 0, Y(0)); q.addColorStop(0, '#6a6284'); q.addColorStop(0.35, L.base); q.addColorStop(1, L.dark); g.fillStyle = q; g.fillRect(0, 0, BW, BW); },
  half: (g, L) => { g.fillStyle = L.dark; g.beginPath(); g.moveTo(X(-0.06), 0); for (let k = 0; k <= 10; k++) g.lineTo(X(-0.06 + (k % 2 ? 0.03 : -0.02)), (k / 10) * BW); g.lineTo(0, BW); g.lineTo(0, 0); g.fill(); },
  points: (g, L) => { const q = g.createLinearGradient(0, Y(0), 0, Y(0.2)); q.addColorStop(0, L.dark); q.addColorStop(0.45, L.dark); q.addColorStop(1, 'rgba(107,74,68,0)'); g.fillStyle = q; g.fillRect(0, 0, BW, BW); g.fillStyle = L.dark; g.fillRect(0, 0, X(-0.37), BW); },
  paws: (g, L, i) => { g.fillStyle = L.dark; const pw = (x, y, r) => { blob(g, x, y, r, r * 0.8, 1); for (const [a, b] of [[-1, -0.9], [-0.35, -1.4], [0.35, -1.4], [1, -0.9]]) { g.beginPath(); g.ellipse(x + a * r, y + b * r, r * 0.36, r * 0.44, 0, 0, 7); g.fill(); } }; pw(X(0.02), Y(i.by + 0.03), 13); pw(X(-0.2), Y(i.by + 0.06), 13); pw(X(-0.09), Y(i.by + 0.17), 10); },
  saddle: (g, L, i) => { g.fillStyle = L.dark; g.fillRect(X(-0.24), 0, X(0.03) - X(-0.24), Y(i.by + 0.02)); g.strokeStyle = '#a46d3c'; g.lineWidth = 5; g.strokeRect(X(-0.24), -10, X(0.03) - X(-0.24), Y(i.by + 0.02) + 10); g.fillStyle = '#f3dcb6'; g.fillRect(X(-0.13), 0, 12, Y(i.by + 0.02)); },
  tateyoko: (g, L, i) => { g.fillStyle = L.dark; for (let k = 0; k < 4; k++) g.fillRect(X(-0.32 + k * 0.066), 0, 8, Y(0.03)); for (let k = 0; k < 8; k++) g.fillRect(X(-0.04), Y(0.08 + k * 0.066), BW, 8); g.fillRect(0, 0, X(-0.37), 0); },
  dice: (g, L, i) => { g.fillStyle = L.dark; for (const [a, b] of [[0, 0], [-1, 1], [1, 1], [-1, -1], [1, -1]]) { g.beginPath(); g.arc(X(-0.09 + a * 0.095), Y(i.by + 0.055 + b * 0.062), 9.5, 0, 7); g.fill(); } for (const y of [0.42, 0.55, 0.68]) { g.beginPath(); g.arc(X(-0.45), Y(y), 9, 0, 7); g.fill(); } },
  cow: (g, L, i) => { g.fillStyle = L.dark; blob(g, X(0.08), Y(i.by + 0.13), 25, 20, 4); blob(g, X(-0.14), Y(i.by + 0.02), 20, 24, 2); blob(g, X(-0.27), Y(i.by + 0.17), 15, 13, 6); g.fillRect(0, 0, X(-0.34), Y(0.52)); },
  sabi: (g, L) => { for (let k = 0; k < 46; k++) { const a = Math.sin(k * 12.9898) * 43758.5; const b = Math.sin(k * 78.233) * 12543.1; g.fillStyle = k % 3 ? L.dark : L.light; blob(g, (a - Math.floor(a)) * BW, (b - Math.floor(b)) * BW, 7 + (k % 5) * 3, 5 + (k % 4) * 2, k); } },
  mane: (g, L, i) => { g.fillStyle = L.dark; for (let k = 0; k < 12; k++) taper(g, X(0.2 - k * 0.045), 0, X(0.19 - k * 0.045), Y(i.by + 0.07 - (k % 2) * 0.03), 8); g.fillRect(0, 0, X(-0.34), BW); },
  cloak: (g, L, i) => { const q = g.createLinearGradient(0, Y(i.by + 0.2), 0, Y(i.by - 0.06)); q.addColorStop(0, L.dark); q.addColorStop(1, 'rgba(195,176,230,0)'); g.fillStyle = q; g.fillRect(0, 0, X(0.12), BW); },
  flame: (g, L, i) => { g.fillStyle = L.dark; for (let k = 0; k < 5; k++) taper(g, X(-0.24 + k * 0.075), Y(i.by + 0.22), X(-0.26 + k * 0.075), Y(i.by + 0.0 + (k % 2) * 0.05), 9, 10); g.fillRect(0, 0, X(-0.34), Y(0.48)); g.fillStyle = '#ff8a5c'; g.fillRect(0, 0, X(-0.34), Y(0.66)); },
};
// 頭：side 0 正面 1 後ろ
const HEAD = {
  muzzle: (g, L, i, s) => { if (s) return; g.fillStyle = L.light; g.beginPath(); g.ellipse(HX(0), HY(i.hy - i.hr * 0.42), 34 * i.k, 24 * i.k, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(HX(-0.035), HY(i.hy - 0.05)); g.quadraticCurveTo(HX(0), HY(i.hy + i.hr * 0.5), HX(0.035), HY(i.hy - 0.05)); g.fill(); },
  m: (g, L, i, s) => { g.fillStyle = L.dark; for (const x of [-0.062, 0, 0.062]) taper(g, HX(x), HY(i.hy + i.hr * 1.02), HX(x * 0.7), HY(i.hy + i.hr * 0.42), 6); for (const q of [-1, 1]) for (const y of [0.02, -0.3]) { g.beginPath(); g.moveTo(HX(q * i.hr * 1.3), HY(i.hy + i.hr * (y + 0.12))); g.lineTo(HX(q * i.hr * 0.8), HY(i.hy + i.hr * y)); g.lineTo(HX(q * i.hr * 1.3), HY(i.hy + i.hr * (y - 0.12))); g.fill(); } if (s) for (let k = 0; k < 3; k++) g.fillRect(HX(-0.12 + k * 0.03), HY(i.hy + 0.08 - k * 0.07), HX(0.24 - k * 0.06) - HX(0), 7); },
  tiger: (g, L, i, s) => { HEAD.m(g, L, i, s); g.fillStyle = L.dark; for (const x of [-0.13, 0.13]) taper(g, HX(x), HY(i.hy + i.hr), HX(x * 0.8), HY(i.hy + i.hr * 0.5), 6); },
  calico: (g, L, i, s) => { const q = s ? -1 : 1; g.fillStyle = L.alt; blob(g, HX(-0.17 * q), HY(i.hy + 0.15), 46, 42, 2); g.fillStyle = L.dark; blob(g, HX(0.18 * q), HY(i.hy + 0.17), 42, 42, 5); },
  shine: (g, L, i) => { const q = g.createRadialGradient(HX(-0.04), HY(i.hy + 0.16), 6, HX(0), HY(i.hy), 90); q.addColorStop(0, '#6a6284'); q.addColorStop(0.5, L.base); q.addColorStop(1, L.dark); g.fillStyle = q; g.fillRect(0, 0, BW, BW); },
  brow: (g, L, i, s) => { if (s) return; g.fillStyle = '#8d93a8'; for (const q of [-1, 1]) { g.save(); g.translate(HX(q * 0.085), HY(i.hy + i.hr * 0.52)); g.rotate(q * 0.45); g.beginPath(); g.ellipse(0, 0, 12, 4.5, 0, 0, 7); g.fill(); g.restore(); } },
  hachi: (g, L, i, s) => { if (s) return; g.fillStyle = L.light; g.beginPath(); g.moveTo(HX(0), HY(i.hy + i.hr * 0.85)); g.quadraticCurveTo(HX(0.06), HY(i.hy + 0.02), HX(0.25), HY(i.hy - 0.1)); g.lineTo(HX(0.2), HY(i.hy - 0.3)); g.lineTo(HX(-0.2), HY(i.hy - 0.3)); g.lineTo(HX(-0.25), HY(i.hy - 0.1)); g.quadraticCurveTo(HX(-0.06), HY(i.hy + 0.02), HX(0), HY(i.hy + i.hr * 0.85)); g.fill(); g.fillStyle = L.base; blob(g, HX(0.055), HY(i.hy - i.hr * 0.72), 9, 6, 1); },
  dots: (g, L, i) => { g.fillStyle = L.dark; for (const q of [-1, 1]) for (const [a, b] of [[0.9, 0.1], [1.05, -0.2], [0.85, -0.42]]) blob(g, HX(q * a * i.hr), HY(i.hy + b * i.hr), 6, 5, a * 9); },
  half: (g, L, i, s) => { g.fillStyle = L.dark; g.beginPath(); const q = s ? -1 : 1; g.moveTo(HX(0), 0); for (let k = 0; k <= 12; k++) g.lineTo(HX(k % 2 ? 0.014 : -0.012), (k / 12) * BW); g.lineTo(HX(0.42 * q), BW); g.lineTo(HX(0.42 * q), 0); g.fill(); },
  daruma: (g, L, i, s) => { if (s) return; g.fillStyle = L.light; g.beginPath(); g.ellipse(HX(0), HY(i.hy - i.hr * 0.12), 62 * i.k, 54 * i.k, 0, 0, 7); g.fill(); g.fillStyle = LINE; for (const q of [-1, 1]) { g.save(); g.translate(HX(q * 0.1), HY(i.hy + i.hr * 0.45)); g.rotate(-q * 0.35); g.beginPath(); g.ellipse(0, 0, 21, 8, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#ffc94a'; g.fillRect(HX(-0.018), HY(i.hy + i.hr * 0.95), 11, 12); },
  mask: (g, L, i, s) => { const paint = (x, y, r) => { const q = g.createRadialGradient(x, y, r * 0.25, x, y, r); q.addColorStop(0, L.dark); q.addColorStop(0.55, 'rgba(107,74,68,.85)'); q.addColorStop(1, 'rgba(107,74,68,0)'); g.fillStyle = q; g.fillRect(0, 0, BW, BW); }; if (!s) paint(HX(0), HY(i.hy - i.hr * 0.2), 62 * i.k); g.fillStyle = L.dark; for (const q of [-1, 1]) blob(g, HX(q * i.hr * 0.95), HY(i.hy + i.hr * 1.25), 24, 36, 2); },
  cap: (g, L, i, s) => { g.fillStyle = L.dark; g.beginPath(); g.ellipse(HX(0), HY(i.hy + i.hr * 1.0), 60, 36, 0, 0, 7); g.fill(); for (const q of [-1, 1]) blob(g, HX(q * i.hr * 0.85), HY(i.hy + i.hr * 1.2), 22, 30, 2); if (!s) { g.fillStyle = L.light; g.beginPath(); g.moveTo(HX(-0.03), HY(i.hy + 0.06)); g.lineTo(HX(0), HY(i.hy + i.hr * 1.1)); g.lineTo(HX(0.03), HY(i.hy + 0.06)); g.fill(); } },
  earcap: (g, L, i) => { g.fillStyle = L.dark; for (const q of [-1, 1]) blob(g, HX(q * i.hr * 0.8), HY(i.hy + i.hr * 0.72), 34, 24, 2, q * 0.5); },
  lines: (g, L, i) => { g.fillStyle = L.dark; for (let k = 0; k < 3; k++) g.fillRect(HX(-0.1), HY(i.hy + i.hr * (0.95 - k * 0.24)), HX(0.1) - HX(-0.1), 6); for (const q of [-1, 1]) for (let k = 0; k < 2; k++) g.fillRect(HX(q * i.hr * 1.0) - 14, HY(i.hy - i.hr * (0.05 + k * 0.28)), 28, 6); },
  ichi: (g, L, i, s) => { g.fillStyle = L.dark; if (s) { for (const [a, b] of [[-1, 0], [1, 0]]) { g.beginPath(); g.arc(HX(a * 0.07), HY(i.hy + b), 13, 0, 7); g.fill(); } } else { g.fillStyle = '#e2574c'; g.beginPath(); g.arc(HX(0), HY(i.hy + i.hr * 0.62), 12, 0, 7); g.fill(); g.fillStyle = L.dark; } for (const q of [-1, 1]) blob(g, HX(q * i.hr * 0.8), HY(i.hy + i.hr * 1.0), 20, 18, 3); },
  cow: (g, L, i, s) => { const q = s ? -1 : 1; g.fillStyle = L.dark; blob(g, HX(-0.12 * q), HY(i.hy + 0.1), 40, 48, 2); blob(g, HX(0.2 * q), HY(i.hy + 0.22), 22, 26, 7); },
  sabi: (g, L) => { for (let k = 0; k < 40; k++) { const a = Math.sin(k * 42.1) * 9758.5; const b = Math.sin(k * 7.33) * 2543.1; g.fillStyle = k % 3 ? L.dark : L.light; blob(g, (a - Math.floor(a)) * BW, (b - Math.floor(b)) * BW, 7 + (k % 5) * 3, 5 + (k % 4) * 3, k); } },
  blaze: (g, L, i, s) => { g.fillStyle = L.dark; for (let k = 0; k < 5; k++) taper(g, HX(-0.06 + k * 0.03), 0, HX(-0.05 + k * 0.026), HY(i.hy + i.hr * (0.5 - (k % 2) * 0.15)), 8); if (!s) { g.fillStyle = L.light; g.beginPath(); g.moveTo(HX(-0.02), HY(i.hy + 0.07)); g.lineTo(HX(0.02), HY(i.hy + 0.07)); g.lineTo(HX(0.075), HY(i.hy - i.hr * 0.75)); g.lineTo(HX(-0.075), HY(i.hy - i.hr * 0.75)); g.fill(); } },
  crown: (g, L, i, s) => { g.fillStyle = L.dark; g.beginPath(); g.moveTo(HX(-0.13), HY(i.hy + i.hr * 1.2)); for (const [a, b] of [[-0.12, 0.45], [-0.06, 0.75], [0, 0.35], [0.06, 0.75], [0.12, 0.45], [0.13, 1.2]]) g.lineTo(HX(a), HY(i.hy + i.hr * b)); g.fill(); },
  flame: (g, L, i, s) => { g.fillStyle = L.dark; taper(g, HX(0), HY(i.hy + i.hr * 1.05), HX(0), HY(i.hy + i.hr * 0.35), 10); for (const q of [-1, 1]) taper(g, HX(q * 0.07), HY(i.hy + i.hr * 1.05), HX(q * 0.05), HY(i.hy + i.hr * 0.55), 7); if (!s) { g.fillStyle = '#ff8a5c'; for (const q of [-1, 1]) { g.save(); g.translate(HX(q * i.hr * 0.86), HY(i.hy - i.hr * 0.18)); g.rotate(q * 0.3); g.beginPath(); g.ellipse(0, 0, 13, 5, 0, 0, 7); g.fill(); g.restore(); } } },
};
const FC = 192;
function eye(g, x, y, r, L, col, ex, side) {
  const S = { round: [1, 1.08, 0], big: [1.18, 1.22, 0], almond: [1.06, 0.92, 0.16], sharp: [1.08, 0.82, 0.3], sleepy: [1.08, 0.86, -0.04], dot: [0.62, 0.74, 0] }[L.shape];
  const w = r * S[0], h = r * S[1];
  g.save(); g.translate(x, y); g.rotate(-side * S[2]);
  g.strokeStyle = LINE; g.lineCap = 'round'; g.lineWidth = 6;
  if (ex === 1 || ex === 5 && L.shape === 'dot') { g.beginPath(); g.arc(0, -h * 0.35, w * 0.95, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke(); g.restore(); return; }
  if (ex === 2) { g.beginPath(); g.arc(0, h * 0.55, w * 0.95, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); g.restore(); return; }
  if (ex === 7) { g.beginPath(); g.moveTo(-side * w * 0.8, -h * 0.6); g.lineTo(side * w * 0.6, 0); g.lineTo(-side * w * 0.8, h * 0.6); g.stroke(); g.restore(); return; }
  if (L.shape === 'dot') { g.fillStyle = LINE; g.beginPath(); g.ellipse(0, 0, w * (ex === 3 ? 0.8 : 1), h * (ex === 3 ? 0.8 : 1), 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-w * 0.3, -h * 0.35, w * 0.33, 0, 7); g.fill(); g.beginPath(); g.arc(w * 0.3, h * 0.35, w * 0.16, 0, 7); g.fill(); g.restore(); return; }
  g.save(); g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, 7); g.clip();
  g.fillStyle = '#fff'; g.fillRect(-w, -h, w * 2, h * 2);
  const q = g.createLinearGradient(0, -h, 0, h); q.addColorStop(0, shade(col, -0.32)); q.addColorStop(0.55, col); q.addColorStop(1, shade(col, 0.42)); g.fillStyle = q; g.fillRect(-w, -h, w * 2, h * 2);
  const pw = ex === 3 ? 0.16 : ex === 4 ? 0.62 : ex === 6 ? 0.24 : 0.42; g.fillStyle = '#2a1a28'; g.beginPath(); g.ellipse(0, h * 0.02, w * pw, h * (ex === 4 ? 0.8 : 0.74), 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(40,20,45,.28)'; g.fillRect(-w, -h, w * 2, h * 0.5);
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-w * 0.34, -h * 0.38, w * 0.27, h * 0.25, 0, 0, 7); g.fill(); g.beginPath(); g.arc(w * 0.36, h * 0.42, w * 0.13, 0, 7); g.fill();
  if (ex === 5 || ex === 6 || (L.shape === 'sleepy' && ex !== 3 && ex !== 4)) { g.fillStyle = L.lid ?? L.base; g.fillRect(-w, -h, w * 2, h * (ex === 5 ? 1.05 : 0.68)); }
  g.restore();
  g.lineWidth = 4; g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, 7); g.stroke();
  g.lineWidth = 7.5; const top = ex === 5 ? 0.05 : ex === 6 || (L.shape === 'sleepy' && ex !== 3 && ex !== 4) ? -0.34 : -1; if (top === -1) { g.beginPath(); g.ellipse(0, 0, w, h, 0, 1.12 * Math.PI, 1.88 * Math.PI); g.stroke(); } else { g.beginPath(); g.moveTo(-w * 1.02, h * top + (ex === 6 ? -side * -5 : 0)); g.lineTo(w * 1.02, h * top + (ex === 6 ? side * -5 : 0)); g.stroke(); }
  g.beginPath(); g.moveTo(side * w * 0.9, -h * 0.42); g.lineTo(side * w * 1.24, -h * 0.72); g.lineWidth = 4.5; g.stroke();
  g.restore();
}
export function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`; }
export function faceSheet(L) {
  const c = cv(FC * 4, FC * 2), g = c.getContext('2d');
  for (let e = 0; e < 8; e++) {
    g.save(); g.translate((e % 4) * FC, Math.floor(e / 4) * FC); g.beginPath(); g.rect(0, 0, FC, FC); g.clip();
    const cx = FC / 2, ey = FC * 0.5;
    for (const s of [-1, 1]) eye(g, cx + s * FC * 0.232, ey, FC * 0.112, L, s > 0 && L.eye2 ? L.eye2 : L.eye, e, s);
    if (L.cheek || e === 2 || e === 4) { g.fillStyle = L.cheek ?? 'rgba(255,120,120,.42)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * FC * 0.33, FC * 0.655, FC * 0.062, FC * 0.036, 0, 0, 7); g.fill(); } }
    // 鼻と口
    const ny = FC * 0.62; g.fillStyle = L.nose ?? '#e8787a'; g.beginPath(); g.moveTo(cx - 11, ny - 7); g.quadraticCurveTo(cx, ny - 12, cx + 11, ny - 7); g.quadraticCurveTo(cx + 5, ny + 5, cx, ny + 7); g.quadraticCurveTo(cx - 5, ny + 5, cx - 11, ny - 7); g.fill();
    g.strokeStyle = LINE; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, ny + 7); g.lineTo(cx, ny + 13); g.stroke();
    if (e === 3 || e === 4) { g.fillStyle = '#b8434f'; g.beginPath(); g.ellipse(cx, ny + 24, e === 3 ? 9 : 14, e === 3 ? 12 : 11, 0, 0, 7); g.fill(); g.stroke(); if (e === 4) { g.fillStyle = '#ff9a9a'; g.beginPath(); g.ellipse(cx, ny + 30, 8, 5, 0, 0, 7); g.fill(); } }
    if (e !== 3) { g.beginPath(); const up = e === 6 ? -1 : 1; if (up > 0) { g.arc(cx - 11, ny + 12, 11, 0.05 * Math.PI, 0.85 * Math.PI); g.moveTo(cx + 21, ny + 16); g.arc(cx + 11, ny + 12, 11, 0.15 * Math.PI, 0.95 * Math.PI); } else { g.moveTo(cx - 18, ny + 24); g.quadraticCurveTo(cx, ny + 8, cx + 18, ny + 24); } g.stroke(); }
    g.restore();
  }
  return c;
}
export function paintCat(id, info) {
  const L = LOOK[id]; const i = { ...info, k: info.hr / 0.215 };
  const b = cv(BW, BW), g = b.getContext('2d'); g.fillStyle = L.base; g.fillRect(0, 0, BW, BW); for (const k of L.body) BODY[k](g, L, i);
  const h = cv(BW * 2, BW);
  for (const s of [0, 1]) { const one = cv(BW, BW), q = one.getContext('2d'); q.fillStyle = L.base; q.fillRect(0, 0, BW, BW); for (const k of L.head) HEAD[k](q, L, i, s); if (!s) { q.fillStyle = L.ear ?? '#ffb0ac'; for (const e of [-1, 1]) { q.globalAlpha = 0.8; blob(q, HX(e * i.hr * 0.86), HY(i.hy + i.hr * 1.04), 9 * i.k, 15 * i.k, 2, e * 0.25); q.globalAlpha = 1; } } h.getContext('2d').drawImage(one, s * BW, 0); }
  return { body: b, head: h, face: faceSheet(L) };
}
