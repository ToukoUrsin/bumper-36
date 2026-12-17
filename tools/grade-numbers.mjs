// round Q (u29 j1): the paper's grade per bot over first shows (show-sim, SEED0=3000, 16 a bot and episode), into numbers.json bots.grade.
// The grade is the game's own (Result.grade, gradeOf in src/game/game.ts) as the show-sim runs files record it.
import fs from 'node:fs';
const BOTS = (process.argv[2] || 'holdflail,blind,flail,judge,lamp,aim').split(','), SUF = process.argv[3] || '-s3000';
const nj = JSON.parse(fs.readFileSync('numbers.json', 'utf8')); const by = {};
for (const b of BOTS) for (const e of [1, 2]) { const f = 'test-out/runs-' + b + '-ep' + e + SUF + '.json'; if (!fs.existsSync(f)) continue; const R = JSON.parse(fs.readFileSync(f, 'utf8'));
  const st = [1, 2, 3, 4].map(l => R.filter(x => (x.grade || 1) === l).length); by[b + '-ep' + e] = { shows: R.length, grades: st, sharpshooterOrStar: st[2] + st[3], aimedHits: R.reduce((s, x) => s + (x.cleanReds || 0) + (x.direct || 0), 0), caughtFlips: R.reduce((s, x) => s + (x.catchFlips || 0), 0) }; }
nj.bots.grade = { note: 'tools/show-sim.mjs first shows (SEED0=3000, 16 a bot and episode; ep1 = Episode 201, ep2 = Episode 202), the paper grade as the game gives it (grades = shows at STAND-IN / ON CUE / SHARPSHOOTER / STAR SOUND MAN). holdflail = a judge\'s bot (round Q): holds a flipper 0.9-1.5 s, lets go, flips 0.05-0.35 s later, never aims; blind = catches and cradles, flips after a random 0-0.6 s; flail = random presses; judge, lamp = the judges\' lamp-reading bots; aim = flips on the cradle-aim tables. tools/grade-numbers.mjs', byBot: by };
fs.writeFileSync('numbers.json', JSON.stringify(nj, null, 1) + '\n'); console.log('GRADENUM ' + JSON.stringify(by));
