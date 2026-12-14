# Bumper '36: the numbers

[Back to the README](../README.md) · [Rules](rules.md)

**The voice:** the director calls each sound by voice as its target lights (130 calls in 48 bot first shows); when a wrong sound goes out, the cast's pre-rendered cover is heard 567 ms (median; 633 ms at the 95th percentile, 773 wrong hits in 288 bot shows) after the hit, the wrong sound's designed 0.55 s pause included. **The words:** each lit caption word is 19 ms from the spoken word (median over 2,158 words, checked against an ElevenLabs Scribe transcript of the same files), against 118 ms for the best guess without timestamps (words placed by character over the speech read off the waveform, its trailing-silence threshold the best of seven, one fitted offset) and 206 ms if the words were spaced evenly over each clip (details below).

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
| Flailing | 9 / 16 | 2 / 3 | 24 / 24 | 0 / 0 | 1 / 1 |
| Late beginner | 15 / 18 | 12 / 16 | 24 / 24 | 0 / 0 | 0 / 0 |
| Tracking | 14 / 13 | 16 / 14 | 24 / 24 | 0 / 0 | 0 / 0 |
| Curious | 9 / 15 | 16 / 18 | 24 / 24 | 23 / 19 | 0 / 1 |
| Clean | 15 / 18 | 19 / 24 | 23 / 23 | 6 / 6 | 21 / 22 |
| Chaos | 9 / 17 | 23 / 21 | 24 / 24 | 24 / 23 | 23 / 22 |

Every red on the air takes the player's own shot (round G): a held ball flipped straight at it; the dared red of an episode's first show (10 s into the air, thunder first (the next red after 30 s with none met), then 8 s after each story) also takes a direct flip of a caught ball, and a caught-and-aimed ball through the ring of 13 cm radius lit in front of it. Round H: in an episode's first show, while the dared red (or the lit SIREN) waits, the rehearsal's catch-and-flip stays on: a ball coming down over the flippers slows under the HOLD lamp, a raised flipper parks it, held 0.45 s and let go it rolls in slow motion under the FLIP lamp, and a flip then is carried to the red (the player still holds, lets go and flips; nothing is flipped for anyone who does not); one near miss on the dared red counts once a first show. Nothing else is turned or flipped for the player on the air, and only a held ball flipped straight in with no help is a CLEAN SHOT. A red that came true on the air from the player's own unhelped shot inside the first 90 s on the air, of 24 first shows per episode: the *judge* bot 10 / 10, *Late beginner* 0 / 0, *Tracking* 0 / 0, *Flailing* 0 / 0. The director said no line more than 2 times in any 16 s. Shows with a story on the air, of 48 first shows: *Flailing* 48, *Late beginner* 48, *Tracking* 48, *Curious* 48, *Chaos* 48. In a later show he dares one only at 60 s and with a lighter aim, and *Late beginner* and *Tracking*, which never cradle, put one on the air in 0 and 0 of 48 later shows (*Curious* 42). A red that came true left its gold lit 3 s more, and the bots still put that cue on the mark 0.1-0.5 times a show (means per bot and episode). Multiball came up in 1 of 48 *Curious* shows and in 0-45 of 48 for every bot. Stray balls rattled a lit red 2-10 times a show (medians per bot and episode); the sound plays every time, but the RATTLES banner is sent once in a first show and never in a later one (since round C it stays off the screen while the ball is live). Later shows (no rehearsal, a 30 s ball save on every ball instead of 45 s fading to 20 s on a first show's first ball, a 12 s cue clock instead of 14 s, 6 drains per 10 cues instead of 3, 2 in the short cut) are different: *Late beginner* makes a celebrated headline in 28 of 48 there (33 of 48 in first shows), *Tracking* in 30 (27).

