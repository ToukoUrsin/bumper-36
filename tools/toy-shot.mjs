// round O: the toys on the table as a player sees them (software GL): full frame and a close crop round the cow and the truck, per build/knob.
// node tools/toy-shot.mjs site[?q],site2[?q] [WxH]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITES = 'site', SIZE = '1920x1080'] = process.argv.slice(2); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function serve(dir) { const S = path.resolve(dir.split('?')[0]); const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(S, u === '/' ? 'index.html' : u); if (!f.startsWith(S) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ srv, port: srv.address().port }))); }
fs.mkdirSync('test-out/toyshot', { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
for (const site of SITES.split(',')) {
  const { srv, port } = await serve(site); const qs = site.split('?')[1] || ''; const tag = (path.basename(site.split('?')[0]) + (qs ? '-' + qs : '')).replace(/[^a-z0-9-]+/gi, '_') + '-' + SIZE;
  const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await page.goto('http://127.0.0.1:' + port + '/?show=ep1' + (qs ? '&' + qs : '')); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(6000);
  await page.keyboard.press('Space'); await sleep(800); await page.evaluate(() => { const g = window.__b36.game; g.bot = true; g.ballsTotal = 99; g.skipRehearsal(); });
  await page.waitForFunction(() => window.__b36.game.live, null, { timeout: 30000 }).catch(() => {}); await sleep(3000);
  await page.evaluate(() => { const g = window.__b36.game; g.comeTrue('cow', 'COWBELL'); }); await sleep(3500);
  await page.evaluate(() => { const g = window.__b36.game; g.comeTrue('fire', 'SIREN'); }); await sleep(4000);
  const pos = await page.evaluate(() => { const g = window.__b36.game, v = window.__b36.view; const o = {}; for (const k of ['cow', 'truck', 'horse']) { const s = g[k]; if (s && s.on) { const p = v.screenOf(s.x, s.y, 0.02); o[k] = [Math.round(p.x), Math.round(p.y)]; } } return { o, ss: v.toySSStats, pr: v.pr }; });
  await page.screenshot({ path: 'test-out/toyshot/' + tag + '-full.png' });
  for (const [k, p] of Object.entries(pos.o)) { const cw = 240, ch = 170; await page.screenshot({ path: 'test-out/toyshot/' + tag + '-' + k + '.png', clip: { x: Math.max(0, Math.min(W - cw, p[0] - cw / 2)), y: Math.max(0, Math.min(H - ch, p[1] - ch * 0.6)), width: cw, height: ch } }); }
  console.log('TOYSHOT ' + tag + ' ' + JSON.stringify(pos) + ' errs ' + errs.length + ' ' + errs.slice(0, 2).join(' / '));
  await page.close(); srv.close();
}
await browser.close(); process.exit(0);
