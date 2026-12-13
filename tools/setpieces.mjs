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
    medFirstStory: med(R.map(r => r.storyFirstAt)), medGoToAir: med(R.map(r => r.airAt)), medShowSecs: med(R.map(r => r.secs)), rehDirected: R.filter(r => r.rehDir).length,
    // round G: the rehearsal shot landed by the bot's own flip (no skip, no director), when (s from GO), and how often the slow-motion help came on; the payoffs on the air per show
    rehLanded: R.filter(r => r.rehAt >= 0 && !r.rehSkip && !r.rehDir).length, medRehAt: med(R.filter(r => r.rehAt >= 0 && !r.rehSkip).map(r => r.rehAt)), p90RehAt: (() => { const s = R.filter(r => r.rehAt >= 0 && !r.rehSkip).map(r => r.rehAt).sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(0.9 * s.length))] : null; })(),
    rehSkipped: R.filter(r => r.rehSkip).length, rehSlowShows: R.filter(r => r.rehSlowAt >= 0).length,
    setPiecesPerShow: +(R.reduce((s, r) => s + (r.storyToys || []).length + (r.storyFire > 0 ? 1 : 0), 0) / Math.max(1, n)).toFixed(2), noSetPiece: R.filter(r => !(r.storyToys || []).length && !(r.storyFire > 0)).length,
    ownPerShow: +(R.reduce((s, r) => s + (r.own || []).length, 0) / Math.max(1, n)).toFixed(2), verdicts: R.reduce((m, r) => { const k = r.tierP === 'good' ? r.verdict || 'good' : r.tierP || '?'; m[k] = (m[k] || 0) + 1; return m; }, {}), paperUntrue: R.filter(r => r.paperBad && r.paperBad.length).length,
    // round H: the air assist (balls parked, flips carried to the red), near misses counted, story lines carried forward and the sign-off's story version
    airParksPerShow: +(R.reduce((s, r) => s + (r.airParks || 0), 0) / Math.max(1, n)).toFixed(2), airSendsPerShow: +(R.reduce((s, r) => s + (r.airSends || 0), 0) / Math.max(1, n)).toFixed(2), nearMissShows: R.filter(r => r.nearMisses > 0).length, rewinds: R.reduce((s, r) => s + (r.rollRewinds || 0), 0), airGuided: R.reduce((s, r) => s + (r.airSendLog || []).filter(x => x[2]).length, 0), airStraight: R.reduce((s, r) => s + (r.airSendLog || []).filter(x => !x[2]).length, 0), airSendTargets: R.reduce((m, r) => { for (const x of r.airSendLog || []) m[x[1]] = (m[x[1]] || 0) + 1; return m; }, {}),
    storyShows: R.filter(r => (r.storyToys || []).length).length, carriedShows: R.filter(r => (r.carry || []).some(c => c[0][0] !== '#')).length, signOffAltShows: R.filter(r => (r.storyToys || []).length && (r.altPlayed || []).some(f => /^(L066|K078)_/.test(f))).length,
    heads: R.reduce((m, r) => { const k = ((r.storyToys || []).length ? 'story:' : 'none:') + (r.head || '?'); m[k] = (m[k] || 0) + 1; return m; }, {}) };
}
console.log('SETPIECES ' + JSON.stringify(out));
