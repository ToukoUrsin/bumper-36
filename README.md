# Bumper '36

**Pinball inside a live 1936 radio western: shoot the wrong sound and it comes true.** Flip the ball at the red cowbell and a tin cow walks onto the table while the cast covers live ("Was that a cow? In my kitchen?").

**Play:** https://hk-game-jam-1b.fly.dev · on OpenGame: https://opengame.io/g/6rfumu4ake · **Controls:** Z and / flip (hold one up to catch the ball), Space launches, S skips the rehearsal.

![The cow comes true: a stray ball only rattles the cowbell, one aimed flipper shot puts the cow on the air and the cast plays along](docs/cow.gif)

*The moment (real time, captured from the game in Chromium on the v2-17 build, before the words came off the live screen; the banner it shows now waits for the ball to be down): a stray ball only rattles the red cowbell and the banner says to flip the ball straight at it; the player catches the ball, flips it at the bell, and the cow walks onto the air while Jim covers: "Was that a cow? Somebody let the cow in again."*

- **Shoot the lit sound** the director calls and it goes out on the air; **catch the ball and aim it at a lit red** and that sound comes true on the table: a cow, a storm, a runaway horse, a fire-truck multiball. The cast plays along, the announcer names it at the sign-off ("...And one cow.") and the morning paper prints it.
- **Two real NBC broadcasts** of 1936, voiced line by line, each with nine endings; a show is about three minutes, and each scene opens with a card beside the table saying what happens in it.
- **The next show keeps what you set loose:** the cow walks her lane from the first ball, the rain stays on the glass, the horse waits in its stall (a visit's second show gets the cow back even if nothing came true).
- **The director's voice is the cue.** His talkback meter and the called lamp move on his words (ElevenLabs word timestamps); on an episode's **second night** his voice is the only cue for 1.5 s, and a hit before the lamp lights pays BY EAR.
- **Only aimed shots count** (a ball caught on a flipper and flipped straight onto what it hits): every star of the grade (STAND-IN, ON CUE, SHARPSHOOTER, STAR SOUND MAN) and every celebrated ending takes one. A show with none is A LUCKY BOUNCE on the paper, STAND-IN and no ending, whatever bounced onto the air (an episode's first show prints no grade: what came true and A FIRST SHOW, and there a flip on the FLIP lamp that reaches a lit red counts as aimed); SHARPSHOOTER and STAR SOUND MAN take three aimed shots and 1 in 7 caught shots on target: in 32 first shows each (`numbers.json` bots.grade), a bot that holds a flipper, lets go and flips without aiming and a bot that catches the ball and flips it at random reached SHARPSHOOTER 0 times.
- **The full rules** are in [docs/rules.md](docs/rules.md), every measured number in [docs/numbers.md](docs/numbers.md).


<!-- numbers: measured by tools/make-numbers.mjs (numbers.json), written here by tools/make-docs.mjs -->
- **The director calls each sound by voice** as its target lights (61 calls in 48 bot first shows); the called lamp flashes on his syllables, and on a second night his voice is the only cue for 1.5 s (a hit before the lamp pays BY EAR). When a wrong sound goes out, a line being said drops under it and finishes its sentence; the sound gets its beat (0.55 s, by design), then the cast covers it with a line recorded ahead, nothing generated at the hit (measured in a browser: `numbers.json` voice.coverBrowser).
- **19 ms** from each spoken word to its lit caption word (median over 2,158 words, checked against a separate ElevenLabs Scribe transcript of the same recordings), using the ElevenLabs character timestamps of each line; without them, the best guess (each word placed by its characters over the speech read off the waveform, trailing-silence threshold the best of seven, one fitted offset) is 118 ms off, and words spaced evenly over each clip 206 ms. The same timestamps move the tin figures' mouths and the talkback meter in the director's booth.
- **308 recorded lines** of cast, 96 of them heard only if you set something loose (covers and alternate takes).
<!-- /numbers -->

<!-- perf: numbers.json "perf", measured by tools/perf-d.mjs (tools/perf-numbers.mjs), written here by tools/make-docs.mjs -->
Measured on an E2B cloud sandbox (erun hk-base: 4 vCPU Intel Xeon 2.6 GHz, 8 GB), headless Chromium with SwiftShader (--use-gl=angle --use-angle=swiftshader), 2 runs of each build per window size, the previous build (v2-28) and this one one after the other in the same sandbox. In play the table draws 40.2 pictures a second at 1366×768 (median frame 16.8 ms, 90th percentile 33.4 ms; v2-28: 47.1) and 33.8 at 1920×1080 (v2-28: 36). On software GL the title is a held picture: after its first seconds the table is drawn again only when a toy lands or leaves and once every 2 s, and the inserts' light show runs as lamps on the page over it, so the title keeps the browser's CPU use at 2.5 cores at 1366×768 and 3.18 at 1920×1080 with its page at 49.4 frames a second at 1366×768 once it has settled, where v2-28 redrew the table 16 / 11.2 times a second on 2.47 / 3.15 cores (page 53.3 at 1366×768). No title frame rate is given for 1920×1080: on software GL a cold load's title runs far slower there for its first seconds than the settled figure this tool measures. During the set pieces (the cow, the storm and the fire-truck multiball, each timed for 6 s from its first frame with `tools/perf-sp.mjs`, 2 alternated runs of each build in one sandbox) the page runs at 42.7 / 39.3 / 42 frames a second at 1366×768 (v2-28: 53.9 / 35.7 / 33) and 32.1 / 24.4 / 24.3 at 1920×1080 (v2-28: 32.5 / 25.1 / 21.6); with all three on together, 52.9 (v2-28: 44.7). Software GL draws the table at a pixel ratio chosen by a 3 s probe on the title (a machine that keeps up plays sharper: 0.75 at 1366×768, was 0.70 in v2-28 and 0.51 before; wider windows keep about 1366's number of table pixels; the table's still layer is sharpened once each time it is drawn, so its print keeps its detail when the browser scales the table up) and reads no pixel back from the GPU; the picture never changes during a show, and in play the studio's own canvas leaves the page once the table and the backdrops cover it. The lens's glide from the title into play resamples the cached table instead of redrawing it (one sharpening redraw when it settles), and each moving toy is drawn apart at twice the table's pixels and laid over it box-filtered and lightly sharpened, so its edges do not stair-step.
<!-- /perf -->

**On a real GPU** (Mac mini 2014, Intel HD 5000, Chrome 150 with its GPU, headless; `numbers.json` "realGpu", this build): the game picks the mid tier (MSAA, full textures): at 1366×768 (pixel ratio 1) the title runs at 58.8, play at 59.5, the set pieces at 56.7-59.5 and the curtain call at 57.2 frames a second; at 1920×1080 (pixel ratio 0.85) title 52, play 53.5, set pieces 43.9-53.2, curtain call 37.9.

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
