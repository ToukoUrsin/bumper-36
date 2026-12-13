// round D: CPU cost per table picture on SwiftShader, measured unthrottled (the table drawn at a fixed low rate, so the 4-vCPU quota is not hit).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITED = 'site', SIZE = '1366x768', SECS = '4'] = process.argv.slice(2); const SITE = path.resolve(SITED); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const rd = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const cg = () => { const o = {}; for (const l of rd('/sys/fs/cgroup/cpu.stat').split('\n')) { const [k, v] = l.split(' '); if (k) o[k] = +v; } return o; };
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto('http://127.0.0.1:' + port + '/?show=ep1'); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(2500);
await page.keyboard.press('Space'); await sleep(500); await page.evaluate(() => { window.__b36.game.bot = true; window.__b36.game.skipRehearsal(); });
await page.waitForFunction(() => document.documentElement.classList.contains('quiet'), null, { timeout: 40000 }).catch(() => {}); await sleep(1500);
await page.evaluate(() => { const v = window.__b36.view; v.setRenderEvery = () => {}; const g = v.renderer.getContext(); window.__gc = 0; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const o = g[k].bind(g); g[k] = (...a) => { window.__gc++; return o(...a); }; } });
const css = s => page.evaluate(s => { let e = document.getElementById('__x'); if (!e) { e = document.createElement('style'); e.id = '__x'; document.head.append(e); } e.textContent = s; }, s);
const HIDE = 'body *:not(#root):not(#table):not(canvas){visibility:hidden!important;animation:none!important;transition:none!important}';
async function meas(label, every) {
  await page.evaluate(n => { window.__b36.view.renderEvery = n; }, every); await sleep(500);
  const c0 = cg(); const s = await page.evaluate(async secs => { const v = window.__b36.view; const d0 = v.draws, g0 = window.__gc; let n = 0; const t0 = performance.now(); await new Promise(r => { const f = t => { n++; if (t - t0 < secs * 1000) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); }); const dt = (performance.now() - t0) / 1000; return { fps: +(n / dt).toFixed(1), dps: +((v.draws - d0) / dt).toFixed(1), calls: +((window.__gc - g0) / Math.max(1, v.draws - d0)).toFixed(0), dt }; }, +SECS);
  const c1 = cg(); const cpu = ((c1.usage_usec - c0.usage_usec) / 1000) / s.dt; const thr = (c1.nr_throttled - c0.nr_throttled) / Math.max(1, c1.nr_periods - c0.nr_periods);
  const r = { label, every, ...s, cpuMsPerSec: Math.round(cpu), thr: +thr.toFixed(2) }; console.log('EXP ' + JSON.stringify(r)); return r;
}
const base = {};
await css(HIDE);
base.none = await meas('noDom, table off', 100000);
for (const e of [8, 4]) await meas('noDom, every ' + e, e);
// pixel ratio sweep at every 6
const pr0 = await page.evaluate(() => window.__perf?.pr || 0.5);
for (const p of [0.25, 0.5, 1.0]) { await page.evaluate(p => window.__b36.view.setPixelRatio(p), p); await sleep(400); await meas('noDom pr' + p + ' every 6', 6); }
await page.evaluate(p => window.__b36.view.setPixelRatio(p), pr0); await sleep(300);
// meshes: 8 biggest only / all but the 8 biggest
await page.evaluate(() => { const s = window.__b36.view.scene; const ms = []; s.traverse(o => { if (o.isMesh && o.visible) ms.push(o); }); const tri = o => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; ms.sort((a, b) => tri(b) - tri(a)); window.__ms = ms; window.__big = ms.slice(0, 8).map(o => (o.name || o.material?.type || '?') + ':' + Math.round(tri(o))); });
await page.evaluate(() => { for (const o of window.__ms.slice(8)) o.visible = false; }); await meas('noDom 8 biggest only every 6', 6);
await page.evaluate(() => { for (const o of window.__ms) o.visible = true; for (const o of window.__ms.slice(0, 8)) o.visible = false; }); await meas('noDom all but 8 biggest every 6', 6);
await page.evaluate(() => { for (const o of window.__ms) o.visible = true; });
// materials: every mesh drawn with one MeshBasicMaterial (fragment cost)
await page.evaluate(async () => { const T = window.__b36.view.scene; const m0 = T.children.find(o => o.isMesh)?.material; const ms = window.__ms; window.__mats = ms.map(o => o.material); const C = ms[0].material.constructor; let basic = null; T.traverse(o => { if (!basic && o.isMesh && o.material?.isMeshBasicMaterial) basic = o.material; }); if (basic) { const b = basic.clone(); b.map = null; b.transparent = false; b.opacity = 1; for (const o of ms) o.material = b; } });
await meas('noDom basic material every 6', 6);
await page.evaluate(() => { window.__ms.forEach((o, i) => { o.material = window.__mats[i]; }); });
// the DOM back on: compositor cost with the table off, and with it every 6
await css(''); await sleep(400);
await meas('dom, table off', 100000); await meas('dom, every 6', 6);
const info = await page.evaluate(() => ({ big: window.__big, meshes: window.__ms.length, tm: window.__b36.view.renderer.toneMapping, cs: window.__b36.view.renderer.outputColorSpace, aa: window.__b36.view.renderer.getContext().getContextAttributes(), pr: window.__perf }));
console.log('INFO ' + JSON.stringify(info));
await browser.close(); srv.close(); process.exit(0);
