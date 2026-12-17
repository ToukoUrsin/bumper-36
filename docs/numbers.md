# Bumper '36: the numbers

[Back to the README](../README.md) · [Rules](rules.md)

**The voice:** the director calls each sound by voice as its target lights (67 calls in 48 bot first shows); when a wrong sound goes out, the cast's pre-rendered cover is heard 610 ms (median; 712 ms at the 95th percentile, 128 scripted wrong hits on the test build in a real browser) after the hit, the wrong sound's designed 0.55 s pause included. **The words:** each lit caption word is 19 ms from the spoken word (median over 2,158 words, checked against an ElevenLabs Scribe transcript of the same files), against 118 ms for the best guess without timestamps (words placed by character over the speech read off the waveform, its trailing-silence threshold the best of seven, one fitted offset) and 206 ms if the words were spaced evenly over each clip (details below).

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
| Flailing | 0 / 0 | 0 / 0 | 24 / 24 | 0 / 0 | 24 / 24 |
| Late beginner | 0 / 0 | 0 / 0 | 24 / 24 | 0 / 0 | 24 / 24 |
| Tracking | 0 / 0 | 0 / 0 | 24 / 24 | 0 / 0 | 24 / 24 |
| Curious | 5 / 5 | 14 / 13 | 24 / 24 | 22 / 22 | 24 / 24 |
| Clean | 11 / 15 | 22 / 24 | 24 / 24 | 10 / 4 | 24 / 24 |
| Chaos | 8 / 8 | 24 / 21 | 24 / 24 | 24 / 24 | 24 / 24 |

