// 箱ねこ便の心臓部。決まりは純粋な関数：state を書き換えず、新しい state を返す。乱数は盤を作る時だけ（種つき）。
import { CATS, DIRS } from './cats.js';


export const OPEN_TURNS = 4; // 最後の猫が入ってから、箱が閉まるまでの歩数

const key = (x, y) => `${x},${y}`;
export const weigh = (list) => list.reduce((a, k) => a + CATS[k].w, 0) * 2 ** Math.max(0, list.length - 1);
export const mult = (n) => 2 ** Math.max(0, n - 1);

export const cellAt = (s, x, y) => (x < 0 || y < 0 || x >= s.W || y >= s.H ? '#' : s.cells[y][x]);
export const solid = (s, x, y) => cellAt(s, x, y) === '#';
export const boxAt = (s, x, y) => s.boxes.find((b) => b.x === x && b.y === y);
export const catsAt = (s, x, y) => s.cats.filter((c) => c.x === x && c.y === y);

// 箱を置ける所か：床で、猫がいず、開いている箱がない（きみの足もとは置ける。置いたら1歩どく）
export const canPlace = (s, x, y) => s.left > 0 && !solid(s, x, y) && !boxAt(s, x, y) && !catsAt(s, x, y).length;

// 1歩あるけるか（dir -1 は、その場で待つ）
export function canStep(s, dir, box = null) {
  if (s.over) return false;
  const [x, y] = dir < 0 ? s.p : [s.p[0] + DIRS[dir][0], s.p[1] + DIRS[dir][1]];
  if (solid(s, x, y) || boxAt(s, x, y)) return false;
  return !(box && box[0] === x && box[1] === y);
}

// 猫1匹が、この1歩でどこへ行くか。{ path: 通る所, jump, d, box: 入る箱があるか }
export function catMove(s, c, x) {
  const r = CATS[c.k].go(c, x);
  const stay = { path: [], jump: false, d: c.d, box: false };
  if (!r) return stay;
  const bad = (a, b) => solid(s, a, b) || (a === x.p[0] && b === x.p[1]);
  const isBox = (a, b) => x.boxSet.has(key(a, b));
  if (r.to) {
    const [a, b] = r.to;
    const d = Math.abs(a - c.x) >= Math.abs(b - c.y) ? (a > c.x ? 1 : a < c.x ? 3 : c.d) : b > c.y ? 2 : 0;
    if (bad(a, b) || (a === c.x && b === c.y)) return { ...stay, d };
    return settle(s, x, { path: [[a, b]], jump: true, d, box: isBox(a, b) }, bad, isBox);
  }
  let d = r.d;
  const open = (q) => !bad(c.x + DIRS[q][0], c.y + DIRS[q][1]);
  if (!open(d)) {
    if (r.back && open((d + 2) % 4)) d = (d + 2) % 4;
    else if (r.alt >= 0 && open(r.alt)) d = r.alt;
    else return { ...stay, d: r.back ? (d + 2) % 4 : d };
  }
  const path = [];
  let [a, b] = [c.x, c.y], hit = false;
  for (let i = 0; i < r.n && !hit; i++) {
    const na = a + DIRS[d][0], nb = b + DIRS[d][1];
    if (bad(na, nb)) break;
    [a, b] = [na, nb];
    path.push([a, b]);
    hit = isBox(a, b);
  }
  return settle(s, x, { path, jump: false, d, box: hit }, bad, isBox);
}

// 床のしかけ：~ ぬれた床（同じ向きにすべる）・A 土管（もう1つの口から出る）・^>v< 坂（1つ下へころがる）
function settle(s, x, m, bad, isBox) {
  if (m.box || !m.path.length) return m;
  let [a, b] = m.path[m.path.length - 1];
  const path = [...m.path];
  let d = m.d, box = false;
  for (let i = 0; i < 12 && !box; i++) {
    const t = cellAt(s, a, b);
    if (t === '~') {
      const na = a + DIRS[d][0], nb = b + DIRS[d][1];
      if (bad(na, nb)) break;
      [a, b] = [na, nb];
    } else if ('^>v<'.includes(t) && !m.slid) {
      const q = '^>v<'.indexOf(t);
      const na = a + DIRS[q][0], nb = b + DIRS[q][1];
      if (bad(na, nb)) break;
      [a, b] = [na, nb];
      path.push([a, b]);
      box = isBox(a, b);
      break;
    } else if (t === 'A' && !m.warped) {
      const other = s.pipes.find((q) => q[0] !== a || q[1] !== b);
      if (!other || bad(other[0], other[1])) break;
      m = { ...m, warped: true };
      [a, b] = other;
    } else break;
    path.push([a, b]);
    box = isBox(a, b);
  }
  return { ...m, path, box };
}

