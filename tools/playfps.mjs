// round 19 (look): where a software-GL play frame goes at a size: page fps (rAF) and GL draws a second, as shipped (the ladder on)
// and with parts of the page switched off one at a time (ladder off). node tools/playfps.mjs TAG [WxH=1366x768] [variants=all] [query]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const TAG = process.argv[2] || 'pf'; const [PW, PH] = (process.argv[3] || '1366x768').split('x').map(Number); const ONLY = process.argv[4] && process.argv[4] !== 'all' ? process.argv[4].split(',') : null; const QX = process.argv[5] || ''; const SITE = path.resolve('site'); const OUT = path.resolve('test-out/' + TAG); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rep = { errors: [], runs: [] };
const fps = (page, secs) => page.evaluate(secs => new Promise(r => { const d0 = window.__b36.view.draws; const ts = []; const f = t => { ts.push(t); if (t - ts[0] < secs * 1000) requestAnimationFrame(f); else r({ fps: +(1000 * (ts.length - 1) / (ts.at(-1) - ts[0])).toFixed(1), draws: +((window.__b36.view.draws - d0) / secs).toFixed(1), js: window.__js }); }; requestAnimationFrame(f); }), secs);
const HIDE_DOM = "{ const gl = window.__b36.view.renderer.domElement; for (const e of document.querySelectorAll('body *')) if (e !== gl && !e.contains(gl) && e.tagName !== 'CANVAS') e.style.visibility = 'hidden'; }";
const VAR = {
  shipped: null,
  title: null,
  base: '',
  noCast: "{ const c = document.getElementById('castL'); if (c) c.style.display = 'none'; }",
  noDOM: HIDE_DOM,
  noGLRoom: "window.__b36.view.glRoom.visible=false",
  noTable: "window.__b36.view.group.visible=false",
  nothing: "for (const o of window.__b36.view.scene.children) o.visible=false",
  noTransp: "window.__b36.view.scene.traverse(o => { if (o.material && o.material.transparent) o.visible = false; })",
  half: "window.__b36.view.setRenderEvery(2)",
  nolean: '', noglp: '', base2: '', noglp2: '', base3: '', noglp3: '', lite: '',
  nolean2: '', nolean3: '',
  castStatic: "{ const s = document.createElement('style'); s.textContent = '#cast *, #cast *::after { animation: none !important; transition: none !important; will-change: auto !important; } #cast .glow { display: none !important; }'; document.head.append(s); }",
  noGlow: "{ const s = document.createElement('style'); s.textContent = '#cast .glow { display: none !important; }'; document.head.append(s); }",
  noCastAnim: "{ const s = document.createElement('style'); s.textContent = '#cast *, #cast *::after { animation: none !important; }'; document.head.append(s); }",
  noWillChange: "{ const s = document.createElement('style'); s.textContent = '* , *::after, *::before { will-change: auto !important; }'; document.head.append(s); }",
  ...Object.fromEntries(['plq', 'bg', 'cue', 'line', 'cast', 'room', 'callout', 'edgemk', 'event', 'lamp', 'roomfx', 'castcap', 'scene'].map(id => ['no_' + id, "{ const e = document.getElementById('" + id + "'); if (e) e.style.display = 'none'; else console.log('MISSING " + id + "'); }"])),
};
for (const [w, h] of [[PW, PH]]) for (const [name, js] of Object.entries(VAR)) {
  if (ONLY && !ONLY.includes(name)) continue;
  const page = await browser.newPage({ viewport: { width: w, height: h } }); page.on('pageerror', e => rep.errors.push(String(e).slice(0, 300)));
  await page.goto('http://localhost:' + port + '/?show=ep1' + (name === 'shipped' ? '' : '&noadapt') + (name.startsWith('nolean') ? '&nolean' : '') + (name.startsWith('noglp') ? '&noglp' : '') + (name === 'lite' ? '&lite' : '') + QX); await page.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await sleep(1500);
  if (name !== 'title') { await page.keyboard.press('Space'); await page.evaluate(() => { window.__b36.game.bot = true; }); await sleep(name === 'shipped' ? 9000 : 5000); }
  if (js) await page.evaluate(js); await sleep(800);
  const s = await fps(page, 6); const info = await page.evaluate(() => { const c = window.__b36.view.renderer.domElement; return { gl: c.width + 'x' + c.height, info: window.__b36.view.info(), perf: window.__perf }; });
  rep.runs.push({ size: w + 'x' + h, name, ...s, ...info }); console.log('step ' + w + ' ' + name + ' ' + JSON.stringify({ ...s, gl: info.gl, pr: +info.info.pr.toFixed(3), calls: info.info.calls, half: info.perf?.half }));
  await page.close();
}
fs.writeFileSync(OUT + '/report.json', JSON.stringify(rep, null, 1)); await browser.close(); process.exit(0);
