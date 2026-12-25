// 猫の一覧と癖。癖は「1歩ごとの決まり」で、乱数を使わない（同じ形なら、いつも同じ所へ行く）。
// go(c, x) は { d: 行きたい向き, n: 歩く数 } か { to: [x,y] }（とぶ）か null（動かない）を返す。
//   x.s   きみの今の1歩（0上 1右 2下 3左、止まったら -1）
//   x.p   きみの今の場所   x.p0  きみのさっきの場所   x.prev きみの1つ前の1歩
//   x.run 同じ向きに続けて歩いた数   x.cats ほかの猫（動く前の場所）   x.box 開いている箱・置いたばかりの箱
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const turn = (d, k) => (d + k + 4) % 4;

// a から b への向き。横と縦のずれが大きい方が先、同じなら横が先。[1番, 2番]
export function toward(ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const h = dx > 0 ? 1 : dx < 0 ? 3 : -1;
  const v = dy > 0 ? 2 : dy < 0 ? 0 : -1;
  return Math.abs(dx) >= Math.abs(dy) ? [h, v] : [v, h];
}
const come = (c, x, p = x.p) => { const [a, b] = toward(c.x, c.y, p[0], p[1]); return a < 0 ? null : { d: a, alt: b, n: 1 }; };
// 離れる：近い軸でなく、ずれの大きい軸へ離れる。ずれが無い軸は使わない
// きみが同じマスに来たら、空いている方へとび出す（きみの歩いた向き → 右 → 左 → 後ろ の順）。これがないと、四隅で二度と動けない
const flee = (c, x) => { const s = x.s < 0 ? c.d : x.s; for (const k of [0, 1, 3, 2]) if (x.free(c, turn(s, k))) return { d: turn(s, k), n: 1 }; return null; };
const leave = (c, x, p = x.p) => { const [a, b] = toward(c.x, c.y, p[0], p[1]); return a < 0 ? flee(c, x) : { d: turn(a, 2), alt: b < 0 ? -1 : turn(b, 2), n: 1 }; };
const dist = (c, p) => Math.abs(c.x - p[0]) + Math.abs(c.y - p[1]);
const nearest = (c, list) => list.reduce((m, q) => { const d = dist(c, [q.x, q.y]); return d > 0 && (!m || d < m.d) ? { q, d } : m; }, null)?.q;

