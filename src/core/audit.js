// 見せる物の総点検（手順22）。見つかったことを文で返す（空ならよい）。
import { CATS, IDS, DIRS } from './cats.js';
import { PLACES, makeBoard, rngOf } from './board.js';
import { turn, canStep, solid, foresee } from './game.js';
import * as M from './meta.js';

// 2匹の猫が、同じ場所・同じ向きから始めて、違う所へ行くまでの歩数（でたらめに歩く。箱あり）
export function apart(a, b, seed) {
  const r = rngOf(seed); let s = makeBoard({ place: 0, seed, wild: ['masa'], team: [], boxes: 5, limit: 999 }); const c = s.cats[0]; const far = [[0, 0], [8, 5], [0, 5], [8, 0]].find(([a2, b2]) => !solid(s, a2, b2) && !(a2 === s.p[0] && b2 === s.p[1]) && Math.abs(a2 - c.x) + Math.abs(b2 - c.y) > 4) ?? [4, 3]; const mk = (k) => ({ ...s, cats: [{ ...c, k }, { ...c, id: 7, k: 'masa', x: far[0], y: far[1] }], boxes: [{ id: 5, x: far[1] ? 0 : 8, y: 3, t: 99, cats: ['masa'] }] }); let x = mk(a), y = mk(b);
  for (let i = 0; i < 40; i++) { const ds = [0, 1, 2, 3, -1].filter((d) => canStep(x, d)); const d = r.pick(ds); const p = foresee(x, d)[0], q = foresee(y, d)[0]; if (JSON.stringify(p.path) !== JSON.stringify(q.path)) return i + 1; x = turn(x, d); y = turn(y, d); if (x.cats.length < 2 || y.cats.length < 2) return i + 1; x.boxes.forEach((q) => { q.t = 99; }); y.boxes.forEach((q) => { q.t = 99; }); }
  return 99;
}
export function auditShown() {
  const out = [];
  if (IDS.length !== 24) out.push(`猫が24匹でない：${IDS.length}`);
  for (const [i, P] of PLACES.entries()) if (M.wildOf(i).length !== 4) out.push(`${P.name} の猫が4匹でない`);
  const names = new Set(IDS.map((k) => CATS[k].name)), habits = new Set(IDS.map((k) => CATS[k].habit)); if (names.size !== 24) out.push('猫の名前が重なる'); if (habits.size !== 24) out.push('癖の文が重なる');
  for (const k of IDS) if (CATS[k].habit.length > 30) out.push(`${CATS[k].name} の癖の文が長い（${CATS[k].habit.length}字）`);
  // 段は重くなっていき、場所は1つずつ全部開く
  M.GOALS.forEach((g, i) => { if (i && g.w <= M.GOALS[i - 1].w) out.push(`段 ${i} が前より軽い`); }); const opened = M.GOALS.map((g) => g.place).filter((p) => p !== undefined); if (`${opened}` !== '1,2,3,4,5') out.push(`開く場所の順がおかしい：${opened}`); if (!M.GOALS[M.GOALS.length - 1].end) out.push('最後の段に終わりがない');
  // どの場所のどの盤も、きみが最初から動け、猫が壁の中にいない
  for (let p = 0; p < 6; p++) for (let seed = 1; seed <= 40; seed++) { const s = makeBoard({ place: p, seed, wild: M.wildOf(p), team: IDS.filter((k) => CATS[k].place < p).slice(-5) }); if (![0, 1, 2, 3].some((d) => canStep(s, d))) out.push(`${PLACES[p].name} ${seed}：動けない`); if (s.cats.some((c) => solid(s, c.x, c.y) || (c.x === s.p[0] && c.y === s.p[1]))) out.push(`${PLACES[p].name} ${seed}：猫の場所がおかしい`); const at = new Set(s.cats.map((c) => `${c.x},${c.y}`)); if (at.size !== s.cats.length) out.push(`${PLACES[p].name} ${seed}：始めに猫が重なる`); }
  return out;
}
export { DIRS };
