// 画面の入口。画面の移り（題名 → 町 → 1便 → はかり → 町）と、保存・設定・記録・確かめの場面。
import * as M from '../core/meta.js';
import * as V from '../gfx/view.js';
import { makeBoard } from '../core/board.js';
import { CATS, IDS } from '../core/cats.js';
import { turn, canPlace, canStep, foresee } from '../core/game.js';
import { VERSION } from '../version.js';
import { TEST, SCENE, SCENES, scene, now, loop } from './test.js';
import { load, save, wipe, loadSettings, saveSettings, loadRecords, saveRecords, addCount, setMax, exportText, importText } from './store.js';
import { wake, play, setAudio } from './audio.js';
import { music } from './sounds.js';
import { openDialog, closeDialog, dialogOpen, setDialogFace } from './dialog.js';
import { openGlossary } from './glossary.js';
import { startPlaylog, exportPlaylog, note } from './playlog.js';
import { paintVars } from './art.js';
import { drawTitle, hideTitle, titleOn } from './title.js';
import { drawTown, townPlace, setTownPlace } from './town.js';
import { drawResult } from './result.js';
import { openBook, closeBook, bookOn } from './book.js';
import * as Run from './run.js';
import { mofu, time, num } from './format.js';

paintVars();
let m = load() ?? M.newMeta(Date.now() % 100000);
let rec = loadRecords();
const settings = { fast: false, ...loadSettings() };
setAudio(settings);
let lapStart = rec.playSec, res = null, nface = '';
const $ = (id) => document.getElementById(id);
const persist = () => { save(m); saveRecords(rec); };
const show = (name) => { document.body.dataset.screen = name; for (const id of ['town', 'result', 'run']) $(id).hidden = id !== name; if (name !== 'run') Run.stopLive(); };

setDialogFace(({ title, kind }) => `<header><h2>${title}</h2><button class="x" data-act="close" aria-label="閉じる">×</button></header><div data-dlg="body" class="b-${kind}"></div><div data-dlg="foot" class="foot"></div>`);

