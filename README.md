# Bumper '36

**A 3D art-deco pinball table that plays a live 1936 radio western.**
Shoot the sound the director calls and it goes out on the air. Catch the ball and aim it at a lit red one and that wrong sound comes true on the table: a cow walks in, a storm soaks the playfield, the stranger's car becomes a horse, and the cast has to ad-lib around it.
Two real NBC broadcasts from 1936, voiced line by line, and a morning paper that prints the show you actually played.

![The cow comes true: a stray ball only rattles the cowbell, one aimed flipper shot puts the cow on the air and the cast plays along](docs/cow.gif)

*The moment (real time, captured from the game in Chromium): a stray ball only rattles the red cowbell and the banner says to flip the ball straight at it; the player catches the ball, flips it at the bell, and the cow walks onto the air while Jim covers: "Was that a cow? Somebody let the cow in again."*

![The other stories: thunder brings the storm and soaks the table, the hooves turn the stranger's car into a horse, and the siren sends the fire truck in for multiball](docs/stories.gif)

*The storm, the horse and the fire truck (Episode 201's first show, real time, captured in Chromium by `tools/story-gif.mjs`: one shot each, found with the game's own shot finder and played on the live table).*

## How to play

Two real NBC broadcasts of *Uncle Sam's Forest Rangers*: *At the Pine Cone Station* (Friday, May 29, 1936) and *The Lost Mine* (Friday, June 5, 1936). Pick one on the title with ← →.

1. **Launch.** Press **GO** (or Space / Enter), then hold Space and let go. Each episode's first show opens with a short rehearsal (**S** skips it); every show after that, and **BACK ON THE AIR** on the paper, goes straight to air. A first visit opens on Episode 201, *At the Pine Cone Station*.
2. **The rehearsal teaches the trick (about 15 s).** The ball goes in by itself after 6 s and the director calls the red cowbell ("FLIP THE BALL AT THE RED COWBELL"). Your flipper shot rings it and a tin cow walks onto the table while the cast ad-libs; a stray ball only rattles it. Nothing rings it but your flip, and any flip that touches the ball sends it there; after 2 s the **director's mark** catches a ball on a flipper, so even a late press finds it. If you never ring it, it stays lit for the air. The rehearsal doesn't count: the cow is led off before the air, and the switch says so ("ON THE AIR · NOW IT COUNTS").
3. **Shoot the lit sound.** The card names the sound the script needs (KNOCK, PHONE, SIREN...), the director calls it, and its target flashes gold on a clock. Hit it in time and the real effect goes out on the air: listeners up, clean-run multiplier up (to ×5). Miss it and the cast covers the dead air.
4. **Or shoot the red one.** A red target is lit beside the cue (two in an episode's first show), named on the card ("COWBELL → THE COW"). Catch the ball on a raised flipper, then flip it straight at the red: that wrong sound comes true. A cow walks in, a storm soaks the table, the stranger's car becomes a horse, the siren starts fire-truck multiball, and the cast rewrites the rest of the show around it. If no story is on the air 20 s into an episode's first show, the director dares one red and a wide ring lights around it: on your first ball any flipper shot that passes through the ring with nothing touched on the way puts it on the air, and after 8 s the director's mark holds a ball for you to flip at it. From your second ball every red takes a real aimed shot. A story you put on the air with your own aimed shot and no help from the table is a **CLEAN SHOT**: +5,000 listeners and the studio's applause, and only clean shots count toward the wild endings.
5. **Keep the ball up.** Too many drains on the air is dead air. An episode's first show is generous on your first ball (a long ball save, the director's mark, a wide ring around a dared red) and the help fades as your stories land; from the second ball it is gone, and every ball gets the 30 s save a later show has.
6. **Read the paper.** Every show ends with the closing line: the theme swells, every story you set loose takes a bow on the table, and the gold targets light one after another for a last run. Then the morning paper prints the show you played: the headline, what came true, how many cues went out on the mark, and which of the 9 endings is next. From the second show there are two ways to win: **clean** (most cues on the mark) or **wild** (two stories loose and the cues still answered).

An episode's first show plays the **short cut** (6 cues: three to three and a half minutes with the rehearsal and the closing line for bots that keep the ball up, about four and a half for a newcomer who drains four balls and waits to launch, measured in Chromium on software GL, where the show clock keeps wall time down to 4 frames a second); every show after it plays the **director's cut** (four to five and a half minutes on the air); **EVERY LINE** on the title plays the whole script. A show is saved after every cue and every drain; **RESUME** (or R) on the title puts it back on the air.

## Controls

| | |
|---|---|
| Left flipper | Z, left Shift, ←, left mouse button |
| Right flipper | /, right Shift, →, right mouse button |
| Plunger | Space, Enter or ↓ (hold and release) |
| Nudge | X, C, ↑ |
| Start the show | GO, Space or Enter on the title (a stray click there does nothing: clicks are flippers) |
| Skip rehearsal | S |
| Again from the paper | Enter or BACK ON THE AIR, straight to air (the paper ignores every key and click for its first 2 s, and Space never restarts) |
| Pause / mute | P or Esc / N |
| Pick the episode | ← → on the title screen or the paper, or OTHER EPISODE |
| Back to the title from the paper | Esc, TITLE, or a click off the buttons |
| Resume a show | R or RESUME on the title screen |
| Touch | left or right half of the table flips, bottom right corner is the plunger |

## Rule sheet: your first show

- **Gold cue:** hit the target the director calls before its clock runs out: 1,500 listeners × your clean run. Miss it and the cast covers (-1,500).
- **Red:** catch the ball on a raised flipper, then flip it straight at a lit red: that wrong sound comes true (a cow, a storm, a horse) and the cast plays along. A stray hit only rattles it.
- **The dare:** with no story on the air 20 s in, the director dares one red and lights a ring around it; on your first ball any clean flipper shot through the ring puts it on the air.
- **CLEAN SHOT:** a story from your own shot with no help from the table: +5,000 listeners and applause.
- **Your first ball** is the generous one: a long ball save, the director's mark (it holds a ball on a flipper for you), the dare's ring. From the second ball every ball gets a 30 s save and every red takes a real aimed shot.
- **The siren:** when the director calls it, hit it and the fire truck rolls in: multiball.
- **Five balls.** Run out and the show goes on with stand-by balls.
- **The paper:** a celebrated headline needs most cues answered and at most 2 drains on the air; a weaker show's paper says what to do next time.

Rides, twists, named combos, the skill shot and the director's dares (the challenges) start with the second show.

## Later shows: the full rule sheet

- **Cue on the mark:** 1,500 listeners (1,200 for a pencilled-in cue) × clean-run multiplier; raises the centre post for 10 s and relights both outlane kickers.
- **Missed cue** (clock runs out): -1,500 listeners and the cast covers on air. **Drain:** -1,500.
- **Red temptations:** a lit red comes true on one aimed shot, in every show: a ball cradled on a raised flipper for 0.5 s or more, flipped while held or within 1.5 s of letting it go (under 1.5 m/s at the flip), reaching the red inside 2 s with nothing but rubber touched on the way. The cast stops mid-line, the wrong sound plays alone for a beat (0.55 s, timed on the audio clock), and the cast covers live: the cover line is decoded while the cue is lit and scheduled to the sample (see the numbers below). Any other hit on a red only rattles it, and its arrow blinks until the cue ends. If that story is already on the air, the shot is an ad-lib instead. The rehearsal cowbell takes any flip that touches the ball (below); a red the director dares takes an aimed shot or, on your first ball, a flipper shot through its ring (below). Either way the cue's gold target stays lit 3 s more: a hit on it in that time is on the mark as well (STILL ON CUE, it pays and counts as a clean cue, and the story stays on).
- **Ad-lib:** while the cast covers a wrong sound on the air, every bumper and target pays 250 for 12 s. The table drops 20 dB and the music to a quarter under the cover line so it is heard.
- **Wrong sound that comes true:** story, not listeners, except a **CLEAN SHOT** (a fresh story from an aimed shot the table did not help: no bent flip, no director's mark; a shot through a dare's ring is your own), which pays 5,000 with applause and says CLEAN SHOT on its banner; the toy then scores on its own (cow hits, the gallop lane behind the horse gate, a faster wet table in the storm).
- **Balls:** five, as on the 1936 tables, and one more for every three cues over ten (with every line, *Pine Cone Station*'s 28 cues get eleven). Running out gives up to three **stand-by balls**, and that show can no longer earn the clean headline; the third says LAST BALL, and a drain after it signs the show off (OUT OF BALLS: the closing line and the paper, with "Station cut to the closing early"). In an episode's first show a stand-by ball is free and the banner just says ONE MORE BALL; after that every stand-by ball costs 2,500, and the banner and the goal line say so. The paper prints the drains and stand-by balls.
- **Outlane kickers:** both outlanes start every show with a lit kicker (the SAVE inserts beside the outlanes). A ball that rolls into a lit outlane is kicked back up and the banner names the side; a clean cue or the A-I-R lanes relight it, and in a later show a kicker relights itself once a ball, 8 s after it fired. **Centre up-post:** a real post rises between the flipper tips for 15 s with each new ball (45 s in an episode's first show on the air) and 10 s more for every clean cue (up to 25 s). A ball that comes to rest against it is kicked back into play. **Ball save:** a ball that drains in its first 30 s in play comes back (the SHOOT AGAIN insert flashes while it is on), and so does any ball in the rehearsal, multiball and the closing line. An episode's first show starts the first ball's save at 45 s and lowers it 12.5 s for each story on the air (never under 20 s); from the second ball every ball gets 30 s. On the first ball it also adds 20 s at a new scene while fewer than two stories are on the air (half that after the first), lights both outlane kickers with every new ball, relights a kicker 4 s after it fired, and plays slower on the air (85% of the full slope's pull). A ball that comes back from a save on the air has a 5 s save of its own (not twice in a row). Every save holds 2 s past its insert going dark, and in an episode's first show both outlane kickers light as it goes dark and the banner says so (BALL SAVE OVER · KICKERS LIT).
- **Playfield:** bumpers 10, targets 20, lanes 25, cow 50. The real money is the cues.
- **Multiball:** 2 clean cues light the SIREN (4 after the first time); shoot it for fire-truck multiball. Cow, horse and storm all on the air at once start it too (once a show): the studio loses control. During multiball the siren is the jackpot: 2,000, then 500 more each time, × multiplier.
- **Dared red:** in an episode's first show, if no story is on the air 20 s into the broadcast (or only one, at 40 s), the director dares one red ("DIRECTOR'S DARE: HOOVES · FLIP THE BALL AT IT TO PUT THE HORSE ON THE AIR"; hooves first, the red in the middle of the table, then thunder, the cowbell last). He calls it, its arrow flashes, and it stays lit beside every cue until a shot that counts reaches it. On your first ball the dared red is a big target: a ring of 7 cm radius lights around it (the red's face is 3 cm wide), and a flipper shot that passes through the ring with nothing touched since the flip puts it on the air. The flippers never turn the ball toward a dare. Anything else only rattles the dared red, as with any red. In the rehearsal any flip that touches the ball sends it to the cowbell (the flip is turned as far as it takes, and if no path is clear the ball goes straight at it and rings it on arrival within 3 s). If you made that dare with an aimed shot of your own (a held ball, flipped straight at it), he dares the next red 20 s later, until two stories are on the air. In a later show he dares one red at 60 s if nothing has come true yet, with no ring and a light aim (a flip within about 11 degrees of a path to it is bent onto it).
- **Director's mark:** in an episode's first show, 2 s into the rehearsal cowbell, or on your first ball 8 s into a dare with no story on the air yet, the mark catches a ball rolling down a resting flipper (one the red can be reached from), eases it to the spot on that flipper with the best line to the red and holds it for up to 6 s (at most every 8 s). Its insert by that flipper lights 0.8 s after the catch ("DIRECTOR'S MARK · LEFT FLIPPER"): flip that flipper then: in the rehearsal the shot gets the mark's full aim (up to 46 degrees); at a dare the mark only holds the ball, and the shot is yours. Flip before the light and the mark lets the ball go with no help; leave it and the ball rolls on.
- **Extra ball:** a ×3 clean run (once a show) or a new scene (twice a show) lights it at the sponsor orbit (500).
- **A-I-R lanes:** all three relight the kickbacks and pay 1,000 × multiplier.
- **Skill shot** (from the second show): the launch meter has three strength bands, A, I and R, and one is lit gold for each ball (its top-lane insert flashes; a flipper press moves it). Let go of Space with the pull inside the lit band: 2,500 listeners, that A-I-R letter lit and both outlane SAVES relit. The automatic launch and a full pull miss all three bands.
- **Named combos** (from the second show): *Quick Draw*, a cue on the mark within 3 s of the call (1,000); *Back to Back*, two cues on the mark within 15 s (2,000); *Round Trip*, the sponsor orbit straight into a top lane or the gallop lane within 3 s (1,500). Each has its own banner and chime, and the cast's own recorded "All right!" or "Nice work". The paper counts them.
- **FOOTSTEPS:** two brass rollovers in a gravel tray just above the slingshots. Every pass is a footstep on the gravel (25 listeners) and lights the next of 16 footprints; the 16th is **FOOTSTEPS**: 750 and an unlit outlane SAVE relit (1,500 instead if both are lit).
- **Wind machine:** a spinner in the left orbit. Every turn is 10 listeners (20 while the storm is on the air); a crank makes one whir that slows with the drum and blows a gust; crank it hard in the storm and it calls the next lightning bolt early.
- **The director's dare** (from the second show): a few seconds after the show goes on the air the director sets one dare for this show only (7,500 if you make it): four on the mark in a row, two BACK TO BACKS, FOOTSTEPS three times, 150 WIND MACHINE turns, A-I-R twice, three sponsor orbits, two FIRE JACKPOTS, 90 s without a drain, plus one per episode (*Pine Cone Station*: keep the PHONE ringing, 25 hits; *The Lost Mine*: KNOCK, then DOOR OPEN within 10 s, four times). The dares rotate show to show, and a resumed show keeps its dare and twist. The dare shares the goal line under the ball count, and the paper prints whether you made it.
- **The twist** (from the second show): about two minutes into the broadcast the director calls a twist for 20-45 s, also rotating show to show. Three are shared (STUDIO AUDIENCE: bumpers pay 1,000; SPONSOR'S MINUTE: the orbit pays 5,000 and the A-I-R lanes 2,500; DOUBLE TIME: cues on the mark pay double) and two belong to each episode: *Pine Cone Station* has THE CHASE (MOTOR, GEARS and BRAKES flash: 1,500 each, 10,000 for all three) and FIRE WATCH (30 s: the SIREN lights multiball at once and pays 5,000 more); *The Lost Mine* has CAVE-IN (dig out KNOCK, DOOR OPEN and MOTOR UP) and GOLD STRIKE (the WIND MACHINE pays 250 a turn). The paper prints the twist and what it paid.
- **Headlines:** each show has 8 story endings (none, one, two or all three of cow, horse and storm), each in a flop version and a celebrated one, and they follow what went on the air, plus a ninth, **A Rough Night**, printed only for a really rough show (never in an episode's first show, which prints a good-show or story headline instead): under 60% of the cues reached, under 40% of them answered, or half again as many drains as the dead-air limit. A show that misses the celebrated endings without being that rough prints a plain good-show headline ("RANGER SHOW GETS THROUGH THE NIGHT"). Both celebrated routes need 60% of the show's cues reached, half of those answered (on the mark or a red put on the air) and limited dead air: 3 drains per 10 cues in an episode's first show (its first ball's save is long, so its good headlines ask for ball control; 2 in the 6-cue short cut) and 6 in a later one, at least 6 (6 in both director's cuts). **Clean:** no stand-by ball and either 70% of the reached cues on the mark (in an episode's first show, 70% answered, a red put on the air counting too) (at least half the show's cues, 5 at most), or a ×4 clean run with that many on the mark and more than half of the show's cues on the mark. **Wild:** two stories put on the air with clean shots, 3 or more red ones taken, 6 answered, at most one stand-by ball; it has its own headlines ("THE WILDEST HALF HOUR ON RADIO"). A rough show's paper says what the next ending still needs and how close the show came ("4 of 10 on the mark; 5 needed"); a good show's paper puts it as a teaser ("A GOOD SHOW · ONE DRAIN FEWER AND ENDING 8 OF 9 IS YOURS"). A weak show (under half the reached cues answered, or fewer than two on the mark, and nothing on the air) gets an honest headline ("PINE CONE STATION GOES QUIET: SOUND MAN SEEN CHASING HIS OWN COWBELL") and one thing to do next time ("A SHAKY SHOW · NEXT TIME: HIT THE GOLD TARGET THE DIRECTOR CALLS BEFORE ITS CLOCK RUNS OUT"); Enter or BACK ON THE AIR goes straight back on.
- **Ending ladder:** from the second show the title and every paper say which ending is next and what it takes ("NEXT ENDING 2 OF 9: put the red COWBELL on the air (one aimed shot: catch the ball, then flip it straight at the red), then play the rest clean").
- **Storm:** thunder that comes true makes the table wet: less rolling drag, rubber that grips less, hotter kickers. The shot guide switches to the wet table's timings (and in an episode's first show, to the slower table's own dry and wet timings). Some targets can only be reached from one flipper on a given table; cradle on the other and the card says which flipper has the ring ("KNOCK: A RIGHT-FLIPPER SHOT").
- **The closing line (finale, 22-30 s, never cut short):** the closing theme swells and the house lights come up; every story the show put on the air takes a bow on the table at once; then the gold run: the show's own cue targets light one at a time, each for a shorter spell (2.8 s down to 1.5 s), and each one hit pays 1,000 × its place in the run. It can add at most a third of what you had, so it never decides the show.
- The cast never repeats an ad-lib within a show. The line under the ball count always says the next goal (for example "2 CLEAN CUES LIGHT MULTIBALL"; in an episode's first show only SHOOT THE LIT SOUND, or DARE: SHOOT THE FLASHING RED). The ball count is your five balls; an extra ball says SHOOT AGAIN and leaves the count alone.
- The director says a call once and at most once more, 8 s later at the earliest (never more than twice in 30 s).

## Two numbers

<!-- numbers: measured by tools/make-numbers.mjs (numbers.json), written here by tools/make-docs.mjs -->
- **308 recorded lines** of cast, 96 of them heard only if you set something loose (covers and alternate takes).
- **639 ms** (median) from your shot to the cast's first word covering it, in 691 covers over 288 simulated shows (stubbed audio playing the game's own audio schedule; the cover lines' onsets decoded in Chromium).
<!-- /numbers -->

Both numbers are measured by `tools/make-numbers.mjs`, which writes them to [numbers.json](numbers.json). Everything else it measures (bot shows, the paper check, loading, physics) is in [docs/numbers.md](docs/numbers.md).

<!-- perf: numbers.json "perf", measured by tools/perfnums.mjs, written here by tools/make-docs.mjs -->
On a 4-vCPU cloud machine with software rendering (SwiftShader) at 1366×768 the table draws at a median of 20 pictures a second in play (12 for the slowest tenth), 15 in multiball; slower machines switch to a LITE picture and say so.
<!-- /perf -->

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
