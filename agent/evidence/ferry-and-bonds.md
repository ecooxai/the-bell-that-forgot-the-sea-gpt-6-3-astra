# Companion choices and lower ferry

These are developer regression checks against the integrated local working tree on 12 December 2026 UTC, after iteration 07. The last independent rating was 86/100 for the playable chapter. These checks do not assign a new score or certify the final hosted revision. They cover gameplay, saves and controls. The camera, mesh and HUD integration also draw on the other contributors’ work in progress.

## Normal-clock browser checks

Chromium ran the default WebGPU application at the local development address without debug parameters, simulated time, game actions injected into the page or state edits. The scripts used visible controls and touch input. The bond test also used P, L and Escape. The phone resolutions describe browser emulation. The times include startup, reloads, interaction and screenshots, excluding waits for the shared GPU lock. These are process durations, not first-play estimates. See ferry-and-bonds.csv for individual host CPU, host RAM and process-tree RSS samples at approximately one-second intervals.

| Start UTC | Run | Viewport | Clock time | Peak process tree | Checks passed |
| --- | --- | --- | --- | --- | --- |
| 01:05:33.797 | bondUI | 900 × 1200 and 390 × 844 | 41.061 s | 1,412 MiB | Earned legacy bonds, two defensive choices, reload, use of both wards and event log |
| 01:12:33.217 | ferry-ui-fresh | 390 × 844 | 38.644 s | 1,443 MiB | Fresh Wedge, chart point on ramp, save and resume there and at mooring, leave note, walk back to Itsuki |
| 01:13:17.706 | ferry-ui-legacy | 844 × 390 | 22.652 s | 1,433 MiB | Old schema 1 manual save, Line, new marker, note, lower save, reload and walk back |
| 01:13:44.211 | ferry-ui-reunion | 900 × 1200 | 46.360 s | 1,480 MiB | Return from Glassreed Walk with Toma rescued, Spread, changed letter, lower save, reload and walk back |

The ferry runs opened Orders, selected a formation and closed Orders. All → Map → Lower ferry sent the party down the sloped gangway. The fresh run first tapped halfway down the painted gangway on the map. The target was calculated from the chart’s screen transform. Menu → Save → Save here wrote the manual slot. Reopening the application and choosing Continue restored the party. Saving again allowed a read-only comparison of all three party coordinates in browser storage. All coordinates matched exactly. In the fresh route Nagi’s saved position on the ramp was x 1.3823, z 21.4007. Reopening the mooring returned the written note or the two-cushion reply. All → Map → Itsuki then brought up the scribe’s conversation on the upper quay.

The bond run opened P → Ren → Talk, chose The first door, then P → Mio → Talk and chose Breathing room. Both choices displayed their benefits and alternatives first. After reload the party still had 513 XP and the same health of 36, 263 and 124. Ren’s Hold Fast gave Nagi 18 barrier. Mio’s Homecoming on herself gave her 18 barrier. The party records and L event log reported both. The two offensive choices, their effect conditions, and all four combinations were separately checked in deterministic tests.

## Fixture provenance

The fresh route needs no fixture. Other routes import Playwright browser storage captured during the team’s earlier independent walkthroughs. Only the origin is remapped for local testing. Storage snapshots and raw images stay in the test workspace. The scripts accept BOND_PROFILE or FERRY_PROFILE to specify equivalent local profiles. The bond UI script expects the same XP and health as the original Post profile. The legacy run requires a schema 1 Quay manual save. The reunion run needs a rescued Toma and a party near the south gate of Glassreed Walk.

| Run | Original profile | SHA-256 |
| --- | --- | --- |
| bondUI | tmp/review2/release06/post.json | a52a85b2d72fac327b8f6645955b765170611814ef59b4f2398b7e5019eba711 |
| ferry-ui-legacy | tmp/review/public/quay.json | 3282ca995ce082dc5479f380ac094e5267c42989c07c235cedae8301bb212fde |
| ferry-ui-reunion | tmp/review2/release06/reeds.json | 3355bbfae4ecfe6ccd02029ca8f00800895078b0593afde1b778b69e17e9a237 |

The scripts are tools/verify-bonds-ui.mjs and tools/verify-ferry-ui.mjs. Their local stage captures are in tmp/bond-ui and tmp/ferry-journeys under fresh, legacy and reunion.

## Deterministic simulation checks

These use public gameplay commands at 30 ticks per second, with additional fixtures for individual spell conditions. They perform no browser rendering and do not predict player reading speed.

- tools/verify-ferry.ts ran three leaders in three formations in both directions. Every party paused with an active mooring order partway down the ramp and resumed from a serialized save. Each also resumed at the lower dock. Descent took 161 to 174 ticks and ascent took 168 to 176 ticks. Including 135 targeted group moves, the test checked 26,175 body sweeps with a largest single height change of 0.0780 scene units. The final run took 1.362 seconds. An initial assertion incorrectly expected a valid diagonal to cross water. The corrected regression includes that supported route and a shorter diagonal through the gap. Earlier formation probes found a small corner cut when steering and separation pushes were combined. A guard now checks their total movement. The normal browser runs preceded this final defensive check.
- tools/verify-navigation.ts checked 261 continuous routes, 48 clipped corners, a near-tangent approach and the first encounter. It took 0.734 seconds.
- tools/verify-campaign.ts left the letter before learning Toma’s name. After his rescue it read his personal reply twice and confirmed one journal entry with no extra experience. The chapter test completed eight fights, every ending and the afterword visits. The process took 1.262 seconds.
- tools/verify-bonds.ts checked deferral, permanent choices, old schema 1 and 2 stat rewards, save validity, interrupt timing, focus costs, cooldowns with and without the flute, targeted wards, revival, the three-charge cap and ending callbacks. It took 0.271 seconds.
- Crossing variants, save migration, and the active-combat save tests passed in 1.409, 0.336 and 0.438 seconds respectively.

## Further review

Check both map orders and direct ground taps while looking down and back up the ramp. The normal browser cases above test map targeting. The camera contributor’s separate tools/verify-landing.mjs uses the development interface and a manually advanced clock for ground-ray checks. Staged art captures and those clock-stepped camera checks are separate from the normal browser runs. The ferry adds one continuous elevation change on Kite Quay. It does not provide stacked walkable floors, new combat encounters or an additional campaign area.