Random flipping stays behind aimed play in a first show. Red stories on the air (a cow, a horse or a storm set loose by a wrong sound; the rehearsal cow left out): *Flailing* put at most one on the air in 21 / 16 of 24 first shows (median 1 / 1), *Chaos*, which catches the ball and aims at every lit red, put three or more on the air in 20 / 15 (median 3 / 3). The fire-brigade multiball (the siren, a story too, but not a wrong sound) came up in 1 / 1 of *Flailing*'s first shows. With 2 drains allowed in the short cut, *Flailing* got a celebrated headline in 9 / 16 of 24 and *Clean*, which catches the ball and aims at the cues, in 15 / 18. A red put on the air with an aimed shot the table did not help is a CLEAN SHOT (+5,000 and applause), and only clean shots count toward the wild endings: *Chaos* made a median 1 / 0 a show, *Flailing* 0 / 0.

**First shows in detail** (medians per show):

| Bot | Episode | Ball life (25th-75th pct) | On the air / whole show | Listeners | Clean / wild / good / rough headline | On the mark / red taken / missed | Story shows | Multiball shows | Reds rattled | Stand-by balls | Drains on the air | Gold run at the close |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Flailing | 201 | 42 s (28.5-57.5) | 151 s / 166 s | 25,033 | 9 / 0 / 15 / 0 | 2 / 1 / 2 | 24/24 | 1/24 | 9 | 0 | 2 | 1 of 7 |
| Flailing | 202 | 53.2 s (40.2-86.4) | 148 s / 164 s | 27,073 | 16 / 0 / 8 / 0 | 2 / 1 / 1 | 24/24 | 1/24 | 7 | 0 | 1 | 1 of 7 |
| Late beginner | 201 | 51.7 s (36.4-80.9) | 151 s / 168 s | 31,127 | 15 / 0 / 9 / 0 | 3 / 1 / 1 | 24/24 | 0/24 | 10 | 0 | 1 | 1 of 7 |
| Late beginner | 202 | 58.4 s (42.8-81.7) | 148 s / 165 s | 31,900 | 18 / 0 / 6 / 0 | 2 / 1 / 1 | 24/24 | 0/24 | 9 | 0 | 1 | 1 of 7 |
| Tracking | 201 | 65.6 s (41.3-81.5) | 151 s / 166 s | 32,313 | 14 / 0 / 10 / 0 | 3 / 1 / 1 | 24/24 | 0/24 | 9 | 0 | 1 | 1 of 7 |
| Tracking | 202 | 44.6 s (30.5-85.4) | 148 s / 162 s | 31,950 | 13 / 0 / 11 / 0 | 3 / 1 / 1 | 24/24 | 0/24 | 8 | 0 | 1 | 1 of 7 |
| Curious | 201 | 53.1 s (27.8-83.8) | 148 s / 164 s | 38,903 | 9 / 0 / 15 / 0 | 2 / 2 / 1 | 24/24 | 0/24 | 8 | 0 | 1 | 1 of 7 |
| Curious | 202 | 78 s (67.3-93.9) | 148 s / 162 s | 35,367 | 15 / 0 / 9 / 0 | 2 / 1 / 1 | 24/24 | 1/24 | 7 | 0 | 0 | 1 of 7 |
| Clean | 201 | 82.6 s (42.6-103.4) | 149 s / 164 s | 59,475 | 15 / 0 / 9 / 0 | 3 / 3 / 0 | 23/24 | 21/24 | 2 | 0 | 1 | 3 of 8 |
| Clean | 202 | 95.7 s (61.3-100.5) | 147 s / 164 s | 66,937 | 17 / 1 / 6 / 0 | 4 / 2 / 0 | 23/24 | 22/24 | 3 | 0 | 0 | 2 of 8 |
| Chaos | 201 | 69 s (50.3-85.2) | 145 s / 162 s | 58,410 | 9 / 0 / 15 / 0 | 3 / 3 / 1 | 24/24 | 23/24 | 2 | 0 | 1 | 2 of 8 |
| Chaos | 202 | 74.8 s (49.1-98.6) | 146 s / 163 s | 62,537 | 17 / 0 / 7 / 0 | 3 / 3 / 0 | 24/24 | 22/24 | 2 | 0 | 1 | 2 of 10 |

