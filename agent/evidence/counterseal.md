# Lower Post counterseal

Gameplay revision `8ed719502416153c4c6b4f8c51a5989bd7fffe4c`, tested 12 December 2026. The follow-up preview on port 4298 used `eb0e47f01a5cfcadb2783f2624d76618a255da31`.

## Controls and scope

At first contact with the Post warden, tap the named **Hold gold** action or press **Y**. The first selected hero takes the detour, even with All selected. Selecting an individual hero first overrides that choice. The action can also be issued from the target list. An ordinary move onto gold works too. Queue a follow-up order with Shift or Queue. The hero resumes the next order or usual behavior when the stamp ends.

One living hero must stay within the ring for 0.35 simulated seconds, rounded up to eleven 30 Hz ticks. A successful hold cancels the opening stamp and grants every living ally 18 barrier for eight seconds. Equal or stronger barriers keep their original values and timers. A stun or caster defeat cancels the stamp without this reward. Remaining outside red avoids the hit. Entering red at impact still applies the standard 25% extra damage taken by marked allies. The next Wax cast is an ordinary mark. No damage, XP, health, difficulty multiplier or deadline was changed.

Placement searches near the party for solid footing, avoids the red circle and excludes direct charges to the warden. A full 1.4 m radius takes priority, with a 1.1 m alternative in tight terrain. If neither fits, the original stamp remains playable. This is also how a save from a pre-counterseal build continues mid-cast.

## Controlled comparisons

These are simulation seconds using constructed party positions near the Tide pier. The comparisons start from the same first-contact snapshot in each pair. The rank 5 party has equipped keepsakes and trained masteries. Rush uses automatic attacks without steering. Gold sends Nagi with no other change. No party triggered gold by accident in wedge, spread or line. The opening result is measured before post-battle recovery.

| Voyage, wedge | Rush, HP at impact (Nagi / Ren / Mio) | Gold, HP at capture plus 18 barrier each | Rush clear | Gold clear |
| --- | --- | --- | --- | --- |
| Rank 2 | 93 / 124 / 102 | 126 / 179 / 102 | 18.67 s | 14.17 s |
| Rank 3 | 107 / 138 / 116 | 140 / 193 / 116 | 12.50 s | 12.30 s |
| Rank 5 | 142 / 194 / 144 | 168 / 249 / 144 | 10.13 s | 10.17 s |

Nagi reached the ward at 0.73 s. The normal 3.5 s Voyage cast resolves at 3.53 s on this clock. HP observations occur at different moments. Completion times, exposure to a mark and remaining resources are separate comparisons. The prepared party can still clear the fight quickly without using gold.

A separate simulation used unmodified player-earned rank 3 and rank 4 saves after Tide. Rush marked Nagi and Ren. Sending Nagi instead produced three barriers at 0.73 s. Bellbreaker on the Wax light interrupted at 1.23 s without awarding a barrier. Rank 3 finished in 12.53 s with 109 / 110 / 116 HP after recovery on rush, compared with 12.30 s and 140 / 168 / 116 after the hold. These are fixture-specific results.

## Browser checks

The browser test starts with an earned rank 3 save at the Tide pier after the first delivery. The profile came from the earlier Quay route, then travel to the Post and choices 3, 1, 1, 1 at Tide. Only the origin was remapped. SHA-256 of the local Playwright storage file is `f447758a6eace4d8e4347cd0a21e149ea93a6473d29ad689a2048b12f6124159`. Private browser profiles stay out of version control.

Native Intel WebGPU Chromium at normal game speed passed touch checks at 900 × 1200, 320 × 640, 390 × 844 and 844 × 390. The touch action was 44 CSS pixels or taller in all four layouts. Y after selecting Ren queued the named hero. The target list and Orders showed the correct action. After Nagi held gold, the award appeared and the original command disappeared. At 844 × 390 the compact cue overlaps the lower rim of gold. The center diamond and named action remain visible. These are emulated viewports on a Linux machine, with no physical mobile device validation.

The normal-clock production preview on port 4298 at 390 × 844 passed a separate defeat and retry check. Save a paused Nagi order, undo it, load the manual save and confirm the same order and hazard. Turn off automatic attacks, clear all orders and resume. The stamp missed, the cue disappeared and the party fell. Retry restored automatic attacks, no old orders, an unclaimed ring and the full 3.5 s. Tap Hold gold and resume. The counterseal appeared once in Events. The fight ended with 140 / 168 / 116 HP, 189 XP and no remaining hazard or command.

## Reproduction and elapsed times

Run from the repository root. The UI check needs an earned journey in the stated location, or set PROFILE to another matching Playwright storage file and URL to the intended preview.

~~~bash
node tools/measure.mjs gold-counterseal-final node --import tsx tools/verify-counterseal.ts
node tools/measure.mjs gold-counters-final node --import tsx tools/verify-counters.ts
node tools/measure.mjs gold-encounter-saves-final node --import tsx tools/verify-encounter-saves.ts
node tools/measure.mjs gold-saves node --import tsx tools/verify-saves.ts
node tools/measure.mjs gold-type-final node_modules/.bin/tsc --noEmit
flock -w 420 tmp/gpu.lock node tools/measure.mjs gold-ui2 node tools/verify-counterseal-ui.mjs
~~~

The one-second CPU and RAM monitor recorded all runs under tmp/measure. No run exceeded a minute. Lock wait time is excluded.

| Check | Elapsed seconds | Outcome |
| --- | --- | --- |
| Earned profiles, deterministic comparison | 1.342 | Passed |
| Initial type check | 1.017 | Passed |
| Initial touch pass | 24.451 | 320-pixel action clipped by grid sizing |
| Corrected touch pass | 34.469 | Passed, average host CPU 77.9%, peak process tree 1372 MiB |
| Initial controlled comparison | 3.088 | Test expected 0.80 Tactician multiplier, corrected expectation to existing 0.86 |
| Controlled comparison rerun | 2.003 | Passed |
| Earlier counter and encounter saves checks | 0.965 and 0.503 | Detected an explicit undefined field in unrelated live hazards that JSON dropped on reload. Fixed by adding the optional field only to the opening stamp. |
| Existing save checks | 0.418 | Passed |
| Final counter and encounter saves checks | 1.435 and 0.580 | Passed |
| Final controlled comparison | 0.886 | Passed, including partial-hold reload, queue, legacy cast, retry, death, stronger wards and all difficulties |
| Final type check | 0.549 | Passed |
| Production preview save, defeat, retry and victory | 49.533 | Passed, average host CPU 56.4%, peak process tree 1362 MiB |
