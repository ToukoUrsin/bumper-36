// round D: where a software-GL frame goes. Per-thread CPU (from /proc, every chrome thread incl. SwiftShader's workers), the cgroup's
// CPU quota and throttling, the page's own per-frame JS split (sim / scene update / GL draw submit / the rest), and a Chrome trace
// (exclusive time per event per thread) for N s of the title and N s of play on the air.   node tools/trace-d.mjs [site] [WxH] [secs] [query]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { chromium } from 'playwright';
const [SITED = 'site', SIZE = '1366x768', SECS = '10', QS = ''] = process.argv.slice(2); const SITE = path.resolve(SITED); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const rd = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const env = { cpus: os.cpus().length, cpuMax: rd('/sys/fs/cgroup/cpu.max').trim(), load: os.loadavg().map(x => +x.toFixed(1)) };
const EXTRA = (process.env.TD_ARGS || '').split(' ').filter(Boolean);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', ...EXTRA] });
const sleep = ms => new Promise(r => setTimeout(r, ms)); const errs = [], cons = [];
const page = await browser.newPage({ viewport: { width: W, height: H } }); page.on('pageerror', e => errs.push(String(e).slice(0, 300))); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') cons.push(m.text().slice(0, 200)); });
// ---- /proc: CPU ticks per chrome thread, grouped by process type and thread name
function procSnap() {
  const m = new Map();
  for (const pid of fs.readdirSync('/proc').filter(x => /^\d+$/.test(x))) {
    const cl = rd('/proc/' + pid + '/cmdline'); if (!/chrom|headless_shell/i.test(cl)) continue;
    const type = (/--type=([a-z-]+)/.exec(cl)?.[1]) || 'browser';
    let tids = []; try { tids = fs.readdirSync('/proc/' + pid + '/task'); } catch { continue; }
    for (const tid of tids) { const s = rd('/proc/' + pid + '/task/' + tid + '/stat'); const i = s.lastIndexOf(')'); if (i < 0) continue; const comm = s.slice(s.indexOf('(') + 1, i).replace(/\d+$/, '#'); const f = s.slice(i + 2).split(' '); const ticks = +f[11] + +f[12];
      const k = type + ':' + comm; const o = m.get(k) || { t: 0, n: 0 }; o.t += ticks; o.n++; m.set(k, o); m.set('tid:' + pid + '/' + tid, { t: ticks, k }); }
  }
  return m;
}
function procDiff(a, b, secs) {
  const g = {}; for (const [k, o] of b) { if (k.startsWith('tid:')) continue; const p = a.get(k); g[k] = { cores: +((o.t - (p?.t || 0)) / 100 / secs).toFixed(3), threads: o.n }; }
  const byType = {}; for (const [k, o] of Object.entries(g)) { const t = k.split(':')[0]; byType[t] = +((byType[t] || 0) + o.cores).toFixed(3); }
  const top = Object.entries(g).filter(([, o]) => o.cores >= 0.01).sort((x, y) => y[1].cores - x[1].cores).slice(0, 18);
  return { total: +Object.values(byType).reduce((s, x) => s + x, 0).toFixed(2), byType, top: Object.fromEntries(top) };
}
const cg = () => { const s = rd('/sys/fs/cgroup/cpu.stat'); const o = {}; for (const l of s.split('\n')) { const [k, v] = l.split(' '); if (k) o[k] = +v; } return o; };
const cgDiff = (a, b, secs) => ({ coresUsed: +(((b.usage_usec || 0) - (a.usage_usec || 0)) / 1e6 / secs).toFixed(2), throttledPeriods: (b.nr_throttled || 0) - (a.nr_throttled || 0), periods: (b.nr_periods || 0) - (a.nr_periods || 0), throttledMs: Math.round(((b.throttled_usec || 0) - (a.throttled_usec || 0)) / 1000) });
// ---- in the page: rAF intervals, table draws, and the frame's JS split (sim = game.update, render = view.render of which draw = the GL submit)
const inject = () => page.evaluate(() => {
  if (window.__td) return; const td = window.__td = { sim: 0, ren: 0, draw: 0, frame: 0, n: 0, on: false };
  const ra = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => ra(t => { if (!td.on) return cb(t); const a = performance.now(); cb(t); td.frame += performance.now() - a; td.n++; });
  const wrapV = () => { const v = window.__b36.view; if (v.__tdw) return; v.__tdw = 1; const r = v.render.bind(v), d = v.draw.bind(v);
    v.render = (...a) => { const t = performance.now(); r(...a); td.ren += performance.now() - t; }; v.draw = () => { const t = performance.now(); d(); td.draw += performance.now() - t; }; };
  td.wrap = () => { wrapV(); const g = window.__b36.game; if (g.__tdw) return; g.__tdw = 1; const u = g.update.bind(g); g.update = s => { const t = performance.now(); u(s); td.sim += performance.now() - t; }; };
  td.wrap();
});
const sample = secs => page.evaluate(secs => new Promise(r => { const td = window.__td; td.wrap(); td.sim = td.ren = td.draw = td.frame = 0; td.n = 0; td.on = true; const ts = [], ra = []; const v = window.__b36.view; const d0 = v.draws; let dl = d0, t0 = 0; const lt = []; let po = null;
  try { po = new PerformanceObserver(l => { for (const e of l.getEntries()) lt.push(e.duration); }); po.observe({ type: 'longtask' }); } catch { }
  const f = t => { t0 ||= t; ra.push(t); const dn = v.draws; if (dn !== dl) { dl = dn; ts.push(t); } if (t - t0 < secs * 1000) requestAnimationFrame(f); else { td.on = false; po?.disconnect();
    const st = a => { const iv = a.slice(1).map((t, i) => t - a[i]).sort((x, y) => x - y); if (!iv.length) return null; const q = p => +iv[Math.min(iv.length - 1, Math.floor(p * iv.length))].toFixed(1); return { n: iv.length, fps: +(1000 * iv.length / (a.at(-1) - a[0])).toFixed(1), meanMs: +((a.at(-1) - a[0]) / iv.length).toFixed(1), p50: q(0.5), p90: q(0.9), p99: q(0.99), max: +iv.at(-1).toFixed(0), over100: iv.filter(x => x > 100).length }; };
    const n = Math.max(1, td.n); r({ page: st(ra), table: st(ts), jsPerFrame: { frame: +(td.frame / n).toFixed(2), sim: +(td.sim / n).toFixed(2), sceneUpd: +((td.ren - td.draw) / n).toFixed(2), glSubmit: +(td.draw / n).toFixed(2), rest: +((td.frame - td.sim - td.ren) / n).toFixed(2), frames: td.n }, jsBusyPct: +(100 * td.frame / (secs * 1000)).toFixed(1), longTasks: { n: lt.length, ms: Math.round(lt.reduce((s, x) => s + x, 0)) }, perf: window.__perf, calls: v.renderer.info.render.calls, tris: v.renderer.info.render.triangles, canvas: [v.renderer.domElement.width, v.renderer.domElement.height], balls: window.__b36.game?.sim?.balls?.length ?? 0, state: window.__b36.state }); } };
  requestAnimationFrame(f); }), secs);
