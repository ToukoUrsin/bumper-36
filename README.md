# Bumper '36

**A 3D art-deco pinball table that plays a live 1936 radio western.** Shoot the sound the director calls and it goes out on the air; catch the ball and aim it at a lit red one and that wrong sound comes true on the table, and the cast has to play along. Two real NBC broadcasts from 1936, voiced line by line.

**Controls:** Z and / flip (hold one up to catch the ball), Space launches, S skips the rehearsal.

![The cow comes true: a stray ball only rattles the cowbell, one aimed flipper shot puts the cow on the air and the cast plays along](docs/cow.gif)

*The moment (real time, captured from the game in Chromium on the v2-17 build, before the words came off the live screen; the banner it shows now waits for the ball to be down): a stray ball only rattles the red cowbell and the banner says to flip the ball straight at it; the player catches the ball, flips it at the bell, and the cow walks onto the air while Jim covers: "Was that a cow? Somebody let the cow in again."*

**Few words while the ball is live.** On the air, with a ball in play, the director calls each sound by voice, its target's lamp pulses with one word of its name on the table (KNOCK, PHONE, HORN) and its icon lights on the backglass, the score turns on a mechanical reel and the clean run is a row of streak lamps; in an episode's first show a HOLD lamp with the flipper's key comes up by the flipper while a dared red waits. The cast stand beside the table as flat tin figures on a lit backbox; when a wrong sound comes true the backbox acts it out (the tin cow trots across, the horse rears, the fire truck rolls through, the storm breaks) while the lens pushes in on the toy landing on the table. Most rules, hints and scores in words wait for the ball to be down, the rehearsal and the morning paper.

## In thirty seconds

- **GO** (Space or Enter; on a touch screen tap anywhere on the title), then hold Space and let go. An episode's first show opens with a rehearsal that teaches the one shot the game is built on, and waits for you to make it: the ball comes to a flipper and a big HOLD lamp shows its key (Z or /); hold that flipper up and the ball sits in its cradle, the red cowbell pulses and a gold ring and line show the aim; let go, the ball rolls in slow motion, and when the lamp says FLIP, flip: the cow comes true and the director says "We're on the air." Miss, and the ball comes back to the flipper for another go, as often as it takes; after 45 s of play the table slows down and any flip of the caught ball rings the bell (still your flip; nobody rings it for you; S skips). The show then runs two and a half minutes on the air to the paper: the round clock lamp in the band's corner is the playing time left (gold, red in its last fifth).
- **Shoot the lit sound.** Hit the target the director calls before its clock runs out: listeners up, one more streak lamp (to ×5). A held ball flipped straight into it is a direct hit: its own bell run, double pay, two lamps.
- **Or shoot the red one.** Catch the ball on a raised flipper and flip it at a lit red target: a cow walks in, a storm soaks the table, the stranger's car becomes a horse, the siren brings fire-truck multiball. On the air a red comes true only from your own shot: a caught ball flipped into it (or straight at the director's dared red, whose wide gold ring counts for a caught ball); a stray hit or a near pass only rattles it, and nobody sets one off for you. The help is in the aim: in an episode's first show a slow ball on a raised flipper comes to rest, the cue clock waits while you hold, and the roll after you let go plays in slow motion with the FLIP lamp on its moment. The flashing siren lights the fire-truck multiball, and it takes your own shot too. Your clean aimed shot gets the slow beat, the bell run and the studio's applause, and the morning paper names what your shots set loose (YOUR SHOT: THE COW). How often a random flipper, an aiming player and a judge-like stranger see each set piece: [docs/numbers.md](docs/numbers.md).
- **The close.** Every show ends on the director's final shot ("Stand by." ... "Now.": one target, one shot), then the closing line and the morning paper with the show you played: its headline, which of the episode's nine endings you hold (the title shows them as a row of lamps) and what the next one takes, and the episode's own OpenGame leaderboard (never needed to play).
- **Then the other episode.** While the other broadcast is new this visit, Space on the paper puts it straight on the air as its own first show; A plays the same one again.
- **Keys:** flippers Z and / (or Shift, ← →, mouse buttons), plunger Space, nudge X C, pause P or Esc, mute N; on the paper Space (the other episode while it is new, else again), A (again), Esc (title); a key still held down from play does nothing there until it is let go and pressed again. Touch: tap the left or right half, hold the bottom right corner to launch.
- **With the sound off:** each call flashes its sound's icon large at the table's centre, and a lane of gold chevrons runs on the playfield from the flippers to the called target while the cue is open.

