// round J: the curtain call (the closing line) per bot: how many of the show's stories are back for the bow (finale.toys), from show-sim runs files
// node tools/finale-sum.mjs [skills=lamp,aim,judge,flail] [suffix=-s3000]
import fs from 'node:fs';
const [SK = 'lamp,aim,judge,flail', SUF = '-s3000'] = process.argv.slice(2); const out = {};
for (const sk of SK.split(',')) for (const e of [1, 2]) {
  const f = 'test-out/runs-' + sk + '-ep' + e + SUF + '.json'; if (!fs.existsSync(f)) continue;
  const R = JSON.parse(fs.readFileSync(f, 'utf8')); const n = R.length; const t = R.map(r => (r.finToys || []).length);
  out[sk + '-ep' + e] = { shows: n, toys2plus: t.filter(x => x >= 2).length, toys1plus: t.filter(x => x >= 1).length, mean: +(t.reduce((a, b) => a + b, 0) / Math.max(1, n)).toFixed(2), dist: t.reduce((m, x) => { m[x] = (m[x] || 0) + 1; return m; }, {}) };
}
console.log('FINALE ' + JSON.stringify(out));
