// round K: who makes the long frames at the title and the show's start (software GL): every method of the view, its cast, the game, its ui and audio is
// timed (calls over 12 ms kept, nested ones too), and each long page frame lists the calls that ran inside it. node tools/spike-probe.mjs site[,site2] [WxH] [runs]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITES = 'site', SIZE = '1366x768', RUNS = '1'] = process.argv.slice(2); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function serve(dir) { const S = path.resolve(dir.split('?')[0]); const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(S, u === '/' ? 'index.html' : u); if (!f.startsWith(S) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ srv, port: srv.address().port }))); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
for (let run = 0; run < +RUNS; run++) for (const site of SITES.split(',')) {
  const { srv, port } = await serve(site); const qs = site.split('?')[1] || '';
  const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await page.addInitScript(() => { window.__fl = []; let last = 0, pn = -1; const f = t => { const v = window.__b36 && window.__b36.view; const n = v && v.renderer && v.renderer.info.programs ? v.renderer.info.programs.length : -1;
    if (last) { const dt = t - last; if (dt > 50 || (n !== pn && pn >= 0)) window.__fl.push([Math.round(t), Math.round(dt), n - pn, window.__b36 ? window.__b36.state : '-', n > pn && pn >= 0 ? v.renderer.info.programs.slice(pn).map(p => (p.name || '') + ':' + String(p.cacheKey || '').slice(0, 40)).join('|').slice(0, 300) : '']); }
    last = t; pn = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await page.goto('http://127.0.0.1:' + port + '/?show=ep1' + (qs ? '&' + qs : '')); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  await page.evaluate(() => { window.__calls = []; let depth = 0; const B = window.__b36; const seen = new Set();
    const wrap = (obj, tag) => { if (!obj || seen.has(obj)) return; seen.add(obj); let p = Object.getPrototypeOf(obj); const names = new Set(Object.getOwnPropertyNames(obj).filter(n => typeof obj[n] === 'function'));
      while (p && p !== Object.prototype) { for (const n of Object.getOwnPropertyNames(p)) { if (n === 'constructor') continue; const d = Object.getOwnPropertyDescriptor(p, n); if (d && typeof d.value === 'function') names.add(n); } p = Object.getPrototypeOf(p); }
      for (const n of names) { const f = obj[n]; if (typeof f !== 'function') continue; obj[n] = function (...a) { const t0 = performance.now(); depth++; try { return f.apply(this, a); } finally { depth--; const dt = performance.now() - t0; if (dt > 12) window.__calls.push([Math.round(t0), Math.round(dt), depth, tag + '.' + n]); } }; } };
    window.__castB = window.__castB || []; const v = B.view, g = B.game; wrap(v, 'view'); wrap(v.castFig, 'cast'); wrap(v.castFig && v.castFig.dio, 'dio'); wrap(g, 'game'); wrap(g && g.ui, 'ui'); wrap(g && g.audio, 'audio'); wrap(v.renderer, 'gl');
    if (window.PerformanceObserver) { window.__lt = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] }); } catch {} } });
  const tReady = await page.evaluate(() => performance.now()); await sleep(14000);
  const tSp = await page.evaluate(() => performance.now()); await page.keyboard.press('Space'); await sleep(12000);
  const tAir = await page.evaluate(() => { window.__b36.game.bot = true; window.__b36.game.skipRehearsal(); return performance.now(); }); await sleep(8000);
  const fl = await page.evaluate(() => window.__fl); const progs = await page.evaluate(() => window.__b36.view.renderer.info.programs.length);
  const seg = (a, b) => fl.filter(x => x[0] >= a && x[0] < b);
  const sum = (a, b, tag) => { const s = seg(a, b); const long = s.filter(x => x[1] > 50); return tag + ': max ' + Math.max(0, ...s.map(x => x[1])) + ' ms, >50 ms ' + long.length + ', >100 ms ' + s.filter(x => x[1] > 100).length + ', +progs ' + s.reduce((k, x) => k + Math.max(0, x[2]), 0); };
  console.log('START ' + site + ' ' + SIZE + ' run ' + run + ' | ' + sum(tReady + 3000, tSp, 'title(3s+)') + ' | ' + sum(tSp, tSp + 3000, 'space+3s') + ' | ' + sum(tSp + 3000, tAir, 'rehearsal') + ' | ' + sum(tAir, tAir + 8000, 'air') + ' | programs ' + progs + ' errs ' + errs.length);
  const calls = await page.evaluate(() => window.__calls), lts = await page.evaluate(() => window.__lt || []);
  const marks = await page.evaluate(() => (window.__marks || []).concat((window.__castB || []).filter(x => x[2] > 0).map(x => [x[0], 'castB', x.slice(1).join('/')])));
  console.log('  MARKS ' + marks.map(m => (m[0] - Math.round(tReady)) + ':' + m.slice(1).join('=')).join(' '));
  for (const x of fl.filter(x => x[0] >= tReady && (x[1] > 80 || x[2] > 0))) { const a = x[0] - x[1]; const inside = calls.filter(c => c[0] + c[1] >= a - 2 && c[0] <= x[0]).sort((p, q) => q[1] - p[1]).slice(0, 6).map(c => c[3] + ':' + c[1] + (c[2] > 0 ? '^' + c[2] : '')).join(' ');
    const lt = lts.filter(l => l[0] + l[1] >= a - 2 && l[0] <= x[0]).map(l => l[1]).join(',');
    console.log('   ', Math.round(x[0] - tReady), x[1], '+' + x[2], x[3], x[4], '| lt', lt, '|', inside); }
  await page.close(); srv.close();
}
await browser.close(); process.exit(0);
