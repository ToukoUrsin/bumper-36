// round 19 (look): the shader programs the lazy warm-up links after the title, per hidden piece: how long each piece's first
// draw blocks and which programs it adds. node tools/progprobe.mjs [site] [WxH]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITED = 'site', SIZE = '1366x768'] = process.argv.slice(2); const SITE = path.resolve(SITED); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H } }); const errs = [];
page.on('pageerror', e => errs.push(String(e)));
await page.addInitScript(() => { window.__noWarm = true; });
await page.goto('http://localhost:' + port + '/?show=ep1&noadapt'); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
const out = await page.evaluate(() => { const v = window.__b36.view, R = v.renderer; const q = v.warmQ.slice(); v.warmQ = [];
  const progs = () => (R.info.programs || []).map(p => p.name + ':' + p.id);
  const o = { at: progs(), steps: [] };
  for (const root of q) { if (root.visible || !root.parent) continue; const before = new Set(progs()); const mats = new Set(); root.traverse(c => { const m = c.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => mats.add(x.type + (x.map ? '+map' : '') + (x.vertexColors ? '+vc' : '') + (x.onBeforeCompile && x.onBeforeCompile.toString().length > 40 ? '+obc' : '') + (x.blending === 2 ? '+add' : ''))); });
    const t = performance.now(); root.visible = true; const back = v.warmUndo(root); try { v.drawOnce(); } finally { back(); root.visible = false; }
    const ms = performance.now() - t; const added = progs().filter(p => !before.has(p));
    o.steps.push({ root: (root.name || root.type) + '/' + root.children.length, ms: Math.round(ms), added, mats: [...mats] }); }
  return o; });
console.log('PROG', JSON.stringify(out, null, 1));
console.log('ERRS', JSON.stringify(errs)); await browser.close(); srv.close(); process.exit(0);
