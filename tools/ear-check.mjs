// round N: the Second Night played by ear, and the director's talkback in a first show, in a browser (test build, software GL).
// 1) Episode 201's first show on record, N: the title's routes box says PLAY BY EAR; Space: a night2 show played by the bot; every call the director
//    voices keeps its card, callout and gold lamp dark (#cue idle, view cueId null) until ~1.5 s after his voice starts, then shows them; with M (muted)
//    the next call shows at once. 2) a fresh first show: a director's call lights the booth's talkback meter and moves his mouth.
// node tools/ear-check.mjs [site] [WxH]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const SITE = path.resolve(process.argv[2] || 'site'); const [W, H] = (process.argv[3] || '1366x768').split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms)); const R = { errors: [], checks: {}, cues: [], talk: null }; const OUT = 'test-out/ear'; fs.mkdirSync(OUT, { recursive: true });
const ok = (k, v, info) => { R.checks[k] = { pass: !!v, info }; console.log((v ? 'PASS ' : 'FAIL ') + k + ' ' + JSON.stringify(info ?? '').slice(0, 400)); };
const SAMPLE = () => { const ec = document.getElementById('cue'); const B = window.__b36, g = B.game, c = g && g.active && !g.active.done ? g.active : null, co = document.getElementById('callout');
  return { t: +g.gt.toFixed(2), live: g.live, cue: c ? c.st.id + ':' + c.st.prop : '', n: g.cueN, hid: g.earHidden ? g.earHidden() : false, said: +(g.earSaidT ?? -1).toFixed(2), cueId: B.v.cueId, cardIdle: /idle/.test(document.getElementById('cue')?.className || ''),
    co: co ? getComputedStyle(co).display + '/' + (co.className || '') : '', muted: g.audio.muted, hits: g.earHits, calls: g.earCalls, talk: !!document.querySelector('#cast .booth .talk.on'), ear: /\bear\b/.test(ec?.className || ''), mouth: document.querySelector('#cast .fig[data-id="director"] .mouth')?.dataset.v || '' }; };
{ const ctx = await browser.newContext({ viewport: { width: W, height: H } }); const page = await ctx.newPage(); page.on('pageerror', e => R.errors.push('night: ' + String(e).slice(0, 300)));
  await page.goto(base + '?show=ep1'); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 });
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('bumper36.firsts', JSON.stringify(['ep1'])); }); await page.reload(); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 }); await sleep(1500);
  await page.keyboard.press('KeyN'); await sleep(600);
  const t1 = await page.evaluate(() => ({ cut: document.getElementById('tCut')?.textContent, routes: (document.getElementById('tRoutes')?.innerText || '').replace(/\s+/g, ' '), shown: getComputedStyle(document.getElementById('tRoutes')).display }));
  await page.screenshot({ path: OUT + '/ear-title.png' });
  ok('title says by ear', /BY EAR/.test(t1.cut || '') && /PLAY BY EAR/.test(t1.routes) && /1\.5 s later/.test(t1.routes) && t1.shown !== 'none', t1);
  await page.keyboard.press('Space'); await sleep(500); await page.evaluate(() => { window.__b36.game.bot = true; });
  // (sound on: watch the calls for 75 s of play; a screenshot while the first voiced call is still dark and one after its lamps light)
  const seen = new Map(); let shotH = false, shotS = false, mutedAt = -1; const t0 = Date.now();
  while (Date.now() - t0 < 170000) {
    const s = await page.evaluate(SAMPLE); if (!s.live) { await sleep(100); continue; }
    if (s.cue) { let e = seen.get(s.n); if (!e) { e = { cue: s.cue, n: s.n, muted: s.muted, firstT: s.t, hidT: 0, said: -1, shownAt: -1, leak: 0, samples: 0 }; seen.set(s.n, e); }
      e.samples++; if (s.hid) { e.hidT = s.t - e.firstT; if (s.said >= 0) e.said = s.said; if ((!s.cardIdle && !s.ear) || s.cueId || /live/.test(s.co)) e.leak++; if (s.said >= 0 && s.t - s.said > 0.2 && s.ear) e.earShown = 1; if (s.said >= 0 && !shotH && s.t - s.said > 0.4) { shotH = true; await page.screenshot({ path: OUT + '/ear-hidden.png' }); } }
      else if (e.shownAt < 0) { e.shownAt = s.t; e.wasHid = e.hidT > 0; if (e.said >= 0 && !shotS) { shotS = true; await sleep(250); await page.screenshot({ path: OUT + '/ear-shown.png' }); } } }
    if (mutedAt < 0 && [...seen.values()].filter(e => e.said >= 0 && e.shownAt >= 0).length >= 2) { await page.keyboard.press('KeyM'); mutedAt = s.t; }
    if (mutedAt >= 0 && [...seen.values()].some(e => e.firstT > mutedAt + 0.5 && e.samples > 5)) break;
    await sleep(40);
  }
  R.cues = [...seen.values()].map(e => ({ ...e, lampAfterVoice: e.said >= 0 && e.shownAt >= 0 ? +(e.shownAt - e.said).toFixed(2) : null }));
  for (const e of R.cues) console.log('  CUE', JSON.stringify(e));
  const voiced = R.cues.filter(e => e.said >= 0 && e.shownAt >= 0 && !e.muted), leaks = R.cues.filter(e => e.leak > 0);
  ok('voiced calls stay dark, then light ~1.5 s after the voice', voiced.length >= 2 && voiced.every(e => e.lampAfterVoice >= 1.3 && e.lampAfterVoice <= 2.3) && !leaks.length, { voiced: voiced.length, gaps: voiced.map(e => e.lampAfterVoice), leaks: leaks.map(e => e.cue) });
  const mu = R.cues.filter(e => e.firstT > mutedAt + 0.5 && mutedAt >= 0);
  ok('muted: the next call lights at once', mu.length >= 1 && mu.every(e => !e.wasHid), { mutedAt, next: mu.map(e => [e.cue, e.hidT]) });
  const fin = await page.evaluate(SAMPLE); ok('by-ear tally', fin.calls >= 2, { calls: fin.calls, hits: fin.hits });
  await ctx.close(); }
{ const ctx = await browser.newContext({ viewport: { width: W, height: H } }); const page = await ctx.newPage(); page.on('pageerror', e => R.errors.push('first: ' + String(e).slice(0, 300)));
  await page.goto(base + '?show=ep1'); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 }); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 }); await sleep(1200);
  await page.keyboard.press('Space'); await sleep(800); await page.evaluate(() => { const g = window.__b36.game; g.bot = true; });
  // (the rehearsal's director lines light the meter too; on the air his calls, sayCall)
  let on = 0, mouth = 0, shot = false, n = 0, calls = 0, dirTalk = 0, shot2 = false, inC = false, cN = 0, cTalk = 0, cur = false; const t0 = Date.now();
  while (Date.now() - t0 < 150000 && !(cN > 4 && shot)) { const s = await page.evaluate('({ ...(' + SAMPLE.toString() + ')(), cv: window.__b36.game.callVoice ? window.__b36.game.callVoice() : -1 })').catch(() => null); n++;
    if (s && s.talk) { dirTalk++; if (!shot2) { shot2 = true; await page.screenshot({ path: OUT + '/ear-talk-reh.png' }); } }
    if (s && s.cv >= 0 && !inC) { inC = true; cN++; cur = false; } else if (s && s.cv < 0 && inC) { inC = false; if (cur) cTalk++; }
    if (s && s.cv >= 0) { calls++; if (s.talk) { on++; cur = true; } if (s.mouth) mouth++; if (s.talk && !shot) { shot = true; await page.screenshot({ path: OUT + '/ear-talk.png' }); } }
    await sleep(40); }
  if (inC && cur) cTalk++;
  R.talk = { samples: n, inCall: calls, talkOn: on, mouthOpen: mouth, dirTalk, callsSeen: cN, callsWithTalk: cTalk };
  ok('first show: a call lights the talkback and moves his mouth', cN >= 1 && cTalk >= cN * 0.5 && mouth > 0, R.talk);   // (a bot's first show voices 1-6 calls)
  ok('rehearsal: his lines light the talkback', dirTalk > 3, R.talk);
  await ctx.close(); }
ok('no page errors', !R.errors.length, R.errors);
fs.writeFileSync(OUT + '/ear.json', JSON.stringify(R, null, 1));
console.log('EARCHECK ' + Object.values(R.checks).filter(c => c.pass).length + '/' + Object.keys(R.checks).length);
await browser.close(); srv.close(); process.exit(0);
