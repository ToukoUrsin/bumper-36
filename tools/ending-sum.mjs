// round R (u30 j1: a lamp follower reached no ending in 3 of 3 first shows): per bot and episode, from show-sim runs: first shows that unlocked
// a story ending (not the Rough Night), clean reds, the LUCKY verdict and the paper's headline count. node tools/ending-sum.mjs lamp,holdflail,aim [suffix -s3000]
import fs from 'node:fs';
const [BOTS = 'lamp,holdflail,flail,aim', SUF = '-s3000'] = process.argv.slice(2);
for (const b of BOTS.split(',')) for (const e of [1, 2]) { const f = 'test-out/runs-' + b + '-ep' + e + SUF + '.json'; if (!fs.existsSync(f)) continue; const R = JSON.parse(fs.readFileSync(f, 'utf8'));
  const cnt = p => R.filter(p).length;
  // (runs before round R carry no unlock: the rule in finish(): a flop unlocks the Rough Night, great/wild their ending, a good show its story's ending unless weak or lucky)
  for (const x of R) if (x.unlock === undefined) x.unlock = x.tier === 'flop' ? 'rough' : x.tier === 'great' || x.tier === 'wild' ? x.ending || 'clean' : x.tier === 'good' && x.ending && (x.verdict === 'good' || x.verdict === 'shaky') ? x.ending : null;
  console.log('ENDINGS ' + b + '-ep' + e + ' n ' + R.length + ' | story ending ' + cnt(x => x.unlock && x.unlock !== 'rough') + ' | rough ' + cnt(x => x.unlock === 'rough') + ' | none ' + cnt(x => !x.unlock) + ' | clean red >0 ' + cnt(x => (x.cleanReds || 0) > 0) + ' | lucky ' + cnt(x => x.verdict === 'lucky') + ' | flail ' + cnt(x => x.flail) + ' | grade>1 ' + cnt(x => (x.grade || 1) > 1) + ' | paperBad ' + cnt(x => (x.paperBad || []).length) + ' | losses ' + R.reduce((s, x) => s + (x.lossN || 0), 0) + ' (in the closing ' + R.reduce((s, x) => s + (x.lossClosing || 0), 0) + ', no banner ' + R.reduce((s, x) => s + (x.lossNoBanner || 0), 0) + ', let go at the end ' + R.reduce((s, x) => s + (x.forgivenN || 0), 0) + ')' + ' | unlocks ' + JSON.stringify(R.reduce((m, x) => (m[x.unlock || '-'] = (m[x.unlock || '-'] || 0) + 1, m), {})));
}
