// round E: what the title and play cost on software GL and why (cache rebuild reasons, live parts, console warnings), per size
// node tools/diag-e.mjs [site] [sizes=1366x768,1920x1080] [secs=8]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITED = 'site', SIZES = '1366x768,1920x1080', SECS = '8'] = process.argv.slice(2); const SITE = path.resolve(SITED);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
for (const size of SIZES.split(',')) {
  const [W, H] = size.split('x').map(Number); const cons = [];
  const page = await browser.newPage({ viewport: { width: W, height: H } }); page.on('console', m => cons.push([Date.now(), m.type(), m.text().slice(0, 160)])); page.on('pageerror', e => cons.push([Date.now(), 'pageerror', String(e).slice(0, 200)]));
  const sample = secs => page.evaluate(secs => new Promise(r => { const v = window.__b36.view; window.__scWhy = {}; const s0 = { ...(v.scStats || {}) }; const ts = [], ra = []; let dl = v.draws, t0 = 0;
    const f = t => { t0 ||= t; ra.push(t); if (v.draws !== dl) { dl = v.draws; ts.push(t); } if (t - t0 < secs * 1000) requestAnimationFrame(f); else {
      const st = a => { const iv = a.slice(1).map((t, i) => t - a[i]).sort((x, y) => x - y); if (!iv.length) return null; const q = p => +iv[Math.min(iv.length - 1, Math.floor(p * iv.length))].toFixed(1); return { fps: +(1000 * iv.length / (a.at(-1) - a[0])).toFixed(1), p50: q(0.5), p90: q(0.9), max: Math.round(iv.at(-1)) }; };
      const s1 = v.scStats || {}; const d = {}; for (const k in s1) if (typeof s1[k] === 'number') d[k] = s1[k] - (s0[k] || 0);
      const live = v.scDebug ? v.scDebug() : []; const by = {}; for (const o of live) by[o.path] = (by[o.path] || 0) + 1;
      r({ table: st(ts), page: st(ra), sc: d, scWhy: window.__scWhy, live: live.length, livePaths: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 25), perf: window.__perf, info: v.info(), cw: v.renderer?.domElement?.width, ch: v.renderer?.domElement?.height }); } };
    requestAnimationFrame(f); }), secs);
  const out = { size };
  try {
    const t0 = Date.now();
    await page.goto('http://127.0.0.1:' + port + '/?show=ep1'); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(6000);
    out.title = await sample(+SECS);
    await page.keyboard.press('Space'); await sleep(500); await page.evaluate(() => { window.__b36.game.bot = true; window.__b36.game.skipRehearsal(); });
    await page.waitForFunction(() => document.documentElement.classList.contains('quiet'), null, { timeout: 40000 }).catch(() => {}); await sleep(2000);
    out.play = await sample(+SECS);
    await sleep(Math.max(0, 60000 - (Date.now() - t0)));
    const w = cons.filter(c => /READ-usage|GL_|WebGL|warning/i.test(c[2]) || c[1] === 'warning' || c[1] === 'error' || c[1] === 'pageerror');
    out.consoleN = cons.length; out.warnN = w.length; out.warn = [...new Set(w.map(c => c[1] + ': ' + c[2]))].slice(0, 8); out.readUsage = cons.filter(c => /READ-usage/.test(c[2])).length;
  } catch (e) { out.err = String(e).slice(0, 300); }
  console.log('DIAG ' + JSON.stringify(out)); await page.close();
}
await browser.close(); srv.close(); process.exit(0);
