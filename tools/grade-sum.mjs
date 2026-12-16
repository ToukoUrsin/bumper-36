// round O (u27 j1: a blind catch-and-flip bot reached SHARPSHOOTER): per bot, the paper grade under the rule in force and with an aim-accuracy floor:
// accuracy = (aimed reds + direct hits) / caught-and-flipped shots. node tools/grade-sum.mjs lamp,judge,flail,aim,blind [suffix -s3000]
import fs from 'node:fs';
const [BOTS = 'lamp,judge,flail,aim,blind', SUF = '-s3000'] = process.argv.slice(2);
const g = (x, acc) => { const on = (x.clean || 0) - (x.both || 0), aim = x.cleanReds || 0, a = ((x.cleanReds || 0) + (x.direct || 0)) / Math.max(1, x.catchFlips || 0); const ok = acc == null || a >= acc; return aim >= 2 && on >= 7 && ok ? 4 : aim >= 1 && on >= 2 && ok ? 3 : on >= 4 ? 2 : 1; };
for (const b of BOTS.split(',')) for (const e of [1, 2]) { const f = 'test-out/runs-' + b + '-ep' + e + SUF + '.json'; if (!fs.existsSync(f)) continue; const R = JSON.parse(fs.readFileSync(f, 'utf8'));
  const accs = R.map(x => ((x.cleanReds || 0) + (x.direct || 0)) / Math.max(1, x.catchFlips || 0)).sort((p, q) => p - q); const med = accs[Math.floor(accs.length / 2)];
  const h = acc => [1, 2, 3, 4].map(l => R.filter(x => g(x, acc) === l).length).join('/');
  console.log('GRADE ' + b + '-ep' + e + ' n ' + R.length + ' acc med ' + med.toFixed(2) + ' p25 ' + accs[Math.floor(accs.length / 4)].toFixed(2) + ' p75 ' + accs[Math.floor(accs.length * 3 / 4)].toFixed(2) + ' catch flips med ' + R.map(x => x.catchFlips || 0).sort((p, q) => p - q)[Math.floor(R.length / 2)] + ' bot shots med ' + R.map(x => x.botShots || 0).sort((p, q) => p - q)[Math.floor(R.length / 2)] + ' | now ' + h(null) + ' | acc>=0.2 ' + h(0.2) + ' | 0.25 ' + h(0.25) + ' | 0.3 ' + h(0.3) + ' | 0.35 ' + h(0.35) + ' | 0.4 ' + h(0.4)); }
