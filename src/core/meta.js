// 1回（1便）の外側：大猫のほしい重さ・見抜いた猫・連れ猫・開いた場所。ここも純粋な関数（state を書き換えない）。
import { CATS, IDS, LIKE } from './cats.js';
import { PLACES, makeBoard, fixedBoard } from './board.js';
import { turn, best, total, closeBox, catMove, context } from './game.js';
import { SEEDS } from './seeds.js';

export const SAVE_VERSION = 1;
export const KNOW = 3; // この回数、箱に入れると「見抜いた」（言い当てれば、その場で）
export const LOOK_STEPS = 3; // 言い当てる前に、見ておく歩数
// 大猫が次にほしがる箱の重さ。届くと、次の場所と連れ猫の枠（slots は、その段が済んだ後の枠の数）が開く。最後の1つは、大猫が箱に入る
export const GOALS = [
  { w: 400, slots: 0 },
  { w: 800, place: 1, slots: 2 },
  { w: 2400, place: 2, slots: 3 },
  { w: 8000, place: 3, slots: 4 },
  { w: 20000, place: 4, slots: 5 },
  { w: 50000, place: 5, slots: 6 },
  { w: 120000, slots: 7 },
  { w: 300000, slots: 7, end: true },
];
export const BOXES = 4, BOXES0 = 6; // 1便の箱の数。最初の町だけ多い（始めはからぶりが多く、4つだと9歩ほどで尽きる）
export const boxesOf = (place) => (place ? BOXES : BOXES0);
export const LIMIT = 60;

export const newMeta = (seed = 1) => ({ v: SAVE_VERSION, seed, runs: 0, goal: 0, fails: 0, caught: {}, seen: {}, best: {}, told: {}, missed: [], team: [], run: null, kind: null, place: 0, opened: {}, endRun: 0 });
export const known = (m, k) => (m.caught[k] ?? 0) >= KNOW;
export const knownList = (m) => IDS.filter((k) => known(m, k));
export const isOpen = (m, p) => p === 0 || GOALS.findIndex((g) => g.place === p) < m.goal;
export const openPlaces = (m) => PLACES.map((_, i) => i).filter((i) => isOpen(m, i));
export const slots = (m) => GOALS[m.goal - 1]?.slots ?? 0;
export const wildOf = (p) => IDS.filter((k) => CATS[k].place === p);
export const nextGoal = (m) => GOALS[m.goal] ?? null;
// 今ほしい重さ。同じ段で2便とどかないと、大猫はおなかがすいて、少し軽い箱でもよくなる（下は4割まで）
export const PATIENT = 2;
export const ask = (m) => { const g = GOALS[m.goal]; if (!g) return 0; const w = g.w * Math.max(0.4, 0.8 ** Math.max(0, (m.fails ?? 0) - PATIENT + 1)); if (w === g.w) return w; const u = 10 ** (Math.floor(Math.log10(w)) - 1); return Math.round(w / u) * u; };
export const cleared = (m) => m.goal >= GOALS.length;

// 始めの3回は、1つずつ増える決まった盤
const FIRST = {
  rows: ['.........', '..#...#..', '.........', '.........', '.#..#..#.', '.........'],
  p: [4, 3], cats: [['masa', 1, 2, 1], ['masa', 6, 2, 3]], boxes: 4, limit: 60,
};
export const SECOND = 46; // 2便目の盤：3匹を1つの箱に入れられる（21 は、まさむねの通る段にもちが来られず、とどかなかった）
export function boardFor(m, place, team) {
  // 詰めがいのある盤だけを使う（tools/seeds.mjs で前もって測った物）。続けて同じ盤は出ない
  const l = SEEDS[place], seed = l[(m.seed * 7 + m.runs * 11 + place * 3) % l.length];
  if (place === 0 && m.goal === 0) return { kind: 'first', run: fixedBoard(FIRST) };
  if (place === 0 && !(m.opened.second)) return { kind: 'second', run: makeBoard({ place, seed: SECOND, wild: ['masa', 'mochi', 'mane'], team: [], boxes: boxesOf(place), limit: LIMIT }) };
  return { kind: 'free', run: makeBoard({ place, seed, wild: wildOf(place), team, boxes: boxesOf(place), limit: LIMIT }) };
}
export const fitTeam = (m, place, team) => team.filter((k, i) => known(m, k) && CATS[k].place !== place && team.indexOf(k) === i).slice(0, slots(m));

export function startRun(m, place, team = m.team) {
  if (!isOpen(m, place)) return m;
  const t = fitTeam(m, place, team);
  const { kind, run } = boardFor(m, place, t);
  const seen = { ...m.seen };
  for (const c of run.cats) seen[c.k] = true;
  return { ...m, run, kind, place, team: t, seen, missed: [], runs: m.runs + 1, opened: { ...m.opened, [kind]: true, [`p${place}`]: true } };
}

// 操作の記録に残す1行と、そこから盤を組み立て直す所（tools/replay.mjs）
export const startNote = (m) => `始める:${m.place}:${m.seed}.${m.runs - 1}:${m.team.join(',')}:${m.kind}`;
export function fromNote(t) { const [, place, sr, team, kind] = t.split(':'); const [seed, runs] = sr.split('.').map(Number); return boardFor({ seed, runs, goal: kind === 'first' ? 0 : 1, opened: kind === 'second' ? {} : { second: true } }, +place, team ? team.split(',') : []); }

