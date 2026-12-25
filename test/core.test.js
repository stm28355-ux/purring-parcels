import test from 'node:test';
import assert from 'node:assert/strict';
import { turn, closeBox, canPlace, canStep, weigh, mult, best, foresee, solid, OPEN_TURNS } from '../src/core/game.js';
import { fixedBoard, makeBoard, rngOf } from '../src/core/board.js';
import { mofuN, lack } from '../src/core/mofu.js';
import { SEEDS } from '../src/core/seeds.js';
import { rollout } from '../tools/seeds.mjs';
import { CATS, DIRS, IDS, LIKE } from '../src/core/cats.js';
import * as M from '../src/core/meta.js';
import { apart } from '../src/core/audit.js';
import { nextTask } from '../src/core/hint.js';

const rows = ['.......', '.......', '.......', '.......', '.......'];
const one = (k, x, y, d = 1, p = [3, 2], o = {}) => fixedBoard({ rows: o.rows ?? rows, p, cats: [[k, x, y, d]], boxes: 5, limit: o.limit ?? 60 });
const go = (s, dirs) => dirs.reduce((q, d) => turn(q, d), s);
const at = (s) => [s.cats[0].x, s.cats[0].y];

test('turn は state を書き換えず、新しい state を返す', () => { const s = one('masa', 0, 0); const j = JSON.stringify(s); const n = turn(s, 1); assert.equal(JSON.stringify(s), j); assert.notEqual(n, s); assert.equal(n.turns, 1); });
test('同じ種なら同じ盤', () => { const f = () => makeBoard({ place: 3, seed: 9, wild: M.wildOf(3), team: ['mochi'] }); assert.deepEqual(f(), f()); });

// 癖の文のとおりに動くか（1匹ずつ）
test('うらろじの癖', () => {
  assert.deepEqual(at(turn(one('masa', 0, 0, 1), -1)), [1, 0]); assert.deepEqual(at(turn(one('masa', 6, 0, 1), -1)), [5, 0]);
  assert.deepEqual(at(turn(one('mochi', 0, 2), 0)), [1, 2]); assert.deepEqual(at(turn(one('mane', 0, 0), 2)), [0, 1]); assert.deepEqual(at(turn(one('ama', 3, 0), 1)), [2, 0]);
});
test('ふろや通りの癖', () => {
  assert.deepEqual(at(turn(one('bibi', 2, 2), -1)), [1, 2]); assert.deepEqual(at(turn(one('guru', 6, 0, 1), -1)), [6, 1]); assert.deepEqual(at(turn(one('oomata', 0, 0), 1)), [2, 0]); assert.deepEqual(at(turn(one('migi', 0, 0), 1)), [0, 1]);
});
test('土管の空き地の癖', () => {
  let s = turn(one('yama', 0, 0), 1); assert.deepEqual(at(s), [0, 0]); s = turn(s, 2); assert.deepEqual(at(s), [1, 0]);
  s = turn(one('daruma', 0, 2), 1); assert.deepEqual(at(s), [0, 2]); assert.deepEqual(at(turn(s, -1)), [2, 2]); assert.deepEqual(at(turn(one('koe', 1, 2), -1)), [5, 2]);
  const two = fixedBoard({ rows, p: [6, 4], cats: [['kana', 0, 0, 1], ['daruma', 3, 0, 1]], boxes: 5 }); assert.deepEqual(at(turn(two, 0)), [1, 0]);
});
test('さかみちの癖', () => {
  assert.deepEqual(at(turn(one('mawa', 1, 2), -1)), [1, 3]); assert.deepEqual(at(turn(one('ato', 0, 0), 1)), [3, 2]); assert.deepEqual(at(turn(one('chika', 0, 2), -1)), [1, 2]); assert.deepEqual(at(turn(one('chika', 1, 2), -1)), [0, 2]);
  const s = one('hako', 0, 0); assert.deepEqual(at(turn(s, 1)), [0, 0]); const b = turn(s, 1, [6, 0]); assert.equal(best(b).cats[0], 'hako');
});
test('荷さばき場の癖', () => {
  assert.deepEqual(at(go(one('ikio', 0, 0, 1, [1, 2]), [1, 1])), [3, 0]); assert.deepEqual(at(turn(one('tate', 2, 2, 1, [4, 2]), 1)), [3, 2]); assert.deepEqual(at(turn(one('tate', 0, 2), 0)), [0, 3]);
  assert.deepEqual(at(turn(one('kira', 0, 2), -1)), [1, 2]); assert.deepEqual(at(turn(one('kazo', 0, 0), -1)), [0, 0]);
});
test('屋根の上の癖', () => {
  assert.deepEqual(at(go(one('kima', 0, 2), [-1])), [1, 2]); assert.deepEqual(at(go(one('kima', 0, 2), [-1, -1])), [0, 2]); assert.deepEqual(at(turn(one('kei', 0, 0, 1, [6, 4]), -1)), [2, 1]);
  assert.deepEqual(at(turn(one('taishi', 0, 0, 1, [6, 4]), -1)), [0, 0]); assert.deepEqual(at(go(one('futa', 0, 0), [1, 2])), [2, 1]);
});

