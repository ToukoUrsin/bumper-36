// round D: frame times a judge sees, as shipped (test build hooks only read them). Per build (site dir, optional query after '?'):
// the title, play on the air with the bot, the closing line and the paper hand-off; a table picture is a WebGL draw (view.draws),
// timed at the animation frame it lands in. Reports mean pictures/s and the p50/p90/max picture interval (ms); a play screenshot.
// node tools/perf-d.mjs site[?query],other[?query] [WxH] [secs]   (each build in its own browser, one after the other, same host)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { chromium } from 'playwright';
const [LIST = 'site', SIZE = '1366x768', SECS = '10'] = process.argv.slice(2); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const rd = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const cg = () => { const o = {}; for (const l of rd('/sys/fs/cgroup/cpu.stat').split('\n')) { const [k, v] = l.split(' '); if (k) o[k] = +v; } return o; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
/** round F: CPU seconds used so far by every browser process (utime + stime from /proc, 100 ticks a second): over a sample, cores = CPU s / wall s */
const browserCpu = () => { let t = 0; for (const p of fs.readdirSync('/proc')) { if (!/^\d+$/.test(p)) continue; try { const s = fs.readFileSync('/proc/' + p + '/stat', 'utf8'); const comm = s.slice(s.indexOf('(') + 1, s.lastIndexOf(')')); if (!/chrom|headless/i.test(comm)) continue; const f = s.slice(s.lastIndexOf(')') + 2).split(' '); t += (+f[11] + +f[12]) / 100; } catch { /* gone */ } } return t; };
const cpuOf = async (fn) => { const c0 = browserCpu(), w0 = Date.now(); const r = await fn(); r.cores = +((browserCpu() - c0) / ((Date.now() - w0) / 1000)).toFixed(2); return r; };
fs.mkdirSync('test-out/perf-d', { recursive: true }); const all = [];
for (const item of LIST.split(',')) {
  const [sited, qs = ''] = item.split('?'); const SITE = path.resolve(sited); const tag = ((sited === 'site' ? '' : path.basename(path.dirname(path.resolve(sited))) + '-') + path.basename(sited) + (qs ? '-' + qs : '')).replace(/[^a-z0-9-]+/gi, '_');   // (round L: the parent dir too: ab/v2-28-src/site and site wrote the same file)
  const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const errs = [], cons = []; const page = await browser.newPage({ viewport: { width: W, height: H } }); page.on('pageerror', e => errs.push(String(e).slice(0, 300))); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') cons.push(m.text().slice(0, 200)); });
  const sample = secs => page.evaluate(secs => new Promise(r => { const v = window.__b36.view; const ts = [], ra = []; let dl = v.draws, t0 = 0;
    const f = t => { t0 ||= t; ra.push(t); if (v.draws !== dl) { dl = v.draws; ts.push(t); } if (t - t0 < secs * 1000) requestAnimationFrame(f); else {
      const st = a => { const iv = a.slice(1).map((t, i) => t - a[i]).sort((x, y) => x - y); if (!iv.length) return null; const q = p => +iv[Math.min(iv.length - 1, Math.floor(p * iv.length))].toFixed(1); return { fps: +(1000 * iv.length / (a.at(-1) - a[0])).toFixed(1), meanMs: +((a.at(-1) - a[0]) / iv.length).toFixed(1), p50: q(0.5), p90: q(0.9), max: Math.round(iv.at(-1)), over100: iv.filter(x => x > 100).length, n: iv.length }; };
      r({ table: st(ts), page: st(ra), sc: v.scStats ? { ...v.scStats } : null, scWhy: window.__scWhy || null, perf: window.__perf, balls: window.__b36.game?.sim?.balls?.length ?? 0, flags: [...(window.__b36.game?.flags || [])], mb: !!window.__b36.game?.multiball, hold: !!v.titleHold }); } };   // (round F: what was on the table during the sample)
    requestAnimationFrame(f); }), secs);
  const R = { build: item };
  try {
    await page.goto('http://127.0.0.1:' + port + '/?show=ep1' + (qs ? '&' + qs : '')); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(16000);   // (round F: 16 s, was 7: the held title (software GL) starts once its probe is done, about 10-15 s after ready)
    let c0 = cg(); R.title = await cpuOf(() => sample(+SECS)); let c1 = cg(); R.title.thr = +((c1.nr_throttled - c0.nr_throttled) / Math.max(1, c1.nr_periods - c0.nr_periods)).toFixed(2);
    await page.screenshot({ path: 'test-out/perf-d/' + tag + '-title.png' });
    await page.keyboard.press('Space'); await sleep(500); await page.evaluate(() => { window.__b36.game.bot = true; window.__b36.game.skipRehearsal(); });
    await page.waitForFunction(() => document.documentElement.classList.contains('quiet'), null, { timeout: 40000 }).catch(() => {}); await sleep(2000);
    c0 = cg(); R.play = await cpuOf(() => sample(+SECS)); c1 = cg(); R.play.thr = +((c1.nr_throttled - c0.nr_throttled) / Math.max(1, c1.nr_periods - c0.nr_periods)).toFixed(2);
    await page.screenshot({ path: 'test-out/perf-d/' + tag + '-play.png' });
    // the closing and the paper: every animation frame from the sign-off to 3 s after the paper
    await page.evaluate(() => { window.__fr = []; let last = performance.now(); const v = window.__b36.view; let d = v.draws; const f = t => { const nd = v.draws !== d; d = v.draws; window.__fr.push([Math.round(t), +(t - last).toFixed(1), window.__b36.state, window.__b36.game.finale?.phase || (window.__b36.game.closing ? 'close' : ''), nd ? 1 : 0]); last = t; if (window.__fr.length < 30000) requestAnimationFrame(f); }; requestAnimationFrame(f); window.__b36.game.signOffEarly(); });
    await page.waitForFunction(() => window.__b36.state === 'paper', null, { timeout: 150000 }).catch(() => {}); await sleep(3000);
    const fr = await page.evaluate(() => window.__fr); const iP = fr.findIndex(x => x[2] === 'paper');
    const fin = fr.filter(x => x[3] && x[2] === 'play'); const pics = fin.filter(x => x[4]);
    const ivs = []; for (let i = 1; i < pics.length; i++) ivs.push(pics[i][0] - pics[i - 1][0]); ivs.sort((a, b) => a - b);
    R.closing = { secs: fin.length ? +((fin.at(-1)[0] - fin[0][0]) / 1000).toFixed(1) : 0, fps: pics.length > 1 ? +(1000 * (pics.length - 1) / (pics.at(-1)[0] - pics[0][0])).toFixed(1) : null, p50: ivs.length ? ivs[Math.floor(ivs.length * 0.5)] : null, p90: ivs.length ? ivs[Math.floor(ivs.length * 0.9)] : null, max: ivs.length ? ivs.at(-1) : null };
    const around = iP >= 0 ? fr.slice(Math.max(0, iP - 60), iP + 180) : [];
    R.paper = { reached: iP >= 0, maxMs: Math.max(0, ...around.map(x => x[1])), over150: around.filter(x => x[1] > 150).length, over100: around.filter(x => x[1] > 100).length, long: iP >= 0 ? around.filter(x => x[1] > 100).map(x => [x[0] - fr[iP][0], Math.round(x[1]), x[2], x[3]]) : [] };
  } catch (e) { R.err = String(e).slice(0, 300); }
  R.errs = errs.slice(0, 5); R.console = [...new Set(cons)].slice(0, 5); R.readUsage = cons.filter(c => /READ-usage/.test(c)).length;
  console.log('PERFD ' + JSON.stringify(R)); all.push(R);
  await browser.close(); srv.close();
}
const OUTJ = JSON.stringify({ size: SIZE, cpus: os.cpus().length, cpuMax: rd('/sys/fs/cgroup/cpu.max').trim(), date: new Date().toISOString(), runs: all }, null, 1); fs.writeFileSync('test-out/perf-d/perf-d.json', OUTJ); fs.writeFileSync('test-out/perf-d/perf-d-' + Date.now() + '.json', OUTJ);
process.exit(0);