// 1歩。{ m, learned: [この1歩で見抜いた猫] }
export function step(m, dir, fresh = null) {
  const run = turn(m.run, dir, fresh); if (run === m.run) return { m, learned: [] };
  // まだ見抜いていない猫の記録に「この1歩で、ほかのどの癖ではないと分かったか」を添える
  const cx = context(m.run, dir, fresh); const cats = run.cats.map((c) => {
    const c0 = !known(m, c.k) && m.run.cats.find((q) => q.id === c.id); if (!c0 || !c.log?.length) return c;
    const x = cx(c0), t = c.log[c.log.length - 1], no = IDS.filter((k) => { if (k === c.k) return false; const q = catMove(m.run, { ...c0, k }, x), e = q.path[q.path.length - 1] ?? [c0.x, c0.y]; return e[0] !== t.x || e[1] !== t.y; });
    return { ...c, log: [...c.log.slice(0, -1), { ...t, no }] };
  });
  return after(m, { ...run, cats });
}
export const close = (m) => after(m, closeBox(m.run));
function after(m, run) {
  if (run === m.run) return { m, learned: [] };
  const caught = { ...m.caught }, learned = [];
  for (const e of run.ev.entered) { caught[e.k] = (caught[e.k] ?? 0) + 1; if (m.kind === 'first' && caught[e.k] === 2) caught[e.k] = KNOW; // 最初の便は同じ猫が2匹で、2回で見抜ける
    if (caught[e.k] === KNOW && !known(m, e.k)) learned.push(e.k); }
  const n = { ...m, run, caught };
  if (m.kind === 'first' && reached(n) && !run.over) n.run = { ...run, over: true }; // 最初の便は、とどいたら終わり
  return { m: n, learned };
}
// 今めざす重さ。この便でとどいた後は、次の段の重さ。{ w, got: この便でとどいた段の数 }
export function wants(m) { const b = m.run ? best(m.run)?.w ?? 0 : 0; let w = ask(m), got = 0; while (w && b >= w) { got++; w = GOALS[m.goal + got]?.w ?? 0; } return { w, got }; }
// 出荷した箱が、ほしい重さにとどいたか
export const reached = (m) => { const a = ask(m), b = m.run && best(m.run); return !!(a && b && b.w >= a); };

// 癖を言い当てる。当たれば、その場で見抜いて、箱が1つふえる。はずれたら、この便ではもう当てられない
export const canGuess = (m, c) => !!c && !known(m, c.k) && !(m.missed ?? []).includes(c.k) && (c.log?.length ?? 0) >= LOOK_STEPS && choices(m, c).length === 3;
// 3つの選択肢。はずれの2つは、見せる記録のどこかで「違う」と分かる癖だけ（答えは必ず1つに決まる）。まだ見抜いていない猫の癖を先に
const ruled = (c, k) => (c.log ?? []).some((t) => t.no?.includes(k));
export function choices(m, c) {
  const n = (m.seed * 31 + m.runs * 7 + IDS.indexOf(c.k) * 5), like = LIKE[c.k], other = IDS.filter((k) => k !== c.k && !like.includes(k)); const turnBy = other.slice(n % other.length).concat(other.slice(0, n % other.length));
  const fresh = (k) => !known(m, k), l = [...like.filter(fresh), ...turnBy.filter((k) => fresh(k) && CATS[k].place === CATS[c.k].place), ...turnBy.filter((k) => fresh(k) && CATS[k].place !== CATS[c.k].place), ...like, ...turnBy].filter((k, i, q) => q.indexOf(k) === i && ruled(c, k));
  const pick = l.slice(0, 2); if (pick.length === 2) pick.splice(n % 3, 0, c.k); return pick;
}
// 札に見せる記録4枚：はずれの癖が「違う」と分かる1歩を必ず入れ、残りは新しい順。{ t, ago }
export function evidence(m, c) {
  const log = (c.log ?? []).map((t, i, l) => ({ t, ago: l.length - 1 - i })).reverse(); const must = choices(m, c).filter((k) => k !== c.k).map((k) => log.find((q) => q.t.no?.includes(k))).filter(Boolean);
  return [...new Set([...must, ...log])].slice(0, 4).sort((p, q) => p.ago - q.ago);
}
export function guess(m, c, k) {
  if (!canGuess(m, c)) return { m, ok: false };
  if (k !== c.k) return { m: { ...m, missed: [...(m.missed ?? []), c.k] }, ok: false };
  return { m: { ...m, caught: { ...m.caught, [c.k]: Math.max(KNOW, m.caught[c.k] ?? 0) }, told: { ...m.told, [c.k]: true }, run: { ...m.run, left: m.run.left + 1 } }, ok: true };
}

// 1便の終わり（途中で切り上げてもよい）。{ m, res }
export function finish(m) {
  const b = best(m.run), old = m.best[m.place];
  const g = GOALS[m.goal];
  const up = !!(g && b && b.w >= ask(m));
  // 1便で2段届いたら、2段とも進む
  let goal = m.goal; const got = [];
  if (up) got.push(GOALS[goal++]);
  while (up && GOALS[goal] && b.w >= GOALS[goal].w) got.push(GOALS[goal++]);
  const rec = b && b.w > (old?.w ?? 0);
  const n = { ...m, run: null, kind: null, goal, fails: up ? 0 : m.fails + (m.run.turns >= 25 || m.run.shipped.length >= 3 ? 1 : 0), // 何もせず切り上げた便は数えない
     best: rec ? { ...m.best, [m.place]: { w: b.w, cats: b.cats } } : m.best, endRun: !cleared(m) && goal >= GOALS.length ? m.runs : m.endRun };
  return { m: n, res: { place: m.place, best: b, total: total(m.run), shipped: m.run.shipped, up, got, rec: !!rec, was: old?.w ?? 0, goal: g ?? null, ask: ask(m), end: got.some((x) => x.end) } };
}