<!-- numbers: measured by tools/make-numbers.mjs (numbers.json), written here by tools/make-docs.mjs -->
- **The director calls each sound by voice** as its target lights (120 calls in 48 bot first shows), and when a wrong sound goes out the cast's pre-rendered cover is heard 583 ms (median; 650 ms at the 95th percentile, 440 wrong hits in 288 bot shows) after the hit: right after the wrong sound's designed 0.55 s pause.
- **19 ms** from each spoken word to its lit caption word (median over 2,158 words, checked against a separate ElevenLabs Scribe transcript of the same recordings), using the ElevenLabs character timestamps of each line; without them, the best guess (each word placed by its characters over the speech read off the waveform, trailing-silence threshold the best of seven, one fitted offset) is 118 ms off, and words spaced evenly over each clip 206 ms. The same timestamps move the tin figures' mouths.
- **308 recorded lines** of cast, 96 of them heard only if you set something loose (covers and alternate takes).
<!-- /numbers -->

<!-- perf: numbers.json "perf", measured by tools/perf-d.mjs (tools/perf-numbers.mjs), written here by tools/make-docs.mjs -->
Measured on an E2B cloud sandbox (erun hk-base: 4 vCPU Intel Xeon 2.6 GHz, 8 GB), headless Chromium with SwiftShader (--use-gl=angle --use-angle=swiftshader), 2 runs of each build per window size, the previous build (v2-21) and this one one after the other in the same sandbox. In play the table draws 40 pictures a second at 1366×768 (median frame 33.2 ms, 90th percentile 33.4 ms; v2-21: 32.2) and 31.1 at 1920×1080 (v2-21: 28.6). On software GL the title is a held picture: after its first seconds the table is drawn again only when a toy lands or leaves and once every 2 s, and the inserts' light show runs as lamps on the page over it, so the title keeps the browser's CPU use at 2.44 cores at 1366×768 and 3.16 at 1920×1080 with its page at 56.5 / 47.4 frames a second, where v2-21 redrew the table 17.1 / 4.7 times a second on 2.62 / 2.72 cores (page 48.3 / 46.2). During the set pieces (the cow, the storm and the fire-truck multiball, each timed for 6 s from its first frame with `tools/perf-sp.mjs`, 3 alternated runs of each build in one sandbox) the page runs at 54.5 / 31.7 / 29 frames a second at 1366×768 (v2-21: 31.2 / 32.5 / 23.4) and 24 / 23.3 / 19.1 at 1920×1080 (v2-21: 18 / 14.4 / 17.4); with all three on together, 33.5 (v2-21: 30.9). Software GL draws the table at a pixel ratio that keeps the same number of pixels at any window size and reads no pixel back from the GPU; the picture is chosen on the title and never changes during a show.
<!-- /perf -->

The full rules, the controls and both rule sheets are in [docs/rules.md](docs/rules.md); every measured number is in [docs/numbers.md](docs/numbers.md) (from [numbers.json](numbers.json), written by `tools/make-numbers.mjs`).

## History

Bumper '36 is an update of the same entry, not a second one: it replaces the release of the same OpenGame game, whose first version, *Live from Studio B* (a sound-cue game), was made in this jam from 2026-12-06. The voices, scripts and on-air sound effects were made for that version during the jam and are reused here. The pinball game was built from 2026-12-11.

## Sources, credits and licences

- **Scripts:** *Uncle Sam's Forest Rangers*, written by US Forest Service staff for NBC's National Farm and Home Hour, the broadcasts of May 29 and June 5, 1936, read from the scans on archive.org ([May 29](https://archive.org/details/CAT11087275201), [June 5](https://archive.org/details/CAT11087275202)). Works of the US government, public domain (17 U.S.C. 105). Abridged for the game; the cast's covers and ad-libs are written new.
- **Voices, spoken lines, sound effects and music:** made with ElevenLabs during this jam for *Live from Studio B* (308 lines, 32 sound-effect files, 3 music cues).
- **Fonts:** Limelight, Poiret One and Courier Prime, SIL Open Font License, via Fontsource.
- **Table art, toys and textures:** drawn in code for this game, released CC0.
- **Libraries:** three.js (MIT), OpenGame SDK.
- **Code:** MIT (see LICENSE).

Built by AI agents (Claude) run by Touko Ursin.
