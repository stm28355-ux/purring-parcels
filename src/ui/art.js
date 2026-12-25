// 画面の紙物：段ボール・テープ・荷札の地、場所の小さな絵、手がかりの小さな盤、しるし。
import { kraft, stencil, backdrop, cutout, CUT, SET, THEME, rnd } from '../gfx/paper.js';
import { DIRS, CATS } from '../core/cats.js';

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const url = (c) => `url(${c.toDataURL()})`;
// ガムテープ：布目とつや
function tape(w, h, base = '#f3dfb0') {
  const c = cv(w, h), g = c.getContext('2d'), r = rnd(5); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 4) { g.fillStyle = 'rgba(150,100,40,.07)'; g.fillRect(0, y, w, 1.6); } for (let x = 0; x < w; x += 5) { g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, 0, 1.6, h); }
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(r() * w, r() * h, 10 + r() * 40, 1); } return c;
}
export function paintVars() {
  const st = document.documentElement.style;
  st.setProperty('--kraft', url(kraft(420, 420, { seed: 3 }))); st.setProperty('--kraft-dark', url(kraft(420, 420, { seed: 8, base: '#b98449' }))); st.setProperty('--kraft-light', url(kraft(420, 420, { seed: 9, base: '#ecc88f' })));
  st.setProperty('--flute', url(kraft(256, 18, { flute: true, base: '#e8c48c' }))); st.setProperty('--tape', url(tape(300, 90)));
}
// 型抜き文字の画像（題名・見出し）
export function stencilImg(text, size, color = '#7d3f2a', o = {}) { const c = cv(Math.round(size * (text.length * 1.16 + 0.4)), Math.round(size * 1.45)); const w = stencil(c.getContext('2d'), text, c.width / 2, c.height / 2, size, color, o); return { src: c.toDataURL(), w: c.width, h: c.height, tw: w }; }

const arts = new Map();
export function placeArt(p, w = 420, h = 300) {
  const key = `${p}:${w}:${h}`; if (arts.has(key)) return arts.get(key);
  const c = cv(w, h), g = c.getContext('2d'); const T = THEME[p]; g.drawImage(backdrop(p), 0, 0, w, h * 0.86); g.fillStyle = T.edge; g.fillRect(0, h * 0.74, w, h * 0.26);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) { g.fillStyle = T.tile[(i + j) % T.tile.length]; const x0 = w * (0.06 + i * 0.098), y0 = h * (0.8 + j * 0.1); g.fillRect(x0, y0, w * 0.094, h * 0.092); }
  const l = SET[p].back; const k = w / 1500 * 1.35; for (const [n, u, , q] of l) { const im = cutout(n, p), [cw, ch] = CUT[n]; const ww = cw * k * q * 0.82, hh = ch * k * q * 0.82; const x = w / 2 + u * (w / 2 - ww * 0.42) - ww / 2; g.save(); g.shadowColor = 'rgba(60,30,20,.45)'; g.shadowBlur = 5; g.shadowOffsetX = 3; g.shadowOffsetY = 3; g.drawImage(im, x, h * 0.8 - hh, ww, hh); g.restore(); }
  const u = c.toDataURL(); arts.set(key, u); return u;
}

// 矢印のしるし（段ボールを切り抜いた形）
export const ARROW = (d, s = 30, col = 'currentColor') => (d < 0
  ? `<svg viewBox="0 0 32 32" width="${s}" height="${s}"><circle cx="16" cy="16" r="6.5" fill="${col}"/></svg>`
  : `<svg viewBox="0 0 32 32" width="${s}" height="${s}"><path transform="rotate(${d * 90} 16 16)" d="M16 4 L27 16 H20.5 V28 H11.5 V16 H5 Z" fill="${col}"/></svg>`);
