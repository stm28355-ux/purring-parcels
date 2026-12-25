// 書いてある得の比と、単調さの記録。node tools/bot.mjs [--mono <scratchpad>/mono.json] [--effects]
// 単調さは：node ~/.claude/skills/game-build/道具/単調さ.mjs <scratchpad>/mono.json
import { writeFileSync } from 'node:fs';
import { makeBoard, rngOf } from '../src/core/board.js'; import { CATS, IDS } from '../src/core/cats.js'; import { human, expert, play, career, PLAYERS } from '../src/core/bot.js'; import * as M from '../src/core/meta.js';
const args = process.argv.slice(2), arg = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
if (arg('--mono')) {
  const segs = M.GOALS.map((g, i) => ({ name: `段${i + 1}（${g.w}もふ）`, actions: {} }));
  for (let seed = 1; seed <= 12; seed++) { career(seed, '考える人', 45, (m, stage) => { const a = segs[stage].actions; const add = (k, n = 1) => { a[k] = (a[k] ?? 0) + n; }; const w = m.run; for (const b of w.shipped) { b.cats.forEach((k, i) => add(`${i ? '呼びよせる' : '当てる'}:${CATS[k].name}`)); } add('歩いて形を直す', Math.round(w.turns / 8)); if (m.team.length) add(`連れ猫をえらぶ:${m.team.length}匹`); add(`床:${m.place}`); }); }
  writeFileSync(arg('--mono'), JSON.stringify({ game: '箱ねこ便 Purring Parcels', unit: '段', segments: segs })); console.log(arg('--mono'));
}
if (args.includes('--effects')) {
  const run = (place, team, ks, P, n = 60) => mean(Array.from({ length: n }, (_, i) => { const r = rngOf(i * 13 + 5); const b = makeBoard({ place, seed: i + 1, wild: M.wildOf(place), team, boxes: 5, limit: 60 }); return play(b, human(ks, r, P), 62).best?.w ?? 0; })); const P = PLAYERS['考える人'], all = () => true; const T = ['mane', 'mochi', 'daruma'];
  const row = (t, w, a, b) => console.log(`| ${t} | ${w} | ×${(a / b).toFixed(1)} |`);
  const base = run(3, T, all, P); row('1匹ふえるごとに2倍（同じ箱に詰める）', '開いた箱へ呼びよせる人 ÷ 呼びよせない人（さかみち・連れ3匹）', base, run(3, T, all, { ...P, look: 0, wait: 0 }));
  row('連れ猫は、数が多いほど重い箱', '連れ3匹 ÷ 0匹（さかみち）', base, run(3, [], all, P)); for (const p of [0, 1, 3, 5]) row('見抜いた猫は行き先が見える', `その場所の猫を全部見抜いている ÷ 1匹だけ（場所${p + 1}・連れなし）`, run(p, [], all, P), run(p, [], (c) => c.k === M.wildOf(p)[0], P));
  row('床：ぬれた床', 'ふろや通り 有り ÷ 無し', run(1, T, all, P), (() => { const f = mean(Array.from({ length: 60 }, (_, i) => { const r = rngOf(i * 13 + 5); const b = makeBoard({ place: 1, seed: i + 1, wild: M.wildOf(1), team: T, boxes: 5, limit: 60 }); return play({ ...b, cells: b.cells.map((l) => l.replaceAll('~', '.')) }, human(all, r, P), 62).best?.w ?? 0; })); return f; })());
  for (const [n, p, re] of [['坂', 3, /[<>^v]/g], ['ベルト', 4, /[{}]/g], ['土管', 2, /A/g]]) row(`床：${n}`, '有り ÷ 無し', run(p, T, all, P), mean(Array.from({ length: 60 }, (_, i) => { const r = rngOf(i * 13 + 5); const b = makeBoard({ place: p, seed: i + 1, wild: M.wildOf(p), team: T.filter((k) => CATS[k].place !== p), boxes: 5, limit: 60 }); return play({ ...b, cells: b.cells.map((l) => l.replaceAll(re, '.')) }, human(all, r, P), 62).best?.w ?? 0; })));
}
