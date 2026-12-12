// round 19 (look): where a software-GL frame's fill goes. In play at a size, for each pixel ratio: the GL draw alone (synchronous,
// a 1-px read after each), then at one ratio the draw with each of the table's parts hidden in turn, and with every material swapped
// for a flat one. node tools/fillprobe.mjs [site] [WxH] [prs=0.5,0.75,1] [prParts=1] [query]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITED = 'site', SIZE = '1366x768', PRS = '0.5,0.75,1', PRP = '1', QX = ''] = process.argv.slice(2); const SITE = path.resolve(SITED); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = [];
page.on('pageerror', e => errs.push(String(e)));
await page.goto('http://localhost:' + port + '/?show=ep1&noadapt' + QX); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await new Promise(r => setTimeout(r, 1500));
await page.keyboard.press('Space'); await page.evaluate(() => { window.__b36.game.bot = true; }); await new Promise(r => setTimeout(r, 5000));
const out = await page.evaluate(({ prs, prp }) => { const B = window.__b36, v = B.view, R = v.renderer, gl = R.getContext(); B.paused = true;
  const px = new Uint8Array(4); const time = (n = 12) => { v.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = performance.now(); for (let i = 0; i < n; i++) { v.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return +((performance.now() - t) / n).toFixed(1); };
  const o = { pr: {}, parts: [], info: null };
  // stop the page's own loop drawing in between: the view's render is called by main's loop; freeze it
  const keep = v.render; v.render = () => {};
  for (const p of prs) { v.setPixelRatio(p); o.pr[p] = time(); }
  v.setPixelRatio(prp); const base = o.base = time(16);
  R.info.autoReset = false; R.info.reset(); v.draw(); o.info = { calls: R.info.render.calls, tris: R.info.render.triangles }; R.info.autoReset = true;
  const name = x => { let n = x.name || x.type; const ms = []; x.traverse(c => { if (c.isMesh || c.isPoints || c.isSprite) ms.push(c); }); const m = ms[0]?.material; return n + '[' + ms.length + (m ? ' ' + (Array.isArray(m) ? 'multi' : m.type + (m.map ? ' map' : '') + (m.transparent ? ' tr' : '') + (m.blending === 2 ? ' add' : '')) : '') + ']'; };
  const kids = [...v.scene.children.filter(c => c !== v.group), ...v.group.children];
  for (const k of kids) { if (!k.visible) continue; k.visible = false; const t = time(8); k.visible = true; o.parts.push([name(k), +(base - t).toFixed(1)]); }
  o.parts.sort((a, b) => b[1] - a[1]);
  // every part hidden: the clear alone
  const vis = kids.map(k => k.visible); kids.forEach(k => k.visible = false); o.clear = time(8); kids.forEach((k, i) => k.visible = vis[i]);
  v.render = keep; return o; }, { prs: PRS.split(',').map(Number), prp: Number(PRP) });
console.log('FILL', JSON.stringify(out));
console.log('ERRS', JSON.stringify(errs)); await browser.close(); srv.close(); process.exit(0);
