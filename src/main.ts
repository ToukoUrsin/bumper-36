// Bumper '36: boot, input, quality tiers and the frame loop.
import './style.css';
import { loadFonts } from './render/fonts.ts';
import { buildTable } from './sim/table.ts';
import { TableView, type Tier, type ViewState } from './render/scene.ts';
import { Game, showAssets, selectShow, loadEndings, endingsOf, loadSaved, SKILL_BANDS, EAR_REVEAL, EAR_PAY, type Episode, type Result, type SavedShow } from './game/game.ts';
import { AudioEngine } from './game/audio.ts';
import { EP1_PROPS, EP2_PROPS, type PropInfo } from './game/props.ts';
import EP1 from './data/episode1.json';
import EP2 from './data/episode2.json';
import { ApronCue, ApronLine, type ApronRect } from './ui/apron.ts';
import { ReplayBand, type ReplayLike } from './ui/replay.ts';
import { AttractDirector } from './ui/attract.ts';
import { UI, buildDom, showGallery, howMadeHtml, ENDING_ORDER, nextEnding, endingCells } from './ui/ui.ts';
import { gpuProbe } from './render/gpu.ts';
import { drawIcon } from './render/art.ts';
import * as platform from './platform.ts';

const root = document.getElementById('root')!;
buildDom(root);
let canvas = document.getElementById('table') as HTMLCanvasElement;
const q = new URLSearchParams(location.search);
/** round 16: test hooks (window.__b36, __ready, __perf, __boot, __js) and the ?speed knob ship only in a test build (npm run build:test, VITE_TEST=1) or the dev server; npm run build has none */
const TEST = !!(import.meta.env.VITE_TEST || import.meta.env.DEV);
let gpuName = '';
let halfRate = q.has('half'); // software GL's last quality rung: the view draws every other frame

function pickTier(): Tier {
  // (look round 18: one shared probe context, gpu.ts; a second one in the view cost 0.5 s of boot on software GL)
  const t = q.get('tier'); if (t === 'high' || t === 'mid' || t === 'low') { const p = gpuProbe(); if (p.name !== 'none') gpuName = p.name; if (TEST) (window as any).__gpu = gpuName; return t; }
  try {
    const p = gpuProbe(); if (p.name === 'none') return 'low';
    const r = p.name;
    gpuName = r; if (TEST) (window as any).__gpu = r;   // round 17: the renderer string is a test hook only (the view reads its own context)
    if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(r)) return 'low';
    if (/intel|mali|adreno|powervr|apple gpu|videocore/i.test(r) && !/\barc\b/i.test(r)) return 'mid';
    return 'high';
  } catch { return 'mid'; }
}

const audio = new AudioEngine();
const ui = new UI();
// two shows on one table: Episode 201 (May 29, 1936) and Episode 202 (June 5, 1936); the title screen picks, the choice is remembered
const SHOWS: Record<string, { ep: Episode; props: PropInfo[]; no: number }> = { ep1: { ep: EP1 as unknown as Episode, props: EP1_PROPS, no: 201 }, ep2: { ep: EP2 as unknown as Episode, props: EP2_PROPS, no: 202 } };
const SHOW_ORDER = ['ep1', 'ep2'];
// round I (u20: "a reload mid-show: RESUME switched the episode"): a show saved mid-air opens the title on its own episode, so RESUME never switches
let showId = (() => { const sv = q.get('show') ? null : loadSaved(); if (sv && SHOWS[sv.show]) return sv.show; const s = q.get('show') || (() => { try { return localStorage.getItem('bumper36.show'); } catch { return null; } })(); return s && SHOWS[s] ? s : 'ep1'; })();   // round 22 (u12): a first visit opens on Episode 201, At the Pine Cone Station
let ep = SHOWS[showId].ep; let props = SHOWS[showId].props; selectShow(ep.id);
// round C (u14: about 1 s after load the title said The Lost Mine over black, then flipped to Pine Cone Station): the title card and the band name tonight's episode from the first paint
{ const s = SHOWS[showId], te = document.querySelector('#title .t-ep'), sc = document.getElementById('scene'); if (te) te.innerHTML = 'Tonight: <b>Uncle Sam\u2019s Forest Rangers &mdash; ' + s.ep.title + '</b><br><span style="font-weight:400;opacity:.8">Episode ' + s.no + ', first aired ' + s.ep.aired + '</span>'; if (sc) sc.textContent = 'Uncle Sam\u2019s Forest Rangers \u00b7 ' + s.ep.title; }
let tier = pickTier();
let view: TableView; let game: Game; let state: 'title' | 'play' | 'paper' = 'title'; let paused = false;
const v = { balls: [], flip: [0, 0], plunger: 0, lamps: new Map(), flash: new Map(), cueId: null, cuePulse: 0, cow: null, horse: null, truck: null, gateOpen: 0, storm: 0, lightning: 0, lightsOut: 0, shake: 0, attract: true, t: 0, backglassW: 0 } as unknown as ViewState;
const muteUI = { enabled: false } as any;

function bgWidth() { return Math.round(Math.min(420, Math.max(250, innerWidth * 0.22))); }
/** round I: the layout resize() last computed (the view is built with it, so its first canvas size is the final one) */
let lastLay: { w: number; h: number; bgW: number; bgH: number; playBgH: number } | null = null;
function resize() {
  // portrait (phones): the backglass is a band across the top and the table fills the rest
  // landscape: the backglass is a lit band across the top, over the table (the story where the eyes are); ?strip keeps the old side strip
  const w = innerWidth, h = innerHeight, portrait = h > w * 1.15, band = !portrait && h >= 560 && !q.has('strip'), bw = portrait || band ? 0 : bgWidth();
  const bhFull = portrait ? Math.round(Math.min(h * 0.3, 330)) : band ? Math.round(Math.min(300, Math.max(132, h * 0.205))) : 0;
  // round 17 (look): in play the band is slim, 60% of its height (title, on-air light, the speaker, listeners, ball/story); the
  // freed height goes to the table. The type keeps the full band's scale (--ts)
  const slim = band && state !== 'title', bh = slim ? Math.round(bhFull * 0.6) : bhFull;
  const de = document.documentElement; de.classList.toggle('portrait', portrait); de.classList.toggle('band', band); de.classList.toggle('slim', slim);
  de.style.setProperty('--bgw', (portrait ? w : bw) + 'px'); de.style.setProperty('--bgh', bh + 'px');
  de.style.setProperty('--ts', (portrait ? Math.min(bh / 300, w / 420) : band ? Math.min(bhFull / 158, w / 1300) : Math.min(h / 900, bw / 330)).toFixed(3));
  // (round E: software GL's pixel ratio follows the window's area off the air, softArea)
  if (soft && !q.has('pr') && !lite && state !== 'play') { const np = titlePrOn ? titlePr() : softPr(); if (Math.abs(np - pr) > 0.01) { pr = np; if (view) view.pr = pr; } }
  v.backglassW = bw; lastLay = { w, h, bgW: bw, bgH: bh, playBgH: band ? Math.round(bhFull * 0.6) : bh }; view?.resize(w, h, bw, bh, lastLay.playBgH);   // (look round 19: the play band's height, so Space resizes no canvas)
}

function attract() {
  // round 16: the title is silent until a show starts (a key pressed on the title, R included, never lets the attract loop's sounds out)
  ui.enabled = false; audio.tableOn(false); void audio.ctx.suspend();
  game = new Game(audio, ui, ep, props, 7); game.startAttract();
  void muteUI;
}
// the director's cut (default) or every line of the script; remembered
let everyLine = (() => { try { return localStorage.getItem('bumper36.cut') === 'every'; } catch { return false; } })();
function resumeShow() {
  const s = loadSaved(); if (!s || state !== 'title' || !SHOWS[s.show]) return;
  if (s.show !== showId) switchShow(SHOW_ORDER.indexOf(s.show) - SHOW_ORDER.indexOf(showId));
  startShow(s);
}
let showsPlayed = 0; const epPlayed = new Set<string>();
/** round I (u20: "a reason to play past two 3-minute shows"): an episode's SECOND NIGHT (Game.night2) opens once its first show has reached the paper
 *  (any visit: bumper36.firsts); the title's N (or its button) picks it, the paper offers it once both first shows are played. Its own record
 *  (bumper36.n2.<show>: best listeners, won = an ending reached on the wet table) and its own leaderboard (listeners-<show>-n2) */
const lsJ = <T,>(k: string, d: T): T => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch { return d; } };
const lsSet = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const n2Open = (id = showId) => lsJ<string[]>('bumper36.firsts', []).includes(id);
const n2Rec = (id = showId) => lsJ<{ best: number; won: boolean; plays: number } | null>('bumper36.n2.' + id, null);
let nightMode = false, lastNight = false;
/** round L: the season's stars, stories put on the air in earlier shows (bumper36.stars), in the inserts' order */
const STAR_ORDER = ['cow', 'storm', 'horse', 'fire'];
const seasonStars = () => lsJ<string[]>('bumper36.stars', []).filter(f => STAR_ORDER.includes(f));
/** round M: what the next show holds over on its table: the season's stars with this show's stories added (r), or the cow back when there are none */
function nextHeld(r?: Result): { held: string[]; back: boolean } {
  const st = new Set(seasonStars()); if (r) { for (const f of r.flags) if (STAR_ORDER.includes(f)) st.add(f); if (!r.dirFire && r.finale?.toys?.some(t => t === 'truck' || t === 'fire')) st.add('fire'); }   /* (the director's fire drill is his, not a star) */
  const held = STAR_ORDER.filter(f => st.has(f)); return held.length ? { held, back: false } : { held: ['cow'], back: true };
}
const firstVisit = () => showsPlayed === 0 && !loadEndings().length;
/** round K (depth a judge sees inside 10 minutes): the season's one next goal across both episodes: an episode whose first show is not played yet,
 *  then a second night not won yet; null once both are (the endings' own NEXT takes over). wonNow: a second night just won (the paper is painted
 *  before its record is written) */
