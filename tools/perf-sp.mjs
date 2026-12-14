// round G (u18: rAF fell to 15-18 fps during the first show's set pieces on software GL): frame rate during each set piece, as shipped (the test
// build's hooks only read and trigger). Per build: plain play on the air (the bot playing), then the cow, the storm and the fire-truck multiball each set
// off by Game.comeTrue while live and sampled for SECS s from that frame (the story moment's push-in, the backbox act, the toy, rain, three balls), then
// all of them on together. Page = every animation frame; table = a frame with a WebGL draw. CPU cores used by the browser over each sample (/proc).
// node tools/perf-sp.mjs site[?query],other[?query] [WxH] [secs]   (each build in its own browser, one after the other, same host)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { chromium } from 'playwright';
const [LIST = 'site', SIZE = '1366x768', SECS = '6'] = process.argv.slice(2); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browserCpu = () => { let t = 0; for (const p of fs.readdirSync('/proc')) { if (!/^\d+$/.test(p)) continue; try { const s = fs.readFileSync('/proc/' + p + '/stat', 'utf8'); const comm = s.slice(s.indexOf('(') + 1, s.lastIndexOf(')')); if (!/chrom|headless/i.test(comm)) continue; const f = s.slice(s.lastIndexOf(')') + 2).split(' '); t += (+f[11] + +f[12]) / 100; } catch { /* gone */ } } return t; };
fs.mkdirSync('test-out/perf-sp', { recursive: true }); const all = [];
for (const item of LIST.split(',')) {
  const [sited, qs = ''] = item.split('?'); const SITE = path.resolve(sited); const tag = (path.basename(sited) + (qs ? '-' + qs : '')).replace(/[^a-z0-9-]+/gi, '_') + '-' + SIZE;
  const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const errs = []; const page = await browser.newPage({ viewport: { width: W, height: H } }); page.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  /** one sample: SECS s of animation frames, from a trigger run inside the same frame callback (so the sample starts on the set piece's first frame) */
  const sample = (trigger) => { const c0 = browserCpu(), w0 = Date.now(); return page.evaluate(([secs, trig]) => new Promise(r => { const v = window.__b36.view, g = window.__b36.game; const ts = [], ra = []; let dl = v.draws, t0 = 0; const sc0 = v.scStats ? { ...v.scStats, whys: { ...(v.scStats.whys || {}) } } : null; const js = [];
    const f = t => { if (!t0) { t0 = t; if (trig) g.comeTrue(trig[0], trig[1]); } ra.push(t); if (v.draws !== dl) { dl = v.draws; ts.push(t); } if (window.__js) js.push(window.__js.upd + window.__js.ren); if (t - t0 < secs * 1000) requestAnimationFrame(f); else {
      const st = a => { const iv = a.slice(1).map((t, i) => t - a[i]).sort((x, y) => x - y); if (!iv.length) return null; const q = p => +iv[Math.min(iv.length - 1, Math.floor(p * iv.length))].toFixed(1); return { fps: +(1000 * iv.length / (a.at(-1) - a[0])).toFixed(1), p50: q(0.5), p90: q(0.9), max: Math.round(iv.at(-1)), over100: iv.filter(x => x > 100).length, n: iv.length }; };
      const sc1 = v.scStats || null; r({ table: st(ts), page: st(ra), scBuilds: sc0 && sc1 ? sc1.builds - sc0.builds : null, scDirect: sc0 && sc1 ? sc1.direct - sc0.direct : null, scPics: sc0 && sc1 ? sc1.pics - sc0.pics : null, whys: sc0 && sc1 && sc1.whys ? Object.fromEntries(Object.entries(sc1.whys).map(([k, n]) => [k, n - (sc0.whys[k] || 0)]).filter(x => x[1])) : null, liveAvg: sc0 && sc1 && sc1.liveN != null ? +((sc1.liveN - sc0.liveN) / Math.max(1, sc1.pics - sc0.pics - (sc1.direct - sc0.direct))).toFixed(1) : null, liveNames: sc1 ? sc1.liveNames : null, js: window.__js || null, perf: window.__perf || null, balls: g.sim.balls.length, flags: [...g.flags], mb: !!g.multiball, storm: +g.storm.toFixed(2) }); } };
    requestAnimationFrame(f); }), [+SECS, trigger || null]).then(x => { x.cores = +((browserCpu() - c0) / ((Date.now() - w0) / 1000)).toFixed(2); return x; }); };
  const R = { build: item, size: SIZE };
  try {
    await page.goto('http://127.0.0.1:' + port + '/?show=ep1' + (qs ? '&' + qs : '')); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(5000);
    await page.keyboard.press('Space'); await sleep(500); await page.evaluate(() => { const g = window.__b36.game; g.bot = true; g.ballsTotal = 99; g.skipRehearsal(); });
    await page.waitForFunction(() => document.documentElement.classList.contains('quiet'), null, { timeout: 40000 }).catch(() => {}); await sleep(3000);
    R.plain = await sample(null);
    for (const [toy, lab] of [['cow', 'COWBELL'], ['storm', 'THUNDER'], ['fire', 'SIREN']]) { await page.waitForFunction(() => window.__b36.game.sim.balls.some(b => b.live && !b.inLane), null, { timeout: 20000 }).catch(() => {}); R[toy] = await sample([toy, lab]); await page.screenshot({ path: 'test-out/perf-sp/' + tag + '-' + toy + '.png' }); }
    R.allOn = await sample(null);
    // round J: the curtain call with every story back at once (the cow, the horse, the storm, the truck's multiball) under the sign-off
    await page.evaluate(() => { window.__b36.game.signOffEarly(); }); await sleep(3500); R.finale = await sample(null); R.finaleToys = await page.evaluate(() => (window.__b36.game.finale || {}).toys || null); await page.screenshot({ path: 'test-out/perf-sp/' + tag + '-finale.png' });
    R.toyVerts = await page.evaluate(() => { const v = window.__b36.view, out = {}; for (const k of ['cow', 'horse', 'truck', 'car']) { const t = v[k]; if (!t) continue; let n = 0, m = 0, f = 0; t.root.traverse(o => { if (o.isMesh) { m++; n += o.geometry.attributes.position.count; if (o.userData.flat) f += o.geometry.attributes.position.count; } }); out[k] = { meshes: m, verts: n, flatVerts: f }; } const tot = { meshes: 0, verts: 0 }; v.scene.traverse(o => { if (o.isMesh && o.visible) { tot.meshes++; tot.verts += o.geometry.attributes.position.count; } }); out.sceneVisible = tot; out.pr = window.__perf; out.canvas = [v.renderer.domElement.width, v.renderer.domElement.height]; return out; });
  } catch (e) { R.err = String(e).slice(0, 300); }
  R.errs = errs.slice(0, 5);
  console.log('PERFSP ' + JSON.stringify(R)); all.push(R);
  await browser.close(); srv.close();
}
fs.writeFileSync('test-out/perf-sp/perf-sp-' + SIZE + '-' + Date.now() + '.json', JSON.stringify({ size: SIZE, cpus: os.cpus().length, date: new Date().toISOString(), runs: all }, null, 1));
process.exit(0);
