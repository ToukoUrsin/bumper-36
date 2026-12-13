// round D: does SwiftShader's CPU follow draw calls or pixels? A bare WebGL page with N tiny draws a frame, then the game with parts switched off.
// Per state: page fps, table pictures/s, GL draw calls/s from the game's context, the GPU process's marl workers (Thread<NN>) in cores, cgroup throttling.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [SITED = 'site', SIZE = '1366x768', SECS = '5'] = process.argv.slice(2); const SITE = path.resolve(SITED); const [W, H] = SIZE.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const BARE = '<!doctype html><body style="margin:0;background:#000"><canvas id=c width=PX height=PX style="width:PXpx;height:PXpx"></canvas><script>const c=document.getElementById("c"),g=c.getContext("webgl2",{antialias:false});const vs=g.createShader(g.VERTEX_SHADER);g.shaderSource(vs,"#version 300 es\nin vec2 p;uniform float k;void main(){gl_Position=vec4(p*0.1+vec2(k,0.),0.,1.);}");g.compileShader(vs);const fs=g.createShader(g.FRAGMENT_SHADER);g.shaderSource(fs,"#version 300 es\nprecision mediump float;out vec4 o;void main(){o=vec4(1.,.5,0.,1.);}");g.compileShader(fs);const pr=g.createProgram();g.attachShader(pr,vs);g.attachShader(pr,fs);g.linkProgram(pr);g.useProgram(pr);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);const u=g.getUniformLocation(pr,"k");window.N=0;window.F=0;function f(){g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT);for(let i=0;i<window.N;i++){g.uniform1f(u,(i%20)/20-0.5);g.drawArrays(g.TRIANGLES,0,3);}window.F++;requestAnimationFrame(f);}requestAnimationFrame(f);</script>';
const srv = http.createServer((req, res) => { const url = new URL(req.url, 'http://x'); if (url.pathname === '/bare') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(BARE.replaceAll('PX', url.searchParams.get('px') || '64')); return; } const u = decodeURIComponent(url.pathname); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const rd = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
function workers() { let t = 0, all = 0; for (const pid of fs.readdirSync('/proc').filter(x => /^\d+$/.test(x))) { const cl = rd('/proc/' + pid + '/cmdline'); if (!/chrom|headless_shell/i.test(cl)) continue; let tids = []; try { tids = fs.readdirSync('/proc/' + pid + '/task'); } catch { continue; } for (const tid of tids) { const s = rd('/proc/' + pid + '/task/' + tid + '/stat'); const i = s.lastIndexOf(')'); if (i < 0) continue; const f = s.slice(i + 2).split(' '); const k = +f[11] + +f[12]; all += k; if (/Thread<\d+>/.test(s.slice(0, i + 1))) t += k; } } return { t, all }; }
const cg = () => { const o = {}; for (const l of rd('/sys/fs/cgroup/cpu.stat').split('\n')) { const [k, v] = l.split(' '); if (k) o[k] = +v; } return o; };
async function meas(page, label, secs, extra) {
  const w0 = workers(), c0 = cg(); const t0 = Date.now();
  const s = await page.evaluate(async secs => { const v = window.__b36?.view; const d0 = v ? v.draws : 0; const gc0 = window.__gc || 0; const f0 = window.F || 0; let n = 0; const t0 = performance.now(); const iv = []; let last = t0; await new Promise(r => { const f = t => { iv.push(t - last); last = t; n++; if (t - t0 < secs * 1000) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); }); const dt = (performance.now() - t0) / 1000; iv.sort((a, b) => a - b);
    return { fps: +(n / dt).toFixed(1), p90: Math.round(iv[Math.floor(iv.length * 0.9)]), dps: v ? +((v.draws - d0) / dt).toFixed(1) : +(((window.F || 0) - f0) / dt).toFixed(1), glCalls: +(((window.__gc || 0) - gc0) / dt).toFixed(0) }; }, secs);
  const w1 = workers(), c1 = cg(); const el = (Date.now() - t0) / 1000;
  const r = { label, ...s, marl: +((w1.t - w0.t) / 100 / el).toFixed(2), chrome: +((w1.all - w0.all) / 100 / el).toFixed(2), thr: +(((c1.nr_throttled || 0) - (c0.nr_throttled || 0)) / Math.max(1, (c1.nr_periods || 0) - (c0.nr_periods || 0))).toFixed(2), ...(extra || {}) };
  console.log('EXP ' + JSON.stringify(r)); return r;
}
// 1) bare page: N one-triangle draws a frame on a 64 px canvas (and 600 px)
{ const page = await browser.newPage({ viewport: { width: W, height: H } });
  for (const px of [64, 600]) { await page.goto('http://127.0.0.1:' + port + '/bare?px=' + px); await sleep(1000);
    for (const N of [0, 1, 10, 60, 200]) { await page.evaluate(n => { window.N = n; }, N); await sleep(700); await meas(page, 'bare px' + px + ' N' + N, +SECS); } }
  await page.close(); }
// 2) the game
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto('http://127.0.0.1:' + port + '/?show=ep1'); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await sleep(3000);
await page.evaluate(() => { const g = window.__b36.view.renderer.getContext(); window.__gc = 0; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear']) { const o = g[k].bind(g); g[k] = (...a) => { window.__gc++; return o(...a); }; } });
const css = s => page.evaluate(s => { let e = document.getElementById('__x'); if (!e) { e = document.createElement('style'); e.id = '__x'; document.head.append(e); } e.textContent = s; }, s);
const HIDE = 'body *:not(#root):not(#table):not(canvas){visibility:hidden!important;animation:none!important;transition:none!important}';
await meas(page, 'title', +SECS);
await css(HIDE); await sleep(600); await meas(page, 'title noDom', +SECS); await css('');
await page.evaluate(() => window.__b36.view.setRenderEvery(100000)); await sleep(600); await meas(page, 'title noTable', +SECS);
await css(HIDE); await sleep(600); await meas(page, 'title nothing', +SECS); await css('');
await page.keyboard.press('Space'); await sleep(500); await page.evaluate(() => { window.__b36.game.bot = true; window.__b36.game.skipRehearsal(); });
await page.waitForFunction(() => document.documentElement.classList.contains('quiet'), null, { timeout: 40000 }).catch(() => {}); await sleep(2000);
await meas(page, 'play', +SECS);
await css(HIDE); await sleep(600); await meas(page, 'play noDom', +SECS);
// one GL draw call per frame instead of the scene: every mesh but the biggest hidden
await page.evaluate(() => { const s = window.__b36.view.scene; const ms = []; s.traverse(o => { if (o.isMesh && o.visible) ms.push(o); }); ms.sort((a, b) => (b.geometry.index ? b.geometry.index.count : b.geometry.attributes.position.count) - (a.geometry.index ? a.geometry.index.count : a.geometry.attributes.position.count)); window.__hid = ms.slice(8); for (const o of window.__hid) o.visible = false; window.__nm = ms.length; });
await sleep(600); await meas(page, 'play noDom 8 meshes', +SECS, { meshes: await page.evaluate(() => window.__nm) });
await page.evaluate(() => { for (const o of window.__hid) o.visible = true; }); await css('');
await page.evaluate(() => window.__b36.view.setRenderEvery(100000)); await sleep(600); await meas(page, 'play noTable', +SECS);
await css(HIDE); await sleep(600); await meas(page, 'play nothing', +SECS); await css(''); await page.evaluate(() => window.__b36.view.setRenderEvery(1));
await browser.close(); srv.close(); process.exit(0);
