# The Bell That Forgot the Sea

**12 December 2026 UTC · Playable chapter, iteration 10**

[Play](https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/) · [Show score](https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/?preview=1) · [Films and downloads](https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/showcase.html) · [Cast](https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/gallery.html) · [Live source revision](https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/revision.txt) · [Next session](continue.md)

The [independent chapter review](reviews/2026-12-12-release10.md) assessed gameplay revision `c39f0de` at **95/100**. The review covers a single adventure with three companions and four regions. The larger goal of a full-scale original anime tactical RPG at 99/100 remains open.

## What you can play

Nagi, Ren and Mio travel from Kite Quay through Glassreed Walk to the Hollow Belfry. A detour to the Sunken Post can recover the charter. The red crane dispatch, Toma’s rescue, mercy and two companion promises change what the party can do or what happens when they return. Four endings each have three short visits.

Combat runs in real time with tactical pause, formations, nine arts and six mastery options. Queue up to five orders per hero. In the lower Post a single ally can hold gold to protect the group. Interrupting the caster or avoiding the stamp also works. The [combat guide](../src/game/README.md) includes spoilers and branch conditions.

The ferry ramp drops 4.68 metres. Foot placement, ground taps and saving follow the same surface. Write on the envelope and reread it to aim the new [harbour light](evidence/harbour-light.md). Five bearings, two brass marks and text directions let the player find the answering light. Solving it stores one flag. Leaving it alone changes no rewards, battles or endings. Reduced motion keeps the answer steady. A close camera looking down on the lower deck now hides the background skiff that could fill the view.

## What was checked

| Scope | Result |
| --- | --- |
| [Independent history](reviews/2026-12-11-initial.md) | First public chapter 62/100, [release 05](reviews/2026-12-12-release05.md) 78, [iteration 07](reviews/2026-12-12-quality.md) 86, early 08 provisional 89.5, release 09 94 and iteration 10 95. Component ratings and [capture milestones](evidence/milestones.json) are separate. |
| [Release 09 on GitHub Pages](reviews/2026-12-12-release09.md) | A fresh Chromium WebGPU Voyage on `b115ba9` used ordinary controls through the promises, peaceful watch, reunion, counterseal, charter, ferrymen, Keeper, courier ending, visits and Replay. Five phases took 403.354 seconds of automation excluding GPU lock waits. Human play length remains unmeasured. [Inputs](reviews/voyage.mjs) and [resource samples](reviews/2026-12-12-review-samples.csv) are retained. |
| [Firefox 162 on release 09](reviews/2026-12-12-firefox-release09.md) | Software WebGL 2, explicit consent, envelope taps, save and reload, Hold gold, queued art, interruption and courier visits passed on the public game. The three runs took 39.692, 41.438 and 45.239 seconds. |
| [Lamp and migration checks](evidence/harbour-light.md) | With the lamp skipped and solved, separate deterministic campaigns each cleared eight battles, reached rank five and exercised four endings. The ferry checks covered 135 group moves and two older save schemas. |
| [Frozen iteration 10](reviews/2026-12-12-release10.md) | A fresh interactive lamp check took 28.705 seconds. A separate rescued-passenger check with reduced motion and close orbit took 43.028 seconds. The [one-second log](reviews/2026-12-12-light-samples.csv) also covers both revised film checks. |

The original [development environment](evidence/environment.md) used WTRuby, Chromium and desktop graphics. Mobile-sized browser layouts and emulated touch have been exercised. Physical phone performance, sustained low-end play and long accessibility sessions remain unverified.

## Releases and next work

The [source branch](https://github.com/ecooxai/the-bell-that-forgot-the-sea-gpt-6-3-astra/tree/gpt-6.3-astra-legendary-rpg) contains the game, tools, documentation and [media manifest](media-manifest.json). The [site branch](https://github.com/ecooxai/the-bell-that-forgot-the-sea-gpt-6-3-astra/tree/gh-pages) carries the static build and generated media. [Restore instructions](../README.md#restore-the-gallery-and-films) cover a full clone and a ZIP checkout separately.

The [two films](evidence/media.md) each run for 60 seconds in original and credited editions. The [shot index](evidence/films.json) records the production clock from 2026-12-11 22:54:31 UTC. Elapsed minutes identify each capture. The credited cuts show 3.50 hours at mastering. Verification and deployment followed. The export rate of 24 fps cannot predict gameplay speed. The [nine GLBs](model-notes.md) contain six clips each. Later [courier gestures](evidence/courier-afterword.md) belong to the live afterword.

A prepared party still clears some fights quickly. Most arenas are flat, the lamp is a short alignment activity, and late equipment and currency choices have limited impact. Allies can overlap on narrow screens. The [next milestone](continue.md#first-milestone) proposes a connected area with elevation, distinct tactical choices and a later consequence. Broader character acting and device testing remain priorities.
