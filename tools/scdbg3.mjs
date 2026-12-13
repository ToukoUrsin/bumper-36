import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const SITE = path.resolve('site'); const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const rd = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const cg = () => { const o = {}; for (const l of rd('/sys/fs/cgroup/cpu.stat').split('\n')) { const [k, v] = l.split(' '); if (k) o[k] = +v; } return o; };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
await page.goto('http://127.0.0.1:' + port + '/?show=ep1'); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(3000);

// the title's DOM: CPU with the table stopped, one part of the page hidden at a time
await page.evaluate(() => { const v = window.__b36.view; v.__sre = v.setRenderEvery; v.setRenderEvery = () => {}; v.renderEvery = 100000; });
const css = s => page.evaluate(s => { let e = document.getElementById('__x'); if (!e) { e = document.createElement('style'); e.id = '__x'; document.head.append(e); } e.textContent = s; }, s);
const meas = async (label) => { await sleep(700); const c0 = cg(); const t0 = Date.now(); const fps = await page.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = t => { n++; if (t - t0 < 3000) requestAnimationFrame(f); else r(n / 3); }; requestAnimationFrame(f); })); const c1 = cg(); const s = (Date.now() - t0) / 1000;
  console.log('DOM ' + JSON.stringify({ label, cpuMs: Math.round((c1.usage_usec - c0.usage_usec) / 1000 / s), thr: +((c1.nr_throttled - c0.nr_throttled) / Math.max(1, c1.nr_periods - c0.nr_periods)).toFixed(2), fps: +fps.toFixed(1) })); };

await meas('title base'); await css('body *:not(#root):not(#table):not(canvas){visibility:hidden!important}'); await meas('title noDom'); await css('');

const cvs0 = await page.evaluate(() => new Promise(r => { const P = CanvasRenderingContext2D.prototype; const cnt = {}; const orig = {}; const name = c => c.id || c.className || (c.parentElement ? (c.parentElement.id || c.parentElement.className) + '>canvas' : 'detached') ;
  for (const k of ['drawImage', 'fillRect', 'clearRect', 'putImageData', 'fill', 'stroke', 'fillText']) { orig[k] = P[k]; P[k] = function (...a) { const n = name(this.canvas) + ':' + this.canvas.width + 'x' + this.canvas.height; cnt[n] = (cnt[n] || 0) + 1; return orig[k].apply(this, a); }; }
  setTimeout(() => { for (const k in orig) P[k] = orig[k]; r(Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 15)); }, 3000); }));
console.log('CANVAS ' + JSON.stringify(cvs0));
await page.evaluate(() => { const v = window.__b36.view; v.setRenderEvery = v.__sre; });
await page.keyboard.press('Space'); await sleep(500); await page.evaluate(() => { window.__b36.game.bot = true; window.__b36.game.skipRehearsal(); });
await page.waitForFunction(() => document.documentElement.classList.contains('quiet'), null, { timeout: 40000 }).catch(() => {}); await sleep(2000);
await page.evaluate(() => { const v = window.__b36.view; v.__sre = v.setRenderEvery; v.setRenderEvery = () => {}; v.renderEvery = 100000; });
const ids = await page.evaluate(() => [...document.body.querySelectorAll('body > *, #root > *')].filter(e => getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden').map(e => e.id).filter(Boolean));
console.log('IDS ' + JSON.stringify(ids));
for (let rep = 0; rep < 2; rep++) { await meas('play base'); await css('body *:not(#root):not(#table):not(canvas){visibility:hidden!important}'); await meas('play noDom'); for (const id of ids) { await css('#' + id + '{visibility:hidden!important}'); await meas('play -' + id); } await css(''); }
const mut = await page.evaluate(() => new Promise(r => { let n = 0, attrs = {}; const mo = new MutationObserver(l => { for (const m of l) { n++; const k = m.type + ':' + (m.attributeName || '') + ':' + ((m.target.id ? '#' + m.target.id : '') || m.target.className || m.target.tagName); attrs[k] = (attrs[k] || 0) + 1; } }); mo.observe(document.body, { subtree: true, attributes: true, childList: true, characterData: true }); setTimeout(() => { mo.disconnect(); r({ n, top: Object.entries(attrs).sort((a, b) => b[1] - a[1]).slice(0, 20) }); }, 3000); }));
console.log('MUT ' + JSON.stringify(mut));

const cvs1 = await page.evaluate(() => new Promise(r => { const P = CanvasRenderingContext2D.prototype; const cnt = {}; const orig = {}; const name = c => c.id || c.className || (c.parentElement ? (c.parentElement.id || c.parentElement.className) + '>canvas' : 'detached') ;
  for (const k of ['drawImage', 'fillRect', 'clearRect', 'putImageData', 'fill', 'stroke', 'fillText']) { orig[k] = P[k]; P[k] = function (...a) { const n = name(this.canvas) + ':' + this.canvas.width + 'x' + this.canvas.height; cnt[n] = (cnt[n] || 0) + 1; return orig[k].apply(this, a); }; }
  setTimeout(() => { for (const k in orig) P[k] = orig[k]; r(Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 15)); }, 3000); }));
console.log('CANVAS ' + JSON.stringify(cvs1));
await browser.close(); srv.close(); process.exit(0);
