// round M: the held-over table in a browser (test build, software GL). A fresh visitor: 1) the first show holds nothing over; it signs off with nothing on
// the air and its paper says the cow comes back; 2) SPACE on the paper: the second show (the other episode) opens with the cow on the table at ON THE AIR,
// banner THE COW CAME BACK; the storm comes true, the show signs off, its paper says the rain stays; 3) AGAIN: the third show opens with the rain on the glass
// (drizzle, the rain mesh up) and HELD OVER: THE RAIN; 4) the title's strip says HELD OVER ON THE TABLE. Screenshots at each ON THE AIR.
// node tools/held-check.mjs [site] [WxH]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const SITE = path.resolve(process.argv[2] || 'site'); const [W, H] = (process.argv[3] || '1366x768').split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms)); const R = { errors: [], checks: {} }; fs.mkdirSync('test-out/held', { recursive: true });
const ok = (k, v, info) => { R.checks[k] = { pass: !!v, info }; console.log((v ? 'PASS ' : 'FAIL ') + k + ' ' + JSON.stringify(info ?? '').slice(0, 400)); };
const ctx = await browser.newContext({ viewport: { width: W, height: H } }); const page = await ctx.newPage(); page.on('pageerror', e => R.errors.push(String(e).slice(0, 300)));
await page.goto(base + '?show=ep1&speed=4'); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 });
await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 }); await sleep(1500);
const toPaper = async () => { let st = ''; for (let i = 0; i < 150 && st !== 'paper'; i++) { await sleep(1000); st = await page.evaluate(() => window.__b36.state); } return st; };
const atAir = () => page.evaluate(() => { const g = window.__b36.game, v = window.__b36.view; return { show: window.__b36.show, held: g.held, why: g.heldWhy, cow: !!g.cow.on, heldCow: !!g.heldCow, drizzle: g.drizzle, horse: !!g.horse.on, flags: [...g.flags], rain: !!((v.rainS && v.rainS.visible) || (v.rain && v.rain.visible)), bn: document.getElementById('banner')?.textContent || '', ev: document.getElementById('evS')?.textContent || '' }; });
// 1) the first show: nothing held; nothing put on the air; signed off at once
await page.keyboard.press('Space'); await sleep(500); await page.evaluate(() => { const g = window.__b36.game; g.bot = true; g.skipRehearsal(); });
await page.waitForFunction(() => window.__b36.game.live, null, { timeout: 30000 }).catch(() => {}); await sleep(300);
const a1 = await atAir(); ok('first show holds nothing over', a1.held.length === 0 && !a1.heldCow && !a1.drizzle, a1);
await page.evaluate(() => window.__b36.game.signOffEarly()); let st = await toPaper(); await sleep(2500);
const p1 = await page.evaluate(() => document.querySelector('#paperCard .own')?.textContent || '');
ok('first paper: the cow comes back', st === 'paper' && /NEXT SHOW: THE COW COMES BACK/.test(p1), p1);
await page.screenshot({ path: 'test-out/held/paper1.png' });
// 2) SPACE on the paper: the other episode, the cow on the table from ON THE AIR
await sleep(2600); await page.keyboard.press('Enter'); await sleep(800); await page.evaluate(() => { window.__b36.game.bot = true; });   // (round N: Space on the paper from 2.5 s)
await page.waitForFunction(() => window.__b36.state === 'play' && window.__b36.game.live, null, { timeout: 30000 }).catch(() => {}); await sleep(400);
const a2 = await atAir(); ok('second show: the cow came back', a2.show !== 'ep1' && a2.held.join() === 'cow' && a2.why === 'back' && a2.cow && a2.heldCow && a2.flags.length === 0 && /LAST SHOW'S COW IS BACK|THE COW CAME BACK/.test(a2.bn), a2);
await sleep(1500); await page.screenshot({ path: 'test-out/held/show2-air.png' });
await page.waitForFunction(() => window.__b36.game.sim.balls.some(b => b.live && !b.inLane), null, { timeout: 20000 }).catch(() => {});
await page.evaluate(() => window.__b36.game.comeTrue('storm', 'THUNDER')); await sleep(2500);
await page.evaluate(() => window.__b36.game.signOffEarly()); st = await toPaper(); await sleep(2500);
const p2 = await page.evaluate(() => ({ own: document.querySelector('#paperCard .own')?.textContent || '', stars: JSON.parse(localStorage.getItem('bumper36.stars') || '[]') }));
ok('second paper: the rain stays', st === 'paper' && p2.stars.includes('storm') && /NEXT SHOW: .*THE RAIN.* STAYS? ON THE TABLE/.test(p2.own), p2);
// 3) AGAIN: the rain held over
await sleep(3000); await page.evaluate(() => document.getElementById('again').click()); await sleep(800); await page.evaluate(() => { window.__b36.game.bot = true; });
await page.waitForFunction(() => window.__b36.state === 'play' && window.__b36.game.live, null, { timeout: 30000 }).catch(() => {}); await sleep(600);
const a3 = await atAir(); ok('third show: the rain held over', a3.held.join() === p2.stars.join() && a3.held.includes('storm') && a3.why === 'stars' && a3.drizzle > 0 && a3.rain && !a3.flags.includes('storm') && /(HELD OVER|FROM LAST SHOW): .*THE RAIN/.test(a3.bn), a3);
await sleep(1500); await page.screenshot({ path: 'test-out/held/show3-air.png' });
// 4) the title strip
await page.evaluate(() => window.__b36.game.signOffEarly()); st = await toPaper(); await sleep(4500); await page.keyboard.press('Escape'); await sleep(1500);
const t = await page.evaluate(() => document.getElementById('tSeason')?.textContent || '');
ok('title strip: held over', /HELD OVER ON THE TABLE/.test(t), t);
ok('no page errors', R.errors.length === 0, R.errors);
const n = Object.values(R.checks).filter(c => c.pass).length; console.log('HELDCHECK ' + n + '/' + Object.keys(R.checks).length);
fs.writeFileSync('test-out/held/held.json', JSON.stringify(R, null, 1)); await browser.close(); srv.close(); process.exit(0);
