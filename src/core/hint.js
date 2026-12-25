// 今やること（テープの1行）。形から決まる純粋な関数。ui = { ghost, moved, missed, sel }
import { foresee, OPEN_TURNS, weigh } from './game.js';
import * as M from './meta.js';

const f = (n) => (n >= 10000 ? `${+(n / 10000).toFixed(n >= 100000 ? 0 : 1)}万` : n.toLocaleString('ja-JP'));
export function nextTask(m, ui = {}) {
  const s = m.run; if (!s) return '行き先の箱を選ぶ';
  if (s.over) return 'トラックに積みこみ中';
  const first = m.kind === 'first', open = s.boxes[0];
  const w = M.wants(m).w;
  if (open && w && weigh(open.cats) >= w) return `とどいた！ あと${open.t}歩で閉まる。もっと入れてもいい`;
  const sel = s.cats.find((c) => c.id === ui.sel);
  if (open && m.kind !== 'first' && m.runs <= 5 && open.t <= OPEN_TURNS - 2) return 'もう来ないなら、箱の「閉める」。まだ来るなら、そのまま歩く';
  if (open) return open.cats.length < 2 && m.runs <= 3 ? `入った！ あと${open.t}歩のうちに、もう1匹おなじ箱へ` : `同じ箱へ、もっと入れる。${open.t}歩だれも入らないと閉まる`;
  if (ui.ghost) return first ? 'この向きで合っているか見て、1歩あるく' : 'このまま1歩あるくと、箱が置かれる';
  if (ui.missed) return 'からぶり。足あとで、猫がどこへ行ったか見る';
  if (first && !s.used && s.turns < 2) return 'やじるしで1歩あるく。猫も、いっしょに1歩うごく';
  if (first && !s.used) return '猫が「次に来るマス」を押して、箱を置く';
  if (sel && M.canGuess(m, sel) && m.runs <= 6) return 'うごきが読めたら「癖が分かった！」を押す';
  if (M.reached(m)) return w ? `届けて帰るか、${f(w)}もふもめざすか` : 'とどいた！ 届けて帰るか、もっと重い箱をつくる';
  if (!w) return s.shipped.length ? `箱はあと${s.left}つ。もっと重い箱をつくる` : 'ここの最高より、もっと重い箱をつくる';
  if (m.runs <= 3 && s.turns < 5 && !s.used) return 'うごき方は猫ごとに違う。猫を押すと、記録が見える';
  if (m.team.length && m.runs <= 9 && !s.used) return '首輪の猫は、行き先が分かる。十字に指を乗せて見る';
  return s.shipped.length ? m.runs <= 5 && s.shipped.length === 1 ? '猫は町へ帰ってきた。次は、もっとたくさん1つの箱へ' : `箱はあと${s.left}つ。${f(w)}もふをめざす` : `${f(w)}もふの箱をつくる。1匹ふえるごとに2倍`;
}
export { foresee, OPEN_TURNS };
