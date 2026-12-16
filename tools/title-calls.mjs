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
    last = t; pn = n; (window.__rfa ||= []).push(t); requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await page.goto('http://127.0.0.1:' + port + '/?show=ep1' + (qs ? '&' + qs : '')); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  await page.evaluate(() => { window.__calls = []; let depth = 0; const B = window.__b36; const seen = new Set();
    const wrap = (obj, tag) => { if (!obj || seen.has(obj)) return; seen.add(obj); let p = Object.getPrototypeOf(obj); const names = new Set(Object.getOwnPropertyNames(obj).filter(n => typeof obj[n] === 'function'));
      while (p && p !== Object.prototype) { for (const n of Object.getOwnPropertyNames(p)) { if (n === 'constructor') continue; const d = Object.getOwnPropertyDescriptor(p, n); if (d && typeof d.value === 'function') names.add(n); } p = Object.getPrototypeOf(p); }
      for (const n of names) { const f = obj[n]; if (typeof f !== 'function') continue; obj[n] = function (...a) { const t0 = performance.now(); depth++; try { return f.apply(this, a); } finally { depth--; const dt = performance.now() - t0; if (dt > 1) window.__calls.push([Math.round(t0), Math.round(dt), depth, tag + '.' + n]); } }; } };
    window.__castB = window.__castB || []; const v = B.view, g = B.game; wrap(v, 'view'); wrap(v.castFig, 'cast'); wrap(v.castFig && v.castFig.dio, 'dio'); wrap(g, 'game'); wrap(g && g.ui, 'ui'); wrap(g && g.audio, 'audio'); wrap(v.renderer, 'gl');
    if (window.PerformanceObserver) { window.__lt = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] }); } catch {} } });
  const tReady = await page.evaluate(() => performance.now()); await sleep(9000);
  const fl = await page.evaluate(() => window.__fl), calls = await page.evaluate(() => window.__calls), rf = await page.evaluate(() => window.__rfa || []);
  const marks = await page.evaluate(() => (window.__marks || []).concat((window.__warmT || []).map(w => [w[0], 'wT:' + w[2] + ':' + w[1]])));
  console.log('TCALLS ' + site + ' ' + SIZE + ' run ' + run + ' MARKS ' + marks.map(m => (m[0] - Math.round(tReady)) + ':' + m.slice(1).join('=')).join(' ').slice(0, 900));
  for (const [a0, b0] of [[0, 1500], [1500, 3000], [3000, 4500], [4500, 6000], [6500, 8500]]) { const a = tReady + a0, b = tReady + b0;
    const n = rf.filter(t => t > a && t <= b).length; const top = {}, all = {};
    for (const c of calls) { if (c[0] < a || c[0] > b) continue; if (c[2] === 0) top[c[3]] = (top[c[3]] || 0) + c[1]; all[c[3]] = (all[c[3]] || 0) + c[1]; }
    const fmt = o => Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, 18).map(([k, v]) => k + ' ' + v).join(' ; ');
    console.log('  WIN ' + a0 / 1000 + '-' + b0 / 1000 + 's frames ' + n + ' | long ' + fl.filter(x => x[0] > a && x[0] <= b && x[1] > 50).length + ' | TOP ' + fmt(top)); console.log('      ALL ' + fmt(all)); }
  await page.close(); srv.close();
}
await browser.close(); process.exit(0);
