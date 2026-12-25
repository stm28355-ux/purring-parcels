// 盤（1回分の町の配置）を種から作る。
import { rand } from './rng.js';
import { DIRS } from './cats.js';

export const PLACES = [
  { id: 'roji', name: 'うらろじ', W: 9, H: 6, walls: [5, 7], floor: null },
  { id: 'furo', name: 'ふろや通り', W: 10, H: 6, walls: [5, 7], floor: 'wet' },
  { id: 'dokan', name: '土管の空き地', W: 9, H: 7, walls: [5, 7], floor: 'pipe' },
  { id: 'saka', name: 'さかみち', W: 11, H: 6, walls: [6, 8], floor: 'slope' },
  { id: 'niwa', name: '荷さばき場', W: 10, H: 7, walls: [6, 8], floor: 'belt' },
  { id: 'yane', name: '屋根の上', W: 11, H: 7, walls: [8, 11], floor: null },
];

export function rngOf(seed) { let z = seed >>> 0; const f = () => { const [v, n] = rand(z); z = n; return v; }; f.int = (a, b) => a + Math.floor(f() * (b - a + 1)); f.pick = (l) => l[Math.floor(f() * l.length)]; f.mix = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }; return f; }

function reach(g, W, H, x, y) {
  const seen = new Set([`${x},${y}`]), q = [[x, y]];
  while (q.length) { const [a, b] = q.pop(); for (const [i, j] of DIRS) { const u = a + i, v = b + j; if (u < 0 || v < 0 || u >= W || v >= H || g[v][u] === '#' || seen.has(`${u},${v}`)) continue; seen.add(`${u},${v}`); q.push([u, v]); } }
  return seen.size;
}

// wild：この場所にいる猫、team：連れて行く猫
export function makeBoard({ place = 0, seed = 1, wild = ['masa', 'mochi'], team = [], boxes = 5, limit = 60 }) {
  const P = PLACES[place];
  const { W, H } = P;
  for (let t = 0; ; t++) {
    const r = rngOf(seed * 7919 + place * 104729 + t * 31);
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    let n = r.int(...P.walls);
    while (n > 0) { const x = r.int(0, W - 1), y = r.int(0, H - 1); if (g[y][x] === '.') { g[y][x] = '#'; n--; } }
    const p = [r.int(3, W - 4), r.int(2, H - 2)];
    if (g[p[1]][p[0]] === '#') continue;
    const open = g.flat().filter((c) => c !== '#').length;
    if (reach(g, W, H, p[0], p[1]) !== open) continue;
    // 行き止まり（出口1つ）は多くしない
    let dead = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] !== '#') { const e = DIRS.filter(([i, j]) => g[y + j]?.[x + i] && g[y + j][x + i] !== '#').length; if (e <= 1) dead++; }
    if (dead > 1) continue;
    const pipes = [];
    const free = () => { for (let i = 0; i < 200; i++) { const x = r.int(0, W - 1), y = r.int(0, H - 1); if (g[y][x] === '.' && !(x === p[0] && y === p[1])) return [x, y]; } return null; };
    if (P.floor === 'wet') { for (let k = 0; k < 2; k++) { const x = r.int(1, W - 4), y = r.int(0, H - 2); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) if (g[y + j][x + i] === '.') g[y + j][x + i] = '~'; } }
    if (P.floor === 'pipe') { const a = [r.int(0, 2), r.int(0, H - 1)], b = [r.int(W - 3, W - 1), r.int(0, H - 1)]; if (g[a[1]][a[0]] !== '.' || g[b[1]][b[0]] !== '.') continue; g[a[1]][a[0]] = g[b[1]][b[0]] = 'A'; pipes.push(a, b); }
    if (P.floor === 'slope') { const d = r.pick([1, 3]); const x = r.int(4, W - 5); for (let y = 0; y < H; y++) for (let i = 0; i < 2; i++) if (g[y][x + i] === '.') g[y][x + i] = d === 1 ? '>' : '<'; }
    if (P.floor === 'belt') { const y = r.int(2, H - 3), d = r.pick(['}', '{']); if (g[y].slice(1, W - 1).filter((c) => c === '#').length) continue; for (let x = 1; x < W - 1; x++) g[y][x] = d; }
    if (g[p[1]][p[0]] !== '.') continue;
    const cats = [], used = new Set([`${p[0]},${p[1]}`]);
    let ok = true;
    [...wild, ...team].forEach((k, i) => {
      let c = null;
      for (let q = 0; q < 60 && !c; q++) { const f = free(); if (!f || used.has(`${f}`)) continue; const d = Math.abs(f[0] - p[0]) + Math.abs(f[1] - p[1]); const isTeam = i >= wild.length; if (isTeam ? d > 3 : d < 2) continue; c = f; }
      if (!c) { ok = false; return; }
      used.add(`${c}`);
      let d = r.int(0, 3);
      for (let q = 0; q < 4; q++) { const [i2, j2] = DIRS[d]; if (g[c[1] + j2]?.[c[0] + i2] && g[c[1] + j2][c[0] + i2] !== '#') break; d = (d + 1) % 4; }
      cats.push({ id: i, k, x: c[0], y: c[1], d, m: 0, trail: [], team: i >= wild.length, home: [c[0], c[1], d] });
    });
    if (!ok) continue;
    return { place, seed, W, H, cells: g.map((l) => l.join('')), pipes, p, prev: -1, run: 0, cats, boxes: [], shipped: [], left: boxes, used: 0, nextBox: 0, turns: 0, limit, over: false, ev: null };
  }
}

// 絵の中に置いた盤（始めの1回）。猫は [種類, x, y, 向き]
export function fixedBoard({ place = 0, rows, p, cats, boxes = 3, limit = 60, seed = 0 }) {
  return { place, seed, W: rows[0].length, H: rows.length, cells: rows, pipes: [], p, prev: -1, run: 0, cats: cats.map(([k, x, y, d], id) => ({ id, k, x, y, d, m: 0, trail: [], team: false, home: [x, y, d] })), boxes: [], shipped: [], left: boxes, used: 0, nextBox: 0, turns: 0, limit, over: false, ev: null };
}
