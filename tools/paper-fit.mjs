// round G (u18: at 390 px the paper's buttons fell off the bottom): the morning paper at narrow and short windows. For each size: play a first show to the
// paper (bot, rehearsal skipped, station cut), then check the card fits the window's width, every button of its row is inside the window, and save a picture.
// node tools/paper-fit.mjs [SITE] [sizes]   (exit 1 when a button is off screen)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITED = 'site', SIZES = '390x844,1366x620,1280x560,1920x1080'] = process.argv.slice(2); const SITE = path.resolve(SITED); const OUT = 'test-out/paper-fit'; fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms)); let bad = 0; const res = []; const KEYS_AT = process.env.PF_KEYS || SIZES.split(',')[1] || SIZES.split(',')[0];
for (const s of SIZES.split(',')) { const [w, h] = s.split('x').map(Number);
  const page = await browser.newPage({ viewport: { width: w, height: h } }); const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await page.goto('http://127.0.0.1:' + port + '/?show=ep1'); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(1500);
  await page.keyboard.press('Space'); await sleep(600); await page.evaluate(() => { const g = window.__b36.game; g.bot = true; g.skipRehearsal(); });
  await page.waitForFunction(() => window.__b36.game.live, null, { timeout: 30000 }).catch(() => {}); await sleep(4000);
  await page.evaluate(() => window.__b36.game.signOffEarly());
  await page.waitForFunction(() => window.__b36.state === 'paper', null, { timeout: 150000 }).catch(() => {}); await sleep(2500);
  const m = await page.evaluate(() => { const card = document.getElementById('paperCard'); const r = card.getBoundingClientRect(); const btn = [...document.querySelectorAll('#paper .pbtn button')].map(b => { const q = b.getBoundingClientRect(); return { t: b.textContent, in: q.top >= 0 && q.bottom <= innerHeight + 0.5 && q.left >= -0.5 && q.right <= innerWidth + 0.5, b: Math.round(q.bottom), r: Math.round(q.right) }; });
    return { w: innerWidth, h: innerHeight, card: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], scrollW: card.scrollWidth, clientW: card.clientWidth, scrollH: card.scrollHeight, clientH: card.clientHeight, btn, galFit: (() => { const cs = [...document.querySelectorAll('#paperCard .gal .gcell')], pb = document.querySelector('#paper .pbtn'); if (!cs.length || !pb) return null; const lb = Math.max(...cs.map(c => c.getBoundingClientRect().bottom)); return Math.round(pb.getBoundingClientRect().top - lb); })(), verdict: (document.querySelector('#paperCard .ending')?.textContent || '').slice(0, 90), own: document.querySelector('#paperCard .own')?.textContent || '' }; });
  // (round L, u24: "the paper's endings rows 7-9 hidden behind the button strip at 1366x768"): from 720 px high the whole endings grid shows above the buttons, unscrolled
  const ok = m.btn.length > 0 && m.btn.every(b => b.in) && m.card[0] >= -1 && m.card[0] + m.card[2] <= w + 1 && (m.h < 720 || m.galFit == null || m.galFit >= -1); if (!ok) bad++;
  await page.screenshot({ path: OUT + '/paper-' + s + '.png' }); res.push({ size: s, ok, ...m, errs });
  // round H: Space does what the button labelled SPACE says, on the first paper (the other episode, new this visit) and on the second (both played: AGAIN)
  if (s === KEYS_AT) { const k = {}; const lab = () => page.evaluate(() => [...document.querySelectorAll('#paper .pbtn button')].filter(b => /\((ENTER|SPACE)\)/.test(b.textContent)).map(b => b.id).join(','));
    const where = () => page.evaluate(() => ({ state: window.__b36.state, show: window.__b36.show }));
    k.label1 = await lab(); const w0 = await where(); await page.keyboard.press('Enter'); await sleep(1500); k.after1 = await where();
    k.ok1 = k.label1 === 'pOther' ? k.after1.state === 'play' && k.after1.show !== w0.show : k.label1 === 'again' && k.after1.state === 'play' && k.after1.show === w0.show;
    if (k.after1.state === 'play') { await page.evaluate(() => { window.__b36.game.bot = true; }); await page.waitForFunction(() => window.__b36.game.live, null, { timeout: 30000 }).catch(() => {}); await sleep(2500);
      await page.evaluate(() => window.__b36.game.signOffEarly()); await page.waitForFunction(() => window.__b36.state === 'paper', null, { timeout: 150000 }).catch(() => {}); await sleep(2500);
      k.label2 = await lab(); const w1 = await where(); await page.screenshot({ path: OUT + '/paper2-' + s + '.png' }); await page.keyboard.press('Enter'); await sleep(1500); k.after2 = await where();
      k.ok2 = k.label2 === 'again' && k.after2.state === 'play' && k.after2.show === w1.show; }
    if (!k.ok1 || !k.ok2) bad++; console.log('PAPERKEYS ' + JSON.stringify(k)); }
  console.log('PAPERFIT ' + JSON.stringify({ size: s, ok, ...m, errs })); await page.close(); }
console.log('PAPERFIT ' + (bad ? 'FAIL ' + bad : 'OK'));
await browser.close(); srv.close(); process.exit(bad ? 1 : 0);
