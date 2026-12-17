// round P (u28: "the HOLD Z card (500x130) covers the left flipper and the ball in the rehearsal"): the rehearsal's HOLD card at each size, measured
// against the flipper bats (pivot to tip, the ball's radius round them) and the ball. node tools/hold-card.mjs [site] [sizes]; HOLDCARD line per size.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITED = 'site', SIZES = '1366x768,1280x720,1920x1080,1366x620,390x844'] = process.argv.slice(2); const SITE = path.resolve(SITED); const OUT = path.resolve('test-out/holdcard'); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms)); let bad = 0;
for (const sz of SIZES.split(',')) { const [w, h] = sz.split('x').map(Number);
  const page = await browser.newPage({ viewport: { width: w, height: h } }); const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await page.goto('http://localhost:' + port + '/?show=ep1'); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await sleep(1500);
  await page.keyboard.press('Space');
  const got = await page.waitForFunction(() => { const el = document.getElementById('holdlamp'); return !!el && el.style.display === 'block' && window.__b36.game.rehearsal && !window.__b36.game.live; }, null, { timeout: 45000 }).then(() => true, () => false);
  await sleep(400);
  const m = got ? await page.evaluate(() => { const v = window.__b36.view, g = window.__b36.game, el = document.getElementById('holdlamp'), r = el.getBoundingClientRect(); const T = v.table, R = T.ballR;
    const ov = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    const card = [r.left, r.top, r.right, r.bottom]; let flip = 0; const fl = [];
    for (const f of T.flippers) { const pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8, x = f.px + f.len * Math.cos(f.rest) * t, y = f.py + f.len * Math.sin(f.rest) * t; for (const [dx, dy] of [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]]) pts.push(v.screenOf(x + dx, y + dy, 0.02)); }
      const bx = [Math.min(...pts.map(p => p.x)), Math.min(...pts.map(p => p.y)), Math.max(...pts.map(p => p.x)), Math.max(...pts.map(p => p.y))]; fl.push(bx.map(Math.round)); flip += ov(card, bx); }
    let ball = 0; const bs = g.sim.balls.map(b => { const c = v.screenOf(b.x, b.y, 0.02), e = v.screenOf(b.x + R * 1.5, b.y, 0.02), rr = Math.abs(e.x - c.x); const bb = [c.x - rr, c.y - rr, c.x + rr, c.y + rr]; ball += ov(card, bb); return bb.map(Math.round); });
    const ap = document.getElementById('apline'); let cap = 0; if (ap && getComputedStyle(ap).display !== 'none' && getComputedStyle(ap).visibility !== 'hidden') { const q = ap.getBoundingClientRect(); if (q.width > 4 && q.height > 4) cap = ov(card, [q.left, q.top, q.right, q.bottom]); }
    return { capOverlapPx2: Math.round(cap), card: card.map(Math.round), text: el.innerText.replace(/\s+/g, ' '), fs: el.style.fontSize, flipOverlapPx2: Math.round(flip), ballOverlapPx2: Math.round(ball), flippers: fl, balls: bs, inWindow: r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1 }; }) : null;
  await page.screenshot({ path: OUT + '/hold-' + sz + '.png' });
  const fail = !m ? ['no HOLD card in the rehearsal'] : [...(m.flipOverlapPx2 > 150 ? ['covers a flipper ' + m.flipOverlapPx2 + ' px2'] : []), ...(m.ballOverlapPx2 > 60 ? ['covers the ball ' + m.ballOverlapPx2 + ' px2'] : []), ...(!m.inWindow ? ['off the window'] : []), ...(m.capOverlapPx2 > 100 ? ['covers the caption row ' + m.capOverlapPx2 + ' px2'] : [])];
  bad += fail.length; console.log('HOLDCARD ' + sz + ' ' + (fail.length ? 'FAIL ' + fail.join('; ') : 'PASS') + ' ' + JSON.stringify(m) + ' errs ' + errs.length);
  await page.close(); }
await browser.close(); srv.close(); console.log('HOLDCARD ' + (bad ? 'FAIL ' + bad : 'ALL PASS')); process.exit(bad ? 1 : 0);
