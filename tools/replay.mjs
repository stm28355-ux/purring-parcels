// 遊んだ人の記録（設定の「操作の記録を書き出す」）を、便ごとに心臓部で組み立て直す。
// node tools/replay.mjs <記録.json> [--steps 便の番号]
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { fromNote } from '../src/core/meta.js'; import { turn, best, closeBox } from '../src/core/game.js'; import { CATS } from '../src/core/cats.js'; import { PLACES } from '../src/core/board.js';

export function rebuild(log) {
  const runs = []; let r = null;
  for (const [t, kind, , what] of log) {
    if (kind !== '盤') continue;
    if (what.startsWith('始める:')) { const b = fromNote(what); r = { note: what, place: +what.split(':')[1], t0: t, t1: t, s: b.run, steps: [], miss: 0, undo: 0 }; runs.push(r); }
    else if (!r) continue;
    else if (what.startsWith('歩く:')) { const [, d, g] = what.split(':'); const n = turn(r.s, +d, g ? g.split(',').map(Number) : null); if (n === r.s) r.bad = true; r.gap = Math.max(r.gap ?? 0, t - r.t1); r.steps.push({ t, d: +d, box: g || null, entered: n.ev.entered?.map((e) => e.k) ?? [], miss: n.ev.miss }); if (n.ev.miss) r.miss++; r.s = n; r.t1 = t; }
    else if (what === '閉める') r.s = closeBox(r.s);
    else if (what.startsWith('言い当てる:')) { const [, a, b] = what.split(':'); (r.told ??= []).push([a, b]); if (a === b) r.s = { ...r.s, left: r.s.left + 1 }; }
    else if (what === '箱:やめる') r.undo++;
    else if (what.startsWith('終わり:')) { r.end = what.split(':')[3]; r.t1 = t; }
  }
  return runs;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const o = JSON.parse(readFileSync(process.argv[2], 'utf8')); const runs = rebuild(o.log ?? o); const one = process.argv.indexOf('--steps');
  runs.forEach((r, i) => { const b = best(r.s); console.log(`${String(i + 1).padStart(2)} ${PLACES[r.place].name}  ${r.steps.length}歩 ${Math.round((r.t1 - r.t0) / 1000)}秒  一番の箱 ${b ? `${b.cats.map((k) => CATS[k].name).join('・')} ${b.w}もふ` : 'なし'}  からぶり ${r.miss}  やめた ${r.undo}  一番長く考えた ${Math.round((r.gap ?? 0) / 1000)}秒  ${r.end ?? '途中'}${r.bad ? '  ※組み立て直しが合わない' : ''}`); });
  if (one > 0) for (const q of runs[+process.argv[one + 1] - 1].steps) console.log(`${Math.round(q.t / 1000)}秒 ${['↑', '→', '↓', '←'][q.d] ?? '・'} ${q.box ? `箱(${q.box})` : ''} ${q.entered.map((k) => CATS[k].name).join('・')}${q.miss ? 'からぶり' : ''}`);
}