// 1歩ぶんの材料（猫の癖が見る物）
export function context(s, dir, fresh) {
  const p0 = s.p;
  const p = dir < 0 ? s.p : [s.p[0] + DIRS[dir][0], s.p[1] + DIRS[dir][1]];
  const boxes = fresh ? [...s.boxes, { x: fresh[0], y: fresh[1], cats: [] }] : s.boxes;
  const boxSet = new Set(boxes.map((b) => key(b.x, b.y)));
  const near = (c) => boxes.reduce((m, b) => { const d = Math.abs(b.x - c.x) + Math.abs(b.y - c.y); return !m || d < m.d ? { b, d } : m; }, null)?.b;
  const x = { s: dir, p, p0, prev: s.prev, run: dir < 0 ? 0 : dir === s.prev ? s.run + 1 : 1, W: s.W, H: s.H, boxSet, boxed: s.boxes.reduce((n, b) => n + b.cats.length, 0) };
  const inBoxes = s.boxes.map((b) => ({ x: b.x, y: b.y, boxed: true }));
  return (c) => {
    const nb = near(c);
    return {
      ...x,
      box: nb ? [nb.x, nb.y] : null,
      cats: [...s.cats.filter((q) => q.id !== c.id), ...inBoxes],
      free: (q, d) => { const a = q.x + DIRS[d][0], b = q.y + DIRS[d][1]; return !solid(s, a, b) && !(a === p[0] && b === p[1]); },
      seeBox: (q) => {
        let best = null;
        for (const b of boxes) {
          if (b.x !== q.x && b.y !== q.y) continue;
          const d = b.x === q.x ? (b.y > q.y ? 2 : 0) : b.x > q.x ? 1 : 3;
          const n = Math.abs(b.x - q.x) + Math.abs(b.y - q.y);
          let ok = n > 0;
          for (let i = 1; i < n && ok; i++) { const a = q.x + DIRS[d][0] * i, e = q.y + DIRS[d][1] * i; ok = !solid(s, a, e) && !(a === p[0] && e === p[1]); }
          if (ok && (!best || n < best.n)) best = { d, n };
        }
        return best ? best.d : -1;
      },
    };
  };
}

// 今の形で dir に歩いたら、猫がそれぞれどこへ行くか（先の足あと。ボットと画面が使う）
export function foresee(s, dir, fresh = null, only = null) {
  const cx = context(s, dir, fresh);
  return s.cats.filter((c) => !only || only(c)).map((c) => ({ id: c.id, k: c.k, ...catMove(s, c, cx(c)) }));
}

