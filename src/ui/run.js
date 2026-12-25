// 1便の画面：箱の中の町が全部。テープの1行・大猫のふきだし・段ボールの十字・荷札（猫の記録）・トラック。
import * as V from '../gfx/view.js';
import * as M from '../core/meta.js';
import { canStep, canPlace, foresee, weigh, mult, best, cellAt, OPEN_TURNS } from '../core/game.js';
import { CATS, IDS } from '../core/cats.js';
import { nextTask } from '../core/hint.js';
import { DIRS } from '../core/cats.js';
import { ARROW, boxIcon, boxPile, truckIcon, replay, wayChip, pawIcon, catName } from './art.js';
import { mofu, mofuN } from './format.js';
import { face, fillFaces } from './town.js';
import { play } from './audio.js';
import { note } from './playlog.js';
const $ = document.getElementById('run');
const ui = { ghost: null, sel: null, hover: null, preview: null, missed: false, queue: [], live: false, deal: 0, msg: '', msgT: 0, learnT: 0, showT: 0 };
export { ui };
let m = null, hooks = {}; // hooks.set(m) 保存・hooks.over() 終わり・hooks.learn(k)
const kn = (k) => M.known(m, k);
const DN = ['上', '右', '下', '左'];

export function buildRun(h) {
  hooks = h; $.innerHTML = `<div class="tapeline"><span></span></div>
  <div class="bubble"></div>
  <div class="ships2"></div>
  <div class="corner run"><button class="tag" data-act="book">猫の帖</button><button class="tag" data-act="help">遊び方</button><button class="tag" data-act="settings">設定</button><button class="tag quit" data-act="quit">切り上げる</button></div>
  <aside class="slip" hidden></aside>
  <div class="pad" role="group" aria-label="歩く">${[0, 3, -1, 1, 2].map((d) => `<button class="dir d${d < 0 ? 'w' : d}" data-act="walk:${d}" aria-label="${d < 0 ? '待つ' : `${DN[d]}へ1歩`}">${ARROW(d, 34)}${d < 0 ? '<small>待つ</small>' : ''}<i class="cnt" hidden></i></button>`).join('')}</div>
  <div class="stack"><div class="pile"></div><b></b><small>残りの箱</small></div>
  <div class="road"><span class="lane"></span><span class="truck">${truckIcon(54)}</span><b></b></div>
  <div class="floats"></div><div class="cross">${[0, 1, 2, 3, -1].map((d) => `<span class="c${d < 0 ? 'w' : d}" hidden>${ARROW(d, 15)}<b></b></span>`).join('')}</div>
  <div class="learn" hidden></div><div class="mid" hidden></div>`;
  const pad = $.querySelector('.pad'); let hold = 0, held = false;
  pad.addEventListener('pointerover', (e) => { const b = e.target.closest('.dir'); if (b && e.pointerType === 'mouse') preview(Number(b.dataset.act.split(':')[1])); });
  pad.addEventListener('pointerleave', () => preview(null));
  pad.addEventListener('pointerdown', (e) => { const b = e.target.closest('.dir'); held = false; if (!b || e.pointerType === 'mouse') return; clearTimeout(hold); hold = setTimeout(() => { held = true; preview(Number(b.dataset.act.split(':')[1])); }, 320); });
  for (const t of ['pointerup', 'pointercancel']) pad.addEventListener(t, (e) => { clearTimeout(hold); if (held && e.pointerType !== 'mouse') preview(null); });
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  pad.addEventListener('click', (e) => { const b = e.target.closest('.dir'); if (!b) return; if (held) { held = false; return; } walk(Number(b.dataset.act.split(':')[1])); if (e.detail && matchMedia('(hover:hover)').matches) later = Number(b.dataset.act.split(':')[1]); });
  const cv = document.getElementById('stage');
  cv.addEventListener('pointermove', (e) => { if (!ui.live || e.pointerType !== 'mouse') return; V.V.mx = e.clientX / innerWidth * 2 - 1; hoverAt(e.clientX, e.clientY); });
  cv.addEventListener('pointerleave', () => { ui.hover = null; if (ui.live) { V.setHover(null); cross(); } });
  cv.addEventListener('click', (e) => { if (!ui.live) return; tap(e.clientX, e.clientY); });
  $.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b || !ui.live) return; const a = b.dataset.act; if (a === 'unsel') { select(null); play('back'); } else if (a === 'shut') shut(); else if (a === 'guess') openGuess(); else if (a.startsWith('say:')) sayHabit(a.slice(4)); else if (a === 'unask') { closeAsk(); play('back'); } else if (a === 'bring') { closeAsk(); hooks.quit(); } });
}
let later = null;
export function startLive(meta) { m = meta; ui.live = true; Object.assign(ui, { ghost: null, sel: null, hover: null, preview: null, missed: false, queue: [], msg: '', deal: M.wants(m).got }); $.hidden = false; $.querySelector('.learn').hidden = true; $.querySelector('.mid').hidden = true; $.querySelector('.floats').innerHTML = ''; const c = m.run.cats.find((q) => !kn(q.k)) ?? null; if (m.kind !== 'first' && c && m.runs <= 3) ui.sel = c.id; V.setNushi({ ex: 0, up: 1 }); V.drawPaws(m.run, ui.sel); quitTag(); refresh(); }
export function stopLive() { ui.live = false; $.hidden = true; }
export const setMeta = (x) => { m = x; };

