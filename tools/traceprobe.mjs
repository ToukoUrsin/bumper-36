// round 19 (look): where a software-GL play frame goes, by thread (main, compositor, GPU, raster): a Chrome trace of a few seconds
// of play, busy time per thread and the top events (outermost only). node tools/traceprobe.mjs [site] [WxH] [secs=5] [query]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITED = 'site', SIZE = '1366x768', SECS = '5', QX = ''] = process.argv.slice(2); const SITE = path.resolve(SITED); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto('http://localhost:' + port + '/?show=ep1' + QX); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await new Promise(r => setTimeout(r, 1500));
await page.keyboard.press('Space'); await page.evaluate(() => { window.__b36.game.bot = true; }); await new Promise(r => setTimeout(r, 6000));
const d0 = await page.evaluate(() => window.__b36.view.draws);
await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'cc', 'viz', 'gpu', 'blink', 'toplevel', 'disabled-by-default-devtools.timeline.frame'] });
await new Promise(r => setTimeout(r, Number(SECS) * 1000));
const buf = await browser.stopTracing(); const d1 = await page.evaluate(() => window.__b36.view.draws);
const T = JSON.parse(buf.toString()); const ev = T.traceEvents || T; const names = {};
for (const e of ev) if (e.ph === 'M' && e.name === 'thread_name') names[e.pid + ':' + e.tid] = e.args.name;
const by = {};
const xs = ev.filter(e => e.ph === 'X' && e.dur).sort((a, b) => a.ts - b.ts || b.dur - a.dur);
const stacks = {};
for (const e of xs) { const k = e.pid + ':' + e.tid; const st = stacks[k] ||= []; while (st.length && st[st.length - 1] <= e.ts) st.pop(); const top = !st.length; st.push(e.ts + e.dur);
  const tn = names[k] || k; const b = by[tn] ||= { busy: 0, ev: {} }; if (top) { b.busy += e.dur; b.ev[e.name] = (b.ev[e.name] || 0) + e.dur; } }
const out = {}; for (const [tn, b] of Object.entries(by)) { if (b.busy < 50000) continue; out[tn] = { busyMs: Math.round(b.busy / 1000), top: Object.entries(b.ev).sort((a, c) => c[1] - a[1]).slice(0, 8).map(([n, d]) => n + ' ' + Math.round(d / 1000)) }; }
console.log('TRACE', JSON.stringify({ secs: Number(SECS), draws: d1 - d0, threads: out }, null, 1));
await browser.close(); srv.close(); process.exit(0);
