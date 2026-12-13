// round C: where a software-GL frame goes. On the air with the bot, measures table pictures a second (mean) with parts of the page hidden,
// then the frame times through the closing and the hand-off to the paper. node tools/fps-budget.mjs [site] [WxH]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITED = 'site', SIZE = '1366x768'] = process.argv.slice(2); const SITE = path.resolve(SITED); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms)); const cons = [];
const page = await browser.newPage({ viewport: { width: W, height: H } }); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') cons.push(m.text().slice(0, 160)); });
const meas = (secs) => page.evaluate(secs => new Promise(r => { const v = window.__b36.view; const d0 = v.draws; const t0 = performance.now(); const iv = []; let last = t0; const js = [];
  const f = t => { iv.push(t - last); last = t; if (window.__js) js.push(window.__js.ren + window.__js.upd); if (t - t0 < secs * 1000) requestAnimationFrame(f); else { const s = [...iv].sort((a, b) => a - b); r({ dps: +((v.draws - d0) * 1000 / (t - t0)).toFixed(1), pageFps: +(1000 * iv.length / (t - t0)).toFixed(1), p90: Math.round(s[Math.floor(s.length * 0.9)]), max: Math.round(s[s.length - 1]), js: js.length ? +js.at(-1).toFixed(1) : null }); } };
  requestAnimationFrame(f); }), secs);
await page.goto('http://127.0.0.1:' + port + '/?show=ep1'); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(2500);
const R = { title: await meas(5) };
await page.keyboard.press('Space'); await sleep(800); await page.evaluate(() => { window.__b36.game.bot = true; window.__b36.game.skipRehearsal(); });
await page.waitForFunction(() => document.documentElement.classList.contains('quiet'), null, { timeout: 40000 }).catch(() => {}); await sleep(2500);
const css = async (s) => page.evaluate(s => { let e = document.getElementById('__probecss'); if (!e) { e = document.createElement('style'); e.id = '__probecss'; document.head.append(e); } e.textContent = s; }, s);
for (const [k, s] of [['base', ''], ['noCast', '#cast{display:none!important}'], ['noBand', '#bg{display:none!important}'], ['noRoom', '#room{display:none!important}'], ['noPlates', '#plq,#callout,#edgemk{display:none!important}'], ['noDom', '#cast,#bg,#room,#plq,#callout,#edgemk,#castL,#flashfx{display:none!important}'], ['base2', '']]) { await css(s); await sleep(800); R[k] = await meas(5); console.log('step ' + k + ' ' + JSON.stringify(R[k])); }
await css('');
// the table's own draws: none for 4 s (the page and its layers alone), then with the small meshes (under 300 triangles) hidden
await page.evaluate(() => window.__b36.view.setRenderEvery(1000)); await sleep(600); R.noTable = await meas(4); await page.evaluate(() => window.__b36.view.setRenderEvery(1)); console.log('step noTable ' + JSON.stringify(R.noTable));
R.smallMeshes = await page.evaluate(() => { const s = window.__b36.view.scene; const hid = []; s.traverse(o => { if (o.isMesh && o.visible && o.geometry) { const g = o.geometry; const t = (g.index ? g.index.count : (g.attributes.position?.count || 0)) / 3; if (t < 300) { o.visible = false; hid.push(o); } } }); window.__hid = hid; return hid.length; });
await sleep(600); R.noSmall = await meas(4); await page.evaluate(() => { for (const o of window.__hid) o.visible = true; }); console.log('step noSmall ' + JSON.stringify(R.noSmall) + ' hid ' + R.smallMeshes);
R.drawCalls = await page.evaluate(() => window.__b36.view.renderer.info.render.calls);
const pr0 = await page.evaluate(() => window.__perf?.pr ?? null);
for (const p of [0.4, 0.33]) { await page.evaluate(p => window.__b36.view.setPixelRatio(p), p); await sleep(800); R['pr' + p] = await meas(5); console.log('step pr' + p + ' ' + JSON.stringify(R['pr' + p])); }
await page.evaluate(p => window.__b36.view.setPixelRatio(p), pr0 || 0.5);
R.view = await page.evaluate(() => { const r = window.__b36.view.renderer; return { calls: r.info.render.calls, tris: r.info.render.triangles, w: r.domElement.width, h: r.domElement.height, perf: window.__perf }; });
// the closing and the hand-off to the paper: every frame's interval from the sign-off to 3 s after the paper
await page.evaluate(() => { window.__fr = []; let last = performance.now(); const f = t => { window.__fr.push([Math.round(t), Math.round(t - last), window.__b36.state, window.__b36.game.finale?.phase || '']); last = t; if (window.__fr.length < 20000) requestAnimationFrame(f); }; requestAnimationFrame(f); window.__b36.game.signOffEarly(); });
await page.waitForFunction(() => window.__b36.state === 'paper', null, { timeout: 120000 }).catch(() => {}); await sleep(3000);
const fr = await page.evaluate(() => window.__fr); const iP = fr.findIndex(x => x[2] === 'paper');
const around = iP >= 0 ? fr.slice(Math.max(0, iP - 60), iP + 120) : []; const fin = fr.filter(x => x[3] && x[2] === 'play');
R.closing = { frames: fin.length, secs: fin.length ? +((fin.at(-1)[0] - fin[0][0]) / 1000).toFixed(1) : 0, fps: fin.length > 1 ? +(1000 * fin.length / (fin.at(-1)[0] - fin[0][0])).toFixed(1) : null, max: Math.max(0, ...fin.map(x => x[1])) };
R.paperHandoff = { maxMs: Math.max(0, ...around.map(x => x[1])), over100: around.filter(x => x[1] > 100).map(x => x[1]) };
console.log('RESULT ' + JSON.stringify(R)); console.log('CONSOLE ' + JSON.stringify([...new Set(cons)].slice(0, 12)));
await browser.close(); srv.close(); process.exit(0);
