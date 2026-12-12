// Round 7 look: fresh full-screen looks at 1920x1080 (title, play, low/high), the cue callout against the names near its
// target (1280x720), the wet table after THUNDER and the horse after HOOVES, software-GL fps at 1920x1080. node tools/r9shots.mjs TAG [baseSiteDir]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const TAG = process.argv[2] || 'r9'; const BASE = process.argv[3] ? path.resolve(process.argv[3]) : null; const SITE = path.resolve('site'); const OUT = path.resolve('test-out/' + TAG); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
async function serve(dir) { const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(dir, u === '/' ? 'index.html' : u); if (!f.startsWith(dir) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); await new Promise(r => srv.listen(0, r)); return srv.address().port; }
const port = await serve(SITE); const bport = BASE ? await serve(BASE) : null;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const rep = { errors: [], console: [], looks: [], cues: [], perf: [] }; const sleep = ms => new Promise(r => setTimeout(r, ms));
const T0 = Date.now(); const step = m => console.log('step ' + ((Date.now() - T0) / 1000).toFixed(0) + 's ' + m);
const within = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout: ' + what)), ms))]);
async function open(p, w, h, qs, label) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', e => rep.errors.push(label + ': ' + String(e).slice(0, 400)));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') rep.console.push(label + ' ' + m.type() + ': ' + m.text().slice(0, 300)); });
  await page.goto('http://localhost:' + p + '/' + qs); await page.waitForFunction(() => window.__ready, null, { timeout: 30000 });
  return page;
}
const go = async page => { await page.keyboard.press('Space'); await page.evaluate(() => { window.__b36.game.bot = true; }); };
const freeze = () => { const B = window.__b36; B.setPaused(true); document.getElementById('pause').style.display = 'none'; };
async function looks(p, label, tq) {
  const tag = label + '-' + (tq ? 'hi' : 'low') + '-1920x1080'; step('looks ' + tag);
  const page = await open(p, 1920, 1080, '?show=ep2' + tq, tag); await sleep(2500);
  await page.screenshot({ path: OUT + '/' + tag + '-title.png' });
  await go(page); await sleep(7000); await page.screenshot({ path: OUT + '/' + tag + '-play.png' });
  await page.evaluate(() => window.__b36.game.comeTrue('horse', 'HOOVES')); await sleep(2500); await page.screenshot({ path: OUT + '/' + tag + '-horse.png' });
  await page.evaluate(() => window.__b36.game.comeTrue('storm', 'THUNDER')); await sleep(4500); await page.screenshot({ path: OUT + '/' + tag + '-storm.png' });
  const horse = await page.evaluate(() => { const v = window.__b36.view, h = window.__b36.game.horse; const p = v.screenOf(h.x, h.y, 0.03); return { x: Math.round(p.x), y: Math.round(p.y) }; });
  await page.evaluate(() => window.__b36.game.signOffEarly()); await sleep(2600); await page.screenshot({ path: OUT + '/' + tag + '-finale-wide.png' });
  rep.looks.push({ tag, horse, perf: await page.evaluate(() => window.__perf || null) }); await page.close();
}
// the open cue's callout against the names near its target: overlap of the bubble with every visible name, and with the target
const coProbe = () => { const B = window.__b36, v = B.view; const co = document.getElementById('callout'); if (!co || co.classList.contains('hidden') || !v.coId) return null;
  const r = co.getBoundingClientRect(); const ov = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const names = []; for (const e of document.querySelectorAll('#plq .pl')) { if (e.classList.contains('hid')) continue; const q = e.getBoundingClientRect(); const a = ov(r, q); if (a > 4) names.push(e.textContent + ':' + Math.round(a)); }
  const q = v.objXY(v.coId, 0.01); const t = v.screenOf(q.x, q.y, 0.02); const tb = { left: t.x - 14, right: t.x + 14, top: t.y - 14, bottom: t.y + 14 };
  return { id: v.coId, cls: co.className, names, target: Math.round(ov(r, tb)), box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] }; };
async function cues(p, label, ep) {
  const tag = label + '-' + ep + '-1280x720'; step('cues ' + tag);
  const page = await open(p, 1280, 720, '?show=' + ep, tag); await sleep(800); await go(page);
  const seen = new Set(); let shots = 0; const t1 = Date.now() + 70000; const samples = [];
  while (Date.now() < t1 && shots < 4) {
    const s = await page.evaluate(coProbe);
    if (s) { samples.push(s); if (!seen.has(s.id)) { seen.add(s.id); await sleep(500); const s2 = await page.evaluate(coProbe); if (s2) { await page.screenshot({ path: OUT + '/' + tag + '-cue-' + s2.id + '.png' }); rep.cues.push({ tag, shot: true, ...s2 }); shots++; } } }
    await sleep(300);
  }
  const bad = samples.filter(s => s.names.length || s.target > 0);
  rep.cues.push({ tag, samples: samples.length, overNames: samples.filter(s => s.names.length).length, overTarget: samples.filter(s => s.target > 0).length, worst: bad.slice(0, 6) });
  await page.close();
}
async function fps(page, secs) {
  const d0 = await page.evaluate(() => window.__b36.view.draws);
  const s = await within(page.evaluate(secs => new Promise(r => { const ts = []; const f = t => { ts.push(t); if (t - ts[0] < secs * 1000) requestAnimationFrame(f); else { const d = ts.slice(1).map((t, i) => t - ts[i]).sort((a, b) => a - b); r({ fps: +(1000 * (ts.length - 1) / (ts.at(-1) - ts[0])).toFixed(1), p95: +d[Math.floor(d.length * 0.95)].toFixed(1) }); } }; requestAnimationFrame(f); }), secs), secs * 1000 + 30000, 'fps');
  const d1 = await page.evaluate(() => window.__b36.view.draws); s.draws = +((d1 - d0) / secs).toFixed(1);
  Object.assign(s, await page.evaluate(() => { const c = window.__b36.view.renderer.domElement; return { perf: window.__perf || null, js: window.__js || null, gl: c.width + 'x' + c.height, info: window.__b36.view.info() }; }));
  return s;
}
async function perf(p, label) {
  step('perf ' + label); const page = await open(p, 1920, 1080, '?show=ep1', 'perf-' + label); await sleep(3000);
  const title = await fps(page, 8); await go(page); await sleep(8000); const play = await fps(page, 20);
  rep.perf.push({ label, title, play }); await page.close();
}
try {
  if (!process.env.NO_LOOKS) for (const tq of ['', '&tier=high&noadapt']) { await looks(port, 'new', tq); if (bport && process.env.BASE_LOOKS) await looks(bport, 'base', tq); }
  if (!process.env.NO_CUES) for (const ep of ['ep2', 'ep1']) { await cues(port, 'new', ep); if (bport) await cues(bport, 'base', ep); }
  if (!process.env.NO_PERF) for (let k = 0; k < 3; k++) { await perf(port, 'new'); if (bport) await perf(bport, 'base'); }
} catch (e) { rep.errors.push('runner: ' + String(e).slice(0, 400)); }
fs.writeFileSync(OUT + '/report.json', JSON.stringify(rep, null, 1)); console.log(JSON.stringify(rep)); await browser.close(); process.exit(0);