// ---- 画面の移り ----
async function toTown() { show('town'); music('town'); nface = await V.nushiShot(M.cleared(m) ? 2 : 0, { w: 380, h: 300 }); redrawTown(); }
const redrawTown = () => drawTown(m, { nushi: nface, onChange: (o) => { m = { ...m, ...o }; persist(); redrawTown(); } });
let starting = false; // すばやく2回押しても、1便だけ
async function startRun(place, team = m.team) {
  if (starting || m.run) return; starting = true; try { await begin(place, team); } finally { starting = false; }
}
async function begin(place, team) {
  m = M.startRun(m, place, team); m = { ...m, fresh: null }; addCount(rec, 'run'); persist(); note('盤', M.startNote(m)); await enterRun();
}
async function enterRun() { await V.need([...new Set([...m.run.cats.map((c) => c.k), ...m.run.boxes.flatMap((b) => b.cats)])], m.run.place); show('run'); V.setStage(m.run, (k) => M.known(m, k)); for (const b of m.run.boxes) V.addBox(b); Run.startLive(m); music('run', m.run.place); }
Run.buildRun({
  speed: () => (settings.fast ? 1.7 : 1),
  set: (x, r) => { m = x; const ev = m.run.ev; if (ev.entered.length) addCount(rec, 'cat', ev.entered.length); for (const b of ev.shipped) { addCount(rec, 'box'); setMax(rec, 'w', b.w); setMax(rec, 'n', b.cats.length); } if (r.learned.length) note('盤', `見抜いた:${r.learned.join(',')}`); persist(); },
  over: (ms) => setTimeout(endRun, ms), quit: () => endRun(), keep: (x, ok) => { m = x; if (ok) addCount(rec, 'guess'); persist(); },
});
async function endRun() {
  if (!m.run) return; Run.stopLive(); const f = M.finish(m); m = f.m; res = f.res; note('盤', `終わり:${res.best?.w ?? 0}:${res.best?.cats.length ?? 0}:${res.up ? 'とどいた' : 'まだ'}`);
  if (res.up) { rec.laps.push(Math.round(rec.playSec - lapStart)); lapStart = rec.playSec; const p = res.got.filter((g) => g.place !== undefined).pop()?.place; m = { ...m, fresh: p ?? null }; if (p !== undefined) setTownPlace(p); } persist(); show('result'); music('town'); await drawResult(m, res);
}
// 終わり：大猫が箱に入る
async function ending() {
  show('result'); play('end'); const tall = innerWidth < innerHeight; const u = await V.nushiShot(2, { w: tall ? 760 : 1200, h: tall ? 860 : 620, tall, box: IDS.filter((k) => M.known(m, k)) }); const el = $('result'); document.body.dataset.screen = 'ending';
  el.innerHTML = `<div class="fin"><img src="${u}" alt="箱に入った大猫と、見抜いた猫たち" draggable="false"><div class="tapebig"><b>大猫、箱に入る</b></div><div class="slipend"><p>出した便 <b>${num(m.endRun || m.runs)}</b></p><p>見抜いた猫 <b>${M.knownList(m).length}/${IDS.length}</b></p><p>一番重い箱 <b>${mofu(rec.max.w ?? 0)}</b></p><p>遊んだ時間 <b>${time(rec.playSec)}</b></p><button class="btn main" data-act="totown">まだまだ箱を出す</button></div></div>`;
}
function openSettings() {
  openDialog({ title: '設定', kind: 'settings', body: (el) => {
    el.innerHTML = `<label><span>効果音</span><input type="range" min="0" max="1" step="0.05" value="${settings.volume}" data-act="volume"></label><label><span>曲</span><input type="range" min="0" max="1" step="0.05" value="${settings.bgm}" data-act="bgm"></label>
      <label><span>音を切る</span><input type="checkbox" ${settings.mute ? 'checked' : ''} data-act="mute"></label><label><span>うごきを速く</span><input type="checkbox" ${settings.fast ? 'checked' : ''} data-act="fast"></label>
      <div><span>保存</span><button class="btn s" data-act="export">書き出す</button><button class="btn s" data-act="import">読み込む</button></div><textarea data-io rows="2" placeholder="書き出した文字列をここに"></textarea>
      <div><span>操作の記録</span><button class="btn s" data-act="playlog">書き出す</button></div><div><span>初めから</span><button class="btn s warn" data-act="reset">消して始める</button></div><p class="ver">版 ${VERSION}</p>`;
    const io = el.querySelector('[data-io]'), q = (a) => el.querySelector(`[data-act=${a}]`); const put = () => { setAudio(settings); saveSettings(settings); };
    q('volume').addEventListener('input', (e) => { settings.volume = Number(e.target.value); put(); play('step'); }); q('bgm').addEventListener('input', (e) => { settings.bgm = Number(e.target.value); put(); }); q('mute').addEventListener('change', (e) => { settings.mute = e.target.checked; put(); }); q('fast').addEventListener('change', (e) => { settings.fast = e.target.checked; V.V.speed = settings.fast ? 1.7 : 1; put(); });
    q('export').addEventListener('click', () => { io.value = exportText({ ...m, rec }); io.select(); }); q('import').addEventListener('click', () => { try { const { rec: r2, ...m2 } = importText(io.value); m = m2; if (r2?.counts) { rec = r2; lapStart = rec.playSec; } persist(); closeDialog('import'); resume(); } catch (err) { io.value = ''; io.placeholder = 'このゲームの書き出しではない'; } }); q('playlog').addEventListener('click', exportPlaylog);
    const reset = q('reset'); let armed = -1e9; reset.addEventListener('click', () => { if (performance.now() - armed > 3000) { armed = performance.now(); reset.textContent = 'もう一度押すと消える'; return; } wipe(); m = M.newMeta(Date.now() % 100000); rec = { ...rec, counts: {}, max: {}, laps: [], playSec: 0 }; lapStart = 0; persist(); closeDialog('reset'); resume(); });
  } });
}
const openB = () => openBook(m, rec, { onClose: () => {} });
// 続き：1便の途中ならそこから、始めてなら最初の便、それ以外は町
async function resume() { hideTitle(); if (m.run) await enterRun(); else if (!m.runs) await startRun(0, []); else await toTown(); }

