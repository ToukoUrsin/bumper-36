// boot timing on software GL (run through drun): N cold loads; for each, the view's boot marks (__sceneT), main's (__boot),
// long tasks up to the title, and the time from Space on the title to the first played frame.
// node tools/bootprobe.mjs [site=site] [n=3] [WxH=1366x768] [query]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITED = 'site', N = '3', SIZE = '1366x768', Q = ''] = process.argv.slice(2); const SITE = path.resolve(SITED); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const PORT = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const errs = [], cons = []; const rows = [];
for (let i = 0; i < +N; i++) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H } }); const page = await ctx.newPage();
  page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') cons.push(m.text()); });
  await page.addInitScript(() => { window.__lt = []; window.__castB = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch {} });
  const prof = process.env.PROF && i === 0 ? await ctx.newCDPSession(page) : null;
  if (prof) { await prof.send('Profiler.enable'); await prof.send('Profiler.setSamplingInterval', { interval: 500 }); await prof.send('Profiler.start'); }
  const t0 = Date.now();
  await page.goto('http://127.0.0.1:' + PORT + '/?' + Q, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  const wall = Date.now() - t0;
  const top = async (label) => { const { profile: P } = await prof.send('Profiler.stop'); const self = new Map(), byId = new Map(P.nodes.map(n => [n.id, n]));
    const dts = P.timeDeltas; const cnt = new Map(); P.samples.forEach((s, k) => cnt.set(s, (cnt.get(s) || 0) + (dts[k] || 0)));
    // self time per function, and inclusive time per function (each sample charged once to every distinct frame on its stack)
    const parent = new Map(); for (const n of P.nodes) for (const c of n.children || []) parent.set(c, n.id);
    const incl = new Map();
    for (const [id, us] of cnt) { const n = byId.get(id); const f = n.callFrame; const k = (f.functionName || '(anon)') + ' ' + (f.url.split('/').pop() || '') + ':' + (f.lineNumber + 1); self.set(k, (self.get(k) || 0) + us);
      const seen = new Set(); let c = id; while (c != null) { const m = byId.get(c).callFrame; const kk = (m.functionName || '(anon)') + ' ' + (m.url.split('/').pop() || '') + ':' + (m.lineNumber + 1); if (!seen.has(kk)) { seen.add(kk); incl.set(kk, (incl.get(kk) || 0) + us); } c = parent.get(c); } }
    const fmt = m => [...m].sort((a, b) => b[1] - a[1]).slice(0, 45).map(([k, us]) => Math.round(us / 1000) + 'ms ' + k).join('\n');
    console.log('PROFILE ' + label + ' SELF\n' + fmt(self) + '\nPROFILE ' + label + ' INCL\n' + fmt(incl)); };
  if (prof) await top('boot');
  const r = await page.evaluate(() => ({ boot: window.__boot, scene: window.__sceneT, nav: performance.getEntriesByType('navigation')[0]?.loadEventEnd | 0, lt: window.__lt.slice() }));
  // Space on the title: time to state 'play' and to the next 3 drawn frames
  await page.waitForTimeout(+(process.env.SPW || 1500));   // (SPW: ms on the title before Space)
  if (prof) await prof.send('Profiler.start');
  await page.evaluate(() => { window.__spT = performance.now(); }); await page.keyboard.press('Space');
  const sp = await page.evaluate(() => new Promise(res => { const t = window.__spT;
    let n = 0; const f = () => { const st = window.__b36?.state; if (st === 'play' && ++n >= 3) res({ ms: Math.round(performance.now() - t), st }); else if (performance.now() - t > 30000) res({ ms: -1, st }); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  if (prof) { await page.waitForTimeout(1500); await top('space'); }
  console.log('SZ', JSON.stringify(await page.evaluate(() => ({ sz: window.__sz, spT: window.__spT, crop: window.__crop, wq: window.__b36?.view?.warmQ?.length, castB: window.__castB, warmT: window.__warmT, warmDone: window.__sceneT?.warmDone }))));
  const lt2 = await page.evaluate(() => window.__lt.slice());
  rows.push({ wall, ...r, space: sp, ltAfter: lt2.filter(x => x[0] > r.boot.frame2).slice(0, 12) });
  console.log('RUN', i, JSON.stringify(rows.at(-1)));
  await ctx.close();
}
const med = a => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
console.log('SUMMARY', JSON.stringify({ wall: med(rows.map(r => r.wall)), frame2: med(rows.map(r => Math.round(r.boot.frame2))), view: med(rows.map(r => Math.round(r.boot.view - r.boot.fonts))), space: med(rows.map(r => r.space.ms)) }));
console.log('ERRS', JSON.stringify(errs), 'CONSOLE', JSON.stringify(cons));
await browser.close(); srv.close();
