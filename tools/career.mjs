// 通しのボット：始めから大猫が箱に入るまで。人のまねで、段ごとの便の数と一番重い箱を出す。node tools/career.mjs [人の数] [人]
import * as M from '../src/core/meta.js'; import { CATS } from '../src/core/cats.js'; import { PLAYERS, career } from '../src/core/bot.js';
const N = Number(process.argv[2] ?? 12), who = process.argv[3]?.split(',') ?? Object.keys(PLAYERS);
const med = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)] ?? '-';
for (const w of who) { const rs = []; const t = Date.now(); for (let i = 0; i < N; i++) rs.push(career(i + 1, w, 60)); console.log(`${w}：終わりまで ${rs.filter((r) => r.end).length}/${N}  便の数 真ん中 ${med(rs.map((r) => r.runs))}  歩数 ${med(rs.map((r) => r.steps))}  段ごとの便 ${M.GOALS.map((g, k) => med(rs.map((r) => r.per[k]).filter((x) => x))).join(' / ')}  見抜いた ${med(rs.map((r) => r.known))}  （${((Date.now() - t) / 1000).toFixed(0)}秒）`); }
