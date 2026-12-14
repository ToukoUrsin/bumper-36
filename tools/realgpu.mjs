// real-GPU probe over raw CDP (node 22, no playwright): node realgpu.mjs <mode> <url|siteDir> <WxH> <outdir> [flags...]
// mode: probe (renderer only) | prod (title fps + play via keys, no hooks) | test (test build with hooks: title, play, set pieces, all-on, paper)
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http';
const [MODE = 'probe', TARGET = 'about:blank', SIZE = '1366x768', OUT = 'out', ...EXTRA] = process.argv.slice(2); const [W, H] = SIZE.split('x').map(Number);
const CH = process.env.CH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'; const PORT = 9300 + Math.floor(Math.random() * 500);
const sleep = ms => new Promise(r => setTimeout(r, ms)); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4' };
let R = null; let url = TARGET, srv = null;
if (!/^(https?:|about:|data:)/.test(TARGET)) { const SITE = path.resolve(TARGET); srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); await new Promise(r => srv.listen(0, '127.0.0.1', r)); url = 'http://127.0.0.1:' + srv.address().port + '/'; }
const QS = process.env.QS || ''; if (QS) url += (url.includes('?') ? '&' : '?') + QS;
const ud = '/tmp/rgpu-' + PORT; const args = [...(process.env.CH ? [] : ['--headless']), '--remote-debugging-port=' + PORT, '--user-data-dir=' + ud, '--window-size=' + W + ',' + H, '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', '--mute-audio', ...EXTRA, 'about:blank'];
const ch = spawn(CH, args, { stdio: ['ignore', 'ignore', 'pipe'] }); let chErr = ''; ch.stderr.on('data', d => { chErr += d; if (chErr.length > 20000) chErr = chErr.slice(-10000); });
const done = async (code = 0) => { try { ch.kill('SIGKILL'); } catch {} srv?.close(); await sleep(300); fs.rmSync(ud, { recursive: true, force: true }); process.exit(code); };
setTimeout(() => { console.log('RG TIMEOUT ' + JSON.stringify(R || {}).slice(0, 3000)); done(2); }, Number(process.env.RG_MAX || 240) * 1000);
let tgt; for (let i = 0; i < 60; i++) { try { const l = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json(); tgt = l.find(x => x.type === 'page'); if (tgt) break; } catch {} await sleep(250); }
if (!tgt) { console.log('RG nochrome', chErr.slice(-800)); await done(3); }
const ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const pend = new Map(); const events = []; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p[1](new Error(JSON.stringify(d.error))) : p[0](d.result); } else if (d.method) events.push(d); };
const cdp = (method, params = {}) => new Promise((r, j) => { const i = ++id; pend.set(i, [r, j]); ws.send(JSON.stringify({ id: i, method, params })); });
const LOG = (...a) => console.log('RGLOG', ((Date.now() - T00) / 1000).toFixed(1), ...a); const T00 = Date.now();
const ev = async (expr, await_ = true) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: await_, returnByValue: true }); if (r.exceptionDetails) throw new Error('eval: ' + JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; };
const waitFor = async (expr, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await ev(expr, false)) return true; } catch {} await sleep(250); } return false; };
const shotSC = async name => { let got = null; const before = events.length; await cdp('Page.startScreencast', { format: 'png', everyNthFrame: 1 }); const t = Date.now(); while (Date.now() - t < 6000 && !got) { for (let i = before; i < events.length; i++) if (events[i].method === 'Page.screencastFrame') { got = events[i].params; break; } await sleep(100); } await cdp('Page.stopScreencast'); if (got) { await cdp('Page.screencastFrameAck', { sessionId: got.sessionId }).catch(() => {}); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(got.data, 'base64')); return true; } LOG('screencast none', name); return false; };
const shot = async name => { if (await shotSC(name)) return; const r = await Promise.race([cdp('Page.captureScreenshot', { format: 'png', ...(process.env.NOSURF ? { fromSurface: false } : {}) }), sleep(15000).then(() => null)]); if (!r) { LOG('shot timeout', name); return; } fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(r.data, 'base64')); };
const key = async (k, code, kc, holdMs = 60) => { await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: kc }); await sleep(holdMs); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: kc }); };
await cdp('Page.enable'); await cdp('Runtime.enable'); if (!process.env.NOEMU) await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: Number(process.env.DPR || 1), mobile: false });
R = { mode: MODE, size: SIZE, dpr: Number(process.env.DPR || 1), url: url.replace(/127\.0\.0\.1:\d+/, 'local'), chrome: (await (await fetch('http://127.0.0.1:' + PORT + '/json/version')).json()).Browser, flags: EXTRA };
const RENDERER = "(() => { const c = document.createElement('canvas'); const gl = c.getContext('webgl2') || c.getContext('webgl'); if (!gl) return 'none'; const e = gl.getExtension('WEBGL_debug_renderer_info'); return { r: e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER), v: e ? gl.getParameter(e.UNMASKED_VENDOR_WEBGL) : '', gl2: !!c.getContext('webgl2'), ver: gl.getParameter(gl.VERSION) }; })()";
// rAF sample: page frames, table draws (test build), cpu-free
const SAMPLE = secs => "new Promise(r => { const v = window.__b36 && window.__b36.view; const ts = [], ra = []; let dl = v ? v.draws : 0, t0 = 0; const f = t => { if (!t0) t0 = t; ra.push(t); if (v && v.draws !== dl) { dl = v.draws; ts.push(t); } if (t - t0 < " + secs * 1000 + ") requestAnimationFrame(f); else { const st = a => { const iv = a.slice(1).map((t, i) => t - a[i]).sort((x, y) => x - y); if (!iv.length) return null; const q = p => +iv[Math.min(iv.length - 1, Math.floor(p * iv.length))].toFixed(1); return { fps: +(1000 * iv.length / (a[a.length - 1] - a[0])).toFixed(1), p50: q(0.5), p90: q(0.9), p99: q(0.99), max: Math.round(iv[iv.length - 1]), over50: iv.filter(x => x > 50).length, n: iv.length }; }; r({ page: st(ra), table: v ? st(ts) : null, perf: window.__perf || null, tier: window.__b36 ? window.__b36.tier : null, canvas: (() => { const c = document.getElementById('table') || document.querySelector('canvas'); return c ? [c.width, c.height, c.clientWidth, c.clientHeight] : null; })(), state: window.__b36 ? window.__b36.state : null }); } }; requestAnimationFrame(f); })";
try {
  if (MODE === 'lane') {
    await cdp('Page.navigate', { url }); await waitFor('window.__ready === true', 60000); await sleep(6000);
    await key(' ', 'Space', 32); for (const ms of [800, 2500, 6000]) { await sleep(ms); await shot('lane-reh-' + ms + '-' + SIZE); }
    await ev('(() => { const g = window.__b36.game; g.skipRehearsal(); return 1; })()'); await sleep(2500); await shot('lane-air-' + SIZE);
    R.laneBoxes = await ev("(() => { const o = {}; for (const id of ['launch', 'apcue', 'apline', 'castcap', 'holdlamp', 'banner']) { const e = document.getElementById(id); if (!e) continue; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); o[id] = [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom), cs.display, cs.visibility]; } const v = window.__b36.view; const lane = v.screenOf(0.29, 0.02, 0.01), lane2 = v.screenOf(0.29, 0.25, 0.01), fl = v.screenOf(0, 0.12, 0.01); o.laneBottom = [Math.round(lane.x), Math.round(lane.y)]; o.laneMid = [Math.round(lane2.x), Math.round(lane2.y)]; o.flippers = [Math.round(fl.x), Math.round(fl.y)]; return o; })()");
  } else if (MODE === 'probe') { await cdp('Page.navigate', { url: 'about:blank' }); await sleep(500); R.renderer = await ev(RENDERER); if (process.env.SHOT) { await ev("document.body.innerHTML='<h1 style=\"color:red\">hi</h1>'"); LOG('shot?'); await Promise.race([shot('probe'), sleep(8000)]); LOG('shot done', fs.existsSync(path.join(OUT, 'probe.png'))); } }
  else {
    const t0 = Date.now(); LOG('nav', url); await cdp('Page.navigate', { url }); LOG('navigated');
    if (MODE === 'test') { R.readyMs = (await waitFor('window.__ready === true', 60000)) ? Date.now() - t0 : -1; } else { await waitFor("!!document.querySelector('canvas')", 60000); R.readyMs = Date.now() - t0; }
    LOG('ready', R.readyMs); R.renderer = await ev(RENDERER); LOG('renderer', JSON.stringify(R.renderer)); R.devicePixelRatio = await ev('devicePixelRatio');
    // title boot: the first 4 s, then the settled title
    await ev("window.__ptrace = []; setInterval(() => { const p = window.__perf; if (p) { const l = window.__ptrace[window.__ptrace.length - 1]; const k = p.tier + '/' + (+p.pr).toFixed(2) + '/' + (p.lite ? 'L' : '') + (p.half ? 'H' : ''); if (!l || l[1] !== k) window.__ptrace.push([Math.round(performance.now()), k, window.__b36 && window.__b36.state]); } }, 250); 1").catch(() => {}); R.titleBoot = await ev(SAMPLE(4)); LOG('titleBoot', JSON.stringify(R.titleBoot)); await sleep(Number(process.env.TITLE_WAIT || 6000)); R.title = await ev(SAMPLE(8)); LOG('title', JSON.stringify(R.title)); await shot('title-' + SIZE); LOG('shot');
    if (MODE === 'test') {
      R.gpuHook = await ev('window.__gpu || null');
      await key(' ', 'Space', 32); if (process.env.REHSHOT) { await sleep(Number(process.env.REHSHOT)); await shot('rehearsal-' + SIZE); R.rehLine = await ev("(document.getElementById('line') || {}).innerText || ''"); } await sleep(600); await ev('(() => { const g = window.__b36.game; g.bot = true; g.ballsTotal = 99; g.skipRehearsal(); return 1; })()');
      await waitFor("document.documentElement.classList.contains('quiet')", 40000); await sleep(3000);
      R.play = await ev(SAMPLE(8)); await shot('play-' + SIZE);
      for (const [toy, lab] of [['cow', 'COWBELL'], ['storm', 'THUNDER'], ['fire', 'SIREN']]) { await waitFor('window.__b36.game.sim.balls.some(b => b.live && !b.inLane)', 20000); await ev("window.__b36.game.comeTrue('" + toy + "','" + lab + "') || 1"); R[toy] = await ev(SAMPLE(6)); await shot(toy + '-' + SIZE); }
      R.allOn = await ev(SAMPLE(6));
      if (process.env.FINALE) { R.finaleProbe = await ev(process.env.FINALE); }
      await ev('window.__b36.game.signOffEarly() || 1'); R.closing = await ev(SAMPLE(6)); await shot('closing-' + SIZE);
      await sleep(9000); await shot('finale-' + SIZE); R.finale = await ev(SAMPLE(6)); R.finaleToys = await ev('(window.__b36.game.finale || {}).toys || null');
      await waitFor("window.__b36.state === 'paper'", 150000); await sleep(2500); R.paper = await ev(SAMPLE(6)); await shot('paper-' + SIZE);
      if (process.env.LATER) { await key('a', 'KeyA', 65); await sleep(1500); await ev('(() => { const g = window.__b36.game; g.bot = true; g.ballsTotal = 99; return 1; })()'); await waitFor("document.documentElement.classList.contains('quiet')", 40000); await sleep(4000); R.later = await ev(SAMPLE(6)); R.laterCls = await ev('document.documentElement.className'); R.laterText = await ev("document.body.innerText.replace(/\\s+/g, ' ').slice(0, 600)"); await shot('later-' + SIZE); }
    } else {
      // prod: no hooks; press Space to go on the air, play a while with flippers, sample
      await key(' ', 'Space', 32); await sleep(4000);
      for (let i = 0; i < 6; i++) { await key('z', 'KeyZ', 90, 120); await key('/', 'Slash', 191, 120); await sleep(400); }
      R.play = await ev(SAMPLE(8)); await shot('play-' + SIZE);
    }
  }
} catch (e) { R.err = String(e).slice(0, 500); }
try { R.ptrace = await ev('window.__ptrace || null'); R.boot = await ev('window.__boot || null'); } catch {}
R.gpuLog = (chErr.match(/.*(gpu|GL|angle|GPU).*/g) || []).slice(-8);
fs.writeFileSync(path.join(OUT, 'rg-' + MODE + '-' + SIZE + '.json'), JSON.stringify(R, null, 1)); console.log('RG ' + JSON.stringify(R));
await done(0);
