// round 16 HUD shots (u10: six text channels at once): between balls, a live cue with a line, the rehearsal's red demo.
// Counts the text channels on screen in each. node tools/hudshots.mjs TAG SITE sizes
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [TAG = 'hudshots', SITED = 'site', PARTS = '1366x768,1920x1080,1280x720,390x844'] = process.argv.slice(2); const SITE = path.resolve(SITED); const OUT = path.resolve('test-out/' + TAG); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = { errors: [], console: [], shots: {} }; const parts = PARTS.split(',');
const CH = { event: '#event .ev-t', eventSub: '#event .ev-s', lineWho: '#line .who', lineText: '#line .text', bandCue: '#cue', goal: '#stat .mode', hint: '#stat .mhint', chips: '#stat .flag.on', plg: '#stat .plg', banner: '#banner', dare: '#bdare', twist: '#btwist', apline: '#apline', apcue: '#apcue', callout: '#callout', delta: '#delta', sign: '#cast .sign', castcap: '#castcap', launch: '#launch', skip: '#rehskip' };
async function channels(page) {
  return page.evaluate(CH => {
    const vis = e => { if (!e) return false; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) return false;
      let op = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden') return false; op *= +cs.opacity; } return op > 0.15 && (e.textContent || '').trim().replace(/\u00a0/g, '').length > 0; };
    const out = {}; const rects = {};
    for (const [k, s] of Object.entries(CH)) { const els = [...document.querySelectorAll(s)].filter(vis); if (els.length) { out[k] = els.map(e => (e.textContent || '').trim().slice(0, 50)).join(' | '); const b = els[0].getBoundingClientRect(); rects[k] = [b.left, b.top, b.right, b.bottom].map(Math.round); } }
    // the window's edges: anything with text running off it
    const off = Object.entries(rects).filter(([, r]) => r[0] < -1 || r[2] > innerWidth + 1).map(([k, r]) => k + ':' + r.join(','));
    // the band's right column: the stat's lines against the score and delta
    const ov = (a, b) => a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
    const sc = document.querySelector('#bg .score'); const st = [...document.querySelectorAll('#stat > span')].filter(vis);
    const dl = document.querySelector('#delta'); const bandOv = st.filter(e => ov(e.getBoundingClientRect(), sc && [...sc.children].filter(vis).map(c => c.getBoundingClientRect()).find(b => ov(e.getBoundingClientRect(), b)))).map(e => e.textContent.slice(0, 30));
    return { n: Object.keys(out).length, out, off, bandOv, cls: document.documentElement.className };
  }, CH);
}
// round 21 (both u12 judges: too much to read while the ball is live): every block of reading on screen, by its place on the page.
// Not counted: the band's marquee, the listeners' label and number, the ball and story counters, the table's own labels, the studio
// and the cast, and the cue plate while it is only its icon, its name and its clock. Allowed while a ball is live: the caption row
// and the called tag (2). Round 22: a story moment lights the band's marquee (one block, #line) and the called tag folds to its icon
// while it is lit, so the marquee and the caption row are the two; the speaker's name beside the portrait in the band is a label. tools/hudshots.mjs fails (exit 1) when a live-ball sample at 1366x768 shows more
const CHROME = ['#line > .who', '#bg > header', '#bg .score .lbl', '#num', '#stat', '#plq', '#cast', '#castL', '#room', '#title', '#apcue', '#edgemk'];
async function reading(page) {
  return page.evaluate(CHROME => {
    const vis = e => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) return false;
      let op = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden') return false; op *= +cs.opacity; } return op > 0.15; };
    const blocks = {}; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) { const t = (n.textContent || '').trim(); if (!/[A-Za-z]{2,}/.test(t)) continue; const e = n.parentElement; if (!e || CHROME.some(s => e.closest(s)) || !vis(e)) continue;
      const root = e.closest('#bg > *, #root > *, body > *'); const k = root ? (root.id ? '#' + root.id : root.tagName.toLowerCase() + '.' + root.className.split(' ')[0]) : '?'; blocks[k] = ((blocks[k] || '') + ' ' + t).trim().slice(0, 60); }
    // the cue plate counts once it carries more than its name (the seconds as words, the dare's row)
    for (const e of document.querySelectorAll('#apcue > .dr, #stat .mode, #stat .mhint, #stat .flag')) if (vis(e) && /[A-Za-z]{2,}/.test(e.textContent || '')) blocks[e.id ? '#' + e.id : (e.parentElement.id + ' .' + e.className.split(' ')[0])] = (e.textContent || '').trim().slice(0, 60);
    return { n: Object.keys(blocks).length, blocks, up: document.documentElement.classList.contains('ballup'), mq: !!document.querySelector('#storym.on') };
  }, CHROME);
}
const LIVE = { max: 0, over: -9, at: null, samples: 0, mq: 0 };
let dareShot = false;
function tally(tag, r) { if (!r.up) return; LIVE.samples++; if (r.mq) LIVE.mq++; const over = r.n - 2; if (over > LIVE.over) { LIVE.over = over; LIVE.at = { tag, ...r }; } if (r.n > LIVE.max) LIVE.max = r.n; }
async function sampleLive(page, tag, secs) { const t0 = Date.now(); while (Date.now() - t0 < secs * 1000) { const r = await reading(page);
    if (!dareShot && await page.evaluate(() => !!window.__b36.v.dareRing)) { dareShot = true; await page.screenshot({ path: OUT + '/dare-' + tag + '.png' }); console.log('step dare ' + JSON.stringify(await page.evaluate(() => window.__b36.v.dareRing))); } if (r.up) { LIVE.samples++; const over = r.n - 2; if (r.mq) LIVE.mq++; if (over > LIVE.over) { LIVE.over = over; LIVE.at = { tag, ...r }; if (over > 0) await page.screenshot({ path: OUT + '/live-over-' + tag + '.png' }); } if (r.n > LIVE.max) LIVE.max = r.n; } await sleep(300); } }
