# Public Firefox interaction check, 12 December 2026

The [release 09 game](https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/) served `b115ba9baa5bbb66215ebdf6424a63cb5609a94f`. Its `assets/main-B3Whqq3m.js` matched the frozen preview at SHA-256 `49c24f0ad9544141d9ff7bd815e3021e2e36a3236f4db104be7a30dc471798d4`.

Playwright Firefox 162.0 under Linux Xvfb reported “llvmpipe, or similar”. WebGPU was disabled in the test profile and WebGL was available. Each journey showed WebGPU unavailable with zero WebGL context requests. Choosing **Use WebGL 2** started the 900 × 1200 title. The game remembered the choice on reload. No uncaught or console errors occurred on the passing routes. These are desktop tests with emulated touch and normal game time. They do not measure physical phone or hardware GPU performance.

## Inputs and outcomes

- **Lower ferry** at 390 × 844, initial 900 × 1200 canvas displayed at 450 × 600. Continue the earned return trip with the note already written. Select Nagi, press M and tap the chart at (7.2, 21.6). A raw touch at (292.01, 473.13), 7.6 CSS pixels above the envelope label, walked Nagi from (7.04, 21.59) to (10.30, 22.46) without opening dialogue. Tapping the letter opened the handwriting. Continue, manually save and reload. All three positions were identical, including Nagi at (10.63, 23.15), and the note flag persisted. Enter on the focused envelope reopened the handwriting.
- **Lower Post** at 900 × 920, portrait 480 × 640 through Settings. Continue after Tide on Voyage, rank 3 and 143 XP. Press 4, M, Moon lamp, then 4 and target Post warden A. Y sent only Nagi to gold. Ren and Mio kept their attack orders. Queue Red Thread on A and press Space. Three +18 ward labels appeared, with an eight-second timer consistent with capture at 0.733 simulation seconds. The cue disappeared. Events showed Counterseal held followed by Red Thread. Load the first-contact battle slot, select Ren, use Bellbreaker on the Wax light and press Space. Events showed Stamp interrupted. The cue and mark cleared with zero barrier and zero ward time on all three heroes.
- **Courier** at 900 × 920, portrait 480 × 640. Continue the earned two-promise ending. Read epilogue, Visit the harbour, Post office, Travellers, Back, Travellers and Replay. Ume lowered her gaze and lifted it again. Ren looked down, then toward Mio, who turned to him. Nagi was absent. Replay returned to Postmarked tomorrow. After a reload with Camera motion off, Ume and the pair held their poses. Two full-screen captures at least 2.25 seconds apart were byte-identical for each visit. The [prior exporter comparison](../evidence/courier-afterword.md) covers the six exported motions.

## Reproduction

The adjacent script verifies the SHA-256 of each private Playwright profile under `tmp/review4`, remapping only the origin. The files are `slopeA/slope.json` from the gangway return, `lean/before.json` from the Quay journey followed by mail lift choices 1,1,1,1 and Tide 3,1,1,1, and `afterB/epilogue.json` from the release 05 Bell save with both offensive promises. It reads manual saves after UI actions. Captures, profiles and one-second measurements remain outside Git.

~~~bash
export PLAYWRIGHT_BROWSERS_PATH="$PWD/tmp/pw" MOZ_ENABLE_WAYLAND=0
for phase in ferry moon courier
do
  flock -w 180 tmp/gpu.lock node tools/measure.mjs "ffaudit-$phase" xvfb-run -a -s '-screen 0 1280x1200x24 +extension GLX' node agent/reviews/firefox-release09.mjs "$phase" || exit 1
done
~~~

| Check | Seconds excluding lock wait | Mean / peak host CPU | Peak host used MiB | Peak tree RSS MiB |
| --- | ---: | ---: | ---: | ---: |
| Ferry | 39.692 | 77.2 / 93.4% | 19534 | 1678 |
| Courier | 45.239 | 61.4 / 86.6% | 18926 | 1792 |
| Moon | 41.438 | 71.6 / 99.3% | 19656 | 1521 |

The initial ferry run (35.544 s) stopped on an overly strict navigation check. Firefox revalidated the document with HTTP 304. The retry accepted 304 on reload and verified the loaded scene, slot contents and controls. The initial Moon run (27.450 s) expected every ward to remain untouched. At +1.067 simulation seconds, all three “+18 ward” labels were on screen. Nagi, Ren and Mio had 18, 7 and 18 remaining respectively, with 7.667 s left for each. Ren had guarded a hit. The repeat checks the award and remaining time separately.