// ---- the trace: exclusive time per event name per thread
const CATS = ['toplevel', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.frame', 'blink', 'cc', 'gpu', 'viz', 'v8', 'v8.execute', 'benchmark', 'renderer.scheduler', 'disabled-by-default-gpu.service', 'disabled-by-default-gpu.decoder'];
function analyze(buf, secs) {
  const j = JSON.parse(buf.toString()); const ev = j.traceEvents || j; const pn = {}, tn = {};
  for (const e of ev) if (e.ph === 'M') { if (e.name === 'process_name') pn[e.pid] = e.args.name; if (e.name === 'thread_name') tn[e.pid + '/' + e.tid] = e.args.name; }
  const by = {};
  for (const e of ev) { if (e.ph !== 'X' && e.ph !== 'B' && e.ph !== 'E') continue; const k = e.pid + '/' + e.tid; (by[k] ||= []).push(e); }
  const out = {};
  for (const [k, list] of Object.entries(by)) {
    const name = (pn[k.split('/')[0]] || '?') + ' | ' + (tn[k] || k).replace(/\d+$/, '#');
    // rebuild complete events from B/E, then exclusive time via a stack sorted by start
    const xs = []; const open = [];
    for (const e of list.sort((a, b) => a.ts - b.ts)) { if (e.ph === 'X') xs.push({ n: e.name, s: e.ts, e: e.ts + (e.dur || 0) }); else if (e.ph === 'B') open.push(e); else if (e.ph === 'E') { const b = open.pop(); if (b) xs.push({ n: b.name, s: b.ts, e: e.ts }); } }
    xs.sort((a, b) => a.s - b.s || b.e - a.e); const ex = {}; const stack = []; let busy = 0; let cnt = {};
    for (const x of xs) { while (stack.length && stack.at(-1).e <= x.s) stack.pop(); if (stack.length) { const p = stack.at(-1); const ov = Math.min(p.e, x.e) - x.s; ex[p.n] = (ex[p.n] || 0) - ov; } else busy += x.e - x.s; ex[x.n] = (ex[x.n] || 0) + (x.e - x.s); cnt[x.n] = (cnt[x.n] || 0) + 1; stack.push(x); }
    const o = out[name] ||= { busyPct: 0, ex: {}, cnt: {} }; o.busyPct += busy / 1e4 / secs;
    for (const [n, t] of Object.entries(ex)) o.ex[n] = (o.ex[n] || 0) + t; for (const [n, c] of Object.entries(cnt)) o.cnt[n] = (o.cnt[n] || 0) + c;
  }
  const res = {};
  for (const [name, o] of Object.entries(out).sort((a, b) => b[1].busyPct - a[1].busyPct).slice(0, 12)) { if (o.busyPct < 1) continue;
    res[name] = { busyPct: +o.busyPct.toFixed(1), top: Object.entries(o.ex).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([n, t]) => n + ' ' + (t / 1000 / secs).toFixed(1) + 'ms/s x' + o.cnt[n]) }; }
  return res;
}
async function phase(label, secs) {
  await inject();
  const p0 = procSnap(), c0 = cg(); const s = await sample(secs); const p1 = procSnap(), c1 = cg();
  const R = { ...s, cpu: procDiff(p0, p1, secs), cgroup: cgDiff(c0, c1, secs) };
  console.log('PHASE ' + label + ' ' + JSON.stringify(R));
  if (process.env.TD_TRACE !== '0') { await browser.startTracing(page, { categories: CATS }); const s2 = await sample(secs); const buf = await browser.stopTracing(); const a = analyze(buf, secs);
    console.log('TRACE ' + label + ' ' + JSON.stringify({ page: s2.page, table: s2.table, jsPerFrame: s2.jsPerFrame, threads: a })); }
  return R;
}

