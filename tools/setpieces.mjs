// round F: what a first show shows a player, from tools/show-sim.mjs runs files: which set pieces came true on the air (cow, storm, horse,
// fire-truck multiball), when the player's own aimed shot (a CLEAN SHOT: held, flipped, no help) first put a red on the air, how long the
// rehearsal took (GO to ON THE AIR) and the whole show (GO to the paper).
// node tools/setpieces.mjs [skills=flail,aim,judge] [suffix=-s3000]
import fs from 'node:fs';
const [SK = 'flail,aim,judge', SUF = '-s3000'] = process.argv.slice(2); const out = {};
const med = a => { const s = a.filter(x => x != null && x >= 0).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
for (const sk of SK.split(',')) for (const e of [1, 2]) {
  const f = 'test-out/runs-' + sk + '-ep' + e + SUF + '.json'; if (!fs.existsSync(f)) continue;
  const R = JSON.parse(fs.readFileSync(f, 'utf8')); const n = R.length;
  const has = t => R.filter(r => (r.storyToys || []).includes(t)).length;
  const own = R.map(r => { const o = (r.ownRed || []).find(x => x[1] === 1); return o ? o[0] : -1; });
  const all3 = R.filter(r => ['storm', 'horse'].every(t => (r.storyToys || []).includes(t)) && r.storyFire > 0).length;
  out[sk + '-ep' + e] = { shows: n, cow: has('cow'), storm: has('storm'), horse: has('horse'), fire: R.filter(r => r.storyFire > 0).length, stormHorseFire: all3,
    ownAimedIn60s: own.filter(x => x >= 0 && x <= 60).length, ownAimedAtAll: own.filter(x => x >= 0).length, medOwnAimed: med(own),
    medFirstStory: med(R.map(r => r.storyFirstAt)), medGoToAir: med(R.map(r => r.airAt)), medShowSecs: med(R.map(r => r.secs)), rehDirected: R.filter(r => r.rehDir).length };
}
console.log('SETPIECES ' + JSON.stringify(out));
