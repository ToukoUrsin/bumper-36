// round 19 (look): do the story toys hide the table? For each toy, sampled over its arrival and walk: how far its real mesh
// bounds (projected) rise over the arch rail (px), how much of each pop bumper's screen box it covers while standing in front of
// it, and the horse/truck screen overlap. node tools/toyfit.mjs TAG [SITE] [sizes=1366x768,1920x1080] [query]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [TAG = 'toyfit', SITED = 'site', SIZES = '1366x768,1920x1080', QX = ''] = process.argv.slice(2); const SITE = path.resolve(SITED); const OUT = path.resolve('test-out/' + TAG); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = { errors: [], console: [], m: {} };
const measure = () => { const v = window.__b36.view, T = v.table, g = v.group; g.updateMatrixWorld(true);
  const box = (root) => { if (!root || !root.visible) return null; const pts = []; root.updateMatrixWorld(true); const V = root.position.clone();
    root.traverseVisible(o => { if (!o.isMesh || !o.geometry) return; const gb = o.geometry; if (!gb.boundingBox) gb.computeBoundingBox(); const b = gb.boundingBox;
      for (let k = 0; k < 8; k++) { V.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld); g.worldToLocal(V); const s = v.screenOf(V.x, -V.z, V.y); pts.push([s.x, s.y, -V.z]); } });
    if (!pts.length) return null; const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return { pts, r: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], ty: Math.min(...pts.map(p => p[2])) }; };
  // the arch rail's top edge on screen
  const a = T.arc, rail = []; for (let i = 0; i <= 90; i++) { const th = Math.PI * i / 90; const s = v.screenOf(a.cx + a.r * Math.cos(th), a.cy + a.r * Math.sin(th), 0.059); rail.push([s.x, s.y]); } rail.sort((p, q) => p[0] - q[0]);
  const railY = x => { if (x < rail[0][0] || x > rail[rail.length - 1][0]) return null; for (let i = 1; i < rail.length; i++) if (rail[i][0] >= x) { const [x0, y0] = rail[i - 1], [x1, y1] = rail[i]; return y0 + (y1 - y0) * ((x - x0) / Math.max(1e-6, x1 - x0)); } return null; };
  const out = {};
  for (const k of ['cow', 'horse', 'truck']) { const b = box(v[k]?.root); if (!b) continue; let over = 0; const landed = (v.toyT?.[k] ?? 9) > 0.4; if (landed) for (const [x, y] of b.pts) { const ry = railY(x); if (ry != null) over = Math.max(over, ry - y); }   // (the drop-in from above the glass is not counted)
    const bum = []; if (landed) for (const c of T.circles.filter(c => c.kind === 'bumper')) { if (b.ty > c.y - 0.01) continue; const p0 = v.screenOf(c.x - c.r, c.y, 0), p1 = v.screenOf(c.x + c.r, c.y, 0), p2 = v.screenOf(c.x, c.y, 0.05);
      const bx0 = p0.x, bx1 = p1.x, by0 = p2.y, by1 = Math.max(p0.y, p1.y) + 4; const ix = Math.max(0, Math.min(bx1, b.r[2]) - Math.max(bx0, b.r[0])), iy = Math.max(0, Math.min(by1, b.r[3]) - Math.max(by0, b.r[1])); bum.push(+(ix * iy / Math.max(1, (bx1 - bx0) * (by1 - by0))).toFixed(2)); }
    out[k] = { r: b.r.map(Math.round), over: Math.round(over), bumpers: bum }; }
  if (out.horse && out.truck) { const p = out.horse.r, q = out.truck.r; out.ht = Math.max(0, Math.min(p[2], q[2]) - Math.max(p[0], q[0])) * Math.max(0, Math.min(p[3], q[3]) - Math.max(p[1], q[1])); }
  return out; };
for (const sz of SIZES.split(',')) { const [w, h] = sz.split('x').map(Number);
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', e => R.errors.push(sz + ' ' + String(e))); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') R.console.push(sz + ' ' + m.text()); });
  await page.goto('http://localhost:' + port + '/?show=ep1&noadapt' + QX); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await sleep(1200);
  await page.keyboard.press('Space'); await page.evaluate(() => { window.__b36.game.bot = true; }); await sleep(2500);
  const M = R.m[sz] = {};
  for (const [w2, k] of [['cow', 'cow'], ['horse', 'horse'], ['fire', 'truck']]) {
    await page.evaluate(w2 => window.__b36.game.comeTrue(w2, w2.toUpperCase()), w2);
    const worst = { over: 0, bump: 0, ht: 0 }; const t0 = Date.now();
    while (Date.now() - t0 < 6000) { const o = await page.evaluate(measure); for (const kk of ['cow', 'horse', 'truck']) if (o[kk]) { worst.over = Math.max(worst.over, o[kk].over); if (kk === 'cow') worst.bump = Math.max(worst.bump, ...o.cow.bumpers, 0); } worst.ht = Math.max(worst.ht, o.ht || 0); worst.last = o; await sleep(120); }
    M[k] = worst; await page.screenshot({ path: OUT + '/' + k + '-' + sz + '.png' });
    console.log('step toyfit ' + sz + ' ' + k + ' ' + JSON.stringify(worst));
  }
  await page.close();
}
fs.writeFileSync(OUT + '/toyfit.json', JSON.stringify(R, null, 1));
console.log('ERRS', JSON.stringify(R.errors), 'CONSOLE', JSON.stringify(R.console)); await browser.close(); srv.close(); process.exit(0);