document.addEventListener('click', (e) => {
  wake(); const el = e.target.closest('[data-act]'); if (!el || el.disabled) return; const a = el.dataset.act;
  if (a === 'help') { play('open'); openGlossary(); } else if (a === 'settings') { play('open'); openSettings(); } else if (a === 'book') { play('open'); openB(); }
  else if (a === 'go') { play('tape'); startRun(townPlace(), m.team); } else if (a === 'again') { play('tape'); startRun(res?.place ?? m.place, m.team); } else if (a === 'totown') { play('open'); toTown(); } else if (a === 'ending') ending();
  else if (a === 'quit') { if (el.dataset.armed || M.reached(m)) { delete el.dataset.armed; endRun(); } else { el.dataset.armed = 1; el.textContent = 'もう一度押す'; play('no'); setTimeout(() => { if (el.isConnected) { delete el.dataset.armed; el.textContent = '切り上げる'; } }, 2500); } }
});
document.addEventListener('keydown', (e) => {
  wake(); if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (dialogOpen()) return; if (bookOn()) { if (e.key === 'Escape') { closeBook(); play('back'); } return; }
  if (titleOn() && $('title').className === '') { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('title').querySelector('.bigtape')?.click(); } return; } const sc = document.body.dataset.screen; if (sc === 'run') { Run.key(e); return; }
  if (e.key === 'Enter' && e.target === document.body) { const b = sc === 'town' ? $('town').querySelector('[data-act=go]') : $('result').querySelector('.btn.main'); b?.click(); }
});
addEventListener('resize', () => { V.resize(); Run.relayout(); });

