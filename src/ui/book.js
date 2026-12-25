// 猫の帖：場所ごとの列に、切り抜いた穴が4つずつ。見抜いた猫は顔が見え、まだの猫は暗い穴から目だけのぞく。
import * as M from '../core/meta.js';
import { PLACES } from '../core/board.js';
import { CATS, IDS } from '../core/cats.js';
import { face, fillFaces } from './town.js';
import { pawIcon, catName } from './art.js';
import { mofu, num, time } from './format.js';
import { play } from './audio.js';
const $ = document.getElementById('book');
export function openBook(m, rec, { onClose }) {
  let sel = M.knownList(m)[0] ?? null; $.hidden = false;
  const detail = () => { const k = sel, kn = k && M.known(m, k); return !k ? `<p class="none">動きを見て言い当てるか、箱に${M.KNOW}回入れると見抜ける</p>` : `<div class="big">${face(k, { kn, dark: !m.seen[k] }).replace('<span ', '<span data-pose="sit" ')}</div><h2>${catName(k, kn)}</h2>${kn ? `<p class="habit">${CATS[k].habit}</p><p class="w">${CATS[k].w}もふ・箱に入れた回数 ${m.caught[k]}</p>` : `<p class="habit q">${m.seen[k] ? `箱に入れた回数 ${m.caught[k] ?? 0} / ${M.KNOW}` : `${PLACES[CATS[k].place].name}にいる`}</p>`}`; };
  const draw = () => { $.innerHTML = `<div class="album"><h1>猫の帖</h1><div class="cols">${PLACES.map((P, i) => `<div class="col"><h3>${M.isOpen(m, i) ? P.name : '？？？'}</h3>${M.wildOf(i).map((k) => `<button class="hole2 ${k === sel ? 'sel' : ''} ${M.known(m, k) ? 'kn' : ''}" data-act="see:${k}">${m.seen[k] ? face(k, { kn: M.known(m, k) }) : '<i class="peek"></i>'}<small class="${CATS[k].name.length > 5 ? 'nar' : ''}">${m.seen[k] ? catName(k, M.known(m, k)) : ''}</small>${M.known(m, k) || !m.seen[k] ? '' : `<span class="marks">${[0, 1].map((q) => `<i class="${(m.caught[k] ?? 0) > q ? 'on' : ''}">${pawIcon(10)}</i>`).join('')}</span>`}</button>`).join('')}</div>`).join('')}</div></div>
    <div class="side"><div class="card">${detail()}</div><dl class="recs"><dt>見抜いた猫</dt><dd>${M.knownList(m).length}/${IDS.length}</dd><dt>一番重い箱</dt><dd>${mofu(rec.max.w ?? 0)}</dd><dt>一番つめた数</dt><dd>${rec.max.n ?? 0}匹</dd><dt>言い当てた数</dt><dd>${num(rec.counts.guess ?? 0)}</dd><dt>箱に入れた猫</dt><dd>${num(rec.counts.cat ?? 0)}匹</dd><dt>出した便</dt><dd>${num(rec.counts.run ?? 0)}</dd><dt>遊んだ時間</dt><dd>${time(rec.playSec)}</dd></dl><button class="btn main" data-act="closebook">とじる</button></div>`; fillFaces($); };
  $.onclick = (e) => { const b = e.target.closest('[data-act]'); if (!b) return; const [a, v] = b.dataset.act.split(':'); if (a === 'see') { sel = v; play('ok'); draw(); } if (a === 'closebook') { closeBook(); onClose?.(); play('back'); } }; draw(); closeBook.cb = onClose;
}
export function closeBook() { $.hidden = true; $.innerHTML = ''; }
export const bookOn = () => !$.hidden;
