// 押して通す確かめ（手順13）。本物のブラウザ（画面なし）で、始める道・閉じる道を押して通し、エラーがないかを見る。
// 題名 → 最初の便 → はかり → 町 → 帖・遊び方・設定 → 連れ猫 → 終わり → 消す、を本物の押し方で通す。
// node tools/check.mjs（合わない所があれば終わりの番号が 1）
import { launch, attach, sleep } from './cdp.mjs';
import { serve } from './serve.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const P2 = process.argv.includes('2') ? 4 : 0;

const server = await serve(5392 + P2);
const conn = await launch({ headless: true, port: 9392 + P2, userDataDir: join(tmpdir(), `pc-${P2}-${Date.now()}`) });
const errors = [];
const bad = [];
const ok = (name, v) => { console.log(`${v ? '○' : '×'} ${name}`); if (!v) bad.push(name); };
try {
  const { targetId } = await conn.send('Target.createTarget', { url: 'about:blank' });
  const p = await attach(conn, targetId);
  await p.send('Runtime.enable');
  conn.on((m) => {
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value).join(' '));
  });
  const open = async (q) => {
    await p.send('Page.navigate', { url: `http://localhost:${5392 + P2}/${q}` });
    await sleep(100);
    for (let i = 0; i < 50 && !(await p.evaluate('window.__ready === true').catch(() => false)); i++) await sleep(100);
  };
  // 見えていない物・押せない物は、人には押せない。e.click() は隠れたボタンも押せてしまい、確かめが素通りする（Cuckoo Cipher 1.0.0）
  const click = (sel) => p.evaluate(`(() => { const e = document.querySelector('${sel}'); if (!e) throw new Error('押す物がない：${sel.replaceAll("'", '')}'); const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden' || e.disabled) throw new Error('見えていない・押せない物を押そうとした：${sel.replaceAll("'", '')}'); e.click(); })()`, { gesture: true });
  const has = (sel) => p.evaluate(`!!document.querySelector('${sel}')`);

  const key = async (k, wait = 60) => { await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k === ' ' ? 'Space' : k }); await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k }); await sleep(wait); };
  const at = async (expr) => { const [x, y] = await p.evaluate(expr); for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await p.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }); await sleep(120); };
  const until = async (expr, ms = 9000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(expr).catch(() => false)) return true; await sleep(60); } return false; };
  const scr = () => p.evaluate('document.body.dataset.screen'); const run = (e) => p.evaluate('__g.m.run?.' + e); const idle = () => until('!__g.V.busy()');
  const PART = process.argv.find((a) => /^[12]$/.test(a)); // 1＝始まりから町まで、2＝連れ猫から終わりまで（なければ全部）
  if (PART !== '2') {
  // 1. 題名のテープを押す → 最初の便 → 猫が次に来るマスへ箱 → 2匹入れて、はかりへ
  await open('?test'); ok('題名から始まる', (await scr()) === 'title'); await click('.bigtape'); ok('最初の便が開く', await until('document.body.dataset.screen === "run" && document.getElementById("title").hidden'));
  await key('ArrowLeft'); await idle(); ok('矢印で1歩', (await run('turns')) === 1); ok('猫も1歩', await p.evaluate('__g.m.run.cats[0].m === 1'));
  await at('__g.V.screen(4, 2, 0)'); ok('マスを押すと箱が決まる', await p.evaluate('JSON.stringify(__g.Run.ui.ghost) === "[4,2]"')); await at('__g.V.screen(4, 2, 0)'); ok('もう一度押すと取り消し', await p.evaluate('__g.Run.ui.ghost === null')); await at('__g.V.screen(4, 2, 0)'); await key('Escape'); ok('Esc でも取り消し', await p.evaluate('__g.Run.ui.ghost === null'));
  const c0 = await p.evaluate('__g.m.run.cats[0].id'); await at('(() => { const c = __g.m.run.cats[0], q = __g.V.screen(c.x, c.y, 0.42); return q; })()'); ok('猫を押すと荷札', await p.evaluate('__g.Run.ui.sel !== null && !document.querySelector("#run .slip").hidden')); await click('#run .slip .x'); ok('荷札を閉じる', await p.evaluate('document.querySelector("#run .slip").hidden'));
  await at('__g.V.screen(4, 2, 0)'); await key('ArrowLeft'); await idle(); ok('猫が箱に入った', (await run('boxes.length')) === 1 && (await run('boxes[0].cats.length')) === 1); await at('__g.V.screen(0, 5, 0)'); ok('箱が開いている間は置けない', await p.evaluate('__g.Run.ui.ghost === null'));
  for (let i = 0; i < 4 && (await scr()) === 'run' && !(await run('over')); i++) { await key(' '); await idle(); } ok('2匹で終わり、はかりへ', await until('document.body.dataset.screen === "result" && !!document.querySelector("#result .btn.main")')); ok('400もふ・見抜いた', await p.evaluate('__g.m.goal === 1 && __g.M.known(__g.m, "masa")'));
  // 2. もう1便 → 途中で読み込み直すと続きから → 切り上げは2回押し
  await click('#result .btn.main'); ok('次の便へ', await until('document.body.dataset.screen === "run"')); await key('ArrowRight'); await idle(); const t1 = await run('turns'); await open('?test'); ok('題名に「つづき」', await p.evaluate('document.querySelector(".seal").textContent.includes("つづき")')); await key('Enter'); ok('読み込み直すと続きから', (await until('document.body.dataset.screen === "run" && document.getElementById("title").hidden')) && (await run('turns')) === t1);
  await until('__g.m.run.turns < 1', 50); for (let i = 0; i < 12 && (i < 3 || !(await p.evaluate('__g.m.run.cats.some((q) => __g.M.canGuess(__g.m, q))'))); i++) { await key(['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown'][i % 4]); await idle(); } await p.evaluate('(() => { const c = __g.m.run.cats.find((q) => __g.M.canGuess(__g.m, q)); __g.Run.select(c.id); })()'); const left0 = await run('left'), k0 = await p.evaluate('__g.m.run.cats.find((c) => c.id === __g.Run.ui.sel).k'); await click('#run [data-act=guess]'); ok('言い当てる札に3つ出る', (await p.evaluate('document.querySelectorAll("#run .mid .gs .btn").length')) === 3); await key('Escape'); ok('Esc で札が閉じる', await p.evaluate('document.querySelector("#run .mid").hidden')); await click('#run [data-act=guess]'); await click(`#run [data-act="say:${k0}"]`); ok('当てると見抜けて、箱が1つふえる', (await run('left')) === left0 + 1 && (await p.evaluate(`__g.M.known(__g.m, "${k0}")`))); await sleep(500);
  await click('[data-act=quit]'); ok('切り上げは1回では効かない', (await scr()) === 'run'); await click('[data-act=quit]'); ok('2回で、はかりへ', await until('document.body.dataset.screen === "result" && !!document.querySelector("#result .btn")')); await click('#result [data-act=totown]'); ok('町へ', await until('document.body.dataset.screen === "town" && !!document.querySelector("#town .go")'));
  // 3. 町：閉じた箱は押しても変わらない・帖・遊び方・設定の閉じる道
  await click('#town .lot.shut'); ok('閉じた箱は選べない', await p.evaluate('document.querySelector("#town .lot.sel .pname").textContent === "うらろじ"')); await click('#town [data-act=book]'); ok('猫の帖が開く', await p.evaluate('!document.getElementById("book").hidden')); await key('Escape'); ok('Esc で帖を閉じる', await p.evaluate('document.getElementById("book").hidden')); await click('#town [data-act=book]'); await click('#book [data-act="see:mochi"]'); await click('#book [data-act=closebook]'); ok('とじるで帖を閉じる', await p.evaluate('document.getElementById("book").hidden'));
  await click('#town [data-act=help]'); ok('遊び方が開く', await has('.dlg')); await p.evaluate('document.querySelector(".dlg-back").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))'); ok('窓の外で閉じる', !(await has('.dlg'))); await click('#town [data-act=help]'); await click('.dlg [data-act=close]'); ok('×で閉じる', !(await has('.dlg'))); await click('#town [data-act=settings]'); await key('Escape'); ok('Esc で閉じる', !(await has('.dlg')));
  }
  if (PART !== '1') {
  // 4. 連れ猫：付ける・はずす・連れて出発
  await open('?test=town'); await until('!!document.querySelector("#town .go")'); await click('#town [data-act="drop:mane"]'); ok('連れ猫をはずす', await p.evaluate('__g.m.team.length === 0')); await click('#town [data-act="take:ama"]'); ok('連れ猫を付ける', await p.evaluate('__g.m.team[0] === "ama"')); await click('#town [data-act="take:mochi"]'); await click('#town [data-act="take:mane"]'); ok('枠より多くは付かない', await p.evaluate('__g.m.team.length === __g.M.slots(__g.m) && !__g.m.team.includes("mane")')); await click('#town .go'); ok('連れて出発', (await until('document.body.dataset.screen === "run"')) && (await run('cats.some((c) => c.team && c.k === "ama")')));
  ok('連れ猫は行き先が見える', await p.evaluate('(() => { const b = document.querySelector("#run .pad .d0"); b.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" })); return __g.Run.ui.preview === 0; })()'));
  // 閉める → 猫が帰ってくる → とどいた札 → もっと詰める → 届けて帰る
  await open('?test=reach'); await until('!!document.querySelector("#run .wt button")'); const cn = await run('cats.length'), bn = await run('boxes[0].cats.length'); await click('#run .wt [data-act=shut]'); ok('とどいた札が出る', await until('!!document.querySelector("#run .deal")')); ok('出した猫が町へ帰ってくる', (await run('cats.length')) === cn + bn); await click('#run .deal [data-act=unask]'); ok('もっと詰めるで続く', (await scr()) === 'run' && (await p.evaluate('document.querySelector("#run .mid").hidden'))); await click('[data-act=quit]'); ok('とどいた後は1回で届けて帰れる', await until('document.body.dataset.screen === "result"'));
  // 動いている間に押したマスと矢印を、順に覚える。出発の2回押しは1便だけ
  await open('?test=roji'); await until('!!document.querySelector("#run .pad")'); await p.evaluate('__g.Run.select(null)'); const t0 = await run('turns'); await key('ArrowUp', 10); const free = await p.evaluate('(() => { const s = __g.m.run; for (let y = 1; y < s.H; y++) for (let x = 2; x < s.W - 2; x++) if (s.cells[y][x] !== "#" && Math.abs(x - s.p[0]) + Math.abs(y - s.p[1]) > 2 && !s.cats.some((c) => Math.abs(c.x - x) + Math.abs(c.y - y) < 2)) return [x, y]; })()'); await at(`__g.V.screen(${free[0]}, ${free[1]}, 0)`); await idle(); await sleep(80); ok('動いている間に押したマスを覚える', JSON.stringify(await p.evaluate('__g.Run.ui.ghost')) === JSON.stringify(free) && (await run('turns')) === t0 + 1);
  await open('?test=town'); await until('!!document.querySelector("#town .go")'); const r0 = await p.evaluate('__g.m.runs'); await p.evaluate('(() => { const b = document.querySelector("#town .go"); b.click(); b.click(); })()'); await until('document.body.dataset.screen === "run"'); ok('出発を2回押しても1便', (await p.evaluate('__g.m.runs')) === r0 + 1);
  // 5. 終わり・消す
  await open('?test=ending'); ok('終わりの絵', await until('!!document.querySelector(".fin img")')); await click('.fin .btn'); ok('終わりの後も続く', await until('document.body.dataset.screen === "town"')); await click('#town [data-act=settings]'); await click('[data-act=reset]'); ok('消すボタンは1回では効かない', await p.evaluate('__g.m.runs > 0')); await click('[data-act=reset]'); ok('2回目で消えて、最初の便', await until('__g.m.goal === 0 && document.body.dataset.screen === "run"')); }
  ok(`エラー 0（${errors.length}）`, !errors.length);
  if (errors.length) console.log(errors.join('\n'));
} finally { await conn.close(); server.close(); }
process.exitCode = bad.length ? 1 : 0;
