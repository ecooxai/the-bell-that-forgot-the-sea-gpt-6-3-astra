# Iteration 08 interaction checks

These are development tests of an original authored chapter, recorded on WTRuby on 2026-12-12 UTC. Small sizes are emulated Chromium viewports. The touch exercise advances the game clock on demand and dispatches browser touch and key events. Separate real-time navigation, save migration and return checks are in [the route report](ferry-and-bonds.md).

## Ground and camera

The four initial viewports were 900 × 1200, 390 × 844, 844 × 390 and 320 × 568. An additional 1280 × 720 projection case checks central clipping. The same camera handles the authored upper pier, inclined gangway and lower deck. It measures the individual party members’ heights before averaging. A pick uses the nearest positive intersection on the finite walkable surfaces, including a test where a ray could hit both decks. Open water below the island gives no order. A drag uses one plane through its anchor so crossing a gap causes no jump.

The first projection pass took 1.191 s for 180 camera positions across five rotations. In an initial wall-clock pause check the camera had less than a thousandth of a world unit of follow interpolation left. The revised camera finishes that interpolation at pause entry. The browser check requires exact equality of the camera matrix before and after selecting a different ally, even when that ally stands on another level.

## A touch near the ferry

At 390 × 844 a pointer at (292.99, 473.84) should move to (10.4, 22.5). The projected label top was at 481.45. Chromium retargeted the click to (292, 482) even after pointer capture. Reducing the prop hit shape did not solve it. The final behavior uses the original pointer location on bare floor, keeps the marker hit shape intact and discards only the extra label click for the same gesture. The next pointer starts clean.

At 01:17:11 UTC the measured 9.246 s regression traversed both levels with taps, verified the near-label point enqueued movement, opened the letter deliberately, wrote a reply and read the same reply through keyboard Enter and an ordinary mouse click. It climbed all the way back up to the main quay. The letter camera kept the envelope and Nagi above the text in each viewport.

## Brass seals

The camera now calculates a frame once when meeting the Keeper and when the viewport changes. It bounds the party, both seals and the Keeper against the available HUD space. It preserves manual orbit and zoom. The 01:09:02 UTC WebGPU check in 5.241 s used the unmodified battle save from the chest approach in the independent iteration 06 route. In all four viewports every actor’s face and body were clear of action buttons, the three enemy labels were visible and tapping seal I queued Bellbreaker. Selecting Ren or queuing the order preserved the exact paused camera matrix. Manual orbit changed it as expected.

## Cross-engine evidence

The iteration 07 production bundle ran in Playwright Firefox 162.0 inside Xvfb using software WebGL 2. At 00:58:16 UTC a 22.529 s ordinary input check denied WebGPU through the browser preference, confirmed zero WebGL requests before consent, chose WebGL, moved by map to Itsuki, completed dialogue, moved by keyboard into first combat and confirmed a manual save contained Red Thread. This was a compatibility run on a software renderer. It establishes no physical mobile or low-end frame-rate guarantee.

## The southern skiff

In the iteration 10 checks, a manual zoom of −650 and three 345-pixel drags to the left at 900 × 1200 placed the west-facing camera inside a passing sail. A ray through the center of the image reached the southern skiff at all 24 half-second samples. Removing only that craft from the draw restored the crew and landing. The original foreground check assumed the center of the island was the orbit target.

Revision c39f0de excludes that distant skiff when the downward view reaches the outlying ferry. The wide island camera still includes it. No change to orbit, zoom, party formation, interaction positions or model vertices was needed. The 5.030 s Chromium WebGPU regression in tools/verify-ferry-camera.mjs exercised the normal view, zoom, the original 4.945 rad bearing, neighboring bearings 4.649 and 5.241, reverse view and entry to the Hollow Belfry. The earlier diagnostic took 8.395 s. Independent player controls on the frozen preview confirmed the repaired orbit.