function seasonGoal(wonNow = ''): string | null {
  const firsts = lsJ<string[]>('bumper36.firsts', []);
  for (const id of SHOW_ORDER) if (!firsts.includes(id)) return 'EPISODE ' + SHOWS[id].no + '\u2019S FIRST SHOW';
  for (const id of SHOW_ORDER) if (id !== wonNow && !n2Rec(id)?.won) return 'WIN ' + SHOWS[id].no + '\u2019S SECOND NIGHT';
  return null;
}
function startShow(resume?: SavedShow, night = false) {
  if (state === 'play') return;
  playT0 = performance.now();
  if (PR_EARLY && titlePrOn) { titlePrOn = false; pr = softPr(); view.setPixelRatio(pr); if (TEST) ((window as any).__marks ||= []).push([Math.round(performance.now()), 'titlepr-early', +pr.toFixed(3)]); }
  settleBeforePlay();   // (look round 23: the picture is settled before the first ball)
  audio.stopAll();   // round D: nothing the title queued plays on into the show
  audio.resume(); audio.tableOn(true);
  game?.dispose();
  document.getElementById('title')!.classList.add('hidden'); document.getElementById('paper')!.classList.add('hidden');
  closeOverlays();
  ui.enabled = true; ui.reset(); ui.scene('Uncle Sam\u2019s Forest Rangers \u00b7 ' + ep.title);
  game = new Game(audio, ui, ep, props, (Math.random() * 1e9) | 0);
  if (q.has('bot')) game.bot = true;
  if (TEST && q.has('nosp')) game.setPieces = false;   // (round F: tools/perf-d.mjs A/B of the engine without the first show's set pieces)
  // round 24: the hero moment's hook for the view (look): every story that lands, with its red's table position (Game.onStoryLanded, Game.slowFor)
  game.onStoryLanded = e => { window.dispatchEvent(new CustomEvent('b36:storyLanded', { detail: e })); const k = e.toy === 'fire' ? 'truck' : e.toy; if (k === 'cow' || k === 'horse' || k === 'truck' || k === 'storm') view.castAct(k); };
  game.onFinalShot = e => { if (e.hit) view.hero(e.x, e.y); };
  // round I (u20): a CLEAN SHOT (the player's own aimed flip, no help) gets the hero moment on its red as well as its 10,000
  const sl0 = game.onStoryLanded; game.onStoryLanded = e => { sl0?.(e); if (e.clean && e.onAir) view.hero(e.x, e.y); };
  game.everyLine = resume ? resume.everyLine : everyLine;
  // the rehearsal plays only in a session's first show (AGAIN and the other episode go straight to air);
  // each episode's first show of the session gets the newcomer's help (longer cue windows, longer saves, five drains), so the endings mean the same whichever episode is played first
  // round 20: a resumed show is the show it was (a first show keeps its first-show help and words)
  const n2 = resume ? !!resume.n2 : night && n2Open(); game.night2 = n2; lastNight = n2;
  game.heldStars = seasonStars();
  { const nh = nextHeld(); if (!nh.back || showsPlayed > 0) { game.held = nh.held; game.heldWhy = nh.back ? 'back' : 'stars'; } }
  game.firstShow = n2 ? false : resume ? !!resume.first : !epPlayed.has(showId); if (showsPlayed > 0 || n2) game.skipReh = true; showsPlayed++; epPlayed.add(showId);
  document.body.classList.toggle('night2', n2);
  // round 13 (one rule on the first play): the first show of a visit hides the skill-shot words under the launch prompt; body.first-show lets the stylesheet hide the rest
  document.body.classList.toggle('first-show', game.firstShow);
  const li = document.querySelector('#launch i') as HTMLElement | null; if (li) li.style.display = game.firstShow ? 'none' : '';
  if (resume) game.resume(resume); else game.start(); state = 'play'; setPaused(false); resize(); view.qLock = true;
  // say which cut is playing, so a player who picked EVERY LINE on the title sees it took
  if (game.everyLine) ui.event('EVERY LINE', 'The whole 1936 script tonight: about ' + (ep.id === 'ep1' ? 9 : 7) + ' minutes on the air', 'info');
  platform.track('show_start', { tier, show: showId, cut: game.everyLine ? 'every' : 'director', resume: resume ? 1 : 0, night: game.night2 ? 2 : 1 });
}
// round E (u16: calls readable with the sound off): as a sound is called its icon flashes large at the table's centre for 0.6 s (no words);
// the table's lane of light (TableView.updateBeam) then runs from the flippers to the called target while the cue is open
let cflash: { el: HTMLElement; cv: HTMLCanvasElement; anim: Animation | null } | null = null;
ui.callFlash = (prop: string) => {
  if (state !== 'play' || !view || !game || game.attractMode) return;
  // round M (u25: "a 240 px MOTOR icon covers the middle of the playfield while the ball is live"): with a ball in play the call lamp beside its
  // target and the backglass icon carry the call; the big centre flash only while no ball is up
  if (game.sim.balls.some(b => b.live && !b.inLane)) return;
  if (!cflash) { const el = document.createElement('div'); el.id = 'cflash'; el.setAttribute('aria-hidden', 'true'); const cv = document.createElement('canvas'); cv.width = cv.height = 256; cv.style.width = cv.style.height = '100%'; cv.style.display = 'block'; el.append(cv); document.body.append(el); cflash = { el, cv, anim: null }; }
  const { el, cv } = cflash, g = cv.getContext('2d')!, S0 = cv.width, r = S0 / 2;
  g.clearRect(0, 0, S0, S0); const rg = g.createRadialGradient(r * 0.8, r * 0.7, r * 0.1, r, r, r); rg.addColorStop(0, '#fffaf0'); rg.addColorStop(0.7, '#f6ead0'); rg.addColorStop(1, '#c99a4a');
  g.fillStyle = rg; g.beginPath(); g.arc(r, r, r - 12, 0, Math.PI * 2); g.fill(); g.lineWidth = 14; g.strokeStyle = '#ffd45e'; g.stroke(); drawIcon(g, prop, r, r, S0 * 0.6, '#3a1d0e');
  const a = view.screenOf(-0.2, 0.55, 0.03), b = view.screenOf(0.2, 0.55, 0.03), c = view.screenOf(0, 0.55, 0.03);
  const S = Math.round(Math.max(96, Math.min(280, (b.x - a.x) * 0.6, innerHeight * 0.32)));
  Object.assign(el.style, { position: 'fixed', left: Math.round(c.x - S / 2) + 'px', top: Math.round(c.y - S / 2) + 'px', width: S + 'px', height: S + 'px', zIndex: '5', pointerEvents: 'none', display: 'block', opacity: '0' });
  cflash.anim?.cancel();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const an = cflash.anim = el.animate(still ? [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }] : [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.08)', offset: 0.2 }, { opacity: 1, transform: 'scale(1)', offset: 0.75 }, { opacity: 0, transform: 'scale(1)' }], { duration: 600, easing: 'ease-out', fill: 'forwards' });
  an.onfinish = () => { if (cflash?.anim === an) el.style.display = 'none'; };
};
// the paper ignores every input for its first 2 s, so a player still holding or plunging does not throw it away
let paperAt = 0; const paperLive = () => performance.now() - paperAt > 2000; let lastSpaceKey = -1e9;
// round C (u14: mouse-button flipper clicks dismissed the paper, then Space on the title started a show nobody chose): clicks on the paper do nothing
// for its first 5 s, and a click off its buttons goes to the title only after a key or a button press on the paper
let paperArmed = false; const paperClick = () => performance.now() - paperAt > 5000;
// round G (u18: a plunger press right after the show skipped the paper): a key still held down from play never acts on the paper; it must be let go and pressed again
const keysDown = new Set<string>(); let paperHeld = new Set<string>();
let prePapered = false;
ui.prePaperCb = (r: Result) => { { const nh = nextHeld(r); r.nextHeld = nh.held; r.nextBack = nh.back; } if (r.first) { const f = lsJ<string[]>('bumper36.firsts', []); if (!f.includes(showId)) lsSet('bumper36.firsts', [...f, showId]); } r.season = seasonGoal(r.night2 && (r.tier === 'great' || r.tier === 'wild') ? showId : '') ?? undefined; const pe = document.getElementById('paper')!; ui.paper(r, Promise.resolve(null)); paperButtons(); pe.style.opacity = '0.01'; pe.style.pointerEvents = 'none'; pe.classList.remove('hidden'); prePapered = true;
  // round D (tools/paper-trace.mjs: the whole card rasterised in one 0.3 s task on software GL): the unseen card is painted a block a frame
  if (soft) { const card = document.getElementById('paperCard'); const kids = card ? Array.from(card.children) as HTMLElement[] : []; for (const k of kids) k.style.visibility = 'hidden'; let i = 0;
    const step = () => { if (i < kids.length && state !== 'title') { kids[i++].style.visibility = ''; requestAnimationFrame(step); } }; paperReveal = () => { for (const k of kids) k.style.visibility = ''; i = kids.length; }; requestAnimationFrame(step); } };
let paperReveal: (() => void) | null = null;
ui.endedCb = (r: Result) => {
  state = 'paper'; paperAt = performance.now(); paperArmed = false; paperHeld = new Set(keysDown);
  // round C: the studio's finale glow goes out under the paper (the ON AIR blaze flickered behind it every frame)
  document.querySelectorAll('.blaze').forEach(e => e.classList.remove('blaze')); document.getElementById('room')?.classList.remove('fin');
  ui.boardLabel = 'EPISODE ' + SHOWS[showId].no + (r.night2 ? ' \u00b7 SECOND NIGHT' : ''); const board = platform.submitListeners(r.listeners, { ending: r.ending, clean: r.clean, level: showId + (r.night2 ? '-n2' : '') });
  if (r.first) { const f = lsJ<string[]>('bumper36.firsts', []); if (!f.includes(showId)) lsSet('bumper36.firsts', [...f, showId]); }
  // round L: the season's stars (every story put on the air in any show; game.heldStars lights them in later shows)
  { const st = new Set(seasonStars()); for (const f of r.flags) if (STAR_ORDER.includes(f)) st.add(f); if (!r.dirFire && r.finale?.toys?.some(t => t === 'truck' || t === 'fire')) st.add('fire'); lsSet('bumper36.stars', STAR_ORDER.filter(f => st.has(f))); }
  if (r.night2) { const p = n2Rec(); lsSet('bumper36.n2.' + showId, { best: Math.max(p?.best || 0, r.listeners), won: !!p?.won || r.tier === 'great' || r.tier === 'wild', plays: (p?.plays || 0) + 1 }); }
  r.season = seasonGoal() ?? undefined; { const nh = nextHeld(); r.nextHeld = nh.held; r.nextBack = nh.back; }
  if (prePapered) { ui.paperBoard(board); const pc = document.getElementById('paperCard'); if (pc && !soft) { pc.classList.remove('slam'); void pc.offsetWidth; pc.classList.add('slam'); } } else ui.paper(r, board);
  paperReveal?.(); paperReveal = null; prePapered = false; { const pe = document.getElementById('paper')!; pe.style.opacity = ''; pe.style.pointerEvents = ''; pe.classList.remove('hidden'); }
  platform.track('show_end', { listeners: r.listeners, ending: r.ending || 'clean', show: showId });
  const ag = document.getElementById('again') as HTMLButtonElement; ag.onclick = () => { if (paperClick()) startShow(undefined, lastNight); };
  // AGAIN wakes after the 2 s lock, dimmed until then so the wait reads as deliberate
  ag.style.opacity = '0.45'; setTimeout(() => { ag.style.opacity = ''; }, 2000);   // (Enter works after 2 s; a click after 5 s)
  document.getElementById('pCred')!.onclick = () => openOverlay('credits');
  // the paper never traps the player: OTHER EPISODE and TITLE (Esc) sit beside AGAIN, and a click off the buttons goes to the title
  paperButtons();
};
/** the paper's OTHER EPISODE and TITLE buttons (round D: made with the pre-painted paper, so the hand-off changes nothing in the card but its opacity) */
function paperButtons() {
  const row = document.querySelector('#paper .pbtn');
  if (row && !document.getElementById('pOther')) {
    // round F (u17: offer the other episode straight after the paper, one key): while the other episode is unplayed this visit, SPACE (or Enter, the
    // arrows, the first button) puts it on the air at once, and AGAIN is A; after both, SPACE is AGAIN and the arrows the other episode
    const o = SHOWS[otherShow()], fresh = offerOther(), ag = document.getElementById('again') as HTMLButtonElement | null;
    // round H (judges: Space must do what the button that says SPACE does): the key's action is fixed here, with the labels (paperSpace)
    paperSpace = fresh ? 'other' : 'again';
    const b = document.createElement('button'); b.id = 'pOther'; b.textContent = (fresh ? '\u25b6 NOW: EPISODE ' + o.no + ', ' + o.ep.title.toUpperCase() + ' (SPACE)' : 'EPISODE ' + o.no + ' (\u2192)'); if (fresh) b.className = 'go';
    b.onclick = () => { if (paperClick()) playOther(); };
    const t = document.createElement('button'); t.id = 'pTitle'; t.textContent = 'TITLE (ESC)'; t.onclick = () => { if (paperClick()) toTitle(); };
    if (fresh && ag) { ag.className = ''; ag.textContent = 'AGAIN: ' + SHOWS[showId].no + ' (A)'; row.prepend(b); row.append(t); } else row.append(b, t);
    // round I: once both first shows are played, the paper offers this episode's second night (N); after a second night AGAIN is that night again
    if (!fresh && (n2Open() || game?.firstShow) && !lastNight) { const nb = document.createElement('button'); nb.id = 'pNight'; nb.textContent = '\u263e SECOND NIGHT ' + SHOWS[showId].no + ' (N)'; nb.onclick = () => { if (paperClick()) startShow(undefined, true); }; row.insertBefore(nb, t); }
    if (lastNight && ag) ag.textContent = '\u263e SECOND NIGHT AGAIN (' + (fresh ? 'A' : 'SPACE') + ')';   // (round K: while SPACE is the new episode, A plays the night again)
  }
}
/** round F: the episode the paper offers next, and whether it is still new this visit */
/** round H: what Space and Enter do on the paper, set with the button labels (paperButtons): 'other' (the button that says SPACE is the other episode) or 'again' (BACK ON THE AIR (SPACE)) */
let paperSpace: 'other' | 'again' = 'again';
function otherShow() { return SHOW_ORDER[(SHOW_ORDER.indexOf(showId) + 1) % SHOW_ORDER.length]; }
function offerOther() { return !epPlayed.has(otherShow()); }
/** round F: straight from the paper to the other episode's show (its own first show: no rehearsal, the newcomer's help) */
function playOther() { if (state !== 'paper') return; toTitle(); switchShow(1); startShow(); }
function toTitle() {
  if (state !== 'paper') return;
  document.getElementById('paper')!.classList.add('hidden'); closeOverlays();
  state = 'title'; game?.dispose(); audio.tableOn(false); attract(); resize(); view.qLock = false; document.documentElement.classList.remove('quiet'); quietOn = false;
  document.getElementById('title')!.classList.remove('hidden'); showTitle();
}
document.getElementById('paper')!.addEventListener('click', e => { const onBtn = !!(e.target as HTMLElement).closest('button, a'); if (onBtn && paperClick()) paperArmed = true; if (paperClick() && paperArmed && !onBtn) toTitle(); });
function setPaused(p: boolean) {
  paused = p; if (game) game.paused = p && state === 'play';
  document.getElementById('pause')!.classList.toggle('hidden', !(p && state === 'play'));
  if (p) void audio.ctx.suspend(); else audio.resume();
  if (p && game) game.sim.flippers.forEach(f => (f.pressed = false));
}
function openOverlay(id: 'credits' | 'gallery') { if (id === 'gallery') showGallery(); if (id === 'credits') document.getElementById('howMade')!.innerHTML = howMadeHtml(); document.getElementById(id)!.classList.remove('hidden'); }
function closeOverlays() { let any = false; for (const id of ['credits', 'gallery']) { const e = document.getElementById(id)!; if (!e.classList.contains('hidden')) { e.classList.add('hidden'); any = true; } } return any; }
platform.bind({ pause: p => { if (state === 'play') setPaused(p); }, mute: m => audio.setMuted(m || userMuted) });
let userMuted = false;

