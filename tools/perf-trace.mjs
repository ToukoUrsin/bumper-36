// round G: where the time goes during a set piece on SwiftShader: a Chrome trace (all processes) over SECS s of plain play, the cow, the storm and the
// fire-truck multiball, summed per thread (busy ms of its top-level tasks) and, on the busiest threads, by event name (nested events count in each)
// node tools/perf-trace.mjs site[?query] [WxH] [secs]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [ITEM = 'site', SIZE = '1366x768', SECS = '5'] = process.argv.slice(2); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const [sited, qs = ''] = ITEM.split('?'); const SITE = path.resolve(sited); fs.mkdirSync('test-out/perf-trace', { recursive: true });
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto('http://127.0.0.1:' + port + '/?show=ep1' + (qs ? '&' + qs : '')); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(5000);
await page.keyboard.press('Space'); await sleep(500); await page.evaluate(() => { const g = window.__b36.game; g.bot = true; g.ballsTotal = 99; g.skipRehearsal(); });
await page.waitForFunction(() => document.documentElement.classList.contains('quiet'), null, { timeout: 40000 }).catch(() => {}); await sleep(3000);
const out = {};
for (const [ph, toy, lab] of [['plain'], ['cow', 'cow', 'COWBELL'], ['storm', 'storm', 'THUNDER'], ['fire', 'fire', 'SIREN']]) {
  const tf = 'test-out/perf-trace/' + ph + '.json';
  await browser.startTracing(page, { path: tf, categories: ['toplevel', 'devtools.timeline', 'blink', 'cc', 'gpu', 'viz', 'v8'] });
  const fr = await page.evaluate(([secs, toy, lab]) => new Promise(r => { const g = window.__b36.game; let n = 0, t0 = 0; const f = t => { if (!t0) { t0 = t; if (toy) g.comeTrue(toy, lab); } n++; if (t - t0 < secs * 1000) requestAnimationFrame(f); else r({ fps: +(1000 * n / (t - t0)).toFixed(1), draws: window.__b36.view.draws }); }; requestAnimationFrame(f); }), [+SECS, toy || null, lab || null]);
  await browser.stopTracing();
  const T = JSON.parse(fs.readFileSync(tf, 'utf8')); const ev = T.traceEvents || T; const names = new Map(); for (const e of ev) if (e.ph === 'M' && e.name === 'thread_name') names.set(e.pid + ':' + e.tid, e.args.name);
  const busy = {}, byName = {};
  for (const e of ev) { if (e.ph !== 'X' || !e.dur) continue; const th = (names.get(e.pid + ':' + e.tid) || 'tid' + e.tid) + '#' + e.pid;
    if (/RunTask|ThreadPool_RunTask|ThreadControllerImpl::RunTask/.test(e.name)) busy[th] = (busy[th] || 0) + e.dur / 1000;
    const k = th + ' | ' + e.name; byName[k] = (byName[k] || 0) + e.dur / 1000; }
  const top = Object.entries(busy).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => [k, Math.round(v)]);
  const hot = new Set(top.slice(0, 4).map(x => x[0]));
  const names2 = Object.entries(byName).filter(([k]) => hot.has(k.split(' | ')[0])).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => [k, Math.round(v)]);
  out[ph] = { fps: fr.fps, busyMs: top, names: names2 };
  fs.unlinkSync(tf);
  console.log('TRACE ' + ph + ' ' + JSON.stringify(out[ph]));
}
await browser.close(); srv.close(); process.exit(0);
