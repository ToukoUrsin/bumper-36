// round K: is the painted studio (canvas#studio) ever seen in play on software GL? It is painted magenta after the show starts, then
// screenshots through plain play, the cow's push-in, the storm, the fire truck, a drain and the curtain call count magenta pixels.
// node tools/studio-cover.mjs site[?q] WxH   (needs ImageMagick's convert)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
const [ITEM = 'site', SIZE = '1366x768'] = process.argv.slice(2); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const [sited, qs = ''] = ITEM.split('?'); const SITE = path.resolve(sited); const OUT = 'test-out/cover'; fs.mkdirSync(OUT, { recursive: true });
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await page.goto('http://127.0.0.1:' + port + '/?show=ep1' + (qs ? '&' + qs : '')); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(12000);
await page.keyboard.press('Space'); await sleep(500); await page.evaluate(() => { const g = window.__b36.game; g.bot = true; g.ballsTotal = 99; g.skipRehearsal(); });
await page.waitForFunction(() => document.documentElement.classList.contains('quiet'), null, { timeout: 40000 }).catch(() => {}); await sleep(1500);
const BODY = process.env.COVER === 'body';
if (BODY) await page.addStyleTag({ content: 'html, body, #root { background: #ff00ff !important; }' });
const paint = () => BODY ? Promise.resolve(null) : page.evaluate(() => { const s = document.getElementById('studio'); const g = s.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#ff00ff'; g.fillRect(0, 0, s.width, s.height); return [s.width, s.height, getComputedStyle(s).visibility]; });
const res = []; let n = 0;
const shot = async tag => { await paint(); await sleep(60); const f = OUT + '/' + SIZE + '-' + (n++) + '-' + tag + '.png'; await page.screenshot({ path: f });
  const px = +execFileSync('convert', [f, '-fuzz', '6%', '-fill', 'white', '-opaque', '#ff00ff', '-fill', 'black', '+opaque', 'white', '-format', '%[fx:round(mean*w*h)]', 'info:']).toString();
  const st = await page.evaluate(() => ({ crop: window.__crop, room: document.getElementById('room')?.style.transform || '', stv: getComputedStyle(document.getElementById('studio')).visibility, cov: (window.__cover || []).slice(-3), cast: getComputedStyle(document.getElementById('cast')).display }));
  res.push([tag, px, JSON.stringify(st)]); if (!px) fs.rmSync(f); };
await shot('play'); await sleep(700); await shot('play2');
for (const [toy, lab] of [['cow', 'COWBELL'], ['storm', 'THUNDER'], ['fire', 'SIREN'], ['horse', 'HOOVES']]) { await page.evaluate(([t, l]) => window.__b36.game.comeTrue(t, l), [toy, lab]); for (const ms of [150, 400, 700, 1200, 2500]) { await sleep(ms === 150 ? 150 : 300); await shot(toy + ms); } }
await page.evaluate(() => window.__b36.game.signOffEarly()); for (let i = 0; i < 8; i++) { await sleep(2500); await shot('close' + i); }
console.log('COVER ' + (BODY ? 'body ' : 'studio ') + SIZE + ' ' + ITEM + ' ' + JSON.stringify(res.map(r => r[0] + ':' + r[1])) + ' errs ' + errs.length);
for (const r of res) if (r[1]) console.log('  seen', r.join(' '));
await browser.close(); srv.close(); process.exit(0);