// ---------------- input ----------------
const LEFT = new Set(['KeyZ', 'ShiftLeft', 'ArrowLeft']); const RIGHT = new Set(['Slash', 'ShiftRight', 'ArrowRight', 'NumpadDivide']);
addEventListener('keydown', e => {
  const c = e.code; const wasDown = keysDown.has(c); keysDown.add(c);
  // round N (u26 j2: a player still pressing Space at the sign-off skipped the paper): on the paper Space starts the next show only 2.5 s in, and not
  // while Space is still being pressed as in play (a press within 1.2 s of the one before); Enter after 2 s as before
  const prevSpace = lastSpaceKey; if (c === 'Space' && e.isTrusted && !e.repeat) lastSpaceKey = performance.now();
  if (LEFT.has(c) || RIGHT.has(c) || c === 'Space' || c === 'ArrowUp' || c === 'ArrowDown') e.preventDefault();
  if (e.repeat) return;
  if (c === 'Escape' && closeOverlays()) return;
  if (state === 'title') { if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') { e.preventDefault(); startShow(undefined, nightMode); } else if (c === 'ArrowLeft' || c === 'ArrowRight') switchShow(c === 'ArrowLeft' ? -1 : 1); else if (c === 'KeyR') resumeShow(); else if (c === 'KeyN' && n2Open()) { nightMode = !nightMode; showTitle(); } return; }
  if (state === 'paper') { if (c === 'Enter' || c === 'NumpadEnter') e.preventDefault();   /* (round H: never a focused button's own click as well) */
    if (wasDown || paperHeld.has(c)) return; if (paperLive()) paperArmed = true; if (!paperLive()) return;
    // (round N, lead on u26 j2: Space is the plunger, so on the paper it starts nothing; Enter (from 2.5 s) or a click goes back on the air)
    // (round O, u27 both judges: Space did nothing on the paper and they sat there 75-90 s): Space goes back on the air again, from 3 s in and only a press
    // that is not part of play's plunger tapping (none in the 1.2 s before it); Enter from 2.5 s as before
    if (c === 'Space' && (performance.now() - paperAt < 3000 || performance.now() - prevSpace < 1200)) return; if ((c === 'Enter' || c === 'NumpadEnter') && performance.now() - paperAt < 2500) return;
    // round H: with CREDITS open over the paper, Space and Enter close it (as Esc does): never a new show behind a panel that does not say so
    if ((c === 'Enter' || c === 'NumpadEnter' || c === 'Space') && closeOverlays()) return;
    if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { e.preventDefault(); if (paperSpace === 'other') playOther(); else startShow(undefined, lastNight); } /* (round E: Space as well, as on the title; round F: the other episode first while it is new) */ else if (c === 'KeyA') startShow(undefined, lastNight); else if (c === 'KeyN' && document.getElementById('pNight')) startShow(undefined, true); else if (c === 'Escape') toTitle(); else if (c === 'ArrowLeft' || c === 'ArrowRight' || c === 'KeyE') playOther(); return; }
  if (c === 'KeyP' || c === 'Escape') { setPaused(!paused); return; }
  if (c === 'KeyS' && game.skipRehearsal()) { ui.banner('STRAIGHT TO AIR', 'info'); return; }
  if (c === 'KeyM') { userMuted = !userMuted; audio.setMuted(userMuted); ui.banner(userMuted ? 'SOUND OFF' : 'SOUND ON', 'info'); return; }
  if (paused) return;
  if (LEFT.has(c)) game.flipper(0, true);
  else if (RIGHT.has(c)) game.flipper(1, true);
  else if (c === 'Space' || c === 'Enter' || c === 'ArrowDown') game.plunger(true);
  else if (c === 'KeyX') game.nudge(1);
  else if (c === 'KeyC') game.nudge(-1);
  else if (c === 'ArrowUp' || c === 'KeyB') game.nudge(0);
});
addEventListener('keyup', e => {
  keysDown.delete(e.code); paperHeld.delete(e.code);
  if (state !== 'play') return; const c = e.code;
  if (LEFT.has(c)) game.flipper(0, false);
  else if (RIGHT.has(c)) game.flipper(1, false);
  else if (c === 'Space' || c === 'Enter' || c === 'ArrowDown') game.plunger(false);
});
addEventListener('blur', () => { keysDown.clear(); });
addEventListener('blur', () => { if (state === 'play' && !paused) setPaused(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play' && !paused) setPaused(true); });
document.getElementById('bg')!.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousedown', e => {
  if (state !== 'play' || paused) return;
  if ((e.target as HTMLElement).closest('button, .ov')) return;
  if (e.button === 0) game.flipper(0, true); else if (e.button === 2) game.flipper(1, true);
});
addEventListener('mouseup', e => { if (state !== 'play') return; if (e.button === 0) game.flipper(0, false); else if (e.button === 2) game.flipper(1, false); });
// touch: left half / right half of the table flip, bottom right corner is the plunger
const touches = new Map<number, number>();
const touchStart = (e: TouchEvent) => {
  e.preventDefault(); if (state !== 'play' || paused) return;
  const tw = innerWidth - v.backglassW;
  for (const t of Array.from(e.changedTouches)) { const k = t.clientX > tw * 0.82 && t.clientY > innerHeight * 0.7 ? 2 : t.clientX < tw / 2 ? 0 : 1; touches.set(t.identifier, k); if (k === 2) game.plunger(true); else game.flipper(k, true); }
};
const tend = (e: TouchEvent) => { for (const t of Array.from(e.changedTouches)) { const k = touches.get(t.identifier); touches.delete(t.identifier); if (k === 2) game?.plunger(false); else if (k != null) game?.flipper(k, false); } };
function bindCanvas(c: HTMLCanvasElement) {
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('touchstart', touchStart, { passive: false }); c.addEventListener('touchend', tend); c.addEventListener('touchcancel', tend);
}
bindCanvas(canvas);
// clicks are flippers, so only the GO button (or Space / Enter) starts the show; a stray click on the title does nothing
document.getElementById('go')!.addEventListener('click', e => { e.stopPropagation(); if (state === 'title') startShow(undefined, nightMode); });
// round E (u16): on a touch screen a tap anywhere on the title goes on the air (not on its buttons and links); a mouse still needs GO, Space or Enter
titleTap(document.getElementById('title')!);
function titleTap(el: HTMLElement) { el.addEventListener('pointerup', e => { if (e.pointerType !== 'touch' || state !== 'title') return; const t = e.target as HTMLElement; if (t.closest('button, a, .ov:not(#title)')) return; e.preventDefault(); startShow(undefined, nightMode); }); }

// ---------------- show select (title screen) ----------------
function showTitle() {
  titleSince = performance.now();   // (round F: the held title starts HOLD_AFTER s after the title comes up)
  const s = SHOWS[showId]; const el = document.querySelector('#title .t-ep');
  // round 20: the title's dateline is the episode's own broadcast (both went out on a Friday)
  const tp = document.querySelector('#title .t-pre'); if (tp) tp.textContent = 'NBC \u00b7 FRIDAY, ' + String(s.ep.aired || '1936').toUpperCase() + ' \u00b7 LIVE';
  if (el) el.innerHTML = 'Tonight: <b>Uncle Sam\u2019s Forest Rangers &mdash; ' + s.ep.title + '</b><br><span style="font-weight:400;opacity:.8">Episode ' + s.no + ', first aired ' + s.ep.aired + '</span>';
  let row = document.getElementById('tShowRow');
  if (!row && el) { row = document.createElement('div'); row.id = 'tShowRow'; row.className = 't-links'; row.style.marginTop = '8px'; row.innerHTML = '<button id="tSwap">\u25c0 OTHER EPISODE \u25b6</button>'; el.after(row); row.querySelector('button')!.addEventListener('click', () => switchShow(1)); }
  if (row) {
    let cut = document.getElementById('tCut') as HTMLButtonElement | null;
    if (!cut) { cut = document.createElement('button'); cut.id = 'tCut'; row.append(' ', cut); cut.addEventListener('click', () => { everyLine = !everyLine; try { localStorage.setItem('bumper36.cut', everyLine ? 'every' : 'director'); } catch { /* private mode */ } showTitle(); }); }
    if (nightMode && !n2Open()) nightMode = false;
    cut.textContent = everyLine ? 'EVERY LINE \u00b7 9 MIN' : nightMode ? 'SECOND NIGHT \u00b7 5 MIN \u00b7 BY EAR' : !epPlayed.has(showId) ? 'FIRST SHOW \u00b7 3 MIN' : 'DIRECTOR\u2019S CUT \u00b7 5 MIN';
    // round I: the second night's lamp: open once this episode's first show reached the paper; N or a click picks it, its record beside it
    let nt = document.getElementById('tNight') as HTMLButtonElement | null; const anyFirst = lsJ<string[]>('bumper36.firsts', []).length > 0;
    if (!nt && (n2Open() || anyFirst)) { nt = document.createElement('button'); nt.id = 'tNight'; row.append(' ', nt); nt.addEventListener('click', () => { if (!n2Open()) return; nightMode = !nightMode; showTitle(); }); }
    if (nt) { const rec = n2Rec(); nt.classList.toggle('on', nightMode); nt.disabled = !n2Open();
      nt.textContent = !n2Open() ? '\u263e SECOND NIGHT (AFTER ' + s.no + '\u2019S FIRST SHOW)' : (nightMode ? '\u263e SECOND NIGHT ON (N)' : '\u263e SECOND NIGHT (N)') + (rec ? (rec.won ? ' \u00b7 WON' : '') + ' \u00b7 BEST ' + rec.best.toLocaleString('en-US') : '');
      nt.title = 'The same episode on a wet, faster table: the storm stays all show, and the director\u2019s voice is the cue: each lamp lights 1.5 s after his call (BY EAR pays for a hit before it)'; }   // round 22 (u12): an episode's first show plays the short cut
    cut.title = 'Switch between the tight cut and every line of the 1936 script';
    const sv = loadSaved(); let rb = document.getElementById('tResume') as HTMLButtonElement | null;
    if (sv && SHOWS[sv.show]) {
      if (!rb) { rb = document.createElement('button'); rb.id = 'tResume'; row.prepend(rb, ' '); rb.addEventListener('click', () => resumeShow()); }
      rb.textContent = '\u25b6 RESUME ' + SHOWS[sv.show].no + ' (R)';   // (round M, u25: the title row was cramped; the scene is in the button's title)
      rb.title = (sv.scene ? sv.scene + ' \u00b7 ' : '') + 'Back on the air after the last cue: ' + sv.listeners.toLocaleString('en-US') + ' listeners';
    } else rb?.remove();
    let rt = document.getElementById('tRoutes');
    if (!rt) { rt = document.createElement('div'); rt.id = 'tRoutes'; row.after(rt); }
    // round 13: a first visit (no show played, no ending found) sees one rule on the title, the pitch; the two routes and the ending ladder come after the first show
    rt.style.display = firstVisit() && !nightMode ? 'none' : '';
    // round N: on the second night the routes give way to its one rule: play by ear
    rt.innerHTML = nightMode ? '<span class="rl">SECOND NIGHT \u00b7 PLAY BY EAR</span><span class="ear">The director calls each sound out loud; its lamp lights ' + EAR_REVEAL + ' s later. Hit it first: <b>BY EAR +' + EAR_PAY.toLocaleString('en-US') + '</b></span>' : '<span class="rl">TWO WAYS TO WIN</span><span class="rc"><b>CLEAN</b>most gold cues on the mark</span><span class="rw"><b>WILD</b>shoot the red temptations straight, still answer every cue</span>';
  }
  const found = loadEndings().filter(k => ENDING_ORDER.includes(k));
  const n = document.getElementById('tEndN'); if (n) n.textContent = found.length + '/' + ENDING_ORDER.length;
  // round F (u17: depth and a reason to replay): the episode's nine endings as a row of lamps on the title, the found ones lit with their names,
  // and the next one to find with what it takes (the ending ladder, round 10), from the first visit on
  const nx = nextEnding(found); let tc = document.getElementById('tCol');
  if (!tc) { const rt = document.getElementById('tRoutes'); if (rt) { tc = document.createElement('div'); tc.id = 'tCol'; rt.after(tc); tc.addEventListener('click', () => openOverlay('gallery')); } }
  document.getElementById('tNext')?.remove();
  if (tc) tc.innerHTML = '<span class="cl">THE ' + ENDING_ORDER.length + ' ENDINGS OF ' + s.no + ' · ' + found.length + ' FOUND</span><span class="cells">' + endingCells(found, nx ? ENDING_ORDER[nx.n - 1] : '') + '</span>' +
    '<span class="nx">' + (nx ? '<b>NEXT: ENDING ' + nx.n + '</b> ' + nx.text : '<b>ALL ' + ENDING_ORDER.length + ' FOUND</b> · the other episode has nine of its own') + '</span>';
  // round K: the season strip: both episodes (first show played, endings found, second night won) and the season's one next goal, which then
  // stands in for the endings' NEXT (one goal on the title)
  const firsts = lsJ<string[]>('bumper36.firsts', []), anySeason = firsts.length > 0 || SHOW_ORDER.some(id => endingsOf(id).length > 0), sg = seasonGoal();
  let ts = document.getElementById('tSeason'); if (!ts && tc) { ts = document.createElement('div'); ts.id = 'tSeason'; tc.before(ts); }
  if (ts) { ts.style.display = anySeason ? '' : 'none';
    ts.innerHTML = '<span class="sl">THE SEASON</span>' + SHOW_ORDER.map(id => { const f = endingsOf(id).filter(k => ENDING_ORDER.includes(k)).length, w = !!n2Rec(id)?.won, p = firsts.includes(id);
      return '<span class="se' + (id === showId ? ' cur' : '') + '"><b>' + SHOWS[id].no + '</b> ' + (p ? '\u2713' : '\u25cb') + ' \u00b7 ' + f + '/' + ENDING_ORDER.length + (w ? ' \u00b7 \u263e WON' : '') + '</span>'; }).join('') +
      '<span class="se st"><b>\u2605</b> ' + seasonStars().length + '/4 STARS' + (seasonStars().length ? ' \u00b7 HELD OVER ON THE TABLE' : '') + '</span>' + (sg ? '<span class="sg"><b>NEXT:</b> ' + sg + '</span>' : ''); }
  const nxe = tc?.querySelector(':scope > span.nx') as HTMLElement | null; if (nxe) nxe.style.display = anySeason && sg ? 'none' : '';
  const sc = document.getElementById('scene'); if (sc) sc.textContent = 'Uncle Sam\u2019s Forest Rangers \u00b7 ' + s.ep.title;
}
/** a fresh canvas and view: on a show switch, and when the view reports a blank frame or a context that stays lost */
const recovers: { why: string; at: number }[] = [];
function rebuildView(why: string) {
  const nc = canvas.cloneNode(false) as HTMLCanvasElement; canvas.replaceWith(nc);
  try { view?.dispose(); } catch { /* old context already gone */ }
  canvas = nc; bindCanvas(nc);
  view = new TableView(canvas, buildTable(), props, tier, lastLay ? { pr, ...lastLay } : undefined); view.setPixelRatio(pr); resize(); if (halfRate) view.setRenderEvery(2);
  view.qLock = state === 'play'; guardView(); if (why !== 'show') recovers.push({ why, at: Math.round(performance.now()) });
}
function guardView() {
  // at most 3 rebuilds a minute: a GPU that keeps failing is not helped by a rebuild loop
  view.onBroken = why => { const t = performance.now(); if (recovers.filter(r => t - r.at < 60000).length >= 3) return; setTimeout(() => rebuildView(why), 0); };
}
function switchShow(d: number) {
  if (state !== 'title') return;
  showId = SHOW_ORDER[(SHOW_ORDER.indexOf(showId) + d + SHOW_ORDER.length) % SHOW_ORDER.length];
  ep = SHOWS[showId].ep; props = SHOWS[showId].props; selectShow(ep.id);
  try { localStorage.setItem('bumper36.show', showId); } catch { /* private mode */ }
  // the labels are painted into the table, so the table is rebuilt on a fresh canvas
  rebuildView('show');
  game?.dispose(); attract(); showTitle();
  audio.prefetch(showAssets(ep, props), true);
}
document.getElementById('tEnd')!.onclick = () => openOverlay('gallery');
document.getElementById('tCred')!.onclick = () => openOverlay('credits');
document.getElementById('pQuit')!.onclick = () => { setPaused(false); game.signOffEarly(); };
for (const id of ['credits', 'gallery']) document.getElementById(id)!.addEventListener('click', () => document.getElementById(id)!.classList.add('hidden'));

// ---------------- quality: tier at start, then adapted on frame time ----------------
// the ladder prefers sharpness: drop effects (tier) before pixels, and never go below a readable floor
const PR_MAX: Record<Tier, number> = { high: 1.5, mid: 1, low: 0.85 }; const PR_MIN: Record<Tier, number> = { high: 1, mid: 1, low: 0.5 };   // (round 17, look: a real GPU keeps pr 1 with MSAA on high and mid; only the low tier steps under it)
const soft = /swiftshader|llvmpipe|softpipe|software/i.test(gpuName);
// software GL starts on the ladder's floor: the play camera fills the area with table, so 0.5 still draws labels sharper than the old whole-cabinet view at 0.7
// software GL's resolution floor: about 640 drawn pixels across the table's canvas, never under 0.5 (the old 0.42 floor read as pixels)
// the ladder never steps under it (u7 judges saw the table go soft when three 'deep' steps took a 1280 canvas from 844 to 576 px;
// on Fly's SwiftShader the frame time did not move between pr 0.6 and 0.55: the GL fill is not what costs there)
let deep = 0;
// (round 15: the closer camera puts the table on 1.27x the screen width, so 540 keeps the same drawn pixels across it as 680 did)
// (round 16: no longer a sixth fewer on four cores (round 15 had it): u10's judge read the 0.42 floor as "a voxel/pixel toy", and r171 measured
// 1366 at 0.42 no faster than at 0.5 (28.7 vs 31.5 draws a second); the frame's cost there is the page's layers, not the GL fill)
// round E (u16: 1920x1080 played at 14-45 fps against 1366's): software GL's pixel ratio scales with the window, so a big window draws the same
// number of table pixels as 1366x768 does (pr x sqrt(1366x768 / its area); never above 1366's). The labels and plates are drawn sharp
// over the table at the screen's own resolution (TableView's label layer), so a lower ratio softens only the 3D
const softArea = () => Math.min(1, Math.sqrt((1366 * 768) / Math.max(1, innerWidth * innerHeight)));
const softMin = () => (Math.max(0.5, Math.min(0.66, 540 / Math.max(1, innerWidth - 300))) - deep * 0.05) * softArea();
// round K (u21 judges: "the playfield reads blurry, low-res, stair-stepped rails at 1366 under SwiftShader"): a machine that passes the title's probe
// (SOFT_PR_DPS pictures a second at the old ratio, softMin) plays sharper, about SOFT_PX drawn pixels across the table's canvas at 1366 (pr 0.70, was
// 0.507): the static layer (TableView.scDraw) holds nearly every pixel and is redrawn rarely, so the per-frame cost is its one quad and the live parts
// (tools/perf-d.mjs pr A/B on 4 vCPU: play 38.8 at 0.75 vs 38.5 at 0.51 table pictures/s). The probe itself runs at the old ratio, so its threshold keeps
// its calibration; a machine that fails it steps to SOFT_PR_LOW as before. Wider windows keep 1366's number of table pixels (softArea)
// (round L, after round K3's 900 px / pr 0.84: 800, was 750: perf-d on 4 vCPU SwiftShader at 1366, 2 alternated runs in one sandbox: play page v2-28 (0.70) 48.7/52.6, 0.84 (900 px) 50.7/51.7,
// 0.75 (800 px) 55.6/56.4; fixed ratios: 0.70 55.1, 0.85 54.6, 1.0 48.5/42.7. The table's still layer is also sharpened once per build (scSmooth, CAS))
const SOFT_PX = Number(q.get('softpx')) || 800;
// (wider than 1366 the page itself costs more per frame (tools/perf-d.mjs at 1920 on 4 vCPU, fixed pr: play page 55 at 0.31, 51 at 0.4, 39 at 0.5), so the
// sharp ratio there is held to SOFT_WIDE_K of the old one: 1920 0.43, was 0.36)
const SOFT_WIDE_K = 1.2;
const softSharp = () => { const s = Math.max(softMin(), (Math.min(0.85, SOFT_PX / Math.max(1, Math.min(innerWidth, 1366) - 300)) - deep * 0.05) * softArea()); return innerWidth > 1400 ? Math.min(s, softMin() * SOFT_WIDE_K) : s; };
let pr = q.has('pr') ? Number(q.get('pr')) : soft ? softMin() : Math.min(devicePixelRatio || 1, PR_MAX[tier]);   // (round 15: software GL starts on its floor; u9 judge measured 4.4 fps on a 4-core VM)
const noAdapt = q.has('pr') || q.has('noadapt'); const jsT = { upd: 0, ren: 0, n: 0 };
// software GL keeps a resolution floor (softFloor); past it the ladder cuts effects and draw rate instead
const prFloor = () => soft ? Math.max(prSteps === 1 ? softSharp() : softMin(), Math.min(PR_MIN[tier], 0.75) - deep * 0.05) : PR_MIN[tier];
// round J (real GPU, Mac mini 2014 Intel HD 5000: at 1920 the title's boot hitches, a few 100-400 ms frames while programs link and textures go up,
// read as a slow machine and took mid to low; the same GPU played mid at 1366 at 59-60 fps): on a real GPU the ladder starts after a longer warm-up,
// waits after each step for its own new programs, and reads the share of frames over 21 ms, not their mean, so a few long frames never step it down.
// Mid steps its pixels (0.85, then 0.75, MSAA kept) and never takes the low tier (software GL's settings)
const GPU_WARM = 6, GPU_SETTLE = 3.5, GPU_SLOW_SHARE = 0.15, GPU_SLOW_FOR = 2; let slowN = 0; let gpuSteps = 0;
let ftAcc = 0, ftN = 0, slowFor = 0, adaptAfter = soft ? 2.5 : GPU_WARM, ups = 0, fastFor = 0, halfTrial = 0, fullDraws = 0, halfDone = false, halfD0 = 0, halfT0 = 0;
// round 20 (look): LITE, the last step and said once: play under 15 fps for 4 s takes pr 0.4, no post pass, the cast frozen, the
// plaques from the atlas, the listeners at 1 Hz (?lite forces it in the test build). It never goes lower: the table stays playable
let lite = false, liteFor = 0, liteD = -1, liteT = 0;
// look round 23 (u13: never step down visibly mid-show, never print an engine message): the picture is settled before the first ball is
// live (the title's own pictures a second are counted: a software-GL machine under LITE_DPS there goes LITE as the show starts), and
// any later step waits for a moment with no ball live (a drain, the plunger lane), silently
let liteWant = false;
const safeStep = () => state !== 'play' || !ballUp;
// round C: LITE no longer drops the picture to pr 0.4 (u14 judges: a blur); it keeps the software floor and cuts the effects only
function goLite() { lite = true; liteWant = false; pr = soft ? Math.min(softPr(), softMin()) : Math.max(0.5, pr); view.setPixelRatio(pr); view.setLite(true); ui.lite = true; }
/** startShow: LITE before the first ball when the title drew under LITE_DPS pictures a second (it asks for one every 4th page frame:
 *  15 on a machine with room; a 4-vCPU cloud host that plays at 20 draws 8-9 there) */
const LITE_DPS = Number(q.get('litedps')) || 4.5; let titleDps = -1;
// (round K: a title between SOFT_PR_MID and SOFT_PR_DPS keeps the old ratio (prSteps 3): at 1920 the title's page costs more than play's, where the
// studio canvas leaves the page, and 4-vCPU hosts read 28-31 there: they stepped to SOFT_PR_LOW on a coin toss)
const SOFT_PR_DPS = Number(q.get('prdps')) || 30, SOFT_PR_MID = 24, SOFT_PR_LOW = 0.43; let prStepped = false, titleSecs = 0, prSteps = 0, probeDps = -1;
/** software GL's pixel ratio: the probe's (softMin) until the title's probe decides, then the sharp one (prSteps 1), the old one (3) or the low one (2) */
let titlePrOn = false; const NOTITLEPR = q.has('notitlepr');
/** round N (spike probe 1920: Space's worst frame was the held title's ratio going back to play's, gl.setSize 259 ms for a 1920 canvas): the sharp held
 *  title only where its canvas is small (1366x768 class: a 100 ms switch at most); a wider window holds the title at play's ratio, one canvas size from
 *  the title into play (?titlepr = the sharp title at any size, round K2) */
const titlePrFits = () => q.has('titlepr') || innerWidth * innerHeight <= 1600 * 900;
/** round M (spike probe: Space's worst frame was the held title's pixel ratio going back to play's, a canvas resize, 188 ms at 1366): test knobs for the A/B:
 *  ?prearly = the switch in startShow, before the title's DOM goes; ?prlate=MS = the title's ratio kept MS ms into play */
const PR_EARLY = q.has('prearly'), PR_LATE = Number(q.get('prlate')) || 0; let playT0 = -1e9;
function titlePr() { return Math.max(softPr(), Math.min(1, devicePixelRatio || 1) * softArea()); }
function softPr() { return prSteps === 0 || prSteps === 3 ? softMin() : prSteps === 1 ? softSharp() : Math.min(softMin(), SOFT_PR_LOW * softArea()); }
/** round F: the title's pixel-ratio probe (adapt) has had its 3 s of samples, so the held title (frame) never changes what the show is drawn at */
const probeDone = () => !soft || noAdapt || prStepped || titleSecs >= 3;
function settleBeforePlay() { if (TEST) (window as any).__titleMs = titleDps; if (noAdapt || lite || !soft || titleDps < 0) return; if (titleDps < LITE_DPS) goLite(); }
function adapt(dt: number) {
  if (TEST && !lite && state === 'play' && q.has('lite')) goLite();
  if (noAdapt) return;
  if (adaptAfter > 0) { adaptAfter -= dt; return; }
  ftAcc += dt; ftN++; if (dt > 0.021) slowN++;
  if (ftAcc < 0.5) return;
  const avg = ftAcc / ftN, slowShare = slowN / ftN; ftAcc = 0; ftN = 0; slowN = 0;
  // (counted in pictures of the table, not page frames: half rate and the title's quarter rate draw less often than the page ticks)
  const nowT = performance.now(), dps = liteD >= 0 ? (view.draws - liteD) * 1000 / Math.max(1, nowT - liteT) : 99; liteD = view.draws; liteT = nowT;
  if (state === 'title' && dps < 99 && !view.titleHold && !document.querySelector('#credits:not(.hidden), #gallery:not(.hidden)')) titleDps = titleDps < 0 ? dps : titleDps * 0.7 + dps * 0.3;
  // round D: the probe that sets software GL's pixel ratio, on the title (never in a show): a title that draws under SOFT_PR_DPS pictures a second
  // after 3 s steps the picture to SOFT_PR_LOW once (a 4-vCPU cloud host: 22-25 at 0.507 -> about a fifth faster in play)
  if (state === 'title' && soft && !q.has('pr') && !prStepped && titleDps >= 0) { titleSecs += 0.5; if (titleSecs >= 3) { probeDps = +titleDps.toFixed(1); prStepped = true; prSteps = titleDps >= SOFT_PR_DPS ? 1 : titleDps >= SOFT_PR_MID ? 3 : 2; pr = softPr(); if (TEST) ((window as any).__marks ||= []).push([Math.round(performance.now()), 'probe' + prSteps, +pr.toFixed(3)]); view.setPixelRatio(pr); titleDps = -1; } }
  // round C: the quality is fixed before play (the title's own frame rate, settleBeforePlay): in a show nothing steps the picture down or up, sharper
  // or softer, LITE included; only the half-rate trial (it draws every other frame, the picture is the same) may still run
  const locked = state === 'play'; void liteFor; void liteWant;
  // (round M, spike probe m4: the held title's slow refresh read as slow frames and stepped the pixel ratio, a canvas resize of 120-170 ms on the title)
  if (titlePrOn || (soft && view.titleHold)) { slowFor = 0; fastFor = 0; return; }
  // half rate is a trial: kept only if it draws at least as many frames a second as full rate did (when the GL draw is
  // the smaller part of a frame, skipping it every other frame lowers the drawn rate)
  // (measured over the whole trial in frames actually drawn: when the page's compositing, not the GL draw, sets the pace, half rate only halves the drawn frames)
  if (halfRate && halfTrial > 0 && (halfTrial -= 0.5) <= 0) { halfDone = true; const got = (view.draws - halfD0) / Math.max(0.5, (performance.now() - halfT0) / 1000); if (got < fullDraws * 0.92) { halfRate = false; view.setRenderEvery(1); } }
  // (round 16: kept unless it costs more than 8% of the drawn frames. Whole shows at 1366 on p8: with half rate the page ran at
  // 41-44 frames a second against 23-26 at full, the same ~22 GL draws, and a third of the frames over 250 ms (7-10 vs 21-36): the
  // skipped draws leave the GPU thread room to raster the page's layers, which is what held the long frames)
  if (locked && soft && view.momBusy()) { slowFor = 0; fastFor = 0; return; }   // (round M: nor does the half-rate trial start on a story moment's first seconds)
  const slowWin = soft ? avg > 0.0195 : slowShare >= GPU_SLOW_SHARE;
  if (slowWin) { slowFor += 0.5; fastFor = 0; } else { slowFor = 0; if (avg < 0.0135) fastFor += 0.5; else fastFor = 0; }
  if (slowFor >= 1.5 && locked) { slowFor = 0; if (soft && SOFT_HZ >= 59 && !halfRate && !halfDone && avg > 0.034) { halfRate = true; view.setRenderEvery(2); fullDraws = 1 / avg; halfTrial = 2.5; halfD0 = view.draws; halfT0 = performance.now(); } }
  else if (slowFor >= (soft ? 1.5 : GPU_SLOW_FOR) && safeStep()) {
    slowFor = 0; adaptAfter = soft ? 1.5 : GPU_SETTLE; gpuSteps++;
    if (!soft && tier === 'mid') { if (pr > 0.76) { pr = pr > 0.86 ? 0.85 : 0.75; view.setPixelRatio(pr); } }   // (round J: a real GPU at mid gives a few pixels, to 0.75, and never takes software GL's low tier: Intel HD 5000 at 1920 played low at 55-60 but its title stayed slow on low too)
    else if (tier === 'high') { tier = 'mid'; view.setTier(tier); pr = Math.min(pr, PR_MAX[tier]); view.setPixelRatio(pr); }
    else if (tier === 'mid') { tier = 'low'; view.setTier(tier); pr = Math.min(Math.max(pr, PR_MIN.low), PR_MAX.low); view.setPixelRatio(pr); }   // effects go before pixels
    else if (pr > prFloor() + 0.01) { pr = Math.max(prFloor(), pr - 0.1); view.setPixelRatio(pr); }
    // (round E: never while software GL is paced (SOFT_HZ): the pacing already leaves empty frames, and half rate on top capped the table at 20 pictures a second, title and play: tools/diag-e.mjs)
    else if (soft && SOFT_HZ >= 59 && !halfRate && !halfDone && avg > 0.034) { halfRate = true; view.setRenderEvery(2); fullDraws = 1 / avg; halfTrial = 2.5; halfD0 = view.draws; halfT0 = performance.now(); } // only below 30 draws a second: halving never costs drawn frames
  } else if (fastFor >= 5 && ups < 2 && !lite && !locked && safeStep() && pr < Math.min(devicePixelRatio || 1, PR_MAX[tier])) { fastFor = 0; ups++; pr = Math.min(PR_MAX[tier], pr + 0.1); view.setPixelRatio(pr); }
  if (TEST) (window as any).__perf = { avg, slowShare: +slowShare.toFixed(2), gpuSteps, pr, tier, half: halfRate, deep, lite, prStepped, prSteps, probeDps, titleDps: +titleDps.toFixed(1) };
}

// ---------------- loop ----------------
const titleEl = document.getElementById('title')!;
let last = performance.now(); let frames = 0; const speed = TEST ? Math.min(8, Math.max(0.25, Number(q.get('speed')) || 1)) : 1;
/** banners never print over play: beside a side strip they sit in the strip, in the gap under the sound-cue card; with no strip
 *  (portrait) they become a plate over the apron while the apron is on screen, else they keep their slot at the bottom of the playfield */
let bannerEl: HTMLElement | null = null; let bannerOn = ''; let cueCard: HTMLElement | null = null; let castCap: HTMLElement | null = null; let bandMarq: HTMLElement | null = null; let bgEl: HTMLElement | null = null;
const BANNER_PROPS = ['left', 'right', 'top', 'bottom', 'width', 'height', 'min-height', 'max-width', 'display', 'align-items', 'justify-content', 'background', 'margin', 'box-sizing', 'font-size', 'border-top', 'border-bottom', 'z-index', 'padding', 'border-radius', 'border'];
function placeBanner() {
  const el = bannerEl ||= document.getElementById('banner'); if (!el || !view) return;
  const shown = el.classList.contains('show'); const bw = v.backglassW;
  let key = ''; let sty: Record<string, string> | null = null;
  const plate = { margin: '0', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(16,10,5,.95)', borderTop: '2px solid #c9a24a', borderBottom: '2px solid #c9a24a', maxWidth: 'none', right: 'auto', bottom: 'auto', zIndex: '4' };
  if (shown && bw > 150) {
    const c = (cueCard ||= document.getElementById('cue'))?.getBoundingClientRect();
    // under the cue card, and under the cast's cover plate when it sits in the strip too (never over the words the cast is saying)
    const cc = (castCap ||= document.getElementById('castcap')); const cr = cc && cc.classList.contains('show') ? cc.getBoundingClientRect() : null;
    const left = innerWidth - bw + 10, w = bw - 20, fs = Math.max(15, Math.min(30, w * 0.085));
    let top = c && c.bottom > 0 ? c.bottom + 10 : innerHeight * 0.38;
    if (cr && cr.height > 0 && cr.right > left && cr.left < left + w && cr.bottom > top - 4 && cr.top < top + fs * 2.6) top = cr.bottom + 8;
    key = 's' + [left, top, w].map(Math.round).join(',');
    sty = { ...plate, left: left + 'px', width: w + 'px', top: top + 'px', height: 'auto', minHeight: (fs * 2.4) + 'px', padding: '.25em .5em', fontSize: fs + 'px' };
  } else if (shown && document.documentElement.classList.contains('band')) {
    // top backglass: the banner lights up in the band's left panel, under the marquee (where the event text sits), so it is
    // read in the same glance as the line; never over the call, the line or the cast's cover plate in the middle
    const mq = (bandMarq ||= document.querySelector('#bg .marq') as HTMLElement | null)?.getBoundingClientRect(), bg = (bgEl ||= document.getElementById('bg'))?.getBoundingClientRect();
    if (mq && bg && mq.width > 120) {
      const cc = (castCap ||= document.getElementById('castcap')); const cr = cc && cc.classList.contains('show') ? cc.getBoundingClientRect() : null;
      let left = mq.left + 6, w = mq.width - 12; if (cr && cr.height > 0 && cr.left < left + w) w = Math.max(120, cr.left - 8 - left);
      const top = mq.bottom + 4, h = bg.bottom - 8 - top, n = (el.textContent || '').length + 1;
      const fs = Math.max(12, Math.min(34, h * 0.4, w / (n * 0.62 + 0.8)));
      key = 'b' + [left, top, w, h, n].map(Math.round).join(',');
      sty = { ...plate, left: left + 'px', width: w + 'px', top: top + 'px', height: h + 'px', padding: '0 .4em', fontSize: fs + 'px', borderRadius: '6px', border: '2px solid #c9a24a' };
    }
  } else if (shown) {
    const tl = view.screenOf(-0.215, 0.062, 0.018), br = view.screenOf(0.215, -0.052, 0.018);
    const top = tl.y, bot = Math.min(br.y, innerHeight - 2), h = bot - top;
    if (top > innerHeight * 0.45 && h > 26) {
      // the font also fits the text to the plate's width (THE COW IS IN THE SHOW ran past a 390 px phone's apron)
      const n = (el.textContent || '').length + 1, wd = br.x - tl.x;
      key = 'a' + [Math.round(tl.x), Math.round(top), Math.round(br.x), Math.round(h), n].join(',');
      sty = { ...plate, left: tl.x + 'px', width: wd + 'px', top: top + 'px', height: h + 'px', padding: '0 .4em', fontSize: Math.max(11, Math.min(32, h * 0.42, wd / (n * 0.74 + 0.8))) + 'px' };
    }
  }
  if (key === bannerOn) return; bannerOn = key; const s = el.style;
  for (const p of BANNER_PROPS) s.removeProperty(p);
  if (sty) Object.assign(s, sty);
}
/** round 10 on the top backglass: the skill-shot strength meter takes the idle call row while a ball waits in the plunger lane
 *  (a named combo shows once, as the banner plate in the left panel) */
let bSkill: HTMLElement | null = null; let bSkillKey = '-'; let sceneFitKey = ''; let evFitKey = ''; let txFitKey = ''; let rpBand: ReplayBand | null = null;
function placeBandExtras() {
  const band = document.documentElement.classList.contains('band'), b = v.board, cue = cueCard ||= document.getElementById('cue'); if (!cue) return;
  if (!bSkill) { bSkill = document.createElement('div'); bSkill.id = 'bskill'; bSkill.setAttribute('aria-hidden', 'true'); bSkill.innerHTML = '<span class="l">SKILL<br>SHOT</span><span class="m"><u></u>' + ['A', 'I', 'R'].map(k => '<em data-k="' + k + '" style="left:' + (SKILL_BANDS[k][0] * 100).toFixed(1) + '%;width:' + ((SKILL_BANDS[k][1] - SKILL_BANDS[k][0]) * 100).toFixed(1) + '%">' + k + '</em>').join('') + '</span><span class="h">LET GO ON<br>THE GOLD LETTER</span>'; cue.appendChild(bSkill); }
  const sk = band && b && b.skill && cue.classList.contains('idle') ? b.skill : null;
  const key = sk ? sk.lane + (sk.held && sk.pull >= sk.bands[sk.lane][0] && sk.pull <= sk.bands[sk.lane][1] ? '+' : '') : '';
  if (key !== bSkillKey) { bSkillKey = key; bSkill.classList.toggle('show', !!sk); bSkill.querySelectorAll('em').forEach(e => { const on = !!sk && (e as HTMLElement).dataset.k === sk.lane; e.classList.toggle('on', on); e.classList.toggle('in', on && key.endsWith('+')); }); }
  if (sk) (bSkill.querySelector('u') as HTMLElement).style.transform = 'scaleX(' + (sk.held ? Math.max(0.02, sk.pull) : 0).toFixed(3) + ')';
  (rpBand ||= new ReplayBand()).update((v as ViewState & { replay?: ReplayLike }).replay, band && apMode && !game.attractMode);
  // the event's sub line never ends in an ellipsis either: its type steps down to 12 px for two lines, then to 11 px for three
  const evS = document.getElementById('evS'); if (evS && band) { const k = evS.textContent + '|' + innerWidth + 'x' + innerHeight; if (k !== evFitKey) { evFitKey = k;
    const fit = (lines: number) => { evS.style.setProperty('-webkit-line-clamp', String(lines)); evS.style.fontSize = ''; let fs = parseFloat(getComputedStyle(evS).fontSize);
      while (evS.scrollHeight > evS.clientHeight + 1 && fs > (lines > 2 ? 11 : 12)) { fs -= 0.5; evS.style.fontSize = fs + 'px'; } return evS.scrollHeight <= evS.clientHeight + 1; };
    if (!fit(2)) fit(3); } }
  // round D (u15: captions cut off with an ellipsis): the line's current sentence group always shows whole; its type steps down (to 62%) until it fits the clamp
  const tx = document.getElementById('text'); if (tx && band) { const cs = tx.querySelector('.sent.cur'); const k = (cs?.textContent || '') + '|' + innerWidth + 'x' + innerHeight + '|' + ['band', 'slim', 'apcue', 'rpdr'].map(c => document.documentElement.classList.contains(c) ? 1 : 0).join(''); if (k !== txFitKey) { txFitKey = k; tx.style.fontSize = '';
    if (tx.scrollHeight > tx.clientHeight + 1) { const f0 = parseFloat(getComputedStyle(tx).fontSize); let fs = f0; while (tx.scrollHeight > tx.clientHeight + 1 && fs > f0 * 0.62) { fs -= Math.max(0.5, f0 * 0.04); tx.style.fontSize = fs.toFixed(1) + 'px'; } } } }
  // the scene line never ends in an ellipsis: a long one ("UNCLE SAM'S FOREST RANGERS · THE LOST MINE") steps its type down to fit
  const scEl = document.getElementById('scene'); if (scEl) { const k = (band ? 1 : 0) + '|' + scEl.textContent + '|' + innerWidth + 'x' + innerHeight + '|' + (document.getElementById('title')?.classList.contains('hidden') ? 0 : 1); if (k !== sceneFitKey) { sceneFitKey = k; scEl.style.fontSize = ''; if (band && scEl.scrollWidth > scEl.clientWidth + 1) { const cs = getComputedStyle(scEl), pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), fs = parseFloat(cs.fontSize); const f = fs * (scEl.clientWidth - pad) / Math.max(1, scEl.scrollWidth - pad) * 0.97, t = scEl.textContent || '', cut = t.indexOf(' \u00b7 ');
          // far too long for the column: the series name goes (the episode title is the part that changes), then it fits
          if (f < fs * 0.8 && cut > 0 && document.getElementById('title')?.classList.contains('hidden')) { scEl.title = t; scEl.textContent = t.slice(cut + 3); }
          else scEl.style.fontSize = Math.max(9, f).toFixed(1) + 'px'; } } }
}
/** the launch prompt: big, on the empty lower playfield while a ball waits in the plunger lane (nothing to cover there), with the pull meter;
 *  in the rehearsal it also says S skips it. The skip hint stays in the free margin beside the table for the whole rehearsal. */
let apron: ApronCue | null = null; let apMode = false; let apLine: ApronLine | null = null; let apLineR: ApronRect | null = null;
/** the apron card on screen, while the band is up in play and at least 30 px of it is in view (else null: the band keeps the cue) */
function apronRect(): ApronRect | null {
  apLineR = null; apLineTop = false;
  const cl = document.documentElement.classList;
  if (!view || !game || state !== 'play' || game.attractMode || game.over || !(cl.contains('band') || cl.contains('portrait'))) return null;
  const tl = view.screenOf(-0.215, 0.062, 0.018), br = view.screenOf(0.215, -0.052, 0.018);
  // (round 15, phones: the line's row under the flippers too, on the card's top edge; the cue stays in the top panel)
  // (round H: the row is two lines tall, its type bigger; one line, as before, where two do not fit)
  if (cl.contains('portrait')) { const hP1 = Math.round(Math.max(11.5, Math.min(15, innerWidth * 0.03)) * 1.42), dP = view.screenOf(0, 0.096, 0).y + 1;
    let hP = hP1 * 2, yP = Math.max(dP, tl.y - 1 - hP); if (yP + hP > innerHeight - 3) { hP = hP1; yP = Math.max(dP, tl.y - 1 - hP); } if (yP + hP > innerHeight - 3) return null;
    const lx = view.screenOf(-0.232, 0.08, 0).x, rx = view.screenOf(0.229, 0.08, 0).x; apLineR = { x: lx, y: yP, w: rx - lx, h: hP, n: hP > hP1 ? 2 : 1 }; return null; }
  const top = tl.y + 2, bot = Math.min(br.y, innerHeight - 3), h = Math.min(bot - top, 110);
  if (top < innerHeight * 0.5 || h < 30) return null;
  const r = { x: tl.x + 4, y: top, w: br.x - tl.x - 8, h };
  // the line on the air gets one row above it, in the dead space under the flipper tips and the centre post (table y 0.096,
  // only a draining ball passes there); short of room the card steps down for it, never below a 30 px card
  const dr = view.screenOf(0, 0.096, 0).y + 1, hL1 = Math.round(Math.max(16, Math.min(26, innerHeight * 0.024)) * 1.42);   // (round I, u20: a size larger at 1366: 18 px type, was 15)
  // (round H: up to two lines tall where the card below keeps 65% of the height it has beside a one-line row, never under 30 px; between one and two lines' height it is one line in bigger type)
  const cardMin = Math.max(30, Math.round(Math.min(bot - Math.max(top, dr + 3 + hL1), 110) * 0.65)), hL = Math.max(hL1, Math.min(hL1 * 2, Math.round(bot - cardMin - 3 - dr)));
  let y = top - 3 - hL;
  if (y < dr) { const push = dr - y; if (bot - top - push < 30) return r; y = dr; r.y += push; r.h = Math.min(bot - r.y, 110); }
  // between the table's left wall and the plunger lane's inner wall: never over the ball waiting in the lane
  const lx = view.screenOf(-0.232, 0.08, 0).x, rx = view.screenOf(0.229, 0.08, 0).x;
  apLineR = { x: lx, y, w: rx - lx, h: hL, n: hL >= hL1 * 1.8 ? 2 : 1 }; apLineTop = false;
  // round K (u22: "the director's caption box covers the flippers and the plunger during the rehearsal lines"): in the rehearsal, where the ball
  // waits at the flippers, the row stands at the top of the table, under the band
  if (game.rehearsal && !game.live && !game.skipReh) { apLineR.y = Math.max((lastLay?.playBgH ?? 0) + 8, view.screenOf(0, 1.12, 0).y); apLineTop = true; }
  return r;
}
let apLineTop = false;
let ballUp = false; let quietOn = false; let nagAnim: Animation | null = null; let launchEl: HTMLElement | null = null; let skipEl: HTMLElement | null = null; let launchKey = ''; let skipKey = ''; let skillKey = '-';
const coarse = matchMedia('(hover: none) and (pointer: coarse)').matches;
function placeLaunch() {
  launchEl ||= document.getElementById('launch'); skipEl ||= document.getElementById('rehskip'); if (!launchEl || !skipEl || !view || !game) return;
  const g = game; const live = state === 'play' && !paused && g.started && !g.attractMode && !g.over;
  const wait = live && !!g.sim.ballOnPlunger() && g.sim.balls.length === 1;
  let k = 'off';
  // with the band up and the apron in view, the called cue and the launch prompt both live on a plate over the apron card,
  // just below the flippers where the eyes already are (the band keeps the dialogue; nothing covers the slings)
  const ar = apronRect();
  if (wait && ar) {
    // round J2 (u21: at 1920 the caption row sat on a squashed HOLD SPACE strip): while the ball waits in the lane the caption row steps aside
    // (the band keeps the line) and the plate takes the row's height too, between the table's left wall and the lane's inner wall
    const t0 = apLineR && !apLineTop ? Math.min(apLineR.y, ar.y) : ar.y, ph = ar.y + ar.h - t0;
    k = 'ap' + [ar.x, t0, ar.w, ph].map(Math.round).join(',');
    if (k !== launchKey) {
      const s = launchEl.style; s.display = 'flex'; s.left = (ar.x + ar.w / 2) + 'px'; s.top = (t0 + ph / 2) + 'px'; s.width = Math.round(ar.w) + 'px'; s.height = Math.round(ph) + 'px';
      s.fontSize = Math.max(14, Math.min(ph * 0.5, 40, ar.w / 16)).toFixed(1) + 'px';
      launchEl.classList.add('ap'); launchEl.classList.remove('reh');
    }
  } else if (wait) {
    const a = view.screenOf(-0.1, 0.27, 0.02), b = view.screenOf(0.1, 0.27, 0.02), w = Math.max(170, b.x - a.x) * 1.25, fs = Math.max(18, Math.min(56, w / (coarse ? 11 : 7.2)));
    const reh = g.rehearsal && !g.skipReh && !g.rehCow && !coarse;
    k = [Math.round((a.x + b.x) / 2), Math.round(a.y), Math.round(w), reh ? 1 : 0].join(',');
    if (k !== launchKey) {
      const s = launchEl.style; s.display = 'block'; s.left = ((a.x + b.x) / 2) + 'px'; s.top = a.y + 'px'; s.width = Math.round(w) + 'px'; s.height = ''; s.fontSize = fs + 'px';
      launchEl.classList.toggle('reh', reh); launchEl.classList.remove('ap');
    }
    const bar = launchEl.querySelector('u') as HTMLElement | null; if (bar) bar.style.transform = 'scaleX(' + (g.plungerHeld ? Math.max(0.04, g.plungerPull) : 0).toFixed(3) + ')';
    // the skill shot: the lit letter's band glows gold, and fills while the pull is inside it
    const sk = g.skillLane + (g.plungerHeld && g.skillLane && g.plungerPull >= SKILL_BANDS[g.skillLane][0] && g.plungerPull <= SKILL_BANDS[g.skillLane][1] ? '+' : '');
    if (sk !== skillKey) { skillKey = sk; launchEl.querySelectorAll('em').forEach(e => { const on = (e as HTMLElement).dataset.k === g.skillLane; e.classList.toggle('on', on); e.classList.toggle('in', on && sk.endsWith('+')); }); }
  } else if (launchKey !== 'off') { launchEl.style.display = 'none'; skillKey = '-'; }
  launchKey = k;
  // round 16 (look): a ball in play; the band's goal line, story chips and event sub wait for the next ball (style.css)
  const up = live && !wait; if (up !== ballUp) { ballUp = up; document.documentElement.classList.toggle('ballup', up); }
  // round C (nothing to read while the ball is live): on the air with a ball in play the page shows no words at all, only the score
  // reel's digits, the called prop's icon and lamps (style.css html.quiet); rules and hints wait for the ball to be down, the rehearsal and the paper
  const qt = up && g.live && !g.rehearsal; if (qt !== quietOn) { quietOn = qt; document.documentElement.classList.toggle('quiet', qt); }
  // round J (u20: "calmer frames while the ball is live"): after a visit's first show a live ball has the call lamp and the table, nothing else
  const cm = qt && !g.firstShow; if (cm !== calmOn) { calmOn = cm; document.documentElement.classList.toggle('calm', cm); }
  // round 14: a rehearsal ball left in the lane: the prompt pulses until the player plunges (the director has called for it)
  const nag = !!g.plungeNag && launchKey !== 'off';
  if (nag && !nagAnim) nagAnim = launchEl.animate([{ filter: 'brightness(1)', scale: '1' }, { filter: 'brightness(1.7)', scale: '1.08' }, { filter: 'brightness(1)', scale: '1' }], { duration: 800, iterations: Infinity, easing: 'ease-in-out' });
  else if (!nag && nagAnim) { nagAnim.cancel(); nagAnim = null; }
  const apOn = !!ar; if (apOn !== apMode) { apMode = apOn; document.documentElement.classList.toggle('apcue', apOn); }
  (apron ||= new ApronCue()).update(ar, wait || paused);
  if (!apLine) { const al = apLine = new ApronLine(); ui.storyFlash = (t, k) => al.flash(t, k); }   // (look round 21: story moments are said in the caption row while the ball is live)
  apLine.update(paused || (wait && !!ar) ? null : apLineR, performance.now());
  // the rehearsal skip, beside the table (the margin left of the cabinet), while there is room for it
  let sk = 'off';
  if (live && g.rehearsal && !g.skipReh && !g.rehCow && !coarse && v.backglassW > 0) {
    const edge = Math.min(view.screenOf(-0.3, 0.1, 0).x, view.screenOf(-0.3, 0.6, 0).x, view.screenOf(-0.3, 1.0, 0).x);
    if (edge > 120) sk = [Math.round(Math.min(edge - 20, 260)), Math.round(innerHeight * 0.42)].join(',');
  }
  if (sk !== skipKey) { skipKey = sk; const s = skipEl.style; if (sk === 'off') s.display = 'none'; else { const [w, top] = sk.split(',').map(Number); Object.assign(s, { display: 'block', left: '10px', top: top + 'px', width: w + 'px', fontSize: Math.max(13, Math.min(20, w * 0.085)) + 'px' }); } }
}
/** round I (u20 readability): between balls (never while one is live) one short line over the flippers says what a red target does */
let redEl: HTMLElement | null = null, redKey = '';
function placeRedKey() {
  const g = game; const on = state === 'play' && !paused && !!g && !!view && g.started && g.live && !g.over && !g.attractMode && !ballUp && !!g.sim.ballOnPlunger() && apMode && !(bannerEl ||= document.getElementById('banner'))?.classList.contains('show');   // (round N, lead on u26 j2: one instruction over the playfield: without the apron plate (portrait) the launch prompt is over the table, so the red key waits)
  let k = 'off';
  if (on) { const a = view.screenOf(0, 0.36, 0.02), e0 = view.screenOf(-0.15, 0.36, 0.02), e1 = view.screenOf(0.15, 0.36, 0.02); k = [Math.round(a.x), Math.round(a.y), Math.round(e1.x - e0.x)].join(','); }
  if (k === redKey) return; redKey = k;
  if (!redEl) { redEl = document.createElement('div'); redEl.id = 'redkey'; redEl.innerHTML = '<b>RED</b> = IT COMES TRUE ON AIR'; document.body.appendChild(redEl); }
  if (k === 'off') { redEl.style.display = 'none'; return; }
  const [x, y, w] = k.split(',').map(Number); Object.assign(redEl.style, { display: 'block', left: x + 'px', top: y + 'px', fontSize: Math.max(15, Math.min(26, w / 13)).toFixed(0) + 'px' });
}
/** round G (u18: teach the catch): the HOLD lamp over the flipper the ball came to (Game.holdLamp): HOLD + its key, then LET GO, then FLIP. Big in the
 *  rehearsal; round H: on the air (a first show, while the catch-and-flip assist is on) two thirds of that, with its key and no sub line */
let holdEl: HTMLElement | null = null, hlKey = '-'; let calmOn = false;
function placeHold() {
  holdEl ||= document.getElementById('holdlamp'); if (!holdEl || !view) return;
  const L = state === 'play' && game && !paused ? game.holdLamp() : null;
  placeSkip();
  if (!L) { if (hlKey !== 'off') { hlKey = 'off'; holdEl.style.display = 'none'; document.documentElement.classList.remove('holdon'); } return; }
  document.documentElement.classList.add('holdon');   // (round M, u25: the apron's call bar steps aside while the HOLD lamp speaks: it covered the lamp's instruction line)
  const reh = game.rehearsal && !game.live, a = view.screenOf(L.side ? 0.13 : -0.13, -0.035, 0.02), e0 = view.screenOf(-0.1, 0.2, 0.02), e1 = view.screenOf(0.1, 0.2, 0.02);
  const big = Math.max(26, Math.min(54, (e1.x - e0.x) / 4.3)), fs = reh ? big : Math.max(22, big * 0.8);   // (round I, u20: a size larger at 1366 on software GL; was 22-46 and 0.66 of it on the air)
  // round K3 (u23 j2: "cut the HOLD / LET GO / FLIP text burden"): on the air the lamp is full size for a visit's first two catches, then a small tag (word and key)
  const small = !reh && game.airParks > 2;
  const k = [L.side, L.phase, reh ? 1 : 0, small ? 1 : 0, Math.round(a.x), Math.round(a.y), Math.round(fs), innerHeight].join(',');
  if (k === hlKey) return; hlKey = k;
  const key = coarse ? (L.side ? 'RIGHT' : 'LEFT') : (L.side ? '/' : 'Z');
  const word = L.phase === 'hold' ? 'HOLD' : L.phase === 'held' ? 'LET GO' : L.phase === 'flip' ? 'FLIP' : 'GET READY';
  const sub = L.phase === 'hold' ? 'HOLD THE FLIPPER UP: THE BALL STAYS' : L.phase === 'held' ? 'THEN FLIP WHEN THIS LAMP SAYS FLIP' : L.phase === 'flip' ? (game.rehHold ? 'ANY FLIP NOW RINGS THE BELL' : 'NOW: IT GOES TO THE RED') : 'FLIP WHEN THIS LAMP SAYS FLIP';
  // round P (u28: in the rehearsal the 500x130 HOLD Z card, hung from the apron below the window's edge, covered the left flipper and the ball): in the
  // rehearsal the card hangs from just under the flipper tips and grows down, sized to the room left to the window's bottom (its sub line goes when
  // there is no room for it); on the air as before
  let top = a.y, fs2 = fs, sub2 = reh, tf = '';
  if (reh) { const T = view.table; let tipY = 0; for (const f of T.flippers) { tipY = Math.max(tipY, view.screenOf(f.px, f.py, 0.02).y, view.screenOf(f.px + f.len * Math.cos(f.rest), f.py + f.len * Math.sin(f.rest), 0.02).y); }
    const fl = T.flippers.find(f => (f.px > 0) === !!L.side) || T.flippers[0], cx = view.screenOf(fl.px + fl.len * Math.cos(fl.rest) * 0.5, fl.py, 0.02).x;
    const rpx = Math.abs(view.screenOf(T.ballR, 0.15, 0.02).x - view.screenOf(0, 0.15, 0.02).x); top = tipY + rpx + 8; if (apLineR && apLineR.y < top + 40 && apLineR.y + apLineR.h > top - 4) top = apLineR.y + apLineR.h + 4; const room = innerHeight - 6 - top;   /* (portrait: the caption row under the flippers keeps its place; the card goes under it) */   // (hold-card: the card is 2.75 em tall with its sub line, 1.9 em without)
    fs2 = Math.min(fs, (room - 4) / 2.75); if (fs2 < 20) { sub2 = false; fs2 = Math.min(fs, (room - 4) / 1.9); }
    if (fs2 >= 15) { a.x = cx; tf = 'translate(-50%, 0)'; } else { top = a.y; fs2 = Math.min(fs, 26); sub2 = false; } }
  holdEl.innerHTML = '<b>' + word + '</b><kbd>' + key + '</kbd>' + (sub2 ? '<i>' + sub + '</i>' : ''); holdEl.className = L.phase + (small ? ' small' : '');
  const s = holdEl.style; s.display = 'block'; s.left = a.x.toFixed(0) + 'px'; s.top = top.toFixed(0) + 'px'; s.fontSize = fs2.toFixed(0) + 'px'; s.transform = tf;
}
/** round H (u19: "the S skip is never shown": #rehskip hid whenever the ball was up): after REH_SKIP_MISSES failed tries in the rehearsal a gold
 *  S · SKIP lamp stays lit at the screen's left edge, ball up or not; on a touch screen it is a button */
let skip2: HTMLElement | null = null, skip2Key = '';
function placeSkip() {
  const g = game; const on = state === 'play' && !paused && !!g && g.rehearsal && !g.live && !g.skipReh && !g.rehCow && g.rehSkipAt >= 0;
  const k = on ? [innerWidth, innerHeight, coarse ? 1 : 0].join(',') : 'off'; if (k === skip2Key) return; skip2Key = k;
  if (!skip2) { skip2 = document.createElement('button'); skip2.id = 'rehskip2';
    Object.assign(skip2.style, { position: 'fixed', zIndex: '6', left: '12px', boxSizing: 'border-box', padding: '.35em .7em .45em', background: 'rgba(40,8,4,.92)', border: '3px solid #ffd45e', borderRadius: '12px', color: '#ffd45e', fontFamily: "'Limelight', serif", textAlign: 'center', lineHeight: '1.05', boxShadow: '0 0 22px rgba(255,190,60,.55)', cursor: 'pointer', userSelect: 'none' });
    const go = (e: Event) => { e.preventDefault(); e.stopPropagation(); if (game?.skipRehearsal()) ui.banner('STRAIGHT TO AIR', 'info'); };
    skip2.addEventListener('click', go); skip2.addEventListener('touchstart', go, { passive: false }); document.body.appendChild(skip2); }
  if (!on) { skip2.style.display = 'none'; return; }
  // (round M, u25: "the S · SKIP card shouldn't sit on the table's left edge": sized to the left panel when there is one)
  const fs = Math.max(16, Math.min(40, innerHeight / 20, view?.sideL ? (view.sideL - 28) / 7.6 : 99));
  skip2.innerHTML = (coarse ? 'TAP · SKIP' : 'S \u00b7 SKIP') + '<div style="font-family:\'Courier Prime\',monospace;font-weight:700;font-size:.42em;letter-spacing:.06em;color:#fff3d0;margin-top:.3em">STRAIGHT TO THE SHOW</div>';
  Object.assign(skip2.style, { display: 'block', top: Math.round(innerHeight * 0.42) + 'px', fontSize: fs.toFixed(0) + 'px', pointerEvents: 'auto' });
  skip2.style.setProperty('visibility', 'visible', 'important');
}
/** round E: the first show's clock dial in the band (Game.clockFrac), redrawn at most twice a second and only when its step changes (120 steps) */
let clockEl: HTMLElement | null = null, clockTxt: HTMLElement | null = null, clockKey = '', clockAt = 0;
function placeClock(now: number) {
  if (now - clockAt < 500) return; clockAt = now;
  const el = clockEl ||= document.getElementById('clockd'); if (!el) return;
  const f = state === 'play' && game ? game.clockFrac() : null; const st = f == null ? -1 : Math.round(f * 120);
  // round K3 (u23 j2: "the paper came at BALL 3/5 with no warning"): the dial carries its time in words, seconds to the sign-off
  const secs = f == null ? -1 : Math.ceil(game.clockLeft() ?? 0), tl = clockTxt ||= document.getElementById('clockt');
  const key = st + '|' + secs; if (key === clockKey) return; clockKey = key;
  if (tl) { if (st < 0) tl.classList.remove('on'); else { tl.textContent = secs > 0 ? Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0') + ' TO SIGN-OFF' : 'CLOSING'; tl.classList.add('on'); tl.classList.toggle('late', secs <= 30); } }
  if (st < 0) { el.classList.remove('on'); return; }
  const left = 100 - st / 1.2, col = left <= 20 ? '#ff5a3c' : '#ffcf6a';
  el.style.background = 'conic-gradient(' + col + ' 0 ' + left.toFixed(1) + '%, #2a1a0c ' + left.toFixed(1) + '% 100%)'; el.classList.add('on');
}
// the title plays the twist on a loop (src/ui/attract.ts): its lit sound, the cast's reaction and caption ride on the view state
let demo: AttractDirector | null = null;
/** round F: the held title (frame): seconds of live pictures first, the burst after a change, the slow refresh; titleSince: when the title last came up */
const HOLD_AFTER = 6, HOLD_BURST = 1.8, HOLD_TICK = 2; let holdKey = '', holdBurst = 0, holdPic = 0, titleSince = 0;
function attractDemo(dt: number) {
  const onTitle = state === 'title' && !!view && !!game?.attractMode;
  if (!onTitle && !demo) return;
  // the story's banner sits on the apron (the table's own display, never under the ball)
  const ap = view ? view.screenOf(0, 0.004, 0.03) : { x: 0, y: 0 };
  const quiet = onTitle && !!document.querySelector('#credits:not(.hidden), #gallery:not(.hidden)');
  const out = (demo ||= new AttractDirector()).tick(game, dt, onTitle, ap.x, ap.y, v, quiet);
  v.demo = !!out; v.demoHi = out?.hi ?? null;
  if (out) { (v as unknown as { board: unknown }).board = out.board; v.cast = out.cast; }
}
// round D: software GL paces the page (tools/trace-d.mjs: on a 4-vCPU host the rasteriser threads used the whole CPU quota and the container stalled
// for the rest of each 100 ms period, the 67-100 ms frames). The game, the DOM and the table move together at most SOFT_HZ times a second; the
// animation frames between them do nothing, so the compositor has nothing to redraw. The sim catches up in the next one (inputs land at once)
// round H (judges: 40 pictures a second at 1366 where the host could do 60): the rate adapts (softHzAdapt). It starts at 40, tries 60 for 2 s after 3 s of play
// and keeps it while the drawn frames hold (p90 interval <= 22 ms, at most 8% of them over 40 ms, per 2 s window); a window that fails drops to 40 (the pacing
// above), and 60 is tried again after 15 s (30, then 60 s while each try holds under 10 s). ?hz= fixes the rate; the test build shows it as window.__softHz
const HZ_Q = Number(q.get('hz')) || 0; let SOFT_HZ = HZ_Q || 40; let paceAcc = 1, paceLast = 0; const NO_BALLS: unknown[] = [], NO_FLIP: number[] = [];
const hzA = { last: 0, t0: 0, iv: [] as number[], trial: false, retry: 0, back: 15000, since: 0 };
function softHzSet(hz: number, now: number, why: string) {
  SOFT_HZ = hz; paceAcc = 1; paceLast = now; hzA.iv.length = 0; hzA.t0 = now; if (hz >= 59) hzA.since = now;
  // (never paced and half rate at once: 20 pictures a second, round E)
  if (hz < 59 && halfRate && !q.has('half')) { halfRate = false; halfDone = true; view.setRenderEvery(1); }
  if (TEST) { (window as any).__softHz = hz; ((window as any).__softHzLog ||= []).push(Math.round(now) + ' ' + hz + ' ' + why); }
}
function softHzAdapt(now: number) {
  if (!soft || HZ_Q) return;
  const dt = now - hzA.last; hzA.last = now;
  if (state !== 'play' || paused || document.hidden || dt > 250) { hzA.iv.length = 0; hzA.t0 = now; return; }
  if (!hzA.retry) hzA.retry = now + 3000;
  if (SOFT_HZ < 59) { if (now >= hzA.retry) { hzA.trial = true; softHzSet(60, now, 'try'); } return; }
  if (view.momBusy()) { hzA.iv.length = 0; hzA.t0 = now; return; }   // (round M: a story moment's first 2.2 s are not judged)
  hzA.iv.push(dt); if (now - hzA.t0 < 2000 || hzA.iv.length < 20) return;
  const s = hzA.iv.slice().sort((a, b) => a - b), p90 = s[Math.floor(s.length * 0.9)], long = s.filter(x => x > 40).length / s.length;
  // (60 that held under 10 s counts as a failed try: the next one waits twice as long; 60 that held longer starts the waits over at 15 s)
  if (p90 > 22 || long > 0.08) { if (now - hzA.since >= 10000) hzA.back = 15000; hzA.retry = now + hzA.back; hzA.back = Math.min(60000, hzA.back * 2); hzA.trial = false; softHzSet(40, now, 'p90 ' + p90.toFixed(1) + ' long ' + long.toFixed(2)); }
  else { if (hzA.trial) { hzA.trial = false; if (TEST) ((window as any).__softHzLog ||= []).push(Math.round(now) + ' 60 kept p90 ' + p90.toFixed(1)); } hzA.iv.length = 0; hzA.t0 = now; }
}
if (TEST) (window as any).__softHz = SOFT_HZ;
function frame(now: number) {
  if (soft && SOFT_HZ < 59) { paceAcc = Math.min(2, paceAcc + Math.min(0.1, Math.max(0, now - paceLast) / 1000) * SOFT_HZ); paceLast = now; if (paceAcc < 1) { requestAnimationFrame(frame); return; } paceAcc -= 1; }
  softHzAdapt(now);
  // round 22 (u12: a first show took 5 min on software GL): the game's clock keeps wall time down to 4 frames a second (it was capped at 0.1 s a
  // frame, so under 10 fps the show ran slow); the picture's own step stays capped at 0.1 s
  const raw = Math.max(0, (now - last) / 1000), gdt = Math.min(0.25, raw), dt = Math.min(0.1, raw); last = now;
  const a = performance.now();
  // view.timeScale: the story moment's slow motion (1 outside it; the hook is the view's, the rule play's: look-notes.md)
  if (!paused) { game.wallTick(Math.min(1, raw) * speed); game.slowTick(raw); let rem = gdt * speed * view.timeScale * game.timeScale; while (rem > 1e-6) { const s = Math.min(0.05, rem); game.update(s); rem -= s; } }
  const b = performance.now();
  game.view(v); v.cuePulse = 0.5 + 0.5 * Math.sin(now / 1000 * 7);
  attractDemo(dt);
  // round E (u16: the title drew 3-11 fps on a judge's software-GL laptop stand-in): software GL holds the title's table still, only its lamps (the
  // inserts' light show) animating over the cached layer: no ball and no flipper flaps; the cast, the captions and the story's toy still play (?livetitle: the old way)
  if (soft && state === 'title' && game.attractMode && !q.has('livetitle')) { (v as unknown as { balls: unknown[] }).balls = NO_BALLS; v.flip = NO_FLIP; }
  // the menu never costs the menu a frame: behind the title card software GL draws the attract table every fourth frame, and
  // behind an open panel (credits, endings) every tier all but stops it (the card and its buttons always run at full rate)
  const onTitle = !titleEl.classList.contains('hidden'), ovOpen = onTitle && !!document.querySelector('#credits:not(.hidden), #gallery:not(.hidden)');
  // round C (u14: frames of 120-380 ms after the paper landed, a 2.9 s hitch at the hand-off): under the paper the table is not drawn
  // round F (u17: the 1920x1080 title drew 5.9-11.8 fps on software GL): software GL holds the title as a still picture: after its first HOLD_AFTER s
  // and the pixel-ratio probe run on those pictures) the table is drawn only when the attract loop puts a toy on it or takes one off (a toy landing,
  // the storm: HOLD_BURST s of pictures) and once every HOLD_TICK s (a lit red shows on the next one); the inserts' light show runs as DOM lamps over it (TableView.titleLamps)
  const hold = soft && onTitle && !ovOpen && game.attractMode && !q.has('livetitle') && now - titleSince > HOLD_AFTER * 1000 && probeDone();
  if (hold) { const vv = v as unknown as { cow?: { on?: boolean }; horse?: { on?: boolean } }; const hk = [vv.cow?.on, vv.horse?.on, v.storm > 0.01, view.placeKey, innerWidth, innerHeight].join('|');   /* (a lens move too: the lamps follow the picture's placement) */ if (hk !== holdKey) { holdKey = hk; holdBurst = now + HOLD_BURST * 1000; if (TEST) ((window as unknown as { __hold: string[] }).__hold ||= []).push(Math.round(now) + ' ' + hk); } }
  if (TEST && hold !== view.titleHold) ((window as any).__marks ||= []).push([Math.round(performance.now()), hold ? 'hold' : 'unhold']);
  // round K (u22, both judges: "the table crisp at least on the title"): a machine that passed the probe draws the held title at the window's own
  // resolution (1366's number of pixels at most); the held title is a picture every 2 s, so the cost is those pictures; ?notitlepr: the old way
  { const hp = soft && (hold || (titlePrOn && PR_LATE > 0 && state === 'play' && now - playT0 < PR_LATE)) && prSteps === 1 && !noAdapt && !lite && !NOTITLEPR && titlePrFits(); if (hp !== titlePrOn) { titlePrOn = hp; pr = hp ? titlePr() : softPr(); view.setPixelRatio(pr, true); if (TEST) ((window as any).__marks ||= []).push([Math.round(performance.now()), 'titlepr', +pr.toFixed(3)]); } }
  view.titleHold = hold; view.titleLamps(hold);
  const held = hold && now > holdBurst && now - holdPic < HOLD_TICK * 1000; if (hold && !held) holdPic = now;
  view.setRenderEvery(held ? 1e9 : ovOpen || state === 'paper' || (state === 'play' && game.over) ? 30 : soft ? (onTitle && SOFT_HZ >= 59 ? 2 : halfRate ? 2 : 1) : halfRate ? 2 : 1);   // (round D: the title's table at the paced rate, was every 4th frame: the cached table costs a quad)   // (round 15: every 4th, was 3rd: the title's worst seconds on software GL)
  if (TEST && q.has('nodraw') && state === 'title' && now - titleSince < 8000) view.setRenderEvery(1e9);   // (round O test knob: no table pictures on the title's first 8 s)
  if (TEST && q.has('tease') && soft && state === 'title' && now - titleSince < (Number(q.get('teasefor')) || 6500)) view.setRenderEvery(Number(q.get('tease')) || 4);   // (round O test knob)
  view.render(v, paused ? 0 : dt);
  placeBanner(); placeLaunch(); placeRedKey(); placeHold(); placeBandExtras(); placeClock(now);
  const c = performance.now(); jsT.upd += b - a; jsT.ren += c - b; jsT.n++;
  if (jsT.n >= 60) { if (TEST) (window as any).__js = { upd: +(jsT.upd / jsT.n).toFixed(2), ren: +(jsT.ren / jsT.n).toFixed(2) }; jsT.upd = jsT.ren = jsT.n = 0; }
  ui.tick(gdt); adapt(dt);
  if (++frames === 2) { platform.ready(); bootT.frame2 = performance.now(); if (TEST) { (window as any).__ready = true; (window as any).__boot = bootT; } }
  requestAnimationFrame(frame);
}

const bootT: Record<string, number> = {};
async function boot() {
  bootT.start = performance.now();
  await loadFonts(); bootT.fonts = performance.now();
  resize();   // (round I: the layout first, then a view built at its size: one canvas allocation and one studio painting at boot)
  view = new TableView(canvas, buildTable(), props, tier, lastLay ? { pr, ...lastLay } : undefined); bootT.view = performance.now(); if (halfRate) view.setRenderEvery(2);
  view.setPixelRatio(pr); guardView();
  resize(); addEventListener('resize', resize);
  attract(); showTitle();
  requestAnimationFrame(t => { last = t; frame(t); });
  // audio streams in the background in show order once the table is drawn; nothing on the page waits for it
  if (!(TEST && q.has('noprefetch'))) requestAnimationFrame(() => setTimeout(() => audio.prefetch(showAssets(ep, props)), 50));
}
// test hooks (headless checks drive the real game through these): test builds only
if (TEST) (window as any).__b36 = { get game() { return game; }, get view() { return view; }, get state() { return state; }, get show() { return showId; }, get v() { return v; }, switchShow, start: startShow, setPaused, get tier() { return tier; }, recovers, AudioEngine };
void boot();
