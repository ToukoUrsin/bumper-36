// round I: the second night and the reload in a browser (test build, software GL). 1) with Episode 201's first show on record, the title's
// SECOND NIGHT lamp, N, Space: a night2 show (no first-show help, the storm on, the faster table), played by the bot at speed 4 to the paper
// (SECOND NIGHT line, its record, AGAIN plays the night again); 2) a show saved mid-air in 201 with the title's remembered episode set to 202:
// after a reload the title opens on 201 and R resumes 201.  node tools/night-check.mjs [site]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const SITE = path.resolve(process.argv[2] || 'site');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port; const base = 'http://127.0.0.1:' + port + '/';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms)); const R = { errors: [], checks: {} }; fs.mkdirSync('test-out/night', { recursive: true });
const ok = (k, v, info) => { R.checks[k] = { pass: !!v, info }; console.log((v ? 'PASS ' : 'FAIL ') + k + ' ' + JSON.stringify(info ?? '').slice(0, 300)); };
{ const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } }); const page = await ctx.newPage(); page.on('pageerror', e => R.errors.push('night: ' + String(e).slice(0, 300)));
  await page.goto(base + '?show=ep1&speed=4'); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 });
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('bumper36.firsts', JSON.stringify(['ep1'])); }); await page.reload(); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 }); await sleep(1500);
  const t0 = await page.evaluate(() => ({ night: document.getElementById('tNight')?.textContent, dis: document.getElementById('tNight')?.disabled }));
  ok('title lamp open', t0.night && /SECOND NIGHT \(N\)/.test(t0.night) && !t0.dis, t0);
  await page.keyboard.press('KeyN'); await sleep(300); const t1 = await page.evaluate(() => ({ cut: document.getElementById('tCut')?.textContent, night: document.getElementById('tNight')?.textContent }));
  ok('N picks it', /SECOND NIGHT/.test(t1.cut || '') && /ON/.test(t1.night || ''), t1);
  await page.keyboard.press('Space'); await sleep(500); await page.evaluate(() => { window.__b36.game.bot = true; }); await sleep(4000);
  const g0 = await page.evaluate(() => { const g = window.__b36.game; return { n2: g.night2, first: g.firstShow, reh: g.rehearsal, live: g.live, storm: +g.storm.toFixed(2), grav: +g.sim.p.gravity.toFixed(3), kick: g.sim.p.kickScale, lamp: !!g.holdLamp(), save: +(g.saveUntil - g.gt).toFixed(1) }; });
  ok('night show', g0.n2 && !g0.first && !g0.reh && g0.live && g0.storm > 0 && g0.kick > 1.2, g0);
  await page.screenshot({ path: 'test-out/night/night-play.png' });
  let st = ''; for (let i = 0; i < 160 && st !== 'paper'; i++) { await sleep(1000); st = await page.evaluate(() => window.__b36.state); }
  await sleep(2500); await page.screenshot({ path: 'test-out/night/night-paper.png' });
  const p = await page.evaluate(() => ({ st: window.__b36.state, txt: (document.getElementById('paperCard')?.innerText || '').replace(/\s+/g, ' ').slice(0, 600), again: document.getElementById('again')?.textContent, pn: !!document.getElementById('pNight'), rec: localStorage.getItem('bumper36.n2.ep1') }));
  ok('night paper', p.st === 'paper' && /SECOND NIGHT:/.test(p.txt) && /SECOND NIGHT AGAIN/.test(p.again || '') && !p.pn && !!p.rec, p);
  await ctx.close(); }
{ const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } }); const page = await ctx.newPage(); page.on('pageerror', e => R.errors.push('reload: ' + String(e).slice(0, 300)));
  await page.goto(base + '?speed=4'); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 }); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 }); await sleep(1000);
  const s0 = await page.evaluate(() => window.__b36.show);
  await page.keyboard.press('Space'); await sleep(500); await page.evaluate(() => { window.__b36.game.bot = true; window.__b36.game.skipRehearsal?.(); });
  // (the game never saves a bot's show: once on the air the bot lets go and the show is saved as after a cue)
  let saved = null; for (let i = 0; i < 90 && !saved; i++) { await sleep(1000); saved = await page.evaluate(() => { const g = window.__b36.game; if (g.live && g.stepIdx > 0) { g.bot = false; g.sim.flippers.forEach(f => (f.pressed = false)); g.saveShow(g.stepIdx); } return localStorage.getItem('bumper36.resume'); }); }
  await page.evaluate(() => localStorage.setItem('bumper36.show', 'ep2')); await page.reload(); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 }); await sleep(1500);
  const r1 = await page.evaluate(() => ({ show: window.__b36.show, resume: document.getElementById('tResume')?.textContent, ep: document.querySelector('#title .t-ep')?.textContent }));
  ok('reload opens the saved episode', s0 === 'ep1' && !!saved && r1.show === 'ep1' && /201/.test(r1.resume || ''), { s0, saved: !!saved, ...r1 });
  await page.keyboard.press('KeyR'); await sleep(2500);
  const r2 = await page.evaluate(() => ({ state: window.__b36.state, show: window.__b36.show, live: window.__b36.game.live, first: window.__b36.game.firstShow, n2: window.__b36.game.night2 }));
  ok('R resumes 201', r2.state === 'play' && r2.show === 'ep1' && r2.live && !r2.n2, r2);
  await ctx.close(); }
ok('no page errors', R.errors.length === 0, R.errors);
fs.writeFileSync('test-out/night/night.json', JSON.stringify(R, null, 1)); console.log('NIGHTCHECK ' + Object.values(R.checks).filter(c => c.pass).length + '/' + Object.keys(R.checks).length);
await browser.close(); srv.close();
