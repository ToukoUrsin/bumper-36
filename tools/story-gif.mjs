// Round 22 (u12 judge 1: the README showed only the cow): the storm, the horse and the fire-truck multiball coming true, one aimed shot each,
// in one GIF (docs/stories.gif). Run through drun after npm run build:test, with playwright and ffmpeg-static: node tools/story-gif.mjs [width] [fps]
// The capture tool stages each shot the way tools/cow-gif.mjs does (the ball set on the left flipper's tip and sent straight at the red, with the shot
// state of a held ball just flipped); the red is lit for it (armed on the current cue; the siren with multiball lit), and the game does the rest.
// Episode 201's first show, the rehearsal skipped (S). Frames much brighter than their neighbours (a toy's white flash) are left out.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
const FF = (await import('ffmpeg-static')).default;
const SITE = path.resolve('site'); const OUT = path.resolve('test-out/story-gif'); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = []; page.on('pageerror', e => errors.push(String(e).slice(0, 300)));
await page.goto('http://localhost:' + port + '/?show=ep1'); await page.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await sleep(800);
await page.evaluate(() => localStorage.clear());
await page.keyboard.press('Space'); await sleep(1500); await page.keyboard.press('KeyS');
await page.waitForFunction(() => window.__b36.game.live, null, { timeout: 120000 });
const cdp = await page.context().newCDPSession(page); let k = 0; let cur = null;
cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => { if (cur) { const f = OUT + '/f' + String(k++).padStart(4, '0') + '.jpg'; fs.writeFileSync(f, Buffer.from(data, 'base64')); cur.push({ f, ts: metadata.timestamp }); } cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}); });
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, everyNthFrame: 1 });
const clips = []; const rep = { clips: [], errors };
for (const [prop, flag] of [['thunder', 'storm'], ['coconuts', 'horse'], ['siren', 'fire']]) {
  // a cue on the card and one ball in play, then the red lit for this shot
  await page.waitForFunction(() => { const g = window.__b36.game; if (g.sim.ballOnPlunger()) g.release(0.62); const c = g.active; return c && !c.done && c.t < c.T - 6 && g.sim.balls.length === 1 && !g.sim.ballOnPlunger() && !g.multiball; }, null, { timeout: 240000, polling: 250 });
  const id = await page.evaluate(p => { const g = window.__b36.game; const o = g.objOfProp(p); if (!o) return null; if (p === 'siren') g.mbLit = true; else if (!g.active.armed.includes(p)) g.active.armed.push(p); g.saveUntil = g.gt + 30; return o.id; }, prop);
  const fr = []; cur = fr; const T0 = Date.now(); const at = s => sleep(Math.max(0, T0 + s * 1000 - Date.now()));
  await at(0.9);
  const ok = await page.evaluate(id => {
    const g = window.__b36.game; const T = g.sim.table; const s = T.targets.find(o => o.id === id) || T.circles.find(o => o.id === id); const b = g.sim.balls[0]; if (!s || !b) return false;
    const f = g.sim.flippers[0]; const sx = f.px + f.len * 0.75, sy = f.py + 0.035; const dx = s.x - sx, dy = s.y - sy, d = Math.hypot(dx, dy), v = 3.3;
    g.flipper(0, true); setTimeout(() => g.flipper(0, false), 180);
    b.x = sx; b.y = sy; b.vx = dx / d * v; b.vy = dy / d * v + 0.25;
    g.flipShotT = g.gt; g.flipSimT = g.sim.t; g.touched = false; g.bounced = false; g.flipSlow = true; g.flipHeld = 0.6; return true;
  }, id);
  await at(3.2); const came = await page.evaluate(fl => fl === 'fire' ? window.__b36.game.multiball : window.__b36.game.flags.has(fl), flag);
  await at(5.6); cur = null;
  rep.clips.push({ prop, flag, shot: ok, cameTrue: came, frames: fr.length }); clips.push(fr);
  if (flag === 'fire') break;
  await page.evaluate(() => { const g = window.__b36.game; g.saveUntil = g.gt + 20; });
}
await cdp.send('Page.stopScreencast'); await sleep(300);
// each clip at the pace it was seen; drop flash frames (luma well above the median of the frames around them)
const kept = []; let gap = 0;
for (const fr of clips) {
  if (!fr.length) continue; fr.forEach(x => { x.t = x.ts - fr[0].ts; });
  const list0 = fr.map(x => "file '" + x.f + "'").join('\n'); fs.writeFileSync(OUT + '/l0.txt', list0);
  execFileSync(FF, ['-y', '-f', 'concat', '-safe', '0', '-i', OUT + '/l0.txt', '-vf', 'crop=1110:720:170:0,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=' + OUT + '/yavg.txt', '-f', 'null', '-'], { stdio: 'ignore' });
  const Y = fs.readFileSync(OUT + '/yavg.txt', 'utf8').split('\n').filter(l => l.includes('YAVG=')).map(l => +l.split('=')[1]);
  const med = a => { const s = [...a].sort((p, q) => p - q); return s[s.length >> 1]; };
  fr.forEach((x, i) => { if (!(Y[i] - med(Y.slice(Math.max(0, i - 12), i + 13)) > 18)) kept.push({ f: x.f, t: x.t + gap }); });
  gap = kept[kept.length - 1].t + 0.12;
}
const list = kept.map((x, i) => "file '" + x.f + "'\nduration " + Math.max(0.04, ((kept[i + 1]?.t ?? x.t + 0.1) - x.t)).toFixed(3)).join('\n') + "\nfile '" + kept[kept.length - 1].f + "'\n";
fs.writeFileSync(OUT + '/list.txt', list);
const W = +(process.argv[2] || 480), FPS = +(process.argv[3] || 10);
fs.mkdirSync('docs', { recursive: true });
const vf = 'crop=1110:720:170:0,fps=' + FPS + ',scale=' + W + ':-1:flags=lanczos';
execFileSync(FF, ['-y', '-f', 'concat', '-safe', '0', '-i', OUT + '/list.txt', '-vf', vf + ',palettegen=max_colors=128:stats_mode=diff', OUT + '/pal.png'], { stdio: 'ignore' });
execFileSync(FF, ['-y', '-f', 'concat', '-safe', '0', '-i', OUT + '/list.txt', '-i', OUT + '/pal.png', '-lavfi', vf + ' [x]; [x][1:v] paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle', '-loop', '0', 'docs/stories.gif'], { stdio: 'ignore' });
rep.bytes = fs.statSync('docs/stories.gif').size; rep.secs = +kept[kept.length - 1].t.toFixed(1);
fs.writeFileSync(OUT + '/gif.json', JSON.stringify(rep, null, 1)); console.log(JSON.stringify(rep));
await browser.close(); srv.close();
