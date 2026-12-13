// round H: the rehearsal tests (tools/show-sim.mjs with REH_ONLY=1): bots that flip on the FLIP lamp +0, +0.2, +0.35 s, and one that always gets it wrong.
// node tools/reh-sum.mjs [skills=lamp0,lamp200,lamp350,wrong] [suffix=-s5000]
import fs from 'node:fs';
const [SK = 'lamp0,lamp200,lamp350,wrong', SUF = '-s5000'] = process.argv.slice(2); const out = {};
const q = a => { const s = a.filter(x => x != null && x >= 0).sort((x, y) => x - y); const at = p => s.length ? +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(1) : null; return { n: s.length, med: at(0.5), p90: at(0.9), max: s.length ? +s[s.length - 1].toFixed(1) : null }; };
for (const sk of SK.split(',')) for (const e of [1, 2]) {
  const f = 'test-out/runs-' + sk + '-ep' + e + SUF + '.json'; if (!fs.existsSync(f)) continue;
  const R = JSON.parse(fs.readFileSync(f, 'utf8')); const n = R.length;
  // the bell rang by the bot's own flip (no S, no director); seconds from the rehearsal shot's start (the cowbell cue) to the bell
  const landed = R.filter(r => r.rehAt >= 0 && !r.rehSkip && !r.rehDir);
  const fromStart = r => r.rehGt - r.rehStart;
  const lamp = R.flatMap(r => (r.lampLog || []).filter(x => x[1] === 'flip').map(x => x[2] * 1000));
  out[sk + '-ep' + e] = { shows: n, landed: landed.length, firstTry: landed.filter(r => (r.rehMisses || 0) === 0).length, secsToBell: q(landed.map(fromStart)),
    misses: q(R.map(r => r.rehMisses || 0)), flipsInWindow: R.reduce((s, r) => s + (r.rehFlips || []).filter(x => x[2]).length, 0), lampToFlipMs: q(lamp),
    slowHelpShows: R.filter(r => r.rehSlowAt >= 0).length, slowAt: q(R.filter(r => r.rehSlowAt >= 0).map(r => r.rehSlowAt - r.rehStart)), bellAfterSlow: q(R.filter(r => r.rehSlowAt >= 0 && r.rehGt >= 0).map(r => r.rehGt - r.rehSlowAt)),
    skipShown: R.filter(r => r.rehSkipAt >= 0).length, skipAt: q(R.filter(r => r.rehSkipAt >= 0).map(r => r.rehSkipAt - r.rehStart)), skipped: R.filter(r => r.rehSkip).length };
}
console.log('REHTEST ' + JSON.stringify(out));
