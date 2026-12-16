// round N (u26 j2: a bot still pressing Space at the sign-off skipped the morning paper): on the paper, Space tapped as in play (every 0.9 s) for 8 s
// keeps the paper up; then one press after a quiet second goes back on the air.  node tools/paper-space.mjs [site]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const SITE = path.resolve(process.argv[2] || 'site');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms)); const errs = [];
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } }); page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await page.goto(base + '?show=ep1'); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 }); await sleep(1000);
await page.keyboard.press('Space'); await sleep(600); await page.evaluate(() => { const g = window.__b36.game; g.bot = true; g.skipRehearsal(); });
await page.waitForFunction(() => window.__b36.game.live, null, { timeout: 30000 }).catch(() => {}); await sleep(3000);
await page.evaluate(() => window.__b36.game.signOffEarly());
// tap Space as in play from before the paper lands until 8 s after it
let tPaper = 0; const states = []; const t0 = Date.now();
while (Date.now() - t0 < 120000) { await page.keyboard.down('Space'); await sleep(120); await page.keyboard.up('Space'); await sleep(780);
  const s = await page.evaluate(() => window.__b36.state); if (s === 'paper' && !tPaper) tPaper = Date.now(); if (tPaper) states.push(s); if (tPaper && Date.now() - tPaper > 8000) break; if (tPaper && s !== 'paper') break; }
const held = tPaper > 0 && states.every(s => s === 'paper');
await sleep(1500); await page.keyboard.press('Space'); await sleep(800); const afterSpace = await page.evaluate(() => window.__b36.state); await page.keyboard.press('Enter'); await sleep(1500); const after = await page.evaluate(() => window.__b36.state);
console.log((held ? 'PASS' : 'FAIL') + ' tapping Space keeps the paper ' + JSON.stringify({ secs: tPaper ? Math.round((Date.now() - tPaper) / 1000) : -1, states: states.length }));
console.log((after === 'play' && afterSpace === 'paper' ? 'PASS' : 'FAIL') + ' Space alone never leaves the paper; Enter goes on the air ' + JSON.stringify({ afterSpace, after }));
console.log('PAPERSPACE ' + ((held ? 1 : 0) + (after === 'play' && afterSpace === 'paper' ? 1 : 0) + (errs.length ? 0 : 1)) + '/3 ' + JSON.stringify(errs));
await browser.close(); srv.close(); process.exit(0);
