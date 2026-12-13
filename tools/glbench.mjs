// GL cost per frame on software GL, measured inside one page: renders timed with a 1-px read (gl finish), variants
// interleaved so machine drift cancels; then a leave-one-out pass over every visible mesh. node tools/glbench.mjs TAG
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const TAG = process.argv[2] || 'glb'; const SITE = path.resolve('site'); const OUT = path.resolve('test-out/' + TAG); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rep = { errors: [], sizes: [] };
for (const [w, h, storm] of [[1920, 1080, 0], [1920, 1080, 1], [1280, 720, 0]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } }); page.on('pageerror', e => rep.errors.push(String(e).slice(0, 300)));
  await page.goto('http://localhost:' + port + '/?show=ep1&noadapt'); await page.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await sleep(1500);
  await page.keyboard.press('Space'); await page.evaluate(() => { window.__b36.game.bot = true; }); await sleep(5000);
  if (storm) { await page.evaluate(() => window.__b36.game.comeTrue('storm', 'THUNDER')); await sleep(3000); }
  const r = await page.evaluate(() => {
    const B = window.__b36, v = B.view; v.setPixelRatio(0.5); B.setPaused(true);
    const R = v.renderer, gl = R.getContext(), px = new Uint8Array(4);
    const one = () => { const t = performance.now(); R.render(v.scene, v.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
    const med = (n) => { const a = []; for (let i = 0; i < n; i++) a.push(one()); a.sort((x, y) => x - y); return a[n >> 1]; };
    for (let i = 0; i < 4; i++) one();
    const meshes = []; v.scene.traverse(o => { if ((o.isMesh || o.isSprite || o.isPoints || o.isInstancedMesh) && o.visible) { let p = o.parent, vis = true; while (p) { if (!p.visible) vis = false; p = p.parent; } if (vis) meshes.push(o); } });
    const hide = (pred) => { const hid = []; for (const o of meshes) if (pred(o)) { o.visible = false; hid.push(o); } return () => { for (const o of hid) o.visible = true; }; };
    const VAR = { base: () => () => {}, noTransp: () => hide(o => o.material && o.material.transparent), noOpaque: () => hide(o => o.material && !o.material.transparent && o !== v.glRoom), noRoom: () => hide(o => o === v.glRoom), all: () => hide(() => true),
      roomHalf: () => { const u = v.glRoom.material.uniforms, old = u.tex.value, img = old.image, c2 = document.createElement('canvas'); c2.width = img.width >> 1; c2.height = img.height >> 1; const g = c2.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c2.width, c2.height); const t = new old.constructor(c2); t.generateMipmaps = false; t.minFilter = t.magFilter = 1006; t.colorSpace = old.colorSpace; u.tex.value = t; return () => { u.tex.value = old; t.dispose(); }; },
      mipNearest: () => { const back = []; v.scene.traverse(o => { const m = o.material; if (!m) return; for (const k of ['map', 'matcap', 'alphaMap']) { const t = m[k]; if (t && t.minFilter === 1008) { back.push(t); t.minFilter = 1007; t.needsUpdate = true; } } }); return () => { for (const t of back) { t.minFilter = 1008; t.needsUpdate = true; } }; },
      noLambert: () => hide(o => o.material && o.material.isMeshLambertMaterial),
      noMatcap: () => hide(o => o.material && o.material.isMeshMatcapMaterial),
      noBasicOpaque: () => hide(o => o.material && o.material.isMeshBasicMaterial && !o.material.transparent),
      noBig: () => hide(o => o.material && o.material.isMeshBasicMaterial && !o.material.transparent && o.geometry.attributes.position.count === 4) };
    const res = {}; for (const k in VAR) res[k] = [];
    for (let round = 0; round < 3; round++) for (const k in VAR) { const undo = VAR[k](); res[k].push(med(5)); undo(); }
    const out = {}; for (const k in res) { const a = res[k].sort((x, y) => x - y); out[k] = +a[1].toFixed(1); }
    const base = out.base; const loo = [];
    for (const o of meshes) { o.visible = false; const t = med(3); o.visible = true; const m = o.material || {}; loo.push({ name: (o.name || o.type) + ':' + (m.type || '') + (m.transparent ? ':T' : '') + ':' + (m.map ? 'map' : '') + ':ro' + o.renderOrder + ':v' + (o.geometry?.attributes?.position?.count || 0), save: +(base - t).toFixed(1) }); }
    loo.sort((a, b) => b.save - a.save);
    const c = R.domElement; B.setPaused(false);
    return { gl: c.width + 'x' + c.height, info: v.info(), n: meshes.length, ms: out, top: loo.slice(0, 18) };
  });
  rep.sizes.push({ size: w + 'x' + h, storm, ...r }); console.log('step ' + w + (storm ? ' storm ' : ' ') + JSON.stringify(r.ms));
  await page.close();
}
fs.writeFileSync(OUT + '/report.json', JSON.stringify(rep, null, 1)); await browser.close(); process.exit(0);