for (const [w, h] of parts.map(s => s.split('x').map(Number))) {
  const mob = w < 600 ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : {};
  const page = await browser.newPage({ viewport: { width: w, height: h }, ...mob });
  page.on('pageerror', e => R.errors.push(w + 'x' + h + ' ' + String(e))); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') R.console.push(w + 'x' + h + ' ' + m.text()); });
  await page.goto('http://localhost:' + port + '/?show=ep1'); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 }); await sleep(1200);
  if (mob.hasTouch) await page.touchscreen.tap(w / 2, h * 0.8); else await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__b36.game?.started, null, { timeout: 20000 }).catch(() => {});
  await sleep(1800); const tag = w + 'x' + h;
  await page.screenshot({ path: OUT + '/wait-' + tag + '.png' }); R.shots['wait-' + tag] = await channels(page);
  await page.evaluate(() => { window.__b36.game.bot = true; });
  // the rehearsal's red demo (the wrong one)
  const dm = await page.waitForFunction(() => window.__b36.v.board?.call?.demo && document.documentElement.classList.contains('ballup'), null, { timeout: 60000 }).then(() => true).catch(() => false);
  if (dm) { await sleep(1500); await page.screenshot({ path: OUT + '/demo-' + tag + '.png' }); R.shots['demo-' + tag] = await channels(page); if (tag === '1366x768') await sampleLive(page, 'demo', 8); }
  // a live cue with a line on the air, after the rehearsal
  await page.evaluate(() => { window.__b36.game.skipReh = true; });
  const ok = await page.waitForFunction(() => { const b = window.__b36.v.board; return b?.call && !b.call.demo && !b.call.rehearsal && b.line && b.line.age > 0.8 && document.documentElement.classList.contains('ballup'); }, null, { timeout: 90000 }).then(() => true).catch(() => false);
  if (ok) { await page.screenshot({ path: OUT + '/play-' + tag + '.png' }); R.shots['play-' + tag] = await channels(page); { const S = tag === '1366x768'; if (S) { R.shots['read-' + tag] = await reading(page); await sampleLive(page, 'play', 25); }
    // a story moment and a rule while the ball is live: the story is said in the caption row, the rule waits
    const live = () => page.evaluate(() => document.documentElement.classList.contains('ballup'));
    if (await live()) { await page.evaluate(() => { const u = window.__b36.game.ui; u.event('COWBELL ON AIR', 'THE COW IS IN THE SHOW', 'chaos'); u.banner('THE COW IS IN THE SHOW', 'chaos'); });
      await sleep(300); R.shots['story-' + tag] = await reading(page); if (S) tally('story', R.shots['story-' + tag]); await page.screenshot({ path: OUT + '/story-' + tag + '.png' }); if (S) await sampleLive(page, 'story', 1.5); await sleep(1200); }
    if (await live()) { await page.evaluate(() => { const u = window.__b36.game.ui; u.event('CLEAN SHOT: THUNDER ON AIR', 'THE STORM BREAKS', 'chaos'); u.banner('CLEAN SHOT: THUNDER \u00b7 THE STORM BREAKS \u00b7 +5,000', 'chaos'); });
      await sleep(300); R.shots['clean-' + tag] = await reading(page); if (S) tally('clean', R.shots['clean-' + tag]); await page.screenshot({ path: OUT + '/clean-' + tag + '.png' }); if (S) await sampleLive(page, 'clean', 1.5); await sleep(1200); }
    if (await live()) { await page.evaluate(() => { const u = window.__b36.game.ui; u.event('MULTIBALL IS LIT', 'Shoot the flashing SIREN: the fire brigade joins the show', 'good'); u.banner('MULTIBALL IS LIT', 'good'); });
      await sleep(400); await page.screenshot({ path: OUT + '/rule-' + tag + '.png' }); R.shots['rule-' + tag] = await reading(page); if (S) await sampleLive(page, 'rule', 1.5); } } }
  console.log('step ' + tag + ' demo=' + dm + ' play=' + ok); await page.close();
}
console.log('RESULT ' + JSON.stringify(R.shots, null, 1));
console.log('LIVETEXT ' + (LIVE.samples && LIVE.over <= 0 ? 'OK' : 'FAIL') + ' ' + JSON.stringify(LIVE));
console.log('ERRS', JSON.stringify(R.errors), 'CONSOLE', JSON.stringify(R.console)); await browser.close(); srv.close(); process.exit(LIVE.samples && LIVE.over <= 0 ? 0 : 1);
