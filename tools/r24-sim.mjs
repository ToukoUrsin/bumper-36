// Round 24: first shows in show-sim for the u13 asks. Per bot and episode: first shows with a story on the air inside 60 s of going on the air,
// and CLEAN SHOTs (a held ball flipped into a red with no help on) per show. node tools/r24-sim.mjs [shows=24] [bots=judge,flail,dumb,weak,aim,track,curious]
import { spawn } from 'node:child_process'; import fs from 'node:fs';
const [SHOWS = '24', BOTS = 'judge,flail,dumb,weak,aim,track,curious', LATER = ''] = process.argv.slice(2);
const TAG = 'r24' + (LATER ? 'later' : '');
const jobs = BOTS.split(',');
const args = b => ['tools/show-sim.mjs', SHOWS, b, 'both', ...(LATER ? ['-', JSON.stringify({ game: { firstShow: false, skipReh: true } })] : [])];
const run = b => new Promise(res => { const p = spawn('node', args(b), { stdio: 'ignore', env: { ...process.env, RUNTAG: TAG } }); p.on('close', res); });
let i = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (i < jobs.length) await run(jobs[i++]); }));
const out = {};
for (const b of jobs) out[b] = [1, 2].map(e => { const f = 'test-out/runs-' + b + '-ep' + e + (LATER ? '-later' : '') + '-' + TAG + '.json'; try { const R = JSON.parse(fs.readFileSync(f, 'utf8'));
  return { ep: 'ep' + e, shows: R.length, storyIn60: R.filter(r => r.storyFirstAt >= 0 && r.storyFirstAt <= 60).length, storyIn90: R.filter(r => r.storyFirstAt >= 0 && r.storyFirstAt <= 90).length, noStory: R.filter(r => !(r.storyFirstAt >= 0)).length,
    firstStoryMed: (s => s[s.length >> 1] ?? null)(R.map(r => r.storyFirstAt).filter(x => x >= 0).sort((a, b) => a - b)), cleanShots: R.reduce((s, r) => s + (r.cleanReds || 0), 0), cleanShows: R.filter(r => r.cleanReds > 0).length,
    showSecsMed: (s => s[s.length >> 1])(R.map(r => r.secs).sort((a, b) => a - b)), showSecsMax: Math.max(...R.map(r => r.secs)), timeCuts: R.filter(r => r.timeCut >= 0).length, storyMed: (s => s[s.length >> 1])(R.map(r => r.story).sort((a, b) => a - b)), cuesMed: (s => s[s.length >> 1])(R.map(r => r.clean + r.wrong + r.missed).sort((a, b) => a - b)), tiers: R.reduce((m, r) => (m[r.tier] = (m[r.tier] || 0) + 1, m), {}), silentMax: Math.max(...R.map(r => r.silent || 0)), silentMed: (s => s[s.length >> 1])(R.map(r => r.silent || 0).sort((a, b) => a - b)), catches: R.reduce((s, r) => s + (r.catches || 0), 0) }; } catch (e) { return { ep: 'ep' + e, error: String(e).slice(0, 120) }; } });
fs.writeFileSync('test-out/r24-sim' + (LATER ? '-later' : '') + '.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
