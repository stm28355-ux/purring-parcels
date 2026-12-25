// 遊ぶボット。先の足あと（foresee）は、見抜いた猫のぶんしか使わない。
import { DIRS } from './cats.js';
import { foresee, turn, closeBox, canStep, canPlace, weigh, best, total } from './game.js';
import { rngOf } from './board.js';

const steps = (s, box) => [0, 1, 2, 3, -1].filter((d) => canStep(s, d, box));
const far = (s, b, ks) => s.cats.reduce((a, c) => (ks(c) ? a + Math.min(9, Math.abs(c.x - b.x) + Math.abs(c.y - b.y)) : a), 0);

// 置ける手の一覧：次の1歩で猫が入る所。{ dir, box, n }
export function landings(s, ks, dirs = null) {
  const out = [];
  if (s.left <= 0) return out;
  for (const d of dirs ?? [0, 1, 2, 3, -1]) {
    if (!canStep(s, d)) continue;
    const at = new Map();
    for (const m of foresee(s, d, null, ks)) { const e = m.path[m.path.length - 1]; if (!e) continue; const k = `${e}`; at.set(k, [...(at.get(k) ?? []), m.k]); }
    for (const [k, list] of at) { const [x, y] = k.split(',').map(Number); if (canPlace(s, x, y) && canStep(s, d, [x, y])) out.push({ dir: d, box: [x, y], n: list.length, w: weigh(list) }); }
  }
  return out;
}
// 開いている箱へ、閉まるまでに入れそうな猫がいるか（いなければ自分で閉める）
const hopeless = (s, ks, r) => { const b = s.boxes[0]; return b && b.cats.length && !s.cats.some((c) => ks(c) && Math.abs(c.x - b.x) + Math.abs(c.y - b.y) <= 5) && r() < 0.5; };
const boxed = (s) => s.boxes.reduce((a, b) => Math.max(a, weigh(b.cats)), 0);

// depth 歩先まで見て、開いている箱に一番多く入る道（同じなら早く入る道・近づく道）
function chase(s, ks, depth) {
  const known = (c) => ks(c);
  const val = (q) => { const b = q.boxes[0]; const sh = q.shipped.reduce((a, x) => Math.max(a, x.cats.length), 0); const n = Math.max(b ? b.cats.length : 0, sh); return n * 100 - (b ? far(q, b, known) * 1 : 0) + (b ? b.t * 3 : -20); };
  const go = (q, d) => {
    if (!d || q.over || !q.boxes.length) return { v: val(q), dir: null };
    let m = null;
    for (const k of steps(q)) { const r = go(turn(q, k), d - 1); const v = r.v + (q.boxes[0] ? 0 : 0); if (!m || v > m.v) m = { v, dir: k }; }
    return m ?? { v: val(q), dir: null };
  };
  return go(s, depth).dir;
}

// 上手な人：置く前に、その箱で最後まで追いかけた時の数を数えて選ぶ。少ししか入らないなら、歩いて形を直す
export function expert(ks, { depth = 3, patience = 14 } = {}) {
  let waited = 0;
  return (s) => {
    if (s.boxes.length) { waited = 0; return { dir: chase(s, ks, depth), box: null }; }
    let top = null;
    for (const l of landings(s, ks)) {
      let q = turn(s, l.dir, l.box);
      for (let i = 0; i < 24 && q.boxes.length; i++) q = turn(q, chase(q, ks, Math.min(depth, 2)) ?? -1);
      const w = best(q)?.w ?? 0;
      if (!top || w > top.w) top = { ...l, w, n: best(q)?.cats.length ?? 0 };
    }
    const want = s.cats.length - Math.floor(waited / 4);
    if (top && (top.n >= want || waited > patience)) { waited = 0; return { dir: top.dir, box: top.box }; }
    waited++;
    // 猫が集まる方へ歩く
    let m = null;
    for (const d of steps(s)) { const q = turn(s, d); const cx = q.cats.reduce((a, c) => a + c.x, 0) / q.cats.length, cy = q.cats.reduce((a, c) => a + c.y, 0) / q.cats.length; const v = q.cats.reduce((a, c) => a + Math.abs(c.x - cx) + Math.abs(c.y - cy), 0); if (!m || v < m.v) m = { v, d }; }
    return { dir: m.d, box: null };
  };
}

