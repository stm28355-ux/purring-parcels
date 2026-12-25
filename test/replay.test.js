import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/core/meta.js';
import { rebuild } from '../tools/replay.mjs';
import { human, PLAYERS } from '../src/core/bot.js';
import { rngOf } from '../src/core/board.js';
import { canStep } from '../src/core/game.js';
const bare = (s) => JSON.stringify({ ...s, over: 0, cats: s.cats.map(({ log, ...c }) => c), boxes: s.boxes.map(({ who, ...b }) => b) }); // 言い当て用の印（no）は進みの側で付くので、形だけを比べる
test('記録から、遊んだ回をそのまま組み立て直せる', () => {
  let m = M.newMeta(5); const log = [], ends = []; let t = 0;
  for (let i = 0; i < 6; i++) { m = M.startRun(m, M.openPlaces(m).at(-1), M.knownList(m)); log.push([t += 100, '盤', 'run', M.startNote(m)]); const bot = human(() => true, rngOf(i), PLAYERS['考える人']); for (let j = 0; j < 70 && !m.run.over; j++) { const a = bot(m.run); if (a.close) { m = M.close(m).m; log.push([t += 300, '盤', 'run', '閉める']); continue; } const c = m.run.cats.find((q) => M.canGuess(m, q)); if (c) { const k = j % 3 ? c.k : M.choices(m, c)[0]; m = M.guess(m, c, k).m; log.push([t += 300, '盤', 'run', `言い当てる:${c.k}:${k}`]); } let d = a.dir ?? -1, g = a.box, r = M.step(m, d, g); if (r.m === m) { d = [0, 1, 2, 3].find((q) => canStep(m.run, q)) ?? -1; g = null; r = M.step(m, d, g); } log.push([t += 900, '盤', 'run', `歩く:${d}:${g ?? ''}`]); m = r.m; } ends.push(bare(m.run)); m = M.finish(m).m; }
  const runs = rebuild(log); assert.equal(runs.length, 6); runs.forEach((r, i) => assert.equal(bare(r.s), ends[i], `${i + 1}便目`));
});
