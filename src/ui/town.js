// 行き先えらび：大きな箱に、6つの町の小箱が詰まっている。右の送り状に、いる猫・連れ猫・出発。
import { load } from '../gfx/assets.js';
import * as M from '../core/meta.js';
import { PLACES } from '../core/board.js';
import { CATS, IDS } from '../core/cats.js';
import { portrait } from '../gfx/view.js';
import { placeArt, pawIcon, boxIcon, catName } from './art.js';
import { mofu } from './format.js';
import { play } from './audio.js';
const $ = document.getElementById('town');
let place = 0, tip = null;
export const face = (k, o = {}) => `<span class="face" data-cat="${k}" data-kn="${o.kn === false ? 0 : 1}" data-dark="${o.dark ? 1 : 0}"></span>`;
// 顔写真を後から入れる（無ければ描いて、覚えておく）
export async function fillFaces(root) { root.querySelectorAll('.face[data-cat]').forEach((el) => { load('cat', el.dataset.cat); }); for (const el of [...root.querySelectorAll('.face[data-cat]')].sort((a, b) => !!b.closest('.big') - !!a.closest('.big'))) { if (el.firstChild) continue; const u = await portrait(el.dataset.cat, { size: 180, pose: el.dataset.pose ?? 'face', known: el.dataset.kn !== '0', dark: el.dataset.dark === '1' }); if (el.isConnected && !el.firstChild) { const i = new Image(); i.src = u; i.alt = ''; i.draggable = false; el.append(i); } } }
const marks = (m, k) => `<span class="marks">${Array.from({ length: M.KNOW }, (_, i) => i).map((i) => `<i class="${(m.caught[k] ?? 0) > i ? 'on' : ''}">${pawIcon(12)}</i>`).join('')}</span>`;

export function drawTown(m, { nushi, onChange }) {
  if (!M.isOpen(m, place)) place = 0; const open = M.openPlaces(m), newest = open[open.length - 1]; if (m.fresh !== undefined && m.fresh !== null) place = m.fresh; else if (drawTown.first) place = M.isOpen(m, m.place) ? m.place : newest; drawTown.first = false;
  const n = M.slots(m), ask = M.ask(m); const team = M.fitTeam(m, place, m.team); const kn = M.knownList(m).filter((k) => CATS[k].place !== place); const wild = M.wildOf(place);
  $.innerHTML = `<div class="crate">${PLACES.map((P, i) => { const o = M.isOpen(m, i); const left = o ? M.wildOf(i).filter((k) => !M.known(m, k)).length : 0; const g = M.GOALS.find((q) => q.place === i); const b = m.best[i];
    return `<button class="lot ${o ? 'open' : 'shut'} ${i === place && o ? 'sel' : ''} ${m.fresh === i ? 'fresh' : ''}" data-act="place:${i}" ${o ? '' : 'aria-disabled="true"'}>${o ? `<img class="art" src="${placeArt(i)}" alt="" draggable="false"><b class="pname">${P.name}</b>${b ? `<span class="rec">最高 ${mofu(b.w)}<small>${b.cats.length}匹</small></span>` : '<span class="rec new">はじめて</span>'}${left ? `<span class="left">なぞの猫 ${left}匹</span>` : '<span class="left all">ぜんぶ見抜いた</span>'}` : `<span class="ltape"></span><b class="pname">${P.name}</b><span class="need">${g && M.GOALS[m.goal] === g ? `${mofu(ask)}の箱<br>で開く` : g ? `${mofu(g.w)}` : ''}</span>`}</button>`; }).join('')}</div>
  <div class="form"><div class="ask"><img class="nface" src="${nushi}" alt="大猫"><div class="say">${M.cleared(m) ? `<b>満足にゃ</b><small>一番重い箱を、もっと重く</small>` : `<small>つぎは</small><b class="big">${mofu(ask)}</b><small>の箱がほしいにゃ</small>`}</div></div>
    <div class="slipform"><h2>${PLACES[place].name}</h2><section><h3>ここの猫</h3><div class="faces">${wild.map((k) => `<button class="fc" data-act="cat:${k}">${face(k, { kn: M.known(m, k), dark: !m.seen[k] })}<small>${catName(k, M.known(m, k))}</small>${M.known(m, k) ? '' : marks(m, k)}</button>`).join('')}</div></section>
    <section class="team"><h3>連れ猫 <em>${team.length} / ${n}</em>${n && team.length < n && kn.length > team.length ? '<span class="hint">下の猫を押すと、いっしょに行く</span>' : ''}</h3>${n ? `<div class="faces slots">${Array.from({ length: n }, (_, i) => (team[i] ? `<button class="fc on" data-act="drop:${team[i]}" title="はずす">${face(team[i])}<small>${CATS[team[i]].name}</small></button>` : '<span class="fc empty">＋</span>')).join('')}</div><div class="faces pool">${kn.filter((k) => !team.includes(k)).map((k) => `<button class="fc" data-act="take:${k}">${face(k)}<small>${CATS[k].name}</small></button>`).join('') || '<p class="none">ほかの場所で見抜いた猫を、連れて行ける</p>'}</div>` : '<p class="none">つぎの場所が開くと、見抜いた猫を1匹連れて行ける</p>'}
    <p class="tip" aria-live="polite">${tip && M.known(m, tip) ? `<b>${CATS[tip].name}</b>：${CATS[tip].habit}。${CATS[tip].w}もふ` : ''}</p></section>
    <button class="go" data-act="go"><span>出発</span></button></div></div>
  <div class="corner"><button class="tag" data-act="book">猫の帖 <b>${M.knownList(m).length}/${IDS.length}</b></button><button class="tag" data-act="help">遊び方</button><button class="tag" data-act="settings">設定</button></div>`;
  fillFaces($);
  $.onclick = (e) => { const b = e.target.closest('[data-act]'); if (!b) return; const [a, v] = b.dataset.act.split(':');
    if (a === 'place') { if (b.getAttribute('aria-disabled')) { play('no'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; } place = Number(v); tip = null; play('open'); onChange({ fresh: null }); }
    if (a === 'cat') { tip = v; play('ok'); const p = $.querySelector('.tip'); p.innerHTML = M.known(m, v) ? `<b>${CATS[v].name}</b>：${CATS[v].habit}。${CATS[v].w}もふ` : `まだ癖が分からない。箱に${M.KNOW}回入れると見抜ける`; }
    if (a === 'take') { tip = v; if (team.length >= n) { play('no'); const p = $.querySelector('.tip'); p.innerHTML = `<b>${CATS[v].name}</b>：${CATS[v].habit}。枠がいっぱい、上の猫を押すとはずせる`; return; } play('meow', IDS.indexOf(v)); onChange({ team: [...team, v] }); }
    if (a === 'drop') { play('back'); onChange({ team: team.filter((k) => k !== v) }); } };
}
drawTown.first = true;
export const townPlace = () => place;
export const setTownPlace = (p) => { place = p; };
