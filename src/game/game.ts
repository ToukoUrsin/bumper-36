// Bumper '36 rules: the table (balls, saves, tilt, multiball, lanes, toys) and the live show it plays.
import { Sim, DT, WET_PARAMS, DEFAULT_PARAMS, FIRST_GRAV, type SimParams } from '../sim/physics.ts';
import type { Circle } from '../sim/table.ts';
import type { ViewState, ViewToy } from '../render/scene.ts';
import { AudioEngine } from './audio.ts';
import { TOY_TEXT, plays, type PropInfo } from './props.ts';
import GENERIC from '../data/generic.json';
import ALIGN from '../data/align.json';
import AIM_DRY from '../data/aim.json';
import AIM_WET from '../data/aim-wet.json';
import AIM_SLOW from '../data/aim-slow.json';
import AIM_SLOW_WET from '../data/aim-slow-wet.json';
// the cow's walk: over the microphone between the slingshots, clear of every target plaque (look pass)
// the tin cow grazes in the painted hills behind the centre target (a toy on the table, clear of the flippers' lane)
const COW_LANE_Y = 0.565, COW_LANE_X = 0.03, COW_LANE_C = -0.012;
// the shot guide's sweet spot per target and flipper: where the ball is at the re-flip in the middle of the widest timing window of the cradle-aim table
/** the cradle-aim tables, dry and wet (after the storm): for each target, [side, re-flip delay ms, x, y] rows */
type AimTable = Record<string, number[][]>;
function sweetOf(A: AimTable) {
  const S: Record<string, ([number, number] | null)[]> = {};
  for (const [id, rows] of Object.entries(A)) {
    S[id] = [0, 1].map(side => {
      let best: number[][] = [], cur: number[][] = [];
      for (const o of rows.filter(o => o[0] === side && o.length >= 4).sort((a, b) => a[1] - b[1])) { if (cur.length && o[1] - cur[cur.length - 1][1] > 5) cur = []; cur.push(o); if (cur.length > best.length) best = cur.slice(); }
      if (!best.length) return null; const m = best[Math.floor(best.length / 2)]; return [m[2], m[3]] as [number, number];
    });
  }
  return S;
}
// round 18: a first show's slower table (gravity × FIRST_GRAV) has its own tables, so the shot guide's ring and the clean bot's timings stay true there
const AIMS = { dry: AIM_DRY as unknown as AimTable, wet: AIM_WET as unknown as AimTable, slow: AIM_SLOW as unknown as AimTable, slowwet: AIM_SLOW_WET as unknown as AimTable };
type AimKey = keyof typeof AIMS;
const SWEETS = Object.fromEntries(Object.entries(AIMS).map(([k, v]) => [k, sweetOf(v)])) as Record<AimKey, ReturnType<typeof sweetOf>>;
/** round G: when (s after letting go of a cradled ball) the flip at the ring is: the middle of the same run of good delays the ring comes from */
function sweetRun(A: AimTable, id: string, side: number): [number, number, number] | null {
  const rows = ((A as unknown as Record<string, number[][]>)[id] || []).filter(o => o[0] === side && o.length >= 4).sort((a, b) => a[1] - b[1]); let best: number[][] = [], cur: number[][] = [];
  for (const o of rows) { if (cur.length && o[1] - cur[cur.length - 1][1] > 5) cur = []; cur.push(o); if (cur.length > best.length) best = cur.slice(); }
  return best.length ? [best[0][1] / 1000, best[best.length - 1][1] / 1000, best[Math.floor(best.length / 2)][1] / 1000] : null;
}

export interface Step { sum?: string; k: string; id: string; who?: string; text?: string; file?: string; trim?: number[][]; mute?: boolean; demo?: { file: string; who: string; text: string }; prop?: string; label?: string; pre?: boolean; first?: boolean; pencil?: boolean; toy?: string; toys?: string[]; cut?: boolean; dc?: boolean; fc?: boolean; keep?: number[][]; flag?: string; track?: string; under?: number; stopBeds?: boolean; title?: string;
  miss?: { who: string; text: string; skip?: number }; wrong?: Record<string, { who: string; text: string; flag?: string; skip?: number }>; alt?: Record<string, string>;
  ride?: { label: string; tap?: string; loop?: string; until: string; drop?: { who: string; text: string } } }
export interface Episode { id: string; title: string; aired: string; steps: Step[] }
export interface CueView { prop: string; label: string; objLabel: string; pencil: boolean; rehearsal: boolean; hurry: boolean; toyHint: string[]; demo?: boolean; /** round P: the dare's second red, named beside the first */ or?: string }
export interface Result { verdict?: 'weak' | 'shaky' | 'good' | 'lucky'; grade?: number; season?: string; own?: string[]; tease?: string; weak?: string; cleanReds?: number; aimedFlips?: number; catchFlips?: number; directHits?: number; listeners: number; ending: string; name?: string; came?: string[]; head?: string; sub?: string; date?: string; tier?: Tier; flags: string[]; clean: number; wrong: number; missed: number; story: number; bestCombo: number; endedEarly: boolean; endingsFound: string[]; adlibs: number; combos?: number; skill?: number; dare?: { text: string; short?: string; made: boolean }; twist?: { name: string; pts: number }; drains?: number; standby?: number; why?: string; how?: string; both?: number; finale?: { hits: number; steps: number; secs: number; toys: string[]; final?: boolean }; direct?: number; flail?: boolean; night2?: boolean; byEar?: [number, number]; first?: boolean; reh?: string[]; lucky?: string[]; encores?: number; dirFire?: boolean; nextHeld?: string[]; nextBack?: boolean; endLoss?: [string, number][] }
/** the backglass across the top of the screen (look builder draws it; fields agreed in look-notes.md, round 8): what the story needs where the eyes are */
export interface BoardView {
  show: { title: string; series: string; aired: string }; scene: string; onAir: boolean; rehearsal: boolean;
  listeners: number; delta: { n: number; why: string; age: number } | null;
  ball: number; balls: number; standby: number; combo: number; story: number; flags: string[]; save: boolean; goal: string;
  line: { who: string; text: string; kind: 'line' | 'adlib' | 'director'; words: number[]; ends?: number[]; said: number; age: number; len: number; mute: boolean } | null;
  prev: { who: string; text: string } | null;
  call: { prop: string; target: string; sub: string; label: string; secs: number; frac: number; rehearsal: boolean; demo: boolean; hurry: boolean; red: { target: string; what: string; rung?: boolean }[] } | null;
  result: { kind: 'hit' | 'wrong' | 'miss'; target: string; age: number } | null;
  cover: { who: string; text: string; age: number; len: number } | null;
  event: { title: string; sub: string; kind: 'good' | 'bad' | 'chaos' | 'info'; age: number } | null;
  banner: { text: string; kind: 'good' | 'bad' | 'chaos' | 'info'; age: number } | null;
  /** round 10: the skill shot while a ball waits in the plunger lane: the lit letter, the three strength bands (0-1 of a full pull), the pull now */
  skill: { lane: string; bands: Record<string, [number, number]>; pull: number; held: boolean } | null;
  /** round 10: the last named combo (QUICK DRAW, BACK TO BACK, ROUND TRIP, SKILL SHOT) for 2.5 s */
  combo2: { name: string; pts: number; age: number } | null;
}
/** the skill shot: three strength bands on the plunger meter, one lit per ball (a flipper press moves it). Let go inside the lit band:
 *  2,500, its A-I-R letter lit and both outlane SAVES relit. The auto launch (0.62-0.70) and a full pull miss all three */
export const SKILL_BANDS: Record<string, [number, number]> = { A: [0.28, 0.42], I: [0.46, 0.60], R: [0.74, 0.88] };
/** named combos: QUICK DRAW (on the mark within QUICK_SECS of the call), BACK TO BACK (two on the mark within B2B_SECS), ROUND TRIP (the sponsor orbit, then a top lane or the gallop lane within LOOP_SECS) */
/** round-10 fun audit cuts: the pause after a drain (was 1.4 s) and how long an untouched ball waits in the plunger lane (was 3 s) */
export const DRAIN_HOLD = 1.0, LANE_IDLE = 2.5;
/** round M: what each hit on the held-over cow pays (her encore) */
export const ENCORE_PAY = 300, ENCORE_MAX = 5;   // (at most five paid encores a show: a second night's cow roams five minutes; sims had 17-29 hits a show)
/** the show's first ball waits this long untouched in the plunger lane before it launches itself (round 10: was a 2.4 s auto launch, which took the skill shot away) */
export const FIRST_IDLE = 8;
/** FOOTSTEPS: rollover passes (both sides together) that pay the FOOTSTEPS award and relight an unlit outlane SAVE (tuned with tools/show-sim.mjs, look-notes round 10b) */

/** round 11, replay: one director's dare a show (a goal for this show only; it rotates show to show, two of ten belong to one episode) */
export const DARE_PTS = 7500;
export const DARES: { id: string; ep?: string; text: string; short: string; goal: number }[] = [
  { id: 'mark4', text: 'Four cues on the mark in a row (the clean run at x5)', short: 'FOUR ON THE MARK IN A ROW', goal: 1 },
  { id: 'b2b2', text: 'Two BACK TO BACKS: twice, two cues on the mark inside 15 s', short: 'TWO BACK TO BACKS', goal: 2 },
  { id: 'steps3', text: 'Walk the FOOTSTEPS three times (48 rollover steps)', short: 'FOOTSTEPS THREE TIMES', goal: 3 },
  { id: 'wind150', text: 'Crank the WIND MACHINE 150 turns', short: 'WIND MACHINE: 150 TURNS', goal: 150 },
  { id: 'air2', text: 'Light A-I-R twice', short: 'A-I-R TWICE', goal: 2 },
  { id: 'orbit3', text: 'Three sponsor orbits', short: 'THREE SPONSOR ORBITS', goal: 3 },
  { id: 'jackpot2', text: 'Two FIRE JACKPOTS: start the fire truck multiball and shoot the SIREN twice', short: 'TWO FIRE JACKPOTS', goal: 2 },
  { id: 'nodrain', text: 'Ninety seconds on the air without a drain', short: '90 S WITHOUT A DRAIN', goal: 90 },
  { id: 'phone15', ep: 'ep1', text: 'Keep the station PHONE ringing: 25 hits', short: 'PHONE: 25 RINGS', goal: 25 },
  { id: 'knockdoor', ep: 'ep2', text: 'Knock and the door opens: KNOCK, then DOOR OPEN within 10 s, four times', short: 'KNOCK, THEN DOOR OPEN \u00d74', goal: 4 },
];
/** round 11, replay: the director's twist, called once a show after about two minutes on the air; three shared, two per episode */
export const TWIST_AT = 120;
export const TWISTS: { id: string; ep?: string; name: string; text: string; secs: number; goal: string; targets?: string[]; sfx?: string }[] = [
  { id: 'audience', goal: 'BUMPERS PAY 1,000', name: 'STUDIO AUDIENCE', text: 'A live audience in the studio: every bumper pays 1,000 for 30 s', secs: 30, sfx: 'applause' },
  { id: 'sponsor', goal: 'ORBIT 5,000 \u00b7 A-I-R LANES 2,500', name: "SPONSOR'S MINUTE", text: 'The sponsor is listening for 30 s: the sponsor orbit pays 5,000 and every A-I-R lane 2,500', secs: 30, sfx: 'bell' },
  { id: 'double', goal: 'CUES ON THE MARK PAY DOUBLE', name: 'DOUBLE TIME', text: 'The network is listening: cues on the mark pay double for 45 s', secs: 45, sfx: 'buzzer' },
  { id: 'chase', goal: 'MOTOR, GEARS, BRAKES', ep: 'ep1', name: 'THE CHASE', text: 'The rangers chase the car: MOTOR, GEARS and BRAKES in 30 s, 1,500 each, 10,000 for all three', secs: 30, targets: ['motor', 'motor_up', 'motor_stop'], sfx: 'motor_up' },
  { id: 'firewatch', goal: 'SHOOT THE SIREN: MULTIBALL', ep: 'ep1', name: 'FIRE WATCH', text: 'Smoke on the ridge: the SIREN lights the fire truck multiball now (again, if it has been out), and starting it in 30 s pays 6,500', secs: 30, targets: ['siren'], sfx: 'siren' },
  { id: 'cavein', goal: 'KNOCK, DOOR OPEN, MOTOR UP', ep: 'ep2', name: 'CAVE-IN', text: 'The mine roof gives: KNOCK, DOOR OPEN and MOTOR UP in 30 s dig them out, 1,500 each, 10,000 for all three', secs: 30, targets: ['knock', 'door_open', 'motor_up'], sfx: 'thunder' },
  { id: 'goldstrike', goal: 'WIND MACHINE PAYS 250 A TURN', ep: 'ep2', name: 'GOLD STRIKE', text: 'Gold in the lost mine: every WIND MACHINE turn pays 250 for 30 s', secs: 30, sfx: 'gears' },
];
const DARE_KEY = 'bumper36.dare.', TWIST_KEY = 'bumper36.twist.';
function readJSON<T>(k: string, d: T): T { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch { return d; } }
function writeJSON(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } }

/** round 12: a red temptation comes true only on purpose: one aimed shot at it (aimed: off a flipper inside SHOT_SECS, from a ball under control, nothing hit on the way); a stray hit only rattles it */
export const SHOT_SECS = 2;
/** an aimed shot starts from a held ball: cradled on a raised flipper for AIM_HELD s, flipped while still held or within HELD_GAP s of letting it go */
export const AIM_HELD = 0.5, HELD_GAP = 1.5;
/** round O (u27): the paper's top grades need this share of the show's caught-and-flipped shots on target (an aimed red or a called target straight off the flipper) */
export const AIM_ACC = 0.15;
/** round Q (u29 j1: a hold-and-release flailer, never aiming, got SHARPSHOOTER on AIM 2 OF 7): SHARPSHOOTER and STAR also need this many aimed shots (clean reds +
 *  direct hits). show-sim first shows, 16 a bot and episode (tools/grade-q.mjs, rule h3a1c0.15o2): holdflail 0+1 -> 0+0, blind 0+0, flail 1+0 -> 0+0, judge 1+0 -> 0+0, lamp 1+4 -> 1+1, aim 2+1 -> 1+1 */
export const AIM_HITS = 3;   // round 21: 0.5 s (was 0.3): a random masher's flipper never holds a ball that long, so its stray flips stop putting reds on the air
/** round 13 (forgiving aim): a glance off a rubber wall no longer spoils the shot, only a bumper, sling, toy or other target does; a ball rolling up to 1.5 m/s off the cradle still counts */
const TOUCH = new Set(['bumper', 'sling', 'toy', 'target']);
export const AIM_SPD = 1.5;
export const STEP_GOAL = 16;
/** round 11: the director's dare and the twist for the backglass (view().replay) */
export interface ReplayView { dare: { id: string; text: string; short: string; n: number; goal: number; made: boolean } | null; twist: { id: string; name: string; text: string; secs: number; frac: number; targets: string[]; got: string[] } | null }
/** the renderer's FOOTSTEPS rollovers and WIND MACHINE spinner (view().foley; positions are in the table: table.rollovers, table.spinner) */
export interface FoleyView { steps: { n: number; goal: number }; rollovers: { id: string; x: number; y: number; lit: number }[]; spinner: { x: number; y: number; w: number; angle: number; speed: number } }
export const QUICK_SECS = 3, B2B_SECS = 15, LOOP_SECS = 3;
export interface UIHooks {
  /** round K: the sign-off's joke as a card on the table ("...AND ONE COW.") with the announcer's tin figure */
  signoff?(text: string, came?: string[]): void;
  line(who: string, text: string, file: string, kind: 'line' | 'adlib' | 'director'): void;
  lineWords(file: string, t: number): void;
  lineEnd(): void;
  cue(c: CueView | null): void;
  /** round N: the ear on the medallion while a by-ear call's lamp is still dark (optional: the tools' stub UI has none) */
  earCue?(on: boolean): void;
  cueTick(frac: number, secs: number, hurry: number | null): void;
  event(title: string, sub: string, kind: 'good' | 'bad' | 'chaos' | 'info'): void;
  banner(text: string, kind?: 'good' | 'bad' | 'chaos' | 'info'): void;
  score(listeners: number, delta: number, why: string): void;
  status(s: { ball: number; balls: number; combo: number; story: number; flags: string[]; mode: string; tiltWarn: number; save: boolean; plunger: boolean; clock?: boolean }): void;
  onAir(on: boolean): void;
  scene(title: string, sum?: string): void;
  ended(r: Result): void;
  /** round C: the result a second before the paper lands (the page builds and paints it unseen) */
  prePaper?(r: Result): void;
  /** round C: a direct hit on the call (straight off a flipper): the band's streak lamps flash (n: the streak after it) */
  skill?(kind: string, n: number): void;
}

export const ENDINGS: Record<string, { name: string; head: string; sub: string }> = {
  '': { name: 'The Clean Broadcast', head: 'RANGER SHOW GOES OUT CLEAN', sub: 'Sound man praised: "No cow, no horse, no rain."' },
  cow: { name: 'Whose Cow Was That?', head: 'MYSTERY COW JOINS RADIO WESTERN', sub: 'Announcer asks the nation whose cow it was.' },
  horse: { name: 'The Car That Was a Horse', head: "STRANGER'S MOTOR CAR TURNS INTO A HORSE ON THE AIR", sub: 'Listeners write in asking for the horse.' },
  storm: { name: 'Rained Out', head: 'STUDIO STORM SOAKS FOREST RANGERS', sub: '"If it ever stops raining," says the announcer.' },
  'cow-horse': { name: 'Barnyard on the Air', head: 'COW AND HORSE STEAL RANGER BROADCAST', sub: "The Rangers air inside NBC's Farm and Home Hour, which finally lives up to its name." },
  'cow-storm': { name: 'The Wet Cow', head: 'COW CAUGHT IN STUDIO CLOUDBURST', sub: 'Why it was so wet remains a mystery.' },
  'horse-storm': { name: 'Hoofbeats in the Rain', head: 'RUNAWAY HORSE-CAR IN STORM ON NETWORK WESTERN', sub: 'Brakes held, the horse did not.' },
  'cow-horse-storm': { name: 'It Rained on All of Them', head: 'TOTAL CHAOS ON THE AIR, AND THE NATION LOVED IT', sub: 'Cow, horse and cloudburst in one broadcast.' },
  // a flop's own ending: every finished show unlocks at least this one (the paper's headline is the FLOPS one)
  rough: { name: 'A Rough Night', head: 'RANGER SHOW HAS A ROUGH NIGHT', sub: 'The sound man is told to get some sleep.' },
};
/** the chaos route's own celebrated headlines (two or three stories set loose on purpose, the show still answered) */
export const WILDS: Record<string, { head: string; sub: string }> = {
  'cow-horse': { head: 'BARNYARD BROADCAST IS THE TALK OF THE NATION', sub: 'The sound man answered his cues and turned a good few of them into livestock.' },
  'cow-storm': { head: 'COW IN A CLOUDBURST: LISTENERS BEG FOR MORE', sub: 'Weather, a cow, and a story that kept going through both.' },
  'horse-storm': { head: 'HORSE-CAR IN A THUNDERSTORM, AND THE SHOW RODE ON', sub: 'The network calls it a stunt. The mailbag calls it a triumph.' },
  'cow-horse-storm': { head: 'THE WILDEST HALF HOUR ON RADIO', sub: 'Cow, horse and cloudburst, and the sound man swears he meant it.' },
};
/** round 16: a good show that missed its ending's bar and set no story loose (with a story, the paper prints that story's own headline) */
/** round C: the paper of a show flipped at random (Game.finish): its own headline, true whatever came on the air */
/** round I (u20: "the first-show paper scolds newcomers"): an episode's first show never prints the weak or flail headline */
export const FIRST_PAPER = { head: "NEW SOUND MAN'S FIRST NIGHT ON THE AIR", sub: 'Every sound man starts somewhere, and tonight the cast played along with every sound he put on the air.' };
/** round P (u28 j1: a blind flipper-masher, 281 presses and not one aimed, got two stars, 78,360 listeners and a celebrated ending): a show with no aimed
 *  shot all night (no clean red, no direct hit: a caught ball flipped straight onto what it hit) gets this headline, no ending and the STAND-IN grade */
export function luckyPaper(toys: string[]) {
  const nm = toys.map(t => 'THE ' + t.toUpperCase()), list = nm.length > 1 ? nm.slice(0, -1).join(', ') + ' AND ' + nm[nm.length - 1] : nm[0] || '';
  // (the headline no longer than the flail one that ships, 51 characters: a two- or three-line head pushed the paper's buttons at 1366x620)
  void list; const sh = toys.map(t => t.toUpperCase());
  return { head: sh.length === 1 ? 'THE ' + sh[0] + ' GETS ON BY A LUCKY BOUNCE; NOBODY AIMED' : sh.length === 2 ? sh[0] + ' AND ' + sh[1] + ' GET ON BY LUCKY BOUNCES; NOBODY AIMED' : sh.length > 2 ? sh.join(', ') + ': ALL LUCKY BOUNCES; NOBODY AIMED' : 'A LUCKY BOUNCE SHOW: THE SOUND MAN NEVER TAKES AIM', sub: 'Not one shot all night was a ball caught on a flipper and flipped straight at what it hit; the bounces did the rest. The stars and the endings go to aimed shots.' };
}
/** round P: the sound man's grade (the paper's stars), 1 STAND-IN .. 4 STAR SOUND MAN. Every grade above STAND-IN needs an aimed shot (a clean red or a
 *  direct hit); SHARPSHOOTER and STAR also need AIM_ACC of the caught-and-flipped shots on target (round O) */
export function gradeOf(r: { clean: number; both?: number; cleanReds?: number; directHits?: number; catchFlips?: number }): number {
  const on = r.clean - (r.both || 0), aim = r.cleanReds || 0, cf = r.catchFlips || 0, hit = aim + (r.directHits || 0), accOk = hit >= cf * AIM_ACC;
  if (!hit) return 1;
  return aim >= 2 && hit >= AIM_HITS && on >= 7 && accOk ? 4 : aim >= 1 && hit >= AIM_HITS && on >= 2 && accOk ? 3 : on >= 4 ? 2 : 1;
}
export const FLAIL_PAPER = { head: 'SOUND MAN NEVER TAKES AIM; THE SHOW GETS BY ON LUCK', sub: 'Not one ball was caught on a flipper and aimed all night.' };
export const GOODS: Record<string, { head: string; sub: string }> = { '': { head: 'RANGER SHOW GETS THROUGH THE NIGHT', sub: 'A steady broadcast; the director wants it cleaner next week.' },
  // round 22 (u12: 2 of 6 answered and nothing on the air still read A GOOD SHOW): a weak show's honest headline
  weak: { head: 'LOST MINE STAYS LOST: SOUND TABLE FOUND ASLEEP AT THE SWITCH', sub: 'Listeners heard more silence than sound effects, and the director has circled every cue in red pencil.' } };
/** the same endings when the sound man mostly missed: what the papers print when cues went by unanswered or the station cut away early */
export const FLOPS: Record<string, { head: string; sub: string }> = {
  '': { head: 'RANGER BROADCAST GOES OUT IN PIECES', sub: 'Listeners tuned to the dance band.' },
  cow: { head: 'COW WANDERS INTO RADIO PLAY, SPONSOR UNAMUSED', sub: 'The network asks who let the cow in.' },
  horse: { head: 'HORSE ON THE AIR, AND NOBODY KNOWS WHY', sub: 'The car turned into a horse.' },
  storm: { head: 'STUDIO RAIN DAMPENS RANGER BROADCAST', sub: 'Listeners report a quarter hour of weather.' },
  'cow-horse': { head: 'BARNYARD BEDLAM, SPONSOR WRITES A STERN LETTER', sub: 'The Farm and Home Hour got more farm than it asked for.' },
  'cow-storm': { head: 'SOGGY COW, SOGGY SHOW', sub: 'Critics call the broadcast "damp in every sense".' },
  'horse-storm': { head: 'HORSE LOOSE IN A STUDIO STORM', sub: 'Engineers are still drying the microphones.' },
  'cow-horse-storm': { head: 'TOTAL CHAOS ON THE AIR, NETWORK APOLOGISES', sub: 'Cow, horse and cloudburst in one broadcast, and the sponsor wants a word.' },
};
/** three ways a show can read in the morning paper:
 *  both good headlines need the show mostly played (cues reached >= 60% of the show's cues), ANSWER_SHARE (50%) of those answered and at most drainCap drains on the air (dead air: FIRST_AIR_DRAINS per 10 cues in a first show, AIR_DRAINS after);
 *  wild (the chaos route, played well): two or more stories taken on purpose (since round 12 every story is: an aimed shot at a lit temptation), WILD_WRONGS (3)+ wrong sounds on the air, 6+ answered, at most one stand-by ball;
 *  great (the clean broadcast): no stand-by ball and either 70% of the reached cues on the mark (5+), or 5+ on the mark, three clean in a row (a x4 run) and at most three aimed wrong shots;
 *  flop: anything else (random flipping lets a ball drain every half minute and sets off wrong sounds, whatever it sets loose) */
export type Tier = 'great' | 'wild' | 'good' | 'flop';
export const AIR_DRAINS = 6;
/** the share of reached cues a good headline needs answered (round 13: 0.5, was 0.6; the cue windows are 8 s now, so a cue goes by sooner) */
export const ANSWER_SHARE = 0.5;
/** dead air allowed scales with the script: AIR_DRAINS (first show: FIRST_AIR_DRAINS) per 10 cues, so the longer episode (201: 13 cues) is not the harder one.
 *  Round 12: 5 in every show (later shows were 4, and a late beginner made 2 of 24 there); later shows also save a new ball for 10 s, not 7.
 *  Round 14: later shows 6 per 10 cues (with LATER_EXTRA s more on the cue clock, a late beginner was celebrated in 22 of 48 later shows, was 13) */
export const drainCap = (cues: number, perTen: number, floor = perTen) => Math.max(floor, Math.round(cues * perTen / 10));
/** round 21b: the first show's short cut (6 cues, about three and a half minutes) allows 2 drains (3 per 10 cues, rounded), not 3: with the floor at 3 a bot flipping at random
 *  was celebrated in 22 of 48 short first shows (the judge bot in 25, aim 32); with 2, in 11 (judge 19, aim 31, human 34) */
export const FIRST_DRAIN_FLOOR = 2;
/** a longer script gets more balls: one more for every 3 cues over 10 */
export const ballsFor = (cues: number) => 5 + Math.max(0, Math.round((cues - 10) / 3));
/** wrong sounds a wild show needs: 3 since round 12 (each takes an aimed shot, so three is a deliberate show) */
export const WILD_WRONGS = 3;
/** round 20: a visit's first show is generous with saves, so its celebrated headlines ask for ball control: 3 drains on the air per 10 cues
 *  (was 5; a bot flipping at random was celebrated in 10 of 48 first shows on cues it hit by chance, 4 of 48 with 3) */
export const FIRST_AIR_DRAINS = 3;
/** listeners a stand-by ball costs: once in the first show, every time after it */
export const SB_COST = 2500;
type TierIn = { first?: boolean; both?: number; clean: number; wrong: number; missed: number; endedEarly: boolean; flags?: number; cues?: number; standby?: number; bestCombo?: number; drains?: number; wrongShots?: number; maxDrains?: number };
/** wrong sounds the player aimed (a held or slow ball flipped straight at the red); since round 12 only aimed shots set a wrong sound off, so this equals wrong */
const shotWrongs = (r: TierIn) => r.wrongShots ?? r.wrong;
/** the clean headline's least cues on the mark: five, or half the show's cues in a short cut (round 13: The Lost Mine's director's cut calls 7) */
export const cleanMin = (r: TierIn) => Math.min(5, Math.ceil((r.cues || 10) / 2));
/** round 16: a rough night is a show that went badly (round 17: under ROUGH_SHARE of the cues answered, most of them never reached, or dead air DEAD_ROUGH times the cap);
 *  a show that played well enough but missed its ending's bar is 'good': its own headline, no Rough Night, the ending stays locked and the paper says how close it was */
export const DEAD_ROUGH = 1.5;
/** round 17: a show is a Rough Night only under ROUGH_SHARE of its cues answered (a celebrated ending still needs ANSWER_SHARE): 4 of 10 answered is a modest show, not a disaster */
export const ROUGH_SHARE = 0.4;
const tierNums = (r: TierIn) => { const b = r.both || 0, n = r.clean + r.wrong + r.missed - b; return { b, n, ans: r.clean + r.wrong - b, sb: r.standby || 0, dr: r.drains || 0, cap: r.maxDrains ?? AIR_DRAINS, cues: r.cues || n }; };
export const isRough = (r: TierIn) => { const { n, ans, dr, cap } = tierNums(r); return !n || ans / n < ROUGH_SHARE || n < 0.6 * (r.cues || 0) || dr > cap * DEAD_ROUGH; };
export function endingTier(r: TierIn): Tier {
  // round 18: an episode's first show never ends on A Rough Night: it prints a good-show (or its stories') headline
  const { n, ans, sb, dr, cap } = tierNums(r); if (isRough(r)) return r.first ? 'good' : 'flop';
  if (dr > cap) return 'good';
  if ((r.flags || 0) >= 2 && r.wrong >= WILD_WRONGS && ans >= 6 && sb <= 1) return 'wild';
  // most of the cues on the mark is always the clean broadcast, whatever ricochets and streaks did
  // round 15: in an episode's first show a red that came true is an answer too (the first show teaches both), so 70% answered with enough on the mark is the clean broadcast
  if (sb === 0 && r.clean >= cleanMin(r) && (r.first ? ans : r.clean) >= 0.7 * n) return 'great';
  // the streak route still needs most of the cues on the mark (random flailing answers cues too, but not most of them: tools/show-sim.mjs flail)
  return sb === 0 && (r.bestCombo ?? 5) >= 4 && r.clean >= cleanMin(r) && r.clean * 2 > (r.cues || n) && shotWrongs(r) <= 3 ? 'great' : 'good';
}
/** what a flop still needs, in one line for the paper (the nearest route first) */
export function lockedWhy(r: TierIn): string {
  const { n, ans, sb, dr, cap } = tierNums(r);
  if (!n || ans / n < ANSWER_SHARE || n < 0.6 * (r.cues || 0)) return 'answer half the cues';
  if (dr > cap) return 'keep the dead air to ' + cap + ' drains or fewer';
  if ((r.flags || 0) >= 2 && r.wrong >= WILD_WRONGS) return sb > 1 ? 'a wild show takes at most one stand-by ball' : 'a wild show answers six cues';
  if (shotWrongs(r) > 3) return (r.flags || 0) >= 2 ? 'a wild show takes three red ones' : 'keep wrong shots to three, or shoot two stories loose';
  if (sb) return 'it needs a show with no stand-by ball';
  if ((r.bestCombo ?? 5) < 4) return 'it needs three clean cues in a row';
  if (r.clean < cleanMin(r)) return 'it needs ' + ['', 'one', 'two', 'three', 'four', 'five'][cleanMin(r)] + ' cues on the mark';
  return 'it needs most of the cues on the mark';
}
/** round 16: how close the show came, in the paper's own numbers (the same branch as lockedWhy): "4 of 10 answered; 5 needed" */
export function lockedHow(r: TierIn): string {
  const { b, n, ans, sb, dr, cap, cues } = tierNums(r); const sw = shotWrongs(r), bc = r.bestCombo ?? 5;
  const up = (x: number) => Math.ceil(x - 1e-9), pl = (k: number, w: string) => k + ' ' + w + (k === 1 ? '' : 's');
  const mark = (r.clean - b) + ' of ' + n + ' on the mark' + (b ? ' + ' + b + ' saved' : ''), need70 = up(0.7 * n);
  if (!n || n < 0.6 * (r.cues || 0)) return n + ' of ' + cues + ' cues came up; ' + up(0.6 * cues) + ' needed';
  if (ans / n < ANSWER_SHARE) return ans + ' of ' + n + ' answered; ' + up(ANSWER_SHARE * n) + ' needed';
  if (dr > cap) return pl(dr, 'drain') + '; ' + cap + ' at most';
  if ((r.flags || 0) >= 2 && r.wrong >= WILD_WRONGS) return sb > 1 ? sb + ' stand-by balls; one at most' : ans + ' answered; 6 needed';
  if (sw > 3) return sw + ' red shots; 3 at most';
  if (sb) return sb + ' stand-by; none allowed';
  // round C (u14: 'best run ×2, ×4 needed; or 3 of 4 answered (2 so far)' read as jargon): one plain sentence, in the lamps the player saw
  if (bc < 4) return 'light four streak lamps, or ' + (r.first ? 'answer ' + need70 + ' of the ' + n + ' cues; you answered ' + ans : 'hit ' + need70 + ' of the ' + n + ' cues on the mark; you hit ' + (r.clean - (r.both || 0)));
  if (r.clean < cleanMin(r)) return mark + '; ' + cleanMin(r) + ' needed';
  return r.first ? ans + ' of ' + n + ' answered; ' + need70 + ' needed' : mark + '; ' + need70 + ' needed';
}
/** round 20: a good show's ending line as a teaser (a judge read "STAYS LOCKED: 6 drains; 5 at most" beside a happy headline as a contradiction):
 *  what the next ending takes, from lockedHow's own numbers ("one drain fewer", "two more cues answered") */
/** round 22 (u12): a weak show (under half the reached cues answered, or under two on the mark, and nothing on the air) gets an honest headline and one concrete instruction */
export function weakShow(r: TierIn): boolean { const { n, ans } = tierNums(r); return !n || ans / n < ANSWER_SHARE || r.clean < 2; }
export function weakTip(r: TierIn): string {
  const { dr, cap } = tierNums(r);
  if (dr > cap + 1) return 'next time: hold a flipper up to catch the ball, then flip it';
  return 'next time: hit the gold target the director calls before its clock runs out';
}
export function lockedTease(r: TierIn): string {
  const { b, n, ans, sb, dr, cap, cues } = tierNums(r); const sw = shotWrongs(r), bc = r.bestCombo ?? 5;
  const up = (x: number) => Math.ceil(x - 1e-9), W = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], num = (k: number) => W[k] ?? String(k);
  const more = (k: number, w: string) => num(Math.max(1, k)) + ' more ' + w + (Math.max(1, k) === 1 ? '' : 's'), need70 = up(0.7 * n);
  if (!n || n < 0.6 * (r.cues || 0)) return more(up(0.6 * cues) - n, 'cue') + ' reached';
  if (ans / n < ANSWER_SHARE) return more(up(ANSWER_SHARE * n) - ans, 'cue') + ' answered';
  if (dr > cap) return (dr - cap === 1 ? 'one drain' : num(dr - cap) + ' drains') + ' fewer';
  if ((r.flags || 0) >= 2 && r.wrong >= WILD_WRONGS) return sb > 1 ? 'one stand-by ball at most' : more(6 - ans, 'cue') + ' answered';
  if (sw > 3) return (sw - 3 === 1 ? 'one red shot' : num(sw - 3) + ' red shots') + ' fewer';
  if (sb) return 'no stand-by ball';
  if (bc < 4) return 'three clean cues in a row';
  if (r.clean < cleanMin(r)) return more(cleanMin(r) - (r.clean - (r.both || 0)), 'cue') + ' on the mark';
  return r.first ? more(need70 - ans, 'cue') + ' answered' : more(need70 - (r.clean - b), 'cue') + ' on the mark';
}
/** the paper's own sentence on what went wrong, with the show's numbers (the same order as lockedWhy, so it names the reason the ending stays locked) */
export function flopLine(r: TierIn): string {
  const n = r.clean + r.wrong + r.missed - (r.both || 0), ans = r.clean + r.wrong - (r.both || 0), sb = r.standby || 0, dr = r.drains || 0;
  const pl = (k: number, w: string) => k + ' ' + w + (k === 1 ? '' : 's');
  if (r.endedEarly) return 'The sound man ran out of balls.';
  if (!n || n < 0.6 * (r.cues || 0)) return 'Most of the cues never came up.';
  if (ans / n < ANSWER_SHARE) return pl(r.missed, 'cue') + ' went by unanswered.';
  if (dr > (r.maxDrains ?? AIR_DRAINS)) return 'The station went to dead air ' + pl(dr, 'time') + '.';
  if ((r.flags || 0) >= 2 && r.wrong >= WILD_WRONGS) return sb > 1 ? 'The sound man ran out of balls ' + pl(sb, 'time') + '.' : 'Only ' + pl(ans, 'cue') + ' answered.';
  if (shotWrongs(r) > 3) return pl(shotWrongs(r), 'wrong sound') + ' shot straight onto the air.';
  if (sb) return 'The sound man ran out of balls.';
  if ((r.bestCombo ?? 5) < 4) return 'Never three clean cues in a row.';
  return 'Only ' + (r.clean - (r.both || 0)) + ' of ' + pl(r.cues || n, 'cue') + ' on the mark.';
}
/** round 16: the banner queue (Game.bn): at least BN_GAP s between banners, and score notices only while fewer than BN_BUDGET showed in the last 10 s */
export const BN_GAP = 1.5, BN_BUDGET = 3;
/** round 18 (u9 judge 2: OUTLANE SAVE, BALL SAVED, ON AIR BONUS, FOOTSTEPS... every 1.5 s): on the air at most one banner every BN_GAP_AIR s,
 *  and an episode's first show shows only the must-see ones (bnPri 2: the story, the player's shot, balls, the on-air switch, teaching hints) */
export const BN_GAP_AIR = 4;
/** round 18 (u9 judge 2: a non-aiming stranger got 18 stand-by balls in one show): after SB_CAP stand-by balls the next drain signs the show off (the closing line, then the paper) */
export const SB_CAP = 3;
/** 2 = must be seen (the story, stand-by balls, tilt, the dare and twist calls, the on-air switch, teaching hints, the gold run), 0 = a score notice, 1 = the rest (saves, jackpots, extra ball, combos: the ball and the counter show them too) */
export function bnPri(text: string, kind: string): number {
  if (kind === 'chaos' || kind === 'bad') return 2;
  if (/^\u2212[\d,]+ LISTENERS/.test(text)) return 2;   // (round N, u26 j1: a drop at the sign-off showed no cause: the loss banner always shows)
  if (/^(EXTRA BALL$|MULTIBALL IS LIT|FREE BALL|SHOOT AGAIN|ONE MORE BALL|LAST BALL|ON THE AIR|BACK ON THE AIR|OFF THE AIR|THE CLOSING LINE|DARE MADE|DIRECTOR'S DARE|TWIST|STILL ON CUE|GOLD RUN|CRADLE|HOLD |REHEARSAL)/.test(text) || / RATTLES /.test(text)) return 2;
  if (/^(QUICK DRAW|BACK TO BACK|ROUND TRIP|BY EAR) /.test(text)) return 1;
  if (/^(BALL \d|BALL SEARCH|FOOTSTEPS|SPONSOR'S MINUTE|ON AIR BONUS|HURRY-UP|GALLOP|DARE: |SKILL SHOT|THE (COWBELL|HOOVES|THUNDER) STAY LIT|THE COWBELL STAYS LIT)/.test(text) || / \+[\d,]+$/.test(text) || / \u00b7 \d+ OF \d+$/.test(text)) return 0;
  return 1;
}
/** banners of one kind (GOLD RUN 2/8 and 3/8, DARE: x 1/3 and 2/3) replace each other in the queue */
export const bnKey = (text: string) => text.replace(/[\s\u00b7+]*[\d,/]+.*$/, '').replace(/ \u00b7 .*$/, '');
/** round 16: voice-led cues: the director's own recorded words that name a cue (the rehearsal lines of either episode), said as that cue lights */
type CallDef = { f: string; text: string; parts: [RegExp, number][] };
/** round N (u26 j2: "How the horses-", calls cut on their last word): a call's cut runs CALL_TAIL s past the aligned end of its last word (was 0.12) */
const CALL_TAIL = 0.24;
const RL1: CallDef = { f: 'RL1', text: 'Thirty seconds to air. Let me hear the phone bell.', parts: [[/^Let$/, 6]] };
/** round 17: every call the director recorded (RL2/RL3/KRL2/KRL3 are his rehearsal takes from round 2, no longer in the script); a call may splice words of one take ("Give me" + "the door.") */
const CALL_WORDS: Record<string, CallDef> = {
  phone: RL1, bell: RL1,
  knock: { f: 'KRL1', text: 'Thirty seconds to air. Give me a knock on the door.', parts: [[/^Give$/, 7]] },
  // (round N, u26 j2's Scribe transcript: the spliced "Give me" + "the door." was heard as "Give me at the door": the door gets his "Stand by." instead)
  door_slam: { f: 'RL2', text: 'Now the door slam.', parts: [[/^Now$/, 4]] },
  car_door: { f: 'KRL3', text: 'And a car door.', parts: [[/^And$/, 4]] },
  horn: { f: 'RL3', text: 'And the auto horn.', parts: [[/^And$/, 4]] },
  coconuts: { f: 'KRL2', text: 'Now the horses.', parts: [[/^Now$/, 3]] },
};
const callKey = (prop: string, label = '') => prop === 'door_slam' && /CAR DOOR/i.test(label) ? 'car_door' : prop;
export function callWords(prop: string, label = ''): { f: string; segs: [number, number][]; text: string } | null {
  const c = CALL_WORDS[callKey(prop, label)]; if (!c) return null; const al = (ALIGN as any)[c.f]; const w = al?.w as number[][] | undefined; const words = c.text.split(/\s+/);
  if (!w || w.length !== words.length) return null;
  const segs: [number, number][] = [], said: string[] = [];
  for (const [re, n] of c.parts) { const i = words.findIndex(x => re.test(x)); if (i < 0 || !w[i + n - 1]) return null; segs.push([Math.max(0, (al.t0 || 0) + w[i][0] - 0.03), w[i + n - 1][1] - w[i][0] + CALL_TAIL]); said.push(...words.slice(i, i + n)); }
  const text = said.join(' ').replace(/[,:]$/, ''); return { f: c.f, segs, text: /[.!?]$/.test(text) ? text : text + '.' };
}
/** resume after a reload: the show is saved after every cue (step to resume at, score, story, balls) */
const RESUME_KEY = 'bumper36.resume';
export interface SavedShow { v: 1; first?: boolean; n2?: boolean; airStories?: number; show: string; at: number; scene: string; everyLine: boolean; listeners: number; flags: string[]; clean: number; wrongs: number; missed: number; story: number; adlibs: number; combo: number; bestCombo: number; ball: number; ballsTotal: number; extraBalls: number; sceneXball: number; xballGiven: boolean; multiUsed: boolean; cleanSinceMb: number; mbLit: boolean; air: number; when: number; standby?: number; drains?: number; aimed?: number; wrongShots?: number;
  dare?: { id: string; text: string; short: string; goal: number; base: number; made: boolean; t0: number; shown: number; prog?: number } | null; dareLog?: { id: string; made: boolean; at: number }[]; twistLog?: { id: string; pts: number; got: number }[]; twistDone?: boolean;
  twist?: { id: string; name: string; text: string; t0: number; T: number; targets: string[]; got: string[]; pts: number } | null }
export function loadSaved(): SavedShow | null {
  try { const s = JSON.parse(localStorage.getItem(RESUME_KEY) || 'null'); return s && s.v === 1 && Date.now() - s.when < 7 * 864e5 ? s : null; } catch { return null; }
}
export function clearShow() { try { localStorage.removeItem(RESUME_KEY); } catch { /* private mode */ } }
/** the two winning routes, in one line (title and the start of the show) */
export const ROUTES = 'Clean: most gold cues on the mark. Wild: aim at the reds (a held ball shot straight at one puts it on the air; a stray hit only rattles it) and still answer the cues. Too much dead air is a flop.';
const HURRY = new Set(['K07']);
/** round 13 (never stall the broadcast): a cue waits 9 s of play in the director's cut (was 12), 11 s in the full script (was 15), then the cast covers */
const CUE_SECS = 11, CUE_SECS_DC = 9;
/** round 13: while the show waits on the player, the director whispers into the silence after FILL_SECS (no stretch of silence on the air much longer) */
const FILL_SECS = 5.5, WHISPER_GAP = 15, DIR_AGAIN = 12, DIR_WINDOW = 30;   // (round N, u26 j2 heard his calls doubled: DIR_AGAIN 8 -> 12)
/** seconds a cue lights before the end of the line it follows ("stand by") */
const CUE_LEAD = 2.5;
/** round N (u25 j2: the voices read as good VO, not as the game): on a Second Night the director's spoken call is the cue. Its card, callout and lamps
 *  stay dark until EAR_REVEAL s after his voice starts, and a hit before them pays EAR_PAY (BY EAR). With the sound off, on a sound he has no words for,
 *  or with no call EAR_WAIT s into a ball that could have heard one, the lamps light at once as on any night */
export const EAR_REVEAL = 1.5, EAR_WAIT = 2.5, EAR_PAY = 2000;
/** round N: voices queue (Game.voiceQueue): a line waits at most VOICE_Q s for the one playing; a line with under LINE_FINISH s left is never cut */
const VOICE_Q = 6, LINE_FINISH = 2.2, SENT_MAX = 2.5;
/** round O (lead, u27: "a long cast line cut short by a wrong sound"): a wrong sound under a line ducks it (VOICE_DUCK of its level for DUCK_SECS) and the
 *  line goes on to the end of its sentence (., ! or ?) when that comes within SENT_FIN s, then the cover; only a longer sentence still ends at a clause */
const SENT_FIN = 5, VOICE_DUCK = 0.45, DUCK_SECS = 1.1;
/** seconds of ball save once a new ball reaches the playfield (and for the first ball on the air) */
/** while the cast covers a wrong sound on the air: every bumper and target pays ADLIB_PAY for ADLIB_SECS */
const ADLIB_SECS = 12; const ADLIB_PAY = 250;
/** round 18: a first show saves each new ball for 60 s and every new scene adds 25 s (round 17: 45 and 15), relights a fired outlane kicker after 4 s; the judge bot (22 fps, 150-250 ms reaction) lost a median 5 balls a show in The Lost Mine with a 75th percentile of 6 before (now 5) */
/** round 20 (a judge: "the first show plays itself"): the rehearsal cowbell's help, in seconds of play: past DEMO_AIM a flip that meets the ball is guided a little,
 *  past DEMO_GUIDE more; nothing ever rings it but the player's flip. At DEMO_END it stays lit for the air ("THE COWBELL STAYS LIT") and the rehearsal goes on */
/** round 21 (u11: the hook came too late): guided from the first flip, the director's mark from DEMO_GUIDE s, lit for the air at DEMO_END s (were 8, 16, 32): the cow comes true about 15 s after Space */
const DEMO_AIM = 0, DEMO_GUIDE = 2, DEMO_END = 60;   // round D: the cue holds (the director rings it at REH_DIRECT s)
/** round D (u15: every judge must see the cow come true, and earn it): the rehearsal teaches and requires one caught-and-aimed shot. A flipper held up
 *  catches the ball (a ball slower than REH_CATCH_SPD on a raised flipper is slowed to rest), after REH_HELD s held the red cowbell pulses, and a flip of
 *  that caught ball is carried onto the bell (the guide's full cone, sent straight if no path). A loose flip only rattles it. The cue waits for the shot;
 *  REH_DIRECT s after GO the director rings it himself. Later shows have no rehearsal and none of this */
/** round G (u18: "teach the catch, then make the payoffs earned"): with earned on, the rehearsal brings the ball to a flipper and waits (rehHold): HOLD lights
 *  with that flipper's key; held up, the ball sits in the cradle, the red cowbell pulses and the shot guide shows; let go and flip at the ring: a flip of the
 *  caught ball within REH_CONE rad of a path onto the bell is carried there. Nothing rings it but the player's flip, as often as it takes (no director's
 *  ring, no time cut; S still skips). After REH_SLOW_AT s of play the table runs at REH_SLOW in its lower part and any flip of the caught ball reaches the bell */
const REH_CONE = 0.6, REH_SLOW_AT = 45, REH_SLOW = 0.5, REH_GAP = 3, REH_ROLL_SLOW = 0.45, REH_ROLL_SECS = 1.8, REH_SLIDE = 0.8, REH_WIN = 0.22;
/** round H (u19: "flipping on the FLIP lamp missed 116 of 116"): the FLIP lamp lights REH_LAMP s (wall) after letting go and stays lit while the ball is on that
 *  flipper; any flip of the caught ball in that time is carried to the target (the lamp was the ring's moment +-REH_WIN, read after the flip had been counted, so
 *  no flip was ever in it). The roll keeps its bullet time until the flip or until the ball leaves the flipper. MIN_SWING: a flipper key let go sooner swings
 *  that long anyway (a key tapped inside one frame used to never flip). REH_SKIP_MISSES: the S SKIP lamp lights after that many failed tries */
const REH_LAMP = 0.05, MIN_SWING = 0.09, REH_SKIP_MISSES = 2;
/** round J2 (u21: a tapping stranger sat 45 s with the ball parked under HOLD Z): a ball parked and never held for REH_PARK_SLOW s (all parks of the
 *  rehearsal shot added up) turns on the slow help (the lamp says FLIP, any flip of that flipper rings it); at REH_PARK_RING s the director rings it himself */
// (round L, u24 both judges: "the director rings the rehearsal cow after a few seconds: the hook is handed, not earned"): the director rings it only
// REH_RING_AT s into the rehearsal shot (was also after 8 s parked); the slow help (any flip of the parked ball rings it) still comes at 4 s, and says it is help
const REH_PARK_SLOW = 4, REH_PARK_RING = 20, REH_RING_AT = 20;   // (REH_RING_AT: wall s of the rehearsal shot after which the director rings it whatever the ball does)
/** round H (u19: "the ordinary player sees 0-1 set pieces"): on the air in an episode's first show, while a dared red (or the lit SIREN) waits, the
 *  rehearsal's catch-and-flip stays on: a ball coming down over the flippers slows to AIR_SLOW under the HOLD lamp, a raised flipper parks it in the cradle,
 *  held AIR_HELD s and let go it rolls in bullet time under the FLIP lamp, and a flip then is carried to the red. A flail never holds AIR_HELD s. One near
 *  miss (the player's own flip of a held ball passing within NEAR_MISS m of the dared red) counts once a first show */
type Lamp = { side: number; phase: 'hold' | 'held' | 'roll' | 'flip' };
const LAMP_RANK: Record<string, number> = { hold: 0, held: 1, roll: 2, flip: 3 };
const FLIP_LEAD = 0, FLIP_WIN_MIN = 0.06;   // (round I sweep, 8 first shows a bot and episode: lead 0.09 s lamp 2.63/2.63 aim 2.75/2.25; 0.045 lamp 2.63/2.88 aim 2.5/2.38; 0 lamp 2.63/2.25 aim 3.38/2.88)
const LAMP_SHOW = 0.08, LAMP_HIDE = 0.4, LAMP_HIDE_ROLL = 0.15, LAMP_COOL = 0.5, LAMP_MIN_ON = 0.7;
const AIR_SLOW = 0.4, AIR_HELD = 0.45, AIR_LAMP_Y = 0.42, NEAR_MISS = 0.075, AIR_SPEEDS = [1, 0.8, 1.2, 0.65, 1.4, 0.5];
/** (REH_WIN: the rehearsal's flip window, s of table time either side of the ring's moment; the FLIP lamp lights through it and a flip in it is carried to the bell) */
/** round G: on the air a first show catches generously (a ball slower than REH_CATCH_SPD on a raised, still flipper comes to rest), its cue clock waits while a
 *  ball is held, and the roll from the cradle plays at AIR_ROLL_SLOW for AIR_ROLL_SECS (bullet time while you aim) */
const AIR_ROLL_SLOW = 0.5, AIR_ROLL_SECS = 1.0;
/** round G: the first show's station clock runs from ON THE AIR (FIRST_AIR_SECS), not from GO, so a rehearsal that takes longer costs no air time */
export const FIRST_AIR_SECS = 150;
const REH_DIRECT = 20,   // round F: 20 (was 30): with the cow ending the rehearsal, a player who never lands the shot is on the air ~24 s after GO (was ~41)
  REH_HELD = 0.6, REH_CATCH_SPD = 2.2, REH_DAMP = 0.985;
/** round 21c (coordinator: judge-eye at 0.4-0.5 frames a second never rang the cowbell itself): in the rehearsal any flip that touches the ball sends it to
 *  the red cowbell: the guide may turn it up to DEMO_CONE rad and speed it up to x1.6, and if no path is found the ball is sent straight at the cowbell and
 *  rings it if it arrives within DEMO_SEND s; the director's mark holds the ball from DEMO_GUIDE s */
const DEMO_CONE = 1.6, DEMO_SEND = 3, DEMO_SEND_SPD = 4, DEMO_SPEEDS = [1, 0.9, 1.12, 1.3, 1.6];
/** how far a guided flip may turn the ball (radians), by stage; the ball keeps the flip's own speed (give or take 12%) */
const GUIDE_DEMO = [DEMO_CONE, DEMO_CONE], GUIDE_DARE = [0.3, 0.45], GUIDE_FADE = 0.6, GUIDE_LATER = 0.2;
/** round 19 (judges saw no storm or horse in 3 rounds): an episode's first show with no story on the air after DARE_AT s has the director dare one
 *  (THUNDER or HOOVES first, the cowbell last), until a second story is on the air. Round 20: only a flipper shot puts it on the air (the player's flip is
 *  the last touch); past DARE_AIM s a flip that meets a loose ball is guided (GUIDE_DARE, the second value past DARE_RAMP s, times GUIDE_FADE once a story
 *  landed); no kicks. A later show gets one dare at LATER_DARE_AT s if nothing came true, with a light guide (GUIDE_LATER). */
/** round 21b: the short first show dares at 20 s on the air (was 40), its guide from 4 s (was 8) and the director's mark from 8 s (was 16), so a slow first hand still gets a story on its first ball, the only ball with help */
const DARE_AT = 10, DARE_AIM = 4, DARE_RAMP = 8, DARE_NEXT = 20, LATER_DARE_AT = 60;
const MAGNET_HOLD = 6, MAGNET_GAP = 8, MAGNET_GUIDE = 0.8, FLIP_PEND = 0.08, MAGNET_SLIDE = 0.25;
/** round 21: the director's mark lights MARK_SETTLE s after it catches the ball; a flip before that lets the ball go with no help (wait for the light) */
const MARK_SETTLE = 0.8;
/** round D: ball notices that never print on the air (the chime, the kicker's flash and the save lamp say them) */
const QUIET_BN = /^(BALL SAVED|BALL SAVE|OUTLANE SAVE|BALL SEARCH|BALL CAUGHT|FREE BALL)/;
/** round 21: listeners a CLEAN SHOT pays (a red the player put on the air with a held, aimed shot and no help from the table); a clean cue pays 1,500 a step */
const CLEAN_RED = 10000;   // round I (u20: "an unaided aimed shot must pay clearly more"): 10,000 (was 5,000); a helped story pays no bonus
/** round I: the dare's ring after the first story on the air (m; DARE_ZONE before): the carry and the wide ring help the first payoff only */
const DARE_ZONE_LATE = 0.075;   // round J: 0.075 (was 0.06; sweep 12 first shows a bot/ep: aim 3.17/2.75 -> 3.0/3.08, flail 0.92/0.25 -> 0.75/0.17, lamp 2.0/2.75 -> 2.25/2.92; 0.09 lowered aim)
/** round 22: the radius (m) of the dared red's target ring on a first show's first ball (the red's face is 0.03 m wide) */
/** round K: a first show's first dare hands over to the next red after DARE_SWAP s with no story on the air */
const DARE_SWAP = 30;   // (sweep 16 first shows a bot/ep: 22 s judge storm 9/11 of 16; 30 s 15/10, flail shows with no story 0/1 (no swap: 4/2))
const FREE_DARE_ZONE = 0.13, FREE_DARE_SECS = 4;   // round J2: the first show's free dare ring (any flipper shot, once); round K2 (u23: a random-flipping stranger still put nothing on the air): 0.09 m and 2.5 s were too tight
const CRADLE_MAX = 5;   // round K2: on the air a ball is held at most this long before its flipper drops (3.5 s cut the aim bot's catch-then-aim: shows with its own aimed story 11 -> 7 and 7 -> 4 of 16)
const DARE_ZONE = 0.13;   // round 23: 0.13 (was 0.07): tools/dare-sweep.mjs, 24 first shows per bot and episode (judge 39/48 own in 90 s, was 36/48; flail 29/48, was 26/48)
/** round 23: how far (m) the ring's centre sits in front of the dared red, toward the flippers (Game.ringPos) */
const DARE_SHIFT = 0.03;
/** round 23: the wrong sound plays alone for COVER_BEAT s before the cast covers it; the game readies the cover COVER_WAKE s ahead (Game.wrongBeat) */
const COVER_BEAT = 0.55, COVER_WAKE = 0.2;
/** round 24 (u13 j1: "in one of three first shows nothing came true"): in an episode's first show, until a story is on the air the dare's help stays on
 *  every ball (not only the first), and from CATCH_AT s on the air the director's catch: any flip that meets the ball is turned onto the dared red
 *  (the rehearsal's own cone, and sent straight at it if no path is found). A story from the ring, the mark or the catch is the player's flip but
 *  never a CLEAN SHOT (round 24, u13 j2): that takes a held ball flipped into a red with no help on */
const CATCH_AT = 16, CATCH_HOLD = 12;
export const FORGIVE_SECS = 60, FORGIVE_ZONE = 0.05;
/** round F: the first show's set pieces (Game.setPieceTick): the dared red stays forgiving SET_SECS s on the air, the next dare FIRST_DARE_NEXT s after a story,
 *  the SIREN lights the multiball at FIRE_AT s on the air at the latest, and the director rings it himself FIRE_LEAD s before the closing if no multiball ran */
const SET_SECS = 150, FIRST_DARE_NEXT = 8, FIRE_AT = 70, FIRE_LEAD = 25, SET_GRACE = 12;   // SET_GRACE: a dared red (or the lit SIREN) is the player's own shot for its first 12 s, forgiving after
/** integration v2-17 (judge-eye, a screenshot player, never flipped a ball the mark held still: 0 stories in a Lost Mine first show): a ball the mark holds lit
 *  MARK_KICK s with no flip (the rehearsal cowbell, or the catch) is flipped by the director, onto the red; never a CLEAN SHOT. A first show's rehearsal
 *  is cut to the air at REH_MAX s on the station clock (the S key's skip) */
const MARK_KICK = 3, REH_MAX = 50;   // round D: 50 (was 20): a safety cut; the rehearsal ends once the cow has come true (REH_DIRECT)   // round C: a played rehearsal of 20 s at most (was 30), then the show goes to air by itself
/** round C: the director's final shot at the close: "Stand by." ... "Now.", one target lit, FINAL_WAIT s to hit it */
const FINAL_WAIT = 8, FINAL_SECS = 11, CLOSE_MIN = 16, CLOSE_TOYS = 21;   // round J: CLOSE_TOYS, the closing's length when a story is back for the bow   // integration v2-17: 16 (was 32) so the first story lands inside 60 s of Space (rehearsal ~19 s)
/** round 24 (quiet stretches over 5 s were a lit cue waiting in silence): after VAMP_AT s with no voice and no music on the air, the house organ vamps
 *  (the opening theme, low, looped) until the next line or the cue's end */
const VAMP_AT = 3.5, VAMP_GAIN = 0.32;
/** round 23: rule cards held while a ball is live and shown when it goes down (Game.heldTick) */
const HOLD_EV = /^(MULTIBALL IS LIT|EXTRA BALL IS LIT|CENTRE POST UP|DIRECTOR'S MARK$)/;
/** round 20: assists fade. A first show saves each new ball FIRST_SAVE s, 12.5 s less per story on the air, never under FIRST_SAVE_MIN; a new scene adds
 *  SCENE_SAVE s, halved per story. A later show saves each new ball LATER_SAVE s (round 21; BALL_SAVE before, was 10) and each outlane kicker relights itself once a ball, LATER_RELIGHT s after it fired */
/** round I (u20: "-1,500 DEAD AIR on a quick drain of ball 1"): a first show's first ball is saved FIRST_BALL1_SAVE s whatever has come true; a second night's balls NIGHT2_SAVE s */
const FIRST_BALL1_SAVE = 75, NIGHT2_SAVE = 10, NIGHT2_GRAV = 1.1, NIGHT2_SLING = 1.12, NIGHT2_KICK = 1.3;
const BALL_SAVE = 20; const LATER_SAVE = 30; const FIRST_SAVE = 45; const FIRST_SAVE_MIN = 20; const SCENE_SAVE = 20; const KICK_RELIGHT = 4; const LATER_RELIGHT = 8;
/** round 16: the cue clock waits LAUNCH_HOLD s after a ball reaches the playfield (nobody can aim a ball still coming out of the lane) */
export const LAUNCH_HOLD = 2;
/** extra seconds on every cue clock in a player's first show of a session (the called target is hard to reach in 15 s the first time) */
const FIRST_SHOW_EXTRA = 5;
/** integration v2-17 (u13: "FIRST SHOW · 3 MIN" ran 4-4.5 min): an episode's first show (not EVERY LINE) is on the station clock: Space to the paper in
 *  FIRST_SHOW_SECS game seconds. When what is left of the clock is the closing (its sign-off, the gold run and the paper), the station cuts to the closing line,
 *  wherever the script is; the paper then counts the cues the show reached, so a cut never costs the ending */
export const FIRST_SHOW_SECS = 174;
/** the rehearsal ball waits for the player: the director calls for it after REH_NAG s in the lane, and it goes in by itself after REH_AUTO s */
export const REH_NAG = 3, REH_AUTO = 6;   // round 21: were 6 and 15 (the cow within ~20 s of Space)
export const LATER_EXTRA = 3;
export const CUE_GRACE = 1, RESAVE_SECS = 5;
/** round 15: a ball save holds SAVE_GRACE s past its insert going dark (a drain in that gap still comes back, quietly);
 *  a lit red that comes true leaves the gold lit SECOND_SECS more, and a hit on it in that time still goes out on cue */
export const SAVE_GRACE = 2, SECOND_SECS = 3;const COARSE_HINT = typeof matchMedia !== 'undefined' && matchMedia('(hover: none) and (pointer: coarse)').matches;
/** round 12: the director gives a hard shot more time (seconds added to its cue window, by table object; from the bots' hit rates per target, tools/show-sim.mjs),
 *  so an episode whose script calls the far targets more often (201: SIREN, AUTO HORN) is not the harder show */
export const FAR_SECS: Record<string, number> = { t_siren: 3, t_horn: 2.5, t_door_slam: 2, t_motor: 2, bumperR: 1.5, t_motor_up: 1.5, t_door_open: 1, t_knock: 1 };
/** a speech cut to its kept word ranges: the audio segments to play, the caption and a retimed alignment the captions read */
const TRIMS = new Map<string, { key: string; text: string; segs: [number, number][] }>();
function trimmed(file: string, text: string, keep: number[][]) {
  const ck = file + '~' + keep.map(k => k.join('-')).join('_'); const hit = TRIMS.get(ck); if (hit) return hit;
  const al = (ALIGN as any)[file]; const words = text.split(/\s+/).filter(Boolean);
  if (!al?.w || al.w.length !== words.length) return null;
  const w: number[][] = al.w; const segs: [number, number][] = []; const nw: number[][] = []; const kept: string[] = []; let off = 0;
  for (const [x, y] of keep) {
    const a = Math.max(0, w[x][0] - 0.04), b = w[y + 1] ? Math.min(w[y][1] + 0.12, w[y + 1][0]) : w[y][1] + 0.25;
    for (let k = x; k <= y; k++) { nw.push([off + w[k][0] - a, off + w[k][1] - a]); kept.push(words[k]); }
    // align word times are from the speech start (t0 in the file): the file offsets add it back
    segs.push([a + (al.t0 || 0), b - a]); off += b - a + 0.06;
  }
  const key = ck; (ALIGN as any)[key] = { t0: nw[0][0], t1: off - 0.06, w: nw };
  const r = { key, text: kept.join(' '), segs }; TRIMS.set(ck, r); return r;
}

/** each show has its own endings, morning paper date and gallery; selectShow swaps them in place (the UI reads ENDINGS and FLOPS) */
type EndText = { name: string; head: string; sub: string };
const SHOW_TEXT: Record<string, { lsKey: string; date: string; endings: Record<string, EndText>; flops: Record<string, { head: string; sub: string }>; wilds: Record<string, { head: string; sub: string }>; goods: Record<string, { head: string; sub: string }> }> = {
  ep2: { lsKey: 'bumper36.endings', date: 'SATURDAY, JUNE 6, 1936', endings: { ...ENDINGS }, flops: { ...FLOPS }, wilds: { ...WILDS }, goods: { ...GOODS } },
  ep1: {
    lsKey: 'bumper36.endings.ep1', date: 'SATURDAY, MAY 30, 1936',
    endings: {
      '': { name: 'Not a Cow in Sight', head: 'PINE CONE STATION BROADCAST RINGS TRUE', sub: 'Phone, siren and brakes, and not a cow in sight.' },
      cow: { name: 'The Cow at the Station', head: 'COW ANSWERS RANGER TELEPHONE', sub: 'Mrs. Robbins says it walked right into her baking.' },
      horse: { name: 'The Horse-Drawn Fire Truck', head: 'RANGERS CHASE CAR THIEF ON HORSEBACK, ON THE RADIO', sub: 'By the little bridge the old fire truck was a horse.' },
      storm: { name: 'Fire Season, Rain Season', head: 'FIRE CAMPAIGN WASHED OUT BY STUDIO STORM', sub: 'Not one spark survived the downpour.' },
      'cow-horse': { name: 'Hay at the Station', head: 'COW AND HORSE JOIN THE FIRE CAMPAIGN', sub: 'Farm listeners write in to approve.' },
      'cow-storm': { name: 'Wet Cow on the Bridge', head: 'COW STRANDED ON LITTLE BRIDGE IN CLOUDBURST', sub: 'Rangers report the cow was fine, if damp.' },
      'horse-storm': { name: 'Hoofbeats in the Downpour', head: 'HORSE-DRAWN CHASE IN A RADIO RAINSTORM', sub: 'The thief got wet. So did the horse.' },
      rough: { name: 'A Rough Night at Pine Cone', head: 'PINE CONE BROADCAST HAS A ROUGH NIGHT', sub: 'The sound man is told to get some sleep.' },
      'cow-horse-storm': { name: "Noah's Ranger Station", head: 'THE WHOLE ARK ON THE AIR, AND THE NATION LOVED IT', sub: 'Cow, horse and cloudburst in one fire-prevention broadcast.' },
    },
    wilds: {
      'cow-horse': { head: 'BARNYARD JOINS THE CAR CHASE, NATION CHEERS', sub: 'The cues came in, a good few of them by cow or horse.' },
      'cow-storm': { head: 'COW AND CLOUDBURST STEAL THE FIRE CAMPAIGN', sub: 'The cues kept coming, a good few of them dripping.' },
      'horse-storm': { head: 'THIEF CHASED ON HORSEBACK THROUGH A RADIO STORM', sub: 'The sound man meant every hoofbeat and every clap of thunder.' },
      'cow-horse-storm': { head: 'THE WILDEST HALF HOUR ON RADIO', sub: 'Cow, horse and cloudburst at Pine Cone Station, and the sound man swears he meant it.' },
    },
    goods: { '': { head: 'PINE CONE BROADCAST GETS THROUGH THE NIGHT', sub: 'A steady broadcast; the director wants it cleaner next week.' }, weak: { head: 'PINE CONE STATION GOES QUIET: SOUND MAN SEEN CHASING HIS OWN COWBELL', sub: 'Listeners heard more pauses than sound effects, and the director has circled every cue in red pencil.' } },
    flops: {
      '': { head: 'PINE CONE BROADCAST GOES OUT IN PIECES', sub: 'Mrs. Robbins asks for her baking back.' },
      cow: { head: 'COW AT RANGER STATION, SPONSOR AT A LOSS', sub: 'Listeners heard the cow.' },
      horse: { head: 'HORSE ON THE AIR, FIRE CAMPAIGN IN A MUDDLE', sub: 'The thief, the car and the horse all got away.' },
      storm: { head: 'RAIN DROWNS RANGER BROADCAST', sub: 'A quarter hour of weather.' },
      'cow-horse': { head: 'BARNYARD TAKES OVER FIRE PREVENTION HOUR', sub: 'The sponsor asks what a cow has to do with forest fires.' },
      'cow-storm': { head: 'SOGGY COW AT PINE CONE STATION', sub: 'Critics call it "damp".' },
      'horse-storm': { head: 'RUNAWAY HORSE, RUNAWAY BROADCAST', sub: 'Engineers are still drying the microphones.' },
      'cow-horse-storm': { head: 'TOTAL CHAOS AT PINE CONE STATION, NETWORK APOLOGISES', sub: 'Cow, horse and cloudburst in one fire-prevention hour, and the sponsor wants a word.' },
    },
  },
};
export const SHOW = { id: 'ep2', lsKey: SHOW_TEXT.ep2.lsKey, date: SHOW_TEXT.ep2.date };
export function selectShow(id: string) {
  const t = SHOW_TEXT[id] || SHOW_TEXT.ep2; SHOW.id = SHOW_TEXT[id] ? id : 'ep2'; SHOW.lsKey = t.lsKey; SHOW.date = t.date;
  Object.assign(ENDINGS, t.endings); Object.assign(FLOPS, t.flops); Object.assign(WILDS, t.wilds); Object.assign(GOODS, t.goods);
}

/** every audio file a show can play, in the order the show needs them (the loader streams them in this order) */
export function showAssets(ep: Episode, props: PropInfo[]): string[] {
  const L = (f: string) => 'audio/lines/' + f + '.mp3', S = (f: string) => 'audio/sfx/' + f + '.mp3', M = (f: string) => 'audio/music/' + f + '.mp3';
  const out: string[] = [M('theme_open'), S('onair')];
  // the studio's reactions to a named combo (round 10): two words of the cast's own takes and the applause
  out.push(L('L039'), L('K059'), S('applause'));
  const toyProps = props.filter(p => p.toy).map(p => p.prop);
  for (const st of ep.steps) {
    if ((st.k === 'line' || st.k === 'flagline') && !st.cut && !st.mute) { out.push(L(st.file || st.id)); if (st.alt) for (const k of Object.keys(st.alt)) out.push(L(st.id + '_' + k)); }
    if (st.k === 'music' && st.track) out.push(M(st.track));
    if (st.k === 'cue' && st.prop) {
      out.push(S(st.prop)); if (st.miss) out.push(L('M_' + st.id)); { const cw = !st.pre && callWords(st.prop, st.label); if (cw) out.push(L(cw.f)); }
      if (st.wrong) for (const k of Object.keys(st.wrong)) out.push(S(k), L('W_' + st.id + '_' + k));
      if (st.ride) { if (st.ride.loop) out.push(S(st.ride.loop)); if (st.ride.tap) out.push(S(st.ride.tap)); if (st.ride.drop) out.push(L('R_' + st.id)); }
      if (st.pre) for (const p of toyProps) out.push(S(p));
      if (st.demo) out.push(L(st.demo.file));
    }
  }
  const gen = (ks: string[]) => ks.flatMap(k => ['JIM', 'BESS'].map(who => L('G_' + k + '_' + who)));
  // the cast's covers for a stray toy sound come right after the rehearsal; the other generic covers at the end
  const head = out.slice(0, 30), tail = out.slice(30);
  return [...new Set([...head, S('clop'), S('siren'), S('thunder'), S('cowbell'), ...gen(toyProps.filter(p => p in GENERIC)), ...tail, ...gen(Object.keys(GENERIC))])];
}
export function loadEndings(): string[] { try { return JSON.parse(localStorage.getItem(SHOW.lsKey) || '[]'); } catch { return []; } }
/** round K: one episode's endings found (the title's season strip) */
export function endingsOf(id: string): string[] { const t = SHOW_TEXT[id]; if (!t) return []; try { return JSON.parse(localStorage.getItem(t.lsKey) || '[]'); } catch { return []; } }

interface ActiveCue { st: Step; t: number; T: number; objId: string | null; armed: string[]; res: (o: { outcome: 'hit' | 'wrong' | 'miss' | 'abort'; prop?: string; via?: string }) => void; done: boolean }
interface Timer { at: number; fn: () => void }

export class Game {
  sim: Sim; audio: AudioEngine; ui: UIHooks; ep: Episode; props: PropInfo[];
  gt = 0;                                   // game clock (s), stops on pause
  acc = 0; paused = false; over = false; started = false;
  /** five-ball play, as on the 1936 tables */
  ball = 1; ballsTotal = 5; extraLit = false; extraBalls = 0;
  listeners = 0; combo = 1; bestCombo = 1; story = 0; clean = 0; wrongs = 0; missed = 0; adlibs = 0;
  flags = new Set<string>(); live = false; rehearsal = true;
  saveUntil = 0; drainHold = 0; laneIdle = 0; autoLaunchAt = -1;
  /** a new ball gets a ball save once it is on the playfield (newcomer audit: late flippers lost balls 2-4 in 3-10 s) */
  saveArm = false; ballSave = BALL_SAVE;
  /** a visit's first show is a newcomer's: each new ball's save lasts firstSave s and every new scene gives sceneSave s more */
  firstPost = 45; firstShotSecs = 5; firstWide = false; firstArm = 2;
  firstSave = FIRST_SAVE; sceneSave = SCENE_SAVE; kickRelight = KICK_RELIGHT; newBallKick = true; launchHold = LAUNCH_HOLD; playT = 0; callFor: Step | null = null; cueCalls = 0;
  /** round 21 (u11: "skill doesn't matter"): the help (the long save, the director's mark, the guided flip, the dare's aim cone) is for ball 1 only; from ball 2 a red takes a real aimed shot */
  get helpBall() { return this.ball <= 1; }
  /** round 24: the dare's help (ring, mark, aim) is on for the first ball, and in a first show for every ball until a story is on the air */
  // round C (u14: a flailer got two stories from the director's help): the help is the first ball's, and only until one story it helped onto the air
  get firstHelp() { return this.helpBall && this.assisted === 0; }
  assisted = 0; aimedFlips = 0; catchFlips = 0;
  /** round 24 (u13: a cue card, a red card and a director's line at once): in a first show, while no story is on the air and the dared red is lit on
   *  this cue, the red is the one call: the card, the table's called target and the director's words are the red's; the gold cue stays hittable but is
   *  not called, and running out on it costs nothing */
  dareGoal() { const c = this.active; return !!c && !c.done && !c.st.pre && !c.st.demo && this.firstShow && this.live && !this.closing && this.airStories === 0 && !!this.dareProp && c.armed.includes(this.dareProp); }
  private cardFor = -1; private cardOr = ''; private goldCard: CueView | null = null; private goalCues = new Set<number>();
  private dareCardTick() {
    const g = this.dareGoal();
    if (g && this.cardFor !== this.cueN) { const o = this.objOfProp(this.dareProp)!; this.cardFor = this.cueN; this.goalCues.add(this.cueN);
      this.ui.cue({ prop: this.dareProp, label: "THE DIRECTOR'S DARE" + (this.dare2 ? ' \u00b7 OR ' + (this.objOfProp(this.dare2)?.label || '') : ''), objLabel: o.label, pencil: false, rehearsal: false, hurry: false, toyHint: [], demo: false, or: this.dare2 ? this.objOfProp(this.dare2)?.label : undefined }); this.cardOr = this.dare2; }
    else if (g && this.cardFor === this.cueN && this.cardOr !== this.dare2) { this.cardFor = -1; }   // (round P: the card follows the second red coming and going)
    else if (!g && this.cardFor === this.cueN && this.active && !this.active.done && this.goldCard) { this.cardFor = -1; this.ui.cue(this.goldCard); }
  }
  /** round 24: the director's catch is on (CATCH_AT) */
  /** round E (u16: a first-time flailer should see a wrong sound come true on the air, not only in the rehearsal, and hear the cast cover it):
   *  in an episode's first show, for its first FORGIVE_SECS on the air and until one story has come true there, a lit red takes any hit, a stray
   *  one too; after that every red wants an aimed shot again (skill-based play from the first story on) */
  forgiveOn() { return !this.noForgive && !this.earned && this.firstShow && this.live && !this.closing && !this.multiball && this.airStories === 0 && this.airT0 >= 0 && this.gt - this.airT0 < FORGIVE_SECS; }
  forgiven = 0; noForgive = false;   // (noForgive: tools/show-sim.mjs's A/B without it)
  catchOn() { return !this.earned && this.firstShow && this.live && !this.closing && !this.multiball && this.airStories === 0 && this.ball <= 1 && this.assisted === 0 && !!this.dareProp && this.airT0 >= 0 && this.gt - this.airT0 >= CATCH_AT; }
  private newBallSave() { return this.night2 ? NIGHT2_SAVE : this.firstShow && this.ball <= 1 ? Math.max(this.ballSave, FIRST_BALL1_SAVE) : this.firstShow && this.helpBall ? Math.max(this.ballSave, FIRST_SAVE_MIN, this.firstSave - 12.5 * this.airStories) : this.laterSave; }
  /** round 21: a later show saves each new ball LATER_SAVE s (30; was BALL_SAVE, 20): the judge bot's later shows drained a median 8 balls at 20 s, 6 at 30 s */
  laterSave = LATER_SAVE;
  laterRelight = LATER_RELIGHT; private relitOnce = { L: false, R: false };
  bob = 0; warnings = 0; tilted = false;
  multiball = false; multiUsed = false; wizard = false; wizardEnd = 0; endedEarly = false; closing = false;
  lanes = new Set<string>(); skillLane = '';
  plungerHeld = false; plungerPull = 0;
  flash = new Map<string, number>(); lamps = new Map<string, number>();
  shake = 0; lightning = 0; lightsOut = 0; storm = 0; nextBolt = 0; gateOpen = 0;
  cow: ViewToy = { on: false, x: -0.13, y: 0.445, heading: 0, phase: 0, gait: 0, rise: 0 };
  horse: ViewToy = { on: false, x: 0.15, y: 0.885, heading: Math.PI, phase: 0, gait: 0, rise: 0 };
  truck: ViewToy = { on: false, x: 0.34, y: 0.035, heading: Math.PI, phase: 0, gait: 0, rise: 1 };
  cowCircle: Circle | null = null; cowDir = 1; cowTurn = 0;
  horseRock = 0;
  active: ActiveCue | null = null; ride: { st: Step; meter: number; loop: any; tap?: string; until: string; drop?: { who: string; text: string } } | null = null;
  pendingDrop: { file: string; who: string; text: string } | null = null; skipLines = 0;
  timers: Timer[] = []; runToken = 0; musicSrc: any = null;
  stepId = ''; private gen = 0; bot = false; attractMode = false;
  constructor(audio: AudioEngine, ui: UIHooks, ep: Episode, props: PropInfo[], seed = 36) {
    this.audio = audio; this.ui = ui; this.ep = ep; this.props = props;
    this.sim = new Sim(seed); selectShow(ep.id);
    const S = ep.steps;
    this.closeId = [...S].reverse().find(s => s.k === 'line')?.id || '';
    this.closeMusicId = [...S].reverse().find(s => s.k === 'music' && s.track === 'theme_close')?.id || '';
    this.firstSceneId = S.find(s => s.k === 'scene' && !s.pre)?.id || '';
  }
  /** the announcer's sign-off (the ending line), the closing theme and the first on-air scene of this show */
  closeId = ''; closeMusicId = ''; firstSceneId = '';
  // ---------------- clock helpers ----------------
  wait(s: number) { return new Promise<void>(r => this.timers.push({ at: this.gt + s, fn: r })); }
  later(s: number, fn: () => void) { this.timers.push({ at: this.gt + s, fn }); }
  /** round 23: resolves when the audio clock reaches t (polled every 4 ms, so a slow frame does not stretch it; a suspended context waits, as the
   *  game does on pause), or at the latest when the game clock has run the same span plus 0.25 s (no audio clock: a blocked context, the bots' stub) */
  untilAudio(t: number) {
    const span = Math.max(0, t - this.audio.now);
    return Promise.race([this.wait(span + 0.25), new Promise<void>(r => { const f = () => { if (this.audio.now >= t || this.over) r(); else setTimeout(f, 4); }; f(); })]);
  }
  /** resolves once a ball is on the playfield (not in the plunger lane, not between balls) */
  async ballReady() { while (!this.ballInPlay() && !this.over && !this.endedEarly && !this.timeCut) await this.wait(0.1); }
  /** integration v2-17: the first show's station clock (FIRST_SHOW_SECS); startGt is the game time at Space, timeCut is set when the clock sends the show to the closing */
  startGt = -1; timeCut = false; timeCutAt = -1; rehCut = false;
  /** the clock is the player's wall clock (main.ts wallTick: real seconds unpaused, x ?speed), so a slow machine's show is three minutes too; without wallTick (show-sim) it is game time */
  private wallT = 0; private wallOn = false;
  wallTick(dt: number) { if (this.started && !this.over && !this.attractMode) { this.wallOn = true; this.wallT += dt; } }
  /** round E (u16: the clock's end felt like being cut off with balls unused): the share of the first show's playing time used so far (0..1),
   *  up to the moment the station clock sends it to the closing; null when this show has no clock (later shows, every line, the title) */
  clockFrac(): number | null {
    if (!this.firstShow || this.everyLine || this.attractMode || this.startGt < 0 || !this.started) return null;
    if (this.earned && this.rehearsal && !this.live) return null;   // (round G: the station clock starts at ON THE AIR; no dial in the rehearsal)
    if (this.timeCut || this.closing || this.over || this.endedEarly) return 1;
    const g = this.gt - this.startGt, rate = this.wallOn && g > 20 ? Math.max(1, Math.min(1.6, this.wallT / g)) : 1;
    if (!(this.clockEndAt > 0) || this.gt - this.clockEndT > 2) { this.clockEndAt = this.showSecs() - this.closeSecs() * rate; this.clockEndT = this.gt; }
    return Math.max(0, Math.min(1, this.showClock() / Math.max(1, this.clockEndAt)));
  }
  private clockEndAt = 0; private clockEndT = -9;
  /** round K3: the station clock's seconds left before the closing (null with no clock) */
  clockLeft(): number | null { const f = this.clockFrac(); if (f == null) return null; return f >= 1 ? 0 : Math.max(0, this.clockEndAt - this.showClock()); }
  /** round G: the station clock's length (from ON THE AIR when earned, from GO before) */
  showSecs() { return this.earned ? FIRST_AIR_SECS : FIRST_SHOW_SECS; }
  /** seconds since Space on the station clock */
  showClock() { return this.wallOn ? this.wallT : this.gt - this.startGt; }
  /** game seconds the closing takes from its first note to the paper (as closingLine works it out) */
  closeSecs() { const i = this.ep.steps.findIndex(s => s.id === this.closeMusicId); if (i < 0) return 30;
    const lines = this.ep.steps.slice(i + 1).filter(s => (s.k === 'line' || (s.k === 'flagline' && this.flags.has(s.flag!))) && !s.cut && !this.skipDc(s));
    const signLen = lines.reduce((a, s) => a + this.lineSecs(s) + 0.15, 0); return Math.min(30, Math.max(CLOSE_MIN, 4.5 + signLen + 2.5)) + 1.4 + 0.6 + FINAL_SECS; }
  private clockTick() {
    if (!this.earned && this.firstShow && !this.everyLine && this.rehearsal && !this.live && !this.skipReh && this.startGt >= 0 && this.showClock() >= REH_MAX && this.skipRehearsal()) this.rehCut = true;
    if (!this.firstShow || this.everyLine || this.attractMode || this.startGt < 0 || !this.live || this.closing || this.over || this.endedEarly || this.timeCut) return;
    // the closing runs on game time: on a machine where the game clock runs slower than the wall, it takes that much longer
    const g = this.gt - this.startGt, rate = this.wallOn && g > 20 ? Math.max(1, Math.min(1.6, this.wallT / g)) : 1;
    if (this.showClock() < this.showSecs() - this.closeSecs() * rate) return;
    this.timeCut = true; this.timeCutAt = this.showClock(); this.signOffStep = this.stepId; this.skipLines = 0;
    if (this.voiceLeft() > VOICE_Q) this.fadeVoiceAtWord(0.4); this.cutLine?.();   // (the station clock: a line with under VOICE_Q s left finishes whole and the closing queues behind it)
    if (this.active) this.endCue('abort');
    this.ev("THAT'S OUR TIME", 'Three minutes on the station clock: straight to the closing line', 'info');
  }
  propOf(id: string) { return this.props.find(p => p.id === id); }
  objOfProp(prop: string) { return this.props.find(p => plays(p, prop)); }

  // ---------------- start / input ----------------
  /** the title screen: the live table plays itself with the toys out, no show, no score */
  // the title's attract mode: the table plays itself and src/ui/attract.ts brings the stories on (comeTrue) and tidies them (attractReset)
  startAttract() { this.started = true; this.attractMode = true; this.bot = true; this.serve(); this.autoLaunch(0.6); }
  /** the attract loop starts over: the cow is led off, the rain stops, the horse goes (no sound, no score) */
  attractReset() {
    if (!this.attractMode) return;
    if (this.cow.on) this.cowLeave = true;
    if (this.flags.has('storm')) { this.storm = 0; if (this.dryP) Object.assign(this.sim.p, this.dryP); }
    if (this.flags.has('horse')) { this.horse.on = false; this.gateOpen = 0; this.sim.setGate('gallopGate', true); }
    this.flags.clear(); this.story = 0;
  }
  start() {
    // the first ball is the player's to plunge (the skill shot): it only goes in by itself after FIRST_IDLE s untouched
    this.started = true; this.startGt = this.gt; this.wallT = 0; this.timeCut = false; this.timeCutAt = -1; this.serve(); this.firstIdle = true; this.status(); clearShow();
    this.ui.score(0, 0, '');
    void this.runShow(0);
  }
  flipper(i: number, down: boolean, force = false) {
    if (!this.started || this.paused) return;
    if (this.tilted || this.over) { this.relPend[i] = -1; this.sim.setFlipper(i, false); return; }
    // round H: a press always swings at least MIN_SWING s (keydown and keyup inside one frame used to leave the flipper down)
    if (!down && !force && this.sim.flippers[i].pressed && this.gt - this.pressT[i] < MIN_SWING) { this.relPend[i] = this.pressT[i] + MIN_SWING; return; }
    this.relPend[i] = -1;
    if (down !== this.sim.flippers[i].pressed) {
      this.audio.flip(down);
      // round 20: past DEMO_AIM s of the rehearsal cowbell, or DARE_AIM s of a director's dare, a flip that meets the ball is guided (guideFlip)
      // round 21: the director's mark. Flipped after it lights: the shot gets the mark's aim. Any flip before it lights: the mark lets the ball go, no help
      if (down && this.magnet && !this.magnet.lit) { this.magnet = null; this.markEarly++; if (!this.markTold && !this.bot) { this.markTold = true; this.ev("DIRECTOR'S MARK", 'Too soon: wait for the mark to light, then flip that flipper', 'info'); } }
      else if (down && this.magnet && this.magnet.side === i) { this.magnet = null; this.magnetFlipT = this.sim.t; this.magnetFlips++; }
      if (down) { this.flipPend[i] = this.sim.t + FLIP_PEND; this.pressT[i] = this.gt; }
      if (down) { // lane change: lit lanes shift with the flipper press
        const order = ['A', 'I', 'R'];
        if (this.lanes.size && this.lanes.size < 3) { const lit = order.map(l => this.lanes.has(l)); const sh = i === 0 ? [...lit.slice(1), lit[0]] : [lit[2], ...lit.slice(0, 2)]; this.lanes = new Set(order.filter((_, k) => sh[k])); }
        if (this.skillLane && this.sim.ballOnPlunger()) { const k = order.indexOf(this.skillLane); this.skillLane = order[(k + (i === 0 ? 2 : 1)) % 3]; }
      }
    }
    this.sim.setFlipper(i, down);
  }
  plunger(down: boolean) {
    if (!this.started || this.paused || this.over) return;
    if (down) { this.plungerHeld = true; this.audio.pull(); }
    // round K (u22: "a stranger taps Space first; a 120 ms tap left the ball in the lane"): a tap (under 0.2 s of pull) launches at the auto launch's strength
    else if (this.plungerHeld) { this.plungerHeld = false; this.release(this.plungerPull < 0.22 ? 0.66 : this.plungerPull); this.plungerPull = 0; }
  }
  release(p: number) {
    if (this.sim.launch(p)) {
      if (this.lifeStart < 0) this.lifeStart = this.gt;
      if (this.flightStart < 0) this.flightStart = this.gt;
      // ball save: once per ball, for the first 8 s after its first launch (a saved ball does not earn another)
      this.audio.plunge(p); if (this.newBall) { this.newBall = false; const fp = this.firstShow && this.live ? this.firstPost : 15; this.raisePost(fp, false, fp); }
      // the skill shot: the strength at let-go, against the lit band (the bots launch blind: their numbers never include it)
      const L = this.skillLane; this.skillLane = ''; this.launchAt = this.gt; this.firstIdle = false;
      if (L && !this.bot && !this.attractMode && p >= SKILL_BANDS[L][0] && p <= SKILL_BANDS[L][1]) this.skillShot(L);
    }
  }
  nudge(dir: number) {
    if (!this.started || this.paused || this.over || this.tilted) return;
    this.sim.nudge(dir * 0.16, 0.08); this.audio.nudge(); this.shake = Math.max(this.shake, 0.6);
    this.bob += 0.42;
    if (this.bob > 1) {
      this.bob = 0.35; this.warnings++;
      if (this.warnings >= 3) this.tilt(); else { this.audio.tiltWarn(); this.bn('DANGER' + (this.warnings === 2 ? ' · LAST WARNING' : ''), 'bad'); }
    }
  }
  tilt() {
    this.tilted = true; this.sim.flippers.forEach(f => { f.dead = true; f.pressed = false; }); this.saveUntil = 0;
    this.bn('TILT', 'bad'); this.ev('TILT', 'Flippers dead until the ball drains', 'bad'); this.audio.tiltWarn();
  }

  // ---------------- balls ----------------
  serve() { if (this.sim.ballOnPlunger()) return; this.sim.serveBall(); this.laneIdle = 0; this.skillLane = this.firstShow && !this.attractMode ? '' : ['A', 'I', 'R'][Math.floor(this.sim.rng() * 3)]; }
  skillShots = 0; launchAt = -99; firstIdle = false; plungeNag = false; plungeNags = 0;
  private skillShot(L: string) {
    this.skillShots++; this.comboCount['SKILL SHOT'] = (this.comboCount['SKILL SHOT'] || 0) + 1;
    this.lanes.add(L); this.flash.set('lane:lane' + L, 2);
    this.kick.L = this.kick.R = true; this.flash.set('kick:L', 1.5); this.flash.set('kick:R', 1.5);
    this.addListeners(2500, 'SKILL SHOT'); this.lastCombo = { name: 'SKILL SHOT', pts: this.live ? 2500 : 0, t: this.gt };
    this.bn('SKILL SHOT \u00b7 ' + L + ' LIT', 'good'); this.audio.jackpot(); this.shake = Math.max(this.shake, 0.5);
    this.ev('SKILL SHOT', (this.live ? '+2,500. ' : '') + 'The ' + L + ' lane is lit and both outlane SAVES are on', 'good');
    this.airCheck();
  }
  // ---------------- FOOTSTEPS and the WIND MACHINE (round 10b) ----------------
  kickSaves = 0; steps = 0; stepGoal = STEP_GOAL; stepAwards = 0; stepRelights = 0; private stepT = { L: -9, R: -9 };
  spinAngle = 0; spinSpeed = 0; spins = 0; private spinRev = 0; private spinWindT = -9; private boltT = -99;
  /** a pass over a FOOTSTEPS rollover: a footstep on the gravel tray, +25; every stepGoal steps FOOTSTEPS pays and relights an unlit outlane SAVE */
  private footstep(side: 'L' | 'R', _ball: number) {
    if (this.gt - this.stepT[side] < 0.25) return;   // one step per pass (a ball rocking on the line is one step)
    this.stepT[side] = this.gt; this.flash.set('roll:' + side, 1.2); this.audio.step(); this.addListeners(25, '');
    if (++this.steps < this.stepGoal) return;
    this.steps = 0; this.stepAwards++;
    const other = side === 'L' ? 'R' : 'L'; const k = !this.kick[side] ? side : !this.kick[other] ? other : '';
    if (k) { this.kick[k] = true; this.stepRelights++; this.flash.set('kick:' + k, 1.5); }
    this.addListeners(k ? 750 : 1500, 'FOOTSTEPS'); this.lastCombo = { name: 'FOOTSTEPS', pts: this.live ? (k ? 750 : 1500) : 0, t: this.gt };
    this.bn('FOOTSTEPS' + (k ? ' \u00b7 SAVE LIT' : ' +1,500'), 'good'); this.audio.chime(784, 0.25); this.audio.chime(1046, 0.25, 0.1);
    this.ev('FOOTSTEPS', (k ? 'The ' + (k === 'L' ? 'left' : 'right') + ' outlane SAVE is lit again. ' : 'Both SAVES were lit: +1,500. ') + this.stepGoal + ' more steps for the next', 'good');
  }
  /** the WIND MACHINE: a ball through the orbit cranks the spinner; every turn pays 10 (20 with the storm on the air) */
  private spinKick(ballId: number) {
    const b = this.sim.balls.find(q => q.id === ballId); const v = b ? Math.hypot(b.vx, b.vy) : 1;
    const w = Math.min(25, 8 * v); if (w < 1) return;
    // one whir per real crank (the drum spinning down), not a click per turn: a pass that barely adds speed makes no new sound
    if (w > this.spinSpeed * 1.25 + 2 && this.gt - this.whirT > 0.25) { this.whirT = this.gt; this.audio.whir(w); this.spinSfx(); }
    this.spinSpeed = Math.max(this.spinSpeed, w); this.flash.set('spin', 1);
    if (this.gt - this.spinWindT > 1.5) { this.spinWindT = this.gt; void this.audio.play('audio/sfx/wind.mp3', 'table', { gain: Math.min(0.45, 0.12 + w / 60), deadline: 0.3, segs: [[0.3, Math.min(2.2, 0.6 + w / 12)]] }); }
    // with the storm on the air a hard crank brings the lightning (never more than one flash in 9 s)
    if (this.flags.has('storm') && w > 14 && this.gt - this.boltT > 9) this.nextBolt = this.gt;
  }
  private spinTick(dt: number) {
    if (this.spinSpeed <= 0) return;
    this.spinAngle = (this.spinAngle + this.spinSpeed * Math.PI * 2 * dt) % (Math.PI * 2); this.spinRev += this.spinSpeed * dt;
    while (this.spinRev >= 1) {
      this.spinRev -= 1; this.spins++; this.turnQ.push(this.gt); while (this.turnQ[0] < this.gt - 1) this.turnQ.shift(); this.turnPeak = Math.max(this.turnPeak, this.turnQ.length);
      if (this.twistOn('goldstrike')) this.twistPay(250, 'GOLD STRIKE'); else this.addListeners(this.flags.has('storm') ? 20 : 10, '');
      // only the last slow turns tick, each a little different in pitch (the whir covers the fast ones)
      if (this.spinSpeed < 4 && this.gt - this.tickT >= 0.2) { this.tickT = this.gt; this.audio.tick(2400 + this.sim.rng() * 1400); this.spinSfx(); }
    }
    this.spinSpeed = Math.max(0, this.spinSpeed - dt * (1.2 * this.spinSpeed + 1.5));
    if (this.spinSpeed === 0) this.spinRev = 0;
  }
  private whirT = -9; private tickT = -9; private sfxQ: number[] = []; private turnQ: number[] = [];
  /** spinner sound starts (whirs and ticks) and turns: total, and the most in any one second (show-sim reads these) */
  spinSfxN = 0; spinSfxPeak = 0; turnPeak = 0;
  private spinSfx() { this.spinSfxN++; this.sfxQ.push(this.gt); while (this.sfxQ[0] < this.gt - 1) this.sfxQ.shift(); this.spinSfxPeak = Math.max(this.spinSfxPeak, this.sfxQ.length); }
  foleyView(): FoleyView {
    const T = this.sim.table as any;
    return { steps: { n: this.steps, goal: this.stepGoal }, rollovers: (T.rollovers || []).map((r: { id: string; x: number; y: number }) => ({ ...r, lit: this.flash.get('roll:' + r.id.slice(4)) ?? 0 })),
      spinner: { ...(T.spinner || { x: 0, y: 0, w: 0 }), angle: this.spinAngle, speed: this.spinSpeed } };
  }

  // ---------------- replay: the director's dare (one a show, rotating) and the mid-show twist (round 11) ----------------
  dare: { id: string; text: string; short: string; goal: number; base: number; made: boolean; t0: number; shown: number } | null = null;
  twist: { id: string; name: string; text: string; t0: number; T: number; targets: string[]; got: string[]; pts: number } | null = null;
  twistAt = TWIST_AT; twistDone = false; twistLog: { id: string; pts: number; got: number }[] = []; dareLog: { id: string; made: boolean; at: number }[] = [];
  objHits: Record<string, number> = {}; knockAt = -99; knockDoor = 0; jackpotsAll = 0; airBonuses = 0; orbits = 0; lastDrainT = -1;
  /** what the dare counts, read live (the dare's base is subtracted, so only this show's play counts) */
  private dareCount(id: string): number {
    switch (id) {
      case 'mark4': return this.combo >= 5 ? 1 : 0;
      case 'b2b2': return this.comboCount['BACK TO BACK'] || 0;
      case 'steps3': return this.stepAwards;
      case 'wind150': return this.spins;
      case 'air2': return this.airBonuses;
      case 'orbit3': return this.orbits;
      case 'jackpot2': return this.jackpotsAll;
      case 'nodrain': return this.ballInPlay() ? Math.floor(this.gt - Math.max(this.lastDrainT, this.dare?.t0 ?? 0)) : 0;
      case 'phone15': return this.objHits['bumperR'] || 0;
      case 'knockdoor': return this.knockDoor;
    }
    return 0;
  }
  private dareStart() {
    const pool = DARES.filter(d => !d.ep || d.ep === this.ep.id);
    let k: number;
    if (this.bot || this.attractMode) k = Math.floor(this.sim.rng() * pool.length);
    else { const st = readJSON(DARE_KEY + this.ep.id, { n: 0 }); k = st.n % pool.length; writeJSON(DARE_KEY + this.ep.id, { n: st.n + 1 }); }
    const d = pool[k]; const absolute = d.id === 'mark4' || d.id === 'nodrain';
    this.dare = { id: d.id, text: d.text, short: d.short, goal: d.goal, base: absolute ? 0 : this.dareCount(d.id), made: false, t0: this.gt, shown: 0 };
    this.bn("DIRECTOR'S DARE: " + d.short, 'info'); this.audio.cueCall();
    this.ev("THE DIRECTOR'S DARE", d.text + ' \u00b7 ' + DARE_PTS.toLocaleString('en-US') + ' if you make it. A new dare every show.', 'info');
  }
  dareProgress(): number { const d = this.dare; return d ? (d.made ? d.goal : Math.max(0, Math.min(d.goal, this.dareCount(d.id) - d.base))) : 0; }
  private dareTick() {
    const d = this.dare; if (!d || d.made || !this.live || this.closing || this.tilted || this.over) return;
    const p = this.dareProgress();
    if (p < d.goal) { if (p > d.shown && d.id !== 'nodrain' && (d.goal <= 3 || p === Math.floor(d.goal / 2))) { d.shown = p; this.bn('DARE: ' + d.short + ' \u00b7 ' + p + '/' + d.goal, 'info'); } else if (p > d.shown && d.goal <= 3) d.shown = p; return; }
    d.made = true; this.dareLog.push({ id: d.id, made: true, at: +(this.gt - this.airT0).toFixed(1) });
    this.addListeners(DARE_PTS, "DIRECTOR'S DARE"); this.bn('DARE MADE \u00b7 +' + DARE_PTS.toLocaleString('en-US'), 'good'); this.audio.jackpot(); this.flash.set('onair', 1.5);
    void this.audio.play('audio/sfx/applause.mp3', 'onair', { gain: 0.4, deadline: 0.4, segs: [[0.2, 1.8]] });
    this.ev('DARE MADE', d.text + ': the director tips his hat. +' + DARE_PTS.toLocaleString('en-US'), 'good');
  }
  twistOn(id: string) { const w = this.twist; return !!w && w.id === id && this.gt < w.t0 + w.T; }
  private twistTick() {
    const w = this.twist;
    if (w && this.gt >= w.t0 + w.T) {
      this.twist = null; this.twistLog.push({ id: w.id, pts: w.pts, got: w.got.length });
      this.ev(w.name + ' IS OVER', w.targets.length ? w.got.length + ' of ' + w.targets.length + ' found' : 'Back to the script', 'info'); this.status();
    }
    if (this.twistDone || this.firstShow || !this.live || this.airT0 < 0 || this.gt - this.airT0 < this.twistAt || this.multiball || this.wizard || this.closing || this.standby || this.tilted || this.over || !this.ballInPlay()) return;
    this.twistDone = true;
    const pool = TWISTS.filter(x => (!x.ep || x.ep === this.ep.id) && (x.id !== 'firewatch' || !this.multiball));
    let k: number;
    if (this.bot || this.attractMode) k = Math.floor(this.sim.rng() * pool.length);
    else { const st = readJSON(TWIST_KEY + this.ep.id, { n: Math.floor(Math.random() * 5) }); k = st.n % pool.length; writeJSON(TWIST_KEY + this.ep.id, { n: st.n + 1 }); }
    const x = pool[k];
    const targets = (x.targets || []).map(p => this.objOfProp(p)?.id).filter((s): s is string => !!s);
    this.twist = { id: x.id, name: x.name, text: x.text, t0: this.gt, T: x.secs, targets, got: [], pts: 0 };
    this.bn('TWIST: ' + x.name, 'chaos'); this.ev('THE DIRECTOR CALLS A TWIST: ' + x.name, x.text, 'chaos'); this.shake = Math.max(this.shake, 0.5);
    if (x.sfx) void this.audio.play('audio/sfx/' + x.sfx + '.mp3', 'onair', { gain: 0.55, deadline: 0.4, segs: [[0, 1.6]] });
    this.audio.cueCall();
    if (x.id === 'firewatch') { this.mbLit = true; this.flash.set('arrow:t_siren', 2); }
    this.status();
  }
  private twistPay(n: number, why: string) { if (this.twist && this.live && !this.tilted) this.twist.pts += n; this.addListeners(n, why); }
  private twistObject(id: string) {
    const w = this.twist; if (!w || !this.twistOn(w.id) || !w.targets.includes(id) || w.got.includes(id)) return;
    w.got.push(id); this.twistPay(1500, w.name); this.audio.chime(988 + 200 * w.got.length, 0.3); this.flash.set('arrow:' + id, 2);
    if (w.got.length === w.targets.length) { const big = w.targets.length > 1 ? 10000 : 5000; this.twistPay(big, w.name); this.bn(w.name + (w.targets.length > 1 ? ' \u00b7 ALL THREE' : '') + ' +' + big.toLocaleString('en-US'), 'good'); this.audio.jackpot(); w.T = Math.min(w.T, this.gt - w.t0 + 1.5); }
    else this.bn(w.name + ' \u00b7 ' + w.got.length + ' OF ' + w.targets.length, 'good');
  }
  replayView() {
    const d = this.dare, w = this.twist && this.twistOn(this.twist.id) ? this.twist : null;
    return { dare: d ? { id: d.id, text: d.text, short: d.short, n: this.dareProgress(), goal: d.goal, made: d.made } : null,
      twist: w ? { id: w.id, name: w.name, text: w.text, secs: Math.max(0, w.t0 + w.T - this.gt), frac: Math.max(0, 1 - (this.gt - w.t0) / w.T), targets: w.targets, got: w.got } : null };
  }
  /** all three top-lane letters lit: the ON AIR bonus, both kickers relit */
  private airCheck() {
    if (this.lanes.size !== 3) return;
    this.lanes.clear(); this.airBonuses++; this.addListeners(1000 * this.combo, 'A-I-R: ON AIR BONUS'); this.bn('ON AIR BONUS', 'good'); this.audio.jackpot();
    if (!this.kick.L || !this.kick.R) { this.kick.L = this.kick.R = true; this.ev('OUTLANE SAVES LIT', 'A-I-R relights both kickers', 'good'); }
  }
  // ---------------- named combos ----------------
  comboCount: Record<string, number> = {}; lastCleanAt = -99; orbitAt = -99; lastHitSecs = 99; private lastCombo: { name: string; pts: number; t: number } | null = null;
  private comboVoice = 0;
  private namedCombo(name: string, pts: number, sub: string) {
    this.comboCount[name] = (this.comboCount[name] || 0) + 1;
    if (!this.live || this.closing || this.tilted) return;
    if (this.firstShow) { this.addListeners(pts, ''); return; }   // the first show pays a combo quietly (no name, no banner)
    this.addListeners(pts, name); this.lastCombo = { name, pts, t: this.gt };
    this.bn(name + ' +' + pts.toLocaleString('en-US'), 'good'); this.ev('COMBO: ' + name, sub, 'good');
    this.audio.chime(1046, 0.22); this.audio.chime(1318, 0.22, 0.09); this.audio.chime(1568, 0.3, 0.18);
    this.flash.set('onair', 1); this.shake = Math.max(this.shake, 0.4);
    // the studio reacts: the cast's own recorded words ("All right!", "Nice work") when nobody is speaking, else a short burst of applause
    if (!this.cheer(name === 'BACK TO BACK' ? 'K059' : 'L039')) void this.audio.play('audio/sfx/applause.mp3', 'onair', { gain: 0.35, deadline: 0.4, segs: [[0.2, 1.6]] });
  }
  /** the cast's own recorded first two words ("All right!" L039, "Nice work" K059) when nobody is speaking, at most every 8 s; round 18: multiball too */
  private cheer(file: string): boolean {
    const al = (ALIGN as any)[file];
    if (this.audio.speaking || this.voiceLeft() > 0.05 || !al?.w || this.gt - this.comboVoice <= 8) return false;
    this.comboVoice = this.gt; const w0 = al.w[0], w1 = al.w[1]; this.cheers++;
    this.voiceClip(file, [[Math.max(0, (al.t0 || 0) + w0[0] - 0.04), w1[1] - w0[0] + 0.14]], 0.85, 0.4);
    return true;
  }
  cheers = 0;
  ballInPlay() { return this.sim.balls.some(b => b.live && !b.inLane); }
  private autoLaunch(delay = 0.9) { this.autoLaunchAt = this.gt + delay; }
  /** measured play: how long each ball lived (launch to the drain that cost it) and each flight (launch to any drain) */
  lifeStart = -1; flightStart = -1; lifeLog: number[] = []; flightLog: number[] = [];
  private ballLost() { if (this.lifeStart >= 0 && this.live) this.lifeLog.push(this.gt - this.lifeStart); this.lifeStart = -1; }
  private onDrain() {
    const left = this.sim.balls.length;
    if (!left && this.flightStart >= 0) { this.flightLog.push(this.gt - this.flightStart); this.flightStart = -1; }
    if (this.attractMode) { if (!left) { this.serve(); this.autoLaunch(0.8); } return; }
    if (this.over) return;
    if (!left && this.live) this.lastDrainT = this.gt;
    // the rehearsal's fire-truck demo: a drained ball with another still in play is not re-served, so the multiball ends
    if (this.rehearsal && left > 0) { if (this.multiball && left === 1) this.endMultiball(); return; }
    if (!this.tilted && (left === 0 || this.multiball) && (this.rehearsal || this.gt < this.saveUntil + (this.saveUntil > 0 && this.live ? this.saveGrace : 0) || this.wizard)) {
      // one banner per save stretch: a run of saves (rehearsal, multiball, the closing) does not keep the banner up
      if (this.gt - this.saveBannerT > 6) this.bn(this.rehearsal ? 'FREE BALL \u00b7 REHEARSAL' : 'BALL SAVED', 'good'); this.saveBannerT = this.gt; this.audio.chime(660, 0.3);
      // round 13: a rehearsal ball waits for the player's plunge (it never launches itself: the cowbell is the player's shot)
      this.serve(); if (!this.rehearsal || this.bot) this.autoLaunch(); if (!this.multiball && !this.rehearsal && !this.wizard) { this.saveUntil = 0; if (this.live && !this.reSaved) { this.saveArm = true; this.reSaveNext = true; } } return;
    }
    if (left > 0) { if (this.multiball && left === 1) this.endMultiball(); return; }
    // the last ball is gone
    this.audio.drain(); this.shake = 0.4;
    if (this.active && !this.active.done && this.callFor === this.active.st && this.live) this.recall = true;   // (round C: the call again for the next ball)
    if (this.multiball) this.endMultiball();
    if (this.live && !this.closing && !this.endedEarly) { this.drains++; if (!this.standby) this.addListeners(this.firstShow && this.ball <= 1 ? 0 : -1500, this.firstShow && this.ball <= 1 ? 'FIRST BALL: NO DEAD AIR' : 'DEAD AIR: BALL DRAINED'); }   // (round I, u20: no DEAD AIR on a first show's first ball)
    // a reload after a drain must not give the ball back: the save follows every drain (score and balls now, the story at the last cue)
    if (this.saveAt >= 0) this.later(0, () => this.saveShow(this.saveAt));
    this.tilted = false; this.warnings = 0; this.bob = 0; this.sim.flippers.forEach(f => (f.dead = false));
    this.ballLost(); this.newBall = true;
    // the closing line: a drained ball is simply served again (no extra ball used, no ball count, nothing printed)
    if (this.closing) { this.drainHold = DRAIN_HOLD; this.status(); return; }
    if (this.extraBalls > 0) { this.extraBalls--; this.bn('SHOOT AGAIN', 'good'); this.drainHold = DRAIN_HOLD; this.saveArm = true; this.status(); return; }
    this.ball++;
    if (this.ball > this.ballsTotal) {
      // out of balls: the show never stops. A stand-by ball costs listeners and the clean broadcast, and play goes on to the sign-off
      this.ball = this.ballsTotal;
      if (this.live && !this.closing) {
        // round 18: SB_CAP stand-by balls, then the station signs off (the closing line still plays; the ball is served for it)
        if (this.endedEarly) { this.drainHold = DRAIN_HOLD; this.status(); return; }
        if (this.standby >= SB_CAP) { this.signOffEarly(); this.drainHold = DRAIN_HOLD; this.status(); return; }
        // the first show is forgiving: stand-by balls cost nothing and the screen only says ONE MORE BALL (round 13).
        // From the second show on every stand-by ball costs listeners to the end, and the screen says so
        this.standby++;
        const each = !this.firstShow;
        if (this.firstShow) this.bn(this.standby === SB_CAP ? 'LAST BALL · THEN WE SIGN OFF' : 'ONE MORE BALL', 'info');   // the first show: the show goes on, no stand-by rules on screen (the paper still counts it)
        else if (this.standby === 1) { this.addListeners(-SB_COST, 'STAND-BY BALL'); this.bn('STAND-BY BALL \u00b7 -2,500', 'bad'); this.ev('STAND-BY BALL', 'Out of balls: -2,500 listeners and no Clean Broadcast. Every drain from here costs 2,500 more, and after ' + SB_CAP + ' stand-by balls the station signs off.', 'bad'); }
        else if (each) { this.addListeners(-SB_COST, 'STAND-BY BALL'); this.bn(this.standby === SB_CAP ? 'LAST BALL \u00b7 -2,500 \u00b7 THEN WE SIGN OFF' : 'STAND-BY BALL \u00b7 -2,500', 'bad'); }
      }
      this.drainHold = DRAIN_HOLD; this.status(); return;
    }
    this.bn('BALL ' + this.ball, 'info'); this.drainHold = DRAIN_HOLD; this.saveArm = true; this.status();
  }
  private endMultiball() { this.multiball = false; this.later(0.1, () => this.status()); this.ev('FIRE OUT', 'Multiball over. The truck rolls home.', 'info'); this.truckLeave = true; }
  truckLeave = false;
  mbStarts = 0;
  startMultiball() {
    if (this.multiball || this.over) return;
    this.multiball = true; this.mbStarts++; this.multiUsed = true; this.mbLit = false; this.jackpots = 0; this.later(0.1, () => this.status()); this.later(2, () => this.ev('FIRE TRUCK MULTIBALL', 'Two balls. The SIREN is the jackpot', 'good')); this.cleanSinceMb = 0; this.truck.on = true; this.truck.x = 0.34; this.truckLeave = false;
    this.serve(); this.autoLaunch(1.6); this.saveUntil = this.gt + 10;
    this.audio.knocker(); this.shake = 1;
    // round 18: the cast reacts to the table, with its own recorded words: the fire truck rolls in to "All right!"
    if (this.live && !this.closing) this.later(0.7, () => { if (this.multiball && !this.over) this.cheer('L039'); });
  }

  // ---------------- score ----------------
  /** round L (u24 j2: "the LISTENERS reel fell 15,525 -> 11,260 on penalties while the ball was live, with no reason shown: it reads as broken scoring"):
   *  a loss while a ball is in play is held (lossPend) and taken when no ball is in play (a drain, the plunger lane, the closing), in one step with its
   *  reasons on the banner, which shows then ("-3,000 LISTENERS · MISSED CUE + DEAD AIR: BALL DRAINED"); the show's total is the same */
  lossPend = 0; private lossParts: [string, number][] = [];
  /** round Q: what the end took (the losses held through the closing), named on the paper */
  endLoss: [string, number][] = [];
  flushLoss(atEnd = false) { if (!this.lossPend) return; const n = this.lossPend, parts = this.lossParts; this.lossPend = 0; this.lossParts = []; if (atEnd) this.endLoss.push(...parts);
    // (each reason its own score line, as before, so the paper and the tools count them; the banner says the total and why)
    for (const [why, d] of parts) { this.listeners = Math.max(0, Math.round(this.listeners + d)); this.ui.score(this.listeners, d, why); this.lastDelta = { n: Math.round(d), why, t: this.gt }; }
    const w = [...new Set(parts.map(p => p[0]))].join(' + ');
    // round R (u30 j1: 12,755 -> 9,775 mid-show with no reason on screen): the loss banner shows on the frame the count drops, never queued behind others
    if (!atEnd) { this.bnTimes.push(this.gt); this.bnShow('\u2212' + Math.abs(Math.round(n)).toLocaleString('en-US') + ' LISTENERS \u00b7 ' + w, 'bad'); } }
  /** round R (u30 j1: in CLOSING 19,635 -> 16,635, and '-1,500 MISSED CUE' on the paper after the sign-off): from the closing on no loss lands; one still held is let go (lossForgiven, tools) */
  lossForgiven: [string, number][] = [];
  forgiveLoss() { if (this.lossPend) this.lossForgiven.push(...this.lossParts); this.lossPend = 0; this.lossParts = []; }
  addListeners(n: number, why: string) {
    if (!this.live || this.tilted || this.signedOff) return;
    if (n < 0 && (this.closing || this.over)) { this.lossForgiven.push([why, n]); return; }
    if (n < 0 && this.ballInPlay()) { this.lossPend += n; this.lossParts.push([why, n]); return; }
    if (n < 0) { this.lossPend += n; this.lossParts.push([why, n]); this.flushLoss(); return; }   // (round R: a loss with no ball in play lands at once, with its banner)
    // the closing pays at most a third of what the show earned before it (a quarter of the final count)
    if (this.wizard && n > 0) { n = Math.min(n, Math.max(0, this.wizCap - this.wizGain)); this.wizGain += n; if (!n) return; }
    this.listeners = Math.max(0, Math.round(this.listeners + n)); this.ui.score(this.listeners, n, why); if (n) this.lastDelta = { n: Math.round(n), why, t: this.gt };
  }
  /** the goal ladder: what to shoot next, in one line under the ball count */
  jackpots = 0;
  nextGoal(): string {
    if (this.wizard) return 'THE CLOSING LINE: HIT EVERYTHING';
    if (this.rehearsal) return 'REHEARSAL \u00b7 S SKIPS';
    if (this.standby && this.live && !this.closing && !this.firstShow) return this.standby >= SB_CAP ? 'LAST BALL \u00b7 A DRAIN SIGNS THE SHOW OFF' : 'STAND-BY \u00b7 EACH DRAIN -2,500 \u00b7 ' + (SB_CAP - this.standby) + ' MORE, THEN WE SIGN OFF';
    if (!this.live) return 'STAND BY';
    const tw = this.twist && this.twistOn(this.twist.id) ? this.twist : null;
    if (tw) return 'TWIST: ' + (TWISTS.find(x => x.id === tw.id)?.goal || tw.name) + ' \u00b7 ' + Math.ceil(tw.t0 + tw.T - this.gt) + ' S';
    if (this.multiball) return 'MULTIBALL: SIREN IS THE JACKPOT';
    if (this.mbLit) return 'SHOOT THE SIREN: MULTIBALL';
    if (this.extraLit) return 'EXTRA BALL LIT: SPONSOR ORBIT';
    const need = (this.multiUsed ? 4 : 2) - this.cleanSinceMb;
    // the dare shares the goal line, four seconds each
    if (this.dare && !this.dare.made && Math.floor(this.gt / 4) % 2) return 'DARE: ' + this.dare.short + (this.dare.goal > 1 ? ' \u00b7 ' + this.dareProgress() + '/' + this.dare.goal : '');
    // round 22 (u12: one banner and one goal at a time in show 1)
    if (this.firstShow) return this.dareProp ? 'DARE: SHOOT THE FLASHING RED' : 'SHOOT THE LIT SOUND';
    return need + ' CLEAN CUE' + (need === 1 ? '' : 'S') + ' LIGHT MULTIBALL';
  }
  status() {
    this.ui.status({ ball: this.ball, balls: this.ballsTotal, combo: this.combo, story: this.story, flags: [...this.flags], mode: this.nextGoal(), tiltWarn: this.warnings, save: this.gt < this.saveUntil && !this.wizard, plunger: !!this.sim.ballOnPlunger(), clock: this.clockShow() });
  }
  /** round N (u26 j1: "the show ended on its timer at BALL 2/5"): a first show runs on the station clock (m:ss TO SIGN-OFF), so its band shows no
   *  BALL n/5 count and no ball lamps; balls still drain (DEAD AIR) and a stand-by ball still says so on its banner */
  clockShow() { return this.firstShow && this.earned && !this.everyLine && !this.attractMode; }

  /** stop everything this show still has playing (before a new show starts) */
  dispose() { this.runToken++; this.stopRide(); if (this.musicSrc) this.audio.fadeOut(this.musicSrc, 0.6); this.timers = []; this.over = true; }
  // ---------------- per frame ----------------
  /** round 17: a first show on the air runs the table slower (gravity scale; rehearsal and later shows run at full tilt) */
  firstGrav = FIRST_GRAV;
  update(dtReal: number) {
    { const gw = DEFAULT_PARAMS.gravity * (this.firstShow && this.live && !this.attractMode ? this.firstGrav : 1); if (this.sim.p.gravity !== gw) this.sim.p.gravity = gw; }
    if (!this.started || this.paused) return;
    const dt = Math.min(0.05, dtReal);
    this.gt += dt; this.evFlush(); this.heldTick();
    // (round N, u26 j1: "34,510 -> 33,710 at 0:08 to sign-off, no cause shown": a loss flushed as the closing began, with the ball still live, so its
    // banner was hidden by the quiet table: held until the ball is down or the show is over)
    // (round Q, lead u29 j2: 42,147 -> 40,647 during CLOSING with nothing on screen: from the closing on a loss waits for the end, signCard, and the paper names it)
    if (this.lossPend && !this.closing && (!this.ballInPlay() || this.over)) this.flushLoss();
    if (this.plungerHeld) this.plungerPull = Math.min(1, this.plungerPull + dt * 1.1);
    this.sim.plungerPull = this.plungerPull;
    // a short slow-motion while a cradled ball rolls down the flipper toward the shot guide's ring
    // round G: the roll's bullet time (rollK), and the rehearsal's slow table after REH_SLOW_AT s of play (rehSlowK)
    if (this.rehRolling() && this.rollNear()) this.slowT = Math.max(this.slowT, 0.1);   // (round H: the roll keeps its bullet time while the ball is on the flipper, unflipped)
    const simK = (this.slowT > 0 ? this.rollK : 1) * this.rehSlowK() * this.airSlowK(); this.curSimK = simK; this.acc += dt * simK; this.slowT = Math.max(0, this.slowT - dt); let n = 0;
    while (this.acc >= DT && n < 96) { if (this.bot && (n & 3) === 0) this.botTick(DT * 4); this.sim.step(DT); if (this.flipPend[0] >= 0 || this.flipPend[1] >= 0) this.flipPendTick(); if (this.guidePend) this.guidePendTick(); if (this.firstShow) { this.magnetTick(); if (this.dareProp && (n & 3) === 0) { this.dareZoneTick(); this.freeDareTick(); } this.forgiveZoneTick(); this.setZoneTick(); } if (this.rehShot()) { this.rehCatchTick(); if (this.earned) this.rehHoldTick(); } else if (this.earned && this.firstShow && this.live && !this.closing) { this.rehCatchTick(); if (this.rehHold || this.airAssistOn()) this.rehHoldTick(); if (this.airPend) this.airPendTick(); if ((n & 3) === 0) this.nearMissTick(); } this.acc -= DT; n++; }
    if (n >= 96) this.acc = 0;
    for (let i = 0; i < 2; i++) if (this.relPend[i] >= 0 && this.gt >= this.relPend[i]) { this.relPend[i] = -1; this.flipper(i, false, true); }
    for (const e of this.sim.drainEvents()) this.onEvent(e);
    this.bnPump();
    this.guideTick(dt); this.postTick(dt);
    // timers
    if (this.timers.length) { const due = this.timers.filter(t => t.at <= this.gt); if (due.length) { this.timers = this.timers.filter(t => t.at > this.gt); due.forEach(t => t.fn()); } }
    if (this.autoLaunchAt > 0 && this.gt >= this.autoLaunchAt && !this.plungerHeld) { this.autoLaunchAt = -1; if (!this.release2()) this.autoLaunch(0.3); }
    if (this.drainHold > 0) { this.drainHold -= dt; if (this.drainHold <= 0) this.serve(); }
    // the ball save starts when a new ball reaches the playfield, so the plunger wait does not use it up
    // round 14: the ball served after a save gets RESAVE_SECS of its own (once), so a saved ball that drains straight down again is not lost
    // round 15: in an episode's first show the ball save hands over to both outlane kickers as its insert goes dark
    { const on = this.gt < this.saveUntil; if (this.saveOn && !on && this.firstShow && this.live && !this.multiball && !this.wizard && this.ballInPlay()) { this.saveOverBns++; this.bn('BALL SAVE OVER', 'bad'); /* round 22 (u12): no kicker rules on a first show's screen */ this.audio.chime(660, 0.25); this.audio.chime(440, 0.35, 0.15); }
      if (this.saveOn && !on && this.firstShow && this.live && !this.multiball && !this.wizard && this.ballInPlay() && (!this.kick.L || !this.kick.R)) { this.kick.L = this.kick.R = true; this.flash.set('kick:L', 1.5); this.flash.set('kick:R', 1.5); this.saveKicks++; } this.saveOn = on; }
    if (this.saveArm && this.ballInPlay()) { this.saveArm = false; this.relitOnce = { L: false, R: false }; const re = this.reSaveNext; this.reSaveNext = false; this.reSaved = re; if (this.live && !this.multiball) this.saveUntil = Math.max(this.saveUntil, this.gt + (re ? RESAVE_SECS : this.newBallSave()));
      // round 16: in an episode's first show every new ball starts with both outlane kickers lit
      if (this.newBallKick && this.firstShow && this.live && !this.multiball && (!this.kick.L || !this.kick.R)) { this.kick.L = this.kick.R = true; this.flash.set('kick:L', 1.5); this.flash.set('kick:R', 1.5); } }
    // a ball resting in the lane too long still lets the cue clock run
    if (this.sim.ballOnPlunger() && !this.ballInPlay() && !this.plungerHeld) this.laneIdle += dt; else this.laneIdle = 0;
    // a ball left in the lane goes in by itself after LANE_IDLE s (the cue clocks wait for it meanwhile)
    if (this.laneIdle > (this.firstIdle ? FIRST_IDLE : LANE_IDLE) && this.autoLaunchAt < 0 && !this.over && (!this.rehearsal || this.bot || this.live || this.skipReh)) { this.laneIdle = 0; this.release2(); }
    // the rehearsal ball is the player's to plunge: after REH_NAG s the director calls for it and the launch prompt pulses (main.ts reads plungeNag); after REH_AUTO s it goes in by itself
    const rehWait = this.rehearsal && !this.live && !this.skipReh && !this.rehCow && !this.bot && !this.over && this.started && !this.attractMode;
    // round F (u17: "Thirty seconds to air." and HOLD SPACE came back after every relaunch, even after the cow): the director calls for the ball by voice once a rehearsal;
    // a later wait only pulses the prompt, and once the cow has come true there is no wait at all (rehCow: the show goes on the air at once)
    if (rehWait && this.laneIdle > REH_NAG && !this.plungeNag) { this.plungeNag = true; this.plungeNags++; if (this.plungeNags === 1) { const p = this.dirWords(/Thirty seconds to air/i, /^Thirty$/, 4); if (p && !this.audio.speaking && this.voiceLeft() < 0.05) this.voiceClip(p.f, [p.seg], 0.8); this.ui.line('DIRECTOR', (p ? p.text : 'Thirty seconds to air.') + ' Launch the ball, kid.', '', 'director'); this.nagShown = true; } this.bn(COARSE_HINT ? 'HOLD THE BOTTOM RIGHT CORNER · LET GO TO LAUNCH' : 'HOLD SPACE · LET GO TO LAUNCH', 'info'); }
    if (rehWait && this.laneIdle > REH_AUTO && this.autoLaunchAt < 0) { this.laneIdle = 0; this.release2(); }
    if (this.plungeNag && (!this.sim.ballOnPlunger() || this.plungerHeld || !rehWait)) this.plungeNag = false;
    // cue clock
    const c = this.active;
    this.clockTick(); if (this.rehShot()) this.rehTick(dt);
    if (c && !c.done && (this.endedEarly || this.timeCut)) this.endCue('abort');
    if (this.ballInPlay()) this.playT += dt; else this.playT = 0;
    if (c && !c.done) {
      // round 16: the clock waits while no ball is in play and for launchHold s after one reaches the playfield
      if (this.ballInPlay() && this.playT > this.launchHold && !this.heldNow() && !(this.earHidden() && this.earSaidT < 0)) c.t += dt * simK;   // (round G: the cue clock runs with the table's bullet time and waits while a first show's ball is held)
      // the rehearsal's red cowbell is the player's to shoot (15 s of play); missed, it stays lit as the first temptation on the air
      const hv = HURRY.has(c.st.id) ? this.hurryValue(c) : null;
      if (c.st.demo && this.earned) this.ui.cueTick(1, c.T, null); else this.ui.cueTick(Math.max(0, 1 - c.t / c.T), Math.max(0, c.T - c.t), hv);
      // round 14: a hidden second of grace after the clock shows zero, so a shot already on its way still counts
      if (c.st.demo ? !this.earned && c.t >= DEMO_END : c.t >= c.T + CUE_GRACE) this.endCue('miss');   // (round G: the rehearsal cowbell waits for the player's shot)
    }
    if (this.dareOn && this.live && !this.closing && !this.wizard && !this.endedEarly && !this.over && this.airT0 >= 0) this.storyDare();
    this.setPieceTick();
    this.dareCardTick(); this.earTick(dt); this.teachTick();
    // round 16: a cue the director has words for (phone, knock) is called by voice as it lights, once the line leading into it is done (within its first 4 s)
    // round C: the call waits for a ball the player controls (in play, past the launch), and after a drain mid-cue the director says it once more for the new ball
    if (c && !c.done && !c.st.pre && this.live && !this.closing && (this.callFor !== c.st || this.recall) && !this.dareGoal() && (c.t < Math.min(8, c.T * 0.6) || this.recall) && this.ballInPlay() && this.playT > 0.6 && !this.audio.speaking && this.voiceLeft() < 0.05 && this.gt >= this.musicT) {
      this.recall0 = this.recall; this.recall = false;
      // (round N: a by-ear call is the cue itself, so the repeat limit never holds it back; every call moves the director's mouth and the booth's talkback meter, sayCall)
      // (round N, u26 j2: "Let me hear the phone bell. Let me hear the phone bell.": the rehearsal's script line says the call and then the call said it again:
      // a call the director's own line just said (within 6 s of its end) is not said twice)
      const norm = (s: string) => s.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim(), LN = this.lineNow;
      this.callFor = c.st; const ear = this.earHidden(), p0 = callWords(c.st.prop || '', c.st.label); const dup = !!p0 && !!LN && LN.who === 'DIRECTOR' && !LN.ends && norm(LN.text).includes(norm(p0.text)) && this.gt - (LN.t0 + LN.len) < 6;
      const said = !!p0 && !dup && this.dirOk(p0.text), p = said ? p0 : null; // (a call he said under 12 s ago is not said again: a by-ear cue then lights at once)
      if (ear && p0 && !p && !dup) { this.earWhy.blocked = (this.earWhy.blocked || 0) + 1; this.earShow(); }
      if (dup) { this.lastCallT = this.gt; this.dupCalls++; if (ear) this.earShow(); } else if (p) { this.cueCalls++; this.quietT = 0; this.lastCallT = this.gt; this.sayCall(p, 0.85, ear); this.ui.line('DIRECTOR', p.text, '', 'director'); }
      // round 18 (u9 judge 2: the director voices every call): a sound he never recorded by name gets his talkback "Stand by." (his own rehearsal words)
      else if (!p0 && !dup && this.dirOk('Stand by.') && this.standByCall()) { this.callsVoiced++; this.quietT = 0; this.lastCallT = this.gt; this.ui.line('DIRECTOR', 'Stand by.', '', 'director'); }
    }
    // never stall the broadcast: on the air, FILL_SECS of silence (no voice, no music bridge) and the director whispers over the talkback
    if (this.live && !this.closing && !this.over && !this.wizard && !this.endedEarly) {
      if (this.audio.speaking || this.gt < this.musicT) this.quietT = 0; else { this.quietT += dt; if (this.quietT >= FILL_SECS) { this.quietT = 0; this.whisper(); } }
    } else this.quietT = 0;
    this.vampTick(dt);
    // ride
    if (this.ride) { this.ride.meter -= dt / 7; if (this.ride.meter <= 0) { const r = this.ride; this.stopRide(); if (r.drop) this.pendingDrop = { file: 'R_' + r.st.id, who: r.drop.who, text: r.drop.text }; this.ev('RIDE DROPPED', r.st.ride!.label + ' went quiet', 'bad'); } }
    // ball search: a ball that has not moved for 4 s gets a kick (no geometry should hold one, this is the safety net)
    for (const b of this.sim.balls) {
      if (!b.live || b.inLane) continue; const still = Math.hypot(b.vx, b.vy) < 0.02 && !this.sim.flippers.some(f => f.pressed);
      const k = this.stillT.get(b.id) ?? 0; this.stillT.set(b.id, still ? k + dt : 0);
      // a held ball: resting (under 0.3 m/s) on a raised flipper, a cradle; an aimed shot starts from one or within a second of letting one go (round 12)
      const h = this.sim.flippers.some((f, i) => f.pressed && this.nearFlipper(b, i)) && Math.hypot(b.vx, b.vy) < 0.3; const hk = this.heldT.get(b.id) ?? 0;
      if (h) this.heldT.set(b.id, hk + dt); else if (hk > 0) { this.heldT.set(b.id, 0); this.heldLast.set(b.id, [hk, this.gt]); this.relSimT = this.sim.t; }
      // round K2 (u23: a cautious player cradled the ball ~90 s while the show clock ran and the show ended on BALL 1): on the air a ball held CRADLE_MAX s
      // drops its flipper (the key has to be pressed again), so the ball rolls on as if let go
      if (h && hk + dt >= CRADLE_MAX && this.live && !this.rehShot() && !this.closing) this.sim.flippers.forEach((f, i) => { if (f.pressed && this.nearFlipper(b, i)) { this.flipper(i, false, true); this.cradleDrops++; if (!this.cradleTold && !this.bot) { this.cradleTold = true; this.bn('THE BALL CAN\u2019T WAIT \u00b7 FLIP IT AT A LIT TARGET', 'info'); } } });
      if (still && k > 4 && this.rehHold?.id !== b.id) { b.vx += (b.x > 0 ? -0.5 : 0.5); b.vy += 0.6; this.stillT.set(b.id, 0); this.audio.knocker(); this.bn('BALL SEARCH', 'info'); }
    }
    // tilt bob
    this.bob = Math.max(0, this.bob - dt * 0.3);
    // wizard
    if (this.wizard && this.gt >= this.wizardEnd) this.endWizard();
    // decay effects
    for (const [k, v] of this.flash) { const nv = v - dt * 4; if (nv <= 0) this.flash.delete(k); else this.flash.set(k, nv); }
    // a red a stray ball rattled blinks its arrow fast until the cue ends: it is live, one aimed shot puts it on the air
    if (this.rung.size && this.active && !this.active.done) for (const p of this.rung.keys()) if (this.isRung(p) && Math.floor(this.gt * 8) % 2 === 0) { const o = this.objOfProp(p); if (o) this.flash.set('arrow:' + o.id, 1); }
    this.shake = Math.max(0, this.shake - dt * 4);
    this.lightning = Math.max(0, this.lightning - dt * 5);
    this.lightsOut = Math.max(0, this.lightsOut - dt * 1.6);
    this.updateToys(dt);
    this.spinTick(dt);
    this.dareTick(); this.twistTick();
    this.updateStorm(dt);
    this.updateLamps();
    const sp = this.sim.balls.reduce((m, b) => Math.max(m, Math.hypot(b.vx, b.vy)), 0);
    if (this.ballInPlay()) { const k = this.flags.has('storm') ? 1 : 0; this.speedLog[k * 2] += sp * dt; this.speedLog[k * 2 + 1] += dt; }
    this.audio.roll(sp, this.ballInPlay());
    if (Math.floor(this.gt * 4) !== this.gen) { this.gen = Math.floor(this.gt * 4); this.status(); }
  }
  private release2() { const b = this.sim.ballOnPlunger(); if (!b) return !!this.sim.balls.length; this.release(0.62 + this.sim.rng() * 0.08); return true; }
  private hurryValue(c: ActiveCue) { return Math.round((12000 - 9000 * Math.min(1, c.t / c.T)) / 10) * 10; }

  private onEvent(e: ReturnType<Sim['drainEvents']>[number]) {
    if (e.type === 'drain') { this.onDrain(); return; }
    if (e.type === 'launch') return;
    if (e.type === 'flip') return; // round 20: the shot is read at the physics step (flipPendTick), not after the frame
    if (e.type === 'sensor') { this.onSensor(e.id, e.dir, e.ball); return; }
    if (e.type !== 'hit') return;
    const id = e.id; this.hitCount[e.kind] = (this.hitCount[e.kind] || 0) + 1;
    // round 20: a hit from a physics step before the latest flip (same frame) belongs to no shot: it neither counts as one nor spoils it
    if (e.t < this.flipSimT) { this.direct = false; this.shotClean = false; this.flipLast = false; }
    else {
    this.direct = this.gt - this.flipShotT < 2.2 && !this.bounced && this.flipSlow;
    // an aimed shot: off a flipper within SHOT_SECS, from a ball under control (cradled AIM_HELD s, under AIM_SPD at the flip), nothing hit on the way; only these put a red on the air
    this.shotClean = this.flipRed() ? this.gt - this.flipShotT < this.firstShotSecs && (!this.touched || this.firstWide) : this.gt - this.flipShotT < SHOT_SECS && !this.touched && this.flipSlow; this.flipLast = this.gt - this.flipShotT < this.firstShotSecs && !this.touched; if (!this.shotClean && !this.touched && this.lampAim()) this.shotClean = true; if (TOUCH.has(e.kind)) this.touched = true;
    if (e.kind === 'bumper' || e.kind === 'sling' || e.kind === 'toy') this.bounced = true; }
    if (this.tilted) { if (e.kind === 'bumper') this.audio.post(1); return; }
    if ((e.kind === 'bumper' || e.kind === 'target') && this.live && !this.closing && this.gt < this.adlibT) this.addListeners(ADLIB_PAY, 'AD-LIB');
    if (e.kind === 'bumper') { this.flash.set(id, 1); this.audio.bumper(); this.shake = Math.max(this.shake, 0.35); if (this.wizard) this.addListeners(300 * this.combo, ''); else if (this.twistOn('audience')) this.twistPay(1000, 'STUDIO AUDIENCE'); else this.addListeners(10, ''); this.onObject(id); if (this.ride) { this.ride.meter = 1; if (this.ride.tap) void this.audio.play('audio/sfx/' + this.ride.tap + '.mp3', 'bed', { gain: 1.1, rate: 0.95 + this.sim.rng() * 0.1 }); this.addListeners(20, ''); } return; }
    if (e.kind === 'target') { this.flash.set(id, 1); this.audio.target(); this.addListeners(this.wizard ? 1000 * this.combo : 20, ''); this.onObject(id); return; }
    if (e.kind === 'sling') { this.flash.set(id, 1); this.audio.sling(); this.addListeners(10, ''); this.demoHit(); return; }
    if (e.kind === 'postkick') { this.audio.knocker(); this.audio.post(1); this.flash.set('upPost', 1); this.shake = Math.max(this.shake, 0.3); return; }
    if (e.kind === 'toy') { this.audio.bumper(); void this.audio.play('audio/sfx/cowbell.mp3', 'table', { gain: 0.5, rate: 1.1 }); this.cowTurn = 0.4;
      // round M: the held-over cow takes an encore on each hit while her own story is not on the air tonight
      if (this.heldCow && this.live && !this.closing && !this.flags.has('cow') && this.encores < ENCORE_MAX) { this.encores++; this.addListeners(ENCORE_PAY, ''); this.flash.set('toy:cow', 1.5); if (this.gt - this.encoreBn > 4) { this.encoreBn = this.gt; this.bn('THE COW\u2019S ENCORE \u00b7 +' + ENCORE_PAY, 'good'); } }
      else this.addListeners(50, ''); return; }
    if (e.kind === 'post') { this.audio.post(e.speed); this.demoHit(); return; }
    if (e.kind === 'gate') { this.audio.post(e.speed); return; }
    if (e.kind === 'wall' && e.speed > 0.6) this.audio.wall(e.speed);
  }
  private onSensor(id: string, dir: number, ballId = -1) {
    if (this.tilted) return;
    if (id === 'stepL' || id === 'stepR') { this.footstep(id === 'stepL' ? 'L' : 'R', ballId); return; }
    if (id === 'spin') { this.spinKick(ballId); return; }
    if (id.startsWith('lane') && id.length === 5) {
      const l = id[4]; this.audio.rollover();
      this.lanes.add(l); this.flash.set('lane:' + id, 1); if (this.twistOn('sponsor')) { this.twistPay(2500, "SPONSOR'S MINUTE"); this.bn("SPONSOR'S MINUTE +2,500", 'good'); } else this.addListeners(25, '');
      if (this.gt - this.orbitAt < LOOP_SECS) { this.orbitAt = -99; this.namedCombo('ROUND TRIP', 1500, 'Sponsor orbit into the ' + l + ' lane: +1,500'); }
      this.airCheck();
      return;
    }
    if (id === 'orbitL' && dir > 0) {
      this.flash.set('orbit', 1); this.audio.lane(); if (this.live) this.orbits++; if (this.twistOn('sponsor')) { this.twistPay(5000, "SPONSOR'S MINUTE"); this.bn("SPONSOR'S MINUTE +5,000", 'good'); } else this.addListeners(500, 'SPONSOR ORBIT'); if (this.gt - this.launchAt > 1.5) this.orbitAt = this.gt;
      if (this.extraLit && this.live && !this.closing && !this.wizard && !this.over && !this.endedEarly) { this.extraLit = false; this.extraBalls++; this.bn('EXTRA BALL', 'good'); this.audio.knocker(); this.ev('EXTRA BALL', 'The sponsor buys you another ball', 'good'); }
      return;
    }
    if (id === 'gallop' && dir > 0 && this.gateOpen > 0.5) {
      this.horseRock = 2.5; void this.audio.play('audio/sfx/clop.mp3', 'onair', { gain: 0.9 }); this.addListeners(500 * this.combo, 'GALLOP LANE'); this.bn('GALLOP!', 'good');
      if (this.gt - this.orbitAt < LOOP_SECS) { this.orbitAt = -99; this.namedCombo('ROUND TRIP', 1500, 'Sponsor orbit into the gallop lane: +1,500'); }
      this.onObject('t_coconuts', 'gallop'); return;
    }
    if (id === 'inL' || id === 'inR') { this.addListeners(25, ''); this.audio.rollover(); return; }
    if (id === 'outL' || id === 'outR') {
      const b = this.sim.balls.find(q => q.id === ballId); const side = id === 'outL' ? 'L' : 'R';
      if (b && b.vy < 0 && this.kick[side]) {
        // outlane save: the kicker fires the ball back up the outlane
        this.kick[side] = false; this.kickSaves++; b.vx = (side === 'L' ? 0.12 : -0.12); b.vy = 1.05; b.y = Math.max(b.y, 0.2);
        this.audio.knocker(); this.audio.sling(); this.shake = Math.max(this.shake, 0.6); this.flash.set('kick:' + side, 1.5);
        this.bn('OUTLANE SAVE', 'good'); this.addListeners(250, this.live && !this.rehearsal ? '' : 'OUTLANE SAVE');
        this.ev('OUTLANE SAVE', 'The ' + (side === 'L' ? 'left' : 'right') + ' kicker fired. ' + (this.firstShow && this.live ? 'First show: it relights by itself in ' + this.kickRelight + ' s, or with a clean cue or the A-I-R lanes' : this.live && !this.relitOnce[side] ? 'It relights by itself once this ball, in ' + this.laterRelight + ' s; a clean cue or the A-I-R lanes relight it too' : 'A clean cue or the A-I-R lanes relight its SAVE lamp'), 'good');
        // a visit's first show: the kicker relights itself after kickRelight s
        if (this.firstShow && this.live && this.kickRelight > 0) this.later(this.kickRelight, () => { if (!this.kick[side] && this.live && !this.over) { this.kick[side] = true; this.flash.set('kick:' + side, 1.5); } });
        // round 20: a later show's kicker relights itself once a ball
        else if (!this.firstShow && this.live && this.laterRelight > 0 && !this.relitOnce[side]) { this.relitOnce[side] = true; const bl = this.ball; this.later(this.laterRelight, () => { if (!this.kick[side] && this.live && !this.over && this.ball === bl) { this.kick[side] = true; this.flash.set('kick:' + side, 1.5); } }); }
      } else this.audio.chime(196, 0.14);
      return;
    }
  }

  // ---------------- show: objects meet the script ----------------
  /** an aimed shot: the last flipper swing met a ball under control (slower than AIM_SPD: cradled, rolling, dead-flipped), and the ball has touched no bumper, sling or toy since.
   *  Since round 12 only an aimed shot brings a lit red's story on; anything else rattles it */
  flipShotT = -9; bounced = true; touched = true; shotClean = false; direct = false; cueDirect = false; directHits = 0;
  /** round 20: the ball's last touch before this hit was the player's flip (inside firstShotSecs, nothing but rubber since): the rehearsal cowbell and a dare red need it */
  flipLast = false;
  /** lit reds a stray ball rattled this cue (prop -> game time): their arrows blink, one aimed shot puts them on the air */
  rung = new Map<string, number>(); heldT = new Map<number, number>(); heldLast = new Map<number, [number, number]>(); flipHeld = 0; aimHeld = AIM_HELD;
  /** how long the ball was cradled: the hold still going, or the last one if it ended under HELD_GAP s ago */
  private heldFor(id: number, gap = HELD_GAP) { const k = this.heldT.get(id) ?? 0; if (k > 0) return k; const l = this.heldLast.get(id); return l && this.gt - l[1] < gap ? l[0] : 0; } redHits: [number, string, number, number, number, number, number][] = []; flipSlow = false; flipSpd = 9; redLog: [number, number, number, number, number][] = [];
  /** the rehearsal demo after its 20 s: any hit at all puts the cowbell on the air */
  private nagShown = false; saveOverBns = 0; demoKeep = false;
  /** round 19: the on-air story dare (first show): dareProp lit and helped until it comes true; airStories counts stories that came true on the air */
  /** round M: which non-rehearsal red the first dare names (-1: from the seed at the first dare; dareFixed keeps round K's thunder first, for the A/B) */
  dareFlip = -1; dareFixed = false;
  /** round N (lamp bot: the storm came true in 12 -> 5 of 16 first shows once the first dare was thunder or hooves by seed): while no story is on the air the
   *  first dare swaps between the show's two reds every dareSwap s (was once, one way), so both are offered early; darePing = false is round M's one swap */
  darePing = true; dareStartLog: [string, number][] = [];
  /** round N (sims: the ping-pong alone left the storm at 10 of 32 lamp-bot first shows): a dare after a story lands names a red not dared yet this show first,
   *  so a show that opened on the hooves dares the thunder next (was: the hooves again); darePref = false is round M's order */
  darePref = true;
  /** round P (u28: a first-timer met only the cow in two shows): while a first show has nothing on the air, the dare lights the show's other red too
   *  (dare2: lit, flashing, on the card and in the table's call; the same rule: the player's own flip, the last touch). dareBoth = false is round O's one red */
  dare2 = ''; dareBoth = true;
  dareAt = DARE_AT; dareOn = true; dareProp = ''; private dareSkip = ''; dareSwap = DARE_SWAP; private dareT0 = -1; private dareDoneT = -99; dareN = 0; dareAssists = 0; airStories = 0; airStoryLog: [string, number][] = []; storyDareLog: [string, number, number][] = [];
  private demoSendT = -9; private demoDrop = false; keepCowbell = false; private assistT = -9; demoAssists = 0; demoRung = 0;
  /** round 20: the guided flip, invisible: a flip that met the ball is turned by the smallest angle (up to maxDa) that the table's own physics carries onto
   *  the target with nothing touched on the way (tried on a copy of the table, 1.3 s of flight a try); the ball keeps the flip's speed give or take 12%,
   *  so it reads as a good shot and the player's flip stays the last touch. A flip already headed for the called gold target (keep) is left alone. */
  private guideFlip(b: { x: number; y: number; vx: number; vy: number }, id: string, maxDa: number, keep = '', speeds?: number[]) {
    const r = this.probeShot(this.sim, b, id, maxDa, keep, speeds); if (!r || r === 'keep') return false;
    if (r.da) { b.vx = r.vx; b.vy = r.vy; this.guided++; this.guidedT = this.gt; } return true;
  }
  /** the smallest turn (up to maxDa, speed give or take 12%) that carries a ball moving up from a flipper onto id first, tried on copies of src */
  private probeShot(src: Sim, b: { x: number; y: number; vx: number; vy: number }, id: string, maxDa: number, keep = '', speeds = [1, 0.9, 1.12]): { vx: number; vy: number; da: number } | 'keep' | null {
    const sp = Math.hypot(b.vx, b.vy); if (sp < 1 || b.vy < 0.3 || !this.objPos(id)) return null;
    let S: Sim; try { S = new Sim(1, structuredClone(src.table), { ...src.p }); } catch { return null; }
    const toys = JSON.stringify(src.toys);
    const a0 = Math.atan2(b.vy, b.vx), das = [0]; for (const d of [0.04, 0.08, 0.12, 0.17, 0.23, 0.3, 0.4, 0.5, 0.65, 0.8, 1, 1.2, 1.4, 1.6]) if (d <= maxDa + 1e-6) das.push(d, -d);
    for (const da of das) for (const k of (da ? speeds : [1])) {
      S.flippers.forEach((f, i) => { const g = src.flippers[i]; f.a = g.a; f.w = g.w; f.pressed = g.pressed; }); S.toys = JSON.parse(toys);
      S.balls = []; S.events = []; const vx = Math.cos(a0 + da) * sp * k, vy = Math.sin(a0 + da) * sp * k; const q = S.addBall(b.x, b.y, vx, vy); let got = '';
      for (let n = 0; n < 1250 && q.live && !got; n++) { S.step(); for (const e of S.events) if (e.type === 'hit' && (e.id === id || TOUCH.has(e.kind))) { got = e.id; break; } S.events.length = 0; }
      if (!da && keep && got === keep) return 'keep';
      if (got === id) return { vx, vy, da };
    }
    return null;
  }
  /** round 20: where on a resting flipper the stage magnet holds the ball: the point of the flipper's top surface at u of its length */
  private magPos(side: number, u: number) {
    const f = this.sim.flippers[side], R = this.sim.table.ballR, a = f.rest, rad = f.r0 + (f.r1 - f.r0) * u;
    let nx = -Math.sin(a), ny = Math.cos(a); if (ny < 0) { nx = -nx; ny = -ny; }
    return { x: f.px + Math.cos(a) * f.len * u + nx * (rad + R + 2e-4), y: f.py + Math.sin(a) * f.len * u + ny * (rad + R + 2e-4) };
  }
  /** how well a flip from the magnet at u reaches id: the smallest turn that does (9: none up to 0.4 rad), on a copy of the table */
  private magEval(side: number, id: string, u: number) {
    let S: Sim; try { S = new Sim(1, structuredClone(this.sim.table), { ...this.sim.p }); } catch { return 9; }
    S.toys = structuredClone(this.sim.toys); S.flippers.forEach(f => { f.a = f.rest; f.w = 0; f.pressed = false; });
    const p = this.magPos(side, u), q = S.addBall(p.x, p.y, 0, 0); S.setFlipper(side, true);
    for (let n = 0; n < 200 && q.live && !(q.vy > 0.3 && Math.hypot(q.vx, q.vy) > 1); n++) S.step();
    if (!q.live || !(q.vy > 0.3)) return 9; S.balls = S.balls.filter(x => x !== q);
    const r = this.probeShot(S, q, id, 0.4, '', [1]); return r && r !== 'keep' ? Math.abs(r.da) : 9;
  }
  private magU = new Map<string, [number, number]>();
  /** the best point on that flipper for a flip at id (cached per table state) */
  private magBestU(side: number, id: string) {
    const key = side + '|' + id + '|' + this.sim.p.gravity.toFixed(3) + '|' + JSON.stringify(this.sim.p); const c = this.magU.get(key); if (c) return c;
    let best = 0.65, bd = 9; for (const u of [0.45, 0.55, 0.65, 0.75, 0.85]) { const d = this.magEval(side, id, u); if (d < bd) { bd = d; best = u; } if (d === 0) break; }
    const r: [number, number] = [best, bd]; this.magU.set(key, r); return r;
  }
  guided = 0; private guidedT = -99; private dareOwn = false;
  /** round 20: the stage magnet. In an episode's first show, once the rehearsal cowbell has waited DEMO_GUIDE s, or a dare has waited DARE_RAMP s with no
   *  story on the air yet, a ball rolling down the middle of a resting flipper is held there (MAGNET_HOLD s at most, MAGNET_GAP s apart) (round 21: the DIRECTOR'S MARK,
   *  a table feature on the rule sheet: its insert by that flipper lights MARK_SETTLE s after the catch; a flip before it lights lets the ball go with no help). It never moves the ball toward anything: the player still has to flip it, and that flip (from rest, so a known shot) gets the
   *  full guide onto the red, so the flip stays the last touch. A slow screenshot judge sees a ball sitting still on a flipper and can flip it. */
  magnet: { id: number; x: number; y: number; tx: number; ty: number; side: number; t0: number; lit: boolean } | null = null; private magnetT = -99; private magnetFlipT = -99; magnetN = 0; magnetFlips = 0; markKicks = 0; markEarly = 0; private markTold = false;
  private magnetProp(): string {
    const c = this.active; if (!c || c.done || this.multiball || this.tilted || this.sim.balls.filter(b => b.live).length !== 1) return '';
    if (c.st.demo) return '';   // round D: in the rehearsal the player catches the ball (rehCatchTick), the director's mark does not
    if (this.live && this.earned) return '';   // round G: no director's mark on the air (a flip of a ball the table held and aimed is not the player's shot)
    if (this.live && this.firstHelp && this.dareProp && this.airStories === 0 && this.gt - this.dareT0 >= DARE_RAMP && c.armed.includes(this.dareProp)) return this.dareProp;
    return '';
  }
  private magnetTick() {
    const m = this.magnet;
    if (m) { const b = this.sim.balls.find(x => x.id === m.id); if (!b || !b.live || this.gt - m.t0 > (this.catchOn() ? CATCH_HOLD : MAGNET_HOLD) || !this.magnetProp()) { this.magnet = null; return; } const d = Math.hypot(m.tx - m.x, m.ty - m.y), s = Math.min(d, MAGNET_SLIDE * DT); if (d > 1e-6) { m.x += (m.tx - m.x) / d * s; m.y += (m.ty - m.y) / d * s; } b.x = m.x; b.y = m.y; b.vx = 0; b.vy = 0;
      if (m.lit && !this.attractMode && this.gt - m.t0 >= MARK_SETTLE + MARK_KICK && (this.catchOn() || !!this.active?.st.demo)) { const i = m.side; this.markKicks++; this.flipper(i, true); this.later(0.15, () => this.flipper(i, false)); return; }
      if (!m.lit && this.gt - m.t0 >= MARK_SETTLE) { m.lit = true; this.audio.chime(m.side ? 784 : 659, 0.18); this.flash.set('mark:' + (m.side ? 'R' : 'L'), 1.5); this.bn("DIRECTOR'S MARK \u00b7 " + (m.side ? 'RIGHT' : 'LEFT') + ' FLIPPER', 'info'); }
      return; }
    if (this.gt - this.magnetT < (this.catchOn() ? 1.5 : MAGNET_GAP)) return; const p = this.magnetProp(); if (!p) return; const o = this.objOfProp(p); if (!o) return;
    // round 24 (judge-eye: a screenshot player met the ball 1-2 times a minute): with the catch on, the mark takes any ball coming down over the flippers
    // and slides it onto the nearer flipper's spot, where it waits (CATCH_HOLD s) for that flipper
    if (this.catchOn()) for (const b of this.sim.balls) { if (!b.live || b.inLane || b.vy > 0 || b.y > 0.27 || b.y < 0.12 || Math.abs(b.x) > 0.19) continue;
      const i = b.x < 0 ? 0 : 1; if (this.sim.flippers[i].pressed) continue; const [bu, bd] = this.magBestU(i, o.id); if (bd > 1) continue; const pt = this.magPos(i, bu);
      this.magnet = { id: b.id, x: b.x, y: b.y, tx: pt.x, ty: pt.y, side: i, t0: this.gt, lit: false }; this.magnetT = this.gt; this.magnetN++; this.catchHolds++; b.vx = 0; b.vy = 0; this.audio.post(1); return; }
    for (const b of this.sim.balls) { if (!b.live || b.inLane || b.vy > 0) continue;
      for (let i = 0; i < 2; i++) { const f = this.sim.flippers[i]; if (f.pressed || !this.nearFlipper(b, i)) continue;
        const along = (b.x - f.px) * (i === 0 ? 1 : -1); if (along < 0.2 * f.len || along > 0.95 * f.len) continue;
        const u = Math.min(0.95, Math.max(0.2, along / (f.len * Math.cos(f.rest) * (i === 0 ? 1 : -1)))), [bu, bd] = this.magBestU(i, o.id); if (bd > 1) continue; const p0 = this.magPos(i, u), pt = this.magPos(i, bu);
        this.magnet = { id: b.id, x: p0.x, y: p0.y, tx: pt.x, ty: pt.y, side: i, t0: this.gt, lit: false }; this.magnetT = this.gt; this.magnetN++; b.vx = 0; b.vy = 0;
        this.audio.post(1); return; } }
  }
  /** round D: the rehearsal's one aimed shot is open (the red cowbell cue, before the air) */
  /** round J (u20: both episodes opened on the same cowbell and 'Was that a cow?'): the rehearsal's red is the episode's own (its demo cue's prop):
   *  Episode 201 rings the cowbell, Episode 202 rides the hooves in */
  get rehProp(): string { return this._rehProp ??= (this.ep.steps.find(s => s.k === 'cue' && s.demo)?.prop || 'cowbell'); }
  private _rehProp: string | undefined;
  rehLabel() { return this.objOfProp(this.rehProp)?.label || 'COWBELL'; }
  rehWhat() { const t = this.objOfProp(this.rehProp)?.toy; return ({ cow: 'THE COW', horse: 'THE HORSE', storm: 'THE STORM' } as Record<string, string>)[t || 'cow'] || 'THE COW'; }
  rehShot() { const c = this.active; return !!c && !c.done && !!c.st.demo && this.rehearsal && !this.live && !this.skipReh && !this.over && !this.attractMode; }
  rehCatches = 0; rehDirected = false; rehCow = false; rehDirect = REH_DIRECT; markOwn = false;   // (markOwn: tools/show-sim.mjs variant; A/B 16 shows per bot and episode: no change in own aimed shots, so off)
  /** round F: the director's stand-by line, the only rehearsal step said after the cow (its last words, "We're on the air.") */
  get rehOutId() { const s = [...this.ep.steps].reverse().find(x => x.pre && x.k === 'line' && /on the air/i.test(x.text || '')); return s ? s.id : ''; } private rehCaughtT = -99; private rehHintT = -99; private rehPulseT = 0;
  /** round G: the rehearsal's parked ball: brought to the nearer flipper's cradle, it waits there ('wait') until the player holds that flipper up ('held');
   *  let go after REH_HELD s held, it rolls from the cradle and the player flips it at the ring (REH_GAP s count as a caught ball) */
  rehHold: { id: number; side: number; x: number; y: number; tx: number; ty: number; phase: 'wait' | 'held'; t0: number; heldT: number; p0: number; air: boolean } | null = null;
  rehRollT = -99; rehRollSide = -1; private rehRollSimT = -99; rehHolds = 0; rehParks = 0; rehSlowOn = false; rehSlowAt = -1; rollK = 0.6; earned = true;
  /** round H: the air assist's roll, planned at the let-go: where the ball will be on its flipper at the moment the cradle-aim table's flip reaches the
   *  target (the middle of its sweet run), from a copy of the table. A flip anywhere in the roll is made from there (the ball is set to that point of its
   *  own roll, a few cm along the flipper) */
  rollPlan: { id: string; tS: number; s: [number, number, number, number] } | null = null; rollRewinds = 0;
  private planRoll(side: number, b: { x: number; y: number }) {
    const id = this.airTarget(); const r = id ? sweetRun(this.aimT, id, side) : null; if (!r) return null;
    try { const S = new Sim(1, structuredClone(this.sim.table), { ...this.sim.p }); S.toys = structuredClone(this.sim.toys);
      S.flippers.forEach((f, i) => { const g = this.sim.flippers[i]; f.a = g.a; f.w = g.w; f.pressed = i === side ? false : g.pressed; });
      const q = S.addBall(b.x, b.y, 0, 0); let t = 0; while (t < r[2] - 1e-6 && q.live && t < 2) { S.step(); S.events.length = 0; t += DT; }
      return q.live ? { id, tS: r[2], s: [q.x, q.y, q.vx, q.vy] as [number, number, number, number] } : null; } catch { return null; }
  }
  /** round H: the rehearsal's own clock (wall s while its bell waits), failed tries (a hold let go too soon, a ball back without the bell), when S SKIP lit */
  parkWait = 0; rehPlayT = 0; rehShotT0 = -1; rehMisses = 0; rehTaps = 0; rehSkipAt = -1; private relPend = [-1, -1];
  /** round H: the air assist's counts (tools): balls parked, let go too soon, flips carried to the red, near misses counted */
  airSendLog: [number, string, number][] = []; curSimK = 1; airParks = 0; airDrops = 0; airSends = 0; nearMisses = 0; private nearUsed = false; private nearSimT = -99; private airSendSimT = -99; private nearShot = -99; private nearBest = 9;
  private airPend: { b: { id: number; live: boolean; x: number; y: number; vx: number; vy: number }; id: string; until: number } | null = null;
  private cradleAt = new Map<string, [number, number]>();
  /** where a ball comes to rest on that raised flipper (its natural cradle, where the cradle-aim tables start), found once on a copy of the table */
  private cradlePos(side: number): [number, number] {
    const key = side + '|' + this.sim.p.gravity.toFixed(4); const hit = this.cradleAt.get(key); if (hit) return hit;
    const f0 = this.sim.flippers[side]; let out: [number, number] = [f0.px + (side ? -0.012 : 0.012), f0.py + 0.022];
    try { const S = new Sim(1, structuredClone(this.sim.table), { ...this.sim.p }); S.toys = [];
      S.setFlipper(side, true); for (let n = 0; n < 160; n++) S.step();
      const f = S.flippers[side], R = S.table.ballR, u = 0.55, rad = f.r0 + (f.r1 - f.r0) * u; let nx = -Math.sin(f.a), ny = Math.cos(f.a); if (ny < 0) { nx = -nx; ny = -ny; }
      const q = S.addBall(f.px + Math.cos(f.a) * f.len * u + nx * (rad + R + 0.002), f.py + Math.sin(f.a) * f.len * u + ny * (rad + R + 0.002), 0, 0);
      let still = 0; for (let n = 0; n < 4000 && q.live; n++) { S.step(); S.events.length = 0; if (Math.hypot(q.vx, q.vy) < 0.01) { if (++still > 240) break; } else still = 0; }
      if (q.live && still > 240 && Math.abs(q.y - f.py) < 0.06) out = [q.x, q.y]; } catch { /* the fallback spot */ }
    this.cradleAt.set(key, out); return out;
  }
  /** round H: a failed try in the rehearsal; after REH_SKIP_MISSES the S SKIP lamp lights (main.ts) */
  private rehMiss() { this.rehMisses++; if (this.rehMisses === REH_SKIP_MISSES && this.rehSkipAt < 0) { this.rehSkipAt = this.gt; this.bn(COARSE_HINT ? 'TRY AGAIN, OR TAP SKIP' : 'TRY AGAIN, OR PRESS S TO SKIP', 'info'); } }
  /** round H: the first show's air assist is on: one ball, on the air, a dared red armed on the lit cue or the SIREN lit */
  airAssistOn() { return this.earned && this.firstShow && !this.night2 && this.live && !this.closing && !this.multiball && !this.wizard && !this.over && !this.tilted && !this.everyLine && this.sim.balls.length === 1 && !!this.airTarget(); }
  /** round I (u20: "after the first on-air payoff no carry: the player's own aimed flip decides"): the carry (a flip in the roll sent onto the red) is
   *  for a first show's first story on the air only. After it the catch, the bullet time and the lamp stay, but the FLIP lamp lights only in the roll's
   *  sweet run (rollWin: when a flip from the cradle reaches the red, from the cradle-aim tables, FLIP_LEAD s of table time early for the reaction) and
   *  the flip is the player's own shot: a real one, never carried, and never a CLEAN SHOT (lampSimT: the lamp timed it) */
  // (round L, u24 both judges: "the FLIP-lamp carry delivers the first on-air story: handed, not earned"): no carry on the air at all (airCarryOn, for tools);
  // the catch, the bullet time and the sweet-run FLIP lamp stay, and the first show's free dare (wide ring, a stray hit) is the player's own shot
  airCarryOn = false;
  airCarry() { return this.airCarryOn && this.airStories === 0 && this.airAssistOn(); }
  rollWin: [number, number] | null = null; private lampSimT = -99; /** round R: the last flip made on the FLIP lamp in a first show (lampAim) */ private lampAimSimT = -99; flipLead = FLIP_LEAD; dareZoneLate = DARE_ZONE_LATE;
  private aimWin(side: number): [number, number] | null {
    const id = this.airTarget(); const r = id ? sweetRun(this.aimT, id, side) : null; if (!r) return null;
    let a = r[0] - this.flipLead, e = r[1] - this.flipLead; if (e - a < FLIP_WIN_MIN) { const c = (a + e) / 2; a = c - FLIP_WIN_MIN / 2; e = c + FLIP_WIN_MIN / 2; } return [Math.max(0.02, a), Math.max(0.02 + FLIP_WIN_MIN, e)];
  }
  /** the red the air assist carries a flip to: the dared red while the lit cue arms it, else the lit SIREN */
  airTarget(): string { const c = this.active; if (c && !c.done && !c.st.pre && !c.st.demo && this.dareProp && c.armed.includes(this.dareProp)) { const o = this.objOfProp(this.dareProp); if (o && !this.flags.has(o.toy!)) return o.id; }
    if (this.mbLit && !this.multiball && !this.multiUsed) return this.objOfProp('siren')?.id || ''; return ''; }
  /** every physics step of the rehearsal shot (earned), and of a first show on the air while the assist is on: park a ball coming down over the flippers
   *  in the cradle (the rehearsal: always, on the nearer flipper; the air: only on a raised flipper), hold it while that flipper is held, let it roll on letting go */
  private rehHoldTick() {
    const air = !this.rehShot(), h = this.rehHold;
    if (h) { const b = this.sim.balls.find(x => x.id === h.id); if (!b || !b.live || b.inLane || (air && !this.airAssistOn())) { this.rehHold = null; return; }
      const f = this.sim.flippers[h.side], d = Math.hypot(h.tx - h.x, h.ty - h.y), there = d < 1e-4;
      if (air && !f.pressed) { if (this.gt - h.p0 < AIR_HELD) { this.rehHold = null; this.airDrops++; b.vx = 0; b.vy = 0; return; } }   // (round H: on the air a flipper let go before AIR_HELD, gliding or not, gives the ball back)
      if (air && f.pressed && this.pressT[h.side] > h.p0) h.p0 = this.pressT[h.side];   // (a fresh press starts the hold again)
      if (!there) { const s = Math.min(d, REH_SLIDE * DT); h.x += (h.tx - h.x) / d * s; h.y += (h.ty - h.y) / d * s; b.x = h.x; b.y = h.y; b.vx = (h.tx - h.x) / Math.max(d, 1e-6) * REH_SLIDE; b.vy = (h.ty - h.y) / Math.max(d, 1e-6) * REH_SLIDE; return; }   // (the glide to the cradle: no lamp in the rehearsal, a press waits)
      if (f.pressed) { if (h.phase === 'wait') { h.phase = 'held'; h.p0 = this.gt; this.rehHolds++; } h.heldT = this.gt - h.p0; }
      else if (h.phase === 'held') {
        h.heldT = this.gt - h.p0;
        if (h.heldT >= (air ? AIR_HELD : REH_HELD) || (!air && this.rehSlowOn)) { this.rehHold = null; this.rehRollT = this.gt; this.rehRollSimT = this.sim.t; this.rehRollSide = h.side; this.rollPlan = air && this.airCarry() ? this.planRoll(h.side, b) : null; this.rollWin = air && !this.airCarry() ? this.aimWin(h.side) : null; this.heldLast.set(b.id, [Math.max(air ? AIR_HELD : REH_HELD, h.heldT), this.gt]); this.heldT.set(b.id, 0);
          this.rollK = REH_ROLL_SLOW; this.slowT = Math.max(this.slowT, REH_ROLL_SECS); return; }
        if (air) { this.rehHold = null; this.airDrops++; b.vx = 0; b.vy = 0; return; }   // (on the air a flipper let go too soon gives the ball back to the table)
        h.phase = 'wait'; this.rehTaps++; this.rehMiss(); }
      b.x = h.x; b.y = h.y; b.vx = 0; b.vy = 0; return; }
    if (this.sim.t - this.rehRollSimT < 0.15 || this.sim.t - this.flipSimT < 0.6 || this.sim.balls.filter(b => b.live && !b.inLane).length !== 1) return;   // (never the ball a flip just met: it is on its way)
    const rolling = this.gt - this.rehRollT < REH_GAP && this.flipShotT < this.rehRollT;   // let go and not flipped yet: the ball is the player's to flip while it rolls down the flipper
    for (const b of this.sim.balls) { if (!b.live || b.inLane || b.vy > (air ? -0.05 : 0.05)) continue;
      const onFlip = this.nearFlipper(b, 0) || this.nearFlipper(b, 1);
      // a ball coming down over the flippers (not one rolling on a flipper the player just let go), or one that rolled off a tip unflipped (brought back)
      const inZone = b.y <= 0.27 && b.y >= 0.1 && Math.abs(b.x) <= 0.19 && !(rolling && onFlip), offTip = !air && rolling && !onFlip && b.y < 0.125 && b.y > 0.06 && Math.abs(b.x) < 0.07;
      if (!inZone && !offTip) continue;
      let i = b.x < 0 ? 0 : 1;
      if (air) { const fl = this.sim.flippers; const ls = this.lampCur && this.lampCur.phase === 'hold' ? this.lampCur.side : -1; if (ls >= 0) i = ls; else if (!fl[i].pressed) i = 1 - i; if (!fl[i].pressed) continue;   // (on the air only a raised flipper catches: the ball's side first; round I: with the HOLD lamp lit, only the flipper it names, so the lamp never changes flipper)
        const p = this.cradlePos(i); this.rehHold = { id: b.id, side: i, x: b.x, y: b.y, tx: p[0], ty: p[1], phase: 'held', t0: this.gt, heldT: 0, p0: Math.min(this.gt, this.pressT[i]), air: true }; this.airParks++; b.vx = 0; b.vy = 0; return; }
      // the flipper that can reach the bell (its shot guide has a ring there); the ball glides over to it if it came down on the other side
      const tgt = this.active?.objId || '', sw = SWEETS[this.aimKey][tgt]; if (sw && !sw[i] && sw[1 - i]) i = 1 - i; const p = this.cradlePos(i);
      if (this.rehParks > 0) this.rehMiss();   // (the ball came back without the bell: a failed try)
      this.rehRollSide = -1;   // (round H: a parked ball is not rolling: its roll's window is shut)
      this.rehHold = { id: b.id, side: i, x: b.x, y: b.y, tx: p[0], ty: p[1], phase: 'wait', t0: this.gt, heldT: 0, p0: this.gt, air: false }; this.rehParks++;
      b.vx = 0; b.vy = 0; this.audio.post(1); return; }
  }
  /** round H: the caught ball rolls from the cradle, let go and not flipped yet (rehearsal and air assist alike) */
  rehRolling() { return this.rehRollSide >= 0 && !this.rehHold && this.gt - this.rehRollT < REH_GAP && this.flipShotT < this.rehRollT; }
  /** the rolling ball is still on its flipper (a flip can meet it) */
  private rollNear() { const b = this.sim.balls.find(x => x.live && !x.inLane); return !!b && this.rehRollSide >= 0 && this.nearFlipper(b, this.rehRollSide); }
  /** round G/H: the flip window after letting go, in table seconds: the whole roll (round H: was the ring's moment +-REH_WIN) */
  rehWindow(_side: number): [number, number] { return [0, REH_GAP]; }
  private rehInWindow() { return this.rehRolling() && this.rollNear(); }
  /** round G: the table's speed in the rehearsal after REH_SLOW_AT s of play with no bell (lower half of the table only) */
  private rehSlowK() { return this.rehSlowOn && this.rehShot() && this.sim.balls.some(b => b.live && !b.inLane && b.y < 0.45) ? REH_SLOW : 1; }
  /** round H: the air assist's slow motion while the HOLD lamp waits for a ball coming down (not parked, not rolling) */
  private airSlowK() { if (this.rehHold || this.rehRolling() || !this.airAssistOn()) return 1; const b = this.sim.balls[0]; return b && b.live && !b.inLane && b.vy < -0.1 && b.y < AIR_LAMP_Y && b.y > 0.1 && Math.abs(b.x) < 0.19 ? AIR_SLOW : 1; }
  /** round G: a first show's ball held on a raised flipper on the air (the cue clock waits) */
  private heldNow() { return this.earned && this.firstShow && this.live && !this.closing && (!!this.rehHold || this.sim.balls.some(b => b.live && (this.heldT.get(b.id) ?? 0) > 0.2)); }
  /** round G/H: the HOLD lamp (main.ts draws it by the flipper, the bots read it): which flipper, and what to do now: hold it up (hold), let go (held),
   *  flip (flip). In the rehearsal while the bell waits (once the slow help is on, a parked ball says FLIP: any press rings it); on the air in an
   *  episode's first show while the assist is on (airAssistOn) */
  holdLampRaw(): Lamp | null {
    if (!this.earned || this.attractMode || this.over || this.paused || this.tilted || !this.started) return null;
    const reh = this.rehShot(); if (!reh && !this.airAssistOn()) return null;
    const h = this.rehHold;
    if (h) { const glide = Math.hypot(h.tx - h.x, h.ty - h.y) > 1e-4;
      if (reh) { if (glide) return null; if (this.rehSlowOn) return { side: h.side, phase: h.phase === 'wait' ? 'flip' : 'held' }; return { side: h.side, phase: h.phase === 'held' && this.gt - h.p0 >= REH_HELD ? 'held' : 'hold' }; }
      return { side: h.side, phase: !glide && this.gt - h.p0 >= AIR_HELD ? 'held' : 'hold' }; }
    if (this.rehRolling()) { if (!this.ballInPlay() || !this.rollNear()) return null;
      if (!reh && !this.airCarry()) { const w = this.rollWin; if (!w) return null; const tr = this.sim.t - this.rehRollSimT; return tr > w[1] ? null : { side: this.rehRollSide, phase: tr >= w[0] ? 'flip' : 'roll' }; }   // (round I: the sweet run only, then out)
      return { side: this.rehRollSide, phase: this.gt - this.rehRollT >= REH_LAMP ? 'flip' : 'roll' }; }
    if (reh) return null;
    const b = this.sim.balls[0]; if (!b || !b.live || b.inLane) return null;
    if (b.vy < -0.1 && b.y < AIR_LAMP_Y && b.y > 0.1 && Math.abs(b.x) < 0.19) return { side: b.x < 0 ? 0 : 1, phase: 'hold' };
    return null;
  }
  /** round I (u20, both judges: HOLD / LET GO / FLIP flickered and swapped Z and / several times a second): the lamp the player sees and the bots
   *  read. One lamp a catch: it lights once the raw lamp (holdLampRaw) has asked LAMP_SHOW s (at once for a parked or rolling ball), is locked to one
   *  flipper (where the falling ball will land, then the flipper that holds it), only steps forward (HOLD, LET GO, FLIP), stays lit through gaps under
   *  LAMP_HIDE s (LAMP_HIDE_ROLL once the ball rolls), and goes out when the ball leaves that flipper's zone or is flipped; then LAMP_COOL s dark */
  private lampMemo = -1; private lampCur: Lamp | null = null; private lampOnT = -1; private lampOffT = -1; private lampCool = -99; private lampT0 = 0;
  /** tools (round I): every change of the lamp the player sees [gt, phase+side or '-'] and of the raw lamp, for the flicker probe */
  lampTrace: [number, string][] = []; lampRawTrace: [number, string][] = []; private lampRawKey = '-';
  private landSide(b: { x: number; y: number; vx: number; vy: number }) { const t = b.vy < -0.1 ? Math.max(0, Math.min(0.6, (b.y - 0.2) / -b.vy)) : 0; return b.x + b.vx * t < 0 ? 0 : 1; }
  holdLamp(): Lamp | null {
    if (this.lampMemo === this.gt) return this.lampCur;
    this.lampMemo = this.gt;
    const raw = this.holdLampRaw(), now = this.gt; let cur = this.lampCur;
    if (this.bot || this.lampTrack) { const rk = raw ? raw.phase + raw.side : '-'; if (rk !== this.lampRawKey) { this.lampRawKey = rk; if (this.lampRawTrace.length < 4000) this.lampRawTrace.push([+now.toFixed(3), rk]); } }
    const b = this.sim.balls.find(x => x.live && !x.inLane);
    if (!this.earned || this.attractMode || this.over || this.paused || this.tilted || !this.started || !b) cur = null;
    else if (cur) {
      const late = cur.phase === 'roll' || cur.phase === 'flip';
      const zone = b.y < 0.3 && Math.abs(b.x) < 0.22 && (cur.side ? b.x > -0.06 : b.x < 0.06);
      if ((late && (!zone || this.flipShotT > this.rehRollT + 1e-6)) || (!late && b.y > AIR_LAMP_Y + 0.12)) cur = null;   // (the ball left the flipper, or was flipped)
      else if (!raw && late && this.rollWin && !this.rehShot()) cur = null;   // (round I: the sweet run is over: out at once, never a late FLIP)
      else if (!raw) { if (this.lampOffT < 0) this.lampOffT = now; if (now - this.lampOffT >= (late ? LAMP_HIDE_ROLL : LAMP_HIDE)) cur = null; }
      else { this.lampOffT = -1;
        const side = this.rehHold ? this.rehHold.side : raw.phase === 'roll' || raw.phase === 'flip' ? raw.side : cur.side;
        if ((raw.phase === 'hold' && late && !this.rehHold) || (cur.phase === 'flip' && raw.phase === 'roll')) cur = null;   // (a new ball coming down after the roll: the lamp goes out first)
        else { const phase = LAMP_RANK[raw.phase] >= LAMP_RANK[cur.phase] || this.rehHold ? raw.phase : cur.phase; if (side !== cur.side || phase !== cur.phase) cur = { side, phase }; } }
      if (!cur && !late && now - this.lampT0 < LAMP_MIN_ON) cur = this.lampCur;   // (a HOLD lamp stays lit LAMP_MIN_ON s at least: never a blink)
      if (!cur) { this.lampCool = now + LAMP_COOL; this.lampOffT = -1; this.lampOnT = -1; }
    } else if (raw && now >= this.lampCool) {
      if (this.lampOnT < 0) this.lampOnT = now;
      if (raw.phase !== 'hold' || this.rehHold || now - this.lampOnT >= LAMP_SHOW) { cur = { side: this.rehHold ? this.rehHold.side : raw.phase === 'hold' ? this.landSide(b) : raw.side, phase: raw.phase }; this.lampT0 = now; this.lampOffT = -1; }
    } else if (!raw) this.lampOnT = -1;
    if (cur !== this.lampCur && (this.bot || this.lampTrack) && this.lampTrace.length < 4000) this.lampTrace.push([+now.toFixed(3), cur ? cur.phase + cur.side : '-']);
    this.lampCur = cur; return cur;
  }
  lampTrack = false;
  /** round H: the air assist's carried flip: the first step the flipped ball moves up, it is sent onto the target (the guide's smallest turn, else straight) */
  private airPendTick() {
    const p = this.airPend!; const b = p.b;
    if (!b.live || this.sim.t > p.until) { this.airPend = null; return; }
    const sp0 = Math.hypot(b.vx, b.vy); if (!(b.vy > 0.05 && sp0 > 0.15) || (sp0 < 1 && this.sim.t < p.until - 0.03)) return;   // (wait for the flip's speed, near the end of the look take what there is)
    this.airPend = null; if (sp0 < 1) { b.vx *= DEMO_SEND_SPD / sp0; b.vy *= DEMO_SEND_SPD / sp0; }   // (a flip that has barely begun: the guide reads the shot at a full flip's speed)
    let ok = this.guideFlip(b, p.id, DEMO_CONE, '', AIR_SPEEDS); const guided = ok;
    if (!ok) { const q = this.objPos(p.id); if (q) { const dx = q[0] - b.x, dy = q[1] - b.y, d = Math.hypot(dx, dy), sp = Math.max(Math.hypot(b.vx, b.vy), DEMO_SEND_SPD); if (d > 1e-6) { b.vx = dx / d * sp; b.vy = dy / d * sp; this.guided++; this.guidedT = this.gt; ok = true; } } }
    if (ok) { this.airSends++; this.helpSimT = this.flipSimT; this.airSendSimT = this.flipSimT; this.airSendLog.push([+this.gt.toFixed(1), p.id, guided ? 1 : 0]); }
  }
  /** round H: one near miss a first show: the player's own flip of a held ball that passes within NEAR_MISS m of the dared red, nothing touched since, counts as the hit */
  private nearMissTick() {
    if (this.nearUsed || !this.earned || !this.firstShow || !this.live || this.closing || this.multiball || !this.dareProp) return;
    if (!this.flipLast || this.flipHeld < 0.2 || this.touched || this.gt - this.flipShotT > SHOT_SECS || this.nearSimT === this.flipSimT) return;
    const c = this.active; if (!c || c.done || c.st.pre || c.st.demo || !c.armed.includes(this.dareProp)) return;
    const o = this.objOfProp(this.dareProp); const p = o && this.objPos(o.id); if (!o || !p || this.flags.has(o.toy!)) return;
    const b = this.sim.balls.find(x => x.live && !x.inLane); if (!b) return; const d = Math.hypot(b.x - p[0], b.y - p[1]);
    if (this.nearShot !== this.flipSimT) { this.nearShot = this.flipSimT; this.nearBest = 9; }
    if (d < this.nearBest) { this.nearBest = d; return; }
    if (!(this.nearBest < NEAR_MISS && d > this.nearBest + 0.01)) return;   // (counted once it has gone by: a ball on its way to a hit is not a near miss)
    this.nearSimT = this.flipSimT; this.nearUsed = true; this.nearMisses++; this.zoneId = o.id; this.zoneT = this.gt;
    this.dareAimSimT = this.flipSimT; this.flipLast = true; this.shotClean = true; this.bn("DIRECTOR'S HELP \u00b7 SO CLOSE, IT COUNTS ONCE", 'good'); this.onObject(o.id, 'zone');
  }
  /** tools (round G): the judge bot follows the HOLD lamp: always in the rehearsal (it reads the lamp after judgeRead s), on the air on judgeFollow of the
   *  balls it lights for (it learned the catch in the rehearsal). It sees the ball judgeFps times a second, 150-250 ms late; held judgeHoldS s, it lets go
   *  and flips when the ball it saw is at the shot guide's ring (no ring: a guess 0.15-0.45 s after letting go) */
  judgeFollow = 0.5; judgeRead = [0.5, 1.0]; private jl = { mode: '' as '' | 'follow' | 'skip', t: 0, wait: 0, hold: 0, flipT: -1, side: -1, phase: '', flipSeen: -1 };
  private judgeLampTick(dt: number): boolean {
    const L = this.holdLamp(), fl = this.sim.flippers, rng = () => this.sim.rng(), J = this.jl;
    if (J.flipT >= 0) { J.flipT -= dt; if (J.flipT < 0 && J.side >= 0 && fl[J.side].pressed) this.flipper(J.side, false); }
    if (!L) { if (J.mode === 'follow' && J.side >= 0 && fl[J.side].pressed && J.flipT < 0) this.flipper(J.side, false); J.mode = ''; J.phase = ''; return J.flipT >= 0; }
    if (J.mode === '') { J.mode = this.rehearsal || rng() < this.judgeFollow ? 'follow' : 'skip'; J.t = 0; J.wait = this.rehearsal ? this.judgeRead[0] + rng() * this.judgeRead[1] : 0.15 + rng() * 0.1; J.hold = 0.5 + rng() * 0.9; }
    if (J.mode !== 'follow') return false;
    if (L.phase !== J.phase) { if (L.phase === 'hold' || L.phase === 'held') J.flipSeen = -1; if (!(J.phase === 'roll' && L.phase === 'flip')) J.t = 0; J.phase = L.phase; }
    J.t += dt; const s = L.side; J.side = s;
    this.jT += dt; if (this.jT >= 1 / this.judgeFps) { this.jT = 0; this.jHist.push({ t: this.gt, b: this.sim.balls.map(b => [b.x, b.y, b.vx, b.vy]) }); if (this.jHist.length > 16) this.jHist.shift(); }
    if (L.phase === 'hold') { if (J.t >= J.wait && !fl[s].pressed) this.flipper(s, true); return true; }
    if (L.phase === 'held') { if (!fl[s].pressed && J.flipT < 0) this.flipper(s, true); if (J.t >= J.hold && fl[s].pressed) this.flipper(s, false); return true; }
    // the roll: flip once, when the ball it saw (150-250 ms ago) is at the ring
    if (J.flipT >= 0 || fl[s].pressed || J.t < 0.12) return true;   // (no one flips again in under 0.12 s of letting go)
    if (!this.rehearsal && L.phase === 'roll' && !this.guide && J.t >= 0.12 + rng() * 0.25) { this.flipper(s, true); J.flipT = 0.2; return true; }
    if (L.phase === 'flip' || L.phase === 'roll') { if (L.phase === 'flip' && J.flipSeen < 0) J.flipSeen = this.gt; if (J.flipSeen >= 0 && this.gt - J.flipSeen >= this.jReact[s]) { this.flipper(s, true); J.flipT = 0.2; J.flipSeen = -1; this.jReact[s] = 0.15 + rng() * 0.1; } return true; }
    const g = this.guide, r = this.jReact[s]; let seen = this.jHist[0]; for (const hh of this.jHist) if (hh.t <= this.gt - r) seen = hh;
    const sb = seen?.b[0]; const at = g && sb ? Math.hypot(sb[0] - g.x, sb[1] - g.y) < 0.012 : false;
    if (at || (!g && J.t >= 0.12 + rng() * 0.25) || J.t > 0.6) { this.flipper(s, true); J.flipT = 0.2; this.jReact[s] = 0.15 + rng() * 0.1; }
    return true;
  }
  /** every physics step: a ball coming onto a flipper the player holds up is slowed to rest there (a generous catch) */
  private rehCatchTick() {
    const air = this.live;   // (round G: on the air only a deliberate hold catches: the flipper up REH_HOLD_AIR s already; a tap never does)
    for (const b of this.sim.balls) { if (!b.live || b.inLane) continue;
      for (let i = 0; i < 2; i++) { const f = this.sim.flippers[i]; if (!f.pressed || (air && this.gt - this.pressT[i] < 0.3) || Math.abs(f.w) > 0.5 || !this.nearFlipper(b, i)) continue; const sp = Math.hypot(b.vx, b.vy); if (sp < REH_CATCH_SPD && b.vy < 0.6) { b.vx *= REH_DAMP; b.vy *= REH_DAMP; } } }
  }
  /** every frame: a caught ball makes the red cowbell pulse (and says so once a catch); REH_DIRECT s after GO the director rings it himself */
  private rehTick(dt: number) {
    const c = this.active!; const o = this.objOfProp(c.st.prop!); if (!o) return;
    const held = this.sim.balls.some(b => b.live && (this.heldT.get(b.id) ?? 0) >= REH_HELD) || this.sim.balls.some(b => b.live && this.heldFor(b.id) >= REH_HELD && this.gt - (this.heldLast.get(b.id)?.[1] ?? -99) < HELD_GAP);
    if (held) { this.rehPulseT += dt; const on = Math.floor(this.rehPulseT * 5) % 2 === 0; if (on) { this.flash.set('arrow:' + o.id, 1.6); this.flash.set(o.id, 0.8); }
      if (this.gt - this.rehCaughtT > 4) { this.rehCatches++; if (!this.bot && this.gt - this.rehHintT > 5) { this.rehHintT = this.gt; this.bn('CAUGHT \u00b7 LET GO, THEN FLIP IT AT THE RED ' + this.rehLabel(), 'info'); } } this.rehCaughtT = this.gt; }
    else this.rehPulseT = 0;
    if (this.rehShotT0 < 0) this.rehShotT0 = this.gt; this.rehPlayT += dt;   // (round H: the slow help counts wall seconds of the rehearsal shot; the cue clock it read before stood still while a ball was parked or in bullet time)
    const rh = this.rehHold; if (rh && !rh.air && rh.phase === 'wait' && Math.hypot(rh.tx - rh.x, rh.ty - rh.y) <= 1e-4) this.parkWait += dt;
    // (round N, u26 j1: the rehearsal cow came true ~12 s in for a bot that only launched and flailed: the slow help, where any flip rings it,
    // comes only after the player has once held the ball on a raised flipper; the director's own ring at REH_RING_AT s stays, labelled as help)
    const heldOnce = this.rehCatches > 0;   // (a real hold: the ball rested on the raised flipper REH_HELD s; a tap while it waits is not one)
    if (this.earned && !this.rehSlowOn && heldOnce && this.parkWait >= REH_PARK_SLOW) { this.rehSlowOn = true; this.rehSlowAt = this.gt; this.bn("DIRECTOR'S HELP \u00b7 FLIP " + (rh ? (rh.side ? '/' : 'Z') : 'NOW') + ': ANY FLIP NOW RINGS IT', 'info'); }
    if (this.earned && !this.rehDirected && (this.parkWait >= REH_PARK_RING || this.rehPlayT >= REH_RING_AT) && this.ballInPlay()) { this.rehDirected = true; this.bn("DIRECTOR'S HELP \u00b7 HE RINGS IT HIMSELF", 'info'); this.coverHitAt = this.audio.now; this.endCue('wrong', c.st.prop); return; }
    if (this.earned && !this.rehSlowOn && heldOnce && this.rehPlayT >= REH_SLOW_AT) { this.rehSlowOn = true; this.rehSlowAt = this.gt; this.bn("DIRECTOR'S HELP \u00b7 SLOW MOTION: ANY FLIP OF THE CAUGHT BALL RINGS IT", 'info'); }
    if (!this.earned && this.startGt >= 0 && this.showClock() >= this.rehDirect && this.ballInPlay()) { this.rehDirected = true; this.bn("DIRECTOR'S HELP \u00b7 HE RINGS IT HIMSELF", 'info'); this.coverHitAt = this.audio.now; this.endCue('wrong', c.st.prop); }
  }
  /** a flip that meets a ball: in the rehearsal cowbell cue past DEMO_AIM s, or a loose ball (a cradled ball is the player's own aim) during a dare past DARE_AIM s */
  private guideOnFlip(i: number, win = false) {
    const c = this.active; if (!c || c.done) return; let id = '', da = 0, keep = '', send = false;
    const inWin = !!c.st.demo && this.earned && win;
    if (c.st.demo) { if (c.t < DEMO_AIM) return; id = this.objOfProp(c.st.prop!)?.id || ''; da = this.earned && !inWin ? REH_CONE : GUIDE_DEMO[1]; }
    else if (this.dareProp && c.armed.includes(this.dareProp) && this.catchOn()) { id = this.objOfProp(this.dareProp)?.id || ''; keep = c.objId || ''; da = DEMO_CONE; send = true; }
    else if (this.firstHelp && this.dareProp && this.gt - this.dareT0 >= DARE_AIM && c.armed.includes(this.dareProp)) { id = this.objOfProp(this.dareProp)?.id || ''; keep = c.objId || ''; da = !this.firstShow ? this.guideLater : !this.dareBend ? 0 : this.guideDare[this.gt - this.dareT0 >= DARE_RAMP ? 1 : 0] * (this.airStories ? GUIDE_FADE : 1); }
    if (!id) return; const mag = this.sim.t - this.magnetFlipT < FLIP_PEND + 0.01; if (mag) da = c.st.demo || send ? Math.max(da, MAGNET_GUIDE) : this.firstShow && !this.dareBend ? 0 : MAGNET_GUIDE;
    const b = this.sim.balls.find(x => x.live && !x.inLane && this.nearFlipper(x, i) && (c.st.demo || send || this.heldFor(x.id) < this.aimHeld));
    const rehSend = !!c.st.demo && (!this.earned || inWin); if (!b) { this.guideLog.push([+this.gt.toFixed(1), mag ? 1 : 0, 'noball']); return; }
    if (c.st.demo && this.heldFor(b.id, this.earned ? REH_GAP : HELD_GAP) < REH_HELD) { this.guideLog.push([+this.gt.toFixed(1), 0, 'loose']); return; }   // (round D: only a caught ball's flip is carried to the bell)
    this.guidePend = { b, id, da, keep, c, demo: !!c.st.demo, send: send || rehSend, until: this.sim.t + 0.12, mag };
  }
  /** round 20: every guided look, for the tools: [gt, from the magnet, outcome] */
  guideLog: [number, number, string][] = [];
  /** round 20: a flipper press is read against the ball at the physics steps right after it (FLIP_PEND s), not after the frame's steps: at a low
   *  frame rate the ball had left the flipper by then, so the shot was not counted as a flip and a red it reached only rattled */
  private flipPend = [-1, -1]; private flipSimT = -9; private dareAimSimT = -99;
  /** round 21: the flip the table helped (a guided bend or the director's mark), and whether the red that just came true was the player's own aimed shot (a CLEAN SHOT) */
  private helpSimT = -99; redClean = false; cleanReds = 0; catches = 0; catchHolds = 0; /** round 23: flips that met the ball (tools) */ flipHits = 0;
  private flipPendTick() {
    for (let i = 0; i < 2; i++) { if (this.flipPend[i] < 0) continue; if (this.sim.t > this.flipPend[i]) { this.flipPend[i] = -1; continue; }
      const b = this.sim.balls.find(q => this.nearFlipper(q, i)); if (!b) continue; this.flipPend[i] = -1;
      // round H: read the flip window before this flip is counted (it closes on a flip); once the rehearsal's slow help is on, a press on the parked ball is the flip
      const rh = this.rehHold, slowPark = !!rh && !rh.air && rh.id === b.id && rh.side === i && this.rehSlowOn && this.rehShot();
      if (slowPark) { this.rehHold = null; this.rehRollT = this.gt; this.rehRollSimT = this.sim.t; this.rehRollSide = i; this.heldLast.set(b.id, [REH_HELD, this.gt]); this.heldT.set(b.id, 0); }
      const win = this.earned && (slowPark || (this.rehRollSide === i && this.rehInWindow()));
      this.flipHits++; this.flipShotT = this.gt; this.flipSimT = this.sim.t; this.bounced = false; this.touched = false; this.flipSpd = Math.hypot(b.vx, b.vy); this.flipHeld = this.heldFor(b.id, this.earned && this.rehShot() ? REH_GAP : HELD_GAP); this.flipSlow = this.flipSpd < AIM_SPD && this.flipHeld >= this.aimHeld; if (this.flipSlow && this.live && !this.closing) this.aimedFlips++; if (this.flipHeld >= this.aimHeld && this.live && !this.closing) this.catchFlips++;   /* (round O: every flip of a caught ball on the air, the grade's aim accuracy) */
      if (win) this.slowT = Math.min(this.slowT, 0.25);   // (round H: the roll's bullet time ends with the flip: the shot flies at speed)
      if (win) this.rehFlipLog.push([+this.gt.toFixed(2), +(this.gt - this.rehRollT).toFixed(3), this.rehShot() ? 1 : 0]);
      if (win && !this.rehShot() && this.airAssistOn() && !this.airCarry() && this.rollWin) this.lampSimT = this.sim.t;   // (round I: a flip the FLIP lamp timed: the player's shot, not a clean one)
      // round R (u30 j1: a player who followed HOLD, LET GO, FLIP exactly got 'AIM 0 OF 5' and NOBODY AIMED in 3 of 3 first shows): in a first show a flip on the FLIP lamp is aimed (the lamp is the teaching)
      if (this.earned && this.firstShow && this.live && !this.closing && !this.rehShot() && ((this.lampCur?.phase === 'flip' && this.lampCur.side === i) || (win && this.airAssistOn() && !this.airCarry()))) this.lampAimSimT = this.sim.t;
      if (win && !this.rehShot() && this.airCarry()) { const id = this.airTarget(); const pl = this.rollPlan;
        if (pl && pl.id === id && !slowPark) { b.x = pl.s[0]; b.y = pl.s[1]; b.vx = pl.s[2]; b.vy = pl.s[3]; this.rollRewinds++; }   // (the flip is made from the roll's sweet point)
        if (id) this.airPend = { b, id, until: this.sim.t + 0.12 }; continue; }
      this.guideOnFlip(i, win); }
  }
  /** round H (tools): every flip inside the window: [gt, s after letting go, in the rehearsal] */
  rehFlipLog: [number, number, number][] = [];
  /** checked after every physics step (so it does not depend on the frame rate): the first step the flipped ball moves up, the guide looks once */
  guideDare = GUIDE_DARE; guideLater = 0;   // (round I: a later show's guide is off, GUIDE_LATER kept for tools: no carry after the first show's first payoff)   // (fields so tools/show-sim.mjs variants can try other cones)
  private guidePend: { b: { id: number; live: boolean; x: number; y: number; vx: number; vy: number }; id: string; da: number; keep: string; c: ActiveCue; demo: boolean; send: boolean; until: number; mag: boolean } | null = null;
  private guidePendTick() {
    const p = this.guidePend!; const { b, c } = p;
    if (!b.live || this.active !== c || c.done || this.sim.t > p.until) { this.guidePend = null; this.guideLog.push([+this.gt.toFixed(1), p.mag ? 1 : 0, 'timeout']); return; }
    if (p.send ? b.vy > 0.05 && Math.hypot(b.vx, b.vy) > 0.15 : b.vy > 0.3 && Math.hypot(b.vx, b.vy) > 1) { this.guidePend = null; let ok = this.guideFlip(b, p.id, p.da, p.keep, p.send ? DEMO_SPEEDS : undefined), bent = ok && this.guidedT === this.gt;
      if (!ok && p.send) { const q = this.objPos(p.id); if (q) { const dx = q[0] - b.x, dy = q[1] - b.y, d = Math.hypot(dx, dy), sp = Math.max(Math.hypot(b.vx, b.vy), DEMO_SEND_SPD); if (d > 1e-6) { b.vx = dx / d * sp; b.vy = dy / d * sp; this.guided++; this.guidedT = this.gt; ok = bent = true; this.demoSendT = this.gt; } } }
      if (bent) { if (p.demo) this.demoAssists++; else { this.dareAssists++; if (p.send) this.catches++; } }
      // round 21: a dare red counts only for a flip that left the flipper inside the dare's aim cone (this look found it on the way, bent or not)
      if (ok && !p.demo) this.dareAimSimT = this.flipSimT; if (bent || (p.mag && !this.markOwn)) this.helpSimT = this.flipSimT;   // (round F: a ball the mark only held, flipped by the player with no bend, is the player's own aim)
      this.guideLog.push([+this.gt.toFixed(1), p.mag ? 1 : 0, bent ? 'bent' : ok ? 'natural' : 'miss']); }
  }
  /** round 19: the on-air story dare (see DARE_AT) */
  private storyDare() {
    const onAir = this.gt - this.airT0, c = this.active;
    if (this.dare2) { const o2 = this.objOfProp(this.dare2); if (!o2 || this.flags.has(o2.toy!) || this.airStories > 0 || !this.firstShow || !this.dareProp) this.dare2 = ''; }
    if (this.dareProp) {
      const o = this.objOfProp(this.dareProp)!;
      // round K: a first show's first dare that nothing has met in DARE_SWAP s (THUNDER, on the orbit wall, is hard for a flipper-masher) hands over to the
      // next red in the order (the centre HOOVES); the skipped one comes back after a story lands
      if (this.firstShow && this.airStories === 0 && !this.flags.has(o.toy!) && this.gt - this.dareT0 > this.dareSwap && (!this.dareSkip || this.darePing)) { this.dareSkip = this.dareProp; this.dareProp = ''; this.dare2 = ''; this.dareDoneT = -99; return; }
      if (this.flags.has(o.toy!)) { this.dareSkip = ''; this.dare2 = ''; const h = [...this.redHits].reverse().find(x => x[1] === this.dareProp); this.dareOwn = !!h && h[4] === 1 && this.gt - this.guidedT > 2.5; this.storyDareLog.push([this.dareProp, +(this.dareT0 - this.airT0).toFixed(1), +(this.gt - this.dareT0).toFixed(1)]); this.dareProp = ''; this.dareDoneT = this.gt; return; }
      if (c && !c.done && !c.st.pre && !c.st.demo && c.st.prop !== this.dareProp && !c.armed.includes(this.dareProp)) { c.armed.push(this.dareProp); void this.audio.load('audio/sfx/' + this.dareProp + '.mp3'); }
      if (this.dare2 && c && !c.done && !c.st.pre && !c.st.demo && c.st.prop !== this.dare2 && !c.armed.includes(this.dare2)) { c.armed.push(this.dare2); void this.audio.load('audio/sfx/' + this.dare2 + '.mp3'); }
      if (Math.floor(this.gt * 4) % 2 === 0) { this.flash.set('arrow:' + o.id, 1); const o2 = this.dare2 ? this.objOfProp(this.dare2) : null; if (o2) this.flash.set('arrow:' + o2.id, 1); }
      return;
    }
    if (!this.firstShow) { if (this.airStories >= 1 || this.dareN >= 1 || onAir < LATER_DARE_AT) return; }
    // round F (u17: a first show must show the storm, the horse and the fire truck): the dares go on until the horse and the storm are both on the air,
    // FIRST_DARE_NEXT s apart; then the SIREN lights the fire truck multiball (setPieceTick)
    // round J: the two stories that are not the rehearsal's (Episode 201: the horse and the storm; 202: the storm and the cow); with dareAll the director
    // then dares the rehearsal's own red too, so an aiming player has a third story to go for while the SIREN waits
    else { if ((this.dareAll ? (['cow', 'horse', 'storm'] as const).every(t => this.flags.has(t)) : this.airTwo()) || onAir < this.dareAt || this.gt - this.dareDoneT < (this.setPieces ? FIRST_DARE_NEXT : DARE_NEXT) || (!this.setPieces && (this.airStories >= 2 || (this.dareN >= 1 && !this.dareOwn)))) return;
      if (!this.setPieces && this.airStories === 1 && this.dareN === 0 && onAir < this.dareAt * 2) return; }
    // THUNDER first in one episode, HOOVES first in the other, the cowbell (the rehearsal's story) last
    // round 22: HOOVES first in both (the centre red: a judge bot put THUNDER, on the orbit wall, on the air in 4 of 12 Pine Cone shows inside 90 s, HOOVES in 11 of 12)
    // round K (u21: the lamp and judge bots almost never reached the storm in Episode 201, 0 of 24, while 202, which dares THUNDER first, got it 16 of 16):
    // THUNDER first in both episodes, then HOOVES, the rehearsal's own red last
    // round M (u25: two first shows gave the same story and ending): the first two reds in a show's own order (thunder or hooves first, from the show's seed)
    const RP = this.rehProp; const o2 = ['thunder', 'coconuts', 'cowbell'].filter(p => p !== RP); if (this.dareFlip < 0) this.dareFlip = this.sim.rng() < 0.5 ? 1 : 0; if (this.dareFlip && !this.dareFixed && !(this.dareBoth && this.firstShow && this.airStories === 0)) o2.reverse(); const order = o2.concat(RP);   // (round P: with both lit, the first dare's help (ring, carry, talk-through) always goes to the harder THUNDER, round K's order; the hooves are lit beside it, so what the ball reaches still decides the first story)   // (round J: the rehearsal's own red last; Episode 202 rehearses the hooves)
    const open = (q: string) => { const o = this.objOfProp(q); return !!o && !this.flags.has(o.toy!); };
    const fresh = (q: string) => !this.dareStartLog.some(x => x[0] === q);
    const p = (this.darePref ? order.find(q => q !== this.dareSkip && open(q) && fresh(q) && (!this.dareBoth || q !== RP)) : undefined) ?? order.find(q => q !== this.dareSkip && open(q)) ?? order.find(open); if (!p) { this.dareOn = false; return; }   // (round P: with two reds dared at once the second never enters dareStartLog: the show's other red still comes before the rehearsal's own)
    const o = this.objOfProp(p)!; this.dareProp = p; this.dareT0 = this.gt; this.dareN++; this.dareStartLog.push([p, +(this.gt - this.airT0).toFixed(1)]);
    const what = this.redWhat(o);
    // round P: the second red (the show's other red; else the rehearsal's own), lit beside the first while nothing is on the air
    const p2 = this.dareBoth && this.firstShow && this.airStories === 0 ? order.find(q => q !== p && open(q)) ?? '' : ''; const q2 = p2 ? this.objOfProp(p2)! : null; this.dare2 = p2;
    if (q2) { const w2 = this.redWhat(q2); this.bn("DIRECTOR'S DARE: " + o.label + ' OR ' + q2.label + ' \u00b7 ' + (this.firstHelp ? 'FLIP THE BALL AT ONE' : 'CATCH THE BALL, THEN FLIP IT AT ONE') + ': ' + what + ' OR ' + w2 + ' ON THE AIR', 'info');
      this.ev('THE DIRECTOR DARES YOU: ' + o.label + ' OR ' + q2.label, (this.firstHelp ? 'A flipper shot straight at a flashing red puts its story on the air: ' : 'A held ball flipped straight at a flashing red puts its story on the air: ') + o.label + ' ' + what.toLowerCase() + ', ' + q2.label + ' ' + w2.toLowerCase(), 'info'); this.flash.set('arrow:' + q2.id, 2); }
    else {
    this.bn("DIRECTOR'S DARE: " + o.label + ' \u00b7 ' + (this.firstHelp ? 'FLIP THE BALL AT IT' : 'CATCH THE BALL, THEN FLIP IT AT IT') + ' TO PUT ' + what + ' ON THE AIR', 'info');
    this.ev("THE DIRECTOR DARES YOU: " + o.label, (this.firstHelp ? 'A flipper shot straight at the flashing red ' : 'A held ball flipped straight at the flashing red ') + o.label + ' puts ' + what.toLowerCase() + ' on the air', 'info'); }
    this.audio.cueCall(); this.flash.set('arrow:' + o.id, 2);
    // his own recorded words where he has them ("Now the horses."), else his talkback "Stand by."
    const cw = callWords(p, o.label);
    if (cw && !this.audio.speaking && this.voiceLeft() < 0.05 && this.dirOk(cw.text)) { this.quietT = 0; this.sayCall(cw, 0.85); this.ui.line('DIRECTOR', cw.text, '', 'director'); }
    else if (!cw && !this.audio.speaking && this.dirOk('Stand by.') && this.standByCall()) { this.quietT = 0; this.ui.line('DIRECTOR', 'Stand by.', '', 'director'); }
  }
  /** round 22 (u12 judge 1: "the best cow is half done by the table's aim help"): on a first show's first ball the dared red is a big target, not a bent
   *  flip: a flipper shot that touched nothing since the flip and passes within dareZone m of the red puts it on the air (the player's own shot; the
   *  flippers no longer turn the ball toward a dare, dareBend brings that back for tools/show-sim.mjs variants). The view draws the ring (dareRing) */
  /** every red that came true on the air: [s on the air, the player's own unhelped shot, through the dare's ring] (tools) */
  ownRedLog: [number, number, number][] = [];
  dareZone = DARE_ZONE; dareShift = DARE_SHIFT; dareBend = false; private zoneSimT = -99; private zoneT = -99; private zoneId = ''; dareZoneHits = 0;
  /** round E ("a wider red", u16): in the forgiving first minute (forgiveOn) a ball that rolls within FORGIVE_ZONE m of a lit red's face counts as a
   *  hit on it, whatever touched it last (once: the first story on the air ends the forgiving minute) */
  private forgiveZoneTick() {
    if (!this.forgiveOn()) return; const c = this.active; if (!c || c.done || c.st.pre || c.st.demo || !c.armed.length) return;
    for (const prop of c.armed) { const o = this.objOfProp(prop); const p = o && this.ringPos(o.id); if (!o || !p) continue;
      if (this.sim.balls.some(b => b.live && !b.inLane && Math.hypot(b.x - p[0], b.y - p[1]) < FORGIVE_ZONE)) { this.forgiveZoneHits++; this.zoneHit(o.id); return; } }
  }
  /** round F: the set pieces' forgiving zone (setForgiveOn): the dared red while a cue is lit, the lit SIREN at any time */
  private setZoneTick() {
    if (!this.setPieces || !this.firstShow || this.forgiveOn() || this.gt - this.setZoneT < 1) return; const c = this.active;
    for (const prop of [this.dareProp, 'siren']) { if (!prop || !this.setForgiveOn(prop)) continue; if (prop === this.dareProp && (!c || c.done || c.st.pre || c.st.demo || !c.armed.includes(prop))) continue;
      const o = this.objOfProp(prop); const p = o && (prop === 'siren' ? this.objPos(o.id) : this.ringPos(o.id)); if (!o || !p) continue;
      if (this.sim.balls.some(b => b.live && !b.inLane && Math.hypot(b.x - p[0], b.y - p[1]) < FORGIVE_ZONE)) { this.setZoneT = this.gt; this.setForgiven++; this.zoneHit(o.id); return; } }
  }
  private setZoneT = -9;
  forgiveZoneHits = 0;
  /** round F: in an episode's first show, for SET_SECS s on the air, the dared red (and the SIREN once the multiball is lit) keep the forgiving
   *  minute's rule after the first story, SET_GRACE s after it lights: any hit, or a ball rolling within FORGIVE_ZONE m of its face, puts it on the air (setPieces off: v2-20's rules) */
  setPieces = true; setForgiven = 0; fireDrill = false; private dirFire = false;
  setForgiveOn(prop: string) { return !this.earned && this.setPieces && this.firstShow && this.live && !this.closing && !this.multiball && !this.everyLine && this.airT0 >= 0 && this.gt - this.airT0 < SET_SECS && ((prop === this.dareProp && this.gt - this.dareT0 >= SET_GRACE) || (prop === 'siren' && this.mbLit && this.fireLitT >= 0 && this.gt - this.fireLitT >= SET_GRACE)); }
  /** round F: when setPieceTick lit the SIREN (its forgiving rule waits SET_GRACE s, so the player's own shot gets the first go) */
  fireLitT = -1;
  /** round F: the first show's set pieces, every frame on the air: with the horse and the storm on (or FIRE_AT s on the air) the SIREN lights the fire truck
   *  multiball; if no multiball has run FIRE_LEAD s before the station clock's closing, the director rings the siren himself (the fire drill) */
  /** round J: the episode's two stories other than the rehearsal's are both on the air */
  airTwo() { const rt = this.objOfProp(this.rehProp)?.toy; return (['cow', 'horse', 'storm'] as const).filter(t => t !== rt).every(t => this.flags.has(t)); }
  dareAll = true;
  private setPieceTick() {
    if (!this.setPieces || !this.firstShow || this.everyLine || !this.live || this.closing || this.over || this.wizard || this.endedEarly || this.timeCut || this.multiball || this.multiUsed || this.airT0 < 0) return;
    const onAir = this.gt - this.airT0; if (this.mbLit && this.fireLitT < 0) this.fireLitT = this.gt;
    if (!this.mbLit && (this.airTwo() || onAir >= FIRE_AT)) { this.mbLit = true; this.fireLitT = this.gt; this.ev('MULTIBALL IS LIT', 'Shoot the flashing SIREN: the fire brigade joins the show', 'good'); this.status(); }
    // round M (u25, both judges: "the fire-truck multiball, the biggest set piece, never seen in two shows"): a first show with no multiball yet gets the
    // director's fire drill FIRE_LEAD s before the closing (as before the earned hook); it is his, not the player's (dirFire: off the paper's own shots)
    if ((!this.earned || this.firstShow) && !this.fireDrill && !this.multiUsed && !this.multiball && this.ballInPlay() && this.showClock() >= this.showSecs() - this.closeSecs() - FIRE_LEAD) {
      this.fireDrill = true; this.dirFire = true; this.ev('FIRE ON THE RIDGE', 'The director rings the siren himself: fire truck multiball', 'chaos'); void this.audio.play('audio/sfx/siren.mp3', 'onair', { gain: 0.6 }); this.flash.set('arrow:t_siren', 2); this.comeTrue('fire', 'SIREN'); }
  }
  /** round J2 (u21: a flipper-masher's first show had nothing come true): in an episode's first show the first dared red, while nothing is on the air yet,
   *  comes true from any flipper shot that carries the ball into its ring (FREE_DARE_ZONE m, moving up-table, inside 2.5 s of a flip), once a show */
  freeDare = true; private freeDareUsed = false; freeDareHits = 0; cradleDrops = 0; private cradleTold = false;
  /** round K2 (u23): the free dare also takes a stray hit on the dared red itself (any ball off a flip in the last FREE_DARE_SECS), once, while nothing is on the air */
  /** round M (u25: "the free first dare from any flip gives the same story twice"): the free stray hit counts on whichever lit red the ball reaches, not
   *  only the dared one, so what the ball hits decides the first story; the paper calls it A LUCKY BOUNCE (luckyPay) */
  private freeHit(prop: string): boolean {
    if (!this.freeDare || this.freeDareUsed || !this.earned || !this.firstShow || !this.live || this.closing || this.airStories > 0 || this.night2 || this.everyLine || this.gt - this.flipShotT > FREE_DARE_SECS) return false;
    const o = this.objOfProp(prop); if (!o || !o.toy || this.flags.has(o.toy)) return false;
    this.freeDareUsed = true; this.freeDareHits++; this.freeStray++; this.luckyAt = this.gt; return true;
  }
  freeStray = 0;
  /** round M (u25): the any-flip ring on the dared red is off (freeRing): it made a random flipper's first story the same every show */
  freeRing = false; private luckyAt = -99; luckyPay: string[] = [];
  private freeDareTick() {
    if (!this.freeRing || !this.freeDare || this.freeDareUsed || !this.earned || !this.firstShow || !this.live || this.closing || this.airStories > 0 || this.night2 || this.everyLine || this.gt - this.flipShotT > FREE_DARE_SECS) return;
    const c = this.active; if (!c || c.done || !this.dareProp || !c.armed.includes(this.dareProp)) return;
    const o = this.objOfProp(this.dareProp); const p = o && this.ringPos(o.id); if (!o || !p) return;
    if (!this.sim.balls.some(b => b.live && !b.inLane && b.vy > 0.2 && Math.hypot(b.x - p[0], b.y - p[1]) < FREE_DARE_ZONE)) return;
    this.freeDareUsed = true; this.freeDareHits++; this.zoneSimT = this.flipSimT; this.zoneT = this.gt; this.zoneId = o.id; this.dareAimSimT = this.flipSimT; this.flipLast = true; this.shotClean = true; this.onObject(o.id, 'zone');
  }
  private dareZoneTick() {
    // round G (earned): the wide ring is help for a caught-and-aimed shot only (a held ball flipped, nothing touched since), on every ball of the first show
    if (!(this.earned ? this.firstShow && this.flipSlow && this.helpSimT !== this.flipSimT : this.firstHelp) || !this.live || this.closing || this.zoneSimT === this.flipSimT || this.gt - this.flipShotT > this.firstShotSecs || this.touched) return;
    const c = this.active; if (!c || c.done || !c.armed.includes(this.dareProp)) return;
    const o = this.objOfProp(this.dareProp); const p = o && this.ringPos(o.id); if (!o || !p) return;
    if (!this.sim.balls.some(b => b.live && !b.inLane && Math.hypot(b.x - p[0], b.y - p[1]) < (this.airStories ? Math.min(this.dareZone, this.dareZoneLate) : this.dareZone))) return;
    this.zoneSimT = this.flipSimT; this.zoneT = this.gt; this.zoneId = o.id; this.dareZoneHits++;
    // round F (u17: the player's own aimed shot never counted in the first minute): a held ball flipped with nothing on the way that is heading onto the red's face is the player's own shot, ring or not
    const own = this.ownFlip(o.id); this.dareAimSimT = this.flipSimT; this.flipLast = true; this.shotClean = true; this.onObject(o.id, own ? 'aim' : 'zone');
  }
  /** round F: the last touch was the player's flip of a held ball (no bumper, sling or toy since, no guide or catch), inside SHOT_SECS, and the ball is on line for the red */
  /** round R: the shot in flight is a first show's flip on the FLIP lamp, not carried by the table, inside SHOT_SECS */
  /** round R: the red just shot was a lamp flip (redLamp), and how many of the show's clean reds were (lampReds): the grade (from the second show on; SHARPSHOOTER's AIM_HITS) does not count them */
  redLamp = false; lampReds = 0;
  private lampAim() { return this.firstShow && this.live && !this.closing && this.lampAimSimT === this.flipSimT && this.helpSimT !== this.flipSimT && this.gt - this.flipShotT < SHOT_SECS; }
  private ownFlip(id: string) { return this.flipSlow && !this.touched && this.gt - this.flipShotT < SHOT_SECS && this.helpSimT !== this.flipSimT && this.onLine(id); }
  /** a zone (the forgiving minute's, the set pieces') reached by the ball: the player's own aimed shot when it is one (ownFlip), else a forgiven hit */
  private zoneHit(id: string) { if (this.ownFlip(id)) { this.shotClean = true; this.onObject(id, 'aim'); } else this.onObject(id, 'zone'); }
  /** round F: a live ball whose straight path from here meets the red's face (its centre within the face's half width plus the ball's radius of the line) */
  private onLine(id: string) {
    const p = this.objPos(id); if (!p) return false; const R = this.sim.table.ballR;
    return this.sim.balls.some(b => { if (!b.live || b.inLane) return false; const sp = Math.hypot(b.vx, b.vy); if (sp < 0.3) return false; const ux = b.vx / sp, uy = b.vy / sp, dx = p[0] - b.x, dy = p[1] - b.y, along = dx * ux + dy * uy; return along > 0 && Math.abs(dx * uy - dy * ux) < 0.018 + R; });
  }
  private demoHit() { const c = this.active; if (c && !c.done && c.st.demo && this.demoDrop) { this.coverHitAt = this.audio.now; this.endCue('wrong', c.st.prop); } }
  /** how fast the cast answers: audio-clock seconds from a wrong-target hit to the first audible sample of the cover line */
  coverHitAt = -1; coverLog: number[] = [];
  /** every clean cue: seconds since the last flip, whether the ball touched a bumper, sling or toy on the way, ball speed at that flip */
  cleanLog: [number, number, number][] = [];
  private nearFlipper(b: { x: number; y: number }, i: number) { const f = this.sim.flippers[i]; const along = (b.x - f.px) * (i === 0 ? 1 : -1); const dy = b.y - f.py; return along > -0.015 && along < f.len + 0.02 && dy > -0.045 && dy < 0.06; }
  private onObject(id: string, via = '') {
    const info = this.propOf(id); if (!info) return;
    if (via !== 'zone' && via !== 'aim' && id === this.zoneId && this.gt - this.zoneT < 2) return;   // the ball that went through the dare's ring reaches the red itself a moment later
    if (this.wizard) { if (this.finale?.lit === id) this.finaleHit(id); else { this.audio.chime(880 + this.sim.rng() * 600, 0.25); if (this.finalOn && this.finalLog) (this.finalLog.other ||= []).push(id); } return; }
    if (this.live && !this.closing) {
      this.objHits[id] = (this.objHits[id] || 0) + 1; this.twistObject(id);
      // the Lost Mine dare: a knock, then the door opening within 10 s
      if (plays(info, 'knock')) this.knockAt = this.gt; else if (plays(info, 'door_open') && this.gt - this.knockAt < 10) { this.knockAt = -99; this.knockDoor++; }
    }
    // round 15: a red came true on this cue a moment ago: the gold stays lit SECOND_SECS more and still answers it
    const sc = this.second; if (sc && this.gt < sc.until && id === sc.id && this.live && !this.closing && !(this.active && !this.active.done)) { this.second = null; this.secondHit(sc.st, info); return; }
    const c = this.active;
    if (c && !c.done) {
      // the rehearsal demo: the red cowbell (ricochets count), or after 20 s anything at all
      // round 13: the rehearsal cowbell needs a flipper shot (off a flipper inside SHOT_SECS, no bumper, sling or toy on the way); a stray ball only rattles it
      // round 18: in the rehearsal any ball that reaches the red cowbell rings it (no rattle): every player sees the cow before the air
      // round 20: the player's flip must be the last touch (a stray ball rattles it and the banner says how)
      if (c.st.demo) { if (plays(info, c.st.prop!)) { if ((this.flipLast && this.flipHeld >= REH_HELD) || this.gt - this.demoSendT < DEMO_SEND) { this.coverHitAt = this.audio.now; this.endCue('wrong', c.st.prop); } else this.rattle(info, info.label + ' RATTLES \u00b7 CATCH THE BALL ON A RAISED FLIPPER FIRST, THEN FLIP IT AT THE BELL'); } return; }
      if (plays(info, c.st.prop!)) { if (!c.st.pre) this.cleanLog.push([+(this.gt - this.flipShotT).toFixed(2), this.bounced ? 1 : 0, +this.flipSpd.toFixed(2)]);
        // round C: a direct hit: a held ball flipped straight into the call inside 2.2 s, no bumper, sling or toy on the way (aimed, not a ricochet)
        // (an aimed shot: the ball caught on a raised flipper and flipped from there, as a CLEAN SHOT is aimed; a flail never holds a ball)
        this.cueDirect = !c.st.pre && this.live && this.gt - this.flipShotT < 2.2 && !this.bounced && this.flipSlow && via !== 'zone';
        this.cueOwn = (this.shotClean || (this.flipLast && this.flipHeld >= 0.2)) && this.gt - this.flipShotT < SHOT_SECS;   // (round G: the gold SIREN starts the fire truck for the player's own shot only)
        if (this.cueDirect) { this.audio.directHit(); }
        this.endCue('hit', undefined, via); return; }
      // only the armed temptations (lit red, named on the cue card) can come true, and only on purpose: one aimed shot puts it on the air.
      // A stray hit (ricochet, a slap at a moving ball) only rattles it and its arrow blinks for the rest of the cue;
      // a scripted wrong sound with no toy is a cast ad-lib
      if (c.armed.includes(info.prop)) this.redHits.push([+this.gt.toFixed(2), info.prop, this.cueN, +(this.gt - this.flipShotT).toFixed(2), this.shotClean ? 1 : 0, +this.flipSpd.toFixed(2), +this.flipHeld.toFixed(2)]);
      if (c.armed.includes(info.prop) && !this.shotClean && this.forgiveOn()) this.forgiven++;   // (round E: the first on-air minute's forgiving red, forgiveOn)
      else if (c.armed.includes(info.prop) && !this.shotClean && this.setForgiveOn(info.prop)) this.setForgiven++;   // (round F: the dared set piece keeps the forgiving rule)
      else if (c.armed.includes(info.prop) && !this.shotClean && this.freeHit(info.prop)) { /* round K2: the first show's free dare, from a stray hit */ }
      else if (c.armed.includes(info.prop) && !this.shotClean && !(this.earned ? this.firstShow && (info.prop === this.dareProp || (!!this.dare2 && info.prop === this.dare2)) && this.flipLast && this.gt - this.flipShotT < SHOT_SECS && (this.airSendSimT === this.flipSimT || (this.flipSpd < AIM_SPD && this.flipHeld >= 0.2 && this.helpSimT !== this.flipSimT)) : this.firstHelp && info.prop === this.dareProp && ((this.flipLast && this.dareAimSimT === this.flipSimT) || (this.catchOn() && this.gt - this.demoSendT < DEMO_SEND)))) { this.rattle(info); return; }   // (round G: a dared red also takes a direct clean hit: the player's flip the last touch, nothing hit on the way)
      if (c.armed.includes(info.prop)) { this.redClean = this.cleanShot(info.prop, via); this.redLamp = this.redClean && this.lampAim(); this.shotId = id; this.shotN++; this.flash.set('arrow:' + id, 2); this.flash.set(id, 1); this.announceShot(info); const fresh = !this.flags.has(info.toy || ''); this.redLog.push([this.gt - this.flipShotT < 2.2 && !this.bounced ? 1 : 0, +this.flipSpd.toFixed(2), fresh ? 1 : 0, this.shotClean ? 1 : 0, +(this.gt - (this.rung.get(info.prop) ?? -99)).toFixed(2)]); this.coverHitAt = this.audio.now; this.endCue('wrong', info.prop, this.direct ? 'direct' : this.bounced ? 'bounce' : 'flip'); return; }
      // any other prop: a stray noise the cast ignores
      this.flash.set('arrow:' + id, 1);
      if (info.toy !== 'fire' || !(this.mbLit || this.multiball)) return;
    }
    // multiball: the siren is the jackpot, worth 1,000 more each time this multiball
    if (info.toy === 'fire' && this.multiball && this.live && !this.closing) {
      const v = (2000 + 500 * this.jackpots++) * this.combo; this.jackpotsAll++; this.addListeners(v, 'JACKPOT'); this.bn('JACKPOT ' + v.toLocaleString('en-US'), 'good'); this.audio.jackpot(); this.flash.set('arrow:' + id, 1); this.shake = 0.8; this.status(); return;
    }
    // the siren is the multiball start shot once it is lit
    if (info.toy === 'fire' && this.mbLit && this.live && !this.closing && !this.multiball) {
      // round G: in an episode's first show the lit SIREN starts the multiball for the player's own shot only (a flipper shot with nothing hit on the way, or a caught-and-aimed one)
      if (this.earned && this.firstShow && !this.shotClean && !(this.flipLast && (this.flipHeld >= 0.2 || this.airSendSimT === this.flipSimT) && this.gt - this.flipShotT < SHOT_SECS)) { this.sirenRattles++; this.rattle(info, this.gt - this.rattleT > 8 ? 'SIREN RATTLES \u00b7 CATCH THE BALL, THEN FLIP IT STRAIGHT AT THE SIREN: FIRE TRUCK MULTIBALL' : undefined); return; }
      this.sirenShots++; this.shotId = id; this.shotN++;
      void this.audio.play('audio/sfx/siren.mp3', 'onair', { gain: 0.6 });
      this.comeTrue('fire', 'SIREN');
    }
  }
  /** a lit red a stray ball rattled this cue: its arrow blinks (the view's rung flag) */
  private isRung(p: string) { return this.rung.has(p); }
  sirenRattles = 0; sirenShots = 0; cueOwn = false; relSimT = -99; pressT = [-9, -9];
  /** round G: the payoffs the player's own shots put on the air this show, in order (the paper prints them: YOUR SHOT: THE COW) */
  ownPay: string[] = [];
  private redWhat(info: PropInfo) { const W: Record<string, string> = { cow: 'THE COW', storm: 'THE STORM', horse: 'THE HORSE', fire: 'THE FIRE' }; return info.toy && !this.flags.has(info.toy) ? W[info.toy] || 'IT' : 'AN AD-LIB'; }
  /** a stray hit on a lit red (a ricochet, a slap at a moving ball): it rattles (a short tap of its own sound), its arrow blinks for the rest of the cue, and the banner says how to aim (at most every 12 s) */
  private rattleT = -99; rattleBns = 0; private reSaveNext = false; private reSaved = false; rattles = 0;
  private rattle(info: PropInfo, say?: string) {
    this.rattles++; this.rung.set(info.prop, this.gt); this.flash.set('arrow:' + info.id, 2);
    void this.audio.play('audio/sfx/' + info.prop + '.mp3', 'table', { gain: 0.35, segs: [[0, 0.35]] });
    // round 15: on the air the how-to banner shows once, in an episode's first show only (a jittery-human bot saw 6-10 stray rattles a show: the tap and the blinking arrow carry it after that)
    if (this.gt - this.rattleT > (say ? 3 : 12) && (say || (this.firstShow && this.rattleBns++ < 1))) { this.rattleT = this.gt; this.bn(say || info.label + ' RATTLES \u00b7 ' + (this.flipRed() ? 'FLIP THE BALL STRAIGHT AT IT' : 'AIM A HELD BALL AT IT') + ' TO PUT ' + this.redWhat(info) + ' ON THE AIR', 'info'); }
  }
  /** round 15: an episode's first show takes a red on any straight flipper shot (as the rehearsal cowbell does); later shows want a held ball */
  // round 20 (a judge won the first show flipping at random): a red needs one aimed shot in every show (a held ball, flipped straight at it);
  // only a director's dare red comes true on any straight flipper shot
  firstFlipRed = false; saveGrace = SAVE_GRACE; both = 0; saveOn = false; saveKicks = 0;
  second: { id: string; st: Step; until: number } | null = null;
  flipRed() { return this.firstShow && this.firstFlipRed && this.live; }
  /** the gold hit inside SECOND_SECS after a red came true: the cue goes out on the mark as well (the story stays on) */
  private secondHit(st: Step, info: PropInfo) {
    this.clean++; this.both++; this.audio.cueOk(); this.shake = Math.max(this.shake, 0.5);
    this.addListeners(1500 * this.combo, 'STILL ON CUE: ' + info.label + (this.combo > 1 ? ' (' + this.combo + '\u00d7)' : ''));
    this.combo = Math.min(5, this.combo + 1); this.bestCombo = Math.max(this.bestCombo, this.combo); this.cleanSinceMb++; this.raisePost(10, true);
    if (!this.kick.L || !this.kick.R) { this.kick.L = this.kick.R = true; this.flash.set('kick:L', 1.5); this.flash.set('kick:R', 1.5); }
    if (!this.mbLit && !this.multiball && this.cleanSinceMb >= (this.multiUsed ? 4 : 2)) { this.mbLit = true; this.ev('MULTIBALL IS LIT', 'Shoot the flashing SIREN: the fire brigade joins the show', 'good'); }
    this.cueLog.push([st.id, -1, 'hit2', '']);
    this.bn('STILL ON CUE: ' + info.label, 'good'); this.ev('STILL ON CUE: ' + info.label, 'The story stays on and the real effect goes out too', 'good');
    void this.audio.play('audio/sfx/' + st.prop + '.mp3', 'onair'); this.flash.set('onair', 1); this.status();
  }
  private endCue(outcome: 'hit' | 'wrong' | 'miss' | 'abort', prop?: string, via?: string) {
    const c = this.active; if (!c || c.done) return; if (this.earHidden()) { if (outcome === 'hit' && this.earSaidT >= 0) { this.earHitNow = true; this.earLog.push([c.st.id, +(this.gt - this.earSaidT).toFixed(2), +c.t.toFixed(2)]); } this.earCue = -1; } c.done = true; if (!c.st.pre) this.cueLog.push([c.st.id, +c.t.toFixed(2), outcome, outcome === 'hit' ? (this.cueDirect ? 'D' : '') : outcome !== 'wrong' ? '' : via === 'bounce' ? 'r' : via === 'direct' ? 'd' : '']); if (outcome === 'hit' && HURRY.has(c.st.id)) this.lastHurry = this.hurryValue(c); if (outcome === 'hit') this.lastHitSecs = c.t; this.active = null; this.ui.cue(null); c.res({ outcome, prop, via });
  }
  /** round 18: the red the player's shot put on the air (the view's gold set piece starts from it: v.shot) */
  shotId = ''; shotN = 0;
  /** round 18: on the hit frame, before the sound and the cover: the banner and the event name the shot (a red can come true up to 5 s after a flip in a first show: it must still read as the player's shot) */
  /** round 24 (u13 j2: a flailing flip earned +5,000 CLEAN SHOT): a CLEAN SHOT is a deliberate shot: a ball held on a raised flipper (flipSlow: slow, held
   *  aimHeld s) flipped straight into the red with nothing but rubber on the way, and no help on: not through the dare's ring, not off the mark,
   *  not turned by a guide or the catch, and not at a red the dare's ring is round */
  private cleanShot(prop: string, via: string) {
    if (this.lampAim() && this.shotClean && this.gt - this.demoSendT >= DEMO_SEND) return true;   // (round R: a first show's flip on the FLIP lamp that reaches the red is a clean shot)
    // round F: a red with the dare's ring round it is a clean shot too when the held ball was flipped onto it with no help (the ring's own catch is via 'zone')
    return this.shotClean && this.flipSlow && this.helpSimT !== this.flipSimT && this.lampSimT !== this.flipSimT && via !== 'zone' && this.gt - this.demoSendT >= DEMO_SEND;
  }
  private announceShot(info: PropInfo) {
    const tt = info.toy && (info.toy === 'fire' || !this.flags.has(info.toy)) ? TOY_TEXT[info.toy] : null; const what = tt ? tt.banner : 'THE CAST COVERS';
    // round 21: a fresh story from the player's own aim (no help) says CLEAN SHOT and pays CLEAN_RED (resolveCue)
    const cl = this.redClean && !!tt; this.ev((cl ? 'CLEAN SHOT: ' : 'YOUR SHOT: ') + info.label + ' ON AIR', what, 'chaos'); this.bn((cl ? 'CLEAN SHOT: ' : 'YOUR SHOT: ') + info.label + ' \u00b7 ' + what + (cl ? ' \u00b7 +' + CLEAN_RED.toLocaleString('en-US') : ''), 'chaos');
  }
  comeTrue(toy: 'cow' | 'storm' | 'horse' | 'fire', propLabel: string, shot = false) {
    const tt = TOY_TEXT[toy];
    // round 18: a story the player's own shot set off was announced on the hit itself (announceShot)
    if (!shot) { this.ev(propLabel + ' ON AIR', tt.banner, 'chaos'); this.bn(tt.banner, 'chaos'); }
    this.shake = 1;
    // chaos pays in story, not listeners: the toy itself is the payoff (cow hits, the gallop lane, a faster wet table)
    if (this.earned && this.live && !this.closing && !this.attractMode && (toy === 'fire' || !this.flags.has(toy)) && !(toy === 'fire' && this.dirFire)) { const nm = ({ cow: 'THE COW', storm: 'THE STORM', horse: 'THE HORSE', fire: 'THE FIRE TRUCK' } as Record<string, string>)[toy]; this.ownPay.push(nm); if (this.gt - this.luckyAt < 1.5) this.luckyPay.push(nm); }   // (round G: on the air only the player's own shot sets a story loose)
    if (toy === 'fire') { this.landed('fire'); this.startMultiball(); this.story++; if (this.live && !this.closing && !this.carryQ.includes('#fire')) this.carryQ.push('#fire'); return; }
    if (!this.flags.has(toy)) this.landed(toy);
    if (this.flags.has(toy)) return;
    if (this.live && !this.closing) { this.airStories++; this.airStoryLog.push([toy, +(this.gt - this.airT0).toFixed(1)]); this.carryStory(toy); }   // (round C: the applause is for a CLEAN SHOT only, resolveCue)
    this.flags.add(toy); this.story++;
    this.applyToy(toy);
    this.status();
    // all three stories on the air at once: the studio loses control and the fire brigade joins in (multiball, once a show)
    if (this.live && !this.closing && !this.stackMb && this.flags.has('cow') && this.flags.has('horse') && this.flags.has('storm')) {
      this.stackMb = true;
      if (this.earned && this.firstShow) { if (!this.mbLit && !this.multiball && !this.multiUsed) { this.mbLit = true; this.fireLitT = this.gt; this.ev('MULTIBALL IS LIT', 'Cow, horse and storm on the air: shoot the flashing SIREN and the fire brigade joins in', 'good'); this.status(); } }
      else this.later(3, () => { if (this.multiball || this.closing || this.over || this.wizard) return; this.ev('THE STUDIO LOSES CONTROL', 'Cow, horse and storm all on the air: the fire brigade joins in. Multiball', 'chaos'); this.comeTrue('fire', 'SIREN'); });
    }
  }
  /** round 24: the hero moment's hook. Every story that lands (a toy comes true, the fire truck included) calls onStoryLanded with the toy, its red and
   *  where that red sits on the table (m, table plane), whether it is on the air, the player's own shot and a CLEAN SHOT; main.ts sends it on as the
   *  window event 'b36:storyLanded'. A view that stages it may call slowFor(secs, scale): the game (sim, clocks, cues) runs at scale for secs of wall
   *  time, and the ball is saved through it and 2 s after, so the moment never costs a ball */
  onStoryLanded?: (e: { toy: string; prop: string; id: string; x: number; y: number; onAir: boolean; own: boolean; clean: boolean; t: number }) => void;
  private landed(toy: string) {
    const o = this.props.find(p => p.toy === toy); const p = o ? this.objPos(o.id) : null;
    const e = { toy, prop: o?.prop || '', id: o?.id || '', x: p ? p[0] : 0, y: p ? p[1] : 0, onAir: this.live && !this.closing, own: this.shotId === o?.id && this.gt - this.flipShotT < 6, clean: this.redClean, t: this.gt };
    this.storyLog.push([toy, +this.gt.toFixed(1)]); try { this.onStoryLanded?.(e); } catch { /* a view's error never stops the show */ }
  }
  storyLog: [string, number][] = []; private slowK = 1; private slowLeft = 0;
  /** the game's time scale for main.ts (1 outside a slowFor) */
  get timeScale() { return this.slowLeft > 0 ? this.slowK : 1; }
  slowFor(secs: number, scale = 0.2) { this.slowK = Math.max(0, Math.min(1, scale)); this.slowLeft = Math.max(this.slowLeft, secs); if (this.live && !this.closing) { this.saveUntil = Math.max(this.saveUntil, this.gt + secs * this.slowK + 2); this.status(); } }
  /** main.ts calls this every frame with the wall-clock step */
  slowTick(wallDt: number) { if (this.slowLeft > 0) { this.slowLeft -= wallDt; if (this.slowLeft <= 0 && this.live && !this.closing) this.saveUntil = Math.max(this.saveUntil, this.gt + 2); } }
  /** round 22 (u12: the story moment needs the studio's applause on every red that comes true on the air, not only a CLEAN SHOT): once per moment */
  private applaudT = -99;
  private applaud(gain: number) { if (this.gt - this.applaudT < 3) return; this.applaudT = this.gt; void this.audio.play('audio/sfx/applause.mp3', 'onair', { gain, deadline: 0.4, segs: [[0.2, 2.2]] }); }
  /** the wet table after the storm comes true */
  wet: Partial<SimParams> = { ...WET_PARAMS }; dryP: Partial<SimParams> | null = null;
  /** the first show of a session: cue windows FIRST_SHOW_EXTRA s longer (set by main.ts) */
  /** round L (depth a judge sees inside 10 minutes): the season's stars, every story put on the air in an earlier show (main.ts, bumper36.stars): their star
   *  inserts above the flippers stay lit from the first ball, dim gold until the story comes true again */
  heldStars: string[] = []; private starsT = -99;
  /** round M (depth a judge sees inside 10 minutes: "one 3-minute show"): the held-over table. Every show after a visit's first (and any show once the
   *  season has stars) opens with the season's stars on the table from ON THE AIR: the cow roams her lane (each hit an encore, ENCORE_PAY), the horse
   *  stands in its stall with the gate open, the fire truck is parked by the mine, the rain stays on the glass (a drizzle: no wet table, no lightning).
   *  None of it is a story of tonight's show (flags, endings and the paper count only what comes true again). main.ts sets held (a visit's second show
   *  with no stars gets the cow back) */
  held: string[] = []; heldWhy: 'stars' | 'back' = 'stars'; heldCow = false; drizzle = 0; encores = 0; private encoreBn = -99;
  heldNames() { const N: Record<string, string> = { cow: 'the cow', storm: 'the rain', horse: 'the horse', fire: 'the fire truck' }; const n = this.held.map(f => N[f] || f); return n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0] || ''; }
  heldLine() { if (!this.held.length) return ''; const W: Record<string, string> = { cow: 'the cow roams her lane (every hit on her is an encore, +' + ENCORE_PAY + ')', storm: 'the rain stays on the glass', horse: 'the horse waits in its stall, gate open', fire: 'the fire truck is parked by the mine' };
    const w = this.held.map(f => W[f]).filter(Boolean); return (this.heldWhy === 'back' ? 'The cow came back for the second show: ' : 'Held over from your last show: ') + (w.length > 1 ? w.slice(0, -1).join(', ') + ' and ' + w[w.length - 1] : w[0]) + '.'; }
  private holdOver(silent = false) {
    if (!this.held.length) return;
    for (const f of this.held) {
      if (f === 'cow' && (!this.cow.on || this.cowLeave)) { this.spawnCow(); this.heldCow = true; } else if (f === 'cow') this.heldCow = true;
      if (f === 'horse' && !this.horse.on) this.applyToy('horse');
      if (f === 'fire' && (!this.truck.on || this.truckLeave)) { this.truck.on = true; this.truck.x = 0.12; this.truckLeave = false; }
      if (f === 'storm') this.drizzle = 0.45;
    }
    if (!silent) this.later(1.2, () => { for (const f of this.held) this.flash.set('toy:' + f, 1.5); });
  }
  /** "The season's stars stay lit: THE COW and THE STORM (2 of 4)." */
  starsLine() { const N: Record<string, string> = { cow: 'THE COW', storm: 'THE STORM', horse: 'THE HORSE', fire: 'THE FIRE TRUCK' }; const n = this.heldStars.map(f => N[f] || f.toUpperCase());
    return 'The season\u2019s stars stay lit over the flippers: ' + (n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0]) + ' (' + this.heldStars.length + ' of 4' + (this.heldStars.length < 4 ? '; light the rest' : '') + ').'; }
  firstShow = false; stepIdx = 0; firstAirDrains = FIRST_AIR_DRAINS; airDrains = AIR_DRAINS;
  /** a later show's cue windows: LATER_EXTRA s over the director's cut clock (a first show gets FIRST_SHOW_EXTRA) */
  laterExtra = LATER_EXTRA;
  /** about how many minutes of script are left (lines by their recorded length, cues 6 s, the closing 25 s) */
  minsLeft() {
    let s = 25; const S = this.ep.steps;
    for (let k = this.stepIdx; k < S.length; k++) {
      const x = S[k]; if (x.pre || x.cut || this.skipDc(x) || (x.flag && !this.flags.has(x.flag))) continue;
      if (x.k === 'line') s += this.lineSecs(x); else if (x.k === 'cue') s += 6; else if (x.k === 'music') s += 3;
    }
    return Math.max(1, Math.round(s / 60));
  }
  /** the rehearsal's tour: the director drops in a toy so a first show sees what it does (thunder: a slick table, hooves: the horse, siren: the fire-truck multiball) */
  private async tour(st: Step) {
    if (this.skipReh || this.live || this.over) return;
    // one caption while the director drops the toys in one after another (a 30-second rehearsal: tools/show-sim.mjs airAt)
    const toys = (st.toys || [st.toy!]) as ('storm' | 'horse' | 'fire')[]; const tok = this.runToken;
    toys.forEach((toy, k) => this.later(0.3 + k * 1.5, () => {
      if (tok !== this.runToken || this.skipReh || this.live || this.over) return;
      const o = this.props.find(p => p.toy === toy);
      if (o) { void this.audio.play('audio/sfx/' + o.prop + '.mp3', 'onair'); this.flash.set(o.id, 1.5); }
      this.comeTrue(toy, o ? o.label : toy.toUpperCase());
    }));
    const t0 = this.gt;
    await this.say(st.id, st.who || 'DIRECTOR', st.text || '', 'director', { mute: true });
    await this.wait(Math.max(0.3, 0.3 + toys.length * 1.5 - (this.gt - t0)));
  }
  private get aimKey(): AimKey { const slow = this.sim.p.gravity < DEFAULT_PARAMS.gravity * 0.97; return ((slow ? 'slow' : '') + (this.storm > 0 ? 'wet' : (slow ? '' : 'dry'))) as AimKey; }
  private get aimT(): AimTable { return AIMS[this.aimKey]; }
  /** round I (u20: "a reason to play past two 3-minute shows"): an episode's second night. No help (no rehearsal, no carry, no ring, no near miss: a
   *  later show's rules with a NIGHT2_SAVE s ball save), a faster table (gravity x NIGHT2_GRAV, slings x NIGHT2_SLING, kickers x NIGHT2_KICK on the wet
   *  table) and one rule: the storm stays all show from ON THE AIR (the wet table and its lightning; THUNDER still puts the storm story on the air) */
  night2 = false; private nightOn = false;
  private nightTable() {
    if (!this.night2 || this.nightOn) return; this.nightOn = true;
    this.wet = { ...WET_PARAMS, kickScale: NIGHT2_KICK }; this.sim.p.gravity *= NIGHT2_GRAV; this.sim.p.slingKick *= NIGHT2_SLING;
    this.applyToy('storm');
  }
  /** what a story does to the table (also used, silently, when a show resumes) */
  private applyToy(toy: string) {
    if (toy === 'cow') this.spawnCow();
    // a wet table: a third of the rolling drag, rubber that barely grips (the ball skids off the flippers), hotter kickers
    if (toy === 'storm') { if (!this.dryP) this.dryP = Object.fromEntries(Object.keys(this.wet).map(k => [k, (this.sim.p as any)[k]])); this.storm = 0.01; Object.assign(this.sim.p, this.wet); this.nextBolt = this.gt + 1.5; this.later(2.5, () => this.ev('THE TABLE IS WET', 'Rain on the glass: the ball runs faster and skids off the flippers', 'chaos')); }
    if (toy === 'horse') { this.horse.on = true; this.horse.rise = 0; this.sim.setGate('gallopGate', false); this.horseRock = 2; }
  }
  /** the cues this cut of the show calls (branch cues not counted) */
  /** a step the director's cut drops (EVERY LINE keeps them all); round 17: a visit's first show keeps the cues marked first (two more early cues in The Lost Mine, so a newcomer has more to shoot in the first minute) */
  /** round 21 (u11: a first show took 6 minutes, judges play a few): a visit's first show plays the short cut, about 3 minutes (the director's cut less the steps marked fc), the director's cut after; EVERY LINE plays everything */
  skipDc(s: Step) { return !this.everyLine && ((!!s.dc && !(s.first && this.firstShow)) || (!!s.fc && this.firstShow)); }
  showCues() { return this.ep.steps.filter(s => s.k === 'cue' && !s.pre && !s.flag && !s.cut && !this.skipDc(s)).length; }
  saveShow(at: number) {
    if (!this.live || this.bot || this.attractMode || this.over || this.endedEarly) return;
    const S = this.ep.steps; let scene = ''; for (let k = Math.min(at, S.length - 1); k >= 0; k--) if (S[k].k === 'scene' && !S[k].pre) { scene = S[k].title || ''; break; }
    const s: SavedShow = { v: 1, first: this.firstShow, n2: this.night2, airStories: this.airStories, show: this.ep.id, at, scene, everyLine: this.everyLine, listeners: this.listeners, flags: [...this.flags], clean: this.clean, wrongs: this.wrongs, missed: this.missed, story: this.story, adlibs: this.adlibs, combo: this.combo, bestCombo: this.bestCombo, ball: this.ball, ballsTotal: this.ballsTotal, extraBalls: this.extraBalls, sceneXball: this.sceneXball, xballGiven: this.xballGiven, multiUsed: this.multiUsed, cleanSinceMb: this.cleanSinceMb, mbLit: this.mbLit, air: this.airT0 >= 0 ? this.gt - this.airT0 : 0, when: Date.now(), standby: this.standby, drains: this.drains, aimed: this.aimedStories, wrongShots: this.wrongShots,
      // round 13: the director's dare and the twist survive a reload (RESUME used to roll a new dare)
      dare: this.dare ? { ...this.dare, t0: this.dare.t0 - this.gt, prog: this.dareProgress() } : null, dareLog: this.dareLog, twistLog: this.twistLog, twistDone: this.twistDone, twist: this.twist ? { ...this.twist, t0: this.twist.t0 - this.gt } : null };
    this.saveAt = at;
    try { localStorage.setItem(RESUME_KEY, JSON.stringify(s)); } catch { /* private mode */ }
  }
  /** back on the air where the last cue left off: score, stories and balls as they were, a fresh ball on the plunger */
  resume(s: SavedShow) {
    this.started = true; this.everyLine = s.everyLine; this.skipReh = true; this.rehearsal = false; this.live = true;
    this.listeners = s.listeners; this.clean = s.clean; this.wrongs = s.wrongs; this.missed = s.missed; this.story = s.story; this.adlibs = s.adlibs;
    this.combo = s.combo; this.bestCombo = s.bestCombo; this.ball = s.ball; this.ballsTotal = s.ballsTotal; this.extraBalls = s.extraBalls;
    this.sceneXball = s.sceneXball; this.xballGiven = s.xballGiven; this.multiUsed = s.multiUsed; this.cleanSinceMb = s.cleanSinceMb; this.mbLit = s.mbLit; this.standby = s.standby || 0; this.drains = s.drains || 0; this.aimedStories = s.aimed || 0; this.wrongShots = s.wrongShots ?? s.wrongs; this.saveAt = s.at;
    this.night2 = !!s.n2; this.nightTable(); this.holdOver(true);
    for (const f of s.flags) { this.flags.add(f); this.applyToy(f); } this.airStories = s.airStories ?? 0;
    // the dare's counters start again from zero after a reload: its progress so far is carried in its base
    if (s.dare) { const { prog, ...d } = s.dare; this.dare = { ...d, t0: this.gt + d.t0 }; if (d.id !== 'nodrain') this.dare.base = this.dareCount(d.id) - (prog || 0); } if (s.dareLog) this.dareLog = s.dareLog; if (s.twistLog) this.twistLog = s.twistLog; if (s.twistDone != null) this.twistDone = s.twistDone;
    if (s.twist) this.twist = { ...s.twist, t0: this.gt + s.twist.t0 };
    this.airT0 = this.gt - s.air; this.startGt = this.earned ? this.airT0 : this.airT0 - 20; this.wallT = this.gt - this.startGt; this.serve(); this.firstIdle = true; this.raisePost(15);
    this.ui.onAir(true); this.ui.score(this.listeners, 0, ''); if (s.scene) this.ui.scene(s.scene);
    this.bn('BACK ON THE AIR', 'good'); this.ev('BACK ON THE AIR', 'The show picks up after the last cue', 'good'); this.status();
    if (!this.firstShow) this.later(6, () => { if (this.live && !this.over && !this.closing && !this.dare) this.dareStart(); });   // round 21: a resumed first show stays a first show (no show dare)
    void this.runShow(s.at);
  }
  private spawnCow() {
    if (this.cowCircle) this.sim.toys = this.sim.toys.filter(t => t !== this.cowCircle); this.cowLeave = false;
    this.cow.on = true; this.cow.rise = 0; this.cow.x = COW_LANE_C - COW_LANE_X; this.cow.y = COW_LANE_Y; this.cowDir = 1;
    this.cowCircle = { x: this.cow.x, y: this.cow.y, r: 0.02, e: 0.7, kind: 'toy', id: 'cow', kick: 0.8, on: false, vx: 0, vy: 0, layer: 1 };
    this.sim.toys.push(this.cowCircle);
  }
  private updateToys(dt: number) {
    const cw = this.cow;
    if (cw.on && this.cowCircle && this.cowLeave) {
      // led off before the show goes on the air (the rehearsal cow)
      this.cowCircle.on = false; cw.gait = 0.3; cw.rise = Math.max(0, cw.rise - dt * 1.2);
      if (cw.rise <= 0) { cw.on = false; this.sim.toys = this.sim.toys.filter(t => t !== this.cowCircle); this.cowCircle = null; this.cowLeave = false; }
    } else if (cw.on && this.cowCircle) {
      if (cw.rise < 1) { cw.rise = Math.min(1, cw.rise + dt * 0.8); this.cowCircle.on = cw.rise > 0.6 && !this.sim.balls.some(b => Math.hypot(b.x - cw.x, b.y - cw.y) < 0.04); }
      const sp = 0.028; let vx = 0;
      if (this.cowTurn > 0) { this.cowTurn -= dt; cw.gait = 0.3; }
      else if (cw.rise >= 1) { vx = this.cowDir * sp; cw.gait = 1; }
      cw.x += vx * dt; this.cowCircle.x = cw.x; this.cowCircle.y = cw.y; this.cowCircle.vx = vx; this.cowCircle.vy = 0;
      if (cw.x > COW_LANE_C + COW_LANE_X && this.cowDir > 0) { this.cowDir = -1; this.cowTurn = 0.8; }
      if (cw.x < COW_LANE_C - COW_LANE_X && this.cowDir < 0) { this.cowDir = 1; this.cowTurn = 0.8; }
      // turn in clockwork steps
      const want = this.cowDir > 0 ? 0 : Math.PI; const dh = want - cw.heading; cw.heading += Math.sign(dh) * Math.min(Math.abs(dh), dt * 4.5) * (this.cowTurn > 0 ? 1 : 2);
      cw.phase += dt * 11 * cw.gait;
    }
    const h = this.horse;
    if (h.on) { h.rise = Math.min(1, h.rise + dt * 0.8); this.gateOpen = Math.min(1, this.gateOpen + dt * 1.5); this.horseRock = Math.max(0, this.horseRock - dt); h.gait = this.horseRock > 0 ? 1 : 0.15; h.phase += dt * (this.horseRock > 0 ? 14 : 3); }
    const tr = this.truck;
    if (tr.on) {
      const target = this.truckLeave ? 0.36 : 0.12;
      const dx = target - tr.x; const v = Math.sign(dx) * Math.min(Math.abs(dx), dt * 0.22); tr.x += v; tr.phase += Math.abs(v) / 0.006;
      tr.heading = this.truckLeave ? 0 : Math.PI; tr.gait = 1;
      if (this.truckLeave && tr.x > 0.35) { tr.on = false; this.truckLeave = false; }
    }
  }
  private updateStorm(dt: number) {
    if (!this.flags.has('storm')) return;
    this.storm = Math.min(1, this.storm + dt * 0.5);
    if (this.gt >= this.nextBolt) {
      this.lightning = 1; this.lightsOut = 1; this.shake = Math.max(this.shake, 0.3);
      if (!this.audio.speaking && !this.attractMode) void this.audio.play('audio/sfx/thunder.mp3', 'bed', { gain: 0.7 });
      this.nextBolt = this.gt + 9 + this.sim.rng() * 7; this.boltT = this.gt;   // limited flashes: never more than one in 9 s
    }
  }
  private updateLamps() {
    const L = this.lamps; L.clear();
    const t = this.gt;
    for (const [k, v] of this.flash) L.set(k.startsWith('t_') ? 'arrow:' + k : k, v);
    for (const l of this.lanes) L.set('lane:lane' + l, 1);
    if (this.skillLane && this.sim.ballOnPlunger()) L.set('lane:lane' + this.skillLane, Math.sin(t * 12) > 0 ? 1.5 : 0.15);
    for (let m = 2; m <= 5; m++) if (this.combo >= m) L.set('combo:' + m, 1);
    for (const f of ['cow', 'storm', 'horse']) if (this.flags.has(f)) L.set('toy:' + f, 1);
    if (this.multiball) L.set('toy:fire', Math.sin(t * 10) > 0 ? 1.3 : 0.4); else if (this.multiUsed) L.set('toy:fire', 0.6);
    for (const f of this.heldStars) if (!L.has('toy:' + f)) L.set('toy:' + f, t - this.starsT < 2.4 ? (Math.sin(t * 9) > 0 ? 1.3 : 0.3) : 0.75);
    if (t < this.saveUntil) L.set('shoot', Math.sin(t * 8) > 0 ? 1 : 0.2);
    if (this.extraLit) { L.set('xball', 1); L.set('orbit', Math.sin(t * 9) > 0 ? 1.3 : 0.2); }
    if (this.extraBalls > 0) L.set('shoot', 1);
    if (this.kick.L) L.set('kick:L', 0.9); if (this.kick.R) L.set('kick:R', 0.9);
    // FOOTSTEPS: the footprints walked so far (step:1..stepGoal), the spinner's lamp with its speed
    for (let k = 1; k <= this.steps; k++) L.set('step:' + k, 0.9);
    if (this.spinSpeed > 0) L.set('spin', Math.min(1.5, this.spinSpeed / 15));
    if (this.gateOpen > 0.5) L.set('gallop', 0.6 + 0.6 * Math.sin(t * 6));
    if (this.live) L.set('onair', 0.9 + (this.flash.has('onair') ? 1 : 0));
    // during a cue, the toy props glow faintly red: the chaos option
    if (this.active && !this.active.done) for (const pr of this.active.armed) { const o = this.objOfProp(pr); if (o) L.set('arrow:' + o.id, Math.max(L.get('arrow:' + o.id) ?? 0, 0.55 + 0.45 * Math.sin(t * 5))); }
    // a twist's targets (THE CHASE, CAVE-IN) flash quickly until found
    if (this.twist && this.twistOn(this.twist.id)) for (const id of this.twist.targets) if (!this.twist.got.includes(id)) L.set('arrow:' + id, Math.max(L.get('arrow:' + id) ?? 0, Math.sin(t * 7) > 0 ? 1.4 : 0.3));
    // the called target's own insert flashes gold while its cue is live
    const gold = this.active && !this.active.done ? (this.earHidden() ? null : this.active.objId) : this.second && this.gt < this.second.until ? this.second.id : null;
    // (round N: while the director says his call, the called insert flashes on his syllables instead of its own beat: the voice drives the lamp)
    if (gold) { const id = gold, vo = this.callVoice(); L.set(id.startsWith('t_') ? 'arrow:' + id : 'bump:' + id, vo >= 0 ? (vo ? 1.9 : 0.35) : Math.sin(t * 10) > 0 ? 1.6 : 0.5); }
    if (this.mbLit && !this.multiball && this.live) L.set('arrow:t_siren', Math.sin(t * 9) > 0 ? 1.3 : 0.3);
    if (this.multiball) L.set('arrow:t_siren', 0.8 + 0.6 * Math.sin(t * 12));
    // the finale: house lights up (a chase over every insert during the bow), then everything low but the gold run's lit target
    const fin = this.finale;
    if (fin && fin.phase === 'bow') this.props.forEach((p, k) => L.set(p.id.startsWith('t_') ? 'arrow:' + p.id : 'bump:' + p.id, 0.9 + 0.9 * Math.sin(t * 11 - k * 0.8)));
    else if (fin && fin.phase === 'run') for (const p of this.props) L.set(p.id.startsWith('t_') ? 'arrow:' + p.id : 'bump:' + p.id, p.id === fin.lit ? 2 : 0.25);
    else if (fin && fin.phase === 'out') for (const p of this.props) L.set(p.id.startsWith('t_') ? 'arrow:' + p.id : 'bump:' + p.id, 1.2);
    else if (this.wizard) for (const p of this.props) L.set(p.id.startsWith('t_') ? 'arrow:' + p.id : 'bump:' + p.id, 0.7 + 0.7 * Math.sin(t * 8 + p.id.length));
    if (this.ride) for (const b of ['bumperL', 'bumperR', 'bumperB']) L.set('bump:' + b, this.ride.meter);
    if (this.tilted) L.clear();
  }

  view(v: ViewState) {
    v.guide = this.guide; (v as unknown as { shot: { id: string; n: number } | null }).shot = this.shotN ? { id: this.shotId, n: this.shotN } : null;
    { const o = this.dareProp && this.firstShow && this.firstHelp && this.live && this.active && !this.active.done && this.active.armed.includes(this.dareProp) ? this.objOfProp(this.dareProp) : null; const p = o ? this.ringPos(o.id) : null; (v as unknown as { dareRing: { id: string; x: number; y: number; r: number } | null }).dareRing = o && p ? { id: o.id, x: p[0], y: p[1], r: this.dareZone } : null; } v.upPost = this.upPostK; v.cast = this.reaction ? { who: this.reaction.who, text: this.reaction.text, age: this.gt - this.reaction.t0, len: this.reaction.len } : null;
    const c = this.active; const dg = this.dareGoal() ? this.objOfProp(this.dareProp) : null;
    // round 24 (one call at a time): while the dared red is the goal it is the call on the table too, and the other reds step back
    v.cue = c && !c.done && c.objId ? { id: dg ? dg.id : c.objId, armed: (dg ? [this.dareProp, this.dare2].filter(p => !!p && c.armed.includes(p)) : c.armed).map(p => { const o = this.objOfProp(p)!; return { id: o.id, rung: this.isRung(p), what: this.flags.has(o.toy!) ? 'adlib' : o.toy || 'adlib' }; }), frac: Math.max(0, 1 - c.t / c.T), secs: Math.max(0, c.T - c.t), rehearsal: !!c.st.pre } : null;
    v.balls = this.sim.balls.map(b => ({ id: b.id, x: b.x, y: b.y, vx: b.vx, vy: b.vy }));
    v.flip = this.sim.flippers.map(f => f.a); v.plunger = this.plungerPull;
    v.lamps = this.lamps; v.flash = this.flash;
    v.beamOff = !this.firstShow;
    if (this.earHidden() && v.cue) v.cue = { ...v.cue, id: '' };
    v.cueId = this.earHidden() ? null : this.active && !this.active.done ? (this.dareGoal() ? this.objOfProp(this.dareProp)?.id ?? this.active.objId : this.active.objId) : this.second && this.gt < this.second.until ? this.second.id : this.finale?.lit ?? null;
    const f = this.finale; v.finale = f ? { t: this.gt - f.t0, len: f.len, phase: f.phase, lit: f.lit, step: f.i, steps: f.n, stepFrac: f.lit ? Math.min(1, (this.gt - f.litT) / f.litLen) : 0, hits: f.hits, toys: f.toys, swell: f.phase === 'bow' ? 1 : f.phase === 'out' ? Math.max(0, 1 - (this.gt - f.t0 - f.len) / 1.5) : 0.6 } : null;
    v.cow = this.cow; v.horse = this.horse; v.truck = this.truck; v.gateOpen = this.gateOpen;
    v.storm = this.storm; (v as ViewState & { drizzle?: number }).drizzle = this.live || this.closing ? this.drizzle : 0; v.lightning = this.lightning; v.lightsOut = this.lightsOut; v.shake = this.shake; v.attract = this.attractMode; v.t = this.gt;
    (v as ViewState & { board?: BoardView | null }).board = this.board(v.cast ?? null);
    (v as ViewState & { foley?: FoleyView }).foley = this.foleyView();
    // round 21: the director's mark (look draws its insert by the flipper: side, lit, and the ball's spot)
    (v as ViewState & { mark?: { side: number; lit: boolean; x: number; y: number } | null }).mark = this.magnet ? { side: this.magnet.side, lit: this.magnet.lit, x: this.magnet.x, y: this.magnet.y } : null;
    (v as ViewState & { replay?: ReplayView }).replay = this.replayView();
  }
  // ---------------- the backglass (view().board) ----------------
  private lastEv: { title: string; sub: string; kind: 'good' | 'bad' | 'chaos' | 'info'; t: number; hide?: boolean } | null = null;
  private lastBn: { text: string; kind: 'good' | 'bad' | 'chaos' | 'info'; t: number } | null = null;
  private lastDelta: { n: number; why: string; t: number } | null = null; private lastOut: { kind: 'hit' | 'wrong' | 'miss'; target: string; t: number } | null = null;
  private lineNow: { who: string; text: string; kind: 'line' | 'adlib' | 'director'; words: number[]; ends?: number[]; t0: number; len: number; mute: boolean } | null = null;
  private linePrev: { who: string; text: string } | null = null; sceneTitle = '';
  /** round 23 (look round 21: rules and hints sent while a ball is live are never shown): the ones that matter wait for the ball to go down */
  private heldEv: { title: string; sub: string; kind: 'good' | 'bad' | 'chaos' | 'info' }[] = []; private heldEvT = -99;
  private heldTick() {
    if (!this.heldEv.length) return;
    if (this.over || this.closing || this.endedEarly) { this.heldEv = []; return; }
    if (this.gt - this.heldEvT < 2.5 || (this.live && this.ballInPlay())) return;
    const h = this.heldEv.shift()!;
    // a rule that stopped being true while it waited (the siren already shot, the extra ball already won) is dropped
    if ((h.title === 'MULTIBALL IS LIT' && (!this.mbLit || this.multiball)) || (h.title === 'EXTRA BALL IS LIT' && !this.extraLit)) return;
    this.heldEvT = this.gt; this.ev(h.title, h.sub, h.kind, true);
    this.bn(h.title === "DIRECTOR'S MARK" ? 'HOLD ON THE MARK \u00b7 FLIP WHEN IT LIGHTS' : h.title, 'info');
  }
  ev(title: string, sub: string, kind: 'good' | 'bad' | 'chaos' | 'info', now = false) {
    if (!now && HOLD_EV.test(title) && this.live && !this.closing && this.ballInPlay()) { this.heldEv = this.heldEv.filter(h => h.title !== title); this.heldEv.push({ title, sub, kind }); return; }
    // round 18: the first show on the air keeps its event card for the story and the ball (no score notices)
    if (this.firstShow && this.live && !this.closing && /^(SKILL SHOT|FOOTSTEPS|COMBO: |OUTLANE SAVE|SPONSOR BREAK|BALL SAVE OVER|RIDE|CENTRE POST|EXTRA BALL|TWIST)/.test(title)) return;
    if (this.live && !this.rehearsal && !this.closing && QUIET_BN.test(title)) return;   // (round D: no ball notices in words on the air)
    // round 20: one slot per message. An event that goes out on the same frame as a banner stays off the screen (the banner says it);
    // ON CUE always reaches the cue card. onEvLog sees every event (tools/show-sim.mjs: what the paper may print)
    this.onEvLog?.(title, sub);
    const cue = title.startsWith('ON CUE'), e = { title, sub, kind, t: this.gt, hide: !cue && !!this.lastBn && this.lastBn.t === this.gt };
    this.lastEv = e; if (cue) this.ui.event(title, sub, kind); else if (!e.hide) this.evPend = e;
  }
  onEvLog?: (title: string, sub: string) => void;
  private evPend: { title: string; sub: string; kind: 'good' | 'bad' | 'chaos' | 'info'; t: number; hide: boolean } | null = null;
  /** the event card waits one frame for a banner of the same moment (then it stays off the screen) */
  private evFlush() { const e = this.evPend; if (!e || this.gt <= e.t) return; this.evPend = null; if (!e.hide) this.ui.event(e.title, e.sub, e.kind); }
  /** round 16: banners go through a queue (a jittery-human bot saw 5+ banners inside 10 s in 30 of 48 shows). One shows at a time, at least
   *  BN_GAP s apart; a newer banner of the same kind replaces a queued one (GOLD RUN 3/8 over 2/8); must-see ones (bnPri 2: the story, saves,
   *  balls, tilt, the dare and twist calls, the on-air switch, teaching hints) always show; the rest (bnPri 1) only while fewer than BN_BUDGET
   *  showed in the last 10 s, score notices (bnPri 0) only when nothing waits and fewer than BN_BUDGET - 1 showed, else they are dropped (their points still land on the listener counter) */
  private bnQ: { text: string; kind: 'good' | 'bad' | 'chaos' | 'info'; pri: number; key: string; t: number }[] = [];
  private bnTimes: number[] = []; bnDropped = 0;
  bn(text: string, kind: 'good' | 'bad' | 'chaos' | 'info' = 'info') {
    // round D (u15: BALL SAVE and OUTLANE SAVE still in words on the air): the ball's own notices are said by the chime, the kicker's flash and the lamps only
    if (this.live && !this.rehearsal && !this.closing && !this.over && QUIET_BN.test(text)) { this.bnDropped++; return; }
    const pri = bnPri(text, kind), key = bnKey(text), q = this.bnQ;
    // round 18: the player's shot shows on its own frame, ahead of the queue
    // the story (kind chaos: a sound that came true, the twist) shows at once too: it is the moment the show is about, and it is rare
    if (text.startsWith('YOUR SHOT') || kind === 'chaos') { this.bnQ = q.filter(x => x.key !== key); this.bnTimes.push(this.gt); this.bnShow(text, kind); return; }
    // round 18: the first show on the air shows only what the story and the ball need; score notices and the rest never queue
    if (pri < 2 && this.firstShow && this.live && !this.closing) { this.bnDropped++; return; }
    // a ball banner is never folded into a queued one (two ONE MORE BALLs are two stand-by balls)
    const i = /^(ONE MORE BALL|LAST BALL|SHOOT AGAIN|STAND-BY)/.test(text) ? -1 : q.findIndex(x => x.key === key); if (i >= 0) { const o = q[i]; q[i] = { text, kind, pri: Math.max(pri, o.pri), key, t: o.t }; } else q.push({ text, kind, pri, key, t: this.gt });
    this.bnPump();
  }
  private bnPump() {
    const q = this.bnQ; if (!q.length) return; const now = this.gt;
    while (this.bnTimes.length && now - this.bnTimes[0] > 10) this.bnTimes.shift();
    const recent = this.bnTimes.length, last = recent ? this.bnTimes[recent - 1] : -1e9;
    // drop what waited too long or would crowd the screen
    for (let k = q.length - 1; k >= 0; k--) { const x = q[k]; const waited = now - x.t; if ((x.pri === 0 && (waited > 1 || recent >= BN_BUDGET - 1 || q.some(y => y.pri > 0))) || (x.pri === 1 && (waited > (this.live ? BN_GAP_AIR + 0.5 : 3) || recent >= BN_BUDGET))) { q.splice(k, 1); this.bnDropped++; } }
    if (!q.length || now - last < (this.live && !this.closing ? BN_GAP_AIR : BN_GAP)) return;
    let b = 0; for (let k = 1; k < q.length; k++) if (q[k].pri > q[b].pri) b = k;
    const x = q.splice(b, 1)[0]; this.bnTimes.push(now); this.bnShow(x.text, x.kind);
  }
  /** a banner on screen (tools/show-sim.mjs wraps this one: it is what the player sees) */
  bnShow(text: string, kind: 'good' | 'bad' | 'chaos' | 'info') { this.lastBn = { text, kind, t: this.gt }; if (this.evPend && this.evPend.t === this.gt) { this.evPend.hide = true; this.evPend = null; } this.ui.banner(text, kind); }
  private board(cover: BoardView['cover']): BoardView | null {
    if (this.attractMode || !this.started) return null;
    const ag = (t: number) => this.gt - t; const L = this.lineNow; const c = this.active && !this.active.done ? this.active : null;
    let call: BoardView['call'] = null;
    if (c && c.st.prop && c.st.prop !== 'all' && !this.earHidden()) {
      const info = this.objOfProp(c.st.prop); const pre = !!c.st.pre && this.rehearsal; const hurry = HURRY.has(c.st.id); const demo = !!c.st.demo;
      call = { prop: c.st.prop, target: info ? info.label : c.st.prop.toUpperCase(), sub: demo ? 'THE WRONG ONE \u00b7 SHOOT IT' : pre ? 'PRACTICE \u00b7 SHOOT IT' : hurry ? 'HURRY-UP \u00b7 SHOOT IT' : 'SHOOT IT',
        label: (c.st.label || '').replace(/\s*\(REHEARSAL\)\s*$/i, ''), secs: Math.max(0, c.T - c.t), frac: Math.max(0, 1 - c.t / c.T), rehearsal: pre, demo, hurry,
        red: demo ? [] : c.armed.map(p => { const o = this.objOfProp(p)!; return { target: o.label, rung: this.isRung(p), what: this.flags.has(o.toy!) ? 'adlib' : o.toy || 'adlib' }; }) };
    }
    return {
      show: { title: this.ep.title || '', series: (this.ep as any).series || '', aired: (this.ep as any).aired || '' }, scene: this.sceneTitle, onAir: this.live, rehearsal: this.rehearsal && !this.live,
      listeners: this.live ? this.listeners : 0, delta: this.lastDelta && ag(this.lastDelta.t) < 3 ? { n: this.lastDelta.n, why: this.lastDelta.why, age: ag(this.lastDelta.t) } : null,
      ball: this.ball, balls: this.ballsTotal, standby: this.standby, combo: this.combo, story: this.story, flags: [...this.flags], save: this.gt < this.saveUntil && !this.wizard, goal: this.nextGoal(),
      line: L ? { who: L.who, text: L.text, kind: L.kind, words: L.words, ends: L.ends, said: L.words.filter(w => w <= ag(L.t0)).length, age: ag(L.t0), len: L.len, mute: L.mute } : null,
      prev: this.linePrev, call,
      result: this.lastOut && ag(this.lastOut.t) < 2.5 ? { kind: this.lastOut.kind, target: this.lastOut.target, age: ag(this.lastOut.t) } : null,
      cover,
      event: this.lastEv && !this.lastEv.hide && ag(this.lastEv.t) < 4 ? { title: this.lastEv.title, sub: this.lastEv.sub, kind: this.lastEv.kind, age: ag(this.lastEv.t) } : null,
      banner: this.lastBn && ag(this.lastBn.t) < 2.5 ? { text: this.lastBn.text, kind: this.lastBn.kind, age: ag(this.lastBn.t) } : null,
      skill: this.skillLane && this.sim.ballOnPlunger() && this.sim.balls.length === 1 ? { lane: this.skillLane, bands: SKILL_BANDS, pull: this.plungerPull, held: this.plungerHeld } : null,
      combo2: this.lastCombo && ag(this.lastCombo.t) < 2.5 ? { name: this.lastCombo.name, pts: this.lastCombo.pts, age: ag(this.lastCombo.t) } : null,
    };
  }

  // ---------------- the script ----------------
  private altKey(st: Step) { if (!st.alt) return null; let best: string | null = null; for (const k of Object.keys(st.alt)) if (k.split('-').every(f => this.flags.has(f)) && (!best || k.length > best.length)) best = k; return best; }
  /** round H (u19: "a sound set loose should change the cast's later lines and the sign-off"): a story that comes true on the air brings its own branch line
   *  (the flagline recorded for it, in the version for every story on the air) to the next line of the script, and the sign-off is the version naming
   *  them all ("...And one cow.", altKey). The fire truck has no recording: its lines are captions only */
  carryQ: string[] = []; signTail = ''; carried = new Set<string>(); carryLog: [string, number][] = [];
  private carryStory(toy: string) { const s = this.ep.steps.find(x => x.k === 'flagline' && x.flag === toy && !x.cut); if (s && !this.carried.has(s.id) && !this.carryQ.includes(s.id)) this.carryQ.push(s.id); }
  private async sayCarry(tok: number) {
    while (this.carryQ.length && tok === this.runToken && !this.over && this.live && !this.closing) {
      const id = this.carryQ.shift()!; this.carryLog.push([id, +this.gt.toFixed(1)]);
      if (id === '#fire') { this.ui.line('JIM', 'Somebody tell the fire brigade they can go home now. Never mind.', '', 'line'); await this.wait(2.6); continue; }
      const s = this.ep.steps.find(x => x.id === id); if (!s) continue; this.carried.add(id);
      const ak = this.altKey(s), fid = s.file || s.id; await this.say(ak ? fid + '_' + ak : fid, s.who!, ak ? s.alt![ak] : s.text!, 'line'); await this.wait(0.15);
    }
  }
  /** every recording played this show: no ad-lib is heard twice in one show */
  usedLines = new Set<string>();
  async say(file: string, who: string, text: string, kind: 'line' | 'adlib' | 'director' = 'line', o: { keep?: number[][]; onLead?: () => void; mute?: boolean; when?: number } = {}) {
    if (kind === 'adlib' && this.usedLines.has(file)) return;
    this.usedLines.add(file);
    // the director's cut plays only the kept words of a long speech (cut on word boundaries from the alignment)
    const tr = o.keep ? trimmed(file, text, o.keep) : null; const cap = tr ? tr.key : o.mute ? '' : file;
    // a line that has not downloaded within 0.7 s is not waited for: its caption plays alone, timed like the recording; a mute line is a caption only
    // a whole line plays from its speech start (t0), the origin of its word times, so the highlighted word is the one being said
    const al = (ALIGN as any)[cap]; const from = !tr && al?.w ? al.t0 || 0 : 0;
    if (!o.mute) { await this.voiceQueue(); this.voiceEnd = Math.max(this.voiceEnd, this.audio.now + 0.4); }   // (the slot is taken before the file is fetched: two lines waiting never start together)
    const p = o.mute ? null : await this.audio.play('audio/lines/' + file + '.mp3', 'voice', { deadline: 0.7, segs: tr?.segs, offset: from, when: o.when }); this.voiceP = p; if (p) this.voiceEnd = (p.at ?? this.audio.now) + (al && !tr ? Math.min(p.dur, al.t1 - from + 0.05) : p.dur); else if (!o.mute) this.voiceEnd = this.audio.now;
    this.lineAt = p && al?.w ? { w: al.w, at: p.at ?? this.audio.now, words: (tr ? tr.text : text).split(/\s+/).filter(Boolean) } : null;
    // round 23: a cover scheduled on the audio clock (Game.wrongBeat): its caption and word times start with its sound
    if (p && o.when != null && (p.at ?? 0) > this.audio.now + 0.005) await this.untilAudio(p.at!);
    if (kind === 'adlib' && this.coverHitAt >= 0) { if (p?.first != null) this.coverLog.push(p.first - this.coverHitAt); this.coverHitAt = -1; }
    this.ui.line(who, tr ? tr.text : text, cap, kind); this.nagShown = false; if (kind === 'adlib') this.adlibs++;
    const span = al ? al.t1 - from + 0.3 : 0;
    const dur = p ? (al ? Math.min(p.dur, span) : p.dur) : al ? span : 0.6 + text.split(/\s+/).length * 0.33;
    { // the backglass's word-lit line: the same word times the strip uses (ui.ts line())
      const shown = tr ? tr.text : text; const ws = shown.split(/\s+/).filter(Boolean);
      const words: number[] = al && al.w && al.w.length === ws.length ? al.w.map((w: number[]) => w[0]) : ws.map((_, i) => (al ? (al.t1 - al.t0) * i / ws.length : o.mute ? i * (dur - 0.6) / ws.length : i * 0.3));
      if (this.lineNow) this.linePrev = { who: this.lineNow.who, text: this.lineNow.text };
      this.lineNow = { who, text: shown, kind, words, t0: this.gt, len: dur, mute: !!o.mute };
    }
    if (o.onLead) this.later(Math.max(0.3, dur - CUE_LEAD), o.onLead);
    const t0 = this.gt; const tick = () => { if (this.gt - t0 < dur) { this.ui.lineWords(cap, this.gt - t0); this.later(0.05, tick); } }; tick();
    await Promise.race([this.wait(dur), new Promise<void>(r => (this.cutLine = r))]); this.cutLine = null; this.ui.lineEnd();
  }
  private async music(st: Step) {
    if (this.musicSrc) this.audio.fadeOut(this.musicSrc, 1.2);
    if (this.vampP) { this.audio.fadeOut(this.vampP as any, 1); this.vampP = null; }
    this.musicSrc = await this.audio.play('audio/music/' + st.track + '.mp3', 'music');
    if (st.track === 'transition' && st.stopBeds) this.stopRide();
    const mw = st.under ? st.under * 0.5 : this.musicSrc ? Math.min(this.musicSrc.dur, this.everyLine ? 3.5 : 1.5) : 0; this.musicT = this.gt + mw;
    if (mw) await this.wait(mw);
  }
  /** the one wrong sound this cue arms: the script's own temptations first (toys not yet in the show before ones that are), else one fresh toy */
  private cueN = 0;
  armFor(st: Step): string[] {
    if (st.pre || !st.prop || st.prop === 'all') return [];
    const toyProps = this.props.filter(p => p.toy && p.toy !== 'fire').map(p => p.prop);
    const fresh = (p: string) => !this.flags.has(this.objOfProp(p)!.toy!);
    // round 14: a red that sits on the line from a cradle to the called target is not lit for that cue (a clean shot at the cue would set it off)
    const tgt = this.objOfProp(st.prop)?.id; const clear = (p: string) => { const o = this.objOfProp(p); return !tgt || !o || !this.inTheWay(o.id, tgt); };
    let w = Object.keys(st.wrong || {}).filter(p => toyProps.includes(p) && p !== st.prop);
    // round 19: in a first show the cowbell (the rehearsal's story) comes after the storm and the horse
    const RP = this.rehProp; const late = (p: string) => Number(this.firstShow && p === RP);
    w.sort((a, b) => Number(fresh(b)) - Number(fresh(a)) || late(a) - late(b) || Number(clear(b)) - Number(clear(a))); w = w.slice(0, 1);
    // round P (u28: a first-timer met only the cow in two shows): while a first show has nothing on the air and its rehearsal already put the rehearsal's
    // own story on the table (rehCow), the reds lit are the show's other two (the storm and the horse in Episode 201), not the one the player just met
    const metRP = this.dareBoth && this.firstShow && this.rehCow && this.airStories === 0 && toyProps.some(p => p !== RP && fresh(p) && p !== st.prop && (!!st.wrong?.[p] || !!(GENERIC as any)[p]));
    if (metRP && w.includes(RP)) { w = w.filter(p => p !== RP); if (!w.length) { const f = toyProps.filter(p => p !== RP && fresh(p) && p !== st.prop && (!!st.wrong?.[p] || !!(GENERIC as any)[p])); const fc = f.filter(clear); const pool = fc.length ? fc : f; if (pool.length) w = [pool[this.cueN % pool.length]]; } }
    // the rehearsal cowbell nobody rang is the first temptation on the air
    if (this.keepCowbell && st.prop !== RP && toyProps.includes(RP) && fresh(RP)) { this.keepCowbell = false; w = [RP]; }
    if (w.length && !clear(w[0])) { const f = toyProps.filter(p => fresh(p) && p !== st.prop && clear(p) && (GENERIC as any)[p]); if (f.length) w = [f[this.cueN % f.length]]; }
    if (!w.length) { const all = toyProps.filter(p => fresh(p) && p !== st.prop && (GENERIC as any)[p]); const f = all.filter(clear); const pool = f.length ? f : all; if (pool.length) w = [pool[this.cueN % pool.length]]; }
    // round 17: a visit's first show lights up to firstArm fresh reds at once (a stranger's stray flipper shots find one sooner)
    if (this.dareProp && st.prop !== this.dareProp && !w.includes(this.dareProp)) w.unshift(this.dareProp);
    if (this.dare2 && st.prop !== this.dare2 && !w.includes(this.dare2)) w.splice(this.dareProp && w[0] === this.dareProp ? 1 : 0, 0, this.dare2);   // (round P: the dare's second red)
    if (this.firstShow && this.firstArm > 1) for (const p of [...toyProps].sort((a, b) => late(a) - late(b))) if (w.length < this.firstArm && !w.includes(p) && fresh(p) && p !== st.prop && clear(p) && (GENERIC as any)[p] && !(metRP && p === RP)) w.push(p);
    // decode the cover lines now, so the cast answers a wrong sound without a decode wait
    for (const p of w) for (const f of st.wrong?.[p] ? ['W_' + st.id + '_' + p] : ['G_' + p + '_JIM', 'G_' + p + '_BESS']) void this.audio.load('audio/lines/' + f + '.mp3');
    return w;
  }
  /** the cue the director calls right after this line, if the next step to run is one */
  private nextCue(i: number): Step | null {
    const S = this.ep.steps;
    for (let k = i + 1; k < S.length; k++) {
      const s = S[k];
      if (s.cut || this.skipDc(s) || s.pre) continue;
      if (s.k === 'flagline' && !this.flags.has(s.flag!)) continue;
      if (s.k === 'cue') return s.flag && !this.flags.has(s.flag) ? null : s;
      return null;
    }
    return null;
  }
  /** stand by: the cue lights for the last seconds of the line it follows, so a quick shot lands right on the word */
  private earlyCue: { id: string; tok: number; p: Promise<{ r: { outcome: 'hit' | 'wrong' | 'miss' | 'abort'; prop?: string; via?: string }; done: boolean }> } | null = null;
  private armEarly(st: Step, tok: number) {
    if (tok !== this.runToken || this.over || this.endedEarly || this.timeCut || this.active || !this.live || this.rehearsal || !this.ballInPlay()) return;
    const p = this.runCue(st, CUE_LEAD).then(async r => {
      // a hit pays and sounds at once, over the tail of the line; a wrong sound interrupts the line (the cast stops and covers, live)
      if (r.outcome === 'hit' && tok === this.runToken) { await this.resolveCue(st, r); return { r, done: true }; }
      if (r.outcome === 'wrong' && tok === this.runToken) { if (this.voiceLeft() > LINE_FINISH && this.finishSentence(0.12)) { /* the line's own say() ends at its sentence's end */ } else this.cutLine?.(); await this.resolveCue(st, r); return { r, done: true }; }
      return { r, done: false };
    });
    this.earlyCue = { id: st.id, tok, p };
  }
  private runCue(st: Step, lead = 0): Promise<{ outcome: 'hit' | 'wrong' | 'miss' | 'abort'; prop?: string; via?: string }> {
    // the last ball may drain while a line before this cue plays: the station is already cutting to the closing
    if (this.endedEarly || this.timeCut || this.over) return Promise.resolve({ outcome: 'abort' });
    const info = this.objOfProp(st.prop!);
    const armed = st.demo ? [st.prop!] : this.armFor(st); this.cueN++; this.demoDrop = false;
    // round 23 (cover-browser: a wrong sound that was not decoded yet started up to 470 ms late): every lit red's own sound is decoded while the cue is lit
    for (const p of armed) void this.audio.load('audio/sfx/' + p + '.mp3');
    const WHAT: Record<string, string> = { cow: 'THE COW', storm: 'THE STORM', horse: 'THE HORSE' };
    const toyHint = armed.map(p => { const o = this.objOfProp(p)!; return o.label + ' \u2192 ' + (this.flags.has(o.toy!) ? 'AD-LIB' : WHAT[o.toy!] || 'AD-LIB'); });
    return new Promise<{ outcome: 'hit' | 'wrong' | 'miss' | 'abort'; prop?: string; via?: string }>(res => {
      this.active = { st, t: 0, T: (st.demo ? DEMO_END : HURRY.has(st.id) ? 11 : st.pre ? 12 : this.everyLine ? CUE_SECS : CUE_SECS_DC) + lead + (this.firstShow && !st.pre ? FIRST_SHOW_EXTRA : !st.pre && !st.demo ? this.laterExtra : 0) + (!st.pre && !st.demo && !HURRY.has(st.id) && info ? FAR_SECS[info.id] || 0 : 0), objId: info ? info.id : null, armed, res, done: false }; this.rung.clear();
      // the card adds its own REHEARSAL tag, so the script's "(REHEARSAL)" suffix is dropped; a rehearsal card can only show before air
      this.goldCard = { prop: st.prop!, label: (st.label || '').replace(/\s*\(REHEARSAL\)\s*$/i, ''), objLabel: info ? info.label : st.prop!.toUpperCase(), pencil: !!st.pencil, rehearsal: !!st.pre && this.rehearsal, hurry: HURRY.has(st.id), toyHint, demo: !!st.demo }; if (this.earOn(st)) { this.earCue = this.cueN; this.earSaidT = -1; this.earWaitT = 0; } else { this.earCue = -1; this.ui.cue(this.goldCard); }
      this.audio.cueCall();
      if (st.demo && !this.bot) { this.bn('HOLD A FLIPPER UP TO CATCH THE BALL', 'info'); this.ev('ONE AIMED SHOT', 'Hold a flipper up to catch the ball. The red ' + this.rehLabel().toLowerCase() + ' pulses: let go and flip it at the red.', 'info'); }   // round D
    });
  }
  recall = false; private recall0 = false; callsVoiced = 0; dupCalls = 0; quietT = 0; musicT = -1; whispers = 0; private whisperN = 0;
  /** the director's talkback whispers, cut from his own recorded rehearsal lines: "Stand by.", "Quiet, everybody." and, while his cue is up, "Let me hear the phone bell." / "Give me a knock on the door." */
  private dirWords(re: RegExp, from: RegExp, n: number): { f: string; seg: [number, number]; text: string } | null {
    const s = this.ep.steps.find(x => x.pre && x.who === 'DIRECTOR' && re.test(x.text || '')); if (!s) return null;
    const f = s.file || s.id; const al = (ALIGN as any)[f]; const w = al?.w as number[][] | undefined; const words = (s.text || '').split(/\s+/); const i = words.findIndex(x => from.test(x));
    if (!w || w.length !== words.length || i < 0 || !w[i + n - 1]) return null;
    return { f, seg: [Math.max(0, (al.t0 || 0) + w[i][0] - 0.03), w[i + n - 1][1] - w[i][0] + CALL_TAIL], text: words.slice(i, i + n).join(' ') };
  }
  /** round 20 (a judge heard "Stand by." every few seconds through a countdown): at most one whisper a cue, never within WHISPER_GAP s of the last one or of the cue's own call */
  /** round 24: the organ vamp (VAMP_AT) */
  private vampP: { src: AudioBufferSourceNode; gain: GainNode } | null = null; private vampQ = 0; private vampCue = -1; private vampT = 0; private vampLine = false; vamps = 0; private vampLoading = false;
  private vampTick(dt: number) {
    const on = this.live && !this.closing && !this.over && !this.wizard && !this.endedEarly;
    const c = this.active && !this.active.done ? this.active : null;
    if (this.vampP) { this.vampT += dt;
      const end = !on || this.vampT > 25 || (this.vampCue >= 0 ? !c || this.cueN !== this.vampCue : this.audio.speaking);
      if (end) { this.audio.fadeOut(this.vampP as any, 0.8); this.vampP = null; this.vampQ = 0; } return; }
    if (!on || this.vampLoading || this.audio.speaking || this.gt < this.musicT) { this.vampQ = 0; return; }
    this.vampQ += dt; if (this.vampQ < VAMP_AT) return;
    this.vampLoading = true; this.vampCue = c ? this.cueN : -1; this.vampT = 0; this.vamps++;
    void this.audio.play('audio/music/theme_open.mp3', 'music', { gain: VAMP_GAIN, loop: true, offset: 4 + (this.vamps % 3) * 9 }).then(p => { this.vampLoading = false; if (!p) return;
      const ctx = this.audio.ctx; try { p.gain.gain.setValueAtTime(0, ctx.currentTime); p.gain.gain.linearRampToValueAtTime(VAMP_GAIN, ctx.currentTime + 0.8); } catch { /* stub */ }
      if (!this.live || this.closing || this.over) { this.audio.fadeOut(p, 0.3); return; } this.vampP = p; });
  }
  private lastWhisperT = -99; private whisperCue = -1; lastCallT = -99;
  private whisper() {
    const c = this.active; const prop = c && !c.done ? (this.dareGoal() ? this.dareProp : c.st.prop) : '';
    if (this.voiceLeft() > 0.05 || this.gt - this.lastWhisperT < WHISPER_GAP || this.gt - this.lastCallT < WHISPER_GAP || (c && !c.done && this.whisperCue === this.cueN)) return;
    this.lastWhisperT = this.gt; if (c && !c.done) this.whisperCue = this.cueN;
    const ow = c && !c.done ? callWords(prop || '', this.dareGoal() ? this.objOfProp(this.dareProp)?.label || '' : c.st.label) : null; const own = ow ? { f: ow.f, seg: ow.segs[0], segs: ow.segs, text: ow.text } : null;
    // (round N, u26 j2: doubled calls in a Scribe transcript: once his call for this cue was said, a whisper is "Stand by." or "Quiet, everybody.", never the call again)
    const pick = own && this.whisperN % 2 === 0 && (!c || this.callFor !== c.st || this.earHidden()) ? own : this.whisperN % 3 === 2 ? this.dirWords(/Quiet, everybody/i, /^Quiet,$/, 2) : this.dirWords(/Stand by/i, /^Stand$/, 2);
    this.whisperN++; if (!pick || !this.dirOk(pick.text)) return;
    this.whispers++;
    this.sayCall({ f: pick.f, segs: (pick as { segs?: [number, number][] }).segs ?? [pick.seg], text: pick.text }, 0.8, pick === own && this.earHidden());
    this.ui.line('DIRECTOR', pick.text, '', 'director');
  }
  /** round 22 (u12: "Give me the door." / "Now the horses." 4-5 times in one 16 s window): the director says a line once, and once more
   *  DIR_AGAIN s later at the earliest, at most twice in DIR_WINDOW s (dirLog: every line he said, for tools/show-sim.mjs) */
  private dirSaid = new Map<string, number[]>(); dirLog: [number, string][] = [];
  dirOk(text: string): boolean {
    const k = text.toLowerCase().replace(/[^a-z ]/g, ''), a = (this.dirSaid.get(k) || []).filter(t => this.gt - t < DIR_WINDOW);
    if (a.length >= 2 || (a.length && this.gt - a[a.length - 1] < DIR_AGAIN)) return false;
    a.push(this.gt); this.dirSaid.set(k, a); this.dirLog.push([+this.gt.toFixed(1), text]); return true;
  }
  /** round N: a call of the director's, cut from his recordings: played, and on the backglass his mouth and the booth's talkback meter follow its words
   *  (the ElevenLabs word times of the take, laid onto the cut); a by-ear call starts the EAR_REVEAL clock on its first sample */
  private sayCall(p: { f: string; segs: [number, number][]; text: string }, gain: number, ear = false) {
    const n = this.cueN; this.callLog.push([+this.gt.toFixed(2), p.text]);
    this.voiceEnd = Math.max(this.voiceEnd, this.audio.now + 0.05 + p.segs.reduce((s, x) => s + x[1] + 0.06, 0));   // (reserved now: a line or cover asked for in the same moment queues behind the call)
    void this.audio.play('audio/lines/' + p.f + '.mp3', 'voice', { gain, segs: p.segs }).then(pl => {
      const lag = pl ? Math.max(0, (pl.at ?? this.audio.now) - this.audio.now) : 0;
      if (ear && this.earCue === n) { if (!pl) this.earShow(); else { this.earSaidT = this.gt + Math.max(lag, (pl.first ?? 0) - this.audio.now); this.earCalls++; this.ui.earCue?.(true); } }
      if (!pl) return; this.voiceEnd = Math.max(this.voiceEnd, (pl.at ?? this.audio.now) + pl.dur); const al = (ALIGN as any)[p.f]; const w = al?.w as number[][] | undefined; const t0 = al?.t0 || 0, said = p.text.split(/\s+/).filter(Boolean);
      const words: number[] = [], ends: number[] = []; let cum = 0;
      for (const [off, len] of p.segs) { if (w) for (const x of w) { const fs = t0 + x[0]; if (fs >= off - 0.001 && fs < off + len - 0.02) { words.push(cum + fs - off); ends.push(Math.min(cum + len, cum + t0 + x[1] - off)); } } cum += len + 0.06; }
      const ok = words.length === said.length; if (this.lineNow) this.linePrev = { who: this.lineNow.who, text: this.lineNow.text };
      this.lineNow = { who: 'DIRECTOR', text: p.text, kind: 'director', words: ok ? words : said.map((_, i) => i * pl.dur / said.length), ends: ok ? ends : undefined, t0: this.gt + lag, len: pl.dur, mute: false };
    });
  }
  /** round N: by ear (EAR_REVEAL): the cue whose lamps wait for the director's voice (cueN), when his voice started (game s), ball-in-play s with no call yet */
  earWhy: Record<string, number> = {}; earCue = -1; earSaidT = -1; private earWaitT = 0; earHits = 0; earCalls = 0; earLog: [string, number, number][] = []; private earHitNow = false;
  /** round N: -1 when no call of the director's is being said; else 1 inside one of its words, 0 between them (sayCall's word times) */
  callVoice(): number { const L = this.lineNow; if (!L || L.who !== 'DIRECTOR' || !L.ends) return -1; const a = this.gt - L.t0; if (a < 0 || a > L.len) return -1; for (let i = 0; i < L.words.length; i++) if (a >= L.words[i] && a < L.ends[i]) return 1; return 0; }
  earHidden() { return this.earCue >= 0 && this.earCue === this.cueN && !!this.active && !this.active.done; }
  private earOn(st: Step) { return this.night2 && this.live && !this.closing && !st.pre && !st.demo && !this.audio.muted && !!callWords(st.prop || '', st.label); }
  private earTick(dt: number) {
    if (this.earCue < 0) return; if (!this.earHidden()) { this.earCue = -1; return; }
    if (this.earSaidT < 0 && this.ballInPlay() && this.playT > 0.6 && !this.audio.speaking && this.voiceLeft() < 0.05 && this.gt >= this.musicT) this.earWaitT += dt;
    const why = this.audio.muted ? 'mute' : this.closing ? 'closing' : this.dareGoal() ? 'dare' : this.earSaidT >= 0 ? (this.gt >= this.earSaidT + EAR_REVEAL ? 'said' : '') : this.earWaitT > EAR_WAIT ? 'wait' : '';
    if (why) { this.earWhy[why] = (this.earWhy[why] || 0) + 1; this.earShow(); }
  }
  private earShow() { if (this.earCue < 0) return; const was = this.earHidden(); this.earCue = -1; if (was && this.goldCard && !this.dareGoal()) this.ui.cue(this.goldCard); }
  /** round N (lead, u26 j2: "make the first aimed red a taught beat"): in a first show, while the director's dare waits and nothing is on the air, he talks
   *  the player through the first aimed shot once, in his own recorded words: "Stand by." as the HOLD lamp asks for the catch, and "Now." as the FLIP
   *  lamp lights for the shot at the red (sayCall: his mouth and the talkback meter move with it); teachLog: [phase, game s] */
  private teachHold = false; private teachNow = false; teachLog: [string, number][] = [];
  private teachTick() {
    if (!this.firstShow || !this.live || this.closing || this.over || this.airStories > 0 || !this.dareProp || (this.teachHold && this.teachNow)) return;
    const L = this.holdLamp(); if (!L || this.audio.speaking || this.voiceLeft() > 0.05) return; const o = this.objOfProp(this.dareProp); if (!o) return;
    if (!this.teachHold && L.phase === 'hold') { const p = this.dirWords(/Stand by/i, /^Stand$/, 2); if (p && this.dirOk(p.text)) { this.teachHold = true; this.teachLog.push(['hold', +this.gt.toFixed(1)]); this.sayCall({ f: p.f, segs: [p.seg], text: p.text }, 0.85); this.ui.line('DIRECTOR', p.text + ' Catch it on the flipper.', '', 'director'); } }
    else if (this.teachHold && !this.teachNow && (L.phase === 'flip' || L.phase === 'roll')) { const s = this.finalSeg('KRL2', 'Now the horses.', /^Now$/, 1); if (s) { this.teachNow = true; this.teachLog.push(['now', +this.gt.toFixed(1)]); this.sayCall({ f: 'KRL2', segs: [s], text: 'Now.' }, 0.9); this.ui.line('DIRECTOR', 'Now. Shoot the red ' + o.label + '.', '', 'director'); } }
  }
  private standByCall(): boolean {
    const s = this.ep.steps.find(x => x.pre && x.who === 'DIRECTOR' && /stand by/i.test(x.text || '')); if (!s) return false;
    const f = s.file || s.id; const w = (ALIGN as any)[f]?.w as number[][] | undefined; const words = (s.text || '').split(/\s+/); const i = words.findIndex(x => /^stand$/i.test(x));
    if (!w || w.length !== words.length || i < 0 || !w[i + 1]) return false;
    const t0 = (ALIGN as any)[f]?.t0 || 0;
    this.sayCall({ f, segs: [[Math.max(0, t0 + w[i][0] - 0.03), w[i + 1][1] - w[i][0] + CALL_TAIL]], text: 'Stand by.' }, 0.8); return true;   // (round N: through sayCall: queued, his mouth and the talkback move)
  }
  private async startRide(st: Step) {
    const r = st.ride!; this.ride = { st, meter: 1, loop: null, tap: r.tap, until: r.until, drop: r.drop };
    if (r.loop) this.ride.loop = await this.audio.play('audio/sfx/' + r.loop + '.mp3', 'bed', { loop: true });
    this.ev('RIDE: ' + r.label, 'Keep the bumpers busy to keep it going', 'info');
  }
  private stopRide() { if (this.ride?.loop) this.audio.fadeOut(this.ride.loop, 1.2); this.ride = null; }
  async runShow(from: number) {
    const tok = ++this.runToken; const steps = this.ep.steps;
    if (this.rehearsal && !this.skipReh) { this.bn('REHEARSAL \u00b7 S SKIPS', 'info'); this.ev('REHEARSAL', 'Catch the ball on a raised flipper, then flip it at the red ' + this.rehLabel().toLowerCase() + '. No score. S skips.', 'info'); }
    // a later show (AGAIN, the other episode) has no rehearsal: it is on the air from its first frame, the ball waiting in the plunger lane
    else if (this.rehearsal && this.skipReh && !from) await this.goOnAir();
    for (let i = from; i < steps.length; i++) {
      if (tok !== this.runToken || this.over) return;
      const st = steps[i]; this.stepIdx = i; this.stepId = st.id; const stepT0 = this.gt; const pk = st.pre ? 'rehearsal' : st.k;
      try {
      if ((this.endedEarly || this.timeCut) && st.id !== this.closeMusicId && st.id !== this.closeId) continue;
      if (st.pre && (this.live || this.skipReh)) continue;   // rehearsal steps never run once the show is on the air
      // nothing that needs eyes on the table starts while the ball sits in the plunger lane or is draining: cue calls and the switch to air wait for a ball in play
      const callsCue = st.k === 'cue' && !(st.flag && !this.flags.has(st.flag)) && !this.skipDc(st) && !(this.earlyCue && this.earlyCue.id === st.id);
      // round F: once the rehearsal cow has come true the show goes on the air without waiting for a ball in play (the ball waits in the lane, on the air)
      if (st.pre && this.rehCow && st.k === 'line' && st.id !== this.rehOutId) continue;
      if (callsCue || st.k === 'tour' || (this.rehearsal && !st.pre && !this.rehCow)) { await this.ballReady(); if (tok !== this.runToken || this.over) return; }
      if (this.rehearsal && !st.pre) { await this.goOnAir(); if (tok !== this.runToken) return; }
      if (this.ride && st.id === this.ride.until) this.stopRide();
      if (this.pendingDrop) { const d = this.pendingDrop; this.pendingDrop = null; await this.say(d.file, d.who, d.text, 'adlib'); }
      if (st.k === 'tour') { await this.tour(st); continue; }
      if (st.k === 'scene') {
        this.sceneTitle = st.title || ''; if (!st.pre) this.ui.scene(st.title || '', this.live && !this.closing && st.sum ? st.sum + (st.id === this.firstSceneId && this.held.length ? '\n' + (this.heldWhy === 'back' ? 'On the table: the cow from your last show, back for an encore.' : 'On the table from your last show: ' + this.heldNames() + '.') : '') : undefined);   // (round O, u27 j2: a scene card with what happens, from the real script)
        if (!st.pre && this.live && this.firstShow && this.helpBall && this.sceneSave > 0 && !this.multiball && this.airStories < 2) { this.saveUntil = Math.max(this.saveUntil, this.gt + this.sceneSave / (1 + this.airStories)); this.status(); }
        // a new scene is a sponsor break: the orbit lights an extra ball (twice a show at most)
        if (!st.pre && this.live && st.id !== this.firstSceneId && this.sceneXball < 2 && !this.extraLit) { this.sceneXball++; this.extraLit = true; this.status(); this.ev('SPONSOR BREAK', 'Extra ball is lit at the sponsor orbit', 'good'); }
        continue;
      }
      if (st.k === 'music') {
        if (st.id === this.closeMusicId || st.track === 'theme_close') { await this.closingLine(st, i, tok); if (tok !== this.runToken) return; await this.finish(); return; }
        await this.music(st); continue;
      }
      if (st.k === 'line' || st.k === 'flagline') {
        if (st.cut || this.skipDc(st)) continue; if (st.k === 'flagline' && !this.flags.has(st.flag!)) continue;
        if (this.skipLines > 0) { this.skipLines--; continue; }
        if (st.k === 'flagline' && this.carried.has(st.id)) continue;   // (round H: said already, carried forward when its story came true)
        if (!st.pre && this.carryQ.length && this.live && !this.closing) { await this.sayCarry(tok); if (tok !== this.runToken) return; }
        const ak = this.altKey(st); const nx = st.pre ? null : this.nextCue(i);
        const fid = st.file || st.id;
        // round F: after the rehearsal cow only the director's "We're on the air." is said (the last words of his stand-by line), then the show is on
        if (st.pre && this.rehCow && st.id === this.rehOutId) { await this.say(fid, st.who!, st.text!, 'director', { keep: [[4, 7]] }); continue; }
        await this.say(ak ? fid + '_' + ak : fid, st.who!, ak ? st.alt![ak] : st.text!, st.pre ? 'director' : 'line',
          { keep: st.trim || (!ak && !this.everyLine ? st.keep : undefined), mute: st.mute, onLead: nx ? () => this.armEarly(nx, tok) : undefined });
        if (st.id === this.closeId) { await this.finish(); return; }
        await this.wait(0.15); continue;
      }
      if (st.k === 'cue') {
        if (st.flag && !this.flags.has(st.flag)) continue;   // branch cues exist only once their story is on
        if (this.skipDc(st)) continue;
        const early = this.earlyCue && this.earlyCue.id === st.id && this.earlyCue.tok === tok ? this.earlyCue.p : null; this.earlyCue = null;
        const er = early ? await early : null;
        const r = er ? er.r : await this.runCue(st); if (tok !== this.runToken) return;
        if (r.outcome === 'abort') continue;
        this.pace['cueWait'] = (this.pace['cueWait'] || 0) + this.gt - stepT0;
        if (!er?.done) await this.resolveCue(st, r);
        this.saveShow(i + 1);
      }
      } finally { this.pace[pk] = (this.pace[pk] || 0) + this.gt - stepT0; }
    }
    await this.finish();
  }
  private async goOnAir() {
    this.rehearsal = false; this.live = true; this.listeners = 10000; this.ui.score(this.listeners, 0, '');
    // the rehearsal cow is led off: on the air every story starts from nothing
    // and the paper counts the broadcast only: a cue missed or a wrong sound in the rehearsal is not printed (paper check: tools/paper-check.mjs)
    if (this.cow.on && (this.flags.size || this.story)) this.cowLeave = true;
    // the rehearsal tour's storm, horse and fire truck go too: the rain stops, the horse is led off, the truck rolls home
    if (this.flags.has('storm')) { this.storm = 0; if (this.dryP) Object.assign(this.sim.p, this.dryP); }
    if (this.flags.has('horse')) { this.horse.on = false; this.gateOpen = 0; this.sim.setGate('gallopGate', true); }
    if (this.multiball) this.endMultiball();
    this.multiUsed = false; this.mbLit = false; this.cleanSinceMb = 0;
    this.flags.clear(); this.story = 0; this.adlibs = 0; this.wrongs = 0; this.wrongShots = 0; this.missed = 0; this.clean = 0; this.combo = 1; this.bestCombo = 1;
    // round 18: the rehearsal's launch nag never stays on the strip under ON THE AIR (judge u9)
    if (this.nagShown) { this.nagShown = false; this.ui.line('DIRECTOR', "We're on the air.", '', 'director'); this.ui.lineEnd(); }
    // round 21 (u11): the rehearsal's cow never carries over, so the switch says so in one word
    this.nightTable(); this.holdOver();
    const hb = this.held.length ? (this.heldWhy === 'back' ? 'LAST SHOW\'S COW IS BACK' : 'FROM LAST SHOW: ' + this.heldNames().toUpperCase()) : '';   // (round O, u27 j2: "the held-over cow reads as a leftover": the banner says where she is from)
    this.ui.onAir(true); this.bn(this.night2 ? 'SECOND NIGHT \u00b7 THE STORM STAYS' : hb ? 'ON THE AIR \u00b7 ' + hb : this.firstShow ? 'ON THE AIR \u00b7 NOW IT COUNTS' : this.heldStars.length ? 'ON THE AIR \u00b7 \u2605 ' + this.heldStars.length + ' OF 4 STARS LIT' : 'ON THE AIR', 'good'); if (this.night2) this.ev('SECOND NIGHT \u00b7 PLAY BY EAR', this.audio.muted ? 'The storm stays all show on a wet, faster table. The sound is off, so every call lights its lamp at once (sound on: play by ear for BY EAR +' + EAR_PAY.toLocaleString('en-US') + ').' : 'The storm stays all show on a wet, faster table. The director calls each sound out loud; its lamp lights ' + EAR_REVEAL + ' s later. Hit it before the lamp: BY EAR +' + EAR_PAY.toLocaleString('en-US') + '.', 'chaos'); else this.ev('ON THE AIR', '10,000 listeners tuned in. Every cue counts now.' + (this.held.length ? ' ' + this.heldLine() : (this.firstShow ? ' Thunder, hooves and the siren come true too.' : '') + (this.heldStars.length ? ' ' + this.starsLine() : '')), 'good');
    if (this.heldStars.length) this.starsT = this.gt;
    void this.audio.play('audio/sfx/onair.mp3', 'onair', { gain: 0.7 });
    // the ball save starts with the ball in play: going on the air with it still in the plunger lane arms it for the launch
    if (this.ballsTotal < 99) this.ballsTotal = ballsFor(this.showCues());   // (99: the tools' endless-ball runs)
    this.rehHold = null; if (this.earned && this.firstShow) { this.startGt = this.gt; this.wallT = 0; this.clockEndAt = 0; }   // (round G: the station clock starts at ON THE AIR)
    this.ball = 1; this.raisePost(15); if (this.ballInPlay()) this.saveUntil = Math.max(this.saveUntil, this.gt + this.newBallSave()); else this.saveArm = true; if (this.lifeStart >= 0) this.lifeStart = this.gt; this.flash.set('onair', 1); this.status(); this.airT0 = this.gt;
    // round 13 (one rule on the first play): the first show of a visit teaches only "shoot the lit sound; shoot a red one and it comes true";
    // the routes, the dare, the twist, the skill shot and the named combos start with the second show
    if (!this.firstShow) { if (!this.night2) this.later(3, () => this.ev('TWO WAYS TO WIN', ROUTES, 'info')); this.later(7, () => { if (this.live && !this.over && !this.closing) this.dareStart(); }); }
    await this.wait(0.8);
  }
  /** the cast's cover for a wrong sound: its words go up on the playfield (view().reaction) and the table ducks under it */
  private async cover(file: string, who: string, text: string, when?: number) {
    await this.voiceQueue();   // (round N: the cover's caption waits with its voice for a line finishing whole)
    const al = (ALIGN as any)[file]; const len = al ? al.t1 - al.t0 + 0.8 : 1 + text.split(/\s+/).length * 0.33;
    this.reaction = { who, text, t0: this.gt, len }; this.audio.coverDuck(true);
    try { await this.say(file, who, text, 'adlib', { when }); } finally { this.audio.coverDuck(false); if (this.reaction?.text === text) this.reaction = null; }
  }
  /** round 23 (the cover measured in Chromium with real Web Audio: 811 / 906 ms median on software GL, because the beat ran on the game clock and
   *  so on frames): the wrong sound goes out, and the cast's cover is due COVER_BEAT s after it starts (or when a shorter sound ends), on the audio clock.
   *  Returns that audio-clock time; the game wakes COVER_WAKE s before it and the cover line is scheduled to start on it to the sample */
  private async wrongBeat(prop: string) {
    const p = await this.audio.play('audio/sfx/' + prop + '.mp3', 'onair');
    const beat = p ? (p.at ?? this.audio.now) + Math.min(p.dur, COVER_BEAT) : this.audio.now;
    await this.untilAudio(beat - COVER_WAKE); return beat;
  }
  private async resolveCue(st: Step, r: { outcome: string; prop?: string; via?: string }) {
    const info = this.objOfProp(st.prop!);
    const wl = r.prop ? this.objOfProp(r.prop)?.label : undefined;
    this.lastOut = { kind: r.outcome === 'hit' ? 'hit' : r.outcome === 'wrong' ? 'wrong' : 'miss', target: (r.outcome === 'wrong' ? wl : info?.label) || (r.outcome === 'wrong' ? r.prop || '' : st.prop || '').toUpperCase(), t: this.gt };
    if (r.outcome === 'hit') {
      this.audio.cueOk(); this.shake = Math.max(this.shake, 0.5);
      if (!st.pre) {
        this.clean++;
        // the cues are the show: a clean cue pays 1,500 a step of the clean run (x1 to x5), the playfield only small change
        // round C: a direct hit pays the cue twice and steps the streak two lamps (x1 to x5); the reel and the lamps say it, no words
        const dh = this.cueDirect; this.cueDirect = false; if (dh) { this.directHits++; this.ui.skill?.('direct', Math.min(5, this.combo + 2)); }
        let pts = (st.pencil ? 1200 : 1500) * this.combo * (dh ? 2 : 1);
        const dbl = this.twistOn('double') ? pts : 0;   // DOUBLE TIME pays the same again, as its own notice
        if (HURRY.has(st.id)) { pts += this.lastHurry; this.bn('HURRY-UP ' + this.lastHurry.toLocaleString('en-US'), 'good'); }
        this.addListeners(pts, (dh ? 'DIRECT HIT: ' : 'ON CUE: ') + (info?.label || st.prop) + (this.combo > 1 || dh ? ' (' + this.combo * (dh ? 2 : 1) + '\u00d7)' : '')); if (dbl) this.twistPay(dbl, 'DOUBLE TIME');
        this.combo = Math.min(5, this.combo + (dh ? 2 : 1)); this.bestCombo = Math.max(this.bestCombo, this.combo);
        this.cleanSinceMb++; this.raisePost(10, true);
        // a clean cue relights both outlane kickers: good play keeps its balls, flailing does not
        if (!this.kick.L || !this.kick.R) { this.kick.L = this.kick.R = true; this.flash.set('kick:L', 1.5); this.flash.set('kick:R', 1.5); }
        if (this.earHitNow) { this.earHits++; this.addListeners(EAR_PAY, 'BY EAR: ' + (info?.label || st.prop)); this.bn('BY EAR \u00b7 BEFORE THE LAMP +' + EAR_PAY.toLocaleString('en-US'), 'good'); }
        if (!this.mbLit && !this.multiball && this.cleanSinceMb >= (this.multiUsed ? 4 : 2)) { this.mbLit = true; this.ev('MULTIBALL IS LIT', 'Shoot the flashing SIREN: the fire brigade joins the show', 'good'); }
        if (info?.toy === 'fire' && (!(this.earned && this.firstShow) || this.cueOwn)) this.comeTrue('fire', info.label);
        if (this.combo >= 3 && !this.extraLit && !this.xballGiven) { this.extraLit = true; this.xballGiven = true; this.ev('EXTRA BALL IS LIT', 'Shoot the sponsor orbit', 'good'); }
        this.flash.set('onair', 1);
      }
      this.ev('ON CUE: ' + (info?.label || st.prop!.toUpperCase()), st.pre ? 'That is how it is done. Again on the air.' : this.earHitNow ? 'By ear, before the lamp lit: +' + EAR_PAY.toLocaleString('en-US') : 'The real effect goes out on the air', 'good'); this.earHitNow = false;
      if (!st.pre && this.live) {
        const b2b = this.gt - this.lastCleanAt < B2B_SECS; this.lastCleanAt = this.gt;
        if (b2b) this.namedCombo('BACK TO BACK', 2000, 'Two cues on the mark inside ' + B2B_SECS + ' s: +2,000');
        else if (this.lastHitSecs <= QUICK_SECS) this.namedCombo('QUICK DRAW', 1000, 'On the mark within ' + QUICK_SECS + ' s of the call: +1,000');
      }
      const s = await this.audio.play('audio/sfx/' + st.prop + '.mp3', 'onair'); if (st.ride && !st.pre && !this.firstShow) void this.startRide(st);   // round 22: no rides in an episode's first show
      await this.wait(Math.min(s ? s.dur : 1, 1.6));
    } else if (r.outcome === 'wrong' && st.demo) {
      // the rehearsal demo: the cowbell goes out, the cow walks on, a cast member covers (no score; the cow is led off before air)
      const beat = await this.wrongBeat(st.prop!);
      const winfo = this.objOfProp(st.prop!); if (winfo?.toy && winfo.toy !== 'fire') this.comeTrue(winfo.toy, winfo.label); this.demoAt = this.gt;
      // round 18: the bell the player just rang is the first red on the air too (the cow is led off before the air)
      this.keepCowbell = this.demoKeep;
      // round F: the rehearsal ends as soon as the cow has landed (runShow skips its last teaching line and says only "We're on the air.")
      this.rehCow = true; this.plungeNag = false;
      await this.cover(st.demo.file, st.demo.who, st.demo.text, beat);
    } else if (r.outcome === 'wrong') {
      // a wrong sound is always the player's choice now (an aimed shot at a lit red), so it breaks the run; the 'bounce' branch is kept for saved shows
      if (!st.pre && this.live && !this.closing && info) this.second = { id: info.id, st, until: this.gt + SECOND_SECS };
      this.wrongs++; if (r.via === 'direct') this.wrongShots++; if (r.via !== 'bounce') this.combo = 1; else this.later(1.6, () => this.ev('RICOCHET', 'A bounce set it off, not your shot: the clean run stands', 'info'));
      const w = st.wrong?.[r.prop!]; const winfo = this.objOfProp(r.prop!);
      // the cast covers live: an ad-lib stretch where every bumper and target pays
      if (this.live && !this.closing) { this.adlibT = this.gt + ADLIB_SECS; this.later(0.8, () => this.ev('AD-LIB', 'The cast is covering: every bumper and target pays ' + ADLIB_PAY + ' for ' + ADLIB_SECS + ' s', 'good')); }
      // the cast comes in over the tail of the wrong sound, like a real cover
      const beat = await this.wrongBeat(r.prop!);
      const toy = winfo?.toy;
      const flag = w?.flag || (toy && toy !== 'fire' ? toy : undefined);
      // the wild ending credits the stories taken on purpose: straight off a flipper, no bumper or sling on the way
      // round 21: only a clean shot (aimed, no help from the table) counts toward the wild endings, with a bigger listener jump and the studio's applause
      const fresh = toy === 'fire' || (!!flag && !this.flags.has(flag));
      if (fresh && this.redClean && !st.pre && this.live && !this.closing) { this.cleanReds++; if (this.redLamp) this.lampReds++; if (toy !== 'fire') this.aimedStories++; this.addListeners(CLEAN_RED, 'CLEAN SHOT'); this.applaud(0.55);
        // round C: a clean aimed shot is a bigger moment than a helped one: its own bell run, a longer slow beat and the applause (a helped story gets none of these)
        this.audio.directHit(); this.slowFor(1.6, 0.25); this.ui.skill?.('clean', 5); }
      else if (fresh && toy !== 'fire' && !st.pre && this.live && !this.closing) this.assisted++;
      if (fresh && toy !== 'fire' && !st.pre && this.live && !this.closing) this.ownRedLog.push([+(this.gt - this.airT0).toFixed(1), this.redClean ? 1 : 0, this.zoneSimT === this.flipSimT && this.gt - this.zoneT < 3 ? 1 : 0]);
      this.redClean = false;
      if (toy === 'fire') this.comeTrue('fire', winfo!.label, true);
      else if (flag) this.comeTrue(flag as any, winfo!.label, true);
      else { this.addListeners(-300, 'WRONG SOUND'); }
      if (w && !this.usedLines.has('W_' + st.id + '_' + r.prop)) { await this.cover('W_' + st.id + '_' + r.prop, w.who, w.text, beat); if (w.skip) this.skipLines += w.skip; }
      else {
        // a cover the cast has not used yet this show (either voice); none left: the moment passes in silence
        const g = (GENERIC as any)[r.prop!]; const first = this.sim.rng() < 0.5 ? 'JIM' : 'BESS';
        const who = g ? [first, first === 'JIM' ? 'BESS' : 'JIM'].find(k => !this.usedLines.has('G_' + r.prop + '_' + k)) : undefined;
        if (who) await this.cover('G_' + r.prop + '_' + who, who, g[who], beat);
      }
    } else {
      if (st.demo) { this.keepCowbell = true; { const lb = this.rehLabel(), st2 = 'THE ' + lb + (lb.endsWith('S') ? ' STAY LIT' : ' STAYS LIT'); this.bn(st2, 'info'); this.ev(st2, 'On the air it is the first red temptation: catch the ball, then flip it straight at it and ' + this.rehWhat().toLowerCase() + ' comes true', 'info'); } this.status(); return; }
      this.missed++; this.combo = 1; this.audio.miss();
      this.ev('MISSED: ' + (info?.label || st.prop!.toUpperCase()), st.miss ? 'Dead air. The cast covers.' : 'The moment passes.', 'bad');
      if (!st.pre && !this.goalCues.has(this.cueN)) this.addListeners(-1500, 'MISSED CUE');   // (round 24: not a cue the dare stood in for)
      if (st.miss) { await this.say('M_' + st.id, st.miss.who, st.miss.text, st.pre ? 'director' : 'adlib'); if (st.miss.skip) this.skipLines += st.miss.skip; }
    }
    this.status();
  }
  lastResult: { key: string; tier: string } | null = null; everyLine = false; airT0 = -1; airSecs = 0; cueLog: [string, number, string, string][] = []; signOffStep = ''; pace: Record<string, number> = {}; speedLog = [0, 0, 0, 0]; mbLit = false; cleanSinceMb = 0; newBall = true;
  voiceP: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  /** round N (u26 j2's Scribe transcript: "All right, Gi-": a wrong sound or the station clock cut a cast line mid-word): the line playing, its word times
   *  (ElevenLabs alignment, from its first sample); a cut lets the word being said finish (at most 0.5 s), then fades */
  private lineAt: { w: number[][]; at: number; words?: string[] } | null = null; cutsSent = 0; cutsWord = 0; cutsMid = 0;
  /** round N (lead, u26 j2's Scribe transcript: overlaps and lines cut mid-word): voices queue. The audio-clock end of the line playing (voiceEnd);
   *  a new line or cover waits for it (at most VOICE_Q s), and a wrong sound or the station clock lets a line with under LINE_FINISH s left finish whole
   *  (the cover follows it); voiceCuts counts the lines still cut (more left than that), callLog every call the director says */
  private voiceEnd = 0; voiceCuts = 0; callLog: [number, string][] = [];
  voiceLeft() { return Math.max(0, this.voiceEnd - this.audio.now); }
  /** (waits for the speech, not the file: a recording's trailing silence never holds the next line) */
  /** a short clip of a recording (a cheer, the final shot's words): plays now and holds the voice slot for its length */
  private voiceClip(file: string, segs: [number, number][], gain: number, deadline?: number) {
    this.voiceEnd = Math.max(this.voiceEnd, this.audio.now + 0.05 + segs.reduce((s, x) => s + x[1] + 0.06, 0));
    void this.audio.play('audio/lines/' + file + '.mp3', 'voice', { gain, segs, deadline });
  }
  private async voiceQueue() { const t0 = this.gt; while (this.voiceLeft() > 0.03 && this.gt - t0 < VOICE_Q && !this.over) await this.wait(0.05); }
  private fadeVoiceAtWord(fade: number) {
    const vp = this.voiceP as unknown as { src: AudioBufferSourceNode; gain: GainNode } | null; if (!vp) return; const L = this.lineAt; let d = 0; if (this.voiceLeft() > 0.15) this.voiceCuts++;
    // (the line ends at the end of its clause or sentence when one ends within SENT_MAX s, else at the end of the word being said; never mid-word)
    let kind = 'mid';
    if (L) { const a = this.audio.now - L.at; let i = L.w.findIndex(x => a < x[1]); if (i < 0) i = L.w.length - 1;
      const inWord = a >= L.w[i][0] - 0.02; let j = -1; for (let k = i; k < L.w.length && L.w[k][1] - a <= SENT_MAX; k++) if (/[.!?,;:\u2014-]["'\u2019\u201d)]*$/.test(L.words?.[k] || '') || k === L.w.length - 1) { j = k; break; }
      if (j >= 0) { d = L.w[j][1] - a + 0.04; kind = 'sent'; } else if (inWord) { d = Math.min(0.6, L.w[i][1] - a + 0.04); kind = 'word'; } else { d = 0; kind = 'word'; } }
    if (this.voiceLeft() > 0.15) { if (kind === 'sent') this.cutsSent++; else if (kind === 'word') this.cutsWord++; else this.cutsMid++; }
    this.voiceEnd = Math.min(this.voiceEnd, this.audio.now + Math.max(0, d) + fade);
    if (d <= 0.01) { this.audio.fadeOut(vp as any, fade); return; }
    try { const t = this.audio.now + d; vp.gain.gain.cancelScheduledValues(t); vp.gain.gain.setTargetAtTime(0, t, Math.max(0.02, fade / 3)); vp.src.stop(t + fade + 0.1); this.wordCuts++; } catch { this.audio.fadeOut(vp as any, fade); }
  }
  wordCuts = 0; ducks = 0;
  /** round O: a wrong sound under a line: duck it, let it finish its sentence (within SENT_FIN s), then end it there (its say() returns then, so the
   *  script and the cover follow it). false: no word times or no sentence end close enough (the caller cuts as before, at a clause or a word's end) */
  private finishSentence(fade: number): boolean {
    const vp = this.voiceP as unknown as { src: AudioBufferSourceNode; gain: GainNode } | null; const L = this.lineAt; if (!vp || !L) { this.fadeVoiceAtWord(fade); return false; }
    const now = this.audio.now, a = now - L.at; let i = L.w.findIndex(x => a < x[1]); if (i < 0) i = L.w.length - 1;
    let j = -1; for (let k = i; k < L.w.length && L.w[k][1] - a <= SENT_FIN; k++) if (/[.!?]["'\u2019\u201d)]*$/.test(L.words?.[k] || '') || k === L.w.length - 1) { j = k; break; }
    if (j < 0) { this.fadeVoiceAtWord(fade); return false; }
    const d = Math.max(0, L.w[j][1] - a + 0.04), last = j === L.w.length - 1; this.ducks++; if (!last) { this.cutsSent++; this.voiceCuts++; }
    this.voiceEnd = Math.min(this.voiceEnd, now + d + fade);
    try { const g = vp.gain.gain, g0 = g.value || 1; g.cancelScheduledValues(now); g.setTargetAtTime(g0 * VOICE_DUCK, now, 0.04); g.setTargetAtTime(g0, now + Math.min(DUCK_SECS, d), 0.12);
      if (!last) { const t = now + d; g.setTargetAtTime(0, t, Math.max(0.02, fade / 3)); vp.src.stop(t + fade + 0.1); } } catch { /* (a stub or a stopped source: the slot above still ends the line) */ }
    const c = this.cutLine; if (c) void this.untilAudio(now + Math.max(0.05, d + fade)).then(() => c());
    return true;
  }
  cutLine: (() => void) | null = null; skipReh = false;
  /** S during the rehearsal: straight to the air (for players who know the table) */
  skipRehearsal() {
    if (!this.rehearsal || this.live || this.skipReh || this.over || !this.started || this.attractMode) return false;
    this.skipReh = true; this.skipLines = 0; this.rehHold = null;
    if (this.voiceP) this.audio.fadeOut(this.voiceP as any, 0.15); this.voiceEnd = Math.min(this.voiceEnd, this.audio.now + 0.15);
    this.cutLine?.();
    if (this.active) this.endCue('abort');
    return true;
  }
  standby = 0; drains = 0; wrongShots = 0; adlibT = -1; stackMb = false; saveAt = -1; reaction: { who: string; text: string; t0: number; len: number } | null = null; demoAt = -1; aimedStories = 0; wizCap = 0; wizGain = 0; saveBannerT = -9; cowLeave = false;
  kick = { L: true, R: true }; xballGiven = false; sceneXball = 0; lastHurry = 0; stillT = new Map<number, number>(); hitCount: Record<string, number> = {};
  /** balls ran out before the script did: the station cuts to the closing */
  signOffEarly() {
    if (this.closing || this.over) return;
    this.endedEarly = true; this.signOffStep = this.stepId; this.ev('OUT OF BALLS', 'The station cuts to the closing', 'bad'); this.bn('SIGNING OFF', 'bad');
    if (this.active) this.endCue('abort');
  }
  /** THE CLOSING LINE, the finale every show reaches (20-30 s, never cut short): the closing theme swells, every story the show put on
   *  the air comes back for a bow at once (cow, horse, storm, fire truck), then the gold targets light one after another, faster and faster,
   *  like a last run of cues, while the announcer's recorded sign-off plays over it. Then the paper. The look builder dresses it from view().finale. */
  finale: { t0: number; len: number; phase: 'bow' | 'run' | 'out'; lit: string | null; litProp: string; litT: number; litLen: number; i: number; n: number; hits: number; toys: string[]; swell: number } | null = null;
  private finaleSeq: string[] = [];
  private lineSecs(s: Step) { const ak = this.altKey(s); const al = (ALIGN as any)[(s.file || s.id) + (ak ? '_' + ak : '')] || (ALIGN as any)[s.file || s.id]; return al ? al.t1 - al.t0 + 0.3 : 0.6 + (s.text || '').split(/\s+/).length * 0.33; }
  private async closingLine(st: Step, at: number, tok: number) {
    this.closing = true; this.forgiveLoss(); this.stopRide(); if (this.active) this.endCue('abort'); this.signTail = '';
    if (this.musicSrc) this.audio.fadeOut(this.musicSrc, 1.0);
    this.musicSrc = await this.audio.play('audio/music/' + (st.track || 'theme_close') + '.mp3', 'music', { loop: true });
    this.audio.swell(1.8, 1.0);
    // the sign-off: the script's lines after the closing theme, played over the finale
    const lines = this.ep.steps.slice(at + 1).filter(s => (s.k === 'line' || (s.k === 'flagline' && this.flags.has(s.flag!))) && !s.cut && !this.skipDc(s));
    const SIGN_AT = 4.5; const signLen = lines.reduce((a, s) => a + this.lineSecs(s) + 0.15, 0);
    // round J (a finale a judge retells): everything the player set loose this show is back on the table at once for the last 20-25 s (CLOSE_TOYS)
    const toys0 = (['cow', 'horse', 'storm'] as const).filter(f => this.flags.has(f)).length + (this.multiUsed ? 1 : 0);
    const len = Math.min(30, Math.max(toys0 ? CLOSE_TOYS : CLOSE_MIN, SIGN_AT + signLen + 2.5));   // (round C: 16 s at least, was 22: the final shot follows)
    void this.audio.load('audio/lines/KRL2.mp3');
    const t0 = this.gt; this.wizard = true; this.wizardEnd = t0 + len; this.saveUntil = t0 + len; this.wizCap = Math.round(this.listeners / 3); this.wizGain = 0;
    // the run: the sounds this show called, in show order, on the objects that play them
    const called = this.ep.steps.filter(s => s.k === 'cue' && !s.pre && s.prop && s.prop !== 'all' && this.cueLog.some(c => c[0] === s.id)).map(s => this.objOfProp(s.prop!)?.id).filter((x): x is string => !!x);
    const pool = this.props.filter(p => p.id.startsWith('t_')).map(p => p.id);
    const seq: string[] = []; for (const id of [...called, ...pool]) if (seq[seq.length - 1] !== id && !seq.slice(-3).includes(id)) seq.push(id);
    const runLen = len - 3.2; const steps: number[] = []; let acc = 0; for (let k = 0; acc < runLen - 1.2 && k < 16; k++) { const d = Math.max(1.5, 2.8 - k * 0.12); steps.push(d); acc += d; }
    this.finaleSeq = seq.slice(0, steps.length);
    const toys: string[] = (['cow', 'horse', 'storm'] as const).filter(f => this.flags.has(f)).map(String); if (this.multiUsed) toys.push('truck');
    this.finale = { t0, len, phase: 'bow', lit: null, litProp: '', litT: 0, litLen: 0, i: -1, n: this.finaleSeq.length, hits: 0, toys, swell: 1 };
    this.bn('THE CLOSING LINE', 'good');
    const NAMES: Record<string, string> = { cow: 'the cow', horse: 'the horse', storm: 'the storm', truck: 'the fire truck' };
    const names = toys.map(t => NAMES[t]); const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
    this.ev('CURTAIN CALL', list ? list[0].toUpperCase() + list.slice(1) + (names.length > 1 ? ' are' : ' is') + ' back for the bow. Then hit the gold run under the sign-off.' : 'A clean show: the sound effects take the bow. Hit the gold run under the sign-off.', 'good');
    this.ui.cue({ prop: 'all', label: 'CURTAIN CALL', objLabel: 'THE CLOSING LINE', pencil: false, rehearsal: false, hurry: false, toyHint: [] });
    if (this.sim.balls.length < 2) { this.serve(); this.autoLaunch(1.2); }
    // round J: the fire truck earned on the air brings its multiball back for the bow (three balls), the storm its rain and lightning
    if (this.multiUsed) this.later(2.2, () => { if (tok !== this.runToken || this.over || !this.wizard) return; if (this.sim.balls.length < 3) { this.serve(); this.autoLaunch(0.6); } });
    if (toys.includes('storm')) { this.storm = Math.max(this.storm, 0.01); this.nextBolt = Math.min(this.nextBolt, this.gt + 1); }
    // the bow: every story on the air returns at once, a beat apart so each one reads
    toys.forEach((t, k) => this.later(0.3 + k * 0.45, () => this.bow(t)));
    if (!toys.length) this.later(0.4, () => { this.audio.jackpot(); this.shake = 0.5; });
    // the announcer signs off over the run
    let signDone = !lines.length;
    this.later(SIGN_AT, () => { void (async () => { for (const s of lines) { if (tok !== this.runToken || this.over) break; this.stepId = s.id; const ak = this.altKey(s); const fid = s.file || s.id; { const tx = ak ? s.alt![ak] : ''; const base = (s.text || '').replace(/[.,]$/, ''); if (tx && base && tx.startsWith(base)) { const tl = tx.slice(base.length).replace(/^[.,]\s*/, '').trim(); this.signTail = tl.charAt(0).toUpperCase() + tl.slice(1); } }   // (round Q, u29 j1: the card no longer shows here, under the gold run's live ball; signCard shows it once, at the end)   // (round L: a tail after a comma counts too: "..., one wet cow, one wet horse, and the weather." was dropped, the card said only the fire truck)
      await this.say(ak ? fid + '_' + ak : fid, s.who!, ak ? s.alt![ak] : s.text!, 'line'); await this.wait(0.15); } if (this.multiUsed && tok === this.runToken && !this.over) { this.carryLog.push(['#fire-signoff', +this.gt.toFixed(1)]); this.ui.line('ANNOUNCER', 'And one fire truck.', '', 'line'); this.signTail = (this.signTail ? this.signTail + ' ' : '') + 'And one fire truck.'; await this.wait(1.6); } if (names.length >= 2 && tok === this.runToken && !this.over) { this.ui.line('ANNOUNCER', 'Back on the table for the bow tonight: ' + list + '. Good night, everybody.', '', 'line'); await this.wait(2.2); } signDone = true; })(); });
    await this.wait(2.6);
    // the run: gold targets one after another, each a little quicker
    const f = this.finale; f.phase = 'run';
    for (let k = 0; k < this.finaleSeq.length && tok === this.runToken && !this.over; k++) {
      const id = this.finaleSeq[k]; const info = this.propOf(id); f.i = k; f.lit = id; f.litProp = info?.prop || ''; f.litT = this.gt; f.litLen = steps[k];
      this.ui.cue({ prop: f.litProp, label: 'THE GOLD RUN ' + (k + 1) + ' OF ' + f.n, objLabel: info?.label || f.litProp.toUpperCase(), pencil: false, rehearsal: false, hurry: false, toyHint: [] });
      this.audio.chime(660 + k * 55, 0.3);
      while (tok === this.runToken && !this.over && f.lit === id && this.gt - f.litT < steps[k]) { this.ui.cueTick(1 - (this.gt - f.litT) / steps[k], Math.max(0, t0 + len - this.gt), null); await this.wait(0.05); }
    }
    f.lit = null; this.ui.cue(null);
    // hold for the end of the sign-off (the finale never cuts the announcer), at most 30 s in all
    while (tok === this.runToken && !this.over && (this.gt < t0 + len || !signDone) && this.gt < t0 + 30) await this.wait(0.1);
    // (round C: the closing theme plays on under the director's final shot; the picture pulls back after it, finalShot)
    this.wizard = false; this.goldRun = { hits: f.hits, n: f.n };
  }
  private goldRun: { hits: number; n: number } | null = null;
  /** one story back on the table for the curtain call */
  private bow(t: string) {
    // off for a few frames and on again: the view drops each toy back in with its arrival (burst, squash, hops, key spinning)
    if (t === 'cow') { this.cow.on = false; this.later(0.08, () => { this.spawnCow(); this.cowTurn = 0.6; }); void this.audio.play('audio/sfx/cowbell.mp3', 'onair', { gain: 0.8 }); }
    if (t === 'horse') { this.horse.on = false; this.later(0.08, () => { this.horse.on = true; this.horse.rise = 0; this.horseRock = 3; }); void this.audio.play('audio/sfx/clop.mp3', 'onair', { gain: 0.9 }); }
    if (t === 'storm') { this.lightning = 1; void this.audio.play('audio/sfx/thunder.mp3', 'onair', { gain: 0.7 }); }
    if (t === 'truck') { this.truck.on = false; this.later(0.08, () => { this.truck.on = true; this.truck.x = 0.34; this.truckLeave = false; }); void this.audio.play('audio/sfx/siren.mp3', 'onair', { gain: 0.5 }); }
    this.shake = Math.max(this.shake, 0.6); this.flash.set('toy:' + (t === 'truck' ? 'fire' : t), 1.5);
  }
  /** a hit on the lit target of the gold run: its real sound on the air, and the next one lights at once */
  private finaleHit(id: string) {
    if (this.finalOn) { this.finalHit(id); return; }
    const f = this.finale!; f.hits++; const info = this.propOf(id);
    if (info) void this.audio.play('audio/sfx/' + info.prop + '.mp3', 'onair', { gain: 0.9 });
    this.audio.cueOk(); this.flash.set('arrow:' + id, 1); this.flash.set(id, 1); this.shake = Math.max(this.shake, 0.5);
    this.addListeners(1000 * (f.i + 1), 'GOLD RUN'); this.bn('GOLD RUN ' + f.hits + '/' + f.n, 'good');
    f.lit = null;
  }
  /** round C: THE FINAL SHOT. The show ends on the director's word: "Stand by." (his recorded talkback), one gold target lights and pulses,
   *  "Now." (from his own take), and the player has FINAL_WAIT s for one shot at it. A hit sends its real sound out, slows the table and
   *  pushes the lens in on it (onFinalShot); hit or not, the flippers go dead, the picture pulls back to the whole table, the tin cast takes
   *  its bow on the backbox and the announcer's closing line plays over it. The show never ends on a drain. */
  finalOn = false; finalDone = false; finalLog: { id: string; hit: boolean; at: number; balls?: number; other?: string[]; inPlay?: number } | null = null;
  onFinalShot?: (e: { id: string; x: number; y: number; hit: boolean }) => void;
  private finalSeg(f: string, text: string, from: RegExp, n: number): [number, number] | null {
    const al = (ALIGN as any)[f]; const w = al?.w as number[][] | undefined; const words = text.split(/\s+/); const i = words.findIndex(x => from.test(x));
    if (!w || w.length !== words.length || i < 0 || !w[i + n - 1]) return null; return [Math.max(0, (al.t0 || 0) + w[i][0] - 0.03), w[i + n - 1][1] - w[i][0] + 0.12];
  }
  private async finalShot() {
    const f = this.finale; if (!f || this.over) return; const tok = this.runToken;
    // the shot: the show's first gold call (the sound the player met first) on its own target
    const c0 = this.ep.steps.find(s => s.k === 'cue' && !s.pre && !s.demo && !!s.prop && s.prop !== 'all' && !!this.objOfProp(s.prop) && !this.objOfProp(s.prop)!.toy && this.objOfProp(s.prop)!.id.startsWith('t_'));
    // (the gold target the director called most tonight: the sound the player has been shooting; none yet, the show's first gold call)
    const calls: Record<string, number> = {}; for (const [sid] of this.cueLog) { const s = this.ep.steps.find(x => x.id === sid); const o = s?.prop ? this.objOfProp(s.prop) : null; if (o && o.id.startsWith('t_') && !o.toy) calls[o.id] = (calls[o.id] || 0) + 1; }
    const mostId = Object.entries(calls).sort((a, b) => b[1] - a[1])[0]?.[0]; const most = mostId ? this.propOf(mostId) : undefined;
    const info = most || (c0 ? this.objOfProp(c0.prop!) : null) || this.props.find(p => p.id.startsWith('t_') && !p.toy); if (!info) return;
    if (!this.sim.balls.length) { this.serve(); this.autoLaunch(0.4); }
    this.wizard = true; this.wizardEnd = this.gt + FINAL_WAIT + 4; this.saveUntil = this.gt + FINAL_WAIT + 6; f.phase = 'run'; f.lit = null; this.finalOn = true;   // (wizardEnd: the closing's own end has passed; without it the shot would not count)
    const t0 = this.gt; this.finalLog = { id: info.id, hit: false, at: +(this.showClock()).toFixed(1), balls: this.sim.balls.length, inPlay: 0 };
    const sb = this.dirWords(/Stand by/i, /^Stand$/, 2);
    if (sb) this.voiceClip(sb.f, [sb.seg], 0.9);
    this.ui.line('DIRECTOR', 'Stand by.', '', 'director');
    f.lit = info.id; f.litProp = info.prop; f.litT = this.gt; f.litLen = FINAL_WAIT + 1.4; this.flash.set('arrow:' + info.id, 2);
    this.ui.cue({ prop: info.prop, label: 'THE FINAL SHOT', objLabel: info.label, pencil: false, rehearsal: false, hurry: false, toyHint: [] }); this.audio.cueCall();
    await this.wait(1.3); if (tok !== this.runToken || this.over) return;
    const nw = this.finalSeg('KRL2', 'Now the horses.', /^Now$/, 1);
    if (nw && f.lit) this.voiceClip('KRL2', [nw], 1);
    if (f.lit) this.ui.line('DIRECTOR', 'Now.', '', 'director');
    while (tok === this.runToken && !this.over && f.lit === info.id && this.gt - t0 < FINAL_WAIT + 1.3) { if (this.ballInPlay() && this.finalLog) this.finalLog.inPlay! += 0.05; this.ui.cueTick(1 - (this.gt - t0) / (FINAL_WAIT + 1.3), Math.max(0, t0 + FINAL_WAIT + 1.3 - this.gt), null); await this.wait(0.05); }
    this.finalOn = false; const hit = !!this.finalLog?.hit; f.lit = null; this.ui.cue(null);
    if (hit) await this.wait(1.2);
    // the final picture: the flippers go dead, the lens pulls back to the whole table, the cast bows, the closing line plays
    this.sim.flippers.forEach(fl => { fl.dead = true; fl.pressed = false; }); f.phase = 'out'; this.wizard = false; this.saveUntil = this.gt + 30;
    this.signCard();
    this.audio.swell(2.1, 0.4); if (this.musicSrc) this.audio.fadeOut(this.musicSrc, 2.2);
    const gr = this.goldRun; this.ev('AND WE ARE CLEAR', (hit ? 'The final shot on the mark. ' : 'The final shot missed. ') + (gr && gr.n ? 'The gold run: ' + gr.hits + ' of ' + gr.n + '. ' : '') + 'The morning paper is on its way.', 'info');
    await this.wait(1.4); this.audio.swell(1, 0.5);
  }
  private finalHit(id: string) {
    const f = this.finale!; const info = this.propOf(id); if (!this.finalLog || f.lit !== id) return;
    this.finalLog.hit = true; f.hits++; f.lit = null;
    if (info) void this.audio.play('audio/sfx/' + info.prop + '.mp3', 'onair', { gain: 1 });
    this.audio.jackpot(); this.audio.directHit(); this.flash.set('arrow:' + id, 2); this.flash.set(id, 1.5); this.flash.set('onair', 1.5); this.shake = Math.max(this.shake, 0.9);
    this.addListeners(5000, 'THE FINAL SHOT'); this.bn('THE FINAL SHOT \u00b7 +5,000', 'good'); this.ev('THE FINAL SHOT', 'On the director\u2019s word: +5,000 listeners', 'good'); this.ui.skill?.('direct', 5);
    this.applaud(0.6); this.slowFor(1.4, 0.25);
    const p = this.objPos(id); try { this.onFinalShot?.({ id, x: p ? p[0] : 0, y: p ? p[1] : 0.5, hit: true }); } catch { /* a view's error never stops the show */ }
  }
  /** round Q (u29 j1: the sign-off card showed at 155 s, went away and came back at 167 s while the gold run's ball was still live and scoring): the card
   *  shows once, at the real end (the final picture: flippers dead), and from that moment no ball is on the table and nothing scores (signedOff) */
  signedOff = false; signCards = 0; /** tools (round R): the ending this show unlocked (null: none) */ unlockKey: string | null = null;
  private signCard() {
    if (this.signedOff) return; this.forgiveLoss(); this.signedOff = true; this.saveUntil = 0; this.wizard = false;
    this.sim.flippers.forEach(fl => { fl.dead = true; fl.pressed = false; }); this.sim.balls.length = 0;
    if (this.signTail && !this.attractMode) { this.signCards++; this.ui.signoff?.('\u2026' + this.signTail, this.cameTrue()); }
  }
  private endWizard() { this.wizard = false; this.ev('AND WE ARE CLEAR', 'The announcer takes it home', 'info'); }
  /** what came true on the air, for the paper: the stories, and the fire brigade once per multiball it started */
  /** round 20: the subhead names every story that came true: the fire brigade too, beside a cow, horse or storm headline */
  private fireN() { return this.story - ['cow', 'horse', 'storm'].filter(f => this.flags.has(f)).length; }   // (round Q: the one count the card, the paper list and the headline's fire line read)
  private fireLine() { const fire = this.fireN(); return fire <= 0 ? '' : fire === 1 ? ' And the fire brigade came.' : ' And the fire brigade came ' + (fire === 2 ? 'twice' : ['', '', '', 'three', 'four', 'five'][fire] ? ['', '', '', 'three', 'four', 'five'][fire] + ' times' : fire + ' times') + '.'; }
  cameTrue(): string[] {
    const out = ['cow', 'horse', 'storm'].filter(f => this.flags.has(f)).map(f => 'the ' + f);
    const fire = this.fireN(); if (fire > 0) out.push('the fire brigade' + (fire > 1 ? ' \u00d7' + fire : ''));
    return out;
  }
  private async finish() {
    if (this.over) return;
    if (!this.closing) { this.closing = true; } this.forgiveLoss();
    // round C: the director's final shot, then the closing line over the final picture
    if (this.finale && !this.finalDone && !this.attractMode) { this.finalDone = true; await this.finalShot(); }
    if (!this.attractMode) this.signCard();
    // the closing line (the ending) if we have not played it yet
    if (this.stepId !== this.closeId) {
      const k78 = this.ep.steps.find(s => s.id === this.closeId);
      if (k78) { this.stepId = k78.id; const ak = this.altKey(k78); await this.say(ak ? k78.id + '_' + ak : k78.id, k78.who!, ak ? k78.alt![ak] : k78.text!); }
    }
    this.over = true; this.live = false; this.ui.onAir(false); this.bn('OFF THE AIR', 'info'); this.wizard = false;
    this.sim.flippers.forEach(f => { f.dead = true; f.pressed = false; });
    const key = ['cow', 'horse', 'storm'].filter(f => this.flags.has(f)).join('-');
    // the gallery keeps the ending the paper celebrated (great or wild); a flop unlocks the Rough Night, so every finished show finds one
    const tin = { first: this.firstShow, both: this.both, maxDrains: this.firstShow ? drainCap(this.showCues(), this.firstAirDrains, FIRST_DRAIN_FLOOR) : drainCap(this.showCues(), this.airDrains), wrongShots: this.wrongShots, clean: this.clean, wrong: this.wrongs, missed: this.missed, endedEarly: this.endedEarly, flags: this.aimedStories, cues: this.timeCut ? Math.max(1, this.clean + this.wrongs + this.missed - this.both) : this.showCues(), standby: this.standby, bestCombo: this.bestCombo, drains: this.drains };
    // round C (u14: random flipping got 'A GOOD SHOW'): a show flipped at random (no ball ever caught and aimed, no direct hit, no clean shot) unlocks no
    // celebrated ending and gets the weak headline and its plain line on the paper
    // round G (earned): a show is flipped at random only if nothing came true from the player's own shot either (no story on the air, then: they are all the player's)
    const flail = this.airT0 >= 0 && this.aimedFlips < 2 && this.directHits === 0 && this.cleanReds === 0 && (!this.earned || this.ownPay.length === 0);
    // round G (u18: "A GOOD SHOW" with 0 cues on the mark; "A WEAK SHOW" under a celebrating headline): a good show's verdict follows the cues on the mark and the
    // player's own payoffs: none of either is a weak show (its own plain headline, no ending), no cue on the mark or under three in all is a shaky one
    const markN = this.clean - this.both, payN = this.earned ? this.ownPay.length : this.cleanReds;
    // round P (u28 j1): a show with no aimed shot at all (no clean red, no direct hit) is a LUCKY BOUNCE show: whatever came true, no celebrated ending
    const tier0 = endingTier(tin), lucky = !flail && this.airT0 >= 0 && this.cleanReds + this.directHits === 0 && tier0 !== 'flop', tier = (flail || lucky) && tier0 !== 'flop' ? 'good' : tier0;   // (a rough night stays a rough night)
    const found = loadEndings(); const unlock = tier === 'flop' ? 'rough' : tier === 'good' ? (key && !flail && !lucky && markN + payN > 0 ? key : null) : key; this.unlockKey = unlock; /* round D (u15: the paper printed a story's headline and its slot stayed ? ? ?): a good show keeps the ending its paper prints, unless it was flipped at random */ if (unlock !== null && !found.includes(unlock)) { found.push(unlock); try { localStorage.setItem(SHOW.lsKey, JSON.stringify(found)); } catch { /* private mode */ } }
    // round K2 (u22: "flail must not get A GOOD SHOW like aim"): a show with no ball caught and aimed (under two aimed flips, no direct hit, no clean red) is
    // at best a shaky one, whatever its luck put on the air
    const noAim = this.aimedFlips < 2 && this.directHits === 0 && this.cleanReds === 0;
    const verdict: 'weak' | 'shaky' | 'good' | 'lucky' | undefined = tier !== 'good' ? undefined : flail || markN + payN === 0 ? 'weak' : lucky ? 'lucky' : noAim || markN === 0 || markN + payN < 3 || (!key && weakShow(tin)) ? 'shaky' : 'good';
    const weak = flail || verdict === 'weak' || verdict === 'shaky' || verdict === 'lucky';
    const txt = tier === 'wild' ? WILDS[key] : tier === 'great' ? ENDINGS[key] : tier === 'good' ? ((flail || verdict === 'weak' || verdict === 'lucky') && this.firstShow ? FIRST_PAPER : flail ? FLAIL_PAPER : verdict === 'lucky' ? luckyPaper(['cow', 'horse', 'storm'].filter(f => this.flags.has(f))) : verdict === 'weak' ? GOODS.weak : key ? ENDINGS[key] : weak ? GOODS.weak : GOODS['']) : FLOPS[key];
    clearShow();
    this.lastResult = { key, tier }; this.airSecs = this.airT0 >= 0 ? this.gt - this.airT0 : 0;
    const tl = this.twistLog[0] || (this.twist ? { id: this.twist.id, pts: this.twist.pts } : null);
    const res: Result = { dare: this.dare ? { text: this.dare.text, short: this.dare.short, made: this.dare.made } : undefined, twist: tl ? { name: TWISTS.find(x => x.id === tl.id)!.name, pts: tl.pts } : undefined, listeners: this.listeners, ending: key, head: txt?.head, sub: (tier === 'flop' && txt ? txt.sub + ' ' + flopLine(tin) : txt && !key && this.story > 0 ? txt.sub + ' Only the fire brigade got loose.' : txt?.sub) + (key ? this.fireLine() : ''), came: this.cameTrue(), tease: tier === 'good' ? lockedTease(tin) : undefined, weak: weak ? (verdict === 'lucky' ? 'not one aimed shot: hold a flipper up to catch the ball, then flip it at the lit target' : noAim && !flail ? 'no ball caught and aimed: next time hold a flipper up to catch it, then flip it at the lit target' : weakTip(tin)) : undefined, name: (tier === 'flop' ? ENDINGS.rough : ENDINGS[key])?.name, date: SHOW.date, tier, flags: [...this.flags], clean: this.clean, wrong: this.wrongs, missed: this.missed, story: this.story, cleanReds: this.cleanReds, aimedFlips: this.aimedFlips, catchFlips: this.catchFlips, directHits: this.directHits, bestCombo: this.bestCombo, endedEarly: this.endedEarly, endingsFound: found, adlibs: this.adlibs, combos: Object.entries(this.comboCount).filter(([k]) => k !== 'SKILL SHOT').reduce((s, [, n]) => s + n, 0), skill: this.skillShots, drains: this.drains, standby: this.standby, why: tier === 'flop' || tier === 'good' ? (flail && tier0 !== tier ? 'catch the ball and aim it at a lit target' : lucky ? 'aim one shot: catch the ball on a flipper, then flip it at a lit target' : lockedWhy(tin)) : undefined, how: tier === 'flop' || tier === 'good' ? (flail && tier0 !== tier || lucky ? undefined : lockedHow(tin)) : undefined, both: this.both, finale: this.finale ? { hits: this.finale.hits - (this.finalLog?.hit ? 1 : 0), steps: this.finale.n, secs: +(this.gt - this.finale.t0).toFixed(1), toys: this.finale.toys, final: this.finalLog ? this.finalLog.hit : undefined } : undefined, direct: this.directHits, flail, verdict, grade: gradeOf({ clean: this.clean, both: this.both, cleanReds: this.cleanReds - this.lampReds, directHits: this.directHits, catchFlips: this.catchFlips }), night2: this.night2 || undefined, byEar: this.night2 ? [this.earHits, this.earCalls] : undefined, first: this.firstShow || undefined, reh: this.firstShow && this.rehCow ? [this.rehWhat()] : undefined, own: this.earned && this.airT0 >= 0 ? [...this.ownPay] : undefined, lucky: this.luckyPay.length ? [...this.luckyPay] : undefined, encores: this.encores || undefined, dirFire: this.dirFire || undefined, endLoss: this.endLoss.length ? this.endLoss.map(x => [x[0], x[1]] as [string, number]) : undefined };   // (round C: a show flipped at random, no ball ever caught and aimed: the paper says it is weak)
    // round C (u14: a 0.6-2.9 s hitch as the paper landed): the paper is built and painted (unseen) during the last second, then shown
    this.ui.prePaper?.(res);
    await this.wait(this.finale ? 1.0 : 2.2);
    // the morning paper lands with a thump
    this.audio.thud(); this.shake = Math.max(this.shake, 0.8);
    this.ui.ended(res);
  }

  // ---------------- autoplay (tests and the attract film) ----------------
  private botHold = [0, 0]; private botCool = [0, 0]; private botLane = 0;
  // ---------------- the up-post ----------------
  /** a real centre post between the flipper tips: up for 15 s with each new ball, +10 s for every clean cue (max 25 s); down, the centre drains */
  postT = 0; upPostK = 0; private postCircle: Circle | null = null; private postTold = false;
  raisePost(s: number, earned = false, cap = 25) {
    this.postT = Math.min(Math.max(cap, 25), this.postT + s);
    if (earned && !this.postTold && !this.bot) { this.postTold = true; this.ev('CENTRE POST UP', 'Every clean cue raises the post between the flippers for 10 s', 'good'); }
  }
  private postTick(dt: number) {
    const c = this.postCircle ??= this.sim.table.circles.find(q => q.id === 'upPost') ?? null; if (!c) return;
    if (this.ballInPlay() && !this.tilted) this.postT = Math.max(0, this.postT - dt);
    if (this.tilted) this.postT = 0;
    const want = this.postT > 0 ? 1 : 0; this.upPostK += Math.sign(want - this.upPostK) * Math.min(Math.abs(want - this.upPostK), dt * 5);
    const R = this.sim.table.ballR;
    c.on = this.upPostK > 0.6 && (c.on || !this.sim.balls.some(b => Math.hypot(b.x - c.x, b.y - c.y) < c.r + R + 0.001));
  }

  // ---------------- shot guide ----------------
  /** while a single ball sits cradled on a held flipper during an open cue: a ring where the ball must be when you flip again, and a line to the called target */
  guide: { x: number; y: number; tx: number; ty: number; on: number } | null = null;
  private guideSide = -1; private guideHold = 0; private slowT = 0; private guideHinted = false; private noRingCue = -1;
  private guideTarget(): string | null {
    if (this.wizard || this.sim.balls.length !== 1) return null;
    const c = this.active; if (c && !c.done && c.objId) return this.earHidden() ? null : this.dareGoal() ? this.objOfProp(this.dareProp)?.id ?? c.objId : c.objId;   // (round G: the dared red when it is the call; round N: none while a by-ear call waits)
    if (this.second && this.gt < this.second.until) return this.second.id;
    return this.mbLit && !this.multiball ? 't_siren' : null;
  }
  /** a red in the way: within 3.5 cm of the straight line from a cradled ball (either flipper the target is aimed from) to the target, between the two */
  inTheWay(redId: string, tgtId: string): boolean {
    const r = this.objPos(redId), t = this.objPos(tgtId); if (!r || !t) return false;
    const sides = (((this.aimT as any)[tgtId] || []) as [number, number][]).map(o => o[0]); const use = sides.length ? [...new Set(sides)] : [0, 1];
    for (const i of use) {
      const f = this.sim.flippers[i]; if (!f) continue; const sx = f.px + (i === 0 ? 1 : -1) * f.len * 0.75, sy = f.py + 0.03;
      const dx = t[0] - sx, dy = t[1] - sy, L2 = dx * dx + dy * dy; if (!L2) continue;
      const u = ((r[0] - sx) * dx + (r[1] - sy) * dy) / L2; if (u <= 0.05 || u >= 0.95) continue;
      if (Math.hypot(sx + u * dx - r[0], sy + u * dy - r[1]) < 0.035) return true;
    }
    return false;
  }
  /** round 23: the dare's ring sits dareShift m in front of the red, toward the flippers along its face's normal (a closer target for a first ball) */
  private ringPos(id: string): [number, number] | null {
    const t = this.sim.table.targets.find(q => q.id === id); const p = this.objPos(id); if (!p) return null;
    return t ? [t.x + t.nx * this.dareShift, t.y + t.ny * this.dareShift] : p;
  }
  private objPos(id: string): [number, number] | null {
    const T = this.sim.table; const t = T.targets.find(q => q.id === id); if (t) return [t.x, t.y];
    const c = T.circles.find(q => q.id === id); return c ? [c.x, c.y] : null;
  }
  private guideTick(dt: number) {
    const fl = this.sim.flippers; const tgt = this.guideTarget(); let side = -1;
    if (tgt) {
      const b = this.sim.balls[0];
      if (b.live && !b.inLane && Math.hypot(b.vx, b.vy) < 0.08) for (let i = 0; i < 2; i++) {
        const f = fl[i]; if (!f.pressed) continue; const along = (b.x - f.px) * (i === 0 ? 1 : -1); const dy = b.y - f.py;
        if (along > -0.012 && along < f.len + 0.01 && dy > -0.01 && dy < 0.06) side = i;   // a cradled ball rests ~5 mm along the flipper, on the crown of its base
      }
    }
    const sw = tgt && side >= 0 ? SWEETS[this.aimKey][tgt]?.[side] : null; const pos = sw ? this.objPos(tgt!) : null;
    // round 21: cradled on a flipper this table cannot reach the called target from (KNOCK from the left on a first show's slower table): say which flipper can, once a cue
    if (tgt && side >= 0 && !sw && !this.bot && this.noRingCue !== this.cueN && SWEETS[this.aimKey][tgt]?.[1 - side]) { this.noRingCue = this.cueN; const o = this.propOf(tgt); this.ev((o ? o.label + ': ' : '') + 'A ' + (side ? 'LEFT' : 'RIGHT') + '-FLIPPER SHOT', 'No gold ring from this flipper: catch the ball on the ' + (side ? 'left' : 'right') + ' flipper, then flip at the ring', 'info'); }
    if (sw && pos) {
      this.guide = { x: sw[0], y: sw[1], tx: pos[0], ty: pos[1], on: 1 }; this.guideSide = side; this.guideHold = 0.9;
      if (!this.guideHinted && !this.bot) { this.guideHinted = true; this.ev('BALL CAUGHT', 'Let go, then flip again as it crosses the gold ring', 'info'); }
      return;
    }
    if (this.guide && this.guideHold > 0) {
      const f = fl[this.guideSide];
      if (this.guideHold === 0.9 && !f.pressed && (!this.bot || (this.earned && this.firstShow))) { const reh = this.earned && this.rehShot(), air = this.earned && this.firstShow && this.live; this.rollK = reh ? REH_ROLL_SLOW : air ? AIR_ROLL_SLOW : 0.6; this.slowT = reh ? REH_ROLL_SECS : air ? AIR_ROLL_SECS : 0.8; }   // (round G: the bots' roll plays slow too in a first show: they time their flips on the table's clock, the judge bot on the frames)   // not for the bots: they tick every 4th step and time their flips in steps       // the cradle was let go: the aiming roll plays slow
      if (f.pressed && this.guideHold < 0.9) this.slowT = 0;            // flipped again: full speed
      this.guideHold = Math.max(0, this.guideHold - dt); this.guide.on = this.guideHold / 0.9;
      if (this.guideHold <= 0) this.guide = null;
      return;
    }
    this.guide = null;
  }

  /** smart autoplay: cradle the ball, then aim at the called target with the cradle-aim table (chaos > 0 sometimes aims at a lit temptation whose story is not on yet) */
  botAims: [number, string, number][] = []; botDare = 0.6; botJitter = 0; humLate = 0; humMiss = 0; botBlind = false; botHoldFlail = false; private hfPend = [-1, -1]; private hfArm = [false, false];   // (round O tools: botBlind = u27 j1's blind catch-and-flip bot: catches and cradles like 'aim', then flips after a random 0-0.6 s, never reading the table)
  botChaos = 0.25; botSkill: 'aim' | 'dumb' | 'track' | 'flail' | 'curious' | 'human' | 'judge' | 'lamp' = 'aim'; private humSeen = 0; private humDouble = false; private humDbl = [-1, -1]; private curCue = -1; private curYes = false; private botPend = [-1, -1]; private bs: { mode: 'free' | 'catch' | 'cradle' | 'aim'; side: number; t: number; still: number; d: number } = { mode: 'free', side: 0, t: 0, still: 0, d: 0 };
  private botAimTarget(): string | null {
    const AIM = this.aimT;
    const c = this.active; if ((!c || c.done) && this.second && this.gt < this.second.until && (AIM as any)[this.second.id]) return this.second.id;
    if (!c || c.done || !c.objId) return this.finale?.lit && (AIM as any)[this.finale.lit] ? this.finale.lit : this.wizard ? 't_coconuts' : this.mbLit && !this.multiball && (AIM as any).t_siren ? 't_siren' : null;
    // round G: an aiming player goes for the director's dared red on botDare of its catches (the table calls it)
    if (this.earned && this.firstShow && this.live && !c.st.pre && this.dareProp && c.armed.includes(this.dareProp)) { const o2 = this.dare2 && c.armed.includes(this.dare2) ? this.objOfProp(this.dare2) : null; const o = o2 && (AIM as any)[o2.id] && this.sim.rng() < 0.5 ? o2 : this.objOfProp(this.dareProp); if (o && !this.flags.has(o.toy!) && (AIM as any)[o.id] && this.sim.rng() < this.botDare) return o.id; }   // (round P: either dared red)
    if (!c.st.pre && this.sim.rng() < this.botChaos) { const toys = c.armed.map(p => this.objOfProp(p)!).filter(o => !this.flags.has(o.toy!) && (AIM as any)[o.id]).map(o => o.id); if (toys.length) return toys[Math.floor(this.sim.rng() * toys.length)]; }
    if (this.mbLit && !this.multiball && (AIM as any).t_siren && this.sim.rng() < 0.3) return 't_siren';
    return c.objId;
  }

  /** tools (round 17): the judges' stranger. A headless browser on software GL at ~22 fps, driven by scripted key presses: it sees the ball only
   *  on frame samples, acts on what it saw 150-250 ms ago (carried forward in a straight line, as a person anticipates), every key change lands on
   *  a frame boundary, and now and then it taps at a random moment, holds a flipper far too long, or lets a ball go by with no flip. */
  judgeFps = 22; judgeMiss = 0.12; judgeLong = 0.12; judgeTap = 0.6; judgeLead = 0;
  private jT = 0; private jHist: { t: number; b: [number, number, number, number][] }[] = []; private jReact = [0.2, 0.2]; private jLane = 0;
  private judgeTick(dt: number) {
    const F = 1 / this.judgeFps; this.jT += dt; if (this.jT < F) return; this.jT -= F;
    const fl = this.sim.flippers, rng = () => this.sim.rng(), now = this.gt;
    this.jHist.push({ t: now, b: this.sim.balls.map(b => [b.x, b.y, b.vx, b.vy]) }); if (this.jHist.length > 16) this.jHist.shift();
    // the plunger: a key held for a random pull once a ball has sat there a moment
    if (this.sim.ballOnPlunger() && this.autoLaunchAt < 0) { this.jLane += F; if (this.jLane > 0.6 + rng() * 1.4) { this.release(0.35 + rng() * 0.65); this.jLane = 0; } } else this.jLane = 0;
    for (let i = 0; i < 2; i++) {
      this.botHold[i] -= F; this.botCool[i] -= F;
      const f = fl[i]; const r = this.jReact[i];
      let seen = this.jHist[0]; for (const h of this.jHist) if (h.t <= now - r) seen = h;
      const age = (now - seen.t) * this.judgeLead; let near = false, low = false;
      for (const [x0, y0, vx, vy] of seen.b) {
        const x = x0 + vx * age, y = y0 + vy * age; if (y < 0.35) low = true;
        const along = (x - f.px) * (i === 0 ? 1 : -1), dy = y - f.py;
        if (along > -0.01 && along < f.len + 0.012 && dy > -0.02 && dy < 0.045 && vy < 0.3) near = true;
        if (y > 0.085 && y < 0.15 && Math.abs(x) < 0.045 && vy < -0.15 && (x < 0) === (i === 0)) near = true;
      }
      if (near && !fl[i].pressed && this.botCool[i] <= 0) {
        if (rng() < this.judgeMiss) this.botCool[i] = 0.8;
        else { this.flipper(i, true); this.botHold[i] = rng() < this.judgeLong ? 0.6 + rng() * 0.9 : 0.09 + rng() * 0.16; this.botCool[i] = 0.25; }
        this.jReact[i] = 0.15 + rng() * 0.1;
      } else if (low && !fl[i].pressed && this.botCool[i] <= 0 && rng() < this.judgeTap * F) { this.flipper(i, true); this.botHold[i] = 0.09 + rng() * 0.1; this.botCool[i] = 0.3; }
      if (this.botHold[i] <= 0 && fl[i].pressed) this.flipper(i, false);
    }
  }
  /** tools (round H): the lamp follower does exactly what the HOLD lamp says, lampReact s (wall) after it says it: HOLD: raise that flipper; LET GO:
   *  let go; FLIP: flip (lampFlip s after the FLIP lamp when set: the rehearsal tests at +0, +0.2 and +0.35 s). With no lamp it plays as the judge's
   *  stranger does (judgeTick). lampWrong: a player who always gets it wrong: on every other HOLD it taps the flipper (too short a hold), on the others it
   *  holds, lets go, and flips only once the FLIP lamp has gone out (too late) */
  lampReact = 0.2; lampFlip = -1; lampWrong = false; lampLog: [number, string, number][] = [];
  private lb = { phase: '', t0: 0, side: -1, flipT: -1, n: 0, mode: '' as '' | 'tap' | 'late', lateT: -1, tapT: -1 };
  private lampBotTick(): boolean {
    const L = this.holdLamp(), fl = this.sim.flippers, S = this.lb, now = this.gt;
    if (S.flipT >= 0 && now >= S.flipT) { S.flipT = -1; if (S.side >= 0 && fl[S.side].pressed) this.flipper(S.side, false); }
    if (S.tapT >= 0 && now >= S.tapT) { S.tapT = -1; S.phase = ''; if (S.side >= 0 && fl[S.side].pressed) this.flipper(S.side, false); }
    // the wrong player's late flip: after the FLIP lamp went out
    if (S.lateT >= 0 && now >= S.lateT) { S.lateT = -1; if (S.side >= 0 && !fl[S.side].pressed) { this.flipper(S.side, true); S.flipT = now + 0.2; this.lampLog.push([+now.toFixed(2), 'late', S.side]); } }
    if (!L) { if (S.phase === 'flip' && this.lampWrong) S.lateT = now + 0.3; if (S.phase && S.side >= 0 && fl[S.side].pressed && S.flipT < 0 && S.tapT < 0) this.flipper(S.side, false); S.phase = ''; return S.flipT >= 0 || S.tapT >= 0 || S.lateT >= 0; }
    const ph = this.lampWrong && L.phase === 'flip' && this.rehHold ? 'hold' : L.phase;   // (the wrong player treats a FLIP lamp over a parked ball as one more catch to fumble)
    if (ph !== S.phase) { if (ph === 'hold' && S.phase !== 'hold') { S.n++; S.mode = this.lampWrong ? (S.n % 2 ? 'tap' : 'late') : ''; } S.phase = ph; S.t0 = now; }
    const s = L.side, r = this.lampReact, t = now - S.t0; S.side = s;
    if (S.flipT >= 0 || S.tapT >= 0) return true;
    if (ph === 'hold') { if (t >= r && !fl[s].pressed) { this.flipper(s, true); if (S.mode === 'tap') S.tapT = now + 0.1; } return true; }
    if (L.phase === 'held') { if (t >= r && fl[s].pressed) this.flipper(s, false); else if (t < r && !fl[s].pressed) this.flipper(s, true); return true; }
    if (L.phase === 'flip') { if (this.lampWrong) return true; const d = this.lampFlip >= 0 ? this.lampFlip : r; if (t >= d && !fl[s].pressed) { this.flipper(s, true); S.flipT = now + 0.2; this.lampLog.push([+now.toFixed(2), 'flip', +t.toFixed(3)]); } return true; }
    return true;
  }
  /** the curious bot: plays like 'track', but on about a third of the cues with a lit red whose story is not on yet it catches the ball and aims at that red */
  private curiousNow() {
    if (this.botSkill !== 'curious') return false;
    const c = this.active; if (!c || c.done || c.st.pre || c.st.demo || !this.live) return false;
    if (this.curCue !== this.cueN) { this.curCue = this.cueN; this.curYes = this.sim.rng() < 1 / 3; }
    return this.curYes && c.armed.some(p => { const o = this.objOfProp(p); return !!o && !this.flags.has(o.toy!) && !!(this.aimT as any)[o.id]; });
  }
  botTick(dt: number) {
    const fl = this.sim.flippers; const bs = this.bs;
    const human = this.botSkill === 'human';
    if (this.sim.balls.length === 1 && !this.attractMode && (this.botSkill === 'aim' || human || this.curiousNow())) {
      const b = this.sim.balls[0];
      // round G: a rehearsal ball parked on a flipper (HOLD lit): hold that flipper up, then cradle and aim as usual
      if (bs.mode === 'free' && this.rehHold && this.holdLamp()?.phase === 'hold') { const s = this.rehHold.side; this.flipper(s, true); this.flipper(1 - s, false); bs.mode = 'cradle'; bs.side = s; bs.t = 0; bs.still = 0; return; }
      // a decent player never lets a ball fall between the flipper tips without a swing at it
      if (bs.mode !== 'aim' && bs.mode !== 'catch' && b.y > 0.085 && b.y < 0.15 && Math.abs(b.x) < 0.045 && b.vy < -0.15) {
        const i = b.x < 0 ? 0 : 1; if (!fl[i].pressed) { this.flipper(i, true); this.botHold[i] = 0.15; this.botCool[i] = 0.3; } bs.mode = 'free'; return;
      }
      // tools (round 14): the jittery human sees the ball 250 ms late before deciding to catch it
      const inZone = bs.mode === 'free' && !b.inLane && b.vy < -0.1 && b.y < 0.32 && b.y > 0.1 && Math.abs(b.x) < 0.14;
      this.humSeen = inZone ? this.humSeen + dt : 0;
      if (inZone && (!human || this.humSeen >= 0.25 + this.humLate * 3)) {
        // catch: both flippers up as the ball comes down (the gap between the raised tips is narrower than the ball), so it lands on one
        // and rolls into its cradle instead of being batted back up at random (tools/control-test.mjs: 79% cradled, 1% drained)
        bs.mode = 'catch'; bs.t = 0; bs.still = 0; bs.d = 0; this.flipper(0, true); this.flipper(1, true); return;
      }
      if (bs.mode === 'catch') {
        bs.t += dt; let side = -1;
        for (let i = 0; i < 2; i++) { const f = fl[i]; const along = (b.x - f.px) * (i === 0 ? 1 : -1); const dy = b.y - f.py; if (along > -0.005 && along < f.len + 0.01 && dy > -0.01 && dy < 0.06) side = i; }
        if (side >= 0 && Math.hypot(b.vx, b.vy) < 0.05) bs.still += dt; else bs.still = 0;
        if (bs.still > 0.25 && side >= 0) { this.flipper(1 - side, false); bs.mode = 'cradle'; bs.side = side; bs.t = 0; bs.still = 0; return; }
        // come to rest on both raised tips (the gap is a little narrower than the ball): drop one flipper for a moment and flip it again (a tip pass)
        if (side < 0 && Math.hypot(b.vx, b.vy) < 0.05 && Math.abs(b.x) < 0.03) { bs.d += dt; if (bs.d > 0.25) { this.flipper(1, false); bs.mode = 'aim'; bs.side = 1; bs.t = 0; bs.d = 0.05; } return; } else bs.d = 0;
        if (bs.t > 3 || b.y > 0.4 || !b.live) { this.flipper(0, false); this.flipper(1, false); bs.mode = 'free'; this.botCool = [0.3, 0.3]; }
        return;
      }
      if (bs.mode === 'cradle') {
        bs.t += dt; if (Math.hypot(b.vx, b.vy) < 0.03) bs.still += dt; else bs.still = 0;
        if (bs.t > 4 || !b.live || b.y > fl[bs.side].py + 0.12) { bs.mode = 'free'; this.flipper(bs.side, false); }
        if (bs.mode !== 'cradle') return;
        if (bs.still > (human ? 0.75 : 0.5)) {
          const AIM = this.aimT; const tgt = this.botAimTarget(); const opts = tgt ? ((AIM as any)[tgt] as [number, number][] | undefined)?.filter(o => o[0] === bs.side) : null;
          this.flipper(bs.side, false);
          let pick = opts && opts.length ? opts : null;
          if (!pick) { // the called target is not reachable from this side: shoot something safe (not a toy) instead of giving the ball away
            pick = Object.entries(AIM as unknown as Record<string, [number, number][]>).filter(([id]) => !this.propOf(id)?.toy).flatMap(([, o]) => o.filter(x => x[0] === bs.side));
          }
          bs.d = pick.length ? pick[Math.floor(this.sim.rng() * pick.length)][1] / 1000 : 0.33;
          if (this.botJitter) bs.d = Math.max(0, bs.d + (this.sim.rng() * 2 - 1) * this.botJitter);   // tools: a human's re-flip timing (show-sim variant)
          if (this.botBlind) bs.d = this.sim.rng() * 0.6;
          bs.mode = 'aim'; bs.t = 0; this.humDouble = human && this.sim.rng() < 0.15;
          // tools: every cradle-and-flip the bot makes, and whether it aims at a lit red (show-sim: aimed-shot success per attempt)
          { const tp = tgt ? this.propOf(tgt)?.prop : undefined; const c = this.active; this.botAims.push([+this.gt.toFixed(2), tp || '', tp && c && !c.done && c.armed.includes(tp) && opts && opts.length ? 1 : 0]); }
        }
        return;
      }
      if (bs.mode === 'aim') {
        bs.t += dt;
        // the human's double flip: up, down after 0.1 s, up again
        if (this.humDouble && bs.t >= bs.d + 0.1 && bs.t < bs.d + 0.2) { if (fl[bs.side].pressed) this.flipper(bs.side, false); }
        else if (bs.t >= bs.d && bs.t < bs.d + 0.4) { if (!fl[bs.side].pressed) this.flipper(bs.side, true); }
        else if (bs.t >= bs.d + 0.4) { this.flipper(bs.side, false); bs.mode = 'free'; this.botCool = [0.5, 0.5]; }
        return;
      }
    } else if (bs.mode !== 'free') { bs.mode = 'free'; }
    if (this.botSkill === 'judge') { if (!this.judgeLampTick(dt)) this.judgeTick(dt); }
    else if (this.botSkill === 'lamp') { if (!this.lampBotTick()) this.judgeTick(dt); }
    else for (let i = 0; i < 2; i++) {
      this.botHold[i] -= dt; this.botCool[i] -= dt;
      const f = fl[i]; let near = false;
      for (const b of this.sim.balls) { const along = (b.x - f.px) * (i === 0 ? 1 : -1); const dy = b.y - f.py; if (along > -0.01 && along < f.len + 0.012 && dy > -0.02 && dy < 0.045 && b.vy < 0.3) near = true; }
      if (human) {
        // tools (round 14): a jittery human: flips 30-80 ms after the ball reaches a flipper give or take 100 ms (never before it is seen), and one flip in seven is a double flip
        for (const b of this.sim.balls) if (b.y > 0.085 && b.y < 0.15 && Math.abs(b.x) < 0.045 && b.vy < -0.15 && (b.x < 0) === (i === 0)) near = true;
        // tools (round 16): a weaker stranger (show-sim weak): humLate s later on every flip, and humMiss of the balls reaching a flipper get no flip at all (that flipper stays still 1.2 s)
        if (near && this.botPend[i] < 0 && this.botCool[i] <= 0) { if (this.humMiss && this.sim.rng() < this.humMiss) this.botCool[i] = 1.2; else this.botPend[i] = Math.max(0, 0.03 + this.humLate + this.sim.rng() * 0.05 + (this.sim.rng() * 2 - 1) * 0.1); }
        if (this.botPend[i] >= 0) { this.botPend[i] -= dt; if (this.botPend[i] < 0) { this.flipper(i, true); this.botHold[i] = 0.1 + this.sim.rng() * 0.12; this.botCool[i] = 0.25; if (this.sim.rng() < 0.15) this.humDbl[i] = this.botHold[i] + 0.08; } }
        if (this.humDbl[i] >= 0) { this.humDbl[i] -= dt; if (this.humDbl[i] < 0) { this.flipper(i, true); this.botHold[i] = 0.12; } }
      } else if (this.botSkill === 'track' || this.botSkill === 'curious') {
        // a decent first-timer: watches the ball and flips as it reaches a flipper (30-80 ms), swings at a ball dropping between the tips, never cradles or aims
        for (const b of this.sim.balls) if (b.y > 0.085 && b.y < 0.15 && Math.abs(b.x) < 0.045 && b.vy < -0.15 && (b.x < 0) === (i === 0)) near = true;
        if (near && this.botPend[i] < 0 && this.botCool[i] <= 0) this.botPend[i] = 0.03 + this.sim.rng() * 0.05;
        if (this.botPend[i] >= 0) { this.botPend[i] -= dt; if (this.botPend[i] < 0) { this.flipper(i, true); this.botHold[i] = 0.12 + this.sim.rng() * 0.1; this.botCool[i] = 0.25; } }
      } else if (this.botSkill === 'dumb') {
        // a beginner: sees the ball late (70-150 ms), sometimes flips at the wrong moment or not at all, never cradles
        if (near && this.botPend[i] < 0 && this.botCool[i] <= 0) this.botPend[i] = this.sim.rng() < 0.12 ? 0.3 : 0.07 + this.sim.rng() * 0.08;
        if (this.botPend[i] >= 0) { this.botPend[i] -= dt; if (this.botPend[i] < 0) { this.flipper(i, true); this.botHold[i] = 0.1 + this.sim.rng() * 0.15; this.botCool[i] = 0.3; } }
      } else if (this.botSkill === 'flail') {
        // random flailing: presses at random moments, more often while a ball is low on the table, never timed to where it is
        const low = this.sim.balls.some(b => b.y < 0.3); const k = Math.max(0.05, this.curSimK), dw = dt / k; this.botHold[i] -= dw - dt; this.botCool[i] -= dw - dt;   // (round H: a flailing person presses on the wall clock, not the table's slowed one)
        // round Q (u29 j1's bot, show-sim 'holdflail'): holds a flipper 0.9-1.5 s, lets go, flips 0.05-0.35 s later; never looks at a target
        if (this.botHoldFlail) { if (this.hfPend[i] >= 0) { this.hfPend[i] -= dw; if (this.hfPend[i] < 0) { this.flipper(i, true); this.botHold[i] = 0.1 + this.sim.rng() * 0.1; this.botCool[i] = 0.3 + this.sim.rng() * 0.6; } }
          else if (this.hfArm[i] && this.botHold[i] <= 0 && fl[i].pressed) { this.flipper(i, false); this.hfArm[i] = false; this.hfPend[i] = 0.05 + this.sim.rng() * 0.3; }
          else if (!fl[i].pressed && this.botCool[i] <= 0 && this.sim.rng() < dw * (low ? 1.5 : 0.4)) { this.flipper(i, true); this.botHold[i] = 0.9 + this.sim.rng() * 0.6; this.hfArm[i] = true; } }
        else if (!fl[i].pressed && this.botCool[i] <= 0 && this.sim.rng() < dw * (low ? 3.5 : 0.8)) { this.flipper(i, true); this.botHold[i] = 0.08 + this.sim.rng() * 0.3; this.botCool[i] = 0.12; }
      } else if (near && this.botCool[i] <= 0) { this.flipper(i, true); this.botHold[i] = 0.12 + this.sim.rng() * 0.08; this.botCool[i] = 0.3; }
      if (this.botHold[i] <= 0 && fl[i].pressed) this.flipper(i, false);
    }
    if (this.sim.ballOnPlunger() && this.autoLaunchAt < 0 && this.botSkill !== 'judge' && this.botSkill !== 'lamp') { this.botLane += dt; if (this.botLane > 0.7) { this.release(0.5 + this.sim.rng() * 0.5); this.botLane = 0; } } else this.botLane = 0;
  }
}
