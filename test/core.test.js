import test from 'node:test';
import assert from 'node:assert/strict';
import { turn, closeBox, canPlace, canStep, weigh, mult, best, foresee, OPEN_TURNS } from '../src/core/game.js';
import { fixedBoard, makeBoard } from '../src/core/board.js';
import { CATS, IDS, LIKE } from '../src/core/cats.js';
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
