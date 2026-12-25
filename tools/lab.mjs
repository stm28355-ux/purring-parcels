// 心臓部の測り：①癖が見分けられるか（何歩で1つに決まるか） ②何匹まで1つの箱に集められるか
import { CATS, IDS, DIRS } from '../src/core/cats.js';
import { foresee, turn, canStep, canPlace, solid, catMove, context, best } from '../src/core/game.js';
import { makeBoard, PLACES, rngOf } from '../src/core/board.js';

// ① でたらめに歩いて、本当の癖のほかに、同じ動きを説明できる癖がいくつ残るか
function learn(k, seed, walls = true) {
  const place = 0;
  let s = makeBoard({ place, seed, wild: [k, 'masa', 'mochi'].filter((v, i, a) => a.indexOf(v) === i), boxes: 0 });
  s = { ...s, left: 5 };
  const r = rngOf(seed + 99);
  let left = IDS.filter((q) => q !== k);
  for (let t = 1; t <= 40; t++) {
    const ds = [0, 1, 2, 3, -1].filter((d) => canStep(s, d));
    const d = r() < 0.12 ? -1 : r.pick(ds.filter((q) => q >= 0));
    const c = s.cats[0];
    const cx = context(s, d, null)(c);
    const real = JSON.stringify((catMove(s, c, cx).path.at(-1)) ?? [c.x, c.y]);
    left = left.filter((q) => JSON.stringify((catMove(s, { ...c, k: q }, cx).path.at(-1)) ?? [c.x, c.y]) === real);
    if (!left.length) return t;
    s = turn(s, d);
  }
  return 99;
}
if (process.argv.includes('learn')) for (const k of IDS) {
  const a = Array.from({ length: 200 }, (_, i) => learn(k, i + 1)).sort((x, y) => x - y);
  console.log(CATS[k].name.padEnd(10, '　'), '真ん中', a[100], '遅い方', a[180], '決まらない', a.filter((x) => x === 99).length / 2 + '%');
}
import { expert, plain, play } from '../src/core/bot.js';
const mid = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
if (process.argv.includes('chain')) {
  const all = () => true;
  for (let place = 0; place < 6; place++) {
    const wild = IDS.filter((k) => CATS[k].place === place);
    for (const [nm, team] of [['連れなし', []], ['連れ2（もち・まね）', ['mochi', 'mane']], ['連れ4（もち・まね・あま・まさ）', ['mochi', 'mane', 'ama', 'masa']]]) {
      const cast = [...wild, ...(place ? [wild[0]] : [])];
      const res = { まっすぐ: [], 上手: [] };
      const N = 12;
      for (let i = 1; i <= N; i++) {
        const b = makeBoard({ place, seed: i, wild: cast, team: team.filter((k) => !wild.includes(k)), boxes: 4 });
        res.まっすぐ.push(play(b, plain(all, rngOf(i)))); res.上手.push(play(b, expert(all, { depth: 3 })));
      }
      const f = (l) => `${mid(l.map((r) => r.n))}匹（最大${Math.max(...l.map((r) => r.n))}） ${mid(l.map((r) => r.best?.w ?? 0))}もふ ${mid(l.map((r) => r.s.turns))}歩 残り${mid(l.map((r) => r.s.cats.length))}`;
      console.log(PLACES[place].name, nm, '猫', cast.length + team.filter((k) => !wild.includes(k)).length, '｜まっすぐ', f(res.まっすぐ), '｜上手', f(res.上手));
    }
  }
}
