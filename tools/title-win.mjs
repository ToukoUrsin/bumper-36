// round O: where the 1920 title's first seconds go on SwiftShader: a Chrome trace from load; per window, page frames, table pictures, cache builds,
// each thread's busy ms, its biggest event names by total time, and the DOM paints. node tools/title-win.mjs site[?q] [WxH] [secs]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [ITEM = 'site', SIZE = '1920x1080', SECS = '9'] = process.argv.slice(2); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const [sited, qs = ''] = ITEM.split('?'); const SITE = path.resolve(sited);
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.addInitScript(() => { window.__rf = []; const f = t => { const v = window.__b36 && window.__b36.view; window.__rf.push([t, v ? v.draws : -1, v && v.scStats ? v.scStats.builds : -1, v && v.scStats ? v.scStats.direct : -1]); requestAnimationFrame(f); }; requestAnimationFrame(f); });
await browser.startTracing(page, { categories: ['toplevel', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'gpu', 'viz', 'cc', 'blink', 'v8'] });
await page.goto('http://127.0.0.1:' + port + '/' + (qs ? '?' + qs : ''), { waitUntil: 'load' });
const mark = await page.evaluate(() => { console.timeStamp('B36MARK'); return performance.now(); });
const CLICK = +(process.env.CLICKAT || 0); if (CLICK) { await sleep(CLICK); try { await page.getByRole('button', { name: /on the air/i }).first().click({ timeout: 3000 }); } catch { await page.keyboard.press('Space'); } await sleep(Math.max(0, +SECS * 1000 - CLICK)); } else await sleep(+SECS * 1000);
const pg = await page.evaluate(() => ({ rf: window.__rf, marks: window.__marks || [], whys: window.__scWhy || {}, sc: window.__b36 && window.__b36.view.scStats }));
const buf = await browser.stopTracing(); const T = JSON.parse(buf.toString()); const evs = T.traceEvents || T;
const tn = {}, pn = {}; for (const e of evs) { if (e.ph === 'M' && e.name === 'thread_name') tn[e.pid + ':' + e.tid] = e.args.name; if (e.ph === 'M' && e.name === 'process_name') pn[e.pid] = e.args.name; }
const mk = evs.find(e => e.name === 'TimeStamp' && e.args?.data?.message === 'B36MARK'); if (!mk) { console.log('no mark'); process.exit(1); }
const toTr = t => mk.ts + (t - mark) * 1000; const X = evs.filter(e => e.ph === 'X' && e.dur > 0);
const thName = e => String(pn[e.pid] || e.pid).replace(/ Process/, '') + '/' + (tn[e.pid + ':' + e.tid] || e.tid);
const isTop = n => n === 'ThreadControllerImpl::RunTask' || n === 'RunTask' || n === 'ThreadPool_RunTask';
console.log('TITLEWIN ' + ITEM + ' ' + SIZE + ' whys ' + JSON.stringify(pg.whys) + ' sc ' + JSON.stringify(pg.sc && { builds: pg.sc.builds, direct: pg.sc.direct, pics: pg.sc.pics, live: pg.sc.live, cached: pg.sc.cached, liveNames: pg.sc.liveNames }).slice(0, 600));
console.log('  MARKS ' + pg.marks.map(m => Math.round(m[0] - mark) + ':' + m.slice(1).join('=')).join(' '));
const cdp = await page.context().newCDPSession(page); await cdp.send('DOM.enable'); await cdp.send('DOM.getDocument', { depth: -1 }); const nodeNm = {};
const nodeName = async id => { if (nodeNm[id] !== undefined) return nodeNm[id]; let s = String(id); try { const d = await cdp.send('DOM.describeNode', { backendNodeId: +id }); const n = d.node; const at = n.attributes || []; const g = q => { const i = at.indexOf(q); return i >= 0 ? at[i + 1] : ''; }; s = n.nodeName + (g('id') ? '#' + g('id') : '') + (g('class') ? '.' + g('class').split(' ').slice(0, 2).join('.') : ''); } catch {} return (nodeNm[id] = s); };
const WINS = process.env.WINS ? JSON.parse(process.env.WINS) : [[0, 1500], [1500, 3000], [3000, 4500], [4500, 6000], [6500, 8500]];
for (const [a0, b0] of WINS) {
  const a = toTr(a0), b = toTr(b0); const rf = pg.rf.filter(r => r[0] - mark > a0 && r[0] - mark <= b0); const f0 = rf[0] || [0, 0, 0, 0], f1 = rf[rf.length - 1] || f0;
  const busy = {}; for (const e of X) { if (!isTop(e.name)) continue; const s = Math.max(a, e.ts), f = Math.min(b, e.ts + e.dur); if (f > s) { const k = thName(e); busy[k] = (busy[k] || 0) + (f - s) / 1000; } }
  const big = {}; for (const e of X) { if (isTop(e.name) || e.dur < 1000) continue; const s = Math.max(a, e.ts), f = Math.min(b, e.ts + e.dur); if (f > s) { const k = thName(e).split('/')[1] + '|' + e.name; big[k] = (big[k] || 0) + (f - s) / 1000; } }
  const paints = {}; for (const e of X) { if (e.name !== 'Paint' || e.ts < a || e.ts > b) continue; const k = await nodeName(e.args?.data?.nodeId || e.args?.data?.layerId || 0); const c = e.args?.data?.clip || []; const ar = c.length >= 8 ? Math.abs((c[2] - c[0]) * (c[5] - c[3])) : 0; const p = paints[k] || (paints[k] = [0, 0, 0]); p[0]++; p[1] += ar / 1000; p[2] += e.dur / 1000; }
  console.log('  WIN ' + a0 / 1000 + '-' + b0 / 1000 + 's frames ' + rf.length + ' (' + (rf.length * 1000 / (b0 - a0)).toFixed(1) + ' fps) pics ' + (f1[1] - f0[1]) + ' builds ' + (f1[2] - f0[2]) + ' direct ' + (f1[3] - f0[3]));
  console.log('    busy: ' + Object.entries(busy).filter(x => x[1] > 15).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, v]) => k + ' ' + Math.round(v)).join(' ; '));
  console.log('    top: ' + Object.entries(big).sort((x, y) => y[1] - x[1]).slice(0, 26).map(([k, v]) => k + ' ' + Math.round(v)).join(' ; '));
  console.log('    paints: ' + Object.entries(paints).sort((x, y) => y[1][1] - x[1][1]).slice(0, 10).map(([k, v]) => k + ' x' + v[0] + ' ' + v[1].toFixed(0) + 'kpx ' + v[2].toFixed(0) + 'ms').join(' ; '));
}
await browser.close(); srv.close(); process.exit(0);
