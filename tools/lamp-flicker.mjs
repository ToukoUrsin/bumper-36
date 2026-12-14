// round I (u20: "HOLD / LET GO / FLIP flickers on and off and swaps Z and / several times a second"): the lamp the player sees (Game.holdLamp,
// lampTr) against the raw lamp underneath (holdLampRaw, lampRawTr: what v2-23 showed), from tools/show-sim.mjs runs files.
// A flicker is a change less than 0.5 s after the last one that is not a step forward of one catch (lit from dark, HOLD -> LET GO -> FLIP on the
// same flipper, or out after FLIP); a swap is the lit lamp changing flipper. Per show: changes, flickers, swaps, and the most changes in any 1 s.
// node tools/lamp-flicker.mjs [files...]  (default: test-out/runs-*-s3000*.json and runs-*-s5000*.json)
import fs from 'node:fs';
const RANK = { hold: 0, held: 1, roll: 2, flip: 3 };
const files = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync('test-out').filter(f => /^runs-.*-s(3000|5000).*\.json$/.test(f)).map(f => 'test-out/' + f);
function score(tr) {
  let flick = 0, swaps = 0, max1 = 0, blinks = 0; const t = tr.map(x => x[0]);
  // a blink: the lamp goes back to what it showed less than 0.5 s before (on-off-on, off-on-off, Z-/-Z)
  for (let i = 2; i < tr.length; i++) if (tr[i][1] === tr[i - 2][1] && tr[i][0] - tr[i - 2][0] < 0.5) blinks++;
  for (let i = 1; i < tr.length; i++) {
    const [t0, a] = tr[i - 1], [t1, b] = tr[i]; const pa = a === '-' ? null : [a.slice(0, -1), +a.slice(-1)], pb = b === '-' ? null : [b.slice(0, -1), +b.slice(-1)];
    if (pa && pb && pa[1] !== pb[1]) swaps++;
    const fwd = (!pa && pb) || (pa && pb && pa[1] === pb[1] && RANK[pb[0]] > RANK[pa[0]]) || (pa && !pb && (pa[0] === 'flip' || pa[0] === 'roll'));
    if (t1 - t0 < 0.5 && !fwd) flick++;
  }
  for (let i = 0, j = 0; i < t.length; i++) { while (t[i] - t[j] > 1) j++; max1 = Math.max(max1, i - j + 1); }
  return { changes: tr.length, flick, swaps, max1, blinks };
}
const out = {};
for (const f of files) { let R; try { R = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { continue; } if (!R.length || !R[0].lampTr) continue;
  const agg = k => { const s = R.map(r => score(r[k] || [])); const sum = x => s.reduce((a, b) => a + b[x], 0); return { shows: R.length, changes: sum('changes'), flick: sum('flick'), blinks: sum('blinks'), swaps: sum('swaps'), maxPerSec: Math.max(0, ...s.map(x => x.max1)), flickShows: s.filter(x => x.flick > 0).length }; };
  out[f.replace(/^test-out\/runs-|\.json$/g, '')] = { shown: agg('lampTr'), raw: agg('lampRawTr') }; }
let tot = { shown: { changes: 0, flick: 0, blinks: 0, swaps: 0, maxPerSec: 0 }, raw: { changes: 0, flick: 0, blinks: 0, swaps: 0, maxPerSec: 0 } };
for (const v of Object.values(out)) for (const k of ['shown', 'raw']) { tot[k].changes += v[k].changes; tot[k].flick += v[k].flick; tot[k].blinks += v[k].blinks; tot[k].swaps += v[k].swaps; tot[k].maxPerSec = Math.max(tot[k].maxPerSec, v[k].maxPerSec); }
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(28), 'shown', JSON.stringify(v.shown), '| raw (v2-23)', JSON.stringify(v.raw));
console.log('LAMPFLICK', JSON.stringify(tot));
fs.mkdirSync('test-out', { recursive: true }); fs.writeFileSync('test-out/lamp-flicker.json', JSON.stringify({ files: out, total: tot }, null, 1));
