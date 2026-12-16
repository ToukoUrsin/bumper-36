// round O: the title as a judge meets it at 1920 on SwiftShader (u26 j1: load, 3 s, then 4 s of rAF: 30.7 fps, p95 67 ms), then the Space window.
// Per run: JUDGE fps/p50/p95/max over load+3..7 s; a 0.5 s timeline (page frames, max gap, table pictures, marks) from load to 9 s; the button
// pressed at load+8 s and the 4 s after it (max gap, gaps over 50/100 ms, canvas resizes). node tools/title-judge.mjs site[?q][,site2..] [WxH] [runs]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITES = 'site', SIZE = '1920x1080', RUNS = '1'] = process.argv.slice(2); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function serve(dir) { const S = path.resolve(dir.split('?')[0]); const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(S, u === '/' ? 'index.html' : u); if (!f.startsWith(S) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ srv, port: srv.address().port }))); }
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
// per-process CPU (cores) of the browser's processes, sampled every 500 ms (renderer / gpu / other)
const procCpu = () => { const o = { r: 0, g: 0, x: 0 }; for (const p of fs.readdirSync('/proc')) { if (!/^\d+$/.test(p)) continue; try { const s = fs.readFileSync('/proc/' + p + '/stat', 'utf8'); const comm = s.slice(s.indexOf('(') + 1, s.lastIndexOf(')')); if (!/chrom|headless/i.test(comm)) continue; const f = s.slice(s.lastIndexOf(')') + 2).split(' '); const t = (+f[11] + +f[12]) / 100; const cl = fs.readFileSync('/proc/' + p + '/cmdline', 'utf8'); const k = cl.includes('--type=renderer') ? 'r' : cl.includes('--type=gpu-process') ? 'g' : 'x'; o[k] += t; } catch { /* gone */ } } return o; };
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : 0; };
for (let run = 0; run < +RUNS; run++) for (const site of SITES.split(',')) {
  const { srv, port } = await serve(site); const qs = site.split('?')[1] || '';
  const ctx = await browser.newContext({ viewport: { width: W, height: H } }); const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await page.addInitScript(() => { window.__rf = []; let last = 0; const f = t => { const v = window.__b36 && window.__b36.view; const s = v && v.scStats; window.__rf.push([t, v ? v.draws : -1, s ? s.builds : 0, s ? s.direct : 0, s ? s.liveN : 0, s ? s.pics : 0]); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const cpuS = []; let cpuPrev = procCpu(), cpuT = Date.now(); const cpuI = setInterval(() => { const c = procCpu(), n = Date.now(), d = (n - cpuT) / 1000; cpuS.push([n, ((c.r - cpuPrev.r) / d).toFixed(1), ((c.g - cpuPrev.g) / d).toFixed(1), ((c.x - cpuPrev.x) / d).toFixed(1)]); cpuPrev = c; cpuT = n; }, 500);
  const wLoad0 = Date.now(); await page.goto('http://127.0.0.1:' + port + '/' + (qs ? '?' + qs : ''), { waitUntil: 'load' }); const wLoad = Date.now();
  const tLoad = await page.evaluate(() => performance.now());
  await sleep(3000);
  const J = await page.evaluate(ms => new Promise(res => { let n = 0, t0 = performance.now(), d = [], last = t0; function f(t) { n++; d.push(t - last); last = t; if (t - t0 < ms) requestAnimationFrame(f); else { d.sort((a, b) => a - b); res({ fps: +(n * 1000 / (t - t0)).toFixed(1), p50: +d[Math.floor(d.length * 0.5)].toFixed(1), p95: +d[Math.floor(d.length * 0.95)].toFixed(1), max: +d[d.length - 1].toFixed(1) }); } } requestAnimationFrame(f); }), 4000);
  await sleep(Math.max(0, 8000 - 3000 - 4100));
  const btn = page.getByRole('button', { name: /on the air/i }).first(); let tClick = await page.evaluate(() => performance.now());
  try { await btn.click({ timeout: 3000 }); } catch { await page.keyboard.press('Space'); }
  tClick = await page.evaluate(() => performance.now()); await sleep(4500);
  const R = await page.evaluate(() => ({ rf: window.__rf, marks: window.__marks || [], warm: window.__warmT || [], sz: window.__sz || [], state: window.__b36 && window.__b36.state, pr: window.__b36 && window.__b36.view && window.__b36.view.pr, crop: window.__crop, hold: window.__hold || [] }));
  const rf = R.rf; const gaps = []; for (let i = 1; i < rf.length; i++) gaps.push([rf[i][0], rf[i][0] - rf[i - 1][0], rf[i][1] - rf[i - 1][1]]);
  const win = (a, b) => gaps.filter(g => g[0] > a && g[0] <= b);
  const sp = win(tClick, tClick + 4000).map(g => g[1]);
  console.log('TJ ' + site + ' ' + SIZE + ' run ' + run + ' | judge(load+3..7) ' + JSON.stringify(J) + ' | space+4s frames ' + sp.length + ' max ' + Math.round(Math.max(0, ...sp)) + ' >50 ' + sp.filter(x => x > 50).length + ' >100 ' + sp.filter(x => x > 100).length + ' p95 ' + Math.round(q(sp, 0.95)) + ' | state ' + R.state + ' pr ' + (R.pr && R.pr.toFixed(3)) + ' crop ' + JSON.stringify(R.crop) + ' errs ' + errs.length + ' ' + errs.slice(0, 2).join(' / '));
  const line = []; for (let t = 0; t < tClick - tLoad + 4000; t += 500) { const a = tLoad + t, b = a + 500, g = win(a, b); const mk = R.marks.filter(m => m[0] > a && m[0] <= b).map(m => m.slice(1).join('=')).concat(R.warm.filter(w => w[0] > a && w[0] <= b && w[1] > 30).map(w => 'w:' + w[2] + ':' + w[1])).concat(R.sz.filter(s => s[0] > a && s[0] <= b).map(s => 'SZ:' + s[1])); line.push((t / 1000).toFixed(1) + 's ' + g.length + 'f max' + Math.round(Math.max(0, ...g.map(x => x[1]))) + ' d' + g.reduce((s, x) => s + Math.max(0, x[2]), 0) + (mk.length ? ' [' + mk.join(',').slice(0, 160) + ']' : '') + (Math.abs(a - tClick) < 500 && tClick <= b ? ' <CLICK>' : '')); }
  clearInterval(cpuI); console.log('  HOLDK ' + R.hold.length + ' ' + R.hold.slice(0, 12).map(h => { const [t, ...r] = String(h).split(' '); return Math.round(+t - tLoad) + ':' + r.join(' ').slice(0, 30); }).join(' ; ')); console.log('  CPU r/g/x ' + cpuS.filter(c => c[0] > wLoad).slice(0, 16).map(c => c.slice(1).join('/')).join(' '));
  if (process.env.TJSHORT) { const fr = [], lv = []; for (let t = 0; t < 8000; t += 500) { const a = tLoad + t, b = a + 500; fr.push(win(a, b).length); const r0 = rf.filter(r => r[0] <= a).pop() || rf[0], r1 = rf.filter(r => r[0] <= b).pop() || r0; lv.push((r1[2] - r0[2]) + 'b' + (r1[3] - r0[3]) + 'd' + ((r1[4] - r0[4]) / Math.max(1, (r1[5] - r0[5]) - (r1[3] - r0[3]))).toFixed(0) + 'L'); } console.log('  TLF ' + fr.join(' ') + ' | ' + lv.join(' ')); } else console.log('  TL ' + line.join(' | '));
  await ctx.close(); srv.close();
}
await browser.close(); process.exit(0);
