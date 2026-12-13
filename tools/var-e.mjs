// round E: one host, many variants: table pictures/s and page frames/s on the title and on the air (bot), for builds and query knobs,
// and with parts of the page hidden (CSS) to see what the compositor pays for. node tools/var-e.mjs [WxH] [secs] spec,spec,...
// spec: dir[?query][#css-selector-to-hide]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SIZE = '1366x768', SECS = '6', LIST = 'site'] = process.argv.slice(2); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const rd = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const cg = () => { const o = {}; for (const l of rd('/sys/fs/cgroup/cpu.stat').split('\n')) { const [k, v] = l.split(' '); if (k) o[k] = +v; } return o; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const servers = {};
const serve = async dir => { if (servers[dir]) return servers[dir]; const SITE = path.resolve(dir); const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); await new Promise(r => srv.listen(0, r)); return servers[dir] = srv.address().port; };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
for (const spec of LIST.split(',')) {
  const hi = spec.indexOf('#'), a = hi < 0 ? spec : spec.slice(0, hi), hide = hi < 0 ? '' : spec.slice(hi + 1); const [dir, qs = ''] = a.split('?'); const port = await serve(dir);
  const page = await browser.newPage({ viewport: { width: W, height: H } }); const cons = []; page.on('console', m => { if (/READ-usage/.test(m.text())) cons.push(1); });
  const sample = secs => page.evaluate(secs => new Promise(r => { const v = window.__b36.view; const ts = [], ra = []; let dl = v.draws, t0 = 0;
    const f = t => { t0 ||= t; ra.push(t); if (v.draws !== dl) { dl = v.draws; ts.push(t); } if (t - t0 < secs * 1000) requestAnimationFrame(f); else {
      const st = a => { const iv = a.slice(1).map((t, i) => t - a[i]).sort((x, y) => x - y); if (!iv.length) return null; const q = p => +iv[Math.min(iv.length - 1, Math.floor(p * iv.length))].toFixed(1); return { fps: +(1000 * iv.length / (a.at(-1) - a[0])).toFixed(1), p50: q(0.5), p90: q(0.9), max: Math.round(iv.at(-1)) }; };
      r({ t: st(ts), p: st(ra)?.fps, pr: window.__perf?.pr, aa: window.__aa ?? null, lbl: v.lblDraws }); } };
    requestAnimationFrame(f); }), secs);
  const R = { spec };
  try {
    await page.goto('http://127.0.0.1:' + port + '/?show=ep1' + (qs ? '&' + qs : '')); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
    if (hide) await page.addStyleTag({ content: hide.replace(/\+/g, ',') + '{visibility:hidden!important}' });
    await sleep(6000);
    let c0 = cg(); R.title = await sample(+SECS); let c1 = cg(); R.title.cpu = Math.round((c1.usage_usec - c0.usage_usec) / 1000 / +SECS); R.title.thr = +((c1.nr_throttled - c0.nr_throttled) / Math.max(1, c1.nr_periods - c0.nr_periods)).toFixed(2);
    await page.keyboard.press('Space'); await sleep(500); await page.evaluate(() => { window.__b36.game.bot = true; window.__b36.game.skipRehearsal(); });
    await page.waitForFunction(() => document.documentElement.classList.contains('quiet'), null, { timeout: 40000 }).catch(() => {}); await sleep(2000);
    c0 = cg(); R.play = await sample(+SECS); c1 = cg(); R.play.cpu = Math.round((c1.usage_usec - c0.usage_usec) / 1000 / +SECS); R.play.thr = +((c1.nr_throttled - c0.nr_throttled) / Math.max(1, c1.nr_periods - c0.nr_periods)).toFixed(2);
    R.read = cons.length;
  } catch (e) { R.err = String(e).slice(0, 200); }
  console.log('VAR ' + JSON.stringify(R)); await page.close();
}
await browser.close(); process.exit(0);
