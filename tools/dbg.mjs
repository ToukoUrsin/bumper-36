// one-off page probe: node tools/dbg.mjs TAG 'JS run after a comes-true' [what]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [TAG = 'dbg', JS = '1', WHAT = 'horse'] = process.argv.slice(2); const SITE = path.resolve('site'); const OUT = path.resolve('test-out/' + TAG); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } }); const errs = []; page.on('pageerror', e => errs.push(String(e)));
await page.goto('http://localhost:' + port + '/?show=ep1'); await page.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await sleep(1500);
await page.keyboard.press('Space'); await page.evaluate(() => { window.__b36.game.bot = true; }); await sleep(4000);
await page.evaluate(w => window.__b36.game.comeTrue(w, w.toUpperCase()), WHAT); await sleep(2500);
const out = await page.evaluate(JS).catch(e => 'ERR ' + e); await page.screenshot({ path: OUT + '/shot.png' });
console.log('DBG ' + JSON.stringify(out)); console.log('ERRS ' + JSON.stringify(errs)); await browser.close(); process.exit(0);
