// round H: the call lamp (the callout in html.quiet: a lit roundel and the called target's one word, #callout .cw) is the third sanctioned element: one
// word, A-Z only; while it is up the plaque word (.qk) steps aside. Each sample also checks the lamp stays above the flippers (table y 0.2) and inside the window.
// round G (u18): the rule is now "one word on the table while the ball is live": the called target's name cut to one word (#plq span.qk) and the
// first show's HOLD lamp by the flipper (#holdlamp: HOLD / LET GO / FLIP and the key) are the only letters allowed; anything else fails, and so does a qk name of more than one word.
// round C (v2-18): proves "nothing to read while the ball is live". While html.quiet is set (on the air, a ball in play) every visible text
// node on the page is checked: any letter at all fails (the score reel's digits and the streak lamps' x2..x5 pass). Also fires each story
// (cow, horse, storm, fire truck) and a rule while live, shoots the backbox acting it out, plays to the director's final shot and the paper.
// node tools/quietshots.mjs TAG SITE sizes   (exit 1 when a live sample shows a letter)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const [TAG = 'quiet', SITED = 'site', PARTS = '1366x768,1920x1080'] = process.argv.slice(2); const SITE = path.resolve(SITED); const OUT = path.resolve('test-out/' + TAG); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = { errors: [], console: [], sizes: {} }; const Q = { samples: 0, quiet: 0, bad: 0, label: 0, lamp: 0, call: 0, callLow: 0, callOff: 0, callWords: {}, labels: {}, worst: null, callBox: null };
async function words(page) {
  return page.evaluate(() => {
    const vis = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) return false;
      let op = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden') return false; op *= +cs.opacity; } return op > 0.1; };
    const out = [], label = [], lamp = [], call = [], beat = [];   /* (round K: the story beat's cover plate and the sign-off card are sanctioned) */ const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) { const t = (n.textContent || '').trim(); if (!/[A-Za-z]/.test(t)) continue; const e = n.parentElement; if (!e || e.closest('script,style') || !vis(e)) continue;
      if (e.matches('#plq > span.qk') && /^[A-Z]+$/.test(t)) { label.push(t); continue; } if (e.closest('#holdlamp')) { lamp.push(t); continue; } if (e.closest('#castcap.big, #signcard, #scenecard')) { beat.push(t); continue; }   /* (round O: the scene card stands in the side panel, as the story plate does) */ if (e.matches('#callout > b.cw') && /^[A-Z]+$/.test(t)) { call.push(t); continue; } out.push((e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + (e.className || '')) + ': ' + t.slice(0, 40)); }
    const cl = document.documentElement.classList; const reel = document.querySelectorAll('#num .reel i').length;
    // the call lamp's box: above the flippers' pivots (table y 0.2) and inside the window
    let cbox = null; const co = document.getElementById('callout'); if (co && call.length) { const r = co.getBoundingClientRect(), fy = window.__b36.view.screenOf(0, 0.2, 0).y; cbox = { x0: Math.round(r.left), y0: Math.round(r.top), x1: Math.round(r.right), y1: Math.round(r.bottom), fy: Math.round(fy), low: r.bottom > fy + 1, off: r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 }; }
    return { quiet: cl.contains('quiet'), up: cl.contains('ballup'), live: !!window.__b36.game?.live, words: out, label, lamp, call, beat, cbox, reel };
  });
}
async function sample(page, tag, secs, every = 250) { const t0 = Date.now(); let n = 0; while (Date.now() - t0 < secs * 1000) { const w = await words(page); Q.samples++; n++;
    if (w.quiet) { Q.quiet++; if (w.label.length) { Q.label++; for (const l of w.label) Q.labels[l] = (Q.labels[l] || 0) + 1; } if (w.lamp.length) Q.lamp++; if (w.beat.length) { Q.beat = (Q.beat || 0) + 1; if (Q.beat === 1) await page.screenshot({ path: OUT + '/beat-' + tag + '.png' }); } if (w.call.length) { Q.call++; if (!Q['shot' + tag]) { Q['shot' + tag] = 1; await page.screenshot({ path: OUT + '/call-' + tag + '-' + w.call[0] + '.png' }); } for (const l of w.call) Q.callWords[l] = (Q.callWords[l] || 0) + 1; Q.callBox ||= w.cbox; if (w.cbox?.low) { Q.callLow++; if (Q.callLow === 1) await page.screenshot({ path: OUT + '/calllow-' + tag + '.png' }); } if (w.cbox?.off) Q.callOff++; } if (w.words.length) { Q.bad++; if (!Q.worst || w.words.length > Q.worst.words.length) { Q.worst = { tag, ...w }; await page.screenshot({ path: OUT + '/bad-' + tag + '.png' }); } } }
    await sleep(every); } return n; }
