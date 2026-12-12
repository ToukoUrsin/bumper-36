// Round 23: the first show's dared red as a bigger or closer ring (Game.dareZone, Game.dareShift), tried on the bots in show-sim before the browser.
// node tools/dare-sweep.mjs [shows=24] [bots=judge,flail,dumb] [variants=0.07:0,0.10:0,...]   prints, per variant and bot, first shows with an own
// unhelped red on the air inside 90 s (ep1 / ep2), 4 processes at a time
import { spawn } from 'node:child_process'; import fs from 'node:fs';
const [SHOWS = '24', BOTS = 'judge,flail,dumb', VARS = '0.07:0,0.10:0,0.12:0,0.10:0.03,0.13:0.03'] = process.argv.slice(2);
const jobs = []; for (const v of VARS.split(',')) for (const b of BOTS.split(',')) { const [z, s] = v.split(':').map(Number); jobs.push({ v, b, z, s, tag: 'dz' + z + 's' + s }); }
const run = j => new Promise(res => { const p = spawn('node', ['tools/show-sim.mjs', SHOWS, j.b, 'both', '-', JSON.stringify({ game: { dareZone: j.z, dareShift: j.s } })], { stdio: 'ignore', env: { ...process.env, RUNTAG: j.tag } }); p.on('close', res); });
let i = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (i < jobs.length) await run(jobs[i++]); }));
const out = {};
for (const j of jobs) { const r = [1, 2].map(e => { try { const R = JSON.parse(fs.readFileSync('test-out/runs-' + j.b + '-ep' + e + '-' + j.tag + '.json', 'utf8')); return { n: R.length, own: R.filter(x => (x.ownRed || []).some(y => y[0] < 90 && y[1])).length, ring: R.filter(x => (x.ownRed || []).some(y => y[0] < 90 && y[1] && y[2])).length }; } catch { return null; } });
  (out[j.v] ||= {})[j.b] = r.map(x => x ? x.own + '/' + x.n + ' (ring ' + x.ring + ')' : 'n/a').join(' , '); }
console.log(JSON.stringify(out, null, 1)); fs.writeFileSync('test-out/dare-sweep.json', JSON.stringify(out, null, 1));
