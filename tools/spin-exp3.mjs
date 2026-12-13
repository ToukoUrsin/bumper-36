// round D: CPU per table picture, unthrottled (the table drawn every Nth frame), for builds/queries in turn, in play on the air.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [LIST = 'site?nocache,site'] = process.argv.slice(2);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const rd = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const cg = () => { const o = {}; for (const l of rd('/sys/fs/cgroup/cpu.stat').split('\n')) { const [k, v] = l.split(' '); if (k) o[k] = +v; } return o; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
for (const item of LIST.split(',')) { const [sited, qs = ''] = item.split('?'); const SITE = path.resolve(sited);
  const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  await page.goto('http://127.0.0.1:' + port + '/?show=ep1' + (qs ? '&' + qs : '')); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(2500);
  const meas = async (label, every) => { await page.evaluate(n => { const v = window.__b36.view; if (!v.__o) { v.__o = v.setRenderEvery; v.setRenderEvery = () => {}; } v.renderEvery = n; }, every); await sleep(800);
    const c0 = cg(); const s = await page.evaluate(async () => { const v = window.__b36.view; const d0 = v.draws; let n = 0; const t0 = performance.now(); await new Promise(r => { const f = t => { n++; if (t - t0 < 4000) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); }); const dt = (performance.now() - t0) / 1000; return { fps: +(n / dt).toFixed(1), dps: +((v.draws - d0) / dt).toFixed(1), dt, sc: v.scStats ? { ...v.scStats } : null }; });
    const c1 = cg(); const cpu = (c1.usage_usec - c0.usage_usec) / 1000 / s.dt; console.log('EXP3 ' + JSON.stringify({ build: item, label, every, fps: s.fps, dps: s.dps, cpuMsPerSec: Math.round(cpu), thr: +((c1.nr_throttled - c0.nr_throttled) / Math.max(1, c1.nr_periods - c0.nr_periods)).toFixed(2), sc: s.sc })); return { cpu, dps: s.dps }; };
  const t0 = await meas('title off', 100000); const t6 = await meas('title every 6', 6); console.log('PERPIC ' + item + ' title ' + Math.round((t6.cpu - t0.cpu) / Math.max(0.1, t6.dps)) + ' ms');
  await page.evaluate(() => { const v = window.__b36.view; v.setRenderEvery = v.__o; delete v.__o; });
  await page.keyboard.press('Space'); await sleep(500); await page.evaluate(() => { window.__b36.game.bot = true; window.__b36.game.skipRehearsal(); });
  await page.waitForFunction(() => document.documentElement.classList.contains('quiet'), null, { timeout: 40000 }).catch(() => {}); await sleep(2000);
  const p0 = await meas('play off', 100000); const p6 = await meas('play every 6', 6); console.log('PERPIC ' + item + ' play ' + Math.round((p6.cpu - p0.cpu) / Math.max(0.1, p6.dps)) + ' ms (base ' + Math.round(p0.cpu) + ' ms/s)');
  await browser.close(); srv.close(); }
process.exit(0);