test('箱：猫のいるマス・物・開いた箱には置けない。足もとには置けて、1歩どく', () => { const s = one('mochi', 0, 0); assert.equal(canPlace(s, 0, 0), false); assert.equal(canPlace(s, 3, 2), true); assert.equal(canStep(s, -1, [3, 2]), false); assert.equal(canStep(s, 1, [3, 2]), true); assert.equal(turn(s, 1, [4, 2]), s); });
test('入らなかった箱は無くなり、入った箱は開いている', () => { const s = one('masa', 0, 0, 1); const a = turn(s, -1, [5, 4]); assert.equal(a.ev.miss, true); assert.equal(a.boxes.length, 0); assert.equal(a.left, 4); const b = turn(s, -1, [1, 0]); assert.equal(b.boxes.length + b.shipped.length, 1); });
test(`最後の猫が入ってから ${OPEN_TURNS} 歩で閉まる`, () => { let s = fixedBoard({ rows, p: [3, 4], cats: [['masa', 0, 0, 1], ['daruma', 6, 0, 1]], boxes: 5 }); s = turn(s, 1, [1, 0]); assert.equal(s.boxes[0].t, OPEN_TURNS); let n = 0; while (s.boxes.length && n < 9) { s = turn(s, n % 2 ? 1 : 3); n++; } assert.equal(n, OPEN_TURNS); assert.equal(s.shipped[0].w, 100); });
test('重さは合計×倍（1匹ふえるごとに2倍）', () => { assert.equal(weigh(['masa']), 100); assert.equal(weigh(['masa', 'mochi']), 400); assert.equal(weigh(['masa', 'mochi', 'mane']), 1280); assert.equal(mult(5), 16); });
test('歩く猫は開いた箱を素通りしない', () => { const s = one('oomata', 0, 0, 1, [3, 2]); const n = turn(s, 1, [1, 0]); assert.equal(best(n)?.cats[0] ?? n.boxes[0].cats[0], 'oomata'); });
test('トラックが来たら、開いている箱も出て終わる', () => { let s = fixedBoard({ rows, p: [3, 4], cats: [['masa', 0, 0, 1], ['daruma', 6, 0, 1]], boxes: 5, limit: 2 }); s = turn(s, 1, [1, 0]); assert.equal(s.over, false); s = turn(s, 1); assert.equal(s.over, true); assert.equal(s.shipped.length, 1); });
test('床：ぬれた床はすべり、坂は1つころがり、土管はもう1つの口から出て、ベルトは箱を運ぶ', () => {
  assert.deepEqual(at(turn(one('mane', 0, 0, 1, [1, 2], { rows: ['.~~~...', ...rows.slice(1)] }), 1)), [4, 0]);
  assert.deepEqual(at(turn(one('mane', 0, 0, 1, [1, 2], { rows: ['.>.....', ...rows.slice(1)] }), 1)), [2, 0]);
  const p = { ...one('mane', 0, 0, 1, [1, 2], { rows: ['.A...A.', ...rows.slice(1)] }), pipes: [[1, 0], [5, 0]] }; assert.deepEqual(at(turn(p, 1)), [5, 0]);
  let b = fixedBoard({ rows: ['.......', '.}}}}}.', ...rows.slice(2)], p: [3, 4], cats: [['masa', 0, 1, 1], ['daruma', 6, 4, 1]], boxes: 5 }); b = turn(b, 1, [1, 1]); assert.equal(b.boxes[0].x, 2);
});
test('先の足あとは、本当の1歩と同じ', () => { for (let seed = 1; seed < 30; seed++) { const p = seed % 6; let s = makeBoard({ place: p, seed, wild: M.wildOf(p), team: IDS.filter((k) => CATS[k].place < p).slice(0, 3) }); for (let i = 0; i < 20 && !s.over; i++) { const d = [0, 1, 2, 3, -1].find((q, j) => (i + j) % 5 < 3 && canStep(s, q)) ?? -1; const f = foresee(s, d); const n = turn(s, d); for (const m of f) { const c = n.cats.find((q) => q.id === m.id); const e = m.path[m.path.length - 1]; if (c && e) assert.deepEqual([c.x, c.y], e, `${m.k}`); } s = n; } } });
test('どの2匹も、でたらめに歩けば違う動きが見える', () => { const same = []; for (let i = 0; i < IDS.length; i++) for (let j = i + 1; j < IDS.length; j++) { if (![1, 2, 3, 4, 5, 6].some((s) => apart(IDS[i], IDS[j], s) < 40)) same.push(`${CATS[IDS[i]].name}と${CATS[IDS[j]].name}`); } assert.deepEqual(same, []); });