// まっすぐな人：1歩先だけ見る。見抜いた猫が入る所があればすぐ置き、開いている箱には近づける
export function plain(ks, r, { wait = 0 } = {}) {
  let waited = 0;
  return (s) => {
    const ds = steps(s);
    if (s.boxes.length) {
      let m = null;
      for (const d of ds) { const q = turn(s, d); const n = q.ev.entered.length; const b = q.boxes[0] ?? s.boxes[0]; const v = n * 50 - far(q, b, ks) + r() * 0.5; if (!m || v > m.v) m = { v, d }; }
      return { dir: m.d, box: null };
    }
    const l = landings(s, ks).sort((a, b) => b.n - a.n || r() - 0.5);
    if (l.length && (l[0].n > 1 || waited >= wait)) { waited = 0; return { dir: l[0].dir, box: l[0].box }; }
    waited++;
    return { dir: r.pick(ds), box: null };
  };
}

export function play(s, bot, max = 160) {
  for (let i = 0; i < max && !s.over; i++) {
    const a = bot(s);
    const n = a.close ? closeBox(s) : turn(s, a.dir ?? -1, a.box);
    s = n === s ? turn(s, steps(s)[0], null) : n;
  }
  return { s, best: best(s), total: total(s), n: best(s)?.cats.length ?? 0 };
}