const CAP = '#e2483c', CAT = '#4a3340';
const kidDot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${CAP}" stroke="#7a1f18" stroke-width="1"/><path d="M${x - r} ${y} h${r * 2} v${r * 0.45} h-${r * 2}z" fill="#7a1f18"/>`;
export const catFace = (x, y, r, col = CAT, eye = '#ffd35c') => `<path d="M${x - r} ${y - r * 0.2} L${x - r * 0.95} ${y - r * 1.25} L${x - r * 0.3} ${y - r * 0.85} H${x + r * 0.3} L${x + r * 0.95} ${y - r * 1.25} L${x + r} ${y - r * 0.2} A${r} ${r * 0.9} 0 0 1 ${x - r} ${y - r * 0.2}Z" fill="${col}"/><circle cx="${x - r * 0.4}" cy="${y - r * 0.05}" r="${r * 0.2}" fill="${eye}"/><circle cx="${x + r * 0.4}" cy="${y - r * 0.05}" r="${r * 0.2}" fill="${eye}"/>`;
const arrowLine = (x1, y1, x2, y2, col, w = 2.4, id = '') => { const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return ''; const hx = x2, hy = y2, s = 4.4; return `<path d="M${x1} ${y1} L${hx - Math.cos(a) * s} ${hy - Math.sin(a) * s}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round"${id}/><path d="M${hx} ${hy} L${hx - Math.cos(a - 0.55) * s * 1.7} ${hy - Math.sin(a - 0.55) * s * 1.7} L${hx - Math.cos(a + 0.55) * s * 1.7} ${hy - Math.sin(a + 0.55) * s * 1.7}Z" fill="${col}"/>`; };
// 1歩の写真：猫をまん中に置いて、まわり2マスを大きく。きみ（赤い帽子）が遠い時は、ふちに寄せる
export function replay(run, t) {
  const u = 20, R = 2.62, c0 = [t.x - t.to[0], t.y - t.to[1]], cl = (v, m) => Math.max(-m, Math.min(m, v)), P = (v) => +(v * u).toFixed(1);
  let o = `<svg class="rep" viewBox="${-R * u} ${-R * u} ${R * 2 * u} ${R * 2 * u}"><rect x="${-R * u}" y="${-R * u}" width="${R * 2 * u}" height="${R * 2 * u}" fill="#cfa873"/>`;
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const c = run.cells[c0[1] + dy]?.[c0[0] + dx]; if (!c) continue; const f = c === '#' ? '#8c6a4a' : c === '~' ? '#a9dcee' : '^>v<'.includes(c) ? '#f0cfc4' : c === 'A' ? '#b7bcc4' : '{}'.includes(c) ? '#aab4c0' : '#fdf5e0'; o += `<rect x="${P(dx - 0.5) + 0.6}" y="${P(dy - 0.5) + 0.6}" width="${u - 1.2}" height="${u - 1.2}" rx="2" fill="${f}"/>`; }
  for (const [x, y] of t.b ?? []) { const dx = x - c0[0], dy = y - c0[1]; if (Math.abs(dx) < 4 && Math.abs(dy) < 4) o += `<rect x="${P(dx - 0.5) + 2}" y="${P(dy - 0.5) + 2}" width="${u - 4}" height="${u - 4}" fill="#e0a050" stroke="#7d3f2a" stroke-width="2"/>`; }
  const d = t.s < 0 ? [0, 0] : DIRS[t.s], q = [cl(t.p[0] - d[0] - c0[0], 2), cl(t.p[1] - d[1] - c0[1], 2)], p = [q[0] + d[0] * 0.95, q[1] + d[1] * 0.95];
  o += kidDot(P(q[0]), P(q[1]), u * 0.36); if (t.s >= 0) o += arrowLine(P(q[0]), P(q[1]), P(cl(p[0], 2.55)), P(cl(p[1], 2.55)), CAP, 4);
  o += catFace(0, 1.5, u * 0.5); if (t.to[0] || t.to[1]) o += arrowLine(0, 0, P(cl(t.to[0], 2.5)), P(cl(t.to[1], 2.5)), CAT, 4); return `${o}</svg>`;
}
// 向きの札：赤＝きみ、黒＝猫。動かない時は点
export const wayChip = (dx, dy, cat) => `<i class="way ${cat ? 'c' : 'k'}"><svg viewBox="-10 -10 20 20" width="15" height="15">${dx || dy ? `<path transform="rotate(${(Math.atan2(dy, dx) * 180 / Math.PI).toFixed(0)})" d="M-8 -2.4 H1 V-7.5 L9 0 L1 7.5 V2.4 H-8Z" fill="#fff"/>` : '<circle r="3" fill="#fff"/>'}</svg></i>`;
export const boxIcon = (s = 34, n = '') => `<svg viewBox="0 0 40 34" width="${s}" height="${s * 0.85}"><path d="M5 12 L20 6 L35 12 L20 18Z" fill="#9c6b38"/><path d="M5 12 V27 L20 33 V18Z" fill="#dba968"/><path d="M35 12 V27 L20 33 V18Z" fill="#c08a4c"/><path d="M5 12 L0 6 L15 1 L20 6Z M35 12 L40 6 L25 1 L20 6Z" fill="#ecc88f"/><path d="M5 12 L20 6 L35 12 L20 18Z M5 12 V27 L20 33 L35 27 V12 M20 18 V33 M5 12 L0 6 L15 1 L20 6 L25 1 L40 6 L35 12" fill="none" stroke="#4a3038" stroke-width="1.6" stroke-linejoin="round"/>${n !== '' ? `<text x="20" y="24" text-anchor="middle" font-size="12" font-weight="900" fill="#4a3038">${n}</text>` : ''}</svg>`;
export const pawIcon = (s = 18, col = 'currentColor') => `<svg viewBox="0 0 32 32" width="${s}" height="${s}"><g fill="${col}"><ellipse cx="16" cy="21" rx="8.5" ry="7"/><ellipse cx="6" cy="13" rx="3.2" ry="4"/><ellipse cx="12.5" cy="7.5" rx="3.2" ry="4"/><ellipse cx="19.5" cy="7.5" rx="3.2" ry="4"/><ellipse cx="26" cy="13" rx="3.2" ry="4"/></g></svg>`;
export const truckIcon = (s = 46) => `<svg viewBox="0 0 60 34" width="${s}" height="${s * 0.57}"><rect x="2" y="3" width="36" height="22" rx="2" fill="#fff6e2" stroke="#4a3038" stroke-width="2"/><rect x="2" y="15" width="36" height="5" fill="#e8553d"/><path d="M38 9 H49 L57 17 V25 H38Z" fill="#e8553d" stroke="#4a3038" stroke-width="2"/><path d="M42 12 H48 L53 17 H42Z" fill="#cfeaf5"/><circle cx="13" cy="27" r="5.5" fill="#4a3038"/><circle cx="13" cy="27" r="2" fill="#fff"/><circle cx="46" cy="27" r="5.5" fill="#4a3038"/><circle cx="46" cy="27" r="2" fill="#fff"/></svg>`;
export const catName = (k, kn) => (kn ? CATS[k].name : '？？？');