**Later shows** (201 / 202, 24 each):

| Bot | Celebrated | Wild | Story shows | Listeners, median | Drains on the air | Stand-by balls |
|---|---|---|---|---|---|---|
| Flailing | 2 / 3 | 0 / 0 | 0 / 0 | 26,490 / 55,393 | 8 / 7 | 3 / 2 |
| Late beginner | 12 / 16 | 0 / 0 | 0 / 0 | 77,073 / 76,550 | 4 / 4 | 0 / 0 |
| Tracking | 16 / 14 | 0 / 0 | 0 / 0 | 91,593 / 67,347 | 3 / 3 | 0 / 0 |
| Curious | 16 / 18 | 8 / 5 | 23 / 19 | 114,583 / 132,357 | 4 / 3 | 0 / 0 |
| Clean | 19 / 24 | 0 / 0 | 6 / 6 | 111,700 / 127,153 | 2 / 2 | 0 / 0 |
| Chaos | 23 / 21 | 23 / 19 | 24 / 23 | 201,727 / 108,580 | 2 / 2 | 0 / 0 |

**Would a real hand find it unfair?** A *jittery human* bot (Tracking's timing give or take 0.1 s, a 250 ms look before it tries a catch, 0.75 s on the flipper before an aimed shot, a double flip about one time in seven, and a lit red tempts it on about a third of the cues) played 24 first shows of each episode and was celebrated in 11 / 13. Over its 48 shows a lit red went off within 3 s of an aimed shot at the gold cue 61 times (in 39 shows), the called target was hit within 1.5 s after its cue ran out 2 times (in 2 shows), five or more banners came within 10 s 3 times (in 3 shows), a ball was lost within 2.5 s after its ball save ran out 0 times (in 0 shows) and within 6 s of its launch 0 times (in 0 shows). A story came true in 24 / 24 of its shows; when a red it set off came true on a shot at the gold cue, the gold stayed lit 3 s more and it still put that cue on the mark 21 times. It saw the finale's gold run in 48 of 48 shows, every step of it lit in 48, with a ball in play for at least 91% of the run, and the morning paper in 48. Two different stories came true in 23 / 22 of its first shows, the first one a median 20.6 / 16.7 s after going on the air (inside the first minute in 24 / 24); it lost a median 1 / 1 balls on the air and needed 0 / 0 stand-by balls (median). The director called a cue by voice as it lit 130 times in these shows (51 in *Pine Cone Station*, 79 in *The Lost Mine*). A *weaker stranger* bot (the same, but 50 ms later on every flip, its aimed shots off by up to 0.15 s, and one ball in seven that reaches a flipper gets no flip at all for 1.2 s) was celebrated in 12 / 15 of 24 first shows, lost a median 1 / 1 balls on the air, and put two different stories on the air in 8 / 5 (the first inside the first minute in 22 / 24).

**The judges' stranger.** A *judge* bot plays the way a headless judge does: it sees the table only on frame boundaries at 22 fps, acts on what it saw 150-250 ms earlier (no anticipation), lets one catch in eight go by, holds a flipper up too long one time in eight and taps at random while the ball is low. In 24 first shows of each episode it was celebrated in 14 / 13, lost a median 1 / 1 balls on the air (75th percentile 1 / 1), and had two different stories come true on the air inside the first minute in 10 / 9 (21 / 23 counting one set loose in the rehearsal); the director called 134 cues by voice for it.

**The judges' stranger, from the screen.** `tools/judge-eye.mjs` plays an episode's first show in Chromium on software GL from screenshots alone (0.4-0.9 a second; it finds the ball by frame differences and presses a flipper 150-250 ms after a frame shows it low). In 2 first shows (round 22, one browser at a time: the page drew 19-21 frames a second on software GL and the show clock ran at 0.95 of wall time; the bot itself reads under one screenshot a second, reads the banner as a judge reads the screen and flips the side a DIRECTOR'S MARK banner names) it rang the rehearsal cowbell with its own flip 17-18 s after the press. No red came true on the air: at that screenshot rate it lost 4 balls in each show and put 2-3 of 6 cues on the mark. One paper printed A GOOD SHOW (3 of 6 answered; two drains fewer for ending 1), the other A SHAKY SHOW with one thing to do next time (hold a flipper up to catch the ball, then flip it). From the press to the paper each show took 4.8-4.9 minutes of wall time.

**The broadcast never stalls, and something comes true about once a minute.** The longest stretch on the air with no voice and no music is 3.5 s in the median show and 3.5 s at the 90th percentile, for every bot and episode: after 5.5 s of quiet the director whispers to the cast, and an unanswered cue ends after 9 s (14 s in a first show, 12 s in a later one, plus 1-3 s for the farthest targets; a hit up to 1 s after the clock shows zero still counts). Counting only voices, the longest gap is 16.5-30.9 s (90th percentile). An episode's first show (the short cut, on the station clock) is 2.4-2.5 minutes on the air and 2.7-2.8 from GO to the paper (median per bot and episode; nine shows in ten end within 172.4 s). *Curious* gets 1-2 things coming true a show (reds and multiball, median), 20-24 s apart (median gap), *Chaos* 4 a show, 16.5-17.6 s apart. **Is one aimed shot enough?** Of the cradle-and-flip shots the bots took at a lit red on the air, 45-72% put it on the air (232 shots by *Curious* and *Chaos*), and 96-100% of those that reached the red.

Every bot show reaches the closing line and the paper; a drain after the third stand-by ball signs a show off early, in 0 of 24 first shows per bot and episode. The rehearsal takes 13.6-17 s (median per bot and episode; 90th percentile 17.1-18.9 s); in it the bots rang the cowbell at a median of 10.3-13.1 s from the first press. Ball life (mean) is 46-62 s for Flailing, 60-62 s for Late beginner, 56-63 s for Tracking, 57-75 s for Curious, 71-78 s for Clean and 68-74 s for Chaos. While the cast covers a wrong sound, the ad-lib pays 2,760-6,385 listeners a show (bot means, shows with a cover). The bots get 3.2-5 outlane saves a show (means per bot and episode). The bots launch blind, so none of these numbers include a skill shot.

**The paper is checked against the show.** `tools/paper-check.mjs` rebuilds every number and sentence on the morning paper (the dare and twist lines included) from what the player saw during that show (events, banners, the score log and the cue log) and flags any claim the show does not back. On all 288 first shows: 0 untrue; on all 288 later shows: 0 untrue.

**The closing line** was reached in all 288 first shows and ran 24.9 to 37.9 s (10th to 90th percentile, per bot and episode); the median show had 1-4 things back on the table for the curtain call. It was at most 25% of a show's listeners (90th percentile). Ball search fired 0 times in all bot shows.

**Show length with every line** (Clean bot, 8 shows per episode): 784 s on the air for Episode 202 and 1115 s for Episode 201 (medians). A missed cue runs its whole clock and a hit ends it at once, so a show runs shorter the better it is played.

**The director's show dares and twists** (later shows; a first show has neither). Bots made the dare in 8 of 48 shows (*Flailing*), 16 (*Late beginner*), 17 (*Tracking*), 22 (*Curious*), 13 (*Clean*, which never hunts orbits or lanes) and 13 (*Chaos*). By dare, made of set, all bots: KNOCK then DOOR OPEN ×4 3/16, 25 PHONE rings 4/14, four in a row 13/16, two BACK TO BACKS 3/35, FOOTSTEPS three times 17/38, 90 s without a drain 14/32, two jackpots 10/27, 150 turns 1/40, A-I-R twice 14/34, three orbits 10/36. The twist was called in 96-100% of shows (per bot and episode; a show already on its stand-by balls by then gets none) and paid on average: Gold Strike 3,233, Sponsor's Minute 5,000, Studio Audience 6,236, Cave-In 5,500 (2 of 3 targets found), Double Time 4,862, The Chase 6,456 (2.1 of 3 found), Fire Watch 3,109 listeners. Fire Watch came up in 23 of the 144 Episode 201 shows.

**Fun audit** (the same 288 shows, first 180 s of each). A second counts as dead when nothing happens in it: no hit, no rollover or spinner, no lit cue and no line playing. The median show has 22-28 dead seconds in 180, its longest dead stretch is 15-21 s (median; 90th percentile at most 26 s), and stretches of 4 s or more come 1-1.3 times a show. Counting lines as nothing, *Tracking* has 49-51 quiet seconds of 180 and *Late beginner* 45-51. **Named combos** per later show for *Tracking* and *Late beginner*: Quick Draw 1-1.3, Back to Back 0.3-1.3, Round Trip 0-0.3 (means). **FOOTSTEPS** pays 1-1.5 times a show (all bots, means) and relights an outlane SAVE 0-0.4 times; the WIND MACHINE turns 51-82 times a show (medians) and starts 21-30 sounds a show, at most 3 in any one second (90th percentile).

## How the show is made

The cast is 308 recorded lines (ElevenLabs voices; the game plays the files and makes no calls to ElevenLabs). 96 of them are only heard if you set something loose: 71 covers for a wrong sound and 25 alternate takes for a scene with the cow, horse or storm on. Measured by `tools/voice-proof.mjs` (Chromium decodes every line) and `tools/show-sim.mjs`:

- **How fast the cast covers, in a browser:** **610 ms** (median; 712 ms at the 95th percentile) from your shot to the first sound of the cast covering it, measured on 128 wrong hits in headless Chromium with real audio decoding and Web Audio playback (`tools/cover-browser.mjs`, software GL on a 4-vCPU cloud machine). By design the wrong sound plays alone first, for 0.55 s or its length if shorter; past that pause, playback adds 56 ms (median; 116 ms at the 95th percentile), the breath at the start of the recording included. The baseline: in this entry's first version, the same kind of line generated live with ElevenLabs' fastest streaming voice took 272.8 ms on average (217 ms median, 30 lines) to its first audible sound, measured from a server (`script/dead_air_baseline.json`). That is a lower bound (no browser decode, no network hop to the player, the line already written), and a live line would add it on top of the same pause.
- **The same in simulated shows** (stubbed audio playing the game's own audio schedule, with each cover line's first audible sample decoded in Chromium): from the shot that puts a red on the air to the first audible sample of the cover line, on the audio clock: 567 ms median, 633 ms at the 95th percentile (773 covers in 288 simulated bot shows). The wrong sound effect itself has the first 550 ms. The cover lines for the lit red target are decoded while the cue is lit, and a wrong sound during a line stops the line.
- **How close the caption highlight is to the voice:** the lit word follows the ElevenLabs character timestamps of each recording. Checked against an independent ElevenLabs Scribe transcript of the same files (199 lines, 2,158 words where both agree on every word): 19 ms median error, 60 ms at the 95th percentile. Spread evenly over each clip it would be 206 ms median and 1,044 ms at the 95th percentile. Played from the first sample instead, the highlight would run 120 ms early (median); lines start 30 ms before the first word.
- **Waveform check:** the first timestamped word sits 29 ms (median) from the first audible sample of the file.
- **Table sounds** are made in code (no recordings, no voice service): each hit is a few milliseconds of bright noise for the strike, a sine that drops fast in pitch through a soft saturator for the weight, and a filtered rattle or ring; `tools/sfx-mix.mjs` renders each through the game's own mixer in Chromium and measures it. The table ducks 12 dB under a line so the cast stays on top.
- **How the recordings were made:** the generation scripts are in `tools/elevenlabs/` and are never run by the game: `voices.py` (designs the cast's voices from `voice_specs.json` and saves their IDs), `gen_lines.py` (every script line with character timestamps, voice IDs in `script/voices.json`), `gen_sfx.py` (sound effects from `sfx_prompts.json`), `stt.py` (the Scribe transcripts used for the highlight check) and `audio_qa.py`. They read the key from the `ELEVENLABS_API_KEY` environment variable; no key is in the repo.

The credits carry the same numbers as a short card.

**Loading** (`tools/load-test.mjs`, Chromium, cold cache, network throttled with CDP to 10 Mbit/s and 40 ms): play-ready (first frames drawn, title live) in 4.4 s and 2.6 s in two runs; the page `load` event at 0.64-1.02 s; 478 kB fetched before play-ready. Audio streams in the background in show order (6.5 MB in the first 45 s) and never blocks anything: a line not loaded within 0.7 s plays as caption only. In the first 45 s of a show no line was late, and the first line started 93-159 ms after Space.

**Build:** 1,290 kB of JavaScript (391 kB gzipped), 11.8 MB of audio, 13.5 MB in all.

**Physics** (`tools/sim-test.mjs`, `tools/stuck-scan.mjs`): the table steps at 960 Hz. 10,000 random shots at up to 6 m/s, half of them with the up-post raised: 0 tunnels. The cradle-aim table reaches all 20 scoring objects it aims for on purpose. 3,159 balls dropped at rest on a 1 cm grid over the playfield: 0 stuck spots with the post down, 0 with it up. 1,981 more dropped on a 4 mm grid around the flippers with nobody flipping for 8 s: 0 came to rest on the flipper tips or between them with the post down, 0 with it up (1,972 drops; the post kicked 1,088 resting balls back into play), so ball search never has to step in.

**Browser checks** (on `npm run build:test`; the public build has no test hooks). `tools/check.mjs` plays both episodes in Chromium, switches shows, reloads mid-show and resumes: no page or console errors. `tools/paper-flow.mjs` ends shows and checks that the paper never traps the player, that a flop unlocks A Rough Night and that a second show skips the rehearsal. `tools/newcomer.mjs` plays the first 90 s of each episode like a newcomer at 1280×720 and 1920×1080 and screenshots every second. `tools/flow-check.mjs` starts with Space and with the GO button, checks the backglass, checks that the rehearsal waits for the player's shot (no director's ring, the ball parked, the HOLD lamp up) and that S skips it, checks that the paper ignores input for 2 s, that a key held down from play never acts on it and that Space never restarts, that **AGAIN** goes straight to air, that a stray hit only rattles a red (and blinks its arrow) while an aimed shot puts it on the air, that the paper prints the dare and twist, drains, reloads and resumes, and cradles a ball to check the shot guide. `tools/resume-check.mjs` plays 60 s, reloads, presses R and reads the page: the show comes back as the show it was (a first show gets no later-show dare) with no demo text left on it.

## The first story on the air

On the air a red comes true only from the player's own shot (round G: no forgiving first minute). In the director's-cut bot runs a story was on the air within 60 s of GO in 11 of 24 / 16 of 24 first shows of the flailing bot (median 62 / 46.7 s from GO) and 21 of 24 / 22 of 24 of the aiming bot (median 30.2 / 29.2 s).

## The rehearsal shot and the first show's set pieces

An episode's first show opens with a rehearsal that waits for one caught-and-aimed shot at the red cowbell (Episode 202: the red hooves; the ball is brought to a flipper, HOLD with its key, LET GO, then FLIP: the FLIP lamp lights 50 ms after letting go and stays lit while the ball is on the flipper, and a flip then is carried to the bell; after 45 s the table slows and any press on the caught ball rings it; after two failed tries an S SKIP lamp lights; nobody rings it for you). Landed by the bot's own flip, 24 first shows a bot and episode (Pine Cone Station / The Lost Mine): the *judge* bot 24 of 24 / 24 of 24 (median 12.7 / 13.8 s from GO), *Flailing* 24 of 24 / 24 of 24 (11.1 / 11.5 s), *Clean* 24 of 24 / 24 of 24 (10.4 / 10.7 s); GO to ON THE AIR took a median 16.2 / 17.8 s for the judge bot and 14.5 / 15.2 s for *Flailing*. On the air a red comes true only from the player's own shot (a caught ball flipped into it, or straight at the director's dared red), and the fire-truck multiball takes the player's own siren shot. Set pieces (cow, storm, horse, fire-truck multiball) a first show: *Flailing* 1.17 / 1.42 (none in 0 of 24 / 0 of 24), the *judge* bot 2.04 / 1.96 (none in 0 of 24 / 0 of 24), *Clean* 3.33 / 3.04, *Chaos* 3.79 / 3.42. The judge bot plays like a stranger at 22 frames a second, follows the HOLD lamp in the rehearsal and on half the balls it lights for on the air; *Clean* catches and aims, and goes for the dared red on 60% of its catches. The *lamp follower* does exactly what the HOLD and FLIP lamps say, 200 ms after they say it (with no lamp lit it plays like the judge bot): set pieces a first show 2.96 / 2.96 (none in 0 of 24 / 0 of 24), flips carried to the red by the air assist 0.88 / 0.96 a show. A story that came true brought its own recorded line forward (Jim, is that a cow in your kitchen?) in 24 of 24 / 24 of 24 lamp-follower shows, and the sign-off named it (...And one cow.) in 24 of 24 / 24 of 24 (of 24 / 24 with a story). The player's own aimed shot (a held ball flipped onto a lit red with no help, a CLEAN SHOT) put a red on the air inside the first 60 s on the air in 9 of 24 / 5 of 24 first shows of *Clean*, 16 of 24 / 10 of 24 of *Chaos* and 8 of 24 / 9 of 24 of the judge bot. The rehearsal shot alone (12 rehearsals a bot and episode, tools/reh-sum.mjs): a bot that flips 0, 200 or 350 ms after the FLIP lamp lights rang the bell on its first try in 12 of 12 / 12 of 12, 12 of 12 / 12 of 12 and 12 of 12 / 12 of 12 (median 3.3 / 3.4 s from the shot's start); a bot that always gets it wrong (taps, or flips after the lamp has gone out) saw the S SKIP lamp in 12 of 12 / 12 of 12 (median 5.7 / 5.9 s in), the slow-motion help in 0 of 12 / 0 of 12 (at n/a / n/a s) and rang the bell itself in 2 of 12 / 1 of 12 (median n/a / n/a s after the help came on). At the sign-off every story the show put on the air comes back on the table at once (the cow, the horse, the storm, the fire truck with its multiball); first shows with two or more back for that bow: lamp follower 24 of 24 / 24 of 24, *Clean* 21 of 24 / 22 of 24, the judge bot 16 of 24 / 18 of 24, *Flailing* 4 of 24 / 9 of 24. The HOLD / LET GO / FLIP lamp (tools/lamp-flicker.mjs over every bot run of this build): 10888 lamp changes, 0 blinks (back to what it showed under 0.5 s before), 0 flipper swaps, at most 5 changes in any second; the raw lamp under it (what v2-23 showed) in the same runs: 16348 changes, 1374 blinks, 1204 swaps, up to 16 a second. The second night (16 shows a bot and episode): set pieces a show, lamp follower 1 / 0.75, judge bot 1 / 0.75, *Flailing* 0.81 / 0.81, aiming bot 1.56 / 1.06; nights won (an ending reached), aiming bot 16 / 14 of 16, judge bot 2 / 3 of 16.

## Frame rate on software GL

`tools/perf-d.mjs` runs the test build on an E2B cloud sandbox (erun hk-base: 4 vCPU Intel Xeon 2.6 GHz, 8 GB), headless Chromium with SwiftShader (--use-gl=angle --use-angle=swiftshader), the previous build (v2-26) and this one one after the other in the same sandbox (2 runs of each per window size; means over the runs, each run in numbers.json). In play and the closing a frame is a new picture of the table. On the title the numbers to read are the page's frame rate and the CPU the browser uses: this build holds the title's table as a still picture (a new one only when a toy lands or leaves, 1.8 s of pictures, and once every 2 s) and plays the inserts' light show as page lamps over it (opacity animations the browser runs without a table picture; builds before v2-21 drew the title's table on every frame). Why software GL is slow (`tools/trace-d.mjs`, `tools/var-e.mjs`): SwiftShader runs 16 rasteriser threads, which use the whole 4-vCPU quota, and a picture costs about the same whatever it holds.

| | v2-26 1366×768 | this build 1366×768 | v2-26 1920×1080 | this build 1920×1080 |
|---|---|---|---|---|
| title | 57 page frames a second, 2.29 CPU cores busy (the table redrawn 20.9 times a second) | 56.7 page frames a second, 2.09 CPU cores busy (the table redrawn 13.5 times a second) | 51.1 page frames a second, 2.49 CPU cores busy (the table redrawn 8.2 times a second) | 49 page frames a second, 2.75 CPU cores busy (the table redrawn 11 times a second) |
| play | 40 fps (median frame 16.7 ms, 90th percentile 33.4 ms) | 53.3 fps (median frame 16.7 ms, 90th percentile 22.3 ms) | 29.2 fps (median frame 33.3 ms, 90th percentile 50 ms) | 39.3 fps (median frame 16.8 ms, 90th percentile 33.4 ms) |
| closing | 38.5 fps (median frame 25 ms, 90th percentile 34 ms) | 42 fps (median frame 17 ms, 90th percentile 33.7 ms) | 27.3 fps (median frame 33 ms, 90th percentile 50 ms) | 36.9 fps (median frame 33 ms, 90th percentile 34 ms) |
| longest frame at the paper | 42 ms | 45 ms | 100 ms | 42 ms |
| pixel ratio in play | 0.51 | 0.64 | 0.36 | 0.4 |

### During the set pieces

tools/perf-sp.mjs: the same test builds on the same host: plain play on the air with the bot, then the cow, the storm and the fire-truck multiball, each set off with Game.comeTrue while live and timed for 6 s from its first frame (the story moment, the backbox act, the toy landing; rain, three balls), then all of them on together. page = animation frames a second, p90 = the 90th-percentile frame (ms), table = new table pictures a second; means over the runs (each run alternated old, new in one sandbox).

| page frames a second | v2-26 | this build |
|---|---|---|
| 1366×768 plain play | 53.9 (p90 25 ms) | 57.5 (p90 16.8 ms) |
| 1366×768 the cow | 50.6 (p90 25 ms) | 57.3 (p90 16.7 ms) |
| 1366×768 the storm | 33.2 (p90 41.8 ms) | 40.5 (p90 41.7 ms) |
| 1366×768 fire-truck multiball | 34.8 (p90 41.7 ms) | 50.8 (p90 33.3 ms) |
| 1366×768 all on | 38.1 (p90 33.4 ms) | 56.4 (p90 25 ms) |
| 1920×1080 plain play | 35.9 (p90 50 ms) | 55.5 (p90 16.8 ms) |
| 1920×1080 the cow | 29.3 (p90 50 ms) | 48.7 (p90 33.3 ms) |
| 1920×1080 the storm | 20.6 (p90 66.7 ms) | 30.5 (p90 66.7 ms) |
| 1920×1080 fire-truck multiball | 20.6 (p90 83.3 ms) | 30.4 (p90 50 ms) |
| 1920×1080 all on | 24.7 (p90 66.5 ms) | 33.7 (p90 49.9 ms) |

On software GL this build draws the toys with about half the facets and each as one mesh per material, makes the story moment a cut-in that stays inside the cropped canvas (no masked canvas, two rebuilds of the cached table a moment), uses the rain's cheap shader and lights the studio (lightning, alarm, the moment's dark, the finale) through the cached picture instead of redrawing it.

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