// ---- 人のまねの通し（手順20） ----
import * as M from './meta.js';
import { CATS } from './cats.js';
// infer：知らない猫の癖に気付くまでの歩数 [少ない, 多い] と、気付く割合。look：追いかける時に先を見る歩数
export const PLAYERS = {
  まっすぐな人: { infer: [5, 14], p: 0.75, look: 1, wait: 6, team: 'heavy' },
  上手な人: { infer: [4, 9], p: 0.95, look: 2, wait: 12, team: 'try', plan: true },
  考える人: { infer: [4, 11], p: 0.85, look: 2, wait: 9, team: 'try' },
  全部盛りの人: { infer: [5, 14], p: 0.75, look: 1, wait: 25, team: 'heavy', all: true },
  '1種類だけの人': { infer: [5, 14], p: 0.75, look: 1, wait: 6, team: 'light' },
  押すだけの人: { infer: [99, 99], p: 0, look: 0, wait: 0, team: 'none', blind: true },
  やり直す人: { infer: [5, 14], p: 0.75, look: 1, wait: 6, team: 'heavy', again: true },
  手がかりだけの人: { infer: [99, 99], p: 0, look: 1, wait: 6, team: 'heavy', blind0: true },
  はじめての人: { infer: [8, 25], p: 0.5, look: 1, wait: 0, team: 'heavy' },
};
const reachTeam = (m, place, how, r) => {
  const l = M.knownList(m).filter((k) => CATS[k].place !== place);
  if (how === 'none') return [];
  if (how === 'try') return r.mix(l.filter((k) => CATS[k].w >= (l.length > 12 ? 250 : 0))).slice(0, M.slots(m));
  const byW = [...l].sort((a, b) => CATS[b].w - CATS[a].w);
  return (how === 'light' ? byW.reverse() : byW).slice(0, M.slots(m));
};
export function career(seed, who, max = 60, watch = null) {
  const P = PLAYERS[who], r = rngOf(seed * 97 + 5);
  let m = M.newMeta(seed);
  const per = M.GOALS.map(() => 0); let steps = 0;
  const log = [], hist = {};
  while (!M.cleared(m) && m.runs < max) {
    // 行く所：まだ見抜いていない猫がいる一番新しい所、なければ一番新しい所
    const open = M.openPlaces(m), newest = open[open.length - 1];
    const todo = open.filter((p) => M.wildOf(p).some((k) => !M.known(m, k))).pop(); // まだ見抜いていない猫がいる所が先。次は、よく出た所か、でたらめ
    const good = open.filter((p) => hist[p]).sort((a, b) => hist[b].w / hist[b].n - hist[a].w / hist[a].n)[0];
    const place = todo ?? (r() < 0.5 ? good : r.pick(open)) ?? newest;
    per[m.goal]++;
    m = M.startRun(m, place, reachTeam(m, place, P.team, r));
    const at = new Map(m.run.cats.map((c) => [c.k, r() < P.p ? r.int(...P.infer) : 999]));
    const ks = (c) => M.known(m, c.k) || (at.get(c.k) ?? 999) <= m.run.turns;
    const bot = P.plan ? expert(ks, { depth: P.look, patience: P.wait }) : P.blind || (P.blind0 && !m.run.cats.some(ks)) ? blind(r) : human(ks, r, P);
    for (let i = 0; i < 80 && !m.run.over; i++) { for (const c of m.run.cats) if (at.get(c.k) <= m.run.turns && M.canGuess(m, c)) { const l = M.choices(m, c); m = M.guess(m, c, r() < 0.85 ? c.k : r.pick(l)).m; } const a = bot(m.run); let q = a.close ? M.close(m) : M.step(m, a.dir ?? -1, a.box); if (q.m === m) q = M.step(m, [0, 1, 2, 3, -1].find((d) => canStep(m.run, d)) ?? -1); m = q.m; if (!a.close) steps++; if (M.reached(m) && !m.run.boxes.length && !P.greedy) break; // とどいたら、届けて帰る
      if (P.again && m.run.shipped.length && (best(m.run)?.cats.length ?? 0) < 3 && M.knownList(m).length > 6) break; }
    watch?.(m, m.goal); const f = M.finish(m); const h = (hist[place] ??= { n: 0, w: 0 }); h.n++; h.w += f.res.best?.w ?? 0; log.push([place, f.res.best?.w ?? 0, f.res.best?.cats.length ?? 0]); m = f.m;
  }
  return { end: M.cleared(m), runs: m.runs, steps, per, known: M.knownList(m).length, log };
}
// 押すだけの人：猫のとなりにでたらめに置く
function blind(r) { return (s) => { const ds = [0, 1, 2, 3].filter((d) => canStep(s, d)); const c = r.pick(s.cats.length ? s.cats : [{ x: 0, y: 0 }]); const [i, j] = r.pick(DIRS); const dir = ds.length ? r.pick(ds) : -1; const box = !s.boxes.length && canPlace(s, c.x + i, c.y + j) && r() < 0.3 && canStep(s, dir, [c.x + i, c.y + j]) ? [c.x + i, c.y + j] : null; return { dir, box }; }; }
// ふつうの人：1歩先を見て置き、2匹まとめて入る時を少し待つ。開いている箱には look 歩先まで見て近づける
export function human(ks, r, P) {
  let waited = 0;
  return (s) => {
    const ds = steps(s), rest = s.limit - s.turns;
    if (s.boxes.length) {
      if (P.look === 0) return { dir: r.pick(ds), box: null };
      if (hopeless(s, ks, r)) return { close: true };
      if (P.look > 1) return { dir: chase(s, ks, P.look) ?? r.pick(ds), box: null };
      let m = null;
      for (const d of ds) { const q = turn(s, d); const n = q.ev.entered.filter((e) => ks({ id: e.id, k: e.k })).length; const b = q.boxes[0] ?? s.boxes[0]; const v = n * 50 - far(q, b, ks) + r() * 1.5; if (!m || v > m.v) m = { v, d }; }
      return { dir: m.d, box: null };
    }
    const l = landings(s, ks).sort((a, b) => b.n - a.n || r() - 0.5);
    // まわりに猫が集まっているほど、置きたい
    const near = (b) => s.cats.filter((c) => ks(c) && Math.abs(c.x - b[0]) + Math.abs(c.y - b[1]) <= 3).length;
    const top = l.map((q) => ({ ...q, v: q.n * 2 + near(q.box) + r() * 0.8 })).sort((a, b) => b.v - a.v)[0];
    const need = P.all ? s.cats.length : 3;
    if (top && (top.v >= need + 1 || waited >= P.wait || rest < 8)) { waited = 0; return { dir: top.dir, box: top.box }; }
    waited++;
    let m = null;
    for (const d of ds) { const q = turn(s, d); const kn = q.cats.filter(ks); const cx = kn.reduce((a, c) => a + c.x, 0) / (kn.length || 1), cy = kn.reduce((a, c) => a + c.y, 0) / (kn.length || 1); const v = kn.reduce((a, c) => a + Math.abs(c.x - cx) + Math.abs(c.y - cy), 0) + r() * 4; if (!m || v < m.v) m = { v, d }; }
    return { dir: m.d, box: null };
  };
}
