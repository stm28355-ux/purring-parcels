// 操作を送りながら何枚も撮る：node tools/seq.mjs <出力の頭> <幅x高さ> <道?印> '<JSON [[式, 待つms, 撮るか], ...]>'
// 式の代わりに { click: [x,y] } や { key: 'ArrowUp' } も書ける
import { launch, attach, sleep } from './cdp.mjs'; import { serve } from './serve.mjs'; import { writeFileSync, readFileSync } from 'node:fs'; import { tmpdir } from 'node:os';
const [, , out, size, url, script] = process.argv; const [W, H] = size.split('x').map(Number); const port = 5700 + Math.floor(Math.random() * 200); const list = JSON.parse(script.startsWith('[') ? script : readFileSync(script, 'utf8'));
const s = await serve(port); const c = await launch({ headless: true, port: port + 4000, userDataDir: `${tmpdir()}/ps${Date.now()}` });
try {
  const { targetId } = await c.send('Target.createTarget', { url: 'about:blank' }); const p = await attach(c, targetId); await p.send('Runtime.enable'); c.on((m) => { if (m.method === 'Runtime.exceptionThrown') console.log('× ', m.params.exceptionDetails.exception?.description?.slice(0, 600)); if (m.method === 'Runtime.consoleAPICalled') console.log(m.params.type, m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 600)); });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 900 && H < 900 }); await p.send('Page.navigate', { url: `http://localhost:${port}/${url}` }); for (let i = 0; i < 300 && !(await p.evaluate('window.__ready===true').catch(() => 0)); i++) await sleep(80); let n = 0;
  for (const [e, wait = 100, shot = true] of list) {
    if (typeof e === 'string' && e) { const r = await p.evaluate(e); if (r !== undefined && r !== null) console.log(n, JSON.stringify(r)); }
    if (e?.click) { const [x, y] = typeof e.click === 'string' ? await p.evaluate(e.click) : e.click; await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await p.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await p.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); }
    if (e?.move) { const [x, y] = typeof e.move === 'string' ? await p.evaluate(e.move) : e.move; await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); }
    if (e?.key) { await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: e.key, code: e.key }); await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: e.key, code: e.key }); }
    await sleep(wait); if (shot) { const { data } = await p.send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${out}${String(n).padStart(2, '0')}.png`, Buffer.from(data, 'base64')); n++; }
  }
} finally { await c.close(); s.close(); process.exit(0); }