test('進み：見抜き、重さがとどくと場所と枠が開く', () => {
  let m = M.startRun(M.newMeta(1), 0, []); assert.equal(m.kind, 'first'); assert.equal(M.slots(m), 0); const l = []; for (let i = 0; i < 60 && !m.run.over; i++) { const f = foresee(m.run, -1).find((q) => q.path.length && canPlace(m.run, ...q.path[0])); const r = M.step(m, -1, !m.run.boxes.length && f ? f.path[0] : null); l.push(...r.learned); m = r.m; }
  assert.deepEqual(l, ['masa']); const f = M.finish(m); assert.equal(f.res.up, true); assert.equal(f.m.goal, 1); assert.equal(M.isOpen(f.m, 1), false); const g = M.finish({ ...f.m, place: 0, run: { shipped: [{ cats: ['masa', 'mochi', 'mane'], w: 1280 }] } }); assert.equal(M.isOpen(g.m, 1), true); assert.equal(M.slots(g.m), 2);
});
test('とどかない便が続くと、ほしい重さが下がる（下は4割）', () => { const m = { ...M.newMeta(1), goal: 3 }; const w = M.GOALS[3].w; assert.equal(M.ask(m), w); assert.equal(M.ask({ ...m, fails: 1 }), w); assert.equal(M.ask({ ...m, fails: 2 }), w * 0.8); assert.equal(M.ask({ ...m, fails: 30 }), w * 0.4); });
test('連れ猫：見抜いた猫だけ・その場所の猫は除く・枠まで', () => { const m = { ...M.newMeta(1), goal: 2, caught: { masa: 3, mochi: 3, bibi: 1, guru: 3, mane: 4 } }; assert.deepEqual(M.fitTeam(m, 1, ['masa', 'guru', 'bibi', 'mochi', 'mane']), ['masa', 'mochi']); });

