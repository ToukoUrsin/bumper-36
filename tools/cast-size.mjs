// round N: the tin cast's painted height on the title and in play per window size (Cast.layout's __castB marks), so the title can paint it at
// play's size and Space repaints nothing.  node tools/cast-size.mjs site 1600x900,1920x1080,...
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITE0 = 'site', SIZES = '1440x900,1600x900,1680x1050,1920x1080,1920x1200,2560x1440'] = process.argv.slice(2); const SITE = path.resolve(SITE0.split('?')[0]); const qs = SITE0.split('?')[1] || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
for (const sz of SIZES.split(',')) { const [W, H] = sz.split('x').map(Number); const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.addInitScript(() => { window.__castB = []; });
  await page.goto(base + '?show=ep1' + (qs ? '&' + qs : '')); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await sleep(7000);
  const t = await page.evaluate(() => window.__castB.slice()); await page.keyboard.press('Space'); await sleep(6000); const p = await page.evaluate(() => window.__castB.slice());
  const tH = t.filter(x => x[3] === 1).map(x => x[1]), pH = p.filter(x => x[3] === 0 && x[4] !== 'keep').map(x => x[1]), keep = p.filter(x => x[3] === 0 && x[4] === 'keep').length;
  const th = tH.length ? tH[tH.length - 1] : 0, ph = pH.length ? pH[pH.length - 1] : 0;
  console.log('CASTSIZE ' + sz + ' title ' + th + ' play ' + (ph || 'kept') + ' playSteps ' + pH.length + ' keeps ' + keep + (th && ph ? ' needK ' + (ph / (th / 1.3)).toFixed(3) : ''));
  await page.close(); }
await browser.close(); srv.close(); process.exit(0);
