// round K: which compositor layers exist in play on SwiftShader, their size, what makes them layers, and how often each re-rasters (paintCount)
// over SECS s; also the trace's per-thread busy ms (viz, GPU main, raster) for the same seconds. node tools/layer-probe.mjs site[?q] WxH [secs] [phase=play|title]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [ITEM = 'site', SIZE = '1366x768', SECS = '5', PHASE = 'play'] = process.argv.slice(2); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const [sited, qs = ''] = ITEM.split('?'); const SITE = path.resolve(sited); fs.mkdirSync('test-out/layers', { recursive: true });
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto('http://127.0.0.1:' + port + '/?show=ep1' + (qs ? '&' + qs : '')); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(16000);
if (PHASE === 'play') { await page.keyboard.press('Space'); await sleep(500); await page.evaluate(() => { window.__b36.game.bot = true; window.__b36.game.skipRehearsal(); });
  await page.waitForFunction(() => document.documentElement.classList.contains('quiet'), null, { timeout: 40000 }).catch(() => {}); await sleep(3000); }
if (process.env.INJ) { await page.evaluate(process.env.INJ); await sleep(1500); }
const cdp = await page.context().newCDPSession(page); let last = null; cdp.on('LayerTree.layerTreeDidChange', e => { if (e.layers) last = e.layers; });
await cdp.send('LayerTree.enable'); await sleep(800); const first = last;
const tf = 'test-out/layers/trace-' + SIZE + '.json';
await browser.startTracing(page, { path: tf, categories: ['toplevel', 'cc', 'gpu', 'viz', 'disabled-by-default-viz.quads'] });
const fr = await page.evaluate(secs => new Promise(r => { const v = window.__b36.view; let n = 0, d0 = v.draws, t0 = 0; const f = t => { t0 ||= t; n++; if (t - t0 < secs * 1000) requestAnimationFrame(f); else r({ fps: +(1000 * n / (t - t0)).toFixed(1), tbl: +(1000 * (v.draws - d0) / (t - t0)).toFixed(1), pr: window.__perf?.pr, hz: window.__softHz }); }; requestAnimationFrame(f); }), +SECS);
await browser.stopTracing(); await sleep(300); const end = last;
const pc0 = new Map((first || []).map(l => [l.layerId, l.paintCount || 0]));
const rows = [];
for (const l of end || []) { if (!l.drawsContent && !(l.width * l.height > 0 && l.backendNodeId)) continue; let reasons = [];
  try { const cr = await cdp.send('LayerTree.compositingReasons', { layerId: l.layerId }); reasons = cr.compositingReasonIds || cr.compositingReasons || []; } catch {}
  let node = ''; if (l.backendNodeId) { try { const d = await cdp.send('DOM.describeNode', { backendNodeId: l.backendNodeId }); const n = d.node; node = n.localName + (n.attributes ? (() => { const a = n.attributes; const o = []; for (let i = 0; i < a.length; i += 2) if (a[i] === 'id' || a[i] === 'class') o.push(a[i] === 'id' ? '#' + a[i + 1] : '.' + a[i + 1].split(' ').join('.')); return o.join(''); })() : ''); } catch {} }
  rows.push({ id: l.layerId, node, w: Math.round(l.width), h: Math.round(l.height), area: Math.round(l.width * l.height / 1000), draws: !!l.drawsContent, paints: (l.paintCount || 0) - (pc0.get(l.layerId) || 0), reasons: reasons.slice(0, 4) }); }
rows.sort((a, b) => b.area - a.area);
const T = JSON.parse(fs.readFileSync(tf, 'utf8')); const ev = T.traceEvents || T; const names = new Map(); for (const e of ev) if (e.ph === 'M' && e.name === 'thread_name') names.set(e.pid + ':' + e.tid, e.args.name);
const busy = {}, byName = {}; for (const e of ev) { if (e.ph !== 'X' || !e.dur) continue; const th = (names.get(e.pid + ':' + e.tid) || 'tid' + e.tid); if (/RunTask/.test(e.name)) busy[th] = (busy[th] || 0) + e.dur / 1000; const k = th + ' | ' + e.name; byName[k] = (byName[k] || 0) + e.dur / 1000; }
const per = x => Math.round(x / +SECS);
const out = { size: SIZE, item: ITEM, phase: PHASE, fr, layers: rows.length, drawnKpx: rows.filter(r => r.draws).reduce((s, r) => s + r.area, 0), rows: rows.slice(0, 30),
  busyMsPerS: Object.entries(busy).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => [k, per(v)]),
  top: Object.entries(byName).filter(([k]) => /VizCompositor|CrGpuMain|Compositor|CrRendererMain|Raster/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => [k, per(v)]) };
fs.writeFileSync('test-out/layers/layers-' + SIZE + (qs ? '-' + qs.replace(/[^a-z0-9]+/gi, '_') : '') + '-' + PHASE + '.json', JSON.stringify(out, null, 1)); fs.rmSync(tf, { force: true });
console.log('LAYERS ' + JSON.stringify({ inj: (process.env.INJT || ''), size: SIZE, item: ITEM, phase: PHASE, fr, layers: rows.length, drawnKpx: out.drawnKpx, busy: out.busyMsPerS.slice(0, 6) }));
for (const r of rows.slice(0, 18)) console.log('  L', r.node || r.id, r.w + 'x' + r.h, 'paints', r.paints, r.draws ? '' : '(no content)', r.reasons.join(','));
await browser.close(); srv.close(); process.exit(0);
