// round E: what a judge sees of the new cues with the sound off (1366 play): the call's icon flash at the table's centre, the lane of light,
// the clock dial, the label layer, and on a touch phone a tap on the title. node tools/shots-e.mjs [site]  -> test-out/shots-e/*.png
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const SITE = path.resolve(process.argv[2] || 'site');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port; const O = 'test-out/shots-e'; fs.mkdirSync(O, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms)); const out = {};
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
for (const [W, H] of [[1366, 768], [1920, 1080]]) {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.goto('http://127.0.0.1:' + port + '/?show=ep1'); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(5000);
  await page.screenshot({ path: O + '/title-' + W + '.png' });
  await page.keyboard.press('Space'); await sleep(400);
  // the first call: catch the icon flash (rehearsal's call) 
  const t0 = Date.now(); let got = false; while (Date.now() - t0 < 30000) { const s = await page.evaluate(() => { const e = document.getElementById('cflash'); return e && e.style.display !== 'none' ? +getComputedStyle(e).opacity : -1; }); if (s > 0.6) { await page.screenshot({ path: O + '/flash-' + W + '.png' }); got = true; break; } await sleep(40); }
  out['flash' + W] = got; await sleep(900); await page.screenshot({ path: O + '/beam-' + W + '.png' });
  await page.evaluate(() => { window.__b36.game.bot = true; window.__b36.game.skipRehearsal(); });
  await page.waitForFunction(() => document.documentElement.classList.contains('quiet'), null, { timeout: 40000 }).catch(() => {});
  await page.waitForFunction(() => !!window.__b36.v.cueId, null, { timeout: 40000 }).catch(() => {}); await sleep(1200);
  await page.screenshot({ path: O + '/air-' + W + '.png' });
  out['clock' + W] = await page.evaluate(() => { const e = document.getElementById('clockd'); return e ? { on: e.classList.contains('on'), bg: e.style.background.slice(0, 80), r: e.getBoundingClientRect().toJSON() } : null; });
  out['lbl' + W] = await page.evaluate(() => { const c = document.getElementById('plqc'); return c ? { w: c.width, h: c.height, draws: window.__b36.view.lblDraws, tf: c.style.transform } : null; });
  await page.close();
}
// touch: a tap anywhere on the title (not on a button) goes on the air
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const pg = await ctx.newPage();
await pg.goto('http://127.0.0.1:' + port + '/?show=ep1'); await pg.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(2000);
await pg.touchscreen.tap(195, 120); await sleep(800); out.tapTitle = await pg.evaluate(() => window.__b36.state);
await pg.screenshot({ path: O + '/tap-390.png' }); await ctx.close();
// Space on the paper: end a show early, wait for the paper, Space after its 2 s lock
const p2 = await browser.newPage({ viewport: { width: 1366, height: 768 } });
await p2.goto('http://127.0.0.1:' + port + '/?show=ep1'); await p2.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(1500);
await p2.keyboard.press('Space'); await sleep(500); await p2.evaluate(() => { window.__b36.game.skipRehearsal(); window.__b36.game.signOffEarly(); });
await p2.waitForFunction(() => window.__b36.state === 'paper', null, { timeout: 120000 }).catch(() => {}); await sleep(2600);
await p2.keyboard.press('Space'); await sleep(600); out.spaceOnPaper = await p2.evaluate(() => window.__b36.state);
console.log('SHOTSE ' + JSON.stringify(out)); await browser.close(); srv.close(); process.exit(0);
