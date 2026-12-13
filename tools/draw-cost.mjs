// round C: what a software-GL table draw costs, part by part. In play, times view.renderer.render + gl.finish() (the GPU process's own time) for the
// whole scene, then with each top-level part hidden, and at other pixel ratios. node tools/draw-cost.mjs [site] [WxH]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITED = 'site', SIZE = '1366x768'] = process.argv.slice(2); const SITE = path.resolve(SITED); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto('http://127.0.0.1:' + port + '/?show=ep1'); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(2000);
await page.keyboard.press('Space'); await sleep(800); await page.evaluate(() => { window.__b36.game.bot = true; window.__b36.game.skipRehearsal(); });
await page.waitForFunction(() => document.documentElement.classList.contains('quiet'), null, { timeout: 40000 }).catch(() => {}); await sleep(2000);
await page.evaluate(() => window.__b36.setPaused(true)); await sleep(500);
const R = await page.evaluate(() => {
  const v = window.__b36.view, r = v.renderer, gl = r.getContext(), sc = v.scene, cam = v.camera;
  const time = (n = 12) => { r.render(sc, cam); gl.finish(); const t0 = performance.now(); for (let i = 0; i < n; i++) { r.render(sc, cam); gl.finish(); } return +((performance.now() - t0) / n).toFixed(2); };
  const out = { base: time(), info: { calls: r.info.render.calls, tris: r.info.render.triangles, size: [r.domElement.width, r.domElement.height], pr: r.getPixelRatio(), shadow: r.shadowMap.enabled, programs: r.info.programs?.length } , parts: [] };
  const tris = o => { let t = 0; o.traverse(x => { if (x.isMesh && x.visible && x.geometry) { const g = x.geometry; t += (g.index ? g.index.count : (g.attributes.position?.count || 0)) / 3; } }); return Math.round(t); };
  const kids = []; const walk = (o, d) => { for (const c of o.children) { if (!c.visible) continue; kids.push([c, d]); if (d < 1 && c.children.length > 3) walk(c, d + 1); } }; walk(sc, 0);
  for (const [c, d] of kids) { c.visible = false; const t = time(6); c.visible = true; out.parts.push({ name: (c.name || c.type) + (c.material?.type ? ':' + c.material.type : '') + (d ? ' (child)' : ''), tris: tris(c), ms: t, save: +(out.base - t).toFixed(2) }); }
  out.parts.sort((a, b) => b.save - a.save); out.parts = out.parts.slice(0, 18);
  const pr0 = r.getPixelRatio(); for (const p of [0.33, 0.25]) { r.setPixelRatio(p); out['pr' + p] = time(); } r.setPixelRatio(pr0);
  // a frame as the page does it: render + the plaques overlay
  return out;
});
console.log('RESULT ' + JSON.stringify(R, null, 1));
await browser.close(); srv.close(); process.exit(0);
