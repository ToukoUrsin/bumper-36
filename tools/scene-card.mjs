// round O (u27 j2): the scene cards in a bot's first show (and the held-over line in the next): when each shows, its text, its box against the table's
// playfield box (never over it), screenshots. node tools/scene-card.mjs site [WxH]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITE0 = 'site', SIZE = '1366x768'] = process.argv.slice(2); const [W, H] = SIZE.split('x').map(Number); const SITE = path.resolve(SITE0);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
const sleep = ms => new Promise(r => setTimeout(r, ms)); fs.mkdirSync('test-out/scenecard', { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await page.goto(base + '?show=ep1'); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await sleep(2000);
const seen = []; let shots = 0;
const watch = async (tag, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const s = await page.evaluate(() => { const e = document.getElementById('scenecard'); if (!e || !e.classList.contains('on') || getComputedStyle(e).display === 'none') return null; const r = e.getBoundingClientRect(); const c = document.querySelector('canvas#table') || document.querySelector('canvas'); const v = window.__b36.view; const f = v.fit; const pl = v.screenOf(-0.29, 0.5, 0), pr = v.screenOf(0.315, 0.5, 0); return { text: e.innerText.replace(/\n/g, ' / '), r: [r.left, r.top, r.right, r.bottom].map(Math.round), tableL: Math.round(Math.min(pl.x, pr.x)), state: window.__b36.state }; });
    if (s && !seen.some(x => x.text === s.text)) { seen.push({ tag, ...s, over: s.r[2] > s.tableL }); if (shots < 4) await page.screenshot({ path: 'test-out/scenecard/' + tag + '-' + (shots++) + '.png' }); } await sleep(400); } };
await page.keyboard.press('Space'); await sleep(800); await page.evaluate(() => { const g = window.__b36.game; g.bot = true; });
await watch('show1', 200000);
const st = await page.evaluate(() => window.__b36.state);
if (st === 'paper') { await sleep(3500); await page.keyboard.press('Space'); await sleep(1500); await page.evaluate(() => { const g = window.__b36.game; g.bot = true; }); await watch('show2', 25000); }
for (const s of seen) console.log((s.over ? 'FAIL' : 'PASS') + ' ' + JSON.stringify(s));
console.log('SCENECARD ' + seen.length + ' cards, over the table ' + seen.filter(s => s.over).length + ', errs ' + errs.length + ' ' + errs.slice(0, 2).join(' / '));
await browser.close(); srv.close(); process.exit(0);
