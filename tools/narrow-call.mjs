// round P (u28: on a 390 px phone the rehearsal's "COWBELL · THE WRONG ONE · SHOOT IT" pill covered the middle of the playfield): the rehearsal's
// red call and the first gold call on air at phone sizes and one desktop size: how much of the table the callout covers (px2), and where the call's words are
// (the top panel's cue row). node tools/narrow-call.mjs [site] [sizes]. NARROWCALL line per size; screenshots in test-out/narrow/.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITED = 'site', SIZES = '390x844,430x932,844x390,1366x768'] = process.argv.slice(2); const SITE = path.resolve(SITED); const OUT = path.resolve('test-out/narrow'); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms)); let bad = 0;
const look = page => page.evaluate(() => { const v = window.__b36.view, co = document.getElementById('callout'), f = v.fit; const r = co.getBoundingClientRect(); const shown = !co.classList.contains('hidden') && getComputedStyle(co).display !== 'none' && getComputedStyle(co).visibility !== 'hidden';
  const tb = [f.ax, f.ay, f.ax + f.aw, f.ay + f.ah]; const ov = shown ? Math.max(0, Math.min(r.right, tb[2]) - Math.max(r.left, tb[0])) * Math.max(0, Math.min(r.bottom, tb[3]) - Math.max(r.top, tb[1])) : 0;
  const cue = document.getElementById('cue'), cr = cue.getBoundingClientRect(), cueTxt = (document.getElementById('cueProp')?.textContent || '') + ' ' + (document.getElementById('cueSub')?.textContent || '');
  const cueShown = getComputedStyle(cue).display !== 'none' && getComputedStyle(cue).visibility !== 'hidden' && cr.height > 4;
  return { cls: co.className, shown, rect: [r.left, r.top, r.width, r.height].map(Math.round), overTable: Math.round(ov), cue: cueShown ? cueTxt.trim() : '(cue row hidden)', cueRect: [cr.left, cr.top, cr.width, cr.height].map(Math.round), table: tb.map(Math.round), html: document.documentElement.className }; });
for (const sz of SIZES.split(',')) { const [w, h] = sz.split('x').map(Number); const narrow = w < 600 || h > w * 1.15;
  const page = await browser.newPage({ viewport: { width: w, height: h }, isMobile: w < 600, hasTouch: w < 600 }); const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await page.goto('http://localhost:' + port + '/?show=ep1'); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await sleep(1500);
  await page.keyboard.press('Space'); await page.evaluate(() => { window.__b36.game.bot = true; });
  const got = await page.waitForFunction(() => { const g = window.__b36.game; return !!(g.active && !g.active.done && g.active.st.demo) && !document.getElementById('callout').classList.contains('hidden'); }, null, { timeout: 90000 }).then(() => true, () => false);
  await sleep(700); const reh = got ? await look(page) : null; await page.screenshot({ path: OUT + '/reh-' + sz + '.png' });
  await page.evaluate(() => { const g = window.__b36.game; g.skipRehearsal(); });
  const got2 = await page.waitForFunction(() => { const g = window.__b36.game; return g.live && !!(g.active && !g.active.done && !g.active.st.pre) && !document.getElementById('callout').classList.contains('hidden'); }, null, { timeout: 90000 }).then(() => true, () => false);
  await sleep(500); const air = got2 ? await look(page) : null; await page.screenshot({ path: OUT + '/air-' + sz + '.png' });
  const fail = [];
  if (!reh) fail.push('no rehearsal red call seen');
  if (narrow) for (const [k, o] of [['reh', reh], ['air', air]]) if (o && !/quiet/.test(o.html) && o.overTable > 900) fail.push(k + ' callout covers ' + o.overTable + ' px2 of the table');
  if (narrow && reh && !/WRONG ONE/.test(reh.cue)) fail.push('rehearsal call words not in the cue row: ' + reh.cue);
  bad += fail.length;
  console.log('NARROWCALL ' + sz + (narrow ? ' narrow' : '') + ' ' + (fail.length ? 'FAIL ' + fail.join('; ') : 'PASS') + ' | reh ' + JSON.stringify(reh) + ' | air ' + JSON.stringify(air) + ' | errs ' + errs.length + ' ' + errs.slice(0, 2).join(' / '));
  await page.close(); }
await browser.close(); srv.close(); console.log('NARROWCALL ' + (bad ? 'FAIL ' + bad : 'ALL PASS')); process.exit(bad ? 1 : 0);
