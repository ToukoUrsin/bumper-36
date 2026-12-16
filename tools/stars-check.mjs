// round L: the season's stars in a browser (test build, software GL). 1) a fresh visitor's first show: no stars held; its paper records the stories it put
// on the air (bumper36.stars); 2) the next show (AGAIN): game.heldStars = those, their star inserts lit from the first ball, the ON THE AIR card names
// them; the title's season strip counts them. Screenshots of the second show's table at air.  node tools/stars-check.mjs [site] [WxH]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const SITE = path.resolve(process.argv[2] || 'site'); const [W, H] = (process.argv[3] || '1366x768').split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms)); const R = { errors: [], checks: {} }; fs.mkdirSync('test-out/stars', { recursive: true });
const ok = (k, v, info) => { R.checks[k] = { pass: !!v, info }; console.log((v ? 'PASS ' : 'FAIL ') + k + ' ' + JSON.stringify(info ?? '').slice(0, 400)); };
const ctx = await browser.newContext({ viewport: { width: W, height: H } }); const page = await ctx.newPage(); page.on('pageerror', e => R.errors.push(String(e).slice(0, 300)));
await page.goto(base + '?show=ep1&speed=4'); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 });
await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 }); await sleep(1500);
await page.keyboard.press('Space'); await sleep(500); await page.evaluate(() => { const g = window.__b36.game; g.bot = true; g.skipRehearsal(); });
await page.waitForFunction(() => window.__b36.game.live, null, { timeout: 30000 }).catch(() => {});
const s1 = await page.evaluate(() => ({ held: window.__b36.game.heldStars, first: window.__b36.game.firstShow }));
ok('first show holds no stars', s1.first && s1.held.length === 0, s1);
// the show puts the storm on the air, then ends early
await page.waitForFunction(() => window.__b36.game.sim.balls.some(b => b.live && !b.inLane), null, { timeout: 20000 }).catch(() => {});
await page.evaluate(() => window.__b36.game.comeTrue('storm', 'THUNDER')); await sleep(3000);
await page.evaluate(() => window.__b36.game.signOffEarly());
let st = ''; for (let i = 0; i < 150 && st !== 'paper'; i++) { await sleep(1000); st = await page.evaluate(() => window.__b36.state); }
await sleep(2000);
const rec = await page.evaluate(() => JSON.parse(localStorage.getItem('bumper36.stars') || '[]'));
ok('paper records the stars', st === 'paper' && rec.includes('storm'), { st, rec });
// AGAIN: the second show
await sleep(4000); await page.evaluate(() => document.getElementById('again').click()); await sleep(800);
await page.evaluate(() => { window.__b36.game.bot = true; });
await page.waitForFunction(() => window.__b36.game.live, null, { timeout: 30000 }).catch(() => {});
await sleep(600);
const s2 = await page.evaluate(() => { const g = window.__b36.game; const L = g.lamps; return { held: g.heldStars, first: g.firstShow, storm: L.get('toy:storm') ?? null, horse: L.get('toy:horse') ?? null, ev: (document.getElementById('evS')?.textContent || ''), bn: (document.getElementById('banner')?.textContent || '') }; });
ok('second show lights the held stars', rec.every(f => s2.held.includes(f)) && s2.held.length === rec.length && (s2.storm ?? 0) > 0.2 && (rec.includes('horse') || !(s2.horse > 0)), s2);
ok('ON THE AIR banner counts them', new RegExp(rec.length + ' OF 4 STARS LIT').test(s2.bn) || /HELD OVER: |FROM LAST SHOW: /.test(s2.bn), s2.bn);   // (round M: the banner names the held-over table instead)
await page.screenshot({ path: 'test-out/stars/second-air.png' }); await sleep(3000); await page.screenshot({ path: 'test-out/stars/second-play.png' });
const s3 = await page.evaluate(() => ({ lamp: window.__b36.game.lamps.get('toy:storm') ?? null }));
ok('held star steady after the flash', Math.abs((s3.lamp ?? 0) - 0.75) < 0.05 || (s3.lamp ?? 0) >= 1, s3);
// the title's strip
await page.evaluate(() => window.__b36.game.signOffEarly()); st = ''; for (let i = 0; i < 150 && st !== 'paper'; i++) { await sleep(1000); st = await page.evaluate(() => window.__b36.state); }
await sleep(4500); await page.keyboard.press('Escape'); await sleep(1500);
const t = await page.evaluate(() => (document.getElementById('tSeason')?.textContent || ''));
ok('title strip counts the stars', /\u2605 [1-4]\/4 STARS/.test(t), t);
ok('no page errors', R.errors.length === 0, R.errors);
const n = Object.values(R.checks).filter(c => c.pass).length; console.log('STARSCHECK ' + n + '/' + Object.keys(R.checks).length);
fs.writeFileSync('test-out/stars/stars.json', JSON.stringify(R, null, 1)); await browser.close(); srv.close(); process.exit(0);
