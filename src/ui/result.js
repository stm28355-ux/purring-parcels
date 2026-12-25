// 1便の終わり：はかりに、一番重い箱を載せる。針が赤い線（大猫のほしい重さ）を越えたら、とどく。
import * as M from '../core/meta.js';
import { PLACES } from '../core/board.js';
import { CATS } from '../core/cats.js';
import { mult } from '../core/game.js';
import { boxShot, nushiShot } from '../gfx/view.js';
import { mofu, mofuN, num } from './format.js';
import { play } from './audio.js';
import { face, fillFaces } from './town.js';
import { placeArt, boxIcon } from './art.js';
const $ = document.getElementById('result');
const R2 = Math.PI / 180;
const dial = () => { let o = ''; for (let i = 0; i <= 40; i++) { const a = (-130 + i * 6.5) * R2, big = i % 5 === 0, r = big ? 96 : 104; o += `<path d="M${150 + Math.sin(a) * r} ${150 - Math.cos(a) * r} L${150 + Math.sin(a) * 114} ${150 - Math.cos(a) * 114}" stroke="#4a3038" stroke-width="${big ? 4 : 1.8}"/>`; } return o; };
const TOP = 0.72; // 赤い線の場所（目盛りの7割）
export async function drawResult(m, res, { instant = false } = {}) {
  const b = res.best, w = b?.w ?? 0, ask = res.ask || m.best[res.place]?.w || 1; const unl = res.got.map((g) => (g.place ? { place: g.place } : g.slot ? { slot: true } : null)).filter(Boolean); const sum = b ? b.cats.reduce((a, k) => a + CATS[k].w, 0) : 0;
  const shot = b ? await boxShot(b.cats, { w: 460, h: 460, sad: !res.up && !!res.ask }) : null; const nf = await nushiShot(res.up ? 2 : b ? 0 : 6, { w: 380, h: 300 }); const near = !res.up && res.ask && w >= res.ask * 0.6;
  $.innerHTML = `<div class="counter"><div class="scale"><div class="pan">${shot ? `<img class="bshot" src="${shot}" alt="" draggable="false">` : '<p class="empty">からっぽ</p>'}</div><svg class="sbody" viewBox="0 0 300 330" aria-hidden="true"><path d="M20 6 H280 L262 34 H38Z" fill="#cfd8de" stroke="#4a3038" stroke-width="5"/><path d="M52 34 H248 L282 324 H18Z" fill="#e8553d" stroke="#4a3038" stroke-width="5"/><path d="M60 44 H100 L74 314 H34Z" fill="#ff8a6e" opacity=".55"/><g transform="translate(0 32)"><circle cx="150" cy="150" r="126" fill="#fffaf0" stroke="#4a3038" stroke-width="6"/>${dial()}<path d="M${150 + Math.sin((-130 + 260 * TOP) * R2) * 78} ${150 - Math.cos((-130 + 260 * TOP) * R2) * 78} L${150 + Math.sin((-130 + 260 * TOP) * R2) * 122} ${150 - Math.cos((-130 + 260 * TOP) * R2) * 122}" stroke="#d8302a" stroke-width="9" stroke-linecap="round" class="goalmark" ${res.ask ? '' : 'visibility="hidden"'}/><text x="150" y="214" text-anchor="middle" class="dnum">0</text><text x="150" y="238" text-anchor="middle" class="dunit">もふ</text><g class="needle"><path d="M150 46 L157 150 H143Z" fill="#4a3038"/><circle cx="150" cy="150" r="13" fill="#4a3038"/><circle cx="150" cy="150" r="5" fill="#ffce3a"/></g></g></svg></div>
    <div class="paper"><div class="ask"><img class="nface" src="${nf}" alt="大猫"><div class="say">${!b ? '<b>からっぽにゃ…</b><small>箱は、猫が入ってくる所に置く</small>' : res.up ? `<b>これにゃ！</b><small>${mofu(ask)}の箱がとどいた</small>` : res.ask ? `<b>${near ? 'おしいにゃ' : 'もっと重いのがいいにゃ'}</b><small>ほしいのは ${mofu(res.ask)}</small>` : `<b>${res.rec ? '新記録にゃ！' : 'いい箱にゃ'}</b><small>ここの最高 ${mofu(m.best[res.place]?.w ?? 0)}</small>`}</div></div>
      ${b ? `<div class="calc"><div class="faces">${b.cats.map((k) => `<span class="fc">${face(k, { kn: M.known(m, k) })}<small>${CATS[k].w}</small></span>`).join('')}</div><p class="eq"><span>あわせて ${num(sum)}</span><span class="mul">×${mult(b.cats.length)}</span><small>${b.cats.length}匹なので</small></p></div>` : ''}
      ${res.shipped.length > 1 ? `<ul class="ships">${res.shipped.map((q) => `<li class="${q === b ? 'top' : ''}">${boxIcon(30)}<span>${q.cats.length}匹</span><b>${mofu(q.w)}</b></li>`).join('')}</ul>` : ''}
      ${unl.length ? `<div class="unlock">${unl.map((u) => (u.place ? `<div class="ubox"><img src="${placeArt(u.place)}" alt="" draggable="false"><b>${PLACES[u.place].name}</b><span>が開いた</span></div>` : '')).join('')}<div class="uteam">連れ猫の枠<b>＋${unl.length}</b></div></div>` : ''}
      ${!res.up && res.ask && m.fails >= M.PATIENT && !M.cleared(m) ? `<p class="hungry">大猫はおなかがすいた。つぎは <b>${mofu(M.ask(m))}</b> でもいいそうだ</p>` : ''}
      <div class="foot">${res.end ? '<button class="btn main" data-act="ending">ふたを閉める</button>' : unl.some((u) => u.place) ? '<button class="btn main" data-act="totown">新しい町へ</button>' : '<button class="btn" data-act="totown">行き先えらび</button><button class="btn main" data-act="again">もう1便</button>'}</div></div></div>`;
  fillFaces($); const nd = $.querySelector('.needle'), dn = $.querySelector('.dnum'), pan = $.querySelector('.scale'); const to = res.ask ? (w / res.ask) * TOP * 260 : Math.min(1, w / (m.best[res.place]?.w || w || 1)) * 230; const end = Math.min(to, 260 + 360 * Math.min(2, Math.floor(Math.max(0, to - 260) / 360) + (to > 260 ? 1 : 0)) - (to > 260 ? 40 : 0));
  const set = (k) => { const e = 1 - (1 - k) ** 3, sh = k >= 1 ? 0 : Math.sin(k * 40) * 3 * (1 - k); nd.setAttribute('transform', `rotate(${-130 + end * e + sh} 150 150)`); dn.textContent = mofuN(Math.round(w * e)); };
  if (instant || !b) { set(1); $.classList.add('done'); return; } $.classList.remove('done'); set(0); pan.classList.add('drop'); play('box'); const dur = res.up ? 1500 : 1000; const t0 = performance.now(); let lt = 0, mine = {}; drawResult.cur = mine;
  const f = () => { if (drawResult.cur !== mine || !$.isConnected || $.hidden) return; const k = Math.min(1, (performance.now() - t0 - 260) / dur); if (k > 0) set(k); if (k > 0 && k < 1 && performance.now() - lt > 85) { lt = performance.now(); play('dial', Math.floor(k * 24)); } if (k < 1) requestAnimationFrame(f); else { $.classList.add('done'); play(res.up ? 'good' : res.rec && !res.ask ? 'good' : 'bad'); if (res.up) setTimeout(() => play('nushi'), 700); } }; f();
}