// 1歩すすめる。fresh は、この1歩の前に置いた箱 [x,y]
export function turn(s, dir, fresh = null) {
  if (!canStep(s, dir, fresh) || (fresh && !canPlace(s, fresh[0], fresh[1]))) return s;
  const cx = context(s, dir, fresh);
  const moves = s.cats.map((c) => ({ c, m: catMove(s, c, cx(c)) }));
  const p = dir < 0 ? s.p : [s.p[0] + DIRS[dir][0], s.p[1] + DIRS[dir][1]];
  let boxes = s.boxes.map((b) => ({ ...b, cats: [...b.cats], got: 0 }));
  if (fresh) boxes.push({ id: s.nextBox, x: fresh[0], y: fresh[1], t: OPEN_TURNS, cats: [], got: 0, fresh: true });
  const ev = { dir, from: s.p, to: p, moves: [], fresh, miss: false, entered: [], shipped: [], back: [] };
  const cats = [];
  for (const { c, m } of moves) {
    const end = m.path[m.path.length - 1] ?? [c.x, c.y];
    ev.moves.push({ id: c.id, k: c.k, from: [c.x, c.y], path: m.path, jump: m.jump, d: m.d, box: m.box, warped: !!m.warped });
    const b = m.box && boxes.find((q) => q.x === end[0] && q.y === end[1]);
    if (b) { b.cats.push(c.k); b.who = [...(b.who ?? []), { k: c.k, team: c.team, home: c.home ?? [c.x, c.y, c.d], log: c.log ?? [] }]; b.got++; ev.entered.push({ id: c.id, k: c.k, box: b.id, n: b.cats.length }); }
    else { const t = { s: dir, to: m.path.length ? [end[0] - c.x, end[1] - c.y] : [0, 0], x: end[0], y: end[1], p, b: boxes.map((q) => [q.x, q.y]) }; cats.push({ ...c, x: end[0], y: end[1], d: m.d, m: c.m + 1, trail: [...c.trail, t].slice(-8), log: [...(c.log ?? []), t].slice(-8) }); }
  }
  const shipped = [...s.shipped], home = [];
  const last = s.turns + 1 >= (s.limit ?? 1e9); // トラックが来た：開いている箱も閉めて出す
  boxes = boxes.filter((b) => {
    if (b.fresh && !b.cats.length) { ev.miss = true; return false; }
    b.t = b.got ? OPEN_TURNS : b.t - 1;
    delete b.fresh;
    if (b.t > 0 && cats.length && !last) return true;
    const one = { cats: b.cats, w: weigh(b.cats), x: b.x, y: b.y, id: b.id };
    shipped.push(one); ev.shipped.push(one); if (!last) home.push(...(b.who ?? []));
    return false;
  });
  // 荷台のベルト（} 右へ・{ 左へ）：開いている箱が1マス流れる
  ev.slides = [];
  boxes = boxes.map((b) => {
    const t = cellAt(s, b.x, b.y); if (t !== '}' && t !== '{') return b;
    const x = b.x + (t === '}' ? 1 : -1);
    if (solid(s, x, b.y) || (p[0] === x && p[1] === b.y) || cats.some((c) => c.x === x && c.y === b.y) || boxes.some((q) => q !== b && q.x === x && q.y === b.y)) return b;
    ev.slides.push({ id: b.id, from: [b.x, b.y], to: [x, b.y] });
    return { ...b, x };
  });
  const n = { ...s, p, prev: dir, run: dir < 0 ? 0 : dir === s.prev ? s.run + 1 : 1, cats, boxes, shipped, left: s.left - (fresh ? 1 : 0), used: s.used + (fresh ? 1 : 0), nextBox: s.nextBox + (fresh ? 1 : 0), turns: s.turns + 1, ev };
  n.over = last || (!n.boxes.length && n.left <= 0);
  return n.over ? n : comeBack(n, home);
}
// 出荷した猫は、町のもとの場所（ふさがっていたら一番近い所）へ帰ってくる
function comeBack(n, who) {
  if (!who.length) return n;
  const cats = [...n.cats]; let id = n.nextCat ?? 100;
  const ok = (x, y) => !solid(n, x, y) && !(n.p[0] === x && n.p[1] === y) && !boxAt(n, x, y) && !cats.some((c) => c.x === x && c.y === y);
  for (const w of who) {
    let at = null;
    for (let r = 0; r < n.W + n.H && !at; r++) for (let dy = -r; dy <= r && !at; dy++) for (const dx of [r - Math.abs(dy), Math.abs(dy) - r]) if (ok(w.home[0] + dx, w.home[1] + dy)) { at = [w.home[0] + dx, w.home[1] + dy]; break; }
    if (!at) continue;
    cats.push({ id, k: w.k, x: at[0], y: at[1], d: w.home[2], m: 0, trail: [], team: w.team, home: w.home, log: w.log ?? [] }); n.ev.back.push({ id, k: w.k, x: at[0], y: at[1] }); id++;
  }
  return { ...n, cats, nextCat: id };
}
// 開いている箱を、今すぐ閉めて出す（歩数は進まない）
export function closeBox(s) {
  const b = s.boxes[0]; if (!b || s.over) return s;
  const one = { cats: b.cats, w: weigh(b.cats), x: b.x, y: b.y, id: b.id };
  const n = { ...s, boxes: s.boxes.slice(1), shipped: [...s.shipped, one], ev: { dir: -1, close: true, from: s.p, to: s.p, moves: [], fresh: null, miss: false, entered: [], shipped: [one], slides: [], back: [] } };
  n.over = n.left <= 0 && !n.boxes.length;
  return n.over ? n : comeBack(n, b.who ?? []);
}
export const best = (s) => s.shipped.reduce((m, b) => (b.w > (m?.w ?? 0) ? b : m), null);
export const total = (s) => s.shipped.reduce((a, b) => a + b.w, 0);
