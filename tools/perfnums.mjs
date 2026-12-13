// round 20 (look): the frame rate a reader can be told. On the 4-vCPU software-GL cloud machine (drun daytona-large, SwiftShader), at
// 1366x768, the shipped page (the quality ladder and LITE on, as a visitor gets it): the title, play with the bot and the fire truck
// multiball. A frame is a new picture of the table (a WebGL draw, timed at the requestAnimationFrame it lands in); p50 is the median
// frame rate and p10 the rate the slowest tenth of frames run at. Writes numbers.json "perf" (the README and docs read it there).   node tools/perfnums.mjs [site=site] [WxH=1366x768] [secs=8]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { chromium } from 'playwright';
const [SITED = 'site', SIZE = '1366x768', SECS = '8'] = process.argv.slice(2); const SITE = path.resolve(SITED); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms)); const errs = [], cons = [];
const page = await browser.newPage({ viewport: { width: W, height: H } }); page.on('pageerror', e => errs.push(String(e).slice(0, 300))); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') cons.push(m.text().slice(0, 300)); });
const sample = secs => page.evaluate(secs => new Promise(r => { const ts = [], ra = []; const d0 = window.__b36.view.draws; let dl = d0, t0 = 0; const f = t => { t0 ||= t; ra.push(t); const dn = window.__b36.view.draws; if (dn !== dl) { dl = dn; ts.push(t); } if (t - t0 < secs * 1000 || ts.length < 3) requestAnimationFrame(f); else { const iv = ts.slice(1).map((t, i) => t - ts[i]).sort((a, b) => a - b); const q = p => iv[Math.min(iv.length - 1, Math.floor(p * iv.length))];
  const rv = ra.slice(1).map((t, i) => t - ra[i]).sort((a, b) => a - b), rq = p => rv[Math.min(rv.length - 1, Math.floor(p * rv.length))];
  r({ frames: iv.length, page: { p50: +(1000 / rq(0.5)).toFixed(1), p10: +(1000 / rq(0.9)).toFixed(1) }, p50: +(1000 / q(0.5)).toFixed(1), p10: +(1000 / q(0.9)).toFixed(1), mean: +(1000 * iv.length / (ts.at(-1) - ts[0])).toFixed(1), draws: +((window.__b36.view.draws - d0) / secs).toFixed(1), perf: window.__perf, balls: window.__b36.game?.sim?.balls?.length ?? 0 }); } }; requestAnimationFrame(f); }), secs);
const out = {};
await page.goto('http://127.0.0.1:' + port + '/?show=ep1'); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(3000);
out.title = await sample(+SECS); console.log('step title ' + JSON.stringify(out.title));
await page.keyboard.press('Space'); await sleep(500); out.titleMs = await page.evaluate(() => window.__titleMs ?? null); out.liteAtStart = await page.evaluate(() => !!window.__perf?.lite); console.log('step titleMs ' + out.titleMs); await page.evaluate(() => { window.__b36.game.bot = true; }); await sleep(6000);
out.play = await sample(+SECS); console.log('step play ' + JSON.stringify(out.play));
// round C: on the air with a ball in play (the quiet screen: no words, the backbox and the reel)
await page.evaluate(() => window.__b36.game.skipRehearsal()); await page.waitForFunction(() => document.documentElement.classList.contains('quiet'), null, { timeout: 30000 }).catch(() => {}); await sleep(2000);
out.air = await sample(+SECS); out.air.quiet = await page.evaluate(() => document.documentElement.classList.contains('quiet')); console.log('step air ' + JSON.stringify(out.air));
for (let i = 0; i < 8; i++) { await page.evaluate(() => window.__b36.game.startMultiball()); await sleep(1500); if (await page.evaluate(() => (window.__b36.game?.sim?.balls?.length ?? 0) >= 2)) break; }
out.multiball = await sample(+SECS); console.log('step multiball ' + JSON.stringify(out.multiball));
const gl = await page.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const e = c?.getExtension('WEBGL_debug_renderer_info'); return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; });
const perf = { what: 'new pictures of the table a second (WebGL draws, timed per animation frame), as shipped (quality chosen on the title, fixed in play); p50 = median, p10 = the rate of the slowest tenth of frames', size: SIZE, cpus: os.cpus().length + ' host cores, 4 vCPU quota (drun daytona-large)', gl: String(gl).slice(0, 120), date: new Date().toISOString().slice(0, 10) };
for (const k of ['title', 'play', 'air', 'multiball']) if (out[k]) perf[k] = { p50: out[k].p50, p10: out[k].p10, mean: out[k].mean, page: out[k].page, pr: +(out[k].perf?.pr ?? 0).toFixed(2), lite: !!out[k].perf?.lite, half: !!out[k].perf?.half, balls: out[k].balls };
perf.note = 'the title draws the table every fourth page frame on software GL by design (the menu itself runs at the page rate, title.page); play = the rehearsal ball 6 s after Space (as in v2-17); air = on the air with a ball in play; half = every other frame drawn; lite = the reduced-effects picture chosen on the title';
if (fs.existsSync('numbers.json')) { const n = JSON.parse(fs.readFileSync('numbers.json', 'utf8')); n.perf = perf; fs.writeFileSync('numbers.json', JSON.stringify(n, null, 1) + '\n'); }
console.log('PERF ' + JSON.stringify(perf)); console.log('ERRS', JSON.stringify(errs), 'CONSOLE', JSON.stringify(cons));
await browser.close(); srv.close(); process.exit(0);