// w：重さ（もふ）
export const CATS = {
  // うらろじ
  masa: { name: 'まさむね', place: 0, w: 100, habit: 'まっすぐ歩く。行き止まりで、くるっと向きをかえる', go: (c) => ({ d: c.d, n: 1, back: true }) },
  mochi: { name: 'もち', place: 0, w: 100, habit: 'きみの方へ来る', go: (c, x) => come(c, x) },
  mane: { name: 'まねきち', place: 0, w: 120, habit: 'きみと同じ向きに歩く', go: (c, x) => (x.s < 0 ? null : { d: x.s, n: 1 }) },
  ama: { name: 'あまのじゃく', place: 0, w: 120, habit: 'きみと反対の向きに歩く', go: (c, x) => (x.s < 0 ? null : { d: turn(x.s, 2), n: 1 }) },
  // ふろや通り
  bibi: { name: 'びび', place: 1, w: 150, habit: 'きみから離れる。重なると、横へとび出す', go: (c, x) => leave(c, x) },
  guru: { name: 'ぐるめ', place: 1, w: 150, habit: 'まっすぐ歩く。ぶつかると右へ曲がる', go: (c, x) => { for (let k = 0; k < 4; k++) if (x.free(c, turn(c.d, k))) return { d: turn(c.d, k), n: 1 }; return null; } },
  oomata: { name: 'おおまた', place: 1, w: 180, habit: 'きみと同じ向きに2マス歩く', go: (c, x) => (x.s < 0 ? null : { d: x.s, n: 2 }) },
  migi: { name: 'みぎまえ', place: 1, w: 180, habit: 'きみが歩いた向きの、右手の方へ歩く', go: (c, x) => (x.s < 0 ? null : { d: turn(x.s, 1), n: 1 }) },
  // 土管の空き地
  yama: { name: 'やまびこ', place: 2, w: 220, habit: 'きみの1つ前の歩き方をまねる', go: (c, x) => (x.prev < 0 ? null : { d: x.prev, n: 1 }) },
  daruma: { name: 'だるま', place: 2, w: 220, habit: 'きみが止まった時だけ、きみの方へ2マス来る', go: (c, x) => { if (x.s >= 0) return null; const r = come(c, x); return r && { ...r, n: 2 }; } },
  koe: { name: 'とびこえ', place: 2, w: 250, habit: 'きみを飛びこえて、ちょうど反対がわへ', go: (c, x) => ({ to: [2 * x.p[0] - c.x, 2 * x.p[1] - c.y] }) },
  kana: { name: 'かなめ', place: 2, w: 250, habit: '近くの猫を追いかける', go: (c, x) => { const q = nearest(c, x.cats); return q ? come(c, x, [q.x, q.y]) : null; } },
  // さかみち
  mawa: { name: 'まわりみち', place: 3, w: 300, habit: 'きみを見ながら、横へ横へと回る', go: (c, x) => { const [a] = toward(c.x, c.y, x.p[0], x.p[1]); return a < 0 ? flee(c, x) : { d: turn(a, 1), n: 1 }; } },
  ato: { name: 'あとふみ', place: 3, w: 300, habit: 'きみがさっきまでいた所へ飛ぶ', go: (c, x) => (x.s < 0 ? null : { to: x.p0 }) },
  hako: { name: 'はこすき', place: 3, w: 340, habit: '同じ列に箱が見えると、まっしぐら。ないと寝ている', go: (c, x) => { const b = x.seeBox(c); return b < 0 ? null : { d: b, n: 9 }; } },
  chika: { name: 'つかずはなれず', place: 3, w: 340, habit: '遠いと来て、2マスまで近づくと逃げる', go: (c, x) => (dist(c, x.p) <= 2 ? leave(c, x) : come(c, x)) },
  // 荷さばき場
  ikio: { name: 'いきおい', place: 4, w: 420, habit: 'きみが同じ向きに続けて歩いた数だけ、その向きへ', go: (c, x) => (x.s < 0 ? null : { d: x.s, n: x.run }) },
  tate: { name: 'たてよこ', place: 4, w: 420, habit: 'きみが横に歩くとまね、縦に歩くと反対', go: (c, x) => (x.s < 0 ? null : { d: x.s % 2 ? x.s : turn(x.s, 2), n: 1 }) },
  kazo: { name: 'かぞえ', place: 4, w: 480, habit: '箱に入っている猫の数だけ、まっすぐ進む', go: (c, x) => (x.boxed ? { d: c.d, n: x.boxed, back: true } : null) },
  kira: { name: 'はこぎらい', place: 4, w: 480, habit: '箱から離れる。箱がないと、きみの方へ来る', go: (c, x) => (x.box ? leave(c, x, x.box) : come(c, x)) },
  // 屋根の上
  kima: { name: 'きまぐれ', place: 5, w: 600, habit: '来る、離れる、来る、離れる…をくりかえす', go: (c, x) => (c.m % 2 ? leave(c, x) : come(c, x)) },
  kei: { name: 'けいま', place: 5, w: 600, habit: 'きみの方へ、2つ進んで1つ横へ飛ぶ', go: (c, x) => {
    const dx = x.p[0] - c.x, dy = x.p[1] - c.y; if (!dx && !dy) return flee(c, x);
    const sx = Math.sign(dx) || 1, sy = Math.sign(dy) || 1;
    return { to: Math.abs(dx) >= Math.abs(dy) ? [c.x + 2 * sx, c.y + sy] : [c.x + sx, c.y + 2 * sy] };
  } },
  taishi: { name: 'むかいあわせ', place: 5, w: 700, habit: '町のまん中をはさんで、きみの反対がわへ行こうとする', go: (c, x) => come(c, x, [x.W - 1 - x.p[0], x.H - 1 - x.p[1]]) },
  futa: { name: 'ふたまた', place: 5, w: 700, habit: '前の1歩と今の1歩を足した所へ飛ぶ', go: (c, x) => {
    if (x.s < 0 && x.prev < 0) return null;
    const a = x.s < 0 ? [0, 0] : DIRS[x.s], b = x.prev < 0 ? [0, 0] : DIRS[x.prev];
    return a[0] + b[0] || a[1] + b[1] ? { to: [c.x + a[0] + b[0], c.y + a[1] + b[1]] } : null;
  } },
};
// 言い当てる時の、まぎらわしい癖（人が迷いやすい順）
export const LIKE = { masa: ['guru', 'mane', 'kazo'], mochi: ['kana', 'chika', 'ato'], mane: ['oomata', 'yama', 'tate'], ama: ['tate', 'bibi', 'taishi'], bibi: ['chika', 'ama', 'kira'], guru: ['masa', 'mawa', 'migi'], oomata: ['mane', 'ikio', 'futa'], migi: ['mawa', 'guru', 'tate'], yama: ['mane', 'futa', 'ama'], daruma: ['mochi', 'kei', 'chika'], koe: ['taishi', 'ama', 'kei'], kana: ['mochi', 'masa', 'hako'], mawa: ['migi', 'guru', 'bibi'], ato: ['mochi', 'koe', 'kei'], hako: ['kira', 'masa', 'daruma'], chika: ['mochi', 'bibi', 'kima'], ikio: ['oomata', 'mane', 'futa'], tate: ['mane', 'ama', 'migi'], kazo: ['masa', 'guru', 'hako'], kira: ['bibi', 'mochi', 'hako'], kima: ['chika', 'mochi', 'bibi'], kei: ['koe', 'ato', 'mochi'], taishi: ['ama', 'bibi', 'koe'], futa: ['yama', 'mane', 'ikio'] };
export const IDS = Object.keys(CATS);