Every red on the air takes the player's own shot (round G): a held ball flipped straight at it; the dared reds of an episode's first show (10 s into the air, two at once while nothing is on: THUNDER with the ring and the HOOVES lit beside it in Episode 201, THUNDER and the COWBELL in 202 (round P); the ring moves to the other after 30 s with none met; then 8 s after each story, one at a time) also take a direct flip of a caught ball, and a caught-and-aimed ball through the ring of 13 cm radius lit in front of it. Round H: in an episode's first show, while the dared red (or the lit SIREN) waits, the rehearsal's catch-and-flip stays on: a ball coming down over the flippers slows under the HOLD lamp, a raised flipper parks it, held 0.45 s and let go it rolls in slow motion under the FLIP lamp (since round L2 the flip is not carried to the red on the air: the lamp only marks the moment); one near miss on the dared red counts once a first show, and while nothing is on the air yet the first lit red a ball off a flip actually hits comes true once (the paper's A LUCKY BOUNCE, round M); a show with no aimed shot at all (no clean red, no direct hit) is A LUCKY BOUNCE show: STAND-IN, no celebrated ending (round P). Nothing else is turned or flipped for the player on the air, and only a held ball flipped straight in with no help is a CLEAN SHOT. A red that came true on the air from the player's own unhelped shot inside the first 90 s on the air, of 24 first shows per episode: the *judge* bot 5 / 5, *Late beginner* 0 / 0, *Tracking* 0 / 0, *Flailing* 2 / 0. The director said no line more than 2 times in any 16 s. Shows with a story on the air, of 48 first shows: *Flailing* 48, *Late beginner* 48, *Tracking* 48, *Curious* 48, *Chaos* 48. In a later show he dares one only at 60 s and with a lighter aim, and *Late beginner* and *Tracking*, which never cradle, put one on the air in 0 and 0 of 48 later shows (*Curious* 44). A red that came true left its gold lit 3 s more, and the bots still put that cue on the mark 0.1-0.3 times a show (means per bot and episode). Multiball came up in 48 of 48 *Curious* shows and in 48-48 of 48 for every bot. Stray balls rattled a lit red 1-10 times a show (medians per bot and episode); the sound plays every time, but the RATTLES banner is sent once in a first show and never in a later one (since round C it stays off the screen while the ball is live). Later shows (no rehearsal, a 30 s ball save on every ball instead of 45 s fading to 20 s on a first show's first ball, a 12 s cue clock instead of 14 s, 6 drains per 10 cues instead of 3, 2 in the short cut) are different: *Late beginner* makes a celebrated headline in 0 of 48 there (0 of 48 in first shows), *Tracking* in 0 (0).

Random flipping stays behind aimed play in a first show. Red stories on the air (a cow, a horse or a storm set loose by a wrong sound; the rehearsal cow left out): *Flailing* put at most one on the air in 15 / 21 of 24 first shows (median 1 / 1), *Chaos*, which catches the ball and aims at every lit red, put three or more on the air in 11 / 10 (median 2 / 2). The fire-brigade multiball (the siren, a story too, but not a wrong sound) came up in 24 / 24 of *Flailing*'s first shows. With 2 drains allowed in the short cut, *Flailing* got a celebrated headline in 0 / 0 of 24 and *Clean*, which catches the ball and aims at the cues, in 11 / 15. A red put on the air with an aimed shot the table did not help is a CLEAN SHOT (+5,000 and applause), and only clean shots count toward the wild endings: *Chaos* made a median 1 / 0 a show, *Flailing* 0 / 0.

**First shows in detail** (medians per show):

| Bot | Episode | Ball life (25th-75th pct) | On the air / whole show | Listeners | Clean / wild / good / rough headline | On the mark / red taken / missed | Story shows | Multiball shows | Reds rattled | Stand-by balls | Drains on the air | Gold run at the close |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Flailing | 201 | 51.6 s (27.7-70) | 150 s / 182 s | 37,133 | 0 / 0 / 24 / 0 | 3 / 1 / 1 | 24/24 | 24/24 | 6 | 0 | 1 | 1 of 7 |
| Flailing | 202 | 51.1 s (41.2-72.5) | 149 s / 182 s | 33,730 | 0 / 0 / 24 / 0 | 2 / 1 / 1 | 24/24 | 24/24 | 5 | 0 | 1 | 1 of 7 |
| Late beginner | 201 | 58.7 s (37.4-65.8) | 151 s / 183 s | 48,493 | 0 / 0 / 24 / 0 | 3 / 1 / 1 | 24/24 | 24/24 | 10 | 0 | 1 | 1 of 7 |
| Late beginner | 202 | 60.7 s (38.9-86.3) | 149 s / 182 s | 37,173 | 0 / 0 / 24 / 0 | 3 / 1 / 1 | 24/24 | 24/24 | 7 | 0 | 1 | 2 of 7 |
| Tracking | 201 | 51.1 s (39.9-71) | 150 s / 183 s | 42,753 | 0 / 0 / 24 / 0 | 3 / 1 / 1 | 24/24 | 24/24 | 9 | 0 | 1 | 2 of 7 |
| Tracking | 202 | 53.9 s (41.1-74.4) | 149 s / 182 s | 47,230 | 0 / 0 / 24 / 0 | 3 / 1 / 1 | 24/24 | 24/24 | 8 | 0 | 1 | 2 of 7 |
| Curious | 201 | 58.7 s (33.9-76.9) | 150 s / 182 s | 54,708 | 5 / 0 / 19 / 0 | 2 / 1 / 1 | 24/24 | 24/24 | 7 | 0 | 1 | 2 of 7 |
| Curious | 202 | 45.5 s (33.2-80.9) | 149 s / 182 s | 49,720 | 5 / 0 / 19 / 0 | 3 / 1 / 0 | 24/24 | 24/24 | 5 | 0 | 1 | 3 of 7 |
| Clean | 201 | 58.7 s (40.4-94.3) | 148 s / 163 s | 62,940 | 11 / 0 / 13 / 0 | 3 / 2 / 0 | 24/24 | 24/24 | 3 | 0 | 0 | 1 of 7 |
| Clean | 202 | 77.6 s (76.3-79.9) | 149 s / 164 s | 82,952 | 14 / 1 / 9 / 0 | 3 / 1 / 0 | 24/24 | 24/24 | 2 | 0 | 0 | 2 of 7 |
| Chaos | 201 | 75.1 s (71.7-78.2) | 149 s / 164 s | 57,620 | 7 / 1 / 16 / 0 | 2 / 2 / 1 | 24/24 | 24/24 | 1 | 0 | 0 | 2 of 7 |
| Chaos | 202 | 95.8 s (80.9-101.8) | 149 s / 164 s | 49,753 | 8 / 0 / 16 / 0 | 2 / 2 / 1 | 24/24 | 24/24 | 3 | 0 | 0 | 3 of 8 |

**Later shows** (201 / 202, 24 each):

| Bot | Celebrated | Wild | Story shows | Listeners, median | Drains on the air | Stand-by balls |
|---|---|---|---|---|---|---|
| Flailing | 0 / 0 | 0 / 0 | 0 / 0 | 43,280 / 38,807 | 8 / 8 | 3 / 3 |
| Late beginner | 0 / 0 | 0 / 0 | 0 / 0 | 61,373 / 84,780 | 4 / 3 | 0 / 0 |
| Tracking | 0 / 0 | 0 / 0 | 0 / 0 | 82,273 / 78,387 | 3 / 4 | 0 / 0 |
| Curious | 14 / 13 | 3 / 2 | 22 / 22 | 113,687 / 109,730 | 3 / 3 | 0 / 0 |
| Clean | 22 / 24 | 0 / 0 | 10 / 4 | 112,740 / 126,903 | 2 / 2 | 0 / 0 |
| Chaos | 24 / 21 | 24 / 19 | 24 / 24 | 177,583 / 152,407 | 2 / 2 | 0 / 0 |

**Would a real hand find it unfair?** A *jittery human* bot (Tracking's timing give or take 0.1 s, a 250 ms look before it tries a catch, 0.75 s on the flipper before an aimed shot, a double flip about one time in seven, and a lit red tempts it on about a third of the cues) played 24 first shows of each episode and was celebrated in 4 / 9. Over its 48 shows a lit red went off within 3 s of an aimed shot at the gold cue 28 times (in 23 shows), the called target was hit within 1.5 s after its cue ran out 2 times (in 2 shows), five or more banners came within 10 s 3 times (in 3 shows), a ball was lost within 2.5 s after its ball save ran out 0 times (in 0 shows) and within 6 s of its launch 0 times (in 0 shows). A story came true in 24 / 24 of its shows; when a red it set off came true on a shot at the gold cue, the gold stayed lit 3 s more and it still put that cue on the mark 17 times. It saw the finale's gold run in 48 of 48 shows, every step of it lit in 48, with a ball in play for at least 91% of the run, and the morning paper in 48. Two different stories came true in 17 / 13 of its first shows, the first one a median 11.5 / 21 s after going on the air (inside the first minute in 24 / 24); it lost a median 0 / 0 balls on the air and needed 0 / 0 stand-by balls (median). The director called a cue by voice as it lit 67 times in these shows (31 in *Pine Cone Station*, 36 in *The Lost Mine*). A *weaker stranger* bot (the same, but 50 ms later on every flip, its aimed shots off by up to 0.15 s, and one ball in seven that reaches a flipper gets no flip at all for 1.2 s) was celebrated in 2 / 4 of 24 first shows, lost a median 1 / 1 balls on the air, and put two different stories on the air in 3 / 3 (the first inside the first minute in 24 / 24).

**The judges' stranger.** A *judge* bot plays the way a headless judge does: it sees the table only on frame boundaries at 22 fps, acts on what it saw 150-250 ms earlier (no anticipation), lets one catch in eight go by, holds a flipper up too long one time in eight and taps at random while the ball is low. In 24 first shows of each episode it was celebrated in 3 / 5, lost a median 1 / 1 balls on the air (75th percentile 2 / 2), and had two different stories come true on the air inside the first minute in 10 / 4 (17 / 23 counting one set loose in the rehearsal); the director called 65 cues by voice for it.

**The judges' stranger, from the screen.** `tools/judge-eye.mjs` plays an episode's first show in Chromium on software GL from screenshots alone (0.4-0.9 a second; it finds the ball by frame differences and presses a flipper 150-250 ms after a frame shows it low). In 2 first shows (round 22, one browser at a time: the page drew 19-21 frames a second on software GL and the show clock ran at 0.95 of wall time; the bot itself reads under one screenshot a second, reads the banner as a judge reads the screen and flips the side a DIRECTOR'S MARK banner names) it rang the rehearsal cowbell with its own flip 17-18 s after the press. No red came true on the air: at that screenshot rate it lost 4 balls in each show and put 2-3 of 6 cues on the mark. One paper printed A GOOD SHOW (3 of 6 answered; two drains fewer for ending 1), the other A SHAKY SHOW with one thing to do next time (hold a flipper up to catch the ball, then flip it). From the press to the paper each show took 4.8-4.9 minutes of wall time.

**The broadcast never stalls, and something comes true about once a minute.** The longest stretch on the air with no voice and no music is 3.5 s in the median show and 3.5 s at the 90th percentile, for every bot and episode: after 5.5 s of quiet the director whispers to the cast, and an unanswered cue ends after 9 s (14 s in a first show, 12 s in a later one, plus 1-3 s for the farthest targets; a hit up to 1 s after the clock shows zero still counts). Counting only voices, the longest gap is 16.5-22.5 s (90th percentile). An episode's first show (the short cut, on the station clock) is 2.5 minutes on the air and 2.7-3.1 from GO to the paper (median per bot and episode; nine shows in ten end within 185.6 s). *Curious* gets 2 things coming true a show (reds and multiball, median), 26-36 s apart (median gap), *Chaos* 3 a show, 16.3-21 s apart. **Is one aimed shot enough?** Of the cradle-and-flip shots the bots took at a lit red on the air, 30-45% put it on the air (293 shots by *Curious* and *Chaos*), and 97-100% of those that reached the red.

Every bot show reaches the closing line and the paper; a drain after the third stand-by ball signs a show off early, in 0 of 24 first shows per bot and episode. The rehearsal takes 14.3-31.7 s (median per bot and episode; 90th percentile 17.9-32.1 s); in it the bots rang the cowbell at a median of 10.7-27.9 s from the first press. Ball life (mean) is 53-57 s for Flailing, 56-66 s for Late beginner, 59-62 s for Tracking, 54-61 s for Curious, 66-81 s for Clean and 73-90 s for Chaos. While the cast covers a wrong sound, the ad-lib pays 2,104-4,781 listeners a show (bot means, shows with a cover). The bots get 3.8-5.6 outlane saves a show (means per bot and episode). The bots launch blind, so none of these numbers include a skill shot.

**The paper is checked against the show.** `tools/paper-check.mjs` rebuilds every number and sentence on the morning paper (the dare and twist lines included) from what the player saw during that show (events, banners, the score log and the cue log) and flags any claim the show does not back. On all 288 first shows: 0 untrue; on all 288 later shows: 0 untrue.

**The closing line** was reached in all 288 first shows and ran 24.9 to 37.9 s (10th to 90th percentile, per bot and episode); the median show had 2-3 things back on the table for the curtain call. It was at most 27% of a show's listeners (90th percentile). Ball search fired 0 times in all bot shows.

**Show length with every line** (Clean bot, 8 shows per episode): 574 s on the air for Episode 202 and 937 s for Episode 201 (medians). A missed cue runs its whole clock and a hit ends it at once, so a show runs shorter the better it is played.

**The director's show dares and twists** (later shows; a first show has neither). Bots made the dare in 8 of 48 shows (*Flailing*), 16 (*Late beginner*), 23 (*Tracking*), 22 (*Curious*), 11 (*Clean*, which never hunts orbits or lanes) and 22 (*Chaos*). By dare, made of set, all bots: KNOCK then DOOR OPEN ×4 6/16, 25 PHONE rings 3/14, four in a row 6/15, two BACK TO BACKS 6/35, FOOTSTEPS three times 19/38, 90 s without a drain 19/32, two jackpots 14/27, 150 turns 1/40, A-I-R twice 16/34, three orbits 12/37. The twist was called in 100% of shows (per bot and episode; a show already on its stand-by balls by then gets none) and paid on average: Gold Strike 3,283, Sponsor's Minute 3,803, Studio Audience 6,720, Cave-In 5,603 (1.9 of 3 targets found), Double Time 3,500, The Chase 6,413 (2 of 3 found), Fire Watch 4,457 listeners. Fire Watch came up in 35 of the 144 Episode 201 shows.

**Fun audit** (the same 288 shows, first 180 s of each). A second counts as dead when nothing happens in it: no hit, no rollover or spinner, no lit cue and no line playing. The median show has 7-30 dead seconds in 180, its longest dead stretch is 2-20 s (median; 90th percentile at most 25 s), and stretches of 4 s or more come 0.2-1.2 times a show. Counting lines as nothing, *Tracking* has 21-28 quiet seconds of 180 and *Late beginner* 24-31. **Named combos** per later show for *Tracking* and *Late beginner*: Quick Draw 1-1.5, Back to Back 0.4-0.9, Round Trip 0.2 (means). **FOOTSTEPS** pays 1.2-1.9 times a show (all bots, means) and relights an outlane SAVE 0.1-0.5 times; the WIND MACHINE turns 63-88 times a show (medians) and starts 26-33 sounds a show, at most 3-4 in any one second (90th percentile).

## How the show is made

The cast is 308 recorded lines (ElevenLabs voices; the game plays the files and makes no calls to ElevenLabs). 96 of them are only heard if you set something loose: 71 covers for a wrong sound and 25 alternate takes for a scene with the cow, horse or storm on. Measured by `tools/voice-proof.mjs` (Chromium decodes every line) and `tools/show-sim.mjs`:

- **How fast the cast covers, in a browser:** **610 ms** (median; 712 ms at the 95th percentile) from the hit to the first sound of the cast covering it, measured on 128 scripted wrong hits (the tool calls the game's own hit handler on each lit red, not real flipper shots) in headless Chromium with real audio decoding and Web Audio playback (`tools/cover-browser.mjs`, software GL on a 4-vCPU cloud machine). By design the wrong sound plays alone first, for 0.55 s or its length if shorter; past that pause, playback adds 56 ms (median; 116 ms at the 95th percentile), the breath at the start of the recording included. Nothing is generated at the hit (every cover is an ElevenLabs file made ahead), so there is no generation or network wait in this number. (Round K: the first version's live-TTS time-to-first-audio, 272.8 ms from a server, measured a different thing, and is no longer compared with it.)
- **The same in simulated shows** (stubbed audio playing the game's own audio schedule, with each cover line's first audible sample decoded in Chromium): from the shot that puts a red on the air to the first audible sample of the cover line, on the audio clock: 635 ms median, 1899 ms at the 95th percentile (703 covers in 288 simulated bot shows). The wrong sound effect itself has the first 550 ms. The cover lines for the lit red target are decoded while the cue is lit, and a wrong sound during a line stops the line.
- **How close the caption highlight is to the voice:** the lit word follows the ElevenLabs character timestamps of each recording. Checked against an independent ElevenLabs Scribe transcript of the same files (199 lines, 2,158 words where both agree on every word): 19 ms median error, 60 ms at the 95th percentile. Spread evenly over each clip it would be 206 ms median and 1,044 ms at the 95th percentile. Played from the first sample instead, the highlight would run 120 ms early (median); lines start 30 ms before the first word.
- **Waveform check:** the first timestamped word sits 29 ms (median) from the first audible sample of the file.
- **Table sounds** are made in code (no recordings, no voice service): each hit is a few milliseconds of bright noise for the strike, a sine that drops fast in pitch through a soft saturator for the weight, and a filtered rattle or ring; `tools/sfx-mix.mjs` renders each through the game's own mixer in Chromium and measures it. The table ducks 12 dB under a line so the cast stays on top.
- **How the recordings were made:** the generation scripts are in `tools/elevenlabs/` and are never run by the game: `voices.py` (designs the cast's voices from `voice_specs.json` and saves their IDs), `gen_lines.py` (every script line with character timestamps, voice IDs in `script/voices.json`), `gen_sfx.py` (sound effects from `sfx_prompts.json`), `stt.py` (the Scribe transcripts used for the highlight check) and `audio_qa.py`. They read the key from the `ELEVENLABS_API_KEY` environment variable; no key is in the repo.

The credits carry the same numbers as a short card.

**Loading** (`tools/load-test.mjs`, Chromium, cold cache, network throttled with CDP to 10 Mbit/s and 40 ms): play-ready (first frames drawn, title live) in 2.5 s and 2.1 s in two runs; the page `load` event at 0.67-1.32 s; 493 kB fetched before play-ready. Audio streams in the background in show order (6.5 MB in the first 45 s) and never blocks anything: a line not loaded within 0.7 s plays as caption only. In the first 45 s of a show no line was late, and the first line started 165-223 ms after Space.

**Build:** 1,330 kB of JavaScript (404 kB gzipped), 11.8 MB of audio, 13.6 MB in all.

**Physics** (`tools/sim-test.mjs`, `tools/stuck-scan.mjs`): the table steps at 960 Hz. 10,000 random shots at up to 6 m/s, half of them with the up-post raised: 0 tunnels. The cradle-aim table reaches all 20 scoring objects it aims for on purpose. 3,159 balls dropped at rest on a 1 cm grid over the playfield: 0 stuck spots with the post down, 0 with it up. 1,981 more dropped on a 4 mm grid around the flippers with nobody flipping for 8 s: 0 came to rest on the flipper tips or between them with the post down, 0 with it up (1,972 drops; the post kicked 1,088 resting balls back into play), so ball search never has to step in.

**Browser checks** (on `npm run build:test`; the public build has no test hooks). `tools/check.mjs` plays both episodes in Chromium, switches shows, reloads mid-show and resumes: no page or console errors. `tools/paper-flow.mjs` ends shows and checks that the paper never traps the player, that a flop unlocks A Rough Night and that a second show skips the rehearsal. `tools/newcomer.mjs` plays the first 90 s of each episode like a newcomer at 1280×720 and 1920×1080 and screenshots every second. `tools/flow-check.mjs` starts with Space and with the GO button, checks the backglass, checks that the rehearsal waits for the player's shot (no director's ring, the ball parked, the HOLD lamp up) and that S skips it, checks that the paper ignores input for 2 s, that a key held down from play never acts on it and that Space never restarts, that **AGAIN** goes straight to air, that a stray hit only rattles a red (and blinks its arrow) while an aimed shot puts it on the air, that the paper prints the dare and twist, drains, reloads and resumes, and cradles a ball to check the shot guide. `tools/resume-check.mjs` plays 60 s, reloads, presses R and reads the page: the show comes back as the show it was (a first show gets no later-show dare) with no demo text left on it.

## The first story on the air

On the air a red comes true only from the player's own shot (round G: no forgiving first minute). In the director's-cut bot runs a story was on the air within 60 s of GO in 22 of 24 / 18 of 24 first shows of the flailing bot (median 44.7 / 53.1 s from GO) and 21 of 24 / 21 of 24 of the aiming bot (median 26.7 / 33.6 s).

## The rehearsal shot and the first show's set pieces

An episode's first show opens with a rehearsal that waits for one caught-and-aimed shot at the red cowbell (Episode 202: the red hooves; the ball is brought to a flipper, HOLD with its key, LET GO, then FLIP: the FLIP lamp lights 50 ms after letting go and stays lit while the ball is on the flipper, and a flip then is carried to the bell; after 45 s the table slows and any press on the caught ball rings it; after two failed tries an S SKIP lamp lights; nobody rings it for you). Landed by the bot's own flip, 24 first shows a bot and episode (Pine Cone Station / The Lost Mine): the *judge* bot 13 of 24 / 12 of 24 (median 27.5 / 27.7 s from GO), *Flailing* 0 of 24 / 1 of 24 (27.9 / 27.7 s), *Clean* 24 of 24 / 24 of 24 (10.7 / 11.5 s); GO to ON THE AIR took a median 30.6 / 31.5 s for the judge bot and 31.1 / 31.7 s for *Flailing*. On the air a red comes true only from the player's own shot (a caught ball flipped into it, or straight at the director's dared red), and the fire-truck multiball takes the player's own siren shot. Set pieces (cow, storm, horse, fire-truck multiball) a first show: *Flailing* 2.46 / 2.13 (none in 0 of 24 / 0 of 24), the *judge* bot 2.79 / 2.29 (none in 0 of 24 / 0 of 24), *Clean* 3.04 / 2.5, *Chaos* 3.29 / 3.04. The judge bot plays like a stranger at 22 frames a second, follows the HOLD lamp in the rehearsal and on half the balls it lights for on the air; *Clean* catches and aims, and goes for the dared red on 60% of its catches. The *lamp follower* does exactly what the HOLD and FLIP lamps say, 200 ms after they say it (with no lamp lit it plays like the judge bot): set pieces a first show 3.29 / 3.04 (none in 0 of 24 / 0 of 24), flips carried to the red by the air assist 0 / 0 a show. A story that came true brought its own recorded line forward (Jim, is that a cow in your kitchen?) in 24 of 24 / 24 of 24 lamp-follower shows, and the sign-off named it (...And one cow.) in 24 of 24 / 24 of 24 (of 24 / 24 with a story). The player's own aimed shot (a held ball flipped onto a lit red with no help, a CLEAN SHOT) put a red on the air inside the first 60 s on the air in 14 of 24 / 6 of 24 first shows of *Clean*, 15 of 24 / 8 of 24 of *Chaos* and 4 of 24 / 4 of 24 of the judge bot. At the sign-off every story the show put on the air comes back on the table at once (the cow, the horse, the storm, the fire truck with its multiball); first shows with two or more back for that bow: lamp follower 24 of 24 / 24 of 24, *Clean* 24 of 24 / 24 of 24, the judge bot 24 of 24 / 24 of 24, *Flailing* 24 of 24 / 24 of 24. The HOLD / LET GO / FLIP lamp (tools/lamp-flicker.mjs over every bot run of this build): 20256 lamp changes, 0 blinks (back to what it showed under 0.5 s before), 0 flipper swaps, at most 5 changes in any second; the raw lamp under it (what v2-23 showed) in the same runs: 30895 changes, 2771 blinks, 2247 swaps, up to 12 a second.

## Frame rate on software GL

`tools/perf-d.mjs` runs the test build on an E2B cloud sandbox (erun hk-base: 4 vCPU Intel Xeon 2.6 GHz, 8 GB), headless Chromium with SwiftShader (--use-gl=angle --use-angle=swiftshader), the previous build (v2-28) and this one one after the other in the same sandbox (2 runs of each per window size; means over the runs, each run in numbers.json). In play and the closing a frame is a new picture of the table. On the title the numbers to read are the page's frame rate and the CPU the browser uses: this build holds the title's table as a still picture (a new one only when a toy lands or leaves, 1.8 s of pictures, and once every 2 s) and plays the inserts' light show as page lamps over it (opacity animations the browser runs without a table picture; builds before v2-21 drew the title's table on every frame). Why software GL is slow (`tools/trace-d.mjs`, `tools/var-e.mjs`): SwiftShader runs 16 rasteriser threads, which use the whole 4-vCPU quota, and a picture costs about the same whatever it holds.

| | v2-28 1366×768 | this build 1366×768 | v2-28 1920×1080 | this build 1920×1080 |
|---|---|---|---|---|
| title | 53.3 page frames a second, 2.47 CPU cores busy (the table redrawn 16 times a second) | 49.4 page frames a second, 2.5 CPU cores busy (the table redrawn 16.1 times a second) | 3.15 CPU cores busy (the table redrawn 11.2 times a second), page rate not given: a cold load runs far slower here | 3.18 CPU cores busy (the table redrawn 15.5 times a second), page rate not given: a cold load runs far slower here |
| play | 47.1 fps (median frame 16.7 ms, 90th percentile 25.1 ms) | 40.2 fps (median frame 16.8 ms, 90th percentile 33.4 ms) | 36 fps (median frame 25 ms, 90th percentile 41.6 ms) | 33.8 fps (median frame 33.3 ms, 90th percentile 41.7 ms) |
| closing | 39.3 fps (median frame 17 ms, 90th percentile 33.5 ms) | 39.7 fps (median frame 17 ms, 90th percentile 34 ms) | 31.1 fps (median frame 33 ms, 90th percentile 50 ms) | 34.5 fps (median frame 33 ms, 90th percentile 42 ms) |
| longest frame at the paper | 25 ms | 25 ms | 59 ms | 67 ms |
| pixel ratio in play | 0.7 | 0.75 | 0.36 | 0.36 |

### During the set pieces

tools/perf-sp.mjs: the same test builds on the same host: plain play on the air with the bot, then the cow, the storm and the fire-truck multiball, each set off with Game.comeTrue while live and timed for 6 s from its first frame (the story moment, the backbox act, the toy landing; rain, three balls), then all of them on together. page = animation frames a second, p90 = the 90th-percentile frame (ms), table = new table pictures a second; means over the runs (each run alternated old, new in one sandbox).

| page frames a second | v2-28 | this build |
|---|---|---|
| 1366×768 plain play | 60 (p90 16.7 ms) | 58.6 (p90 16.7 ms) |
| 1366×768 the cow | 53.9 (p90 16.8 ms) | 42.7 (p90 33.4 ms) |
| 1366×768 the storm | 35.7 (p90 50 ms) | 39.3 (p90 41.7 ms) |
| 1366×768 fire-truck multiball | 33 (p90 50 ms) | 42 (p90 41.7 ms) |
| 1366×768 all on | 44.7 (p90 33.4 ms) | 52.9 (p90 25 ms) |
| 1920×1080 plain play | 52.5 (p90 16.8 ms) | 37.2 (p90 33.4 ms) |
| 1920×1080 the cow | 32.5 (p90 50 ms) | 32.1 (p90 50 ms) |
| 1920×1080 the storm | 25.1 (p90 66.7 ms) | 24.4 (p90 66.7 ms) |
| 1920×1080 fire-truck multiball | 21.6 (p90 66.7 ms) | 24.3 (p90 66.6 ms) |
| 1920×1080 all on | 27.9 (p90 50 ms) | 28 (p90 50.1 ms) |

On software GL this build draws the toys with about half the facets and each as one mesh per material, makes the story moment a cut-in that stays inside the cropped canvas (no masked canvas, two rebuilds of the cached table a moment), uses the rain's cheap shader and lights the studio (lightning, alarm, the moment's dark, the finale) through the cached picture instead of redrawing it; each moving toy is drawn apart at twice the table's pixels and laid over the picture box-filtered and lightly sharpened.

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

