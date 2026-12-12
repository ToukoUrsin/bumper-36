// round 23 (look, u13: the hero moment): a red comes true while a ball is live (game.comeTrue, the cow then the horse), filmed with the
// page's screencast for 3 s each; writes frames and a 4x2 sheet per moment, and checks the live ball stays on screen through it.
// node tools/herocap.mjs TAG [sizes=1366x768,1920x1080]   (run through drun after npm run build:test)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [TAG = 'hero', PARTS = '1366x768,1920x1080'] = process.argv.slice(2);
const SITE = path.resolve('site'); const OUT = path.resolve('test-out/' + TAG); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = [], cons = []; const rep = {};
for (const [w, h] of PARTS.split(',').map(s => s.split('x').map(Number))) {
  const tag = w + 'x' + h; const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', e => errors.push(tag + ' ' + String(e).slice(0, 300))); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') cons.push(tag + ' ' + m.text().slice(0, 300)); });
  await page.goto('http://localhost:' + port + '/?show=ep1' + (process.env.QX || '')); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 }); await sleep(3500);
  await page.keyboard.press('Space'); await sleep(1500); await page.keyboard.press('KeyS');
  rep[tag] = { titleMs: await page.evaluate(() => window.__titleMs ?? null), perf0: await page.evaluate(() => window.__perf ?? null) };
  await page.evaluate(() => { window.__b36.game.bot = true; });
  const cdp = await page.context().newCDPSession(page); let cur = null, k = 0;
  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => { if (cur) { const f = OUT + '/' + tag + '-' + cur.name + '-' + String(k++).padStart(3, '0') + '.jpg'; fs.writeFileSync(f, Buffer.from(data, 'base64')); cur.fr.push({ f, ts: metadata.timestamp }); } cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, everyNthFrame: 1 });
  await page.addStyleTag({ content: '#pause { display: none !important; }' });
  for (const [toy, label] of [['cow', 'COWBELL'], ['horse', 'HOOVES']]) {
    const live = await page.waitForFunction(() => { const g = window.__b36.game; return g.live && g.sim.balls.length >= 1 && !g.sim.ballOnPlunger() && document.documentElement.classList.contains('ballup') && g.sim.balls[0].y > 0.25; }, null, { timeout: 90000, polling: 100 }).then(() => true).catch(() => false);
    if (!live) { rep[tag][toy] = 'no live ball'; continue; }
    if (toy === 'horse') {   // stills on the moment's own clock: the page is paused (dt 0 freezes the moment) at each mark, shot, resumed
      await page.evaluate(([toy, label]) => { const g = window.__b36.game; g.saveUntil = g.gt + 30; g.comeTrue(toy, label); }, [toy, label]);
      const st = [];
      for (const m of [0.12, 0.3, 0.55, 0.85, 1.2, 1.6, 2.2]) {
        const got = await page.evaluate(m => new Promise(r => { const t0 = performance.now(); const f = () => { const V = window.__b36.view; if (V.mom.t >= m) { window.__b36.setPaused(true); const g = window.__b36.game, b = g.sim.balls[0], p = b ? V.screenOf(b.x, b.y, 0.0135) : null; const sm = document.getElementById('storym'), ln = document.getElementById('line'), rr = e => { if (!e) return null; const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height), cs.display, cs.visibility, cs.opacity]; }; const top = document.elementFromPoint(innerWidth / 2, 40); r({ dbg: { sm: rr(sm), line: rr(ln), top: top ? (top.id || top.className || top.tagName) : null, lp: ln ? [...ln.classList].join(' ') : '' }, cls: document.documentElement.className, mq: document.getElementById('storym')?.className, mqt: document.querySelector('#storym b')?.textContent, bn: document.getElementById('banner')?.textContent, t: +V.mom.t.toFixed(2), z: +V.vz.toFixed(3), ball: p && [Math.round(p.x), Math.round(p.y)] }); } else if (performance.now() - t0 > 8000) r(null); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), m);
        await sleep(250); await page.screenshot({ path: OUT + '/' + tag + '-still-' + String(m).replace('.', '') + '.png' }); st.push(got);
        await page.evaluate(() => window.__b36.setPaused(false));
      }
      rep[tag].stills = st; await sleep(2500); continue;
    }
    // baseline: the same frame track for 1.5 s with no moment, and the JS time of the view's render and the game's step per frame
    const base = await page.evaluate(() => new Promise(r => { const out = []; let l = performance.now(); const t0 = l; const f = () => { const n = performance.now(); out.push(Math.round(n - l)); l = n; if (n - t0 < 1500) requestAnimationFrame(f); else r(Math.max(...out.slice(1))); }; requestAnimationFrame(f); }));
    await page.evaluate(() => { const V = window.__b36.view, G = window.__b36.game; window.__jt = []; const r0 = V.render.bind(V), u0 = G.update.bind(G); V.render = (...a) => { const t = performance.now(); r0(...a); window.__jt.push(['r', Math.round(performance.now() - t)]); }; G.update = (...a) => { const t = performance.now(); u0(...a); const d = performance.now() - t; if (d > 20) window.__jt.push(['u', Math.round(d)]); }; });
    k = 0; cur = { name: toy, fr: [] };
    // the ball's screen point and the lens zoom on every animation frame for 2.4 s
    const track = page.evaluate(() => new Promise(r => { const out = []; const t0 = performance.now(); const f = () => { const V = window.__b36.view, g = window.__b36.game; const b = g.sim.balls[0];
      if (b) { const p = V.screenOf(b.x, b.y, 0.0135); out.push({ t: Math.round(performance.now() - t0), x: Math.round(p.x), y: Math.round(p.y), z: +(V.vz || 1).toFixed(3), ts: +V.timeScale.toFixed(2) }); }
      if (performance.now() - t0 < 2400) requestAnimationFrame(f); else r(out); }; requestAnimationFrame(f); }));
    await page.evaluate(([toy, label]) => { const g = window.__b36.game; g.saveUntil = g.gt + 30; g.comeTrue(toy, label); }, [toy, label]);
    const tr = await track; await sleep(800); const fr = cur.fr; cur = null;
    const gaps = tr.slice(1).map((p, i) => p.t - tr[i].t), gapMax = Math.max(0, ...gaps);
    const W0 = await page.evaluate(() => innerWidth), H0 = await page.evaluate(() => innerHeight);
    const off = tr.filter(p => p.x < 0 || p.x > W0 || p.y < 0 || p.y > H0).length;
    const jt = await page.evaluate(() => window.__jt.slice(0, 12)); rep[tag][toy] = { baseGap: base, gapMax, jt, frames: fr.length, samples: tr.length, ballOff: off, zMax: Math.max(...tr.map(p => p.z)), z0: tr[0]?.z, slowMin: Math.min(...tr.map(p => p.ts)), track: tr.filter((_, i) => i % Math.max(1, Math.floor(tr.length / 10)) === 0) };
    // keep 8 frames spread over the first 2.6 s, drop the rest
    const t0 = fr[0]?.ts ?? 0; const keep = new Set(); for (const s of [0.1, 0.3, 0.5, 0.75, 1.0, 1.4, 1.9, 2.6]) { let best = null; for (const q of fr) if (!best || Math.abs(q.ts - t0 - s) < Math.abs(best.ts - t0 - s)) best = q; if (best) keep.add(best.f); }
    for (const q of fr) if (!keep.has(q.f)) fs.rmSync(q.f);
    rep[tag][toy].kept = [...keep].map(f => path.basename(f) + '@' + ((fr.find(q => q.f === f).ts - t0)).toFixed(2));
    await sleep(2500);
  }
  await cdp.send('Page.stopScreencast').catch(() => {}); await page.close();
}
fs.writeFileSync(OUT + '/hero.json', JSON.stringify(rep, null, 1)); console.log('HERO ' + JSON.stringify(rep));
console.log('ERRS', JSON.stringify(errors), 'CONSOLE', JSON.stringify(cons)); await browser.close(); srv.close();
