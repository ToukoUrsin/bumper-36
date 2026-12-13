# Bumper '36: the numbers

[Back to the README](../README.md) · [Rules](rules.md)

**The voice:** the director calls each sound by voice as its target lights (160 calls in 48 bot first shows); when a wrong sound goes out, the cast's pre-rendered cover is heard 600 ms (median; 650 ms at the 95th percentile, 708 wrong hits in 288 bot shows) after the hit, the wrong sound's designed 0.55 s pause included. **The words:** each lit caption word is 19 ms from the spoken word (median over 2,158 words, checked against an ElevenLabs Scribe transcript of the same files), against 118 ms for the best guess without timestamps (words placed by character over the speech read off the waveform, its trailing-silence threshold the best of seven, one fitted offset) and 206 ms if the words were spaced evenly over each clip (details below).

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
| Flailing | 0 / 0 | 0 / 1 | 24 / 24 | 1 / 0 | 13 / 13 |
| Late beginner | 0 / 0 | 0 / 0 | 24 / 24 | 9 / 3 | 19 / 10 |
| Tracking | 0 / 0 | 0 / 0 | 24 / 24 | 7 / 6 | 18 / 13 |
| Curious | 6 / 7 | 16 / 17 | 24 / 24 | 21 / 22 | 17 / 16 |
| Clean | 18 / 20 | 22 / 24 | 24 / 24 | 18 / 10 | 18 / 22 |
| Chaos | 16 / 16 | 24 / 22 | 24 / 24 | 24 / 24 | 23 / 23 |