// ---- 確かめの場面 ----
const base = (o = {}) => ({ ...M.newMeta(7), ...o });
const know = (l, extra = {}) => Object.fromEntries([...l.map((k) => [k, 3]), ...Object.entries(extra)]);
const upto = (p) => IDS.filter((k) => CATS[k].place < p);
const midRun = (place, team, seed, box, cats, left = 3, trn = 14) => { let s = makeBoard({ place, seed, wild: M.wildOf(place), team, boxes: 5, limit: 60 }); for (const d of [1, 2, 3, 3, 0, 1]) s = turn(s, canStep(s, d) ? d : -1); const cs = [...s.cats]; const free = []; for (let y = 1; y < s.H - 1; y++) for (let x = 2; x < s.W - 2; x++) if (canPlace(s, x, y) && !(s.p[0] === x && s.p[1] === y)) free.push([x, y]); const at = box ?? free.sort((a, b) => Math.abs(a[0] - s.p[0] - 1) + Math.abs(a[1] - s.p[1]) - Math.abs(b[0] - s.p[0] - 1) - Math.abs(b[1] - s.p[1]))[1]; return { ...s, boxes: cats.length ? [{ id: 0, x: at[0], y: at[1], t: 3, cats, who: cats.map((k) => { const c = cs.find((q) => q.k === k); return { k, team: !!c?.team, home: c?.home ?? [s.W >> 1, s.H >> 1, 2] }; }) }] : [], nextBox: 1, cats: cs.filter((c) => !cats.includes(c.k)), left, used: 5 - left, turns: trn }; };
scene('start', '始まり', () => { m = base(); return () => drawTitle({ cont: false, onOpen: () => {} }); });
scene('first', '最初の便', () => { m = M.startRun(base(), 0, []); return enterRun; });
scene('second', '2便目', () => { m = M.startRun(base({ runs: 1, goal: 1, caught: know([], { masa: 2 }), seen: know(['masa']), opened: { first: true } }), 0, []); return enterRun; });
scene('play', '遊んでいる所', () => { m = base({ runs: 9, goal: 3, caught: know(upto(2), { yama: 1 }), seen: know(upto(3)), team: ['mane', 'mochi'], place: 2 }); m = { ...m, kind: 'free', run: { ...midRun(2, ['mane', 'mochi'], 5, null, ['daruma', 'mochi', 'koe'], 3), shipped: [{ cats: ['kana'], w: 250, id: 9, x: 0, y: 0 }] } }; return enterRun; });
scene('reach', '閉めると、とどく所', () => { m = base({ runs: 9, goal: 3, caught: know(upto(2), { yama: 1 }), seen: know(upto(3)), team: ['mane', 'mochi'], place: 2 }); m = { ...m, kind: 'free', run: midRun(2, ['mane', 'mochi'], 5, null, ['daruma', 'mochi', 'koe', 'mane', 'kana'], 3) }; return enterRun; });
scene('deal', 'とどいた', () => { m = base({ runs: 9, goal: 3, caught: know(upto(2), { yama: 1 }), seen: know(upto(3)), team: ['mane', 'mochi'], place: 2 }); m = { ...m, kind: 'free', run: midRun(2, ['mane', 'mochi'], 5, null, ['daruma', 'mochi', 'koe', 'mane', 'kana'], 3) }; return async () => { await enterRun(); Run.shut(); }; });
scene('guess', '言い当てる', () => { m = base({ runs: 3, goal: 1, caught: know(['masa']), seen: know(upto(1)), opened: { first: true, second: true } }); m = { ...m, kind: 'free', run: makeBoard({ place: 0, seed: 3, wild: M.wildOf(0), team: [], boxes: 6, limit: 60 }) }; for (const d of [1, 2, 3, 3, 0, 1]) m = M.step(m, canStep(m.run, d) ? d : -1).m; return async () => { await enterRun(); Run.select(m.run.cats.find((c) => c.k === 'mane').id); document.querySelector('#run [data-act=guess]').click(); }; });
scene('learned', '見抜いた時', () => { m = base({ runs: 3, goal: 1, caught: know(['masa', 'mochi']), seen: know(upto(1)) }); m = { ...m, kind: 'free', run: midRun(0, [], 3, null, [], 4) }; return async () => { await enterRun(); document.querySelector('#run .learn').hidden = false; Run.ui.learnT = 0; const k = 'mane'; const el = document.querySelector('#run .learn'); el.innerHTML = `<div class="lcard"><span class="face" data-cat="${k}" data-pose="sit"></span><div class="st">見抜いた！</div><h2>${CATS[k].name}</h2><p>${CATS[k].habit}</p></div>`; (await import('./town.js')).fillFaces(el); }; });
for (const [i, n] of ['roji', 'furo', 'dokan', 'saka', 'niwa', 'yane'].entries()) scene(n, `場所 ${n}`, () => { const team = upto(i).slice(-Math.max(0, i)); m = base({ runs: 20, goal: Math.min(8, i + 1), caught: know(upto(i)), seen: know(upto(i + 1)), team, place: i }); m = { ...m, kind: 'free', run: midRun(i, team, 11, null, [], 5, 6) }; return async () => { await enterRun(); const s = m.run; const c = s.cats.find((q) => M.known(m, q.k)) ?? s.cats[0]; Run.select(c.id); }; });
scene('full', '9匹つめた箱', () => { const team = ['koe', 'futa', 'taishi', 'kei', 'kira', 'ikio']; m = base({ runs: 30, goal: 7, caught: know(IDS), seen: know(IDS), team, place: 2 }); m = { ...m, kind: 'free', run: midRun(2, team, 5, null, ['yama', 'daruma', 'koe', 'futa', 'taishi', 'kei', 'kira', 'ikio', 'kana'], 1, 41) }; return enterRun; });
scene('town', '行き先えらび（始めの方）', () => { m = base({ runs: 5, goal: 2, caught: know(upto(1), { bibi: 1 }), seen: know(upto(1), { bibi: 1, guru: 1 }), team: ['mane'], best: { 0: { w: 1360, cats: ['masa', 'mane', 'ama'] } }, place: 1 }); return toTown; });
scene('townall', '行き先えらび（終わりの方）', () => { m = base({ runs: 35, goal: 7, caught: know(IDS), seen: know(IDS), team: ['koe', 'futa', 'taishi', 'kei', 'kira', 'ikio'], best: Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [i, { w: 1360 * 9 ** i / (i + 1) | 0, cats: IDS.slice(0, 3 + i) }])), place: 2 }); return toTown; });
const showRes = (o, b, up = {}) => { m = base({ runs: 6, goal: 2, caught: know(upto(1)), seen: know(upto(2)), place: 1, ...o }); return async () => { res = { place: m.place, best: b, total: 0, shipped: [{ cats: ['bibi'], w: 150 }, b].filter(Boolean), up: false, got: [], rec: true, was: 0, goal: null, ask: 2400, end: false, ...up }; show('result'); await drawResult(m, res, { instant: true }); }; };
scene('good', 'とどいた', () => showRes({ goal: 3 }, { cats: ['bibi', 'guru', 'mane', 'ama'], w: 540 * 8 }, { up: true, got: M.GOALS.slice(2, 3) }));
scene('bad', 'まだとどかない', () => showRes({ fails: 3 }, { cats: ['masa', 'mochi'], w: 400 }));
scene('zero', '1匹も入らなかった', () => showRes({}, null));
scene('ending', '終わり', () => { m = base({ runs: 31, goal: 8, caught: know(IDS), seen: know(IDS), endRun: 31 }); rec = { counts: { cat: 210, run: 31 }, max: { w: 416000, n: 8 }, playSec: 3900, laps: [] }; return ending; });
scene('book', '猫の帖', () => { m = base({ runs: 12, goal: 3, caught: know(upto(2), { yama: 1 }), seen: know(upto(3)) }); rec = { counts: { cat: 41, run: 12, box: 20 }, max: { w: 7200, n: 4 }, playSec: 1500, laps: [] }; return async () => { await toTown(); openB(); }; });
scene('help', '遊び方', () => { m = base({ runs: 2, goal: 1, caught: know(['masa']) }); return async () => { await toTown(); openGlossary(); }; });
scene('settings', '設定', () => { m = base({ runs: 2, goal: 1, caught: know(['masa']) }); return async () => { await toTown(); openSettings(); }; });

