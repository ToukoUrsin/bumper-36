// round O: the story moment on software GL as a player sees it: screenshots 0.15, 0.6 and 1.2 s after the cow comes true. node tools/mom-shot.mjs site[?q],.. [WxH]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITES = 'site', SIZE = '1366x768'] = process.argv.slice(2); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function serve(dir) { const S = path.resolve(dir.split('?')[0]); const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(S, u === '/' ? 'index.html' : u); if (!f.startsWith(S) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ srv, port: srv.address().port }))); }
fs.mkdirSync('test-out/momshot', { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
for (const site of SITES.split(',')) {
  const { srv, port } = await serve(site); const qs = site.split('?')[1] || ''; const tag = (path.basename(site.split('?')[0]) + (qs ? '-' + qs : '')).replace(/[^a-z0-9-]+/gi, '_') + '-' + SIZE;
  const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await page.goto('http://127.0.0.1:' + port + '/?show=ep1' + (qs ? '&' + qs : '')); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(10000);
  await page.keyboard.press('Space'); await sleep(800); await page.evaluate(() => { const g = window.__b36.game; g.bot = true; g.ballsTotal = 99; g.skipRehearsal(); });
  await page.waitForFunction(() => window.__b36.game.live, null, { timeout: 30000 }).catch(() => {}); await sleep(4000);
  await page.waitForFunction(() => window.__b36.game.sim.balls.some(b => b.live && !b.inLane && b.y > 0.3), null, { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => window.__b36.game.comeTrue('cow', 'COWBELL'));
  for (const [ms, k] of [[150, 'a'], [450, 'b'], [600, 'c']]) { await sleep(ms); await page.screenshot({ path: 'test-out/momshot/' + tag + '-' + k + '.png' }); }
  const z = await page.evaluate(() => ({ vz: window.__b36.view.vz, z: window.__b36.view.view.z }));
  console.log('MOMSHOT ' + tag + ' ' + JSON.stringify(z) + ' errs ' + errs.length + ' ' + errs.slice(0, 2).join(' / '));
  await page.close(); srv.close();
}
await browser.close(); process.exit(0);