const waitQuiet = (page, ms = 30000) => page.waitForFunction(() => document.documentElement.classList.contains('quiet'), null, { timeout: ms }).then(() => true).catch(() => false);
for (const [w, h] of PARTS.split(',').map(s => s.split('x').map(Number))) {
  const tag = w + 'x' + h; const S = R.sizes[tag] = {}; const main = w === 1366;
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', e => R.errors.push(tag + ' ' + String(e))); page.on('console', m => { if (m.type() === 'error') R.console.push(tag + ' ' + m.text()); });
  await page.goto('http://localhost:' + port + '/?show=ep1'); await page.waitForFunction(() => window.__ready, null, { timeout: 40000 }); await sleep(1500);
  await page.screenshot({ path: OUT + '/title-' + tag + '.png' });
  const tGo = Date.now(); await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__b36.game?.started, null, { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => { window.__b36.game.bot = true; });
  // round H: the rehearsal with the caption row up (two lines on the apron), for the eye
  await page.waitForFunction(() => { const e = document.getElementById('apline'); return e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden'; }, null, { timeout: 12000 }).then(async () => { await sleep(600); await page.screenshot({ path: OUT + '/reh-' + tag + '.png' }); S.apline = await page.evaluate(() => { const e = document.getElementById('apline'), r = e.getBoundingClientRect(); return { cls: e.className, r: [r.left, r.top, r.width, r.height].map(Math.round), fs: getComputedStyle(e).fontSize, text: e.textContent.slice(0, 80) }; }); }).catch(() => { S.apline = 'none seen'; });
  // the rehearsal's length on the wall clock (Space to ON THE AIR)
  await page.waitForFunction(() => window.__b36.game?.live, null, { timeout: 50000 }).catch(() => {}); await page.evaluate(() => { if (!window.__b36.game.live) window.__b36.game.skipRehearsal(); });
  await page.waitForFunction(() => window.__b36.game?.live, null, { timeout: 20000 }).catch(() => {}); S.rehearsalWall = +((Date.now() - tGo) / 1000).toFixed(1);
  S.rehearsalClock = await page.evaluate(() => +window.__b36.game.showClock().toFixed(1));
  S.quietSeen = await waitQuiet(page);
  await sleep(2500); await page.screenshot({ path: OUT + '/play-' + tag + '.png' });
  await sample(page, 'play', process.env.QS_QUICK ? 12 : main ? 30 : 12);
  // every story while live: the backbox acts it out as the table pushes in
  for (const [toy, lab] of [['cow', 'COWBELL'], ['horse', 'HOOVES'], ['storm', 'THUNDER'], ['fire', 'SIREN']]) {
    if (!(await waitQuiet(page, 20000))) { S['no-' + toy] = 1; continue; }
    await page.evaluate(([t, l]) => window.__b36.game.comeTrue(t, l), [toy, lab]);
    await sleep(700); await page.screenshot({ path: OUT + '/act-' + toy + '-' + tag + '.png' });
    await sample(page, 'act-' + toy, main ? 2.5 : 1); await page.screenshot({ path: OUT + '/act2-' + toy + '-' + tag + '.png' }); await sleep(1500);
  }
  // a rule while live: it waits for the ball to be down
  if (await waitQuiet(page, 20000)) { await page.evaluate(() => { const u = window.__b36.game.ui; u.event('MULTIBALL IS LIT', 'Shoot the flashing SIREN: the fire brigade joins the show', 'good'); u.banner('MULTIBALL IS LIT', 'good'); }); await sample(page, 'rule', 1.5); }
  S.acts = await page.evaluate(() => (window.__acts || []).map(a => a[0] + ':' + a[2]));
  // the backbox acts on their own, two frames each (0.6 s and 1.5 s in)
  if (main && !process.env.QS_QUICK) for (const k of ['cow', 'horse', 'truck', 'storm']) { await sleep(3800); await page.evaluate(k => window.__b36.view.castAct(k), k); await sleep(600); await page.screenshot({ path: OUT + '/dio-' + k + '-a.png' }); await sleep(900); await page.screenshot({ path: OUT + '/dio-' + k + '-b.png' }); }
  if (main) {
    // to the close: the station cuts to the closing, the gold run, then the director's final shot and the closing line
    await page.evaluate(() => window.__b36.game.signOffEarly());
    // round K: the sign-off card ("...AND ONE COW." with the announcer's figure)
    // round Q (u29 j1: the card showed under the gold run's live ball, went away and came back): the card is watched from the cut on; it must show once, at the final picture, with no ball on the table and the count frozen
    await page.evaluate(() => { window.__signSeen = []; const g = window.__b36.game; const tick = () => { const c = document.querySelector('#signcard.on'); if (c && (!window.__signSeen.length || window.__signSeen[window.__signSeen.length - 1].off)) window.__signSeen.push({ t: performance.now(), balls: g.sim.balls.length, phase: g.finale?.phase || '', lis: g.listeners, off: false }); if (!c && window.__signSeen.length) window.__signSeen[window.__signSeen.length - 1].off = true; if (!g.over || document.querySelector('#signcard.on')) requestAnimationFrame(tick); }; tick(); });
    const fs0 = await page.waitForFunction(() => window.__b36.game.finalOn && window.__b36.game.finale?.lit, null, { timeout: 90000 }).then(() => true).catch(() => false);
    if (fs0) { await sleep(900); await page.screenshot({ path: OUT + '/final-' + tag + '.png' }); await sample(page, 'final', 2); }
    const out = await page.waitForFunction(() => window.__b36.game.finale?.phase === 'out', null, { timeout: 30000 }).then(() => true).catch(() => false);
    if (out) { await sleep(1200); await page.screenshot({ path: OUT + '/close-' + tag + '.png' }); }
    S.signoff = await page.waitForFunction(() => { const c = document.querySelector('#signcard.on'); return c ? c.textContent : false; }, null, { timeout: 8000 }).then(h => h.jsonValue()).catch(() => null);
    if (S.signoff) { await sleep(300); await page.screenshot({ path: OUT + '/signoff-' + tag + '.png' }); }
    S.signDiag = await page.evaluate(() => { const g = window.__b36.game; return { closing: !!g.closing, over: !!g.over, flags: [...(g.flags || [])], multi: !!g.multiUsed, tail: g.signTail || '', finale: g.finale?.phase || '', state: window.__b36.state, cards: g.signCards, balls: g.sim.balls.length }; });
    await page.waitForFunction(() => window.__b36.state === 'paper', null, { timeout: 60000 }).catch(() => {});
    await sleep(2600); await page.screenshot({ path: OUT + '/paper-' + tag + '.png' });
    S.signSeen = await page.evaluate(() => { const g = window.__b36.game; return (window.__signSeen || []).map(s => ({ ...s, lisEnd: g.listeners })); }); S.signOnce = S.signSeen.length === 1 && S.signSeen[0].balls === 0 && S.signSeen[0].phase === 'out' && S.signSeen[0].lis === S.signSeen[0].lisEnd ? 1 : 0;
    S.final = await page.evaluate(() => window.__b36.game.finalLog); S.state = await page.evaluate(() => window.__b36.state); S.acts = await page.evaluate(() => (window.__acts || []).map(a => a[0] + ':' + a[2]));
  }
  S.softHz = await page.evaluate(() => [window.__softHz, ...(window.__softHzLog || [])]);
  console.log('step ' + tag + ' ' + JSON.stringify(S)); await page.close();
}
console.log('RESULT ' + JSON.stringify(R.sizes));
const qok = Q.quiet && !Q.bad && !Q.callLow && !Q.callOff;
console.log('QUIET ' + (qok ? 'OK' : 'FAIL') + ' ' + JSON.stringify(Q));
console.log('ERRS', JSON.stringify(R.errors), 'CONSOLE', JSON.stringify(R.console.slice(0, 10))); await browser.close(); srv.close(); process.exit(qok ? 0 : 1);
