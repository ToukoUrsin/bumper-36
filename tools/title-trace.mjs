// round L: the title's long frame at 1920 on SwiftShader (one 550-800 ms frame with no JS in it, ~5 s after load): a Chrome trace from before the
// page loads through SECS s of the title; every animation-frame gap over GAP ms is listed with each thread's busy ms inside it, its biggest events,
// the DOM paints in the 300 ms before it and the view's marks. node tools/title-trace.mjs site[?query] [WxH] [secs] [gap]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [ITEM = 'site', SIZE = '1920x1080', SECS = '16', GAP = '200'] = process.argv.slice(2); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const [sited, qs = ''] = ITEM.split('?'); const SITE = path.resolve(sited); fs.mkdirSync('test-out/title-trace', { recursive: true });
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await page.addInitScript(() => { window.__tf = []; let last = 0; const f = t => { if (last && t - last > 45) window.__tf.push([t, t - last]); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
  window.__loaf = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__loaf.push([e.startTime, e.duration, e.renderStart, e.styleAndLayoutStart, (e.scripts || []).map(x => x.invoker + ':' + Math.round(x.duration)).slice(0, 3).join(' ')]); }).observe({ type: 'long-animation-frame', buffered: true }); } catch {} });
await browser.startTracing(page, { categories: ['toplevel', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.frame', 'gpu', 'viz', 'cc', 'blink', 'benchmark', 'disabled-by-default-gpu.service', 'disabled-by-default-cc.debug.scheduler.frames', 'v8'] });
await page.goto('http://127.0.0.1:' + port + '/?show=ep1' + (qs ? '&' + qs : '')); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
const mark = await page.evaluate(() => { console.timeStamp('B36MARK'); return performance.now(); });
await sleep(+SECS * 1000);
const pg = await page.evaluate(() => ({ tf: window.__tf, loaf: window.__loaf, marks: (window.__marks || []).concat((window.__warmT || []).map(w => [w[0], 'wT ' + w[2] + ' ' + w[1] + 'ms +' + w[3]])).sort((a, b) => a[0] - b[0]), hold: window.__hold || [], sz: window.__sz || [], perf: window.__perf, boot: window.__boot }));
const cdp = await page.context().newCDPSession(page); let lay = null; cdp.on('LayerTree.layerTreeDidChange', e => { if (e.layers) lay = e.layers; }); await cdp.send('LayerTree.enable'); await sleep(800);
const buf = await browser.stopTracing(); const T = JSON.parse(buf.toString()); const evs = T.traceEvents || T;
const tn = {}, pn = {}; for (const e of evs) { if (e.ph === 'M' && e.name === 'thread_name') tn[e.pid + ':' + e.tid] = e.args.name; if (e.ph === 'M' && e.name === 'process_name') pn[e.pid] = e.args.name; }
const mk = evs.find(e => e.name === 'TimeStamp' && e.args?.data?.message === 'B36MARK'); if (!mk) { console.log('no mark'); process.exit(1); }
const toTr = t => mk.ts + (t - mark) * 1000; const X = evs.filter(e => e.ph === 'X' && e.dur > 0);
const thName = e => String(pn[e.pid] || e.pid).replace(/ Process/, '') + '/' + (tn[e.pid + ':' + e.tid] || e.tid);
const isTop = n => n === 'ThreadControllerImpl::RunTask' || n === 'RunTask' || n === 'ThreadPool_RunTask';
const top = X.filter(e => isTop(e.name));
const busyIn = (a, b) => { const o = {}; for (const e of top) { const s = Math.max(a, e.ts), f = Math.min(b, e.ts + e.dur); if (f > s) { const k = thName(e); o[k] = (o[k] || 0) + (f - s) / 1000; } } return Object.entries(o).filter(x => x[1] > 20).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, v]) => k + ' ' + Math.round(v)); };
const bigIn = (a, b) => { const o = {}; for (const e of X) { if (isTop(e.name) || e.dur < 15000) continue; const s = Math.max(a, e.ts), f = Math.min(b, e.ts + e.dur); if (f > s) { const k = thName(e) + ' | ' + e.name + (e.args?.data?.url ? ' ' + String(e.args.data.url).split('/').pop() : '') + (e.args?.data?.type ? ' ' + e.args.data.type : ''); o[k] = Math.max(o[k] || 0, e.dur / 1000); } } return Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, 14).map(([k, v]) => k + ' ' + Math.round(v)); };
const nodeNm = {}; await cdp.send('DOM.enable'); await cdp.send('DOM.getDocument', { depth: -1 });
const nodeName = async id => { if (nodeNm[id] !== undefined) return nodeNm[id]; let s = String(id); try { const d = await cdp.send('DOM.describeNode', { backendNodeId: +id }); const n = d.node; const at = n.attributes || []; const g = q => { const i = at.indexOf(q); return i >= 0 ? at[i + 1] : ''; }; s = n.nodeName + (g('id') ? '#' + g('id') : '') + (g('class') ? '.' + g('class').split(' ').slice(0, 3).join('.') : ''); } catch {} return (nodeNm[id] = s); };
const PA = X.filter(e => e.name === 'Paint' && e.args?.data);
const paintsIn = async (a, b) => { const o = {}; for (const e of PA) { if (e.ts + e.dur < a || e.ts > b) continue; const d = e.args.data; const c = d.clip || []; const ar = c.length >= 8 ? Math.abs((c[2] - c[0]) * (c[5] - c[3])) : 0; const k = await nodeName(d.nodeId || d.layerId || 0); const q = o[k] || (o[k] = [0, 0, 0]); q[0]++; q[1] += ar; q[2] += e.dur / 1000; } return Object.entries(o).sort((x, y) => y[1][1] - x[1][1]).slice(0, 8).map(([k, v]) => k + ' x' + v[0] + ' ' + (v[1] / 1e3).toFixed(0) + 'kpx ' + v[2].toFixed(0) + 'ms'); };
const imgIn = (a, b) => X.filter(e => /Decode|ImageDecode|Rasterize|RasterTask|TileManager|UploadImage|GpuImageDecode/i.test(e.name) && e.ts < b && e.ts + e.dur > a && e.dur > 5000).slice(0, 12).map(e => thName(e) + ' ' + e.name + ' ' + Math.round(e.dur / 1000));
console.log('TITLETRACE ' + ITEM + ' ' + SIZE + ' frames>45ms ' + pg.tf.length + ' perf ' + JSON.stringify(pg.perf) + ' errs ' + errs.length);
console.log('  MARKS ' + pg.marks.map(m => Math.round(m[0] - mark) + ':' + m.slice(1).join('=')).join(' ') + ' | HOLD ' + pg.hold.map(h => { const [t, ...r] = String(h).split(' '); return Math.round(+t - mark) + ':' + r.join(' ').slice(0, 40); }).join(' ; '));
console.log('  SZ ' + pg.sz.map(s => Math.round(s[0] - mark) + ':' + s[1] + ':' + s[2]).join(' ; ').slice(0, 1200));
for (const [t, dt] of pg.tf.filter(x => x[1] > +GAP)) { const a = toTr(t - dt), b = toTr(t);
  const lf = pg.loaf.filter(l => l[0] < t && l[0] + l[1] > t - dt).map(l => 'loaf ' + Math.round(l[1]) + ' render ' + Math.round(l[0] + l[1] - l[2]) + ' ' + l[4]).join(' ; ');
  console.log('  GAP at ' + Math.round(t - mark) + ' ms: ' + Math.round(dt) + ' ms | ' + lf);
  console.log('    busy: ' + busyIn(a, b).join(' ; '));
  console.log('    big: ' + bigIn(a, b).join(' ; '));
  console.log('    img: ' + imgIn(a, b).join(' ; '));
  console.log('    paints(-300ms): ' + (await paintsIn(a - 300000, b)).join(' ; ')); }
const rows = []; for (const l of lay || []) { if (!(l.width * l.height > 0)) continue; let node = ''; if (l.backendNodeId) node = await nodeName(l.backendNodeId); rows.push([node || l.layerId, Math.round(l.width) + 'x' + Math.round(l.height), l.drawsContent ? 'draws' : '-', 'paints ' + (l.paintCount || 0)]); }
rows.sort((a, b) => { const ar = s => s[1].split('x').reduce((p, q) => p * q, 1); return ar(b) - ar(a); });
console.log('  LAYERS ' + rows.length + ': ' + rows.slice(0, 20).map(r => r.join(' ')).join(' ; '));
await browser.close(); srv.close(); process.exit(0);