test('出荷した猫は、町の元の所へ帰ってくる（ふさがっていたら一番近い所）', () => {
  let s = fixedBoard({ rows, p: [3, 4], cats: [['masa', 0, 0, 1], ['daruma', 6, 0, 1]], boxes: 5 }); s = turn(s, 1, [1, 0]); assert.equal(s.cats.length, 1); s = closeBox(s); assert.equal(s.shipped[0].w, 100); assert.equal(s.turns, 1); assert.equal(s.cats.length, 2); const c = s.cats.find((q) => q.k === 'masa'); assert.deepEqual([c.x, c.y, c.d], [0, 0, 1]); assert.equal(s.ev.back.length, 1);
  let q = fixedBoard({ rows, p: [0, 1], cats: [['masa', 0, 0, 1], ['daruma', 6, 0, 1]], boxes: 5 }); q = turn(q, 0, [1, 0]); q = closeBox(q); const e = q.cats.find((z) => z.k === 'masa'); assert.equal(Math.abs(e.x) + Math.abs(e.y), 1);
  assert.equal(closeBox(s), s);
});
test('箱を使い切ったら終わり。猫は減らない', () => { let s = fixedBoard({ rows, p: [3, 4], cats: [['masa', 0, 0, 1], ['daruma', 6, 0, 1]], boxes: 1 }); s = turn(s, 1, [1, 0]); assert.equal(s.over, false); s = closeBox(s); assert.equal(s.over, true); });
test('言い当てる：3歩見てから3つの中から。当たれば見抜いて箱が1つふえ、はずれたらこの便ではもう当てられない', () => {
  let m = { ...M.newMeta(3), runs: 1, goal: 1, opened: { first: true, second: true } }; m = M.startRun(m, 0, []); const c0 = m.run.cats[0]; assert.equal(M.canGuess(m, c0), false); for (let i = 0; i < 3; i++) m = M.step(m, -1).m; const c = m.run.cats[0]; assert.equal(M.canGuess(m, c), true);
  const l = M.choices(m, c); assert.equal(new Set(l).size, 3); assert.ok(l.includes(c.k)); assert.deepEqual(l, M.choices(m, c)); const y = M.guess(m, c, c.k); assert.ok(y.ok && M.known(y.m, c.k)); assert.equal(y.m.run.left, m.run.left + 1);
  const n = M.guess(m, c, l.find((k) => k !== c.k)); assert.equal(n.ok, false); assert.equal(M.canGuess(n.m, c), false); assert.equal(M.known(n.m, c.k), false); assert.equal(n.m.run.left, m.run.left);
});
test('まぎらわしい癖は、本物とは別の2匹ずつ以上ある', () => { for (const k of IDS) { assert.ok(LIKE[k].length >= 3, k); assert.ok(!LIKE[k].includes(k), k); assert.ok(LIKE[k].every((q) => CATS[q]), k); } });
test('何もせず切り上げた便では、ほしい重さは下がらない', () => { let m = { ...M.newMeta(1), runs: 9, goal: 5, opened: { first: true, second: true } }; for (let i = 0; i < 6; i++) m = M.finish(M.startRun(m, 0, [])).m; assert.equal(M.ask(m), M.GOALS[5].w); });
test('始めの方の便で、箱が開いたまま2歩だれも入らなければ「閉める」を教える', () => {
  const s = turn(fixedBoard({ rows, p: [3, 4], cats: [['masa', 0, 0, 1], ['daruma', 6, 0, 1]], boxes: 5 }), 1, [1, 0]); const m = { ...M.newMeta(1), runs: 2, goal: 1, kind: 'free', run: s }; assert.ok(!nextTask(m).includes('閉める」')); const n = { ...m, run: turn(turn(s, 3), 1) }; assert.equal(n.run.boxes[0].t, OPEN_TURNS - 2); assert.ok(nextTask(n).includes('「閉める」')); assert.ok(!nextTask({ ...n, runs: 9 }).includes('「閉める」'));
});

test('言い当て：はずれの2つは、見せる記録のどこかで必ず「違う」と分かる。後の町でも、まだ見抜いていない猫の癖から出る', () => {
  let asked = 0, fresh = 0, early = 0; for (let p = 0; p < 6; p++) for (let sd = 1; sd <= 6; sd++) {
    let m = { ...M.newMeta(sd), runs: 5, goal: 7, opened: { first: true, second: true }, caught: Object.fromEntries(IDS.filter((k) => CATS[k].place < p).map((k) => [k, 3])) }; m = M.startRun(m, p, []); const r = rngOf(sd * 7 + p);
    for (let i = 0; i < 14; i++) { const ds = [0, 1, 2, 3].filter((d) => canStep(m.run, d)); m = M.step(m, r.pick(ds)).m; for (const c of m.run.cats) { if (i === 3 && M.canGuess(m, c)) early++; if (!M.canGuess(m, c)) continue; asked++; const l = M.choices(m, c), ev = M.evidence(m, c); assert.equal(new Set(l).size, 3); assert.ok(l.includes(c.k)); assert.ok(ev.length >= 3 && ev.length <= 4); for (const k of l) if (k !== c.k) { assert.ok(ev.some((q) => q.t.no.includes(k)), `${c.k} と ${k}`); if (!M.known(m, k)) fresh++; } } }
  }
  assert.ok(asked > 800, String(asked)); assert.ok(fresh / asked / 2 > 0.8, `まだ見抜いていない猫の割合 ${fresh / asked / 2}`); assert.ok(early > 60, `4歩で当てられる猫 ${early}`);
});
test('盤：どの町の盤も、癖を知っていれば3匹以上を1つの箱に入れられる（2便目の盤は、ほぼいつも）', () => {
  const r = rngOf(5); for (let p = 0; p < 6; p++) for (const sd of SEEDS[p].slice(0, 12)) { const s = makeBoard({ place: p, seed: sd, wild: M.wildOf(p), team: IDS.filter((k) => CATS[k].place < p).slice(0, p ? 2 : 0), boxes: 4, limit: 60 }); let n = 0; for (let i = 0; i < 25 && !n; i++) n += (rollout(s, r)?.cats.length ?? 0) >= 3; assert.ok(n, `町${p} 種${sd}`); }
  const s = makeBoard({ place: 0, seed: M.SECOND, wild: ['masa', 'mochi', 'mane'], team: [], boxes: 6, limit: 60 }); let n = 0; for (let i = 0; i < 40; i++) n += rollout(s, r)?.w >= M.GOALS[1].w; assert.ok(n >= 32, String(n));
});
test('とどいた後は、次の段の重さをめざす', () => { const m = { ...M.newMeta(1), goal: 1, run: { shipped: [{ w: 900, cats: [] }] } }; assert.deepEqual(M.wants(m), { w: M.GOALS[2].w, got: 1 }); assert.deepEqual(M.wants({ ...m, run: { shipped: [] } }), { w: M.GOALS[1].w, got: 0 }); assert.equal(M.wants({ ...m, goal: 7, run: { shipped: [{ w: 9e5, cats: [] }] } }).w, 0); });