// ---- 始める ----
let after = null; if (TEST && SCENES[SCENE]) { after = SCENES[SCENE].setup() ?? null; $('title').hidden = SCENE !== 'start'; }
if (!after) drawTitle({ cont: m.runs > 0, info: rec.max.w ? mofu(rec.max.w) : '', onOpen: () => { pending = true; if (booted) go(); } });
let booted = false, pending = false; const go = async () => { pending = false; if (m.run) await enterRun(); else if (!m.runs) await startRun(0, []); else await toTown(); };
await V.init($('stage'), { low: Math.min(innerWidth, innerHeight) < 500 }); booted = true;
if (after) await after(); else if (pending) go(); else if (m.run) { await V.need(m.run.cats.map((c) => c.k), m.run.place); V.setStage(m.run, (k) => M.known(m, k)); }
if (!TEST) startPlaylog();
window.__scenes = Object.entries(SCENES).map(([name, v]) => ({ name, note: v.note }));
window.__g = { get m() { return m; }, set m(v) { m = v; }, V, Run, M, foresee };
let saveIn = 5000, warm = 0, slow = 0, seen = 0;
loop((dt) => {
  if (document.hidden) return; const sc = document.body.dataset.screen; if (sc !== 'title') rec.playSec += dt / 1000; Run.tick(dt / 1000); if (!$('run').hidden || titleOn()) { V.update(dt); V.draw(); seen++; if (seen > 90 && dt < 400) { slow = slow * 0.97 + dt * 0.03; if (slow > 30 && V.lighter()) { slow = 0; seen = 0; } } }
  if (warm < 2) { warm++; if (warm === 2) window.__ready = true; } saveIn -= dt; if (saveIn <= 0) { saveIn = 5000; if (!TEST) saveRecords(rec); }
});