await page.goto('http://127.0.0.1:' + port + '/?show=ep1'); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(4000);
await page.keyboard.press('Space'); await sleep(500); await page.evaluate(() => { window.__b36.game.bot = true; window.__b36.game.skipRehearsal(); });
await page.waitForFunction(() => document.documentElement.classList.contains('quiet'), null, { timeout: 40000 }).catch(() => {}); await sleep(2000);
await page.evaluate(() => { window.__fr = []; let last = performance.now(); const f = t => { window.__fr.push([Math.round(t), Math.round(t - last), window.__b36.state, window.__b36.game.finale?.phase || '']); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); window.__b36.game.signOffEarly(); });
await page.waitForFunction(() => window.__b36.game.finale?.phase === 'out' || window.__b36.state === 'paper', null, { timeout: 150000 }).catch(() => {});
const t0 = await page.evaluate(() => performance.now());
await browser.startTracing(page, { categories: CATS });
await page.waitForFunction(() => window.__b36.state === 'paper', null, { timeout: 60000 }).catch(() => {}); await sleep(1500);
const buf = await browser.stopTracing(); const t1 = await page.evaluate(() => performance.now());
const secs = (t1 - t0) / 1000; const a = analyze(buf, secs);
const fr = await page.evaluate(t0 => window.__fr.filter(x => x[0] >= t0), t0);
console.log('FRAMES ' + JSON.stringify(fr.filter(x => x[1] > 90)));
// the longest frames: what ran on the renderer main thread inside them
const j = JSON.parse(buf.toString()); const ev = j.traceEvents || j; const pn = {}, tn = {}; for (const e of ev) if (e.ph === 'M') { if (e.name === 'thread_name') tn[e.pid + '/' + e.tid] = e.args.name; }
const main = ev.filter(e => e.ph === 'X' && tn[e.pid + '/' + e.tid] === 'CrRendererMain' && e.dur > 20000).sort((x, y) => y.dur - x.dur).slice(0, 25).map(e => e.name + ' ' + Math.round(e.dur / 1000) + 'ms' + (e.args?.data?.functionName ? ' ' + e.args.data.functionName : '') + (e.args?.data?.url ? ' ' + String(e.args.data.url).slice(-30) + ':' + e.args.data.lineNumber : ''));
console.log('LONGMAIN ' + JSON.stringify(main));
const gpu = ev.filter(e => e.ph === 'X' && tn[e.pid + '/' + e.tid] === 'CrGpuMain' && e.dur > 20000).sort((x, y) => y.dur - x.dur).slice(0, 15).map(e => e.name + ' ' + Math.round(e.dur / 1000) + 'ms');
console.log('LONGGPU ' + JSON.stringify(gpu));
console.log('TRACE paper ' + JSON.stringify({ secs, threads: a }));
await browser.close(); srv.close(); process.exit(0);