test('詰み：びび・まわりみち・けいまは、どのマスにいても、きみが重なればとび出す（全部の盤）', () => {
  for (const k of ['bibi', 'mawa', 'kei']) { const p = CATS[k].place; let n = 0; for (const sd of SEEDS[p]) { const s0 = makeBoard({ place: p, seed: sd, wild: M.wildOf(p), team: [], boxes: 4, limit: 60 });
    for (let y = 0; y < s0.H; y++) for (let x = 0; x < s0.W; x++) { if (solid(s0, x, y)) continue; for (let d = 0; d < 4; d++) { const q = [x - DIRS[d][0], y - DIRS[d][1]]; if (solid(s0, ...q)) continue; const s = { ...s0, p: q, cats: [{ id: 1, k, x, y, d: 1, m: 1, trail: [], log: [] }] }; const e = turn(s, d).cats[0]; n++; assert.ok(e.x !== x || e.y !== y, `${CATS[k].name} 種${sd} ${x},${y} 向き${d}`); } } }
    assert.ok(n > 5000, String(n)); }
});
test('詰み：すみのびびを、重なって箱へ追いこめる', () => { const s0 = fixedBoard({ rows: ['.....', '.....', '.....'], p: [1, 0], cats: [['bibi', 0, 0, 1]], boxes: 3, limit: 60 }); const s = turn(s0, 3, [0, 1]); assert.deepEqual(s.shipped[0].cats, ['bibi']); });
test('もふの書き方：とどいていない重さが、ほしい重さと同じ字にならない（人の9便目 19,840 と 2万）', () => {
  assert.equal(mofuN(19840), '1.9万'); assert.equal(mofuN(20000), '2万'); assert.equal(mofuN(9999), '9,999'); assert.equal(mofuN(299999), '29.9万'); assert.equal(mofuN(1234567), '123.4万'); assert.equal(lack(160), '160もふ'); assert.equal(lack(12010), '1.3万もふ');
  for (let g = 0; g < M.GOALS.length; g++) for (let fails = 0; fails < 14; fails++) { const a = M.ask({ goal: g, fails }); assert.notEqual(mofuN(a - 10), mofuN(a), `${a}`); assert.ok(Math.abs(parseFloat(mofuN(a).replace(',', '')) * (a >= 10000 ? 10000 : 1) - a) < 1e-6, `${a} は ${mofuN(a)} と書かれる`); }
});

test('案内：角で4歩動けないびびにだけ「同じマスへ歩く」と出る', () => {
  const still = Array.from({ length: 4 }, () => ({ to: [0, 0] })), m = { ...M.newMeta(1), runs: 5, goal: 2, opened: { first: true, second: true }, kind: 'free', place: 1 }; const at = (k, x, y, log = still) => ({ ...m, run: { ...fixedBoard({ rows: ['.....', '.....', '.....'], p: [3, 1], cats: [[k, x, y, 1]], boxes: 3, limit: 60 }), turns: 6, cats: [{ id: 0, k, x, y, d: 1, m: 1, trail: [], log }] } });
  assert.match(nextTask(at('bibi', 0, 0)), /同じマスへ/); assert.match(nextTask({ ...at('bibi', 0, 0), caught: { bibi: 3 } }), /びびが動けない/); assert.doesNotMatch(nextTask(at('bibi', 0, 1)), /同じマスへ/); assert.doesNotMatch(nextTask(at('mawa', 0, 0)), /同じマスへ/); assert.doesNotMatch(nextTask(at('bibi', 0, 0, still.slice(1))), /同じマスへ/);
});
