# Bumper '36

**A 3D art-deco pinball table that plays a live 1936 radio western.** Shoot the sound the director calls and it goes out on the air; catch the ball and aim it at a lit red one and that wrong sound comes true on the table, and the cast has to play along. Two real NBC broadcasts from 1936, voiced line by line.

![The cow comes true: a stray ball only rattles the cowbell, one aimed flipper shot puts the cow on the air and the cast plays along](docs/cow.gif)

*The moment (real time, captured from the game in Chromium on the v2-17 build, before the words came off the live screen; the banner it shows now waits for the ball to be down): a stray ball only rattles the red cowbell and the banner says to flip the ball straight at it; the player catches the ball, flips it at the bell, and the cow walks onto the air while Jim covers: "Was that a cow? Somebody let the cow in again."*

**Nothing to read while the ball is live.** On the air, with a ball in play, the screen shows no words: the director calls each sound by voice, its target's lamp pulses and its icon lights on the backglass, the score turns on a mechanical reel and the clean run is a row of streak lamps. The cast stand beside the table as flat tin figures on a lit backbox; when a wrong sound comes true the backbox acts it out (the tin cow trots across, the horse rears, the fire truck rolls through, the storm breaks) while the lens pushes in on the toy landing on the table. Rules and scores in words wait for the ball to be down, the 20-second rehearsal and the morning paper.

## In thirty seconds

- **GO** (Space or Enter), then hold Space and let go. An episode's first show opens with a played rehearsal of 20 s at most (S skips it) and lasts three minutes from GO to the paper.
- **Shoot the lit sound.** Hit the target the director calls before its clock runs out: listeners up, one more streak lamp (to ×5). A held ball flipped straight into it is a direct hit: its own bell run, double pay, two lamps.
- **Or shoot the red one.** Catch the ball on a raised flipper and flip it at a lit red target: a cow walks in, a storm soaks the table, the stranger's car becomes a horse, the siren brings fire-truck multiball. Your own clean aimed shot gets the slow beat, the bell run and the studio's applause.
- **The close.** Every show ends on the director's final shot ("Stand by." ... "Now.": one target, one shot), then the closing line and the morning paper with the show you played.
- **Keys:** flippers Z and / (or Shift, ← →, mouse buttons), plunger Space, nudge X C, pause P or Esc, mute N. Touch: tap the left or right half, hold the bottom right corner to launch.

<!-- numbers: measured by tools/make-numbers.mjs (numbers.json), written here by tools/make-docs.mjs -->
- **308 recorded lines** of cast, 96 of them heard only if you set something loose (covers and alternate takes).
- **610 ms** (median; 712 ms at the 95th percentile) from your shot to the first sound of the cast covering it, measured on 128 wrong hits in headless Chromium with real audio decoding and Web Audio playback (`tools/cover-browser.mjs`, software GL on a 4-vCPU cloud machine). By design the wrong sound plays alone first, for 0.55 s or its length if shorter; past that pause, playback adds 56 ms (median; 116 ms at the 95th percentile), the breath at the start of the recording included. The baseline: in this entry's first version, the same kind of line generated live with ElevenLabs' fastest streaming voice took 272.8 ms on average (217 ms median, 30 lines) to its first audible sound, measured from a server (`script/dead_air_baseline.json`). That is a lower bound (no browser decode, no network hop to the player, the line already written), and a live line would add it on top of the same pause.
<!-- /numbers -->

<!-- perf: numbers.json "perf", measured by tools/perfnums.mjs, written here by tools/make-docs.mjs -->
On a 4-vCPU cloud machine with software rendering (SwiftShader) at 1366×768 the table draws at a median of 30 pictures a second in play (10 for the slowest tenth), 20 in multiball; slower machines switch to a LITE picture (fewer pixels), before play when the title already draws slowly.
<!-- /perf -->

The full rules, the controls and both rule sheets are in [docs/rules.md](docs/rules.md); every measured number is in [docs/numbers.md](docs/numbers.md) (from [numbers.json](numbers.json), written by `tools/make-numbers.mjs`).

## History

Bumper '36 is this entry rebuilt. Its first version, *Live from Studio B* (a sound-cue game), was made in this jam from 2026-12-06; the voices, scripts and on-air sound effects were made for that version during the jam and are reused here. The pinball game was built from 2026-12-11.

## Sources, credits and licences

- **Scripts:** *Uncle Sam's Forest Rangers*, written by US Forest Service staff for NBC's National Farm and Home Hour, the broadcasts of May 29 and June 5, 1936, read from the scans on archive.org ([May 29](https://archive.org/details/CAT11087275201), [June 5](https://archive.org/details/CAT11087275202)). Works of the US government, public domain (17 U.S.C. 105). Abridged for the game; the cast's covers and ad-libs are written new.
- **Voices, spoken lines, sound effects and music:** made with ElevenLabs during this jam for *Live from Studio B* (308 lines, 32 sound-effect files, 3 music cues).
- **Fonts:** Limelight, Poiret One and Courier Prime, SIL Open Font License, via Fontsource.
- **Table art, toys and textures:** drawn in code for this game, released CC0.
- **Libraries:** three.js (MIT), OpenGame SDK.
- **Code:** MIT (see LICENSE).

Built by AI agents (Claude) run by Touko Ursin.
