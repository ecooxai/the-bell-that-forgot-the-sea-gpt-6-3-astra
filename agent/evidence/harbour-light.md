# Setting a bearing at the lower ferry

Gameplay source `8d4b68bbbef95ad1a2e5750b9a8913717e275e38`, 12 December 2026. The optional scene uses the existing mooring, envelope camera and dialogue controls. The lamp, brass quadrant, five bearings and rail light use the chapter’s own geometry and materials.

## A fresh journey

1. Begin a voyage. Press **4** and **M** and choose **Lower ferry** on the chart. Fold the letter back, then approach it again. The original two actions are still available.
2. Write on the back. Nagi’s reply keeps one **Continue** button. Its hint points back to the letter. Close it, then reread the note.
3. **Continue** still closes the note. Choose **Aim the harbour light** instead. The beam starts two notches left of a pair of brass marks. Press **1** twice for the left stop, then **3** to leave. The unfinished bearing resets.
4. Reread and aim again. Press **2** twice. The hood turns on its pivot. At the twin marks, the light on the opposite rail answers. The text describes each position and confirms the match, including when camera motion is off.
5. Close the line, save and reload. **Continue** returns to the lit mooring. Rereading the note preserves its text and offers only the original close action. After Toma returns, the letter changes as before. A player who skipped the lamp can still set it there.

The only stored addition is `story.flags.harbourLight`. Bearing lives in the open dialogue. A solved light remains steady after a load. No hero, reward, route, combat or ending condition changes.

## Checks

The last fresh Chromium run used ordinary taps, keyboard input and the game clock on the local development server, with no injected state. The hint and close button were readable at 390 × 844 and 844 × 390. After reloading from the manual slot, the full party returned from the landing to Itsuki. A separate early pass inspected the quadrant at 320 × 568 and 900 × 1200 too. These are desktop viewport checks. Physical phone performance remains untested.

The fresh run captured the first-write hint at 02:19:33 UTC, left stop at 02:19:39, aligned light at 02:19:42 and restored light at 02:19:49. Side and rear views showed clearance between the instrument, envelope and ordinary party approach. A separate close orbit around the party exposed an existing background skiff across the camera at one angle. That issue was handed to the environment owner. The default ferry interaction did not require that angle.

The campaign regression runs the same journey with the optional light skipped and solved. Each path cleared eight battles, reached rank five and verified all four endings. The solved path compares the whole story before and after setting the bearing, checks unchanged units during the action, saves, continues and verifies the flag and Toma’s reply after his rescue. The ferry regression covered all three leaders and formations, 135 group moves, 26,175 body sweeps and two older save schemas.

A separate local component check advanced the lamp at 1/60 second per step. Across 180 updates the rail light pulsed twice with motion enabled and zero times with reduced motion. Both ended lit. A new instance loaded in the solved state stayed lit for 120 updates with no pulses. These are deterministic checks, independent of browser frame rate.

~~~bash
node tools/measure.mjs harbour-campaign node_modules/.bin/tsx tools/verify-campaign.ts --harbour-light
node tools/measure.mjs harbour-default node_modules/.bin/tsx tools/verify-campaign.ts
node tools/measure.mjs harbour-ferry node_modules/.bin/tsx tools/verify-ferry.ts
node tools/measure.mjs harbour-final-check node_modules/.bin/tsc --noEmit
~~~

The solved run writes separate local fixtures in `tmp/ending-fixtures-lit`. Browser runs held the shared GPU lock outside the timer. One-second samples include host-wide CPU and used memory. The last column is peak process-tree RSS.

| Run in execution order | Seconds | CPU mean / peak | Peak host MiB | Tree MiB |
| --- | ---: | ---: | ---: | ---: |
| Early framing, saved voyage | 35.606 | 60.5 / 91.7% | 19527 | 1451 |
| Initial type check | 1.285 | 65.0 / 80.4% | 19508 | 210 |
| Default campaign trial | 1.652 | 45.7 / 46.5% | 19946 | 192 |
| Solved campaign trial | 1.995 | 55.8 / 61.6% | 20056 | 173 |
| Fresh journey with clue | 48.754 | 38.5 / 74.3% | 19721 | 1443 |
| Clue type check | 1.148 | 61.7 / 73.4% | 19474 | 51 |
| Solved campaign | 1.860 | 48.2 / 51.8% | 19516 | 195 |
| Ferry and migration | 1.333 | 47.9 / 53.2% | 19529 | 175 |
| Default campaign | 2.123 | 47.1 / 47.6% | 19541 | 170 |
| Final fresh journey with rail answer | 43.025 | 41.5 / 72.4% | 19891 | 1426 |
| Lamp component check | 1.177 | 60.1 / 61.8% | 19686 | 51 |
| Final type check | 1.201 | 78.1 / 78.4% | 19780 | 216 |
