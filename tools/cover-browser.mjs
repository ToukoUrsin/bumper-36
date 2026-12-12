// Round 23 (u12/u13 judges: the cover figure was "simulated, stubbed audio, no baseline"): the cover latency measured in a real headless Chromium,
// real fetch and Web Audio decoding and playback, on the test build (the public build plus its window.__b36 hooks).
// node tools/cover-browser.mjs [TAG] [SECS] [EPS] [PAGES]: plays shows of each episode in EPS (comma list, default ep1,ep2; PAGES pages at once, default 2,
// spread over the episodes; the rehearsal skipped), and while a cue is lit it fires a wrong hit on a
// lit red the way a held ball flipped straight at it does (the shot state set, then the game's own onObject), over and over, reloading for a fresh show
// when the show's covers are used up. For every wrong hit that the cast covers:
//   hit     = the audio clock (AudioContext.currentTime) in the same task as the hit
//   heard   = the audio-clock time of the first sample louder than 0.02 (-34 dBFS) that the cover line itself put out, seen by an AudioWorklet tapped onto
//             that line's own gain node inside the running graph (frame-exact: currentFrame / sampleRate), so other voices on the bus do not count
//   cover   = heard - hit (what the stubbed simulation estimates as "first" - hit; both are written for comparison)
//   beat    = when the game means the cover to start: the wrong sound's start + min(its length, 0.55 s) (the cast lets the wrong sound be heard first)
//   over    = heard - beat (what the playback path adds past the designed beat, the line's own lead-in included)
// The device's own output latency (AudioContext.outputLatency / baseLatency, what a speaker adds after the graph) is written separately.
// Writes test-out/cover-browser-TAG.json.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const SITE = path.resolve('site'); fs.mkdirSync('test-out', { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const [TAG = 'a', SECS = '420', EPS = 'ep1,ep2', PAGES = '2'] = process.argv.slice(2); const T_END = Date.now() + +SECS * 1000;
const errors = []; const rows = []; let shows = 0, misses = 0, ctxInfo = null;
async function worker(EP, W) {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } });   // small: several of these share a 4-vCPU machine
  page.on('pageerror', e => errors.push(String(e).slice(0, 300)));
  let n = 0;
  async function newShow() {
    await page.goto('http://localhost:' + port + '/?show=' + EP); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
    // every line of the script (EVERY LINE: 28 cues in Pine Cone Station, 17 in The Lost Mine), so a show has many lit cues to shoot a red on
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('bumper36.cut', 'every'); }); await page.reload(); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await sleep(500);
    await page.keyboard.press('Space'); await sleep(1500); await page.keyboard.press('KeyS');
    await page.waitForFunction(() => window.__b36.game.live, null, { timeout: 120000 });
    // the tap: an AudioWorklet that reports the frame of the first loud sample it hears, one per cover line
    ctxInfo = await page.evaluate(async () => {
      const a = window.__b36.game.audio, ctx = a.ctx; if (ctx.state !== 'running') await ctx.resume();
      const code = 'class Tap extends AudioWorkletProcessor { constructor() { super(); this.on = true; } process(ins) { const ch = ins[0] && ins[0][0]; if (this.on && ch) { for (let i = 0; i < ch.length; i++) if (Math.abs(ch[i]) > 0.02) { this.port.postMessage(currentFrame + i); this.on = false; break; } } return this.on; } } registerProcessor("tap", Tap);';
      await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'application/javascript' })));
      const sink = ctx.createGain(); sink.gain.value = 0; sink.connect(ctx.destination);
      window.__cov = { arm: false, rec: null, done: [] };
      const orig = a.play.bind(a);
      a.play = async (url, bus, o) => {
        const p = await orig(url, bus, o); const C = window.__cov;
        // the wrong sound itself (the first on-air sound after the hit): its start and length set the beat
        if (C.arm && bus === 'onair' && p && C.rec.sfxAt == null) { C.rec.sfxAt = p.at; C.rec.sfxDur = p.dur; }
        if (C.arm && bus === 'voice' && p) {
          C.arm = false; const r = C.rec; r.url = url; r.at = p.at; r.first = p.first; r.started = ctx.currentTime;
          const tap = new AudioWorkletNode(ctx, 'tap'); p.gain.connect(tap); tap.connect(sink);
          tap.port.onmessage = e => { r.heard = e.data / ctx.sampleRate; C.done.push(r); try { p.gain.disconnect(tap); tap.disconnect(); } catch {} };
        }
        return p;
      };
      return { sampleRate: ctx.sampleRate, baseLatency: ctx.baseLatency, outputLatency: ctx.outputLatency, state: ctx.state };
    });
    shows++; n = 0;
  }
  await newShow();
  let dry = 0;
  while (Date.now() < T_END) {
    // a lit cue with a lit red (the cast may be mid-line: a wrong sound cuts in, as in play)
    const fired = await page.evaluate(() => {
      const g = window.__b36.game; const c = g.active; if (!g.live || g.over || g.closing || !c || c.done || c.st.pre || !c.armed.length) return null;
      const p = c.armed[0]; const o = g.objOfProp(p); if (!o) return null;
      const C = window.__cov; C.rec = { prop: p, hit: g.audio.ctx.currentTime }; C.arm = true;
      g.shotClean = true; g.flipLast = true; g.flipShotT = g.gt; g.flipSimT = g.sim.t; g.touched = false; g.bounced = false; g.flipSlow = true; g.flipHeld = 0.6;
      g.onObject(o.id, 'direct'); return p;
    });
    if (!fired) { await sleep(150); if (await page.evaluate(() => window.__b36.state === 'paper' || window.__b36.game.over)) await newShow(); continue; }
    // the cover is heard, or this hit had none (the show's covers for that sound are used up)
    const t0 = Date.now(); let got = false;
    while (Date.now() - t0 < 3000) { await sleep(100); const k = await page.evaluate(() => window.__cov.done.length); if (k > n) { got = true; break; } }
    if (got) { const r = (await page.evaluate(() => window.__cov.done))[n++]; rows.push({ ...r, ep: EP, w: W }); dry = 0; }
    else { misses++; await page.evaluate(() => { window.__cov.arm = false; }); if (++dry >= 3) { dry = 0; await newShow(); continue; } }
    await sleep(1000);   // a wrong hit ends its cue: the next hit waits for the next lit cue
  }
  await page.close();
}
const eps = EPS.split(','); await Promise.all(Array.from({ length: +PAGES }, (_, i) => worker(eps[i % eps.length], i)));
const ms = rows.map(r => { const beat = r.sfxAt != null ? r.sfxAt + Math.min(r.sfxDur, 0.55) : null; return { ep: r.ep, prop: r.prop, url: r.url.replace(/^.*\//, ''), heardMs: +((r.heard - r.hit) * 1000).toFixed(1), schedMs: +((r.first - r.hit) * 1000).toFixed(1), startMs: +((r.at - r.hit) * 1000).toFixed(1), beatMs: beat != null ? +((beat - r.hit) * 1000).toFixed(1) : null, overMs: beat != null ? +((r.heard - beat) * 1000).toFixed(1) : null, sfxStartMs: r.sfxAt != null ? +((r.sfxAt - r.hit) * 1000).toFixed(1) : null }; });
const q = a => { const s = [...a].sort((x, y) => x - y); const at = p => s.length ? +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(1) : null; return { n: s.length, med: at(0.5), p95: at(0.95), min: s.length ? s[0] : null, max: s.length ? s[s.length - 1] : null }; };
const nn = a => a.filter(x => x != null);
const rep = { tag: TAG, eps: EPS, pages: +PAGES, secs: +SECS, shows, hitsWithoutCover: misses, ctx: ctxInfo, heard: q(ms.map(x => x.heardMs)), scheduled: q(ms.map(x => x.schedMs)), started: q(ms.map(x => x.startMs)), beat: q(nn(ms.map(x => x.beatMs))), over: q(nn(ms.map(x => x.overMs))), sfxStart: q(nn(ms.map(x => x.sfxStartMs))), rows: ms, errors };
fs.writeFileSync('test-out/cover-browser-' + TAG + '.json', JSON.stringify(rep, null, 1));
console.log(JSON.stringify({ ...rep, rows: rep.rows.length }));
await browser.close(); srv.close();
