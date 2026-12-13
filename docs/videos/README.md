# Telo Ride videos

One folder per video, one video per slice of [`docs/detailed-journeys.md`](../detailed-journeys.md),
made by the slice's prompt in [`docs/prompts/`](../prompts/README.md). The text files are the
source; the media is generated from them. Where this page differs from the defaults of the
`creating-videos` skill (edge-tts, burned-in captions, a slide per cue), this page wins: the films
follow the standard of the owner's sibling repository `popkin` (its `docs/videos/README.md`), with
the same tools, effects, transitions and motion, in Telo Ride's own brand.

Rewritten for Telo Ride 1: the slices Telo Ride 1 leaves out (1.2, 3.3, 6.2 and journeys 7 to 27, see [`detailed-journeys.md`](../detailed-journeys.md)) and their files are dropped; the gaps in the numbers are theirs.

| Slice | Video | Runtime | What it is |
|-------|-------|---------|------------|
| — | [Meet Telo Ride](00-meet-telo-ride/README.md) | 2:19 | The pitch, in the arc of popkin's *Meet Popkin*: another evening staring at the wall; meet Telo Ride; one press pairs the bike, and it is remembered; Chrome or Edge from 390 to 1440 px; then what comes next, drawn over the design system's photographs: Race against your ghost, bots or people, Classes alone or together, one progression of XP, levels, stars and unlocks, and a custom workout under Profile; the purpose
| 1.1 | [Frontend workspace](01-1-frontend-workspace/README.md) | 2:14 | One Angular workspace with `api`, `domain`, `components` and `ride` depending one way; lint failing on a wrong import and on Web Bluetooth outside `domain/src/bluetooth/`; Home in the app shell with the TELO Ride lockup and Home current; the design system's tokens and the bundled Barlow Condensed, Inter Tight and JetBrains Mono; Page not found with no current item and Back to Home; Skip to content; the shell from 390 to 1440 px; lazy chunks inside the bundle budget; six behaviour specs on the production build |
| 1.3 | [Test harness](01-3-test-harness/README.md) | 2:14 | The shared Playwright fixture: a fake `navigator.bluetooth` that records every write and pushes notifications, answers for the API, and a ride hub speaking SignalR's JSON protocol, each failing the spec on anything unexpected; `RideHub` with a real SignalR client against the API hosted in memory, refused without a session; a fake clock in every backend fixture and an event probe that never sleeps; Home inside the doubles from 390 to 1440 px; thirty checks |
| 1.4 | [CI and hosting](01-4-ci-and-hosting/README.md) | 2:14 | The API serving the app's build as one origin: a deep link answering the app with the L2-131 headers and `no-cache`, an unknown `/api` address answering 401 ProblemDetails, never the app; GitHub Actions running lint, the production builds and the critical paths in three parallel jobs, green in 1:24; the deploy that migrates before it ships; Home served as one from 390 to 1440 px; thirty-eight checks |
| 2.1 | [Ride a simulated bike](02-1-ride-a-simulated-bike/README.md) | 2:14 | Connect Bike in a development build opened with `?simulate`: an Echelon EX-5s paired with no chooser, then Home; the real `D1` and `D2` frames of the simulated rider's first seconds and a target resistance reported back and clamped; the production build swapping the simulator out, pairing through Web Bluetooth, and its initial bundle at 260.02 kB; Connect Bike from 390 to 1440 px; thirty-one checks |
| 2.2 | [Check browser support](02-2-check-browser-support/README.md) | 2:25 | Connect Bike's Works with list; its alert in a browser without Web Bluetooth, with Try again bringing the pair button back; the secure context checked first and the alert offering the same page over HTTPS; the API in production redirecting plain http with 308 and sending a year of HSTS; Connect Bike from 390 to 1440 px; forty-five checks |
| 2.3 | [Pair a bike](02-3-pair-a-bike/README.md) | 2:25 | One press opening the browser's list for the Echelon service or FTMS, with the hint about the Echelon app; a blocked list named with Try again; the card's name and identifier from what the bike advertises; the subscription and three initialisation writes in order; Pairing… then Paired; an FTMS bike asked for control; the bike remembered, reopening on Home without the list; Connect Bike from 390 to 1440 px; eighty-seven checks |
| 2.4 | [Keep the bike connected](02-4-keep-the-bike-connected/README.md) | 2:25 | The header's bike status from lg, connected and not; the keepalive once a second by the clock; a dropped bike tried every 3 seconds without the list, back with the target first; Reconnect and errors as text; Connect Bike with Bluetooth off; Home from 390 to 1440 px; a hundred and twenty-one checks |
| 3.1 | [Decode bike notifications](03-1-decode-bike-notifications/README.md) | 2:25 | An Echelon's D2 as resistance and D1 as cadence, byte by byte; the frames ignored; FTMS fields read by their flags; speed and power estimated, reported values used as they are; five quiet seconds blank cadence and power; Home from 390 to 1440 px; forty-five new unit tests |
| 3.2 | [Show live metrics](03-2-show-live-metrics/README.md) | 2:25 | Distance, output and energy from each running second, held while paused; unknown values as a dash and distance as 2.24 km; one source for three readout families; a minute on the simulated bike; Home from 390 to 1440 px; twenty new unit tests |
| 4.1 | [Send target resistance](04-1-send-target-resistance/README.md) | 2:25 | The B1 frame; targets clamped to 1 to 32; the acknowledgement timed; the simulated bike reporting the target back; target and resistance kept apart; a level asked for during a drop sent first; an FTMS refusal; Home from 390 to 1440 px; eleven new unit tests |
| 4.2 | [Take over resistance](04-2-take-over-resistance/README.md) | 2:25 | Raise and lower one level, clamped; a nudge from the bike's resistance; a picked level; the plan again at the next segment; nothing by hand with the bike away; the last command's source; Home from 390 to 1440 px; seven new unit tests |
| 5.1 | [Workout engine and ride clock](05-1-workout-engine-and-ride-clock/README.md) | 2:25 | The monotonic ride clock; one tick a second; the plan's segments and state; each level sent at its boundary; nothing while paused; a hidden tab caught up; Home from 390 to 1440 px; twenty-four new unit tests |
| 5.2 | [Class ride screen](05-2-class-ride-screen/README.md) | 2:25 | The class ride at 7:00; the header and its clock; the segment card at 0:00 and 7:00; Power on and under target, Cadence; the stepper before and after the bike reports; the B1 writes; the class request; the bundle budget; 390 to 1440 px; four new specs |
| 5.3 | [Sync the class video](05-3-sync-the-class-video/README.md) | 2:25 | The class ride at 7:00 with its video; the clock leading the video by the offset; the player's options; the drift table; YouTube blocked, the notice and the ride carrying on; the lazy video library; the bundle; the fake player; 390 to 1440 px; four new specs |
| 5.4 | [Pause, leave or finish a class](05-4-pause-leave-or-finish-a-class/README.md) | 2:25 | The class ride paused at 7:00; the clock, the video and the stepper held; Resume from the same second; the bike lost and the alert with Reconnect; the bike back and the level sent again; the app's second beat; Leave to Class Start with no confirmation; the finish at 30:00 and Results; the wake lock and the leave guard; 390 to 1440 px; six new specs |
| 6.1 | [Class catalogue API](06-1-class-catalogue-api/README.md) | 2:25 | The class ride opened from the kept catalogue; the seven classes `GET /api/classes` lists; every class's video, offset, summary, world and plan; the plan rules; one class by its id and `class_not_found`; the public catalogue; the embedded file; the catalogue kept on the device; the ride with the backend answering 503; 390 to 1440 px; eight API tests |
| 6.3 | [Class Start](06-3-class-start/README.md) | 2:25 | 30 Minute HIIT Cardio's Class Start at 1440 px; its facts and ← Classes; what the bike will do and its weighted ~154 W; the video parked at 0:12; the video link and sync; Ride alone chosen and the group option that says why not; Start class into the ride; a locked address back to the library; 390 to 1440 px; seven behaviour specs |
| 28.1 | [Decide the backend](28-1-decide-the-backend/README.md) | 1:43 | ADR 0037: what the backend does and what Telo Ride 1 leaves out; the requirements that already chose static files and a record on the device; no backend, the class ships with the app; which slice removes which part; Home unchanged from 390 to 1440 px |
| 28.2 | [Remove races](28-2-remove-races/README.md) | 1:43 | Telo Ride 1 has no races: the four race addresses answer page not found; Home with its greeting and Classes door alone and a header without Race; the World and its courses kept for riding the class; `/race` from 390 to 1440 px; the checks green again |
| 28.3 | [Remove group classes and live races](28-3-remove-group-classes-and-live-races/README.md) | 1:43 | Telo Ride 1 is always solo (ADR 0038): a class card with no group chip and Class Start with one button; an old group link, `?session=…`, riding the class solo with Pause, no board and no hub connection; the hub client and SignalR gone from the app, and the hub, sessions, bots and race results gone from the backend; Class Start from 390 to 1440 px; the checks' real numbers |
| 28.4 | [Remove sign-in and progression](28-4-remove-sign-in-and-progression/README.md) | 1:43 | Telo Ride 1 has no account (ADR 0039): a new browser on Connect Bike with no sign-in; the header without streak, level or XP, Profile with two rows and every class open; a class ridden to its end with no request but the catalogue, no cookie and no XP on Results; feedback, the custom workout and the backend's accounts, progress and rides gone; Home from 390 to 1440 px; the checks' real numbers |
| 28.5 | [Remove Home, Profile and the class library](28-5-remove-home-profile-and-the-class-library/README.md) | 1:43 | Telo Ride 1 has four screens and no menus (ADR 0040): the class at `/` with no navigation in its header; Connect Bike, the class, the ride and Results side by side; `/classes`, `/profile` and `/settings` as page not found with "Back to the class"; what the app now decides with no Settings; the class from 390 to 1440 px; and the checks' real numbers. |
| 28.6 | [Remove the marketing application](28-6-remove-the-marketing-application/README.md) | 1:43 | Telo Ride 1 is one application (ADR 0041): what left the workspace with the `marketing` application; the projects that are left, `ride` on five libraries with `world` kept for Ibiza; Connect Bike, the class, the ride and Results unchanged; the class from 390 to 1440 px; and verify's steps before and after, with the checks' real numbers. |
| 28.7 | [Wordmark](28-7-wordmark/README.md) | 1:56 | TELO RIDE 1 on every header (L2-172): the lockup close up, with RIDE 1 in signal orange and one image named "Telo Ride 1"; Connect Bike, the class, the class ride, Results and page not found under it; every title, Connect Bike's messages and the manifest saying "Telo Ride 1"; the class from 390 to 1440 px; at 360 px the class keeping the words and only the class ride down to the mark; and the six new specs failing first, then verify. |
| 29.1 | [Connect Bike](29-1-connect-bike/README.md) | 1:54 | Connect Bike as designed (L2-011): at rest, with the offered bike, one button and the works-with list; the card looking for bikes nearby while the browser's list is open; the bike picked there pairing, then paired with a check; the class half a second later with the bike connected; the screen from 390 to 1440 px; and the ten new specs, three failing first, then verify. |
| 29.2 | [Say why the bike cannot be reached](29-2-say-why-the-bike-cannot-be-reached/README.md) | 1:43 | Connect Bike saying why (L2-008, L2-009, L2-012, L2-018): Bluetooth off, with Try again bringing the pair button back; a browser without Web Bluetooth sent to Chrome or Edge; plain http offered the same page over HTTPS; a chooser a policy blocks and one that fails, with Try again opening the list again; the alert from 390 to 1440 px; and the ten new specs, five failing first on the new component's icon, then verify. |
| 30.1 | [The one class](30-1-the-one-class/README.md) | 1:56 | The one class shipped with the app (L2-080, ADR 0042): Intervals to the Beat at `/` with its words and its 33-segment plan; the class ride's clock and cards at 5:30, in the recovery the course's plan has there; the class that breaks a rule, not offered, with Reload; what the change removed, and another class's address as page not found; the class from 390 to 1440 px; and the seven new specs, all failing first, then verify. |
| 28.8 | [Host as static files](28-8-host-as-static-files/README.md) | 1:56 | Telo Ride 1 as static files (L2-149, L2-009 AC2, ADR 0043): the host's configuration as the build carries it, with the fallback to the app, the L2-131 headers, a year of HSTS and the cache rules; the class ride opened by its address and an unknown address as page not found, from the production build; what the specs prove here and what a person checks on the real host; the backend removed whole; the class from 390 to 1440 px; and the seven new specs, all failing first, then verify. |
| 30.2 | [The Class](30-2-the-class/README.md) | 2:12 | The Class at `/` in the place of Class Start (L2-019, L2-084, L2-173, ADR 0044): the header's bike status as a link to Connect Bike, the parked video and the class's words; "Start class" or "Connect your bike"; "Ride with", the class video or Ibiza Sunset Strip, kept on the device, with the course's still; a browser that cannot draw the course and a video that cannot load; the two rides the one button opens; The Class from 390 to 1440 px; and the fourteen rewritten specs, thirteen failing first, then verify. |
| 30.3 | [What the bike will do](30-3-what-the-bike-will-do/README.md) | 1:46 | "What the bike will do" on The Class (L2-084 AC2, AC3): the card under the video with "~254 W average", the resistance profile and the efforts in words; the figures read from the plan, 253.55 W weighted by time and 17 efforts from 0:15 to 1:15; the profile, one bar for each of 33 segments, as one image named "Resistance profile"; the card from 390 to 1440 px; and the tests that failed first, then verify |
| 30.4 | [The Class by form factor](30-4-the-class-by-form-factor/README.md) | 2:04 | The Class fitted to the screen it is on (L2-171 AC1 to AC3, AC5): one screen with no scrolling in landscape from 1024 px, the video 16:9 in the height left over "What the bike will do" and the details in a fixed column; the column drawn tighter at 1024 × 768, and the video giving up height before the page scrolls in a shorter window; one column on a phone and a tablet in portrait, the start button pinned clear of the home bar; one start button that Tab stops at once; The Class from 390 to 1440 px; and the 37 specs, three failing first, then verify |
| 30.5 | [Open where the rider belongs](30-5-open-where-the-rider-belongs/README.md) | 2:04 | Where the app opens (L2-167 AC1 to AC3, L2-015): a new rider, with no remembered bike and no finished ride, on Connect Bike, and The Class never drawn first; in a browser without Web Bluetooth or on plain http, Connect Bike with its alert; a rider with a remembered bike on The Class with the bike switched off, "No bike" and "Connect your bike"; the bike reconnecting without the chooser as soon as it advertises, and only its name and identifier kept; Connect Bike from 390 to 1440 px; and the tests that failed first, then verify |
| 30.6 | [The Class in a blocked browser](30-6-the-class-in-a-blocked-browser/README.md) | 2:04 | The Class in a browser that cannot reach a bike (L2-008 AC2 to AC4, L2-009 AC1 and AC3, L2-010): for a rider who paired a bike before, the alert under the header that sends a browser without Web Bluetooth to Chrome or Edge, with Copy link and its copied state; on plain http, the alert that offers the same address over HTTPS; in both, "No bike · Connect" and a disabled "Connect your bike" with its line, while the rest of the screen works and the ride's address opens The Class; the alert from 390 to 1440 px; and the tests that failed first, then verify |
| 31.1 | [Class Ride](31-1-class-ride/README.md) | 2:14 | Class Ride as designed, at `/ride` (L2-087, L2-089): the start button as the only way in, with a bookmark or a reload opening The Class; the header at 1440 and 390 px; the segment card, the stepper and Power on target, 39 W under and 38 W over; nothing scrolling on a phone on its side; a ride in Ibiza in the video's box; the ride from 390 to 1440 px; and the tests that failed first, then verify |
| 31.2 | [Pause, lose the bike, leave or finish](31-2-pause-lose-the-bike-leave-or-finish/README.md) | 2:19 | The four ways a class ride stops (L2-091 to L2-093): paused at 5:30 under "Paused" with Resume in the header; the lost bike's alert with Resume and the stepper off and Leave in reach above it; what the bike is sent when it is back; the course held still in Ibiza, where the alert says the ride is paused; The Class after Leave and the result after 20:00; the lost bike from 390 to 1440 px; and the tests that failed first, then verify |
| 31.3 | [When the video or the bike falls short](31-3-when-the-video-or-the-bike-falls-short/README.md) | 2:19 | The class goes on short of something (L2-088 AC4, L2-014 AC3, L2-135 AC1): the notice under a video that is blocked, fails, or has not played for ten seconds of the ride; the FTMS bike set by hand, with the stepper disabled and its notice under the bike panel; the bike asked for control once and written nothing after; both at once without scrolling; the bike set by hand at four widths; the 21 specs' first run and verify. |
| 37.1 | [The course in the video's box](37-1-the-course-in-the-videos-box/README.md) | 2:19 | A ride in Ibiza opens Class Ride at once (L2-175 AC1 and AC3, L2-174 AC1 and AC6, ADR 0047): two seconds after the start button with the clock running and "Loading Ibiza Sunset Strip" over the still; what is fetched and when; the course in the video's box with the rider alone and no video player; a course 45 seconds late with the rider 306.7 m up the road; what went with World loading; the course at four widths; the 4 specs' first run and verify. |
| 37.2 | [Placed by the clock](37-2-placed-by-the-clock/README.md) | 2:25 | The clock places the rider through a ride in Ibiza (L2-174 AC2, AC4, AC5, AC9 and AC10): the renderer's report at 0:00, 0:30, 2:30 and 3:05; the same road with no cadence and at 120 rpm; the camera nearer on the grid; the rider's metre held while paused and with the bike lost; no frame through 90 hidden seconds; the same figures on Class Done as with the class video; the first effort at four widths; each spec with its rule taken away, and verify. |

## What every video is

- **Narrated.** A warm voice explains what is on screen. The voice is Kokoro-82M from Hugging Face
  (`onnx-community/Kokoro-82M-v1.0-ONNX`), run locally with `kokoro-onnx`: free, no key, read from
  the Hugging Face cache or downloaded once into `.cache/kokoro`. The voice is `af_heart`;
  `"voice"` in `narration.json` picks another. No paid or hosted speech service.
- **Set to boom bap.** A beautiful boom bap instrumental from Pixabay Music plays from the first
  frame to the last, turned down under the voice and up between lines. See [Music](#music).
- **No captions by default.** Nothing is burned into the picture. `captions.vtt` is written beside
  the MP4, so a player can show captions to someone who needs them; `--captions` burns them in when
  a video asks for it.
- **Branded.** Every frame is a Telo Ride frame: the tokens of
  `docs/design-system/tokens/tokens.css` (ink and signal, with panel, bone, blue and gold as the
  app uses them), the TELO Ride lockup and logo mark of the app header, Barlow Condensed for
  headlines and numbers (the wordmark's wide italic) and Inter Tight for words, with JetBrains Mono
  for code, all read from the bundled fonts in `docs/design-system/assets/fonts/` through
  `tokens.css`. The mark sits in the corner of every scene between the opening and the close. No
  other brand's colours, faces or marks appear.
- **Picture-led.** Screenshots of the running app carry the film. A scene holds a headline of two
  to six words with one in the accent colour, a number or a label; it never transcribes the
  narration. A screenshot takes at least 60 % of the width, over a field of a brand colour or a
  photograph of the bike, never a small picture on an empty background.
- **Moving.** Scenes change with designed transitions, on the beat of the music.
- **True.** It shows and says only what the branch does, in the words of `docs/specs/`. The close
  quotes Telo Ride's purpose from `AGENTS.md` word for word, on screen and in the voice.

Format: 1920×1080, 30 fps, H.264 with AAC audio, 60 to 150 seconds, under about 15 MB.

## Folder

```
docs/videos/S-s-slice-name/
  narration.json     the lines, their scenes and the voice                     (written)
  film.js            the scenes: markup and the functions that move it         (written)
  slides.html        the page that plays the film                              (written)
  shots.ts           which states of the app to open and what to save          (written)
  README.md          what the video shows, its run sheet, what it proves       (written)
  script.md          the transcript                                            (written)
  shots/             the screenshots, PNG at double density                    (generated, committed)
  timing.js          the scene grid and the lines in film time, read by the deck (generated, committed)
  captions.vtt       captions in film time, a sidecar file                     (generated, committed)
  S-s-slice-name.mp3   voice and ducked music                                  (generated, committed)
  S-s-slice-name.mp4   the film                                                (generated, committed)
```

A Telo Ride folder is named as the slice's prompt is: `S-s` is the slice's number in
`docs/detailed-journeys.md`, the journey's two digits and the slice's (slice 1.1 is `01-1`), and
`slice-name` the slice's title in lower case with hyphens. Slice 1.1, Frontend workspace, is
`docs/videos/01-1-frontend-workspace/`, with `01-1-frontend-workspace.mp4` and
`01-1-frontend-workspace.mp3`, the same name as `docs/prompts/01-1-frontend-workspace.md`.
`narration.wav` and anything under `.cache/` are never committed.

Shared by every film, in `docs/videos/assets/`:

| File | What it is |
|------|------------|
| `film.css` | The stage: the brand's fields, type, device frames, close-ups and cards. |
| `film-runtime.js` | The clock: scenes on the bar grid, `seek(seconds)`, word rises, wipes, the growing screen, the WebGL aurora and confetti. |
| `film-kit.js` | The moves every film makes: devices arriving, close-ups popping in, counters, fact cards, a terminal for checks no screen shows, the opening and the close with the purpose, the act transitions (a wipe, a push, a zoom through a screenshot) and the brand mark in the corner. |
| `music/` | The tracks and their [credits](assets/music/CREDITS.md). |

## Tools

| Tool | What it does |
|------|--------------|
| [`tools/video-record/`](../../tools/video-record/README.md) | Opens the app in Chromium and runs a folder's `shots.ts`, saving `shots/`. |
| [`tools/video-audio/`](../../tools/video-audio/README.md) | Speaks `narration.json` with Kokoro, fits each line to its scene, mixes the music under it, writes the MP3, `captions.vtt` and the timing the film reads. |
| [`tools/video-build/`](../../tools/video-build/README.md) | Opens `slides.html`, seeks it frame by frame, and encodes the MP4 with ffmpeg. `--check` prints the schedule, `--frame <seconds> <png>` saves one frame, `--captions` burns captions in. |

They need Node with the Playwright copy in `frontend/node_modules` (`cd frontend && npm ci`),
Python 3.10 or later with `kokoro-onnx` and `numpy`, and ffmpeg with libx264 (`FFMPEG_PATH`
overrides). Set up once, from the repository root:

```shell
python3 -m venv .cache/video-venv
.cache/video-venv/bin/pip install kokoro-onnx numpy
```

Then, for a folder:

```shell
node tools/video-record/record.mjs docs/videos/S-s-slice-name
.cache/video-venv/bin/python tools/video-audio/film_audio.py docs/videos/S-s-slice-name
node tools/video-build/build.mjs docs/videos/S-s-slice-name
```

None of them is part of a test run, and CI never runs them.

## Screenshots

- **From the running app, never from the mocks.** `shots.ts` uses the fixtures and page objects of
  `frontend/e2e/`: it imports `test` from the shared fixture in `frontend/e2e/fixtures/`, opens
  screens through the page objects and drives the bike through the fake `navigator.bluetooth`, as
  in every spec; no real Bluetooth adapter and no bike are involved.
- **It is not a test and not a sweep.** `tools/video-record/` only borrows Playwright to drive
  Chromium on its own port (4310, or `E2E_PORT`). It compares nothing and is not run by `npm run e2e` or CI.
- **Every form factor the journey changes on.** Take each key state at 390 px (XS), 768 px (M),
  1024 px (L) and 1440 px (XL), at double density, in the dark theme the app opens in, and one
  state in the light theme where the journey is about it.
- **Close-ups.** Small text is unreadable at 1080p. Save a `detail` (or `detailAll`) shot of the
  region the line is about and enlarge that, instead of zooming a full-page screenshot.
- **Vary the layout.** No two scenes in a row share a layout or a field: headline left and screen
  right, then a full-width browser window, then a phone over a field of signal, then a close-up alone.
  Acts change colour.

## Slides and motion

- **Every pixel is a pure function of film time.** `slides.html` plays live against the MP3 and
  exposes `seek(seconds)`; the builder seeks it frame by frame. Nothing uses CSS animation, CSS
  transition, `setTimeout` or `Math.random()` without a seed.
- **Cut to the music.** The film's grid is the track's tempo, measured with
  `tools/video-audio/tempo.py` (boom bap sits around 85 to 95 BPM, a bar of about 2.5 to 2.8 s). A
  scene is a whole number of bars; cuts, word rises and transitions start on a beat, often on the
  snare.
- **Transitions are designed, and few.** A change of act gets a transition from `film-kit.js`: a
  wipe in a brand colour, a push, or a zoom through a screenshot into the next screen; a phone
  growing into a desktop window is the form-factor scene's own. Inside an act the cuts are hard.
  One flourish a scene is enough.
- **Show the form factors moving.** One scene shows the same screen growing from the phone to the
  desktop.
- **The aurora opens and closes the film** behind the lockup, in ink, signal, blue and gold. It is
  the only shader.

## Narration

- Two sentences a scene is plenty; leave a beat of music between lines. Second person, warm,
  concrete. No filler, no marketing tone. It must make sense with eyes closed.
- The shape: a hook in the first six seconds; the slice on screen (most of the film); the form
  factors; one card for what the tests prove that no screen shows; the close, with the lockup and
  the purpose. A platform slice with little UI films what it made visible: the app shell at each
  width, and the checks it added running, drawn as a terminal of their real output.

## Music

- **Source.** Pixabay Music, search "boom bap": a beautiful, mellow instrumental with a steady
  head-nod beat (dusty drums, warm keys or strings, no vocals), clear enough to be heard quietly.
- **Keep it in the repository.** Save it as `docs/videos/assets/music/<slug>.mp3` and add a row to
  [`CREDITS.md`](assets/music/CREDITS.md): title, artist, the track's Pixabay URL, the date it was
  downloaded and "Pixabay Content License".
- **Mix.** One bar of music alone before the first word, the music about 16 dB under the voice and
  back up between lines, three seconds of music alone at the end, faded out; about −16 LUFS.
- **If Pixabay cannot be reached,** do not synthesise a substitute and do not use a track of
  unknown licence. Build the film with the voice alone and write "Music: pending" at the top of the
  video's `README.md`.

## Check before committing

- `ffprobe -v error -show_entries format=duration:stream=codec_name,width,height <mp4>` gives
  1920×1080, `h264` and `aac`, and a duration that matches the MP3.
- Save one frame per scene with `--frame` and look at each: nothing clipped, small text readable,
  no blank frame, the brand on every frame.
- Add the video's row to the table at the top of this page.
