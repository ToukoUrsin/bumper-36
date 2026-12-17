// round Q (u29 j1: a hold-and-release flailer, never aiming, got SHARPSHOOTER with AIM 2 OF 7): per bot and episode, how many first shows reach
// SHARPSHOOTER or better under candidate rules. node tools/grade-q.mjs holdflail,blind,aim,lamp,judge,flail [suffix -s3000]
// rule h<H>a<A>c<C>: SHARPSHOOTER needs H aimed hits (clean reds + direct hits), A clean reds, 2 cues on the mark and hits >= C x caught-and-flipped shots
import fs from 'node:fs';
const [BOTS = 'holdflail,blind,aim,lamp,judge,flail', SUF = '-s3000'] = process.argv.slice(2);
const rules = []; for (const H of [1, 2, 3]) for (const A of [1, 2]) for (const C of [0.15, 0.2, 0.25, 0.3, 0.35]) rules.push({ H, A, C });
const g = (x, r) => { const on = (x.clean || 0) - (x.both || 0), aim = x.cleanReds || 0, hit = aim + (x.direct || 0), cf = x.catchFlips || 0, ok = hit >= cf * r.C; if (!hit) return 1;
  return aim >= Math.max(2, r.A) && hit >= r.H && on >= 7 && ok ? 4 : aim >= r.A && hit >= r.H && on >= 2 && ok ? 3 : on >= 4 ? 2 : 1; };
const out = {};
for (const b of BOTS.split(',')) for (const e of [1, 2]) { const f = 'test-out/runs-' + b + '-ep' + e + SUF + '.json'; if (!fs.existsSync(f)) continue; const R = JSON.parse(fs.readFileSync(f, 'utf8'));
  out[b + '-ep' + e] = { n: R.length, game: [1, 2, 3, 4].map(l => R.filter(x => (x.grade || 1) === l).length).join('/'), hits: R.map(x => (x.cleanReds || 0) + (x.direct || 0) + ':' + (x.catchFlips || 0)).join(' ') };
  for (const r of rules) out[b + '-ep' + e]['h' + r.H + 'a' + r.A + 'c' + r.C] = R.filter(x => g(x, r) >= 3).length; }
for (const [k, v] of Object.entries(out)) console.log('GRADEQ ' + k + ' n ' + v.n + ' game ' + v.game + ' hits:catch ' + v.hits);
console.log('GRADEQ rule ' + Object.keys(out).join(' '));
for (const r of rules) { const k = 'h' + r.H + 'a' + r.A + 'c' + r.C; console.log('GRADEQ ' + k.padEnd(10) + Object.keys(out).map(b => String(out[b][k]).padStart(3)).join(' ')); }