// ---- 遊び方の絵：小さな盤に、きみ・猫・箱・矢印を並べる ----
export function scene2(W, H, list, u = 34) {
  const X = (x) => (x + 0.5) * u; let o = `<svg viewBox="0 0 ${W * u} ${H * u}" width="${W * u}" height="${H * u}">`;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) o += `<rect x="${x * u + 1}" y="${y * u + 1}" width="${u - 2}" height="${u - 2}" rx="4" fill="${(x + y) % 2 ? '#f7e9cb' : '#fff5de'}"/>`;
  for (const [t, x, y, a, b] of list) {
    if (t === 'kid') o += kidDot(X(x), X(y), u * 0.3);
    if (t === 'cat') o += catFace(X(x), X(y) + 3, u * 0.32, a ?? CAT); if (t === 'known') o += catFace(X(x), X(y) + 3, u * 0.32, a ?? CAT) + `<rect x="${X(x) - u * 0.24}" y="${X(y) + u * 0.33}" width="${u * 0.48}" height="4" rx="2" fill="#e2483c"/>`;
    if (t === 'box') o += `<g transform="translate(${x * u + 1} ${y * u + 3})">${boxIcon(u - 2, a ?? '')}</g>`;
    if (t === 'go') o += arrowLine(X(x), X(y), X(a), X(b), '#e2483c', 4); if (t === 'cgo') o += arrowLine(X(x), X(y), X(a), X(b), '#4a3340', 4);
    if (t === 'fill') o += `<rect x="${x * u + 1}" y="${y * u + 1}" width="${u - 2}" height="${u - 2}" rx="4" fill="${a}"/>`;
    if (t === 'text') o += `<text x="${X(x)}" y="${X(y) + 6}" text-anchor="middle" font-size="${b ?? 17}" font-weight="900" fill="#7d3f2a">${a}</text>`;
    if (t === 'paw') o += `<g transform="translate(${X(x) - 8} ${X(y) - 8})">${pawIcon(16, a ?? '#e2483c')}</g>`; if (t === 'truck') o += `<g transform="translate(${x * u} ${y * u + 4})">${truckIcon(u * 1.7)}</g>`;
  }
  return `${o}</svg>`;
}

// 残りの箱：下から 4・3・2・1 と積んだ段ボール箱
export function boxPile(n) {
  const c = Math.min(10, Math.max(0, n)), base = c > 6 ? 4 : 3, W = 32, H = 24, D = 7; let o = '', left = c, y = 0;
  const one = (x, yy) => `<g transform="translate(${x} ${yy})"><path d="M0 ${D} L${D} 0 H${W + D - 2} L${W} ${D}Z" fill="#f3d6a4"/><path d="M${W} ${D} L${W + D - 2} 0 V${H - D} L${W} ${H}Z" fill="#b47d42"/><path d="M0 ${D} H${W} V${H + 1} H0Z" fill="#dba968"/><path d="M${W / 2 - 4} ${D} L${W / 2 + 2} 0 H${W / 2 + 9} L${W / 2 + 4} ${D} V${D + 6} H${W / 2 - 4}Z" fill="#fff3d6"/><path d="M0 ${D} L${D} 0 H${W + D - 2} V${H - D} L${W} ${H + 1} H0Z M0 ${D} H${W} V${H} M${W} ${D} L${W + D - 2} 0" fill="none" stroke="#4a3038" stroke-width="2" stroke-linejoin="round"/><g fill="#a3341f"><circle cx="7" cy="${H - 3.4}" r="2.1"/><circle cx="4.2" cy="${H - 6.6}" r="1"/><circle cx="7" cy="${H - 7.6}" r="1"/><circle cx="9.8" cy="${H - 6.6}" r="1"/></g></g>`;
  for (let row = base; left > 0; row--) { const k = Math.min(row, left); for (let i = 0; i < k; i++) o += one(2 + (base - row) * (W / 2) + i * W, -y); left -= k; y += H - D + 1; }
  const rows = base, h = rows * (H - D + 1) + D + 3; return `<svg viewBox="0 ${H + 3 - h} ${base * W + D + 2} ${h}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${o}</svg>`;
}
