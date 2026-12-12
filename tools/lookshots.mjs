// round 17 look shots: the table in play at a size and query (soft GL by default), a crop of the playfield's middle, and draws a second.
// node tools/lookshots.mjs TAG SITE "1366x768|&tier=low,1920x1080|&tier=high"
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [TAG = 'look', SITED = 'site', PARTS = '1366x768|'] = process.argv.slice(2); const SITE = path.resolve(SITED); const OUT = path.resolve('test-out/' + TAG); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = { errors: [], console: [], m: {} };
for (const part of PARTS.split(',')) {
  const [sz, qx = ''] = part.split('|'); const [w, h] = sz.split('x').map(Number); const tag = sz + (qx.match(/tier=(\w+)/)?.[1] ? '-' + qx.match(/tier=(\w+)/)[1] : '') + (qx.match(/aa=(\d)/) ? '-aa' + qx.match(/aa=(\d)/)[1] : '') + (qx.match(/pr=([\d.]+)/) ? '-pr' + qx.match(/pr=([\d.]+)/)[1] : '') + (process.env.LTAG || '');
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', e => R.errors.push(tag + ' ' + String(e))); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') R.console.push(tag + ' ' + m.text()); });
  await page.goto('http://localhost:' + port + '/?show=ep1' + qx); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await sleep(1500);
  await page.screenshot({ path: OUT + '/title-' + tag + '.png' });
  await page.keyboard.press('Space'); await page.waitForFunction(() => window.__b36.game?.started, null, { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => { window.__b36.game.bot = true; window.__b36.game.skipReh = true; });
  await sleep(2500);
  const ok = await page.waitForFunction(() => { const b = window.__b36.v.board; return b?.call && !b.call.demo && !b.call.rehearsal && document.documentElement.classList.contains('ballup'); }, null, { timeout: 120000 }).then(() => true).catch(() => false);
  await sleep(1200);
  const d0 = await page.evaluate(() => window.__b36.view.draws); const t0 = Date.now(); await sleep(5000); const d1 = await page.evaluate(() => window.__b36.view.draws);
  await page.screenshot({ path: OUT + '/play-' + tag + '.png' });
  const info = await page.evaluate(() => ({ perf: window.__perf, crop: window.__crop, bgh: getComputedStyle(document.documentElement).getPropertyValue('--bgh'), bg: (() => { const r = document.getElementById('bg').getBoundingClientRect(); return [r.top, r.bottom].map(Math.round); })(), cls: document.documentElement.className, line: (() => { const t = document.getElementById('text'), l = document.getElementById('line'); if (!t || !l) return null; const cs = getComputedStyle(t), r = t.getBoundingClientRect(), lr = l.getBoundingClientRect(); return { lcls: l.className, txt: t.textContent.slice(0, 80), html: t.innerHTML.slice(0, 300), disp: cs.display, vis: cs.visibility, op: cs.opacity, col: cs.color, r: [r.x, r.y, r.width, r.height].map(Math.round), lr: [lr.x, lr.y, lr.width, lr.height].map(Math.round), sent: Array.from(t.querySelectorAll('.sent')).map(s => getComputedStyle(s).display + ':' + getComputedStyle(s).opacity) }; })() }));
  const cw = Math.round(w * 0.36), ch = Math.round(h * 0.36);
  await page.screenshot({ path: OUT + '/zoom-' + tag + '.png', clip: { x: Math.round(w / 2 - cw / 2), y: Math.round(h * 0.42), width: cw, height: ch } });
  R.m[tag] = { ok, draws: +((d1 - d0) / ((Date.now() - t0) / 1000)).toFixed(1), ...info };
  console.log('step ' + tag + ' ' + JSON.stringify(R.m[tag])); await page.close();
}
console.log('ERRS', JSON.stringify(R.errors), 'CONSOLE', JSON.stringify(R.console)); await browser.close(); srv.close(); process.exit(0);
