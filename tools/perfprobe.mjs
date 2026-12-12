// where a 1920x1080 software-GL play frame goes: fps with parts of the page switched off one at a time. node tools/perfprobe.mjs TAG
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const TAG = process.argv[2] || 'pp'; const SITE = path.resolve('site'); const OUT = path.resolve('test-out/' + TAG); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rep = { errors: [], runs: [] };
const fps = (page, secs) => page.evaluate(secs => new Promise(r => { const d0 = window.__b36.view.draws; const ts = []; const f = t => { ts.push(t); if (t - ts[0] < secs * 1000) requestAnimationFrame(f); else r({ fps: +(1000 * (ts.length - 1) / (ts.at(-1) - ts[0])).toFixed(1), draws: +((window.__b36.view.draws - d0) / secs).toFixed(1), js: window.__js }); }; requestAnimationFrame(f); }), secs);
const P5 = "window.__b36.view.setPixelRatio(0.5);";
const VAR = {
  base: P5,
  noGLRoom: P5 + "window.__b36.view.glRoom.visible=false",
  noTable: P5 + "window.__b36.view.group.visible=false",
  nothing: P5 + "for (const o of window.__b36.view.scene.children) o.visible=false",
  noTransp: P5 + "window.__b36.view.scene.traverse(o => { if (o.material && o.material.transparent) o.visible = false; })",
  noTex: P5 + "window.__b36.view.scene.traverse(o => { if (o.isMesh && o.material && !o.material.isShaderMaterial) { o.material.map = null; o.material.matcap = null; o.material.alphaMap = null; o.material.needsUpdate = true; } })",
  noHudNames: P5 + "for (const id of ['bg','plq','callout','edgemk']) { const e = document.getElementById(id); if (e) e.style.display='none'; }",
  smallTris: P5 + "window.__b36.view.scene.traverse(o => { if (o.isMesh && o.geometry && o.geometry.index && o.geometry.index.count > 3000) o.visible = false; })",
};
for (const [w, h] of [[1920, 1080]]) for (const [name, js] of Object.entries(VAR)) {
  const page = await browser.newPage({ viewport: { width: w, height: h } }); page.on('pageerror', e => rep.errors.push(String(e).slice(0, 300)));
  await page.goto('http://localhost:' + port + '/?show=ep1&noadapt'); await page.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await sleep(1500);
  await page.keyboard.press('Space'); await page.evaluate(() => { window.__b36.game.bot = true; }); await sleep(5000);
  if (js) await page.evaluate(js); await sleep(800);
  const s = await fps(page, 8); const info = await page.evaluate(() => { const c = window.__b36.view.renderer.domElement; return { gl: c.width + 'x' + c.height, info: window.__b36.view.info(), half: window.__perf?.half }; });
  rep.runs.push({ size: w + 'x' + h, name, ...s, ...info }); console.log('step ' + w + ' ' + name + ' ' + JSON.stringify(s));
  await page.close();
}
fs.writeFileSync(OUT + '/report.json', JSON.stringify(rep, null, 1)); await browser.close(); process.exit(0);