const canBox = () => !m.run.boxes.length && m.run.left > 0;
function hoverAt(x, y) {
  const p = V.pick(x, y, canBox()); const cell = p?.cell; const cv = document.getElementById('stage'); cv.style.cursor = p?.cat !== null && p?.cat !== undefined ? 'help' : cell && canPlace(m.run, ...cell) && !m.run.boxes.length ? 'pointer' : 'default'; const k = cell ? `${cell}` : ''; if (k === `${ui.hover ?? ''}`) return; ui.hover = cell ?? null; const s = m.run;
  if (ui.ghost) V.setHover(ui.ghost); else if (!cell || V.busy() || s.boxes.length || p.cat !== null) V.setHover(null); else V.setHover(cell, canPlace(s, ...cell)); cross();
}
function tap(x, y) {
  const lc = $.querySelector('.learn'); if (!lc.hidden) { lc.hidden = true; return; }
  if (!$.querySelector('.mid').hidden) { closeAsk(); return; } const p = V.pick(x, y, canBox()); if (!p) return; const s = m.run; if (s.over) return; const cell = p.cell; if (V.busy()) { if (cell) push({ cell }); return; }
  // 猫を押す＝記録。空いたマスを押す＝箱
  const here = p.cat !== null ? s.cats.find((c) => c.id === p.cat) : cell && s.cats.find((c) => c.x === cell[0] && c.y === cell[1]);
  if (here) { const id = s.cats.filter((c) => c.x === here.x && c.y === here.y).map((c) => c.id); const i = id.indexOf(ui.sel); const nx = i >= 0 && id.length > 1 ? id[(i + 1) % id.length] : i >= 0 ? null : id[0]; select(nx); play(nx === null ? 'back' : 'ok'); note('盤', `猫:${CATS[here.k].name}`); if (canBox() && nx !== null && m.runs <= 6 && s.turns > 0) say('猫がいるマスには置けない。猫が「次に来る」マスを押す', false); return; }
  if (!cell) { if (ui.sel !== null) select(null); return; } place(cell);
}
function place(cell) {
  const s = m.run; if (ui.ghost && ui.ghost[0] === cell[0] && ui.ghost[1] === cell[1]) { ui.ghost = null; V.setGhost(null); play('back'); note('盤', '箱:やめる'); refresh(); return; }
  if (s.boxes.length) { say('次の箱は、開いている箱を「閉める」と置ける'); play('no'); return; } if (s.left <= 0) { say('箱はもうない'); play('no'); return; }
  if (!canPlace(s, ...cell)) { say(cellAt(s, ...cell) === '#' ? 'そこには物がある' : '猫がいるマスには置けない。猫が「来る」マスに置く'); play('no'); return; }
  ui.ghost = cell; ui.missed = false; V.setGhost(cell); play('ghost'); note('盤', `箱:${cell}`); refresh();
}
const say = (t, shake = true) => { ui.msg = t; ui.msgT = 2.6; line(); if (!shake) return; const e = $.querySelector('.tapeline'); e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); };
export function select(id) { ui.sel = id; V.drawPaws(m.run, id); refresh(); }
function preview(d) { ui.preview = d; later = null; showForesee(); $.querySelectorAll('.pad .dir').forEach((b) => b.classList.toggle('look', Number(b.dataset.act.split(':')[1]) === d)); }
function showForesee() {
  if (!m?.run || V.busy()) return; const s = m.run, g = ui.ghost; if (ui.preview !== null && canStep(s, ui.preview, g)) { const l = foresee(s, ui.preview, g, (c) => kn(c.k)).map((q) => { const c = s.cats.find((x) => x.id === q.id), e = q.path[q.path.length - 1] ?? [c.x, c.y]; return { x: e[0], y: e[1], k: q.k, from: [c.x, c.y], jump: q.jump }; }); V.setForesee(l); return; }
  const c = ui.sel !== null && s.cats.find((q) => q.id === ui.sel); const fl = $.querySelector('.floats'); fl.querySelectorAll('.to').forEach((e) => e.remove()); if (!c || !kn(c.k)) { V.setForesee(null); return; }
  const by = new Map(); for (const d of [0, 1, 2, 3, -1]) { if (!canStep(s, d, g)) continue; const q = foresee(s, d, g, (x) => x.id === c.id)[0]; const e = q.path[q.path.length - 1] ?? [c.x, c.y]; by.set(`${e}`, [...(by.get(`${e}`) ?? []), d]); }
  V.setForesee([...by.keys()].map((k) => { const [x, y] = k.split(',').map(Number); return { x, y, k: c.k, from: [c.x, c.y] }; })); for (const [k, ds] of by) { const [x, y] = k.split(',').map(Number); const e = document.createElement('span'); e.className = 'to'; e.dataset.at = k; e.innerHTML = ds.map((d) => ARROW(d, 17, '#fff')).join(''); const [px, py] = V.screen(x, y, 0.1); e.style.transform = `translate(${px}px,${py}px) translate(-50%,-50%)`; fl.append(e); }
}
// 見抜いた猫が、各向きで何匹その箱に入るか（箱のまわりと十字に出す）
function counts() { const s = m.run, b = s.boxes[0]; const at = b ? [b.x, b.y] : ui.ghost ?? (ui.hover && canPlace(s, ...ui.hover) ? ui.hover : null); if (!at) return null; const g = b ? null : at; const o = {}; for (const d of [0, 1, 2, 3, -1]) { if (!canStep(s, d, g)) { o[d] = null; continue; } o[d] = foresee(s, d, g, (c) => kn(c.k)).filter((q) => { const e = q.path[q.path.length - 1]; return e && e[0] === at[0] && e[1] === at[1]; }).length; } return { at, o, hard: !!(b || ui.ghost) }; }
function cross() {
  const c = V.busy() || !m?.run || m.run.over ? null : counts(); const el = $.querySelector('.cross'); for (const d of [0, 1, 2, 3, -1]) { const n = c?.o[d]; const e = el.querySelector(`.c${d < 0 ? 'w' : d}`); e.hidden = !n; if (n) e.lastElementChild.textContent = n; const p = $.querySelector(`.pad .d${d < 0 ? 'w' : d} .cnt`); p.hidden = !(n && c.hard); if (n) p.textContent = `${n}匹`; } if (c) { const [x, y] = V.screen(c.at[0], c.at[1], 0.2); el.style.transform = `translate(${x}px,${y}px)`; }
}
function line() { const t = ui.msgT > 0 ? ui.msg : m?.run ? nextTask(m, ui) : ''; const e = $.querySelector('.tapeline span'); if (e.textContent !== t) e.textContent = t; }
export function refresh() {
  if (!m?.run) return; V.setSel(ui.sel); const s = m.run, wt = M.wants(m), ask = wt.w || (wt.got ? M.GOALS[m.goal + wt.got - 1]?.w : 0), b = best(s); line();
  const ob = s.boxes[0], ow = ob ? weigh(ob.cats) : 0, hit = ask && (ow >= ask || (b && b.w >= ask)); if (hit && !ui.hit) { play('nushi'); V.setNushi({ ex: 4, hold: 2 }); } ui.hit = hit; $.querySelector('.bubble').classList.toggle('hit', !!hit);
  $.querySelector('.bubble').innerHTML = ask ? `<small>${hit ? 'それにゃ！' : wt.got ? '次にほしい箱' : 'ほしい箱'}</small><b>${mofu(ask)}</b><small class="now ${hit ? 'ok' : ''}">${ow ? `いまの箱 ${mofu(ow)}` : b ? (b.w >= ask ? `${mofu(b.w)} とどいた！` : `いま一番 ${mofu(b.w)}`) : '1匹ふえるごとに2倍'}</small><i class="bar"><u style="width:${Math.round(100 * Math.min(Math.max(ow, b?.w ?? 0) < ask ? 0.94 : 1, Math.max(0, Math.log((Math.max(ow, b?.w ?? 0) || 50) / 50) / Math.log(ask / 50))))}%"></u></i>` : `<small>ここの最高</small><b>${mofu(m.best[m.place]?.w ?? 0)}</b><small class="now">${b ? `いま一番 ${mofu(b.w)}` : 'もっと重く'}</small>`;
  $.querySelector('.stack b').textContent = `${s.left}`; const n = s.left - (ui.ghost ? 1 : 0); const pile = $.querySelector('.pile'); if (pile.dataset.n !== String(n)) { pile.dataset.n = n; pile.innerHTML = boxPile(n); }
  $.querySelector('.ships2').innerHTML = s.shipped.map((q) => `<div class="stub ${q === b ? 'top' : ''}">${boxIcon(24)}<span>${q.cats.length}匹</span><b>${mofu(q.w)}</b></div>`).join('');
  const left = Math.max(0, s.limit - s.turns), rd = $.querySelector('.road'); rd.querySelector('.truck').style.left = `${(1 - left / s.limit) * 86}%`; rd.querySelector('b').textContent = `あと${left}歩`; rd.classList.toggle('soon', left <= 10);
  for (const d of [0, 1, 2, 3, -1]) $.querySelector(`.pad .d${d < 0 ? 'w' : d}`).classList.toggle('stop', !canStep(s, d, ui.ghost)); drawSlip(); cross(); showForesee(); floats();
}
// 箱の札：重さ・何匹・閉める（あと何歩）。きみや猫を隠さない側に出す
function floats() {
  const s = m.run, fl = $.querySelector('.floats'); fl.querySelectorAll('.wt').forEach((e) => e.remove());
  fl.querySelectorAll('.nn').forEach((e) => e.remove()); const by = new Map(); for (const c of s.cats) by.set(`${c.x},${c.y}`, (by.get(`${c.x},${c.y}`) ?? 0) + 1); for (const [k, n] of by) if (n > 1) { const [x, y] = k.split(',').map(Number), [px, py] = V.screen(x, y, 0.02); const e = document.createElement('span'); e.className = 'nn'; e.textContent = `${n}匹`; e.style.transform = `translate(${px}px,${py}px) translate(-50%,20%)`; fl.append(e); }
  for (const b of s.boxes) {
    const full = (x, y) => (s.p[0] === x && s.p[1] === y ? 3 : 0) + s.cats.filter((c) => c.x === x && c.y === y).length; const up = full(b.x, b.y - 1) * 2 + full(b.x, b.y - 2), rt = full(b.x + 1, b.y) + full(b.x + 1, b.y - 1) + (b.x >= s.W - 2 ? 9 : 0), lt = full(b.x - 1, b.y) + full(b.x - 1, b.y - 1) + (b.x <= 1 ? 9 : 0); const side = up <= Math.min(rt, lt) ? 0 : rt <= lt ? 1 : -1;
    const e = document.createElement('div'); e.className = 'wt'; e.innerHTML = `<b>${mofu(weigh(b.cats))}</b><small>${b.cats.length}匹 ×${mult(b.cats.length)}</small><button data-act="shut" aria-label="箱を閉める。あと${b.t}歩で閉まる">閉める<i>${Array.from({ length: OPEN_TURNS }, (_, k) => `<u class="${k < b.t ? 'on' : ''}"></u>`).join('')}</i></button>`;
    const h = side ? 0.3 : 1.3 + Math.floor((b.cats.length - 1) / 3) * 0.4; const [x, y] = V.screen(b.x + side * 0.62, b.y, h); e.style.transform = `translate(${x}px,${y}px) translate(${side ? (side > 0 ? '0' : '-100%') : '-50%'},${side ? '-50%' : '-100%'})`; fl.append(e);
  }
}
let slipKey = '';
function drawSlip() {
  const el = $.querySelector('.slip'), s = m.run; const c = ui.sel !== null ? s.cats.find((q) => q.id === ui.sel) : null; if (!c) { el.hidden = true; slipKey = ''; return; } const key = `${c.id}:${s.turns}:${kn(c.k)}:${(m.missed ?? []).length}`; if (key === slipKey && !el.hidden) return; slipKey = key; const k = kn(c.k), n = m.caught[c.k] ?? 0; const tr = M.canGuess(m, c) ? M.evidence(m, c) : [...(c.log ?? [])].reverse().slice(0, 4).map((t, ago) => ({ t, ago })); el.hidden = false;
  el.innerHTML = `<button class="x" data-act="unsel" aria-label="閉じる">×</button><div class="who">${face(c.k, { kn: k })}<div><h3>${catName(c.k, k)}</h3><small>${CATS[c.k].w}もふ</small><span class="marks">${Array.from({ length: M.KNOW }, (_, i) => i).map((i) => `<i class="${n > i ? 'on' : ''}">${pawIcon(14)}</i>`).join('')}</span></div></div>
    ${k ? `<p class="habit">${CATS[c.k].habit}</p><p class="mini">赤い足あとが、矢印ごとの行き先</p>` : M.canGuess(m, c) ? '<button class="btn main s gb" data-act="guess">癖が分かった！</button>' : `<p class="habit q">${(m.missed ?? []).includes(c.k) ? `はずれた。あと${M.KNOW - n}回箱に入れると見抜ける` : (c.log?.length ?? 0) < M.LOOK_STEPS ? `どんな癖？ あと${M.LOOK_STEPS - (c.log?.length ?? 0)}歩見る` : 'どんな癖？ ちがう向きへも歩いてみる'}</p>`}
    ${k ? '' : `<div class="reps">${tr.length ? tr.map(({ t, ago }) => `<figure class="${ago ? '' : 'nowf'}"><figcaption><b>${ago ? `${ago}つ前` : '今'}</b>${wayChip(...(t.s < 0 ? [0, 0] : DIRS[t.s]), false)}${wayChip(...t.to, true)}</figcaption>${replay(s, t)}</figure>`).join('') : '<p class="none">歩くと、ここに動きの記録がたまる</p>'}</div><p class="key"><i class="kd"></i>きみ <i class="cd"></i>この猫</p>`}`; fillFaces(el);
}
// ---- 1歩 ----
// 動いている間に押した物は、順に覚えておいて、止まったらする
function push(q) { if (ui.queue.length < 3) ui.queue.push(q); V.V.speed = 2.6; }
function drain() { while (ui.queue.length && ui.live && !V.busy() && ui.learnT <= 0 && $.querySelector('.mid').hidden && !m.run.over) { const q = ui.queue.shift(); if (q.cell) { if (!m.run.cats.some((c) => c.x === q.cell[0] && c.y === q.cell[1])) place(q.cell); } else { walk(q.d); return; } } if (!$.querySelector('.mid').hidden) ui.queue = []; }
export async function walk(d) {
  if (!ui.live || !m?.run || m.run.over || !ui.live) return; closeAsk(); if (V.busy() || ui.learnT > 0) { push({ d }); return; } const s = m.run, g = ui.ghost;
  if (!canStep(s, d, g)) { if (g && d >= 0) say('そこは箱を置く所。ほかの向きへ歩く'); else if (g) say('足もとに箱を置くなら、1歩どく'); play('no'); return; } $.querySelector('.learn').hidden = true;
  const r = M.step(m, d, g); if (r.m === m) return; note('盤', `歩く:${d}:${g ?? ''}`); const before = m; m = r.m; ui.ghost = null; ui.missed = m.run.ev.miss; ui.msgT = 0; hooks.set(m, r); const sel = ui.sel; if (ui.sel !== null && !m.run.cats.some((c) => c.id === ui.sel)) ui.sel = null; $.querySelector('.cross').querySelectorAll('span').forEach((e) => { e.hidden = true; }); $.querySelectorAll('.floats > *').forEach((e) => e.remove());
  const mine = m.run; V.V.speed = hooks.speed(); await V.playTurn(before.run, m.run); V.V.speed = hooks.speed(); if (!ui.live || m.run !== mine) return; // 動いている間に別の便へ移った
  if (m.run.ev.miss) { const [x, y] = g; const near = m.run.cats.map((c) => ({ c, d: Math.abs(c.x - x) + Math.abs(c.y - y) })).sort((a, b) => a.d - b.d)[0]; if (near && ui.sel === null) ui.sel = near.c.id; V.setNushi({ ex: 6, hold: 1.4 }); }
  if (sel !== ui.sel || ui.sel !== null) V.drawPaws(m.run, ui.sel); refresh(); if (r.learned.length) learn(r.learned);
  landed();
  if (m.run.over) { ui.live = false; hooks.over(r.learned.length ? 2100 : 350); return; } if (ui.queue.length) drain(); else if (later !== null) preview(later);
}
// 開いている箱を、自分で閉める
export async function shut() {
  if (!ui.live || !m?.run || m.run.over || V.busy() || !m.run.boxes.length) return; closeAsk(); const r = M.close(m); if (r.m === m) return; note('盤', '閉める'); m = r.m; hooks.set(m, r); $.querySelectorAll('.floats > *, .cross > span').forEach((e) => { if (e.parentElement.className === 'floats') e.remove(); else e.hidden = true; });
  const mine = m.run; V.V.speed = hooks.speed(); await V.playClose(m.run); if (!ui.live || m.run !== mine) return; refresh(); landed(); if (m.run.over) { ui.live = false; hooks.over(350); return; } drain();
}
// まん中に出す札（言い当てる・とどいた）
function closeAsk() { const e = $.querySelector('.mid'); if (!e.hidden) { e.hidden = true; e.innerHTML = ''; } }
function openGuess() {
  const c = m.run.cats.find((q) => q.id === ui.sel); if (!c || !M.canGuess(m, c) || V.busy()) return; const el = $.querySelector('.mid'); play('open'); const tr = M.evidence(m, c);
  el.innerHTML = `<div class="gcard"><button class="x" data-act="unask" aria-label="閉じる">×</button><div class="gh">${face(c.k, { kn: false })}<h2>この猫の癖は？</h2></div><div class="reps">${tr.map(({ t, ago }) => `<figure class="${ago ? '' : 'nowf'}"><figcaption><b>${ago ? `${ago}つ前` : '今'}</b>${wayChip(...(t.s < 0 ? [0, 0] : DIRS[t.s]), false)}${wayChip(...t.to, true)}</figcaption>${replay(m.run, t)}</figure>`).join('')}</div><p class="key"><i class="kd"></i>きみ <i class="cd"></i>この猫</p><div class="gs">${M.choices(m, c).map((k) => `<button class="btn" data-act="say:${k}">${CATS[k].habit}</button>`).join('')}</div><small>当たれば、すぐ見抜けて、箱が1つふえる</small></div>`; el.hidden = false; fillFaces(el);
}
function sayHabit(k) {
  const c = m.run.cats.find((q) => q.id === ui.sel); if (!c || V.busy()) return; const r = M.guess(m, c, k); if (r.m === m) return; note('盤', `言い当てる:${c.k}:${k}`); m = r.m; hooks.keep(m, r.ok); closeAsk();
  if (r.ok) { V.renew(c); refresh(); learn([c.k], '箱が1つふえた！'); } else { play('no'); refresh(); say('はずれ！ この便では、箱に入れて見抜く'); V.setNushi({ ex: 6, hold: 1.4 }); }
}
// ほしい重さにとどいた箱を出した：帰るか、もっと詰めるか
const quitTag = () => { const q = $.querySelector('.quit'), on = M.reached(m); q.classList.toggle('hit', on); if (!q.dataset.armed) q.textContent = on ? '届けて帰る' : '切り上げる'; };
function landed() {
  if (m.run.over || M.wants(m).got <= ui.deal) return; ui.deal = M.wants(m).got; const nx = M.wants(m); const el = $.querySelector('.mid'); $.querySelector('.learn').hidden = true; V.setNushi({ ex: 4, hold: 4 }); play('good'); V.cheer();
  el.innerHTML = `<div class="gcard deal"><h2>とどいた！</h2><p><b>${mofu(best(m.run).w)}</b></p><div class="gs two"><button class="btn main" data-act="bring">届けて帰る</button><button class="btn" data-act="unask">もっと詰める</button></div>${nx.w ? `<small>次にほしがる箱 ${mofu(nx.w)}</small>` : ''}</div>`; el.hidden = false; quitTag();
}
function learn(list, plus = '') {
  const el = $.querySelector('.learn'); const k = list[0]; el.innerHTML = `<div class="lcard">${face(k)}<div class="st">見抜いた！</div><h2>${CATS[k].name}</h2><p>${CATS[k].habit}</p>${plus ? `<strong>${plus}</strong>` : ''}${list.length > 1 ? `<small>ほかに ${list.slice(1).map((q) => `${CATS[q].name}：${CATS[q].habit}`).join('、')}</small>` : ''}</div>`; el.querySelector('.face').dataset.pose = 'sit'; fillFaces(el); el.hidden = false; ui.learnT = 0.45; ui.showT = 3.2; play('learn'); V.setNushi({ ex: 2, hold: 1.8 });
}
export function tick(dt) { if (ui.showT > 0) { ui.showT -= dt; if (ui.showT <= 0) $.querySelector('.learn').hidden = true; } if (ui.msgT > 0) { ui.msgT -= dt; if (ui.msgT <= 0) line(); } if (ui.learnT > 0) { ui.learnT -= dt; if (ui.learnT <= 0) drain(); } }
export function key(e) {
  if (!ui.live) return false; const K = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3, W: 0, D: 1, S: 2, A: 3, ' ': -1 }; if (!(e.key in K)) { if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { if (ui.deal && !$.querySelector('.mid').hidden) { closeAsk(); hooks.quit(); return true; } if (m.run.boxes.length) { shut(); return true; } } if (/^[123]$/.test(e.key) && !$.querySelector('.mid').hidden) { $.querySelectorAll('.mid [data-act^="say:"]')[+e.key - 1]?.click(); return true; } if (e.key === 'Escape') { if (!$.querySelector('.mid').hidden) { closeAsk(); play('back'); return true; } if (ui.ghost) { place(ui.ghost); return true; } if (ui.sel !== null) { select(null); return true; } } return false; } e.preventDefault(); if (e.repeat && V.busy()) return true; walk(K[e.key]); const b = $.querySelector(`.pad .d${K[e.key] < 0 ? 'w' : K[e.key]}`); b.classList.add('push'); setTimeout(() => b.classList.remove('push'), 120); return true;
}
// 画面の大きさが変わった時・目がゆれた時に、札の場所を合わせる
export function relayout() { if (ui.live) refresh(); }
V.V.onEnter = (mv, ent, b) => { play('meow', IDS.indexOf(mv.k)); const e = document.createElement('span'); e.className = 'pop'; e.textContent = ent.n > 1 ? `×${mult(ent.n)}` : `${CATS[mv.k].w}`; const p = V.screenOf(b.g, 1.5 + Math.floor((ent.n - 1) / 3) * 0.4); e.style.left = `${p[0]}px`; e.style.top = `${p[1]}px`; e.style.setProperty('--z', String(1 + Math.min(1.6, ent.n * 0.18))); if (ent.n > 2) { const w = document.createElement('i'); w.className = `wow w${Math.min(5, ent.n - 2)}`; w.style.left = e.style.left; w.style.top = e.style.top; $.append(w); setTimeout(() => w.remove(), 700); } $.append(e); setTimeout(() => e.remove(), 900); if (ent.n > 2) V.setNushi({ ex: ent.n > 3 ? 4 : 2, hold: 1.2 }); };
V.V.onShip = (b) => { const p = V.screen(b.x, b.y, 1.7); const e = document.createElement('span'); e.className = 'pop ship'; e.innerHTML = `<b>${mofu(b.w)}</b>`; e.style.left = `${p[0]}px`; e.style.top = `${p[1]}px`; $.append(e); setTimeout(() => e.remove(), 1500); };
V.V.onSound = (k, n = 0) => play(k, n);
export const mofuNum = mofuN;
