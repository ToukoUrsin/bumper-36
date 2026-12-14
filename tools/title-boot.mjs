// round I (u20: "the title under SwiftShader drew 21-43 rAF frames a second with a 358 ms worst frame"): the title's first seconds as a judge sees them.
// Opens the page on software GL (SwiftShader), records every requestAnimationFrame interval from the first frame for SECS s, and reports per 2 s
// window the frames a second and the worst frame, the whole run's worst frames and long tasks, and the warm-up's own timings (window.__warmT).
// node tools/title-boot.mjs SITE[,SITE2...] [WxH=1366x768] [runs=2] [secs=20]   (sites alternate run by run)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITES = 'site', SIZE = '1366x768', RUNS = '2', SECS = '20', QS = ''] = process.argv.slice(2); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
function serve(dir) { const S = path.resolve(dir); const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(S, u === '/' ? 'index.html' : u); if (!f.startsWith(S) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ srv, port: srv.address().port }))); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sites = SITES.split(','); const out = [];
for (let run = 0; run < +RUNS; run++) for (const site of sites) {
  const { srv, port } = await serve(site);
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  if (/nowarm/.test(QS)) await page.addInitScript(() => { window.__noWarm = true; });
  await page.addInitScript(() => { const iv = []; window.__iv = iv; let last = 0; const f = t => { if (last) iv.push([Math.round(t), +(t - last).toFixed(1)]); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
    window.__lt = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch {} });
  const t0 = Date.now(); await page.goto('http://127.0.0.1:' + port + '/?show=ep1' + (QS ? '&' + QS : ''));
  await page.waitForTimeout(+SECS * 1000);
  const r = await page.evaluate(() => ({ iv: window.__iv, lt: window.__lt, warm: window.__warmT || [], boot: window.__boot || null, ready: !!window.__ready, perf: window.__perf || null, par: window.__warmPar ?? null, ext: (() => { try { const c = document.createElement('canvas').getContext('webgl2'); return !!(c && c.getExtension('KHR_parallel_shader_compile')); } catch { return null; } })(), warmDone: window.__sceneT?.warmDone ?? null }));
  const iv = r.iv; const t1 = iv.length ? iv[0][0] : 0; const win = [];
  for (let a = 0; a < +SECS; a += 2) { const s = iv.filter(x => x[0] - t1 >= a * 1000 && x[0] - t1 < (a + 2) * 1000); win.push(s.length ? [+(s.length / 2).toFixed(1), Math.max(...s.map(x => x[1]))] : [0, 0]); }
  const worst = [...iv].sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => [x[0] - t1, x[1]]);
  const all = iv.filter(x => x[0] - t1 >= 0); const fps = all.length / Math.max(1, (all[all.length - 1]?.[0] - t1) / 1000);
  const rec = { site, run, fpsAll: +fps.toFixed(1), firstFrameMs: t1, win, worst, over100: iv.filter(x => x[1] > 100).length, over50: iv.filter(x => x[1] > 50).length, longTasks: r.lt.length, ltMax: Math.max(0, ...r.lt.map(x => x[1])), warm: r.warm.slice(0, 30), boot: r.boot, perf: r.perf };
  out.push(rec); console.log('TBOOT', JSON.stringify({ site, run, qs: QS, fpsAll: rec.fpsAll, first: t1, win: win.map(w => w.join('/')).join(' '), worst: worst.map(w => w.join('@')).join(' '), over100: rec.over100, over50: rec.over50, lt: rec.longTasks, ltMax: rec.ltMax, par: r.par, ext: r.ext, warmDone: r.warmDone }));
  await page.close(); srv.close();
}
fs.mkdirSync('test-out', { recursive: true }); fs.writeFileSync('test-out/title-boot-' + SIZE + '.json', JSON.stringify(out, null, 1));
await browser.close();
