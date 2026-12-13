# Bumper '36: the numbers

[Back to the README](../README.md)

## The two shows

| | Episode 201: At the Pine Cone Station | Episode 202: The Lost Mine |
|---|---|---|
| Aired | May 29, 1936 ([scan](https://archive.org/details/CAT11087275201)) | June 5, 1936 ([scan](https://archive.org/details/CAT11087275202)) |
| Story | a stolen car, the old fire truck and a fight on the little bridge | a mining engineer, old Tom's secret and a runaway car |
| Steps in the script | 116 | 109 |
| Cues on the clock, every line | 28 | 17 |
| Cues on the clock, director's cut (later shows) | 10 | 7 |
| Cues on the clock, short cut (an episode's first show) | 6 | 6 |
| Balls / drains allowed on the air in a first show (short cut; later shows 6 drains) | 5 / 2 | 5 / 2 |

Both episodes use the same table; the inserts are re-labelled. Episode 201 calls 19 different sounds (cues and temptations) on a table of 15 objects, so four objects carry two related sounds each (phone and phone bell, gears and the motor revving, brakes and the motor dying, a punch and a shot). Each episode has its own endings, dare, twists, gallery and leaderboard.

## Measured

Every number here comes from `tools/make-numbers.mjs`, which builds the site, runs the tools below on a 4-core cloud machine and writes them all to [numbers.json](../numbers.json). No human players have been measured.

**Bots** (`tools/show-sim.mjs`: the real game rules and script with stubbed audio and the real clip lengths, 24 shows per bot and episode; a first show plays the short cut, a later show the director's cut). *Flailing* presses the flippers at random moments (more often while a ball is low) and never times them to the ball; *Late beginner* watches the ball but flips 70-150 ms late (sometimes 300 ms) and never aims; *Tracking* flips as the ball reaches a flipper (30-80 ms) and never cradles or aims; *Curious* plays like Tracking, but on about a third of the cues with a lit red it catches the ball and aims at the red; *Clean* catches the ball and aims at the called target with the cradle-aim table; *Chaos* does the same but aims at the lit red target whenever its story is not on the air yet.

**Do the endings mean the same in both episodes, and when does a story come true?** Celebrated headlines (clean or wild), shows where the cow, the storm or the horse came true, and shows with fire-truck multiball, out of 24 per episode (201 / 202). First show = an episode's first show (rehearsal and first-show help); later = a later show of the same visit (no rehearsal, shorter ball saves).

| Bot | Celebrated, first show | Celebrated, later show | Story shows, first | Story shows, later | Multiball shows, first |
|---|---|---|---|---|---|
| Flailing | 4 / 6 | 2 / 6 | 24 / 24 | 1 / 0 | 17 / 11 |
| Late beginner | 14 / 18 | 12 / 17 | 24 / 24 | 9 / 3 | 21 / 18 |
| Tracking | 11 / 16 | 16 / 11 | 24 / 24 | 7 / 6 | 16 / 16 |
| Curious | 18 / 16 | 20 / 18 | 24 / 24 | 21 / 22 | 22 / 16 |
| Clean | 20 / 20 | 18 / 23 | 24 / 24 | 18 / 10 | 21 / 18 |
| Chaos | 19 / 21 | 24 / 23 | 24 / 24 | 24 / 24 | 24 / 24 |

Every red on the air takes an aimed shot, except the dared red of an episode's first show: if nothing has come true 10 s into the air the director dares one red (hooves first) and lights a ring of 13 cm radius in front of it; until a story is on the air (and for the whole first ball) a flipper shot through the ring with nothing touched since the flip puts it on the air, and from 8 s the director's mark and catch hold a ball for a flip that is turned onto the red. Once a story is on the air, from the second ball every red needs a held ball flipped straight at it, and only such a shot with no help is a CLEAN SHOT. A red that came true on the air from the player's own unhelped shot inside the first 90 s on the air, of 24 first shows per episode: the *judge* bot 1 / 2, *Late beginner* 0 / 0, *Tracking* 0 / 0, *Flailing* 0 / 0 (the ring and the catch are generous to random flips too: they are the first show's help until a story lands). The director said no line more than 2 times in any 16 s. Shows with a story on the air, of 48 first shows: *Flailing* 48, *Late beginner* 48, *Tracking* 48, *Curious* 48, *Chaos* 48. In a later show he dares one only at 60 s and with a lighter aim, and *Late beginner* and *Tracking*, which never cradle, put one on the air in 12 and 13 of 48 later shows (*Curious* 43). A red that came true left its gold lit 3 s more, and the bots still put that cue on the mark 0.1-0.5 times a show (means per bot and episode). Multiball came up in 38 of 48 *Curious* shows and in 28-48 of 48 for every bot. Stray balls rattled a lit red 1-10 times a show (medians per bot and episode); the sound plays every time, but the RATTLES banner shows once in a first show and never in a later one. Later shows (no rehearsal, a 30 s ball save on every ball instead of 45 s fading to 20 s on a first show's first ball, a 12 s cue clock instead of 14 s, 6 drains per 10 cues instead of 3, 2 in the short cut) are different: *Late beginner* makes a celebrated headline in 29 of 48 there (32 of 48 in first shows), *Tracking* in 27 (27).

Random flipping stays behind aimed play in a first show. Red stories on the air (a cow, a horse or a storm set loose by a wrong sound; the rehearsal cow left out): *Flailing* put at most one on the air in 22 / 22 of 24 first shows (median 1 / 1), *Chaos*, which catches the ball and aims at every lit red, put three or more on the air in 24 / 22 (median 3 / 3). The fire-brigade multiball (the siren, a story too, but not a wrong sound) came up in 17 / 11 of *Flailing*'s first shows. With 2 drains allowed in the short cut, *Flailing* got a celebrated headline in 4 / 6 of 24 and *Clean*, which catches the ball and aims at the cues, in 20 / 20. A red put on the air with an aimed shot the table did not help is a CLEAN SHOT (+5,000 and applause), and only clean shots count toward the wild endings: *Chaos* made a median 2 / 2 a show, *Flailing* 0 / 0.

**First shows in detail** (medians per show):

| Bot | Episode | Ball life (25th-75th pct) | On the air / whole show | Listeners | Clean / wild / good / rough headline | On the mark / red taken / missed | Story shows | Multiball shows | Reds rattled | Stand-by balls | Drains on the air | Gold run at the close |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Flailing | 201 | 36.6 s (22.9-48.1) | 154 s / 175 s | 36,067 | 4 / 0 / 20 / 0 | 3 / 1 / 1 | 24/24 | 17/24 | 7 | 0 | 3 | 1 of 8 |
| Flailing | 202 | 35.6 s (25.1-43.6) | 155 s / 175 s | 32,068 | 6 / 0 / 18 / 0 | 3 / 1 / 2 | 24/24 | 11/24 | 8 | 0 | 3 | 1 of 8 |
| Late beginner | 201 | 47.6 s (32.7-71.8) | 154 s / 175 s | 50,677 | 14 / 0 / 10 / 0 | 4 / 1 / 1 | 24/24 | 21/24 | 10 | 0 | 2 | 1 of 8 |
| Late beginner | 202 | 68.2 s (30.4-90.6) | 152 s / 175 s | 83,430 | 18 / 0 / 6 / 0 | 5 / 1 / 1 | 24/24 | 18/24 | 8 | 0 | 1 | 2 of 8 |
| Tracking | 201 | 49.1 s (37.5-62) | 156 s / 175 s | 38,467 | 11 / 0 / 13 / 0 | 3 / 1 / 2 | 24/24 | 16/24 | 9 | 0 | 1 | 1 of 8 |
| Tracking | 202 | 67.6 s (52.2-79.6) | 156 s / 175 s | 71,337 | 16 / 0 / 8 / 0 | 4 / 1 / 1 | 24/24 | 16/24 | 7 | 0 | 1 | 2 of 8 |
| Curious | 201 | 61.3 s (45.5-86.7) | 156 s / 174 s | 69,100 | 17 / 1 / 6 / 0 | 4 / 2 / 1 | 24/24 | 22/24 | 6 | 0 | 1 | 1 of 8 |
| Curious | 202 | 59 s (42.1-83.5) | 156 s / 175 s | 89,170 | 11 / 5 / 8 / 0 | 4 / 2 / 1 | 24/24 | 16/24 | 7 | 0 | 1 | 2 of 8 |
| Clean | 201 | 48 s (34.3-61.7) | 150 s / 175 s | 52,427 | 20 / 0 / 4 / 0 | 4 / 1 / 1 | 24/24 | 21/24 | 2 | 0 | 1 | 2 of 8 |
| Clean | 202 | 55.2 s (50-83.8) | 153 s / 175 s | 50,875 | 20 / 0 / 4 / 0 | 4 / 1 / 1 | 24/24 | 18/24 | 4 | 0 | 1 | 2 of 8 |
| Chaos | 201 | 75 s (44-91.7) | 153 s / 175 s | 93,442 | 1 / 18 / 5 / 0 | 5 / 3 / 1 | 24/24 | 24/24 | 1 | 0 | 1 | 2 of 8 |
| Chaos | 202 | 57.1 s (53.6-67.6) | 153 s / 175 s | 94,062 | 3 / 18 / 3 / 0 | 5 / 3 / 0 | 24/24 | 24/24 | 2 | 0 | 1 | 3 of 10 |

**Later shows** (201 / 202, 24 each):

| Bot | Celebrated | Wild | Story shows | Listeners, median | Drains on the air | Stand-by balls |
|---|---|---|---|---|---|---|
| Flailing | 2 / 6 | 0 / 0 | 1 / 0 | 33,383 / 55,393 | 8 / 7 | 3 / 2 |
| Late beginner | 12 / 17 | 0 / 0 | 9 / 3 | 76,317 / 74,567 | 4 / 3 | 0 / 0 |
| Tracking | 16 / 11 | 0 / 0 | 7 / 6 | 84,248 / 72,952 | 3 / 3 | 0 / 0 |
| Curious | 20 / 18 | 9 / 4 | 21 / 22 | 112,540 / 100,708 | 4 / 3 | 0 / 0 |
| Clean | 18 / 23 | 0 / 0 | 18 / 10 | 100,080 / 98,330 | 2 / 1 | 0 / 0 |
| Chaos | 24 / 23 | 23 / 22 | 24 / 24 | 156,413 / 100,477 | 2 / 2 | 0 / 0 |

**Would a real hand find it unfair?** A *jittery human* bot (Tracking's timing give or take 0.1 s, a 250 ms look before it tries a catch, 0.75 s on the flipper before an aimed shot, a double flip about one time in seven, and a lit red tempts it on about a third of the cues) played 24 first shows of each episode and was celebrated in 13 / 13. Over its 48 shows a lit red went off within 3 s of an aimed shot at the gold cue 43 times (in 30 shows), the called target was hit within 1.5 s after its cue ran out 4 times (in 4 shows), five or more banners came within 10 s 8 times (in 8 shows), a ball was lost within 2.5 s after its ball save ran out 0 times (in 0 shows) and within 6 s of its launch 0 times (in 0 shows). A story came true in 24 / 24 of its shows; when a red it set off came true on a shot at the gold cue, the gold stayed lit 3 s more and it still put that cue on the mark 19 times. It saw the finale's gold run in 48 of 48 shows, every step of it lit in 48, with a ball in play for at least 93% of the run, and the morning paper in 48. Two different stories came true in 18 / 16 of its first shows, the first one a median 18.8 / 15.7 s after going on the air (inside the first minute in 24 / 24); it lost a median 1 / 1 balls on the air and needed 0 / 0 stand-by balls (median). The director called a cue by voice as it lit 152 times in these shows (59 in *Pine Cone Station*, 93 in *The Lost Mine*). A *weaker stranger* bot (the same, but 50 ms later on every flip, its aimed shots off by up to 0.15 s, and one ball in seven that reaches a flipper gets no flip at all for 1.2 s) was celebrated in 16 / 19 of 24 first shows, lost a median 1 / 1 balls on the air, and put two different stories on the air in 7 / 12 (the first inside the first minute in 24 / 24).

**The judges' stranger.** A *judge* bot plays the way a headless judge does: it sees the table only on frame boundaries at 22 fps, acts on what it saw 150-250 ms earlier (no anticipation), lets one catch in eight go by, holds a flipper up too long one time in eight and taps at random while the ball is low. In 24 first shows of each episode it was celebrated in 8 / 13, lost a median 2 / 2 balls on the air (75th percentile 3 / 2), and had two different stories come true on the air inside the first minute in 6 / 5 (24 / 24 counting one set loose in the rehearsal); the director called 148 cues by voice for it.

**The judges' stranger, from the screen.** `tools/judge-eye.mjs` plays an episode's first show in Chromium on software GL from screenshots alone (0.4-0.9 a second; it finds the ball by frame differences and presses a flipper 150-250 ms after a frame shows it low). In 2 first shows (round 22, one browser at a time: the page drew 19-21 frames a second on software GL and the show clock ran at 0.95 of wall time; the bot itself reads under one screenshot a second, reads the banner as a judge reads the screen and flips the side a DIRECTOR'S MARK banner names) it rang the rehearsal cowbell with its own flip 17-18 s after the press. No red came true on the air: at that screenshot rate it lost 4 balls in each show and put 2-3 of 6 cues on the mark. One paper printed A GOOD SHOW (3 of 6 answered; two drains fewer for ending 1), the other A SHAKY SHOW with one thing to do next time (hold a flipper up to catch the ball, then flip it). From the press to the paper each show took 4.8-4.9 minutes of wall time.

**The broadcast never stalls, and something comes true about once a minute.** The longest stretch on the air with no voice and no music is 3.5 s in the median show and 3.5 s at the 90th percentile, for every bot and episode: after 5.5 s of quiet the director whispers to the cast, and an unanswered cue ends after 9 s (14 s in a first show, 12 s in a later one, plus 1-3 s for the farthest targets; a hit up to 1 s after the clock shows zero still counts). Counting only voices, the longest gap is 14.8-16.5 s (90th percentile). An episode's first show (the short cut, on the station clock) is 2.5-2.6 minutes on the air and 2.9 from GO to the paper (median per bot and episode; nine shows in ten end within 174.9 s). *Curious* gets 3-4 things coming true a show (reds and multiball, median), 17-20 s apart (median gap), *Chaos* 4-5 a show, 13.2-15.4 s apart. **Is one aimed shot enough?** Of the cradle-and-flip shots the bots took at a lit red on the air, 66-70% put it on the air (223 shots by *Curious* and *Chaos*), and 93-100% of those that reached the red.

Every bot show reaches the closing line and the paper; a drain after the third stand-by ball signs a show off early, in 0 of 24 first shows per bot and episode. The rehearsal takes 18.1-21.5 s (median per bot and episode; 90th percentile 21.1-29.9 s); in it the bots rang the cowbell at a median of 9.3-12.3 s from the first press. Ball life (mean) is 36-37 s for Flailing, 53-66 s for Late beginner, 50-64 s for Tracking, 60-66 s for Curious, 52-66 s for Clean and 56-72 s for Chaos. While the cast covers a wrong sound, the ad-lib pays 2,396-7,688 listeners a show (bot means, shows with a cover). The bots get 3.7-6.3 outlane saves a show (means per bot and episode). The bots launch blind, so none of these numbers include a skill shot.

**The paper is checked against the show.** `tools/paper-check.mjs` rebuilds every number and sentence on the morning paper (the dare and twist lines included) from what the player saw during that show (events, banners, the score log and the cue log) and flags any claim the show does not back. On all 288 first shows: 0 untrue; on all 288 later shows: 0 untrue.

**The closing line** was reached in all 288 first shows and ran 24.4 to 28.3 s (10th to 90th percentile, per bot and episode); the median show had 2-4 things back on the table for the curtain call. It was at most 25% of a show's listeners (90th percentile). Ball search fired 0 times in all bot shows.

**Show length with every line** (Clean bot, 8 shows per episode): 434 s on the air for Episode 202 and 535 s for Episode 201 (medians). A missed cue runs its whole clock and a hit ends it at once, so a show runs shorter the better it is played.

**The director's show dares and twists** (later shows; a first show has neither). Bots made the dare in 8 of 48 shows (*Flailing*), 16 (*Late beginner*), 18 (*Tracking*), 17 (*Curious*), 12 (*Clean*, which never hunts orbits or lanes) and 23 (*Chaos*). By dare, made of set, all bots: KNOCK then DOOR OPEN ×4 3/16, 25 PHONE rings 3/14, four in a row 9/16, two BACK TO BACKS 11/35, FOOTSTEPS three times 16/38, 90 s without a drain 17/32, two jackpots 13/27, 150 turns 4/42, A-I-R twice 7/32, three orbits 11/36. The twist was called in 96-100% of shows (per bot and episode; a show already on its stand-by balls by then gets none) and paid on average: Gold Strike 3,071, Sponsor's Minute 4,154, Studio Audience 6,787, Cave-In 5,567 (1.9 of 3 targets found), Double Time 4,000, The Chase 7,186 (2.3 of 3 found), Fire Watch 3,033 listeners. Fire Watch came up in 30 of the 144 Episode 201 shows.

**Fun audit** (the same 288 shows, first 180 s of each). A second counts as dead when nothing happens in it: no hit, no rollover or spinner, no lit cue and no line playing. The median show has 12-18 dead seconds in 180, its longest dead stretch is 7-9 s (median; 90th percentile at most 28 s), and stretches of 4 s or more come 1-1.3 times a show. Counting lines as nothing, *Tracking* has 34-41 quiet seconds of 180 and *Late beginner* 32-37. **Named combos** per later show for *Tracking* and *Late beginner*: Quick Draw 1.1-1.5, Back to Back 0.4-1.6, Round Trip 0.1 (means). **FOOTSTEPS** pays 1.1-1.8 times a show (all bots, means) and relights an outlane SAVE 0-0.3 times; the WIND MACHINE turns 56-101 times a show (medians) and starts 21-40 sounds a show, at most 3 in any one second (90th percentile).

## How the show is made

The cast is 308 recorded lines (ElevenLabs voices; the game plays the files and makes no calls to ElevenLabs). 96 of them are only heard if you set something loose: 71 covers for a wrong sound and 25 alternate takes for a scene with the cow, horse or storm on. Measured by `tools/voice-proof.mjs` (Chromium decodes every line) and `tools/show-sim.mjs`:

- **How fast the cast covers, in a browser:** **610 ms** (median; 712 ms at the 95th percentile) from your shot to the first sound of the cast covering it, measured on 128 wrong hits in headless Chromium with real audio decoding and Web Audio playback (`tools/cover-browser.mjs`, software GL on a 4-vCPU cloud machine). By design the wrong sound plays alone first, for 0.55 s or its length if shorter; past that pause, playback adds 56 ms (median; 116 ms at the 95th percentile), the breath at the start of the recording included. The baseline: in this entry's first version, the same kind of line generated live with ElevenLabs' fastest streaming voice took 272.8 ms on average (217 ms median, 30 lines) to its first audible sound, measured from a server (`script/dead_air_baseline.json`). That is a lower bound (no browser decode, no network hop to the player, the line already written), and a live line would add it on top of the same pause.
- **The same in simulated shows** (stubbed audio playing the game's own audio schedule, with each cover line's first audible sample decoded in Chromium): from the shot that puts a red on the air to the first audible sample of the cover line, on the audio clock: 583 ms median, 650 ms at the 95th percentile (779 covers in 288 simulated bot shows). The wrong sound effect itself has the first 550 ms. The cover lines for the lit red target are decoded while the cue is lit, and a wrong sound during a line stops the line.
- **How close the caption highlight is to the voice:** the lit word follows the ElevenLabs character timestamps of each recording. Checked against an independent ElevenLabs Scribe transcript of the same files (199 lines, 2,158 words where both agree on every word): 19 ms median error, 60 ms at the 95th percentile. Spread evenly over each clip it would be 206 ms median and 1,044 ms at the 95th percentile. Played from the first sample instead, the highlight would run 120 ms early (median); lines start 30 ms before the first word.
- **Waveform check:** the first timestamped word sits 29 ms (median) from the first audible sample of the file.
- **Table sounds** are made in code (no recordings, no voice service): each hit is a few milliseconds of bright noise for the strike, a sine that drops fast in pitch through a soft saturator for the weight, and a filtered rattle or ring; `tools/sfx-mix.mjs` renders each through the game's own mixer in Chromium and measures it. The table ducks 12 dB under a line so the cast stays on top.
- **How the recordings were made:** the generation scripts are in `tools/elevenlabs/` and are never run by the game: `voices.py` (designs the cast's voices from `voice_specs.json` and saves their IDs), `gen_lines.py` (every script line with character timestamps, voice IDs in `script/voices.json`), `gen_sfx.py` (sound effects from `sfx_prompts.json`), `stt.py` (the Scribe transcripts used for the highlight check) and `audio_qa.py`. They read the key from the `ELEVENLABS_API_KEY` environment variable; no key is in the repo.

The credits carry the same numbers as a short card.

**Loading** (`tools/load-test.mjs`, Chromium, cold cache, network throttled with CDP to 10 Mbit/s and 40 ms): play-ready (first frames drawn, title live) in 3.2 s and 1.5 s in two runs; the page `load` event at 0.6-0.64 s; 443 kB fetched before play-ready. Audio streams in the background in show order (6.5 MB in the first 45 s) and never blocks anything: a line not loaded within 0.7 s plays as caption only. In the first 45 s of a show some lines were late, and the first line started 112-3,575 ms after Space.

**Build:** 1,192 kB of JavaScript (359 kB gzipped), 11.8 MB of audio, 13.2 MB in all.

**Physics** (`tools/sim-test.mjs`, `tools/stuck-scan.mjs`): the table steps at 960 Hz. 10,000 random shots at up to 6 m/s, half of them with the up-post raised: 0 tunnels. The cradle-aim table reaches all 20 scoring objects it aims for on purpose. 3,159 balls dropped at rest on a 1 cm grid over the playfield: 0 stuck spots with the post down, 0 with it up. 1,981 more dropped on a 4 mm grid around the flippers with nobody flipping for 8 s: 0 came to rest on the flipper tips or between them with the post down, 0 with it up (1,972 drops; the post kicked 1,088 resting balls back into play), so ball search never has to step in.

**Browser checks** (on `npm run build:test`; the public build has no test hooks). `tools/check.mjs` plays both episodes in Chromium, switches shows, reloads mid-show and resumes: no page or console errors. `tools/paper-flow.mjs` ends shows and checks that the paper never traps the player, that a flop unlocks A Rough Night and that a second show skips the rehearsal. `tools/newcomer.mjs` plays the first 90 s of each episode like a newcomer at 1280×720 and 1920×1080 and screenshots every second. `tools/flow-check.mjs` starts with Space and with the GO button, checks the backglass, lets the rehearsal cowbell pass, checks that the paper ignores input for 2 s and that Space never restarts, that **AGAIN** goes straight to air, that a stray hit only rattles a red (and blinks its arrow) while an aimed shot puts it on the air, that the paper prints the dare and twist, drains, reloads and resumes, and cradles a ball to check the shot guide. `tools/resume-check.mjs` plays 60 s, reloads, presses R and reads the page: the show comes back as the show it was (a first show gets no later-show dare) with no demo text left on it.

## Build

```
npm install
npm run build        # type check, then the site in site/ (no test hooks)
npm run build:test   # the same site with the test hooks (window.__b36 and friends) that the browser tools drive
npm run test:sim     # physics: tunnels and the cradle-aim table
node tools/show-sim.mjs 24 all 2    # bot shows (flail, dumb, track, aim, chaos) on Episode 202
node tools/stuck-scan.mjs post      # resting-ball scan with the up-post raised
node tools/make-cut.mjs             # checks and writes the director's cut into the episode files
node tools/make-numbers.mjs         # every number on this page, into numbers.json (needs playwright)
node tools/cow-gif.mjs              # docs/cow.gif from the test build (needs playwright and ffmpeg-static)
node tools/make-docs.mjs            # this page and the two numbers in the README, from numbers.json
```

Vite, TypeScript and three.js. The pinball physics is a custom 2D simulation in the table plane (swept collisions, capsule flippers at 50 rad/s), seeded so tests repeat. The game makes no network calls while it runs except the optional OpenGame leaderboard.

