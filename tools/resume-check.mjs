// Round 21: reload mid-show, then R (resume): what the screen says right after (judge u10 saw stale later-show strings and demo text).
// node tools/resume-check.mjs   (on npm run build:test; through drun with playwright). Writes test-out/resume/*.png and resume.json
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const SITE = path.resolve('site'); const OUT = path.resolve('test-out/resume'); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rep = { errors: [], runs: {} };
const snap = p => p.evaluate(() => {
  const g = window.__b36.game, v = window.__b36.v || {};
  const txt = (document.body.innerText || '').replace(/\s+/g, ' ').trim();
  const b = v.board || null;
  return { state: window.__b36.state, first: g.firstShow, live: g.live, reh: g.rehearsal, attract: g.attractMode, ball: g.ball, balls: g.ballsTotal + g.extraBalls, goal: g.nextGoal(), demo: !!v.demo,
    board: b ? JSON.stringify({ ev: b.event && [b.event.title, b.event.sub], line: b.line && [b.line.who, b.line.text], res: b.result, goal: b.goal, mode: b.mode, onAir: b.onAir, reh: b.rehearsal }).slice(0, 500) : null,
    cast: v.cast ? v.cast.who + ': ' + v.cast.text : null, text: txt.slice(0, 900), demoIn: /DEMO/.test(txt), dareN: g.dareN, dare: g.dare ? g.dare.id : null };
});
async function run(name, prep) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage(); page.on('pageerror', e => rep.errors.push(name + ': ' + String(e).slice(0, 300)));
  await page.goto('http://localhost:' + port + '/'); await page.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await sleep(800);
  await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await sleep(1500);
  const r = { title0: await snap(page) };
  await page.keyboard.press('Space'); await sleep(1000);
  await prep(page);
  await sleep(60000);
  r.before = await snap(page); await page.screenshot({ path: OUT + '/' + name + '-before.png' });
  r.saved = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('bumper36.resume') || 'null'); return s && { first: s.first, ball: s.ball, ballsTotal: s.ballsTotal, extra: s.extraBalls, air: s.air }; });
  await page.reload(); await page.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await sleep(1500);
  r.title = await snap(page); await page.screenshot({ path: OUT + '/' + name + '-title.png' });
  await page.keyboard.press('KeyR'); r.after = [];
  for (const [ms, shot] of [[300, 0], [700, 1], [1000, 0], [2000, 1], [4000, 1], [8000, 1]]) { await sleep(ms); const s = await snap(page); s.at = ms; r.after.push(s); if (shot) await page.screenshot({ path: OUT + '/' + name + '-after-' + r.after.length + '.png' }); }
  rep.runs[name] = r; await ctx.close();
}
try {
  await run('plain', async () => {});
  await run('skip', async p => { await p.keyboard.press('KeyS'); });
  await run('bot', async p => { await p.keyboard.press('KeyS'); await p.evaluate(() => { const g = window.__b36.game; g.bot = true; g.botSkill = 'aim'; }); });
} catch (e) { rep.errors.push('resume: ' + String(e).slice(0, 400)); }
// pass: after R a saved show is back on the air as the show it was: a first show gets no later-show dare, and no demo text is left on the page
const bad = Object.entries(rep.runs).flatMap(([k, r]) => !r.saved ? [] : r.after.filter(s => s.state !== 'play' || s.first !== !!r.saved.first || (r.saved.first && s.dare) || s.demoIn).map(s => k + '@' + s.at));
rep.pass = !rep.errors.length && !bad.length && Object.values(rep.runs).some(r => r.saved); rep.bad = bad;
fs.writeFileSync(OUT + '/resume.json', JSON.stringify(rep, null, 1));
console.log(JSON.stringify(rep).slice(0, 6000));
await browser.close(); srv.close();
process.exit(rep.pass ? 0 : 1);
