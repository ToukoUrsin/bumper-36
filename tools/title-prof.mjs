// round I: what the title's main thread does in its first seconds on software GL: a sampled CPU profile from before the page loads,
// self time by function per 500 ms slice and the top functions overall (tools/title-boot.mjs finds the slow frames; this names them)
// node tools/title-prof.mjs SITE [WxH=1366x768] [secs=5] [qs]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITE = 'site', SIZE = '1366x768', SECS = '5', QS = ''] = process.argv.slice(2); const [W, H] = SIZE.split('x').map(Number); const S = path.resolve(SITE);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(S, u === '/' ? 'index.html' : u); if (!f.startsWith(S) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
if (/nowarm/.test(QS)) await page.addInitScript(() => { window.__noWarm = true; });
await page.addInitScript(() => { const iv = []; window.__iv = iv; let last = 0; const f = t => { if (last) iv.push([Math.round(t), +(t - last).toFixed(1)]); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
const cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
const tNav = Date.now(); await page.goto('http://127.0.0.1:' + port + '/?show=ep1' + (QS ? '&' + QS : '')); await page.waitForTimeout(+SECS * 1000);
const { profile: P } = await cdp.send('Profiler.stop'); const iv = await page.evaluate(() => ({ iv: window.__iv, origin: performance.timeOrigin }));
const byId = new Map(P.nodes.map(n => [n.id, n])); const parent = new Map(); for (const n of P.nodes) for (const c of n.children || []) parent.set(c, n.id);
const name = n => { const c = n.callFrame; return (c.functionName || '(anon)') + ' ' + (c.url || '').split('/').pop() + ':' + c.lineNumber; };
const stack = id => { const s = []; let x = id; while (x != null && s.length < 6) { const n = byId.get(x); if (!n) break; s.push(name(n)); x = parent.get(x); } return s.join(' < '); };
let t = P.startTime; const slices = {}; const tot = {}; const stk = {};
for (let i = 0; i < P.samples.length; i++) { t += P.timeDeltas[i]; const sl = Math.floor((t - P.startTime) / 500000); const n = byId.get(P.samples[i]); const k = name(n); const dt = (P.timeDeltas[i + 1] ?? 0) / 1000;
  (slices[sl] ||= {})[k] = (slices[sl][k] || 0) + dt; tot[k] = (tot[k] || 0) + dt; if (!/\(idle\)|\(program\)/.test(k)) { const s = stack(P.samples[i]); (stk[sl] ||= {})[s] = (stk[sl][s] || 0) + dt; } }
const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => Math.round(v) + 'ms ' + k);
console.log('FRAMES', JSON.stringify(iv.iv.filter(x => x[1] > 100)));
for (const [sl, o] of Object.entries(slices)) { console.log('SLICE', sl * 0.5 + 's', JSON.stringify(top(o, 6))); if (stk[sl]) console.log('  STACKS', JSON.stringify(top(stk[sl], 4))); }
console.log('TOP', JSON.stringify(top(tot, 25)));
await browser.close(); srv.close();