Every red on the air takes an aimed shot, except the dared red of an episode's first show: if nothing has come true 10 s into the air the director dares one red (hooves first) and lights a ring of 13 cm radius in front of it; until a story is on the air (and for the whole first ball) a flipper shot through the ring with nothing touched since the flip puts it on the air, and from 8 s the director's mark and catch hold a ball for a flip that is turned onto the red. Once a story is on the air, from the second ball every red needs a held ball flipped straight at it, and only such a shot with no help is a CLEAN SHOT. A red that came true on the air from the player's own unhelped shot inside the first 90 s on the air, of 24 first shows per episode: the *judge* bot 3 / 2, *Late beginner* 0 / 0, *Tracking* 0 / 0, *Flailing* 0 / 0 (the ring and the catch are generous to random flips too: they are the first show's help until a story lands). The director said no line more than 2 times in any 16 s. Shows with a story on the air, of 48 first shows: *Flailing* 48, *Late beginner* 48, *Tracking* 48, *Curious* 48, *Chaos* 48. In a later show he dares one only at 60 s and with a lighter aim, and *Late beginner* and *Tracking*, which never cradle, put one on the air in 12 and 13 of 48 later shows (*Curious* 43). A red that came true left its gold lit 3 s more, and the bots still put that cue on the mark 0.1-0.6 times a show (means per bot and episode). Multiball came up in 33 of 48 *Curious* shows and in 26-46 of 48 for every bot. Stray balls rattled a lit red 1-13 times a show (medians per bot and episode); the sound plays every time, but the RATTLES banner is sent once in a first show and never in a later one (since round C it stays off the screen while the ball is live). Later shows (no rehearsal, a 30 s ball save on every ball instead of 45 s fading to 20 s on a first show's first ball, a 12 s cue clock instead of 14 s, 6 drains per 10 cues instead of 3, 2 in the short cut) are different: *Late beginner* makes a celebrated headline in 0 of 48 there (0 of 48 in first shows), *Tracking* in 0 (0).

Random flipping stays behind aimed play in a first show. Red stories on the air (a cow, a horse or a storm set loose by a wrong sound; the rehearsal cow left out): *Flailing* put at most one on the air in 24 / 24 of 24 first shows (median 1 / 1), *Chaos*, which catches the ball and aims at every lit red, put three or more on the air in 22 / 23 (median 3 / 3). The fire-brigade multiball (the siren, a story too, but not a wrong sound) came up in 13 / 13 of *Flailing*'s first shows. With 2 drains allowed in the short cut, *Flailing* got a celebrated headline in 0 / 0 of 24 and *Clean*, which catches the ball and aims at the cues, in 18 / 20. A red put on the air with an aimed shot the table did not help is a CLEAN SHOT (+5,000 and applause), and only clean shots count toward the wild endings: *Chaos* made a median 2 / 2 a show, *Flailing* 0 / 0.

**First shows in detail** (medians per show):

| Bot | Episode | Ball life (25th-75th pct) | On the air / whole show | Listeners | Clean / wild / good / rough headline | On the mark / red taken / missed | Story shows | Multiball shows | Reds rattled | Stand-by balls | Drains on the air | Gold run at the close |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Flailing | 201 | 31.7 s (23-40.5) | 134 s / 173 s | 33,747 | 0 / 0 / 24 / 0 | 3 / 1 / 2 | 24/24 | 13/24 | 7 | 0 | 2 | 1 of 6 |
| Flailing | 202 | 31.2 s (23.1-46.1) | 136 s / 173 s | 24,817 | 0 / 0 / 24 / 0 | 2 / 1 / 1 | 24/24 | 13/24 | 5 | 0 | 2 | 1 of 7 |
| Late beginner | 201 | 49.7 s (37.4-57) | 133 s / 173 s | 37,847 | 0 / 0 / 24 / 0 | 3 / 1 / 1 | 24/24 | 19/24 | 11 | 0 | 1 | 1 of 6 |
| Late beginner | 202 | 60.6 s (44.2-73.2) | 132 s / 173 s | 33,647 | 0 / 0 / 24 / 0 | 2 / 1 / 1 | 24/24 | 10/24 | 10 | 0 | 1 | 1 of 7 |
| Tracking | 201 | 46.4 s (37-62.7) | 133 s / 173 s | 42,837 | 0 / 0 / 24 / 0 | 3 / 1 / 2 | 24/24 | 18/24 | 13 | 0 | 1 | 1 of 6 |
| Tracking | 202 | 56.7 s (39.1-84.8) | 132 s / 173 s | 39,060 | 0 / 0 / 24 / 0 | 3 / 1 / 1 | 24/24 | 13/24 | 10 | 0 | 1 | 1 of 7 |
| Curious | 201 | 60.4 s (43.4-80.3) | 129 s / 169 s | 50,587 | 5 / 1 / 18 / 0 | 3 / 2 / 1 | 24/24 | 17/24 | 9 | 0 | 1 | 1 of 6 |
| Curious | 202 | 63.7 s (38.4-84.9) | 132 s / 173 s | 47,493 | 6 / 1 / 17 / 0 | 3 / 1 / 1 | 24/24 | 16/24 | 7 | 0 | 1 | 2 of 7 |
| Clean | 201 | 58.2 s (49-85.2) | 148 s / 169 s | 62,967 | 18 / 0 / 6 / 0 | 4 / 1 / 1 | 24/24 | 18/24 | 4 | 0 | 0 | 2 of 6 |
| Clean | 202 | 62 s (41.6-86.4) | 150 s / 173 s | 56,110 | 20 / 0 / 4 / 0 | 4 / 1 / 1 | 24/24 | 22/24 | 4 | 0 | 1 | 1 of 7 |
| Chaos | 201 | 74.7 s (51.2-81.4) | 149 s / 173 s | 88,290 | 1 / 15 / 8 / 0 | 4 / 3 / 1 | 24/24 | 23/24 | 1 | 0 | 0 | 2 of 8 |
| Chaos | 202 | 49.9 s (27.7-97) | 149 s / 172 s | 82,147 | 2 / 14 / 8 / 0 | 4 / 3 / 0 | 24/24 | 23/24 | 1 | 0 | 0 | 2 of 10 |

**Later shows** (201 / 202, 24 each):

| Bot | Celebrated | Wild | Story shows | Listeners, median | Drains on the air | Stand-by balls |
|---|---|---|---|---|---|---|
| Flailing | 0 / 1 | 0 / 0 | 1 / 0 | 33,307 / 55,393 | 8 / 7 | 3 / 2 |
| Late beginner | 0 / 0 | 0 / 0 | 9 / 3 | 76,307 / 74,577 | 4 / 3 | 0 / 0 |
| Tracking | 0 / 0 | 0 / 0 | 7 / 6 | 84,138 / 73,022 | 3 / 3 | 0 / 0 |
| Curious | 16 / 17 | 8 / 5 | 21 / 22 | 117,015 / 101,832 | 3 / 3 | 0 / 0 |
| Clean | 22 / 24 | 0 / 0 | 18 / 10 | 105,573 / 120,753 | 2 / 1 | 0 / 0 |
| Chaos | 24 / 22 | 23 / 21 | 24 / 24 | 178,190 / 113,797 | 2 / 2 | 0 / 0 |

**Would a real hand find it unfair?** A *jittery human* bot (Tracking's timing give or take 0.1 s, a 250 ms look before it tries a catch, 0.75 s on the flipper before an aimed shot, a double flip about one time in seven, and a lit red tempts it on about a third of the cues) played 24 first shows of each episode and was celebrated in 10 / 9. Over its 48 shows a lit red went off within 3 s of an aimed shot at the gold cue 43 times (in 34 shows), the called target was hit within 1.5 s after its cue ran out 5 times (in 5 shows), five or more banners came within 10 s 5 times (in 5 shows), a ball was lost within 2.5 s after its ball save ran out 0 times (in 0 shows) and within 6 s of its launch 0 times (in 0 shows). A story came true in 24 / 24 of its shows; when a red it set off came true on a shot at the gold cue, the gold stayed lit 3 s more and it still put that cue on the mark 8 times. It saw the finale's gold run in 48 of 48 shows, every step of it lit in 48, with a ball in play for at least 90% of the run, and the morning paper in 48. Two different stories came true in 15 / 11 of its first shows, the first one a median 7 / 13.6 s after going on the air (inside the first minute in 24 / 24); it lost a median 1 / 1 balls on the air and needed 0 / 0 stand-by balls (median). The director called a cue by voice as it lit 160 times in these shows (73 in *Pine Cone Station*, 87 in *The Lost Mine*). A *weaker stranger* bot (the same, but 50 ms later on every flip, its aimed shots off by up to 0.15 s, and one ball in seven that reaches a flipper gets no flip at all for 1.2 s) was celebrated in 2 / 2 of 24 first shows, lost a median 1 / 1 balls on the air, and put two different stories on the air in 3 / 0 (the first inside the first minute in 24 / 24).

**The judges' stranger.** A *judge* bot plays the way a headless judge does: it sees the table only on frame boundaries at 22 fps, acts on what it saw 150-250 ms earlier (no anticipation), lets one catch in eight go by, holds a flipper up too long one time in eight and taps at random while the ball is low. In 24 first shows of each episode it was celebrated in 2 / 5, lost a median 1 / 1 balls on the air (75th percentile 2 / 2), and had two different stories come true on the air inside the first minute in 1 / 2 (11 / 16 counting one set loose in the rehearsal); the director called 157 cues by voice for it.

**The judges' stranger, from the screen.** `tools/judge-eye.mjs` plays an episode's first show in Chromium on software GL from screenshots alone (0.4-0.9 a second; it finds the ball by frame differences and presses a flipper 150-250 ms after a frame shows it low). In 2 first shows (round 22, one browser at a time: the page drew 19-21 frames a second on software GL and the show clock ran at 0.95 of wall time; the bot itself reads under one screenshot a second, reads the banner as a judge reads the screen and flips the side a DIRECTOR'S MARK banner names) it rang the rehearsal cowbell with its own flip 17-18 s after the press. No red came true on the air: at that screenshot rate it lost 4 balls in each show and put 2-3 of 6 cues on the mark. One paper printed A GOOD SHOW (3 of 6 answered; two drains fewer for ending 1), the other A SHAKY SHOW with one thing to do next time (hold a flipper up to catch the ball, then flip it). From the press to the paper each show took 4.8-4.9 minutes of wall time.

**The broadcast never stalls, and something comes true about once a minute.** The longest stretch on the air with no voice and no music is 3.5 s in the median show and 3.5 s at the 90th percentile, for every bot and episode: after 5.5 s of quiet the director whispers to the cast, and an unanswered cue ends after 9 s (14 s in a first show, 12 s in a later one, plus 1-3 s for the farthest targets; a hit up to 1 s after the clock shows zero still counts). Counting only voices, the longest gap is 16.5 s (90th percentile). An episode's first show (the short cut, on the station clock) is 2.1-2.5 minutes on the air and 2.8-2.9 from GO to the paper (median per bot and episode; nine shows in ten end within 173.7 s). *Curious* gets 2 things coming true a show (reds and multiball, median), 15-19 s apart (median gap), *Chaos* 4 a show, 11.3-12 s apart. **Is one aimed shot enough?** Of the cradle-and-flip shots the bots took at a lit red on the air, 67-100% put it on the air (171 shots by *Curious* and *Chaos*), and 94-100% of those that reached the red.

Every bot show reaches the closing line and the paper; a drain after the third stand-by ball signs a show off early, in 0 of 24 first shows per bot and episode. The rehearsal takes 20.4-39.8 s (median per bot and episode; 90th percentile 25.2-40.6 s); in it the bots rang the cowbell at a median of 11.8-30.7 s from the first press. Ball life (mean) is 33-36 s for Flailing, 48-56 s for Late beginner, 51-59 s for Tracking, 59-62 s for Curious, 58-65 s for Clean and 60-71 s for Chaos. While the cast covers a wrong sound, the ad-lib pays 1,948-7,510 listeners a show (bot means, shows with a cover). The bots get 3.7-5.5 outlane saves a show (means per bot and episode). The bots launch blind, so none of these numbers include a skill shot.

**The paper is checked against the show.** `tools/paper-check.mjs` rebuilds every number and sentence on the morning paper (the dare and twist lines included) from what the player saw during that show (events, banners, the score log and the cue log) and flags any claim the show does not back. On all 288 first shows: 73 untrue; on all 288 later shows: 90 untrue.

**The closing line** was reached in all 288 first shows and ran 22.5 to 36.6 s (10th to 90th percentile, per bot and episode); the median show had 1-4 things back on the table for the curtain call. It was at most 25% of a show's listeners (90th percentile). Ball search fired 0 times in all bot shows.

**Show length with every line** (Clean bot, 8 shows per episode): 425 s on the air for Episode 202 and 575 s for Episode 201 (medians). A missed cue runs its whole clock and a hit ends it at once, so a show runs shorter the better it is played.

**The director's show dares and twists** (later shows; a first show has neither). Bots made the dare in 8 of 48 shows (*Flailing*), 15 (*Late beginner*), 18 (*Tracking*), 20 (*Curious*), 13 (*Clean*, which never hunts orbits or lanes) and 18 (*Chaos*). By dare, made of set, all bots: KNOCK then DOOR OPEN ×4 4/16, 25 PHONE rings 3/14, four in a row 10/16, two BACK TO BACKS 10/35, FOOTSTEPS three times 15/38, 90 s without a drain 17/32, two jackpots 13/27, 150 turns 4/42, A-I-R twice 7/32, three orbits 9/36. The twist was called in 96-100% of shows (per bot and episode; a show already on its stand-by balls by then gets none) and paid on average: Gold Strike 3,028, Sponsor's Minute 3,971, Studio Audience 7,318, Cave-In 6,000 (2 of 3 targets found), Double Time 5,038, The Chase 7,355 (2.3 of 3 found), Fire Watch 2,955 listeners. Fire Watch came up in 33 of the 144 Episode 201 shows.

**Fun audit** (the same 288 shows, first 180 s of each). A second counts as dead when nothing happens in it: no hit, no rollover or spinner, no lit cue and no line playing. The median show has 16-22 dead seconds in 180, its longest dead stretch is 10-14 s (median; 90th percentile at most 18 s), and stretches of 4 s or more come 1-1.2 times a show. Counting lines as nothing, *Tracking* has 35-37 quiet seconds of 180 and *Late beginner* 31-37. **Named combos** per later show for *Tracking* and *Late beginner*: Quick Draw 1.1-1.5, Back to Back 0.4-1.6, Round Trip 0.1 (means). **FOOTSTEPS** pays 1.2-2 times a show (all bots, means) and relights an outlane SAVE 0-0.3 times; the WIND MACHINE turns 59-101 times a show (medians) and starts 20-43 sounds a show, at most 3 in any one second (90th percentile).

## How the show is made

The cast is 308 recorded lines (ElevenLabs voices; the game plays the files and makes no calls to ElevenLabs). 96 of them are only heard if you set something loose: 71 covers for a wrong sound and 25 alternate takes for a scene with the cow, horse or storm on. Measured by `tools/voice-proof.mjs` (Chromium decodes every line) and `tools/show-sim.mjs`:

- **How fast the cast covers, in a browser:** **610 ms** (median; 712 ms at the 95th percentile) from your shot to the first sound of the cast covering it, measured on 128 wrong hits in headless Chromium with real audio decoding and Web Audio playback (`tools/cover-browser.mjs`, software GL on a 4-vCPU cloud machine). By design the wrong sound plays alone first, for 0.55 s or its length if shorter; past that pause, playback adds 56 ms (median; 116 ms at the 95th percentile), the breath at the start of the recording included. The baseline: in this entry's first version, the same kind of line generated live with ElevenLabs' fastest streaming voice took 272.8 ms on average (217 ms median, 30 lines) to its first audible sound, measured from a server (`script/dead_air_baseline.json`). That is a lower bound (no browser decode, no network hop to the player, the line already written), and a live line would add it on top of the same pause.
- **The same in simulated shows** (stubbed audio playing the game's own audio schedule, with each cover line's first audible sample decoded in Chromium): from the shot that puts a red on the air to the first audible sample of the cover line, on the audio clock: 600 ms median, 650 ms at the 95th percentile (708 covers in 288 simulated bot shows). The wrong sound effect itself has the first 550 ms. The cover lines for the lit red target are decoded while the cue is lit, and a wrong sound during a line stops the line.
- **How close the caption highlight is to the voice:** the lit word follows the ElevenLabs character timestamps of each recording. Checked against an independent ElevenLabs Scribe transcript of the same files (199 lines, 2,158 words where both agree on every word): 19 ms median error, 60 ms at the 95th percentile. Spread evenly over each clip it would be 206 ms median and 1,044 ms at the 95th percentile. Played from the first sample instead, the highlight would run 120 ms early (median); lines start 30 ms before the first word.
- **Waveform check:** the first timestamped word sits 29 ms (median) from the first audible sample of the file.
- **Table sounds** are made in code (no recordings, no voice service): each hit is a few milliseconds of bright noise for the strike, a sine that drops fast in pitch through a soft saturator for the weight, and a filtered rattle or ring; `tools/sfx-mix.mjs` renders each through the game's own mixer in Chromium and measures it. The table ducks 12 dB under a line so the cast stays on top.
- **How the recordings were made:** the generation scripts are in `tools/elevenlabs/` and are never run by the game: `voices.py` (designs the cast's voices from `voice_specs.json` and saves their IDs), `gen_lines.py` (every script line with character timestamps, voice IDs in `script/voices.json`), `gen_sfx.py` (sound effects from `sfx_prompts.json`), `stt.py` (the Scribe transcripts used for the highlight check) and `audio_qa.py`. They read the key from the `ELEVENLABS_API_KEY` environment variable; no key is in the repo.

The credits carry the same numbers as a short card.

**Loading** (`tools/load-test.mjs`, Chromium, cold cache, network throttled with CDP to 10 Mbit/s and 40 ms): play-ready (first frames drawn, title live) in 3.7 s and 2.9 s in two runs; the page `load` event at 0.57-0.61 s; 460 kB fetched before play-ready. Audio streams in the background in show order (6.5 MB in the first 45 s) and never blocks anything: a line not loaded within 0.7 s plays as caption only. In the first 45 s of a show some lines were late, and the first line started 82-88 ms after Space.

**Build:** 1,239 kB of JavaScript (374 kB gzipped), 11.8 MB of audio, 13.4 MB in all.

**Physics** (`tools/sim-test.mjs`, `tools/stuck-scan.mjs`): the table steps at 960 Hz. 10,000 random shots at up to 6 m/s, half of them with the up-post raised: 0 tunnels. The cradle-aim table reaches all 20 scoring objects it aims for on purpose. 3,159 balls dropped at rest on a 1 cm grid over the playfield: 0 stuck spots with the post down, 0 with it up. 1,981 more dropped on a 4 mm grid around the flippers with nobody flipping for 8 s: 0 came to rest on the flipper tips or between them with the post down, 0 with it up (1,972 drops; the post kicked 1,088 resting balls back into play), so ball search never has to step in.

**Browser checks** (on `npm run build:test`; the public build has no test hooks). `tools/check.mjs` plays both episodes in Chromium, switches shows, reloads mid-show and resumes: no page or console errors. `tools/paper-flow.mjs` ends shows and checks that the paper never traps the player, that a flop unlocks A Rough Night and that a second show skips the rehearsal. `tools/newcomer.mjs` plays the first 90 s of each episode like a newcomer at 1280×720 and 1920×1080 and screenshots every second. `tools/flow-check.mjs` starts with Space and with the GO button, checks the backglass, lets the rehearsal cowbell pass, checks that the paper ignores input for 2 s and that Space never restarts, that **AGAIN** goes straight to air, that a stray hit only rattles a red (and blinks its arrow) while an aimed shot puts it on the air, that the paper prints the dare and twist, drains, reloads and resumes, and cradles a ball to check the shot guide. `tools/resume-check.mjs` plays 60 s, reloads, presses R and reads the page: the show comes back as the show it was (a first show gets no later-show dare) with no demo text left on it.

## The first story on the air

In an episode's first show the first minute on the air is forgiving: until one story has come true there, a lit red takes any hit or a ball rolling within 5 cm of its face. In the director's-cut bot runs a story was on the air within 60 s of GO in 24 of 24 / 24 of 24 first shows of the flailing bot (median 42.5 / 51.3 s from GO; its rehearsal alone takes about 40 s) and 24 of 24 / 24 of 24 of the aiming bot (median 28.4 / 38.3 s). The same seeds with and without the forgiving minute (tools/show-sim.mjs, SEED0=3000): flailing bot 16 vs 11 of 16 (Pine Cone Station) and 16 vs 11 of 16 (The Lost Mine) inside 60 s of GO; aiming bot 16 vs 14 of 16 and 16 vs 16 of 16. After the first story every red takes an aimed shot again.

## Frame rate on software GL

`tools/perf-d.mjs` runs the test build in headless Chromium on SwiftShader on a 4-vCPU cloud machine (drun daytona-large), the previous build (v2-19) and this one one after the other on the same host (2 pairs per window size; means over the pairs, each run in numbers.json). A frame is a new picture of the table. Why it was slow (`tools/trace-d.mjs`, `tools/var-e.mjs`): SwiftShader runs 16 rasteriser threads, which use the whole 4-vCPU quota; a picture costs its GL fill plus the compositor re-blending every page layer over the changed table at the screen's full resolution. This build keeps the table's pixel count fixed across window sizes (pixel ratio x sqrt(1366x768 / window area): 0.43 at 1366×768, 0.31 at 1920×1080), keeps animated parts out of the cached layer, draws the name plates and pictograms into one 2D layer at the screen's resolution while the names show (redrawn only when they change; a CSS transform carries it with the view; with a ball live the GL atlas draws the pictograms, as the extra layer cost play about a sixth of its pictures), drops the view's shake jitter (it moved the whole studio layer), the blurred title-card shadows and the half-rate rung (with the 40 Hz pacing it capped the table at 20 pictures a second), and no longer reads a pixel row back every 4 s (the READ-usage warning).

| | v2-19 1366×768 | this build 1366×768 | v2-19 1920×1080 | this build 1920×1080 |
|---|---|---|---|---|
| title | 14.8 fps (median frame 50 ms, 90th percentile 91.7 ms) | 29.2 fps (median frame 16.7 ms, 90th percentile 75 ms) | 13.3 fps (median frame 66.7 ms, 90th percentile 108.4 ms) | 16.4 fps (median frame 41.7 ms, 90th percentile 108.3 ms) |
| play | 19.4 fps (median frame 50 ms, 90th percentile 66.6 ms) | 31.1 fps (median frame 16.7 ms, 90th percentile 66.7 ms) | 15.6 fps (median frame 50 ms, 90th percentile 100 ms) | 18.4 fps (median frame 50 ms, 90th percentile 133.3 ms) |
| closing | 17.9 fps (median frame 50 ms, 90th percentile 83 ms) | 29.6 fps (median frame 17 ms, 90th percentile 75 ms) | 13.8 fps (median frame 75 ms, 90th percentile 108.5 ms) | 18.1 fps (median frame 58.5 ms, 90th percentile 100 ms) |
| longest frame at the paper | 75 ms | 183 ms | 200 ms | 125 ms |
| pixel ratio in play | 0.43 | 0.43 | 0.43 | 0.31 |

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

