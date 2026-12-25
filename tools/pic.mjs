// 1枚の写真：node tools/pic.mjs <出力.png> <幅x高さ> <道?印> [式] [待つms]
import { launch, attach, sleep } from './cdp.mjs'; import { serve } from './serve.mjs'; import { writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os';
const [, , out, size = '1366x657', url = 'index.html', expr = '', wait = '200'] = process.argv; const [W, H] = size.split('x').map(Number); const port = 5400 + Math.floor(Math.random() * 200);
const s = await serve(port); const c = await launch({ headless: true, port: port + 4000, userDataDir: `${tmpdir()}/pp${Date.now()}` });
try {
  const { targetId } = await c.send('Target.createTarget', { url: 'about:blank' }); const p = await attach(c, targetId); await p.send('Runtime.enable');
  c.on((m) => { if (m.method === 'Runtime.exceptionThrown') console.log('× ', m.params.exceptionDetails.exception?.description?.slice(0, 600)); if (m.method === 'Runtime.consoleAPICalled') console.log(m.params.type, m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 900)); });
  await p.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 900 && H < 900 });
  await p.send('Page.navigate', { url: `http://localhost:${port}/${url}` }); for (let i = 0; i < 300 && !(await p.evaluate('window.__ready===true').catch(() => 0)); i++) await sleep(80);
  if (expr) { const r = await p.evaluate(expr); if (r !== undefined) console.log(JSON.stringify(r)); } await sleep(Number(wait));
  const { data } = await p.send('Page.captureScreenshot', { format: 'png' }); writeFileSync(out, Buffer.from(data, 'base64')); console.log(out);
} finally { await c.close(); s.close(); process.exit(0); }
