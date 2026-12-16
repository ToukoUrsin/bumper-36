// round P (u28 j1: a blind flipper-masher got two stars and a celebrated ending): per bot and episode, from show-sim runs: the paper grade
// (1 STAND-IN .. 4 STAR), the tier (great/wild = a celebrated ending), shows with no aimed shot (no clean red, no direct hit) and what they got.
// node tools/lucky-sum.mjs flail,blind,judge,lamp,aim [suffix -s3000]
import fs from 'node:fs';
const [BOTS = 'flail,blind,judge,lamp,aim', SUF = '-s3000'] = process.argv.slice(2);
for (const b of BOTS.split(',')) for (const e of [1, 2]) { const f = 'test-out/runs-' + b + '-ep' + e + SUF + '.json'; if (!fs.existsSync(f)) continue; const R = JSON.parse(fs.readFileSync(f, 'utf8'));
  const n = R.length, cnt = p => R.filter(p).length, aimN = x => (x.cleanReds || 0) + (x.direct || 0), cel = x => x.tier === 'great' || x.tier === 'wild';
  const gh = [1, 2, 3, 4].map(l => cnt(x => (x.grade || 1) === l)).join('/');
  console.log('LUCKY ' + b + '-ep' + e + ' n ' + n + ' | grade 1/2/3/4 ' + gh + ' | celebrated ' + cnt(cel) + ' | no aimed shot ' + cnt(x => aimN(x) === 0) + ' (stars>1 ' + cnt(x => aimN(x) === 0 && (x.grade || 1) > 1) + ', celebrated ' + cnt(x => aimN(x) === 0 && cel(x)) + ', LUCKY paper ' + cnt(x => x.verdict === 'lucky') + ', with a story ' + cnt(x => aimN(x) === 0 && (x.storyToys || []).length > 0) + ') | flail ' + cnt(x => x.flail) + ' | stories med ' + (R.map(x => (x.storyToys || []).length).sort((p, q) => p - q)[n >> 1]) + ' | listeners med ' + (R.map(x => x.listeners || 0).sort((p, q) => p - q)[n >> 1]) + ' | storm ' + cnt(x => (x.storyToys || []).includes('storm')) + ' horse ' + cnt(x => (x.storyToys || []).includes('horse')) + ' cow ' + cnt(x => (x.storyToys || []).includes('cow')) + ' | paperBad ' + cnt(x => x.paper && x.paper.length) + (R.some(x => x.paper && x.paper.length) ? ' ' + JSON.stringify(R.find(x => x.paper && x.paper.length).paper).slice(0, 300) : ''));
}
