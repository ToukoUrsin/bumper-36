// The backglass and the screens around the table: title, pause, the morning paper, credits.
import type { UIHooks, CueView, Result } from '../game/game.ts';
import { ENDINGS, loadEndings, SKILL_BANDS, AIM_ACC, AIM_HITS, gradeOf } from '../game/game.ts';
import ALIGN from '../data/align.json';
// written by tools/make-numbers.mjs before it builds the site (the same numbers as numbers.json "voice")
import NUM from '../data/proof.json';
const pl = (n: number, w: string) => (n === 1 ? w : w + 's');
import { drawIcon, paintBackglass, paintGlassFrame } from '../render/art.ts';
import { paintPortrait } from '../render/cast.ts';
import { shortName } from '../render/scene.ts';

const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const esc = (s: string) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
// the strip keeps one previous line: a long one is cut to its last sentences (about two lines)
const ENDS = (w: string) => /[.!?\u2014]["'\u201d\u2019)]*$/.test(w) && !/^(Mrs?|Ms|Dr|St|Mt|Jr|Sr)\.$/.test(w);
const tailSent = (s: string) => { const ws = s.trim().split(/\s+/); const p: string[] = []; let cur: string[] = []; for (const w of ws) { cur.push(w); if (ENDS(w)) { p.push(cur.join(' ')); cur = []; } } if (cur.length) p.push(cur.join(' ')); let out = ''; for (let i = p.length - 1; i >= 0; i--) { const nx = out ? p[i] + ' ' + out : p[i]; if (out && nx.length > 96) break; out = nx; } return out; };   // (round D: the last whole sentences, never an ellipsis)
const WHO: Record<string, string> = { DIRECTOR: 'THE DIRECTOR', ANNOUNCER: 'ANNOUNCER' };
export const ENDING_ORDER = ['', 'cow', 'horse', 'storm', 'cow-horse', 'cow-storm', 'horse-storm', 'cow-horse-storm', 'rough'];
/** the ending ladder: the first ending not found yet and what it takes (the same rules as game.ts endingTier), so a second show has a goal */
const TOYL: Record<string, string> = { cow: 'COWBELL', horse: 'HOOVES', storm: 'THUNDER' };
export function nextEnding(found: string[]): { n: number; text: string } | null {
  const i = ENDING_ORDER.findIndex(k => !found.includes(k)); if (i < 0) return null;
  const k = ENDING_ORDER[i]; const t = k ? k.split('-') : [];
  const text = k === 'rough' ? 'a show that goes badly wrong'
    : !t.length ? 'play it clean: 7 cues in 10 on the mark, no stand-by ball, no red shot'
    : t.length === 1 ? 'put the red ' + TOYL[t[0]] + ' on the air (one aimed shot: catch the ball, then flip it straight at the red), then play the rest clean'
    : 'put the red ' + t.map(x => TOYL[x]).join(t.length === 2 ? ' and ' : ', ').replace(/, ([A-Z]+)$/, ' and $1') + ' on the air (an aimed shot each) and answer six cues';
  return { n: i + 1, text };
}

export const KEYS_HTML = '<span class="kr"><kbd>Z</kbd><kbd>/</kbd> or <kbd class="w">Shift</kbd> or <kbd>&larr;</kbd><kbd>&rarr;</kbd> or <kbd class="w">mouse</kbd> <i>flippers</i></span> <span class="kr"><kbd class="sp">Space</kbd> <i>hold, release: plunger</i></span> <span class="kr"><kbd>X</kbd><kbd>C</kbd> <i>nudge</i> <kbd>P</kbd> <i>pause</i> <kbd>M</kbd> <i>mute</i></span>';

const COARSE = typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches;
/** the launch prompt, the rehearsal skip plate and the strip's type size (placed each frame by main.ts placeLaunch) */
const HUD_CSS = `
/* a long line grows up the strip over the sunset art: a soft dark backing keeps the speaker and the words readable on it */
#line > .hist, #line > .who, #line > .text { background: rgba(14,9,5,.74); box-shadow: 0 0 14px 10px rgba(14,9,5,.74); }

#launch { position: fixed; left: 0; top: 0; z-index: 4; display: none; pointer-events: none; transform: translate(-50%, -50%); text-align: center; box-sizing: border-box; padding: .28em .45em .38em; background: rgba(16,10,5,.86); border: 2px solid #c9a24a; border-radius: 10px; box-shadow: 0 0 26px rgba(255,190,80,.35), 0 6px 18px rgba(0,0,0,.5); }
#launch b { display: block; font-family: 'Limelight', serif; font-weight: 400; color: #fff3d0; letter-spacing: .05em; line-height: 1.05; text-shadow: 0 0 18px rgba(255,190,80,.8); animation: cuepulse 1s infinite; white-space: nowrap; }
#launch i { display: block; font-style: normal; font-family: 'Courier Prime', monospace; font-weight: 700; color: #f1dcae; font-size: .46em; letter-spacing: .1em; margin-top: .3em; }
#launch .lm { display: block; position: relative; height: .82em; margin: .45em .3em 0; background: rgba(255,255,255,.1); border-radius: 3px; }
#launch .lm u { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; background: linear-gradient(90deg, rgba(95,211,196,.75), rgba(255,212,94,.85)); transform-origin: 0 50%; transform: scaleX(0); border-radius: 3px; }
/* the skill shot: three strength bands on the meter, the lit one gold (round 10) */
#launch .lm em { position: absolute; top: -2px; bottom: -2px; box-sizing: border-box; border: 2px solid rgba(241,220,174,.28); border-radius: 3px; font-style: normal; font-family: 'Limelight', serif; font-size: max(13px, .66em); line-height: 1; display: flex; align-items: center; justify-content: center; color: rgba(241,220,174,.38); }
#launch .lm em.on { border-color: #ffd45e; color: #fff3d0; background: rgba(255,212,94,.22); box-shadow: 0 0 12px rgba(255,212,94,.7); text-shadow: 0 0 8px #ffb030; animation: cuepulse .7s infinite; }
#launch .lm em.on.in { background: rgba(255,212,94,.6); color: #1a1006; text-shadow: none; }
#tNext, .paper .next { font-family: 'Courier Prime', monospace; font-weight: 700; letter-spacing: .04em; }
#tNext { margin-top: 10px; font-size: 14px; color: #f1dcae; } #tNext b { color: #ffd45e; font-family: 'Limelight', serif; font-weight: 400; letter-spacing: .08em; margin-right: .5em; }
.paper .next { margin-top: 6px; font-size: .82em; } .paper .next b { letter-spacing: .08em; }
#launch s { display: none; text-decoration: none; font-family: 'Courier Prime', monospace; font-weight: 700; color: #7fe6d6; font-size: .42em; letter-spacing: .08em; margin-top: .45em; }
#launch.reh s { display: block; }
#rehskip { position: fixed; z-index: 4; display: none; pointer-events: none; box-sizing: border-box; padding: .6em .6em .7em; background: rgba(16,10,5,.9); border: 2px solid #c9a24a; border-radius: 8px; color: #f1dcae; font-family: 'Courier Prime', monospace; font-weight: 700; text-align: center; line-height: 1.25; }
#rehskip b { display: block; font-family: 'Limelight', serif; font-weight: 400; color: #ffd45e; letter-spacing: .1em; font-size: 1.2em; margin-bottom: .35em; }
#rehskip span { display: block; } #rehskip .k { margin-top: .5em; color: #fff3d0; font-size: 1.1em; }
#rehskip kbd { display: inline-block; min-width: 1.4em; padding: 0 .3em; border: 2px solid #ffd45e; border-radius: 4px; color: #ffd45e; font-family: inherit; }
#callout i { font-size: .5em; letter-spacing: .12em; }
.stat { font-size: calc(17px * var(--ts)); } .stat .mode { font-size: 1.12em; } .stat .plg { font-size: 1.3em; }
@media (prefers-reduced-motion: reduce) { #launch b, #launch .lm em.on { animation: none; } }
/* round G (u18: teach the catch): the HOLD lamp by the flipper the ball came to, with that flipper's key; HELD: let go, then flip at the ring; FLIP when it rolls */
#holdlamp { position: fixed; left: 0; top: 0; z-index: 4; display: none; pointer-events: none; transform: translate(-50%, -100%); text-align: center; box-sizing: border-box; padding: .22em .5em .3em; background: rgba(40,8,4,.9); border: 3px solid #ffb43a; border-radius: 12px; color: #fff3d0; font-family: 'Limelight', serif; line-height: 1; white-space: nowrap; box-shadow: 0 0 22px rgba(255,150,40,.6); }
#holdlamp b { display: inline-block; font-weight: 400; letter-spacing: .08em; text-shadow: 0 0 12px rgba(255,180,60,.9); vertical-align: middle; }
#holdlamp kbd { display: inline-block; vertical-align: middle; margin-left: .3em; min-width: 1.1em; padding: .04em .18em; border: 3px solid #ffd45e; border-radius: 6px; background: #fff3d0; color: #2a1206; font-family: 'Courier Prime', monospace; font-weight: 700; }
#holdlamp i { display: block; font-style: normal; font-family: 'Courier Prime', monospace; font-weight: 700; font-size: .36em; letter-spacing: .08em; color: #ffd9a0; margin-top: .3em; }
#holdlamp.hold { animation: cuepulse .7s infinite; } #holdlamp.held { border-color: #ff5a3c; } #holdlamp.roll { border-color: #7fe6d6; opacity: .85; } #holdlamp.flip { border-color: #7fe6d6; background: rgba(8,64,54,.94); animation: cuepulse .3s infinite; }
#holdlamp.small { font-size: 18px !important; } #holdlamp.small i { display: none; }
html.softgl #holdlamp { box-shadow: none; } html.softgl #holdlamp b { text-shadow: none; }
@media (prefers-reduced-motion: reduce) { #holdlamp.hold, #holdlamp.flip { animation: none; } }
/* round G (u18: at 390 px the paper's buttons fell off the bottom): the card scrolls inside the window and its button row stays pinned at its foot */
.paper { max-height: calc(100dvh - 12px); box-sizing: border-box; }
.paper .pbtn { position: sticky; bottom: 0; z-index: 2; flex-wrap: wrap; gap: 6px 10px; padding: 6px 0 4px; background: #ece1c5; border-top: 1px solid rgba(27,22,15,.35); }
.paper .own { text-align: center; font-weight: 700; letter-spacing: .08em; color: #8a1c12; margin-top: .3em; } .paper .own b { font-family: 'Limelight', serif; font-weight: 400; color: #1b160f; }
@media (max-width: 560px) { .paper, html:not(.portrait) .paper { width: calc(100vw - 10px); padding: 8px 10px 0; transform: none; font-size: 12.5px; } .paper .cols { grid-template-columns: 1fr; gap: 4px; } .paper .big { border-right: 0; border-bottom: 1px solid #1b160f; padding-bottom: 3px; }
  .paper .mast { font-size: 7vw; white-space: normal; } .paper .head { font-size: 5.6vw; } .paper .big .v { font-size: 9vw; } .paper .dateline { font-size: 9px; letter-spacing: .04em; } .paper .gcell { font-size: .72em; }
  .paper .pbtn button { padding: .3em .55em; font-size: 11.5px; letter-spacing: .04em; } .paper .go { font-size: 14px; } }
@media (max-height: 560px) { .paper .gal { display: none; } .paper .cols { margin: 3px 0; padding: 3px 0; } .paper .facts { line-height: 1.25; } .paper .head { margin: .2em 0 .1em; } }
`;
export function buildDom(root: HTMLElement) {
  root.innerHTML = `
<div id="room" aria-hidden="true"><canvas id="studio"></canvas><div id="roomfx"></div><div id="lamp"><span>ON AIR</span></div></div>
<canvas id="table" aria-label="Pinball table"></canvas>
<div id="castL" aria-hidden="true"></div>
<div id="flashfx" aria-hidden="true"><i class="g"></i><i class="c"></i></div>
<div id="castcap" aria-hidden="true"><div class="who"></div><div class="said"></div></div>
<div id="callout" class="hidden" aria-hidden="true"><canvas id="coIcon" width="96" height="96"></canvas><span class="co-t"><b id="coText"></b><i id="coSub"></i></span><b class="cw" id="coWord"></b></div>
<div id="banner" aria-live="polite"></div>
<div id="launch" aria-hidden="true"><b>${COARSE ? 'TAP BOTTOM RIGHT' : 'PRESS SPACE'}</b><i>OR HOLD, LET GO ON THE GOLD LETTER: SKILL SHOT</i><span class="lm"><u></u>${['A', 'I', 'R'].map(k => '<em data-k="' + k + '" style="left:' + (SKILL_BANDS[k][0] * 100).toFixed(0) + '%;width:' + ((SKILL_BANDS[k][1] - SKILL_BANDS[k][0]) * 100).toFixed(0) + '%">' + k + '</em>').join('')}</span><s>S SKIPS THE REHEARSAL</s></div>
<div id="holdlamp" aria-hidden="true"><b>HOLD</b><kbd>Z</kbd><i></i></div>
<div id="rehskip" aria-hidden="true"><b>REHEARSAL</b><span>One practice shot, no score.</span><span class="k">Press <kbd>S</kbd> to skip straight to the show</span></div>
<style>${HUD_CSS}</style>
<aside id="bg">
  <canvas id="bgArt" aria-hidden="true"></canvas>
  <header class="marq"><div class="logo">BUMPER <span>'36</span></div><div class="onair" id="onair">ON AIR</div><div id="clockd" aria-hidden="true"></div><div id="clockt" aria-hidden="true"></div></header>
  <div class="scene" id="scene">Uncle Sam's Forest Rangers &middot; The Lost Mine</div>
  <div class="score"><div class="lbl">LISTENERS</div><div class="num" id="num">&mdash;</div><div class="delta" id="delta"></div></div>
  <section class="cue idle" id="cue">
    <div class="cue-h"><span>SOUND CUE</span><span id="cueSecs"></span></div>
    <div class="cue-prop"><canvas id="cueIcon" width="112" height="112"></canvas><span id="cueProp">STAND BY</span><span id="cueSub"></span></div>
    <div class="cue-label" id="cueLabel">Wait for the director's call</div>
    <div class="cue-bar"><i id="cueBar"></i></div>
    <div class="cue-hint" id="cueHint"></div>
  </section>
  <section class="line" id="line"><canvas class="pt" id="whoPt" width="96" height="96" aria-hidden="true"></canvas><div class="hist" id="hist"></div><div class="who" id="who">&nbsp;</div><div class="text" id="text">&nbsp;</div><div id="storym" aria-hidden="true"><b></b><small></small></div></section>
  <section class="event" id="event"><div class="ev-t" id="evT"></div><div class="ev-s" id="evS"></div></section>
  <footer class="stat" id="stat"></footer>
  <div id="qband" aria-hidden="true"><i id="qlamp"></i><div id="qmid"><canvas id="qcall" width="160" height="160"></canvas><span id="qstreak">${[1, 2, 3, 4, 5].map(n => '<i data-n="' + n + '">\u00d7' + n + '</i>').join('')}</span></div><span id="qballs"></span></div>
  <div class="keys">${KEYS_HTML}</div>
</aside>
<div id="title" class="ov">
  <div class="tcard">
    <div class="t-pre">NBC &middot; FRIDAY &middot; 1936 &middot; LIVE</div>
    <h1>BUMPER <span>'36</span></h1>
    <div class="t-sub">A pinball table that is a live radio western</div>
    <p class="t-pitch">Shoot the lit sound and it goes out on the air. Shoot a red one and it comes true on the table, and the cast has to play along.</p>
    <div class="t-ep">Tonight: <b>Uncle Sam's Forest Rangers &mdash; The Lost Mine</b></div>
    <button id="go" class="go"><span class="kb">PRESS SPACE TO GO ON AIR</span><span class="tp">TAP TO GO ON AIR</span></button>
    <div class="t-touch">Tap the left or right half of the table to flip &middot; hold the bottom-right corner to launch</div>
    <div class="t-keys">${KEYS_HTML}</div>
    <div class="t-links"><button id="tEnd">ENDINGS FOUND <span id="tEndN"></span></button><button id="tCred">CREDITS</button></div>
  </div>
</div>
<div id="pause" class="ov hidden"><div class="pcard"><h2>STAND BY</h2><p>Paused. <b>P</b> or <b>Esc</b> to go back on the air.</p><p class="small"><b>M</b> mutes &middot; <button id="pQuit">SIGN OFF</button></p><div class="t-keys">${KEYS_HTML}</div></div></div>
<div id="paper" class="ov hidden"><div class="paper" id="paperCard"></div></div>
<div id="credits" class="ov hidden"><div class="pcard cred">
  <h2>CREDITS</h2>
  <p><b>Built by AI agents (Claude) run by Touko Ursin.</b></p>
  <p>Voices, sound effects and music made with ElevenLabs.</p>
  <p>The two scripts are real NBC broadcasts of <i>Uncle Sam's Forest Rangers</i>, aired May 29 and June 5, 1936, from the National Farm and Home Hour (archive.org).</p>
  <p>Fonts: Limelight, Poiret One and Courier Prime, SIL Open Font License (OFL), via Fontsource. 3D: three.js (MIT). All table art, toys and textures are drawn in code for this game and released CC0; no third-party art or paid assets. No network logos.</p>
  <div class="howmade" id="howMade"></div>
  <p class="small">Esc or click to close</p>
</div></div>
<div id="gallery" class="ov hidden"><div class="pcard"><h2>ENDINGS FOUND</h2><div class="gal" id="galGrid"></div><p class="small">Every wrong sound that comes true changes how the announcer signs off. Esc or click to close.</p></div></div>
`;
}

/** round 21: what may be read while the ball is live: a red coming true (its banner, CLEAN/YOUR SHOT), the multiball, a twist, and the
 *  page's own notices (LITE, sound on/off); never a dare, a mark, a rule or a hint */
function isStory(text: string, kind: string): boolean {
  if (/DARE|MARK|MAGNET|IS LIT|IS OVER|FIRE OUT|RATTLES/i.test(text)) return false;   // (round 22: a red's RATTLES hint is a rule too)
  return kind === 'chaos' || /FIRE TRUCK MULTIBALL|^LITE PICTURE|^SOUND (ON|OFF)$/i.test(text);
}
export class UI implements UIHooks {
  bg = $('#bg'); bannerEl = $('#banner'); bannerT = 0;
  /** the backglass painting under the HUD: repainted only when the glass changes size */
  private bgKey = ''; private bgArt = (() => {
    const c = document.getElementById('bgArt') as HTMLCanvasElement | null; if (!c) return null;
    const paint = () => { const w = this.bg.clientWidth, h = this.bg.clientHeight, k = Math.min(1.5, window.devicePixelRatio || 1); const ts = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ts')) || 1; const key = w + 'x' + h + '@' + k + '/' + ts + document.documentElement.className; if (!w || !h || key === this.bgKey) return; this.bgKey = key; paintBackglass(c, w * k, h * k); paintGlassFrame(c, k, ts, document.documentElement.classList.contains('portrait')); };
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(paint).observe(this.bg); paint(); return c;
  })();
  private lastBar = ''; private lastSecs = ''; private lastLow = false; private lastStat = '';
  private words: { el: HTMLElement; t: number; si: number }[] = []; private wordFile = '';
  private deltaT = 0; private lastScore = -1; private ptWho = '';
  // round 17 (soft GL stalls are the page's layers re-rastered): the listeners and their delta change at most twice a second
  private numT = -1e9; private numNext: { n: string; d?: [string, string, number] } | null = null;
  private putNum(p: { n: string; d?: [string, string, number] }) {
    this.numT = performance.now(); this.numNext = null; this.setReel(p.n);
    if (p.d) { const d = $('#delta'); const m = /^(\S+)(\s+)(.*)$/.exec(p.d[0]); if (m) { d.textContent = m[1]; const w = document.createElement('i'); w.textContent = ' ' + m[3]; d.append(w); } else d.textContent = p.d[0]; d.className = p.d[1]; this.deltaT = p.d[2]; }   // (round 21: the why is its own <i>: while the ball is live only the number shows)
  }
  /** round C: the listeners on a mechanical score reel: seven drums that roll to each digit (transform only), no words */
  // (round J, u20: the reel put 70 loose digits in the DOM and before screen readers: the drums' digits are CSS-drawn (attr), the reel is
  // aria-hidden, and one visually hidden span says the number)
  private reel: HTMLElement[] = []; private reelN = ''; private reelSr: HTMLElement | null = null;
  private setReel(n: string) {
    const ne = $('#num'); if (!ne) return;
    if (!this.reel.length || !ne.querySelector('.reel')) { this.reel = []; ne.textContent = ''; const r = document.createElement('span'); r.className = 'reel'; r.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 7; i++) { const dr = document.createElement('i'), s = document.createElement('b'); s.innerHTML = ['\u00a0', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(x => '<span data-d="' + x + '"></span>').join(''); dr.append(s); r.append(dr); this.reel.push(s); }
      const sr = this.reelSr = document.createElement('span'); sr.className = 'rsr'; ne.append(r, sr); this.reelN = ''; }
    const t = /\d/.test(n) ? n.trim() : '\u2014'; if (this.reelSr && this.reelSr.textContent !== t) this.reelSr.textContent = t;
    const d = n.replace(/\D/g, '').slice(-7); if (d === this.reelN) return; this.reelN = d; const pad = d.padStart(7, ' ');
    for (let i = 0; i < 7; i++) { const ch = pad[i], k = ch === ' ' ? 0 : +ch + 1, tf = 'translateY(' + (-k) + 'em)'; if (this.reel[i].style.transform !== tf) this.reel[i].style.transform = tf; }
  }
  /** round C: the streak lamps (x1 to x5, the clean run) and the balls left, as lamps in the band; a direct hit on the call flashes them */
  private qKey = '';
  private qStatus(combo: number, left: number) {
    const k = combo + '|' + left; if (k === this.qKey) return; this.qKey = k;
    document.querySelectorAll('#qstreak i').forEach(e => e.classList.toggle('on', +((e as HTMLElement).dataset.n || 9) <= combo));
    const qb = document.getElementById('qballs'); if (qb) qb.innerHTML = '<i class="on"></i>'.repeat(Math.max(0, Math.min(8, left)));
  }
  skill(kind: string, n: number) {
    const st = document.getElementById('qstreak'); if (!st || typeof st.animate !== 'function') return;
    st.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.22)', opacity: 1, offset: 0.25 }, { transform: 'scale(1)', opacity: 1 }], { duration: 520, easing: 'ease-out' });
    const lamp = st.querySelector('i[data-n="' + Math.max(1, Math.min(5, n)) + '"]') as HTMLElement | null;
    lamp?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 420, iterations: kind === 'direct' ? 3 : 1 });
  }
  private callKey = '-';
  /** round N: an ear (the call is said, its lamp still dark: no sound is named), with the voice's waves coming in from the left */
  private static ear(g: CanvasRenderingContext2D, r: number, S: number) {
    g.save(); g.strokeStyle = '#3a1d0e'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = S * 0.055; const x = r + S * 0.06, y = r;
    g.beginPath(); g.moveTo(x - S * 0.13, y - S * 0.06); g.bezierCurveTo(x - S * 0.14, y - S * 0.3, x + S * 0.2, y - S * 0.3, x + S * 0.17, y - S * 0.04);
    g.bezierCurveTo(x + S * 0.15, y + S * 0.1, x + S * 0.02, y + S * 0.08, x + S * 0.02, y + S * 0.2); g.bezierCurveTo(x + S * 0.02, y + S * 0.3, x - S * 0.1, y + S * 0.3, x - S * 0.1, y + S * 0.2); g.stroke();
    g.lineWidth = S * 0.04; g.beginPath(); g.moveTo(x - S * 0.04, y - S * 0.03); g.bezierCurveTo(x - S * 0.05, y - S * 0.16, x + S * 0.1, y - S * 0.16, x + S * 0.08, y - S * 0.03); g.bezierCurveTo(x + S * 0.07, y + S * 0.03, x + S * 0.01, y + S * 0.02, x, y + S * 0.08); g.stroke();
    for (const k of [0, 1]) { g.lineWidth = S * 0.035; g.beginPath(); g.arc(x - S * 0.06, y, S * (0.2 + k * 0.08), Math.PI * 0.82, Math.PI * 1.18); g.stroke(); }
    g.restore();
  }
  /** round N: a Second Night call the director has said while its lamp is still dark: the medallion shows the ear and the card says LISTEN, no sound named */
  earCue(on: boolean) {
    if (!this.enabled) return; this.qCall(on ? 'ear' : '', on); if (!on) return;
    const el = $('#cue'); el.className = 'cue live ear'; this.cueIcon(''); $('#cueProp').textContent = 'LISTEN'; $('#cueSub').textContent = '\u2014 BY EAR';
    $('#cueLabel').textContent = "The director's call is the cue"; $('#cueHint').textContent = 'Hit it before its lamp lights: BY EAR'; $('#cueSecs').textContent = '';
  }
  private qCall(prop: string, live: boolean) {
    const cv = document.getElementById('qcall') as HTMLCanvasElement | null; if (!cv) return; const key = prop + (live ? '+' : '');
    if (key === this.callKey) return; this.callKey = key; const g = cv.getContext('2d')!; const S = cv.width, r = S / 2;
    g.clearRect(0, 0, S, S);
    const rg = g.createRadialGradient(r * 0.8, r * 0.7, r * 0.1, r, r, r); if (prop && prop !== 'all') { rg.addColorStop(0, '#fffaf0'); rg.addColorStop(0.7, '#f6ead0'); rg.addColorStop(1, '#c99a4a'); } else { rg.addColorStop(0, '#3a2a18'); rg.addColorStop(1, '#140c06'); }
    g.fillStyle = rg; g.beginPath(); g.arc(r, r, r - 6, 0, Math.PI * 2); g.fill(); g.lineWidth = 6; g.strokeStyle = live ? '#ffd45e' : '#6a5232'; g.stroke();
    if (prop === 'ear') UI.ear(g, r, S); else if (prop && prop !== 'all') drawIcon(g, prop, r, r, S * 0.62, '#3a1d0e');
    cv.classList.toggle('live', live && !!prop && prop !== 'all');
  }
  enabled = true;
  /** round 20: LITE (main.ts): the listeners' number changes at most once a second */
  lite = false;
  // the last lines on the air stay above the current one, like a script page (the strip has the room for them)
  private hist: { who: string; text: string; kind: string }[] = []; private cur: { who: string; text: string; kind: string } | null = null;
  line(who: string, text: string, file: string, kind: 'line' | 'adlib' | 'director') {
    if (!this.enabled) return;
    if (this.cur && this.cur.text.trim()) { this.hist.push(this.cur); if (this.hist.length > 3) this.hist.shift(); this.renderHist(); }
    this.cur = { who: WHO[who] || who, text, kind };
    const L = $('#line'); L.className = 'line on ' + kind;
    $('#who').textContent = (WHO[who] || who) + (kind === 'adlib' ? '  \u00b7 AD-LIB' : '');
    // round 17: the slim band names the speaker beside a small cameo of their player (painted once per new speaker)
    if (who !== this.ptWho) { this.ptWho = who; const pc = $('#whoPt') as HTMLCanvasElement; pc.classList.toggle('on', paintPortrait(pc, who)); }
    const al = (ALIGN as any)[file]; const parts = text.split(/(\s+)/); const words = parts.filter(p => p.trim());
    const tEl = $('#text'); tEl.innerHTML = ''; this.words = []; this.wordFile = file;
    const ws: number[] = al && al.w && al.w.length === words.length ? al.w.map((w: number[]) => w[0]) : words.map((_, i) => (al ? (al.t1 - al.t0) * i / words.length : i * 0.3));
    // sentence by sentence: the strip shows the sentence being spoken (and the one before it), never a wall of grey text
    let wi = 0, n = 0; this.sents = []; let sent = document.createElement('span'); sent.className = 'sent'; tEl.append(sent); this.sents.push(sent);
    for (const p of parts) {
      if (!p.trim()) { sent.append(p); continue; }
      const s = document.createElement('span'); s.textContent = p; sent.append(s); this.words.push({ el: s, t: ws[wi++] ?? 0, si: this.sents.length - 1 }); n += p.length + 1;
      // a long sentence is also broken at a comma (or, failing that, anywhere past ~84 letters) so no group runs past a few strip lines
      const left = words.length - wi;
      if (left > 0 && (ENDS(p) || (left >= 3 && ((n >= 36 && /[,;:\u2014]["'\u201d\u2019)]*$/.test(p)) || n >= 120)))) { /* round D: a group ends at a sentence or a clause, a hard cut only past 120 letters */ n = 0; sent = document.createElement('span'); sent.className = 'sent'; tEl.append(sent); this.sents.push(sent); }
    }
    this.curSent = -1; this.showSent(0);
  }
  private sents: HTMLElement[] = []; private curSent = -1;
  private showSent(i: number) {
    if (i === this.curSent) return; this.curSent = i;
    this.sents.forEach((s, k) => { s.classList.toggle('cur', k === i); s.classList.toggle('prev', k === i - 1); });
    $('#line').classList.toggle('mid', i > 0);
  }
  lineWords(file: string, t: number) {
    if (file !== this.wordFile) return; let first = -1;
    for (const w of this.words) { const said = w.t <= t; w.el.classList.toggle('said', said); if (!said && first < 0) first = w.si; }
    this.showSent(first < 0 ? this.sents.length - 1 : first);
  }
  lineEnd() { $('#line').classList.remove('on'); for (const w of this.words) w.el.classList.add('said'); this.showSent(this.sents.length - 1); }
  cue(c: CueView | null) {
    this.lastBar = ''; this.lastSecs = ''; this.lastLow = false;
    if (!this.enabled) return;
    const el = $('#cue');
    if (!c && this.okT > 0) return; if (c) { this.okT = 0; this.lastProp = c.prop; if (!c.label.startsWith("THE DIRECTOR'S DARE")) this.goldProp = c.prop; }
    // round E: a new call flashes its icon at the table's centre (main.ts callFlash), once per call
    if (c && c.prop && c.prop !== 'all') { const fk = c.prop + '|' + c.label + '|' + (c.rehearsal ? 1 : 0); if (fk !== this.flashKey) { this.flashKey = fk; this.callFlash?.(c.prop); } } else if (!c) this.flashKey = '';
    this.cueIcon(c ? c.prop : ''); this.qCall(c ? c.prop : '', !!c); this.callout(c ? c.prop : '', c ? c.objLabel : '', c ? (c.or ? 'OR ' + c.or + ' \u00b7 SHOOT ONE' : c.demo ? 'THE WRONG ONE \u00b7 SHOOT IT' : c.rehearsal ? 'PRACTICE \u00b7 SHOOT IT' : c.hurry ? 'HURRY-UP \u00b7 SHOOT IT' : 'SHOOT IT') : '', c ? 'live' + (c.rehearsal ? ' reh' : '') + (c.demo ? ' red' : '') : '');
    if (!c) { el.className = 'cue idle'; $('#cueProp').textContent = 'STAND BY'; $('#cueLabel').textContent = "Wait for the director's call"; $('#cueSecs').textContent = ''; $('#cueHint').textContent = ''; $('#cueSub').textContent = ''; ($('#cueBar') as HTMLElement).style.transform = 'scaleX(0)'; return; }
    el.className = 'cue live' + (c.rehearsal ? ' reh' : '') + (c.hurry ? ' hurry' : '') + (c.pencil ? ' pencil' : '');
    $('#cueProp').textContent = c.objLabel;
    // the band prints the call in one breath: SOUND CUE  [icon] COWBELL — SHOOT IT
    $('#cueSub').textContent = '\u2014 ' + (c.prop === 'all' ? 'EVERY TARGET' : c.or ? 'OR ' + c.or + ' \u00b7 SHOOT ONE' : c.demo ? 'THE WRONG ONE \u00b7 SHOOT IT' : c.rehearsal ? 'PRACTICE \u00b7 SHOOT IT' : c.hurry ? 'HURRY-UP \u00b7 SHOOT IT' : 'SHOOT IT');
    $('#cueLabel').textContent = (c.rehearsal ? 'REHEARSAL \u00b7 ' : '') + c.label;
    $('#cueHint').textContent = c.prop === 'all' ? 'Every target, every bumper' : c.hurry ? 'HURRY-UP: the faster you hit it, the more it pays' : c.demo ? 'Red sounds come true. Try it: no score yet.' : c.rehearsal ? 'Shoot the flashing target. No score yet.' : c.toyHint?.length ? 'Gold: the cue, wins listeners \u00b7 Red: ' + c.toyHint.join(' \u00b7 ') : 'Shoot the flashing target \u00b7 wrong sounds come true';
  }
  cueTick(frac: number, secs: number, hurry: number | null) {
    if (!this.enabled) return;
    // called every frame: touch the DOM only when something visible changed (each write repaints the backglass)
    const tf = 'scaleX(' + Math.max(0, Math.min(1, frac)).toFixed(3) + ')'; if (tf !== this.lastBar) { this.lastBar = tf; ($('#cueBar') as HTMLElement).style.transform = tf; }
    const st = hurry != null ? fmt(hurry) + ' \u00b7 ' + Math.ceil(secs) + 's' : Math.ceil(secs) + 's'; if (st !== this.lastSecs) { this.lastSecs = st; $('#cueSecs').textContent = st; }
    const low = frac < 0.3; if (low !== this.lastLow) { this.lastLow = low; $('#cue').classList.toggle('low', low); }
    // the last seconds count down on the table too, beside the called target
    if (this.coBase) { const cs = secs <= 6 ? this.coBase + ' \u00b7 ' + Math.max(0, Math.ceil(secs)) + 's' : this.coBase; if (cs !== this.lastCo) { this.lastCo = cs; $('#coSub').textContent = cs; } }
  }
  callFlash: ((prop: string) => void) | null = null; private flashKey = '';
  /* (round J2, u21: ON CUE: KNOCK showed the HOOVES icon: the dared red's call had replaced lastProp; the stamp takes the gold call's own prop) */ private okT = 0; private lastProp = ''; private goldProp = ''; private coBase = ''; private lastCo = '';
  private cueIcon(prop: string) {
    const cv = $('#cueIcon') as HTMLCanvasElement; const g = cv.getContext('2d')!; g.clearRect(0, 0, cv.width, cv.height);
    cv.style.display = prop && prop !== 'all' ? '' : 'none'; if (!prop || prop === 'all') return;
    g.fillStyle = '#f6ead0'; g.beginPath(); g.arc(56, 56, 52, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#d9b25a'; g.lineWidth = 5; g.stroke();
    drawIcon(g, prop, 56, 56, 74, '#3a1d0e');
  }
  /** the cue callout over the called target on the playfield (the view positions it every frame) */
  private callout(prop: string, text: string, sub: string, cls: string) {
    const co = $('#callout'); this.coBase = ''; if (!prop || prop === 'all') { co.className = 'hidden'; return; }
    // round H: the call lamp's one word (html.quiet: the callout is a big lit lamp and this word beside the target; scene.ts placeCallout)
    co.className = cls; $('#coText').textContent = text; $('#coSub').textContent = sub; $('#coWord').textContent = shortName(text.replace(/\s*\(.*$/, '')).replace(/[^A-Z]/g, ''); this.coBase = cls.startsWith('live') ? sub : ''; this.lastCo = sub;
    const cv = $('#coIcon') as HTMLCanvasElement; const g = cv.getContext('2d')!; g.clearRect(0, 0, 96, 96);
    g.fillStyle = cls === 'ok' ? '#e9ffef' : '#f6ead0'; g.beginPath(); g.arc(48, 48, 44, 0, Math.PI * 2); g.fill(); g.strokeStyle = cls === 'ok' ? '#8ff0a8' : '#d9b25a'; g.lineWidth = 5; g.stroke();
    drawIcon(g, prop, 48, 48, 62, '#3a1d0e');
  }
  /** the hit frame of a good cue: the card stamps ON THE AIR, the table flashes gold; chaos flashes the table red */
  private flash(kind: string) { const f = $('#flashfx'); f.className = ''; void f.offsetWidth; f.className = 'on ' + kind; }
  event(title: string, sub: string, kind: 'good' | 'bad' | 'chaos' | 'info') {
    if (!this.enabled) return;
    if (kind === 'good' && title.startsWith('ON CUE')) {
      const el = $('#cue'); el.className = 'cue ok'; this.cueIcon(this.goldProp || this.lastProp); $('#cueProp').textContent = title.replace('ON CUE: ', ''); $('#cueLabel').textContent = 'ON THE AIR'; $('#cueSub').textContent = '\u2014 ON THE AIR'; $('#cueSecs').textContent = ''; $('#cueHint').textContent = 'The real effect goes out to the nation';
      this.callout(this.goldProp || this.lastProp, title.replace('ON CUE: ', ''), 'ON THE AIR', 'ok');
      ($('#cueBar') as HTMLElement).style.transform = 'scaleX(1)'; this.lastBar = ''; this.lastSecs = ''; this.lastLow = false; this.okT = 1.5; this.flash('good');
    } else if (kind === 'chaos') this.flash('chaos');
    if (this.isLive() && isStory(title, kind)) { const onAir = title.includes('ON AIR') && kind === 'chaos' && !!sub; this.toCaption(onAir ? sub : title, kind, false, onAir ? sub + ' \u00b7 ' + title : undefined); }
    const e = $('#event'); e.className = 'event ' + kind; void e.offsetWidth; e.classList.add('pop');
    $('#evT').textContent = title.includes('ON AIR') && kind === 'chaos' ? title + ' \u2014 ' + sub : title; $('#evS').textContent = title.includes('ON AIR') && kind === 'chaos' ? '' : sub;
  }
  /** round 21 (u12 judges, both: too much to read while the ball moves): while a ball is live the band's event slot and the centre
   *  banner step aside (style.css, html.ballup.apcue) and only the story's own moments (a red coming true, the multiball, a twist)
   *  are said, for 2.5 s, in the caption row on the apron; the rest waits for the ball to be down. main.ts wires storyFlash to it */
  storyFlash: ((text: string, kind: string) => boolean) | null = null;
  /** round K (u22: "the best joke, the sign-off's '...And one cow.', is audio; a judge who skims muted never gets it"): the sign-off's tail as a card
   *  over the table for 5 s, beside the announcer's tin figure (his arms up for the bow, copied from the cast's own paintings) */
  private signT = 0;
  /** round P (u28: the card said '...RAIN OR SHINE.' and a judge could not see that it was about the storm the show set loose): the card names what came true */
  signoff(text: string, came?: string[]) {
    let c = document.getElementById('signcard');
    if (!c) { c = document.createElement('div'); c.id = 'signcard'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = '<canvas width="150" height="225"></canvas><div><em>THE ANNOUNCER SIGNS OFF</em><b></b></div>'; document.body.append(c); }
    // (round P2, u28 j2: the card read '...RAIN OR SHINE.' while the paper listed the cow, the storm and the fire brigade): every story that came true is named on the card
    { let t = text.toUpperCase(); const need: [RegExp, string][] = [[/COW/, 'AND ONE COW.'], [/HORSE/, 'AND ONE HORSE.'], [/RAIN|WEATHER|WET|STORM/, 'AND THE WEATHER.'], [/FIRE/, 'AND ONE FIRE TRUCK.']]; const has = (came || []).map(x => x.toUpperCase());
      for (const [re, add] of need) if (has.some(h => re.test(h)) && !re.test(t)) t += ' ' + add; c.querySelector('b')!.textContent = t; }
    { const em = c.querySelector('em')!; const n = (came || []).map(x => x.toUpperCase()); em.textContent = 'THE ANNOUNCER SIGNS OFF' + (n.length ? ' \u00b7 ON THE AIR TONIGHT: ' + (n.length > 1 ? n.slice(0, -1).join(', ') + ' AND ' + n[n.length - 1] : n[0]) : ''); }
    const cv = c.querySelector('canvas')!, g = cv.getContext('2d'); const fig = document.querySelector('#cast .fig[data-id="announcer"]');
    if (g) { g.clearRect(0, 0, cv.width, cv.height);
      const flat = fig?.querySelector('canvas.flat.up') as HTMLCanvasElement | null;
      const use = (flat ? [flat] : ['canvas.body', '.head canvas', 'canvas.up'].map(s => fig?.querySelector(s) as HTMLCanvasElement | null)).filter((x): x is HTMLCanvasElement => !!x && x.width > 0);
      if (use.length) { const w0 = use[0].width, h0 = use[0].height, k = Math.min(cv.width / w0, cv.height / h0); for (const p of use) g.drawImage(p, (cv.width - w0 * k) / 2, cv.height - h0 * k, w0 * k, h0 * k); }
      cv.style.display = use.length ? '' : 'none'; }
    c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
    clearTimeout(this.signT); this.signT = window.setTimeout(() => c!.classList.remove('on'), 4000);
  }
  private flT = -1e9; private flBn = false;
  private isLive() { const c = document.documentElement.classList; return c.contains('ballup') && (c.contains('apcue') || c.contains('portrait') || c.contains('band')); }   // (round 23: under the band a live ball between cues gets the marquee too)   // (the marquee itself is for a live ball only)
  private toCaption(text: string, kind: string, fromBanner: boolean, mqText?: string) {
    const now = performance.now(); if (now - this.flT < 600 && (this.flBn || !fromBanner || text.toUpperCase() === this.mqMain)) return;   // (the event and the banner of one moment: the banner's words win, unless they only repeat the event's story)
    if (this.marquee(mqText || text, kind) || this.storyFlash?.(text, kind)) { this.flT = now; this.flBn = fromBanner; }
  }
  /** round 22: under the band a story moment lights the band's middle, the story marquee: big deco letters in a chasing bulb frame
   *  for 2.5 s over the speaker's portrait and name (the caption row keeps the line). Only the story's own moments (kind chaos, the
   *  fire-truck multiball); page notices and phones use the caption row. "A · B · C" says A big and the rest on a small line under it.
   *  While it is lit the called tag on the table folds to its icon (html.mq), so the eye has the marquee and the caption row, no more */
  private mqTimer = 0; private mqMain = '';
  private marquee(text: string, kind: string): boolean {
    const de = document.documentElement;
    if (!de.classList.contains('band') || !(kind === 'chaos' || /FIRE TRUCK MULTIBALL/i.test(text))) return false;
    // (round 23: the band's middle is the script line while a cue is on the apron, else the short cue card (the slim band shows one):
    // the marquee is the band's child, laid over that middle column at the line's full height)
    const el = document.getElementById('storym'), ln = document.getElementById('line'), cu = document.getElementById('cue'), bg = this.bg; if (!el || !ln) return false;
    const mid = ln.clientWidth > 0 ? ln : cu && cu.clientWidth > 0 ? cu : null; if (!mid) return false;
    if (el.parentElement !== bg) bg.appendChild(el);
    const br = bg.getBoundingClientRect(), mr = mid.getBoundingClientRect(), X0 = mr.left - br.left, W0 = mr.width;
    const Y0 = mid === ln ? mr.top - br.top : Math.round(br.height * 0.13), H0 = mid === ln ? mr.height : Math.round(br.height * 0.68); if (W0 < 120 || H0 < 30) return false;
    const w = Math.floor((W0 - 6) / 12) * 12 + 6, h = Math.floor((H0 - 6) / 12) * 12 + 6;   // (12k+6: the bulbs sit on the frame's middle line all round)
    Object.assign(el.style, { width: w + 'px', height: h + 'px', left: Math.round(X0 + (W0 - w) / 2) + 'px', top: Math.round(Y0 + (H0 - h) / 2) + 'px' });
    const parts = text.toUpperCase().split(/\s+\u00b7\s+/), t = parts[0], sub = parts.slice(1).join(' \u00b7 ');
    // (the small line only where the band is tall enough for it to be read: in the slim play band the moment takes the whole height)
    const hb = sub && h >= 100 ? h * 0.7 : h, two = t.length > 24 && hb > 90, n = two ? Math.ceil(t.length / 2) + 2 : t.length;
    const fs = Math.max(12, Math.min((hb - 14) * (two ? 0.4 : 0.7), (w - 44) / (n * 0.72)));
    const b = el.querySelector('b')!, s = el.querySelector('small')!; b.textContent = t; this.mqMain = t; b.style.fontSize = fs.toFixed(1) + 'px';
    s.textContent = hb < h ? sub : ''; s.style.fontSize = Math.max(10, Math.min(h * 0.17, (w - 44) / (sub.length * 0.62 + 1), fs * 0.5)).toFixed(1) + 'px';
    el.className = ''; void el.offsetWidth; el.className = 'on ' + kind; de.classList.add('mq');
    clearTimeout(this.mqTimer); this.mqTimer = window.setTimeout(() => { el.className = ''; de.classList.remove('mq'); }, 2500);
    return true;
  }
  banner(text: string, kind: 'good' | 'bad' | 'chaos' | 'info' = 'info') { if (!this.enabled) return; if (this.isLive() && isStory(text, kind)) this.toCaption(text, kind, true); const b = this.bannerEl; b.textContent = text; b.className = 'show ' + kind; void b.offsetWidth; b.classList.add('pop'); this.bannerT = 2.2; }
  score(listeners: number, delta: number, why: string) {
    if (!this.enabled) return;
    const p: { n: string; d?: [string, string, number] } = { n: listeners > 0 || this.lastScore >= 0 ? fmt(listeners) : '\u2014', d: this.numNext?.d }; this.lastScore = listeners;
    if (delta) p.d = [(delta > 0 ? '+' : '\u2212') + fmt(Math.abs(delta)) + (why ? '  ' + why : ''), 'delta show ' + (delta > 0 ? 'up' : 'down'), why ? 2.2 : 0.9];
    // a named delta (ON CUE, a story) shows at once; the run of small ones from bumpers waits for the next half second
    if (why || performance.now() - this.numT >= (this.lite ? 1000 : 500)) this.putNum(p); else this.numNext = p;
  }
  status(s: { ball: number; balls: number; combo: number; story: number; flags: string[]; mode: string; tiltWarn: number; save: boolean; plunger: boolean; clock?: boolean }) {
    if (!this.enabled) return;
    const f = (k: string, n: string) => '<span class="flag' + (s.flags.includes(k) ? ' on' : '') + '">' + n + '</span>';
    const [mode, ...hints] = s.mode.split(' \u00b7 ');   // the mode on its own line; a hint after a dot is its own unbroken item
    const html = '<span class="mode">' + esc(mode) + '</span>' + hints.map(h => '<span class="mhint">' + esc(h) + '</span>').join('') + '<span class="cnt">' + (s.clock ? '' : '<span>BALL <b>' + s.ball + '</b>/' + s.balls + '</span>') + '<span class="cln">CLEAN \u00d7<b>' + s.combo + '</b></span><span>STORY <b>' + s.story + '</b></span>' + f('cow', 'COW') + f('storm', 'STORM') + f('horse', 'HORSE') + (s.save ? '<span class="save">BALL SAVE</span>' : '') + (s.tiltWarn ? '<span class="tilt">TILT ' + '\u25cf'.repeat(s.tiltWarn) + '</span>' : '') + '</span>' + (s.plunger ? '<span class="plg">' + (COARSE ? 'HOLD BOTTOM RIGHT, LET GO' : 'HOLD SPACE, LET GO') + '</span>' : '');
    if (html !== this.lastStat) { this.lastStat = html; $('#stat').innerHTML = html; }
    this.qStatus(s.combo, s.clock ? 0 : s.balls - s.ball + 1);
  }
  onAir(on: boolean) { $('#onair').classList.toggle('lit', on); $('#lamp').classList.toggle('lit', on); }
  scene(title: string, sum?: string) { if (this.enabled) { $('#scene').textContent = title; this.renderHist(); } if (sum) this.sceneCard(title, sum); }
  /** round O (u27 j2: "I could not tell you the plot after two shows"): when a scene starts on the air, a card in the left panel above the cast (never
   *  over the table) gives its title and one line of what happens in the 1936 script, for SCENE_CARD s */
  private scTimer = 0;
  sceneCard(title: string, sum: string) {
    let el = document.getElementById('scenecard'); if (!el) { el = document.createElement('div'); el.id = 'scenecard'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<b></b><span></span>'; document.body.append(el); }
    const [a, b] = title.split(' \u00b7 '); (el.firstElementChild as HTMLElement).textContent = (b ? a.toUpperCase() + ' \u00b7 ' + b : title).toUpperCase(); (el.lastElementChild as HTMLElement).textContent = sum;
    el.classList.add('on'); clearTimeout(this.scTimer); this.scTimer = window.setTimeout(() => el!.classList.remove('on'), 7000);
  }
  /** the script page above the current line: the last lines on the air, or before the first one the evening's billing */
  private renderHist() {
    $('#hist').innerHTML = this.hist.length ? this.hist.map(h => '<p class="' + h.kind + '"><b>' + esc(h.who) + '</b> ' + esc(tailSent(h.text)) + '</p>').join('')
      : '<p class="prog"><b>TONIGHT</b> ' + esc($('#scene').textContent || '') + '. Shoot the sound the director calls; the wrong one comes true.</p>';
  }
  endedCb: (r: Result) => void = () => {};
  ended(r: Result) { this.endedCb(r); }
  /** round C: main.ts builds the paper unseen a second early (Game.prePaper), so its first paint is not the frame it lands on */
  prePaperCb: ((r: Result) => void) | null = null;
  prePaper(r: Result) { this.prePaperCb?.(r); }
  /** round F: the paper's leaderboard is the episode's own (main.ts sets 'EPISODE 201') */
  boardLabel = '';
  paperBoard(board: Promise<{ name: string; score: number; me: boolean }[] | null>) {
    board.then(b => { const el = document.getElementById('board'); if (!el) return; el.innerHTML = b && b.length ? '<b>TOP LISTENERS' + (this.boardLabel ? ' \u00b7 ' + esc(this.boardLabel) : '') + '</b> ' + b.map((x, i) => '<span' + (x.me ? ' class="me"' : '') + '>' + (i + 1) + '. ' + esc(x.name) + ' ' + fmt(x.score) + '</span>').join(' ') : ''; }).catch(() => {});
  }
  tick(dt: number) {
    if (this.okT > 0) { this.okT -= dt; if (this.okT <= 0 && $('#cue').classList.contains('ok')) this.cue(null); }
    if (this.bannerT > 0) { this.bannerT -= dt; if (this.bannerT <= 0) { this.bannerEl.className = ''; this.bannerEl.textContent = ''; } }   // round 22 (u12): no stale banner text left for screen readers
    if (this.deltaT > 0) { this.deltaT -= dt; if (this.deltaT <= 0) $('#delta').classList.remove('show'); }
    if (this.numNext && performance.now() - this.numT >= (this.lite ? 1000 : 500)) this.putNum(this.numNext);
  }
  /** on a touch screen, the first seconds of a show mark where to tap: the two flipper halves and the launch corner (main.ts touchStart) */
  tapZones() {
    if (!matchMedia('(hover: none) and (pointer: coarse)').matches) return;
    let z = document.getElementById('tapz'); if (!z) { z = document.createElement('div'); z.id = 'tapz'; z.setAttribute('aria-hidden', 'true'); z.innerHTML = '<i class="l"><b>FLIP</b></i><i class="r"><b>FLIP</b></i><i class="p"><b>LAUNCH</b></i>'; document.body.append(z); }
    z.classList.remove('on'); void z.offsetWidth; z.classList.add('on');
  }
  reset() {
    this.flashKey = '';
    ($('#cue') as HTMLElement).style.visibility = ''; this.lastScore = -1; this.numNext = null; this.okT = 0; this.reel = []; this.setReel(''); this.qKey = ''; this.callKey = '-'; this.qCall('', false); $('#scene').textContent = "Uncle Sam's Forest Rangers \u00b7 The Lost Mine";
    this.tapZones();
    $('#text').innerHTML = '&nbsp;'; $('#who').innerHTML = '&nbsp;'; this.hist = []; this.cur = null; this.renderHist(); $('#evT').textContent = ''; $('#evS').textContent = ''; $('#event').className = 'event'; this.cue(null); this.onAir(false);
  }
  paper(r: Result, board: Promise<{ name: string; score: number; me: boolean }[] | null>) {
    const e = ENDINGS[r.ending] || ENDINGS['']; const n = ENDING_ORDER.indexOf(r.ending) + 1;
    ($('#cue') as HTMLElement).style.visibility = 'hidden';   // round 22 (u12): no SOUND CUE · STAND BY band behind the paper (reset() brings it back)
    const card = $('#paperCard'); card.classList.remove('slam'); void card.offsetWidth; card.classList.add('slam');
    card.innerHTML = `
<div class="mast">THE MORNING RADIO HERALD</div>
<div class="dateline"><span>${r.date || 'SATURDAY, JUNE 6, 1936'}</span><span>RADIO EDITION</span><span>TWO CENTS</span></div>
<h2 class="head">${esc(r.head || e.head)}</h2>
<div class="sub">${esc(r.sub || e.sub)}${r.endedEarly ? ' Station cut to the closing early.' : ''}</div>
${(() => { const own = (r.own || []).filter((x, i, a) => a.indexOf(x) === i);
  // round I (u20): a first show's paper opens with what came true, the rehearsal's cow included, before any coaching
  // round M: what the next show holds over on its table, in the same line
  const N: Record<string, string> = { cow: 'THE COW', storm: 'THE RAIN', horse: 'THE HORSE', fire: 'THE FIRE TRUCK' }, hn = (r.nextHeld || []).map(f => N[f] || f.toUpperCase());
  const ho = !hn.length ? '' : ' \u00b7 NEXT SHOW: <b>' + (r.nextBack ? 'THE COW COMES BACK' : esc(hn.length > 1 ? hn.slice(0, -1).join(', ') + ' AND ' + hn[hn.length - 1] : hn[0]) + (hn.length > 1 ? ' STAY' : ' STAYS') + ' ON THE TABLE') + '</b>';
  const lk = (x: string) => r.verdict === 'lucky' || (r.lucky || []).includes(x) ? x + ' (A LUCKY BOUNCE)' : x;   // (round P: in a show with no aimed shot every story was a lucky bounce)
  // round Q (u29 j1: the list left out the fire truck the announcer and the headline named; it read the player's own payoffs): what came true is r.came (Game.cameTrue),
  // the same list the sign-off card and the headline's fire line read
  if (r.first) { const all = [...(r.reh || []).map(x => x + ' (REHEARSAL)'), ...(r.came || []).map(x => x.toUpperCase())]; return '<div class="own">' + (all.length ? 'ON THE AIR TONIGHT: <b>' + esc(all.join(' \u00b7 ')) + '</b>' : 'YOUR FIRST NIGHT ON THE AIR: <b>' + fmt(r.listeners) + ' LISTENERS</b>') + ho + '</div>'; }
  return own.length ? '<div class="own">YOUR SHOT: <b>' + esc(own.map(lk).join(' \u00b7 ')) + '</b>' + ho + '</div>' : ''; })()}
${(() => { // round K (u22: "a flailing bot got A GOOD SHOW, two stories and ending 5 without aiming once: show the skill ladder"): the sound man's grade, which only aim climbs
  // round O (u27 j1: a blind catch-and-flip bot, never reading the table, reached SHARPSHOOTER): the top two grades also need aim, shown as a count: of your
  // caught-and-flipped shots, the ones that hit what you aimed at (an aimed red, or a called target straight off the flipper), at least 1 in AIM_ACC
  // (show-sim, 16 first shows a bot and episode: the blind bot SHARPSHOOTER 8 and 9 -> 1 and 0; its hit rate 6-11 % of its caught shots)
  // round Q (lead, u29 j2: '★ STAND-IN' and NOBODY AIMED beside a first show where stories came true): a first show's paper prints what came true and A FIRST SHOW; the grade starts with the second show
  if (r.first) return '';
  const on = r.clean - (r.both || 0), aim = r.cleanReds || 0, cf = r.catchFlips || 0, hit = (r.cleanReds || 0) + (r.directHits || 0), accOk = hit >= cf * AIM_ACC; const G = [['STAND-IN', ''], ['ON CUE', '4 on the mark + 1 aimed shot'], ['SHARPSHOOTER', AIM_HITS + ' aimed shots (a red on the air among them), 2 cues on the mark, and 1 in ' + Math.round(1 / AIM_ACC) + ' of your caught shots on target'], ['STAR SOUND MAN', '7 cues on the mark, ' + AIM_HITS + ' aimed shots with 2 aimed reds, 1 in ' + Math.round(1 / AIM_ACC) + ' caught shots on target']];
  void on; void aim; void accOk; const lv = r.grade ?? gradeOf(r); const nx = G[lv];   // (round P, u28 j1: a blind masher's lucky cues gave two stars: every grade above STAND-IN needs an aimed shot; gradeOf in game.ts)   // (round N, u26 j1: a random flailer's one lucky clean red made SHARPSHOOTER: it needs 2 cues on the mark as well; 4 cut the lamp follower's 15 of 32 to 0, 2 keeps 8)
  return '<div class="grade">YOUR GRADE <span class="st">' + '\u2605'.repeat(lv) + '\u2606'.repeat(4 - lv) + '</span> <b>' + G[lv - 1][0] + '</b>' + (cf ? ' \u00b7 AIM <b>' + hit + '</b> OF ' + cf + ' CAUGHT SHOTS ON TARGET' : '') + (nx ? ' \u00b7 NEXT: <b>' + nx[0] + '</b>, ' + esc(nx[1]) : ' \u00b7 THE TOP GRADE') + '</div>'; })()}
${r.night2 ? '<div class="own">SECOND NIGHT: <b>' + (r.tier === 'great' || r.tier === 'wild' ? 'WON' : 'NOT WON YET') + '</b> \u00b7 ' + (r.tier === 'great' || r.tier === 'wild' ? 'an ending on the wet table' : 'an ending on the wet table wins it') + (r.byEar && r.byEar[1] ? ' \u00b7 BY EAR <b>' + r.byEar[0] + '</b> of ' + r.byEar[1] + ' calls' : '') + '</div>' : ''}
<div class="cols">
  <div class="big"><div class="k">LISTENERS</div><div class="v">${fmt(r.listeners)}</div><div class="k2">tuned in at sign-off</div></div>
  <div class="facts">
    <div><b>${r.clean - (r.both || 0)}</b> ${pl(r.clean - (r.both || 0), 'cue')} on the mark${r.first && !(r.clean - (r.both || 0)) ? ' &middot; next show: shoot the gold target the director calls' : ''}${r.direct ? ' &middot; <b>' + r.direct + '</b> of them ' + pl(r.direct, 'direct hit') + ' (double pay)' : ''}</div>
    <div><b>${r.wrong - (r.both || 0)}</b> wrong ${pl(r.wrong - (r.both || 0), 'sound')} on the air${r.both ? ' &middot; <b>' + r.both + '</b> wrong ' + pl(r.both, 'sound') + ' the cast saved' : ''}</div>
    <div><b>${r.missed}</b> ${pl(r.missed, 'cue')} missed &middot; <b>${r.drains ?? 0}</b> ${pl(r.drains ?? 0, 'drain')}${r.standby ? ' &middot; <b>' + r.standby + '</b> stand-by' : ''}${r.endLoss?.length ? ' &middot; taken at the sign-off: <b>\u2212' + fmt(-r.endLoss.reduce((s, x) => s + x[1], 0)) + '</b> (' + esc([...new Set(r.endLoss.map(x => x[0].toLowerCase()))].join(', ')) + ')' : ''}</div>
    <div><b>${r.story}</b> ${pl(r.story, 'thing')} came true on the air${r.came?.length ? ': ' + esc(r.came.join(', ')) : ''}${r.reh?.length ? ' &middot; ' + esc(r.reh.join(', ').toLowerCase()) + ' came true in the rehearsal' : ''}${r.cleanReds ? ' &middot; <b>' + r.cleanReds + '</b> clean ' + pl(r.cleanReds, 'shot') : ''}</div>
    <div>top streak lamp <b>\u00d7${r.bestCombo}</b> &middot; <b>${r.adlibs}</b> ${pl(r.adlibs, 'ad-lib')}${r.combos ? ' &middot; <b>' + r.combos + '</b> ' + pl(r.combos, 'combo') : ''}${r.skill ? ' &middot; <b>' + r.skill + '</b> skill ' + pl(r.skill, 'shot') : ''}${r.encores ? ' &middot; <b>' + r.encores + '</b> cow ' + pl(r.encores, 'encore') : ''}</div>${r.finale?.steps ? '<div>gold run at the close <b>' + r.finale.hits + '</b> of ' + r.finale.steps + '</div>' : ''}${r.finale && r.finale.final != null ? '<div>bonus at the sign-off: the director\'s final shot <b>' + (r.finale.final ? 'HIT' : 'MISSED') + '</b></div>' : ''}${r.dare ? '<div>director\'s dare <b>' + (r.dare.made ? 'MADE' : 'missed') + '</b> &middot; ' + esc(r.dare.short || r.dare.text) + '</div>' : ''}${r.twist ? '<div>twist <b>' + esc(r.twist.name) + '</b> &middot; ' + (r.twist.pts ? '+' + fmt(r.twist.pts) : 'not paid') + '</div>' : ''}
  </div>
</div>
<div class="ending">${r.verdict === 'lucky' && !r.first ? '<b>A LUCKY BOUNCE</b> \u00b7 NOT ONE AIMED SHOT ALL NIGHT, SO NO ENDING \u00b7 NEXT TIME HOLD A FLIPPER UP TO CATCH THE BALL, THEN FLIP IT AT THE LIT TARGET' : r.first && (r.flail || (r.tier === 'good' && (r.verdict === 'weak' || r.verdict === 'lucky'))) ? 'A FIRST SHOW \u00b7 NEXT TIME HOLD A FLIPPER UP TO CATCH THE BALL, THEN FLIP IT AT THE LIT TARGET' : r.flail ? 'A WEAK SHOW \u00b7 YOU NEVER CAUGHT AND AIMED THE BALL. NEXT TIME HOLD A FLIPPER UP TO CATCH IT, THEN FLIP IT AT THE LIT TARGET' : r.tier === 'good' && r.verdict === 'weak' ? 'A WEAK SHOW \u00b7 NO CUE ON THE MARK AND NOTHING SET LOOSE BY YOUR OWN SHOT \u00b7 ' + esc((r.weak || '').toUpperCase()) : r.tier === 'good' ? (r.first && (r.verdict === 'shaky' || (!r.verdict && r.weak)) ? 'A FIRST SHOW \u00b7 ' : r.verdict === 'shaky' || (!r.verdict && r.weak) ? 'A SHAKY SHOW \u00b7 ' + esc((r.weak || '').toUpperCase()) + ' \u00b7 ' : 'A GOOD SHOW \u00b7 ') + (r.ending && r.endingsFound.includes(r.ending) ? 'ENDING ' + n + ' OF ' + ENDING_ORDER.length + ': <b>' + esc(e.name) + '</b>' : 'ENDING ' + n + ' OF ' + ENDING_ORDER.length + ' STAYS LOCKED' + (r.tease ? ' \u00b7 NEXT TIME ' + esc(r.tease.toUpperCase()) + ' OPENS IT' : ': ' + esc(r.why || '')) + (r.how ? ' (' + esc(r.how) + ')' : '')) : r.tier === 'flop' ? 'ENDING ' + ENDING_ORDER.length + ' OF ' + ENDING_ORDER.length + ': <b>' + esc(ENDINGS.rough.name) + '</b> \u00b7 ENDING ' + n + ' STAYS LOCKED: ' + (r.why ? esc(r.why + (r.how ? ' (' + r.how + ')' : '')) : !(r.clean + r.wrong) || (r.clean + r.wrong) < 0.5 * (r.clean + r.wrong + r.missed) ? 'answer half the cues' : r.standby ? 'it needs a show with no stand-by ball' : 'it needs three clean cues in a row') : 'ENDING ' + n + ' OF ' + ENDING_ORDER.length + ': <b>' + esc(e.name) + '</b>'}</div>
${(() => { const nx = r.tier === 'good' || r.tier === 'flop' ? null : nextEnding(r.endingsFound); return nx ? '<div class="next">NEXT: <b>ENDING ' + nx.n + '</b> &middot; ' + esc(nx.text) + '</div>' : ''; })()}
<div class="galh">ENDINGS FOUND <b>${r.endingsFound.filter(k => ENDING_ORDER.includes(k)).length} OF ${ENDING_ORDER.length}</b>${(() => { const nx = nextEnding(r.endingsFound); if (r.season) return ' \u00b7 NEXT FOR THE SEASON: ' + esc(r.season); return nx ? ' \u00b7 NEXT: ENDING ' + nx.n + (r.tier === 'good' || r.tier === 'flop' || r.flail ? ' \u00b7 ' + esc(nx.text) : '') : ' \u00b7 ALL FOUND'; })()}</div>
<div class="gal small">${galleryHtml(r.endingsFound, r.tier === 'flop' ? 'rough' : r.ending)}</div>
<div class="board" id="board">Leaderboard: checking&hellip;</div>
<div class="pbtn"><button id="again" class="go">BACK ON THE AIR (SPACE)</button><button id="pCred">CREDITS</button></div>`;
    this.paperBoard(board);
  }
}
/** round F: the nine endings as lamps (title and paper): lit and named when found, the next one ringed */
export function endingCells(found: string[], next: string) {
  return ENDING_ORDER.map((k, i) => { const has = found.includes(k); const nm = has ? (ENDINGS[k]?.name || '') : ''; return '<i class="ec' + (has ? ' has' : '') + (k === next ? ' nx' : '') + '" title="' + esc(has ? nm : 'Ending ' + (i + 1) + ': not found yet') + '">' + (i + 1) + '</i>'; }).join('');
}
export function galleryHtml(found: string[], cur?: string) {
  return ENDING_ORDER.map((k, i) => { const e = ENDINGS[k]; const has = found.includes(k); return '<div class="gcell' + (has ? ' has' : '') + (k === cur ? ' cur' : '') + '"><span class="gn">' + (i + 1) + '</span>' + (has ? esc(e.name) : '? ? ?') + '</div>'; }).join('');
}
/** "How the show is made" in the credits: one sentence per measured number, all from numbers.json (tools/make-numbers.mjs) */
export function howMadeHtml(): string {
  const v = (NUM as any).voice; if (!v) return '';
  const ms = (x: number) => Math.round(x * 1000).toLocaleString('en-US') + ' ms';
  const s: string[] = [];
  if (v.lines) s.push(v.lines.total + ' recorded lines: ' + v.lines.branch + ' of them are takes for a story branch or a cover the cast only says if you set something loose.');
  if (v.cover) s.push('The cast answers a wrong sound ' + ms(v.cover.med) + ' after the hit (median, 95% within ' + ms(v.cover.p95) + '; the wrong sound itself has the first 550 ms), measured ' + (v.cover.browser ? 'in a browser with real Web Audio to the first sound of the cover line over ' + v.cover.n + ' wrong hits.' : 'on the audio clock to the first sound of the cover line in ' + v.cover.shows + ' bot shows.'));
  if (v.highlight) s.push('The lit caption word is ' + ms(v.highlight.timestamps.med) + ' from the spoken word (median, ' + v.highlight.words.toLocaleString('en-US') + ' words) using the ElevenLabs character timestamps of each recording; spread evenly over each clip it would be ' + ms(v.highlight.even.med) + ' off.');
  return '<h3>HOW THE SHOW IS MADE</h3>' + s.map(x => '<p>' + esc(x) + '</p>').join('') + '<p class="small">Measured by tools/make-numbers.mjs; the details are in numbers.json.</p>';
}
export function showGallery() { $('#galGrid').innerHTML = galleryHtml(loadEndings()); }
