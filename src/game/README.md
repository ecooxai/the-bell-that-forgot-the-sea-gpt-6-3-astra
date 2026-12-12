# The Bell That Forgot the Sea

A playable chapter for three companions in Aoi. The campaign has a short critical path through Kite Quay, Glassreed Walk and the Hollow Belfry. The Sunken Post is an optional fourth area. The maps, dialogue, music, art and control glyphs were authored for this project.

## Playing the chapter

Use the current goal to open the journey log. A gold label marks its destination when visible. On larger stages a directional marker points to a goal outside the view. Select a person or landmark to approach. The area map can also issue orders.

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Select | 1, 2, 3 or Tab. Shift adds a member. 4 selects all living members. | Tap a companion or All. |
| Move | Click ground or hold WASD. F approaches the nearest interaction. | Tap ground or a map destination. |
| Observe | Drag to orbit. Use the wheel to zoom and right drag to pan. C centres the camera. | Drag to orbit. Use two fingers to pan or pinch. |
| Plan | Space pauses or resumes. Hold Shift to append an order. H toggles hold. X clears and Z removes the last order. | Use Pause, Queue and Orders. |
| Use an art | Q, E or R prepares an art. Pick a unit or position. Escape cancels. | Tap the art, then its target. Hold a toolbar button to read about it. |
| Inspect an enemy | Right click an actor or open the target panel and select its information button. | Hold a model or use the target panel. |
| Recover | T uses tea on the selected hero. B spends three charges of Refrain during combat. | Tap the cup or Refrain. A fallen ally can be selected from the party bar. |
| Records | M opens the map, J the journal, I the pack, P party records and L recent events. Escape opens the menu. | Use the upper controls or the menu. |

The default Voyage setting expects active commands in later fights. Story allows an idle Mio to heal a wounded companion and redirects some damage from the Keeper into the protective seals. Tactician shortens hostile cast warnings. Orders also has toggles for a slower battle clock, pausing on injury, automatic attacks and pausing at first contact. A pause fixes the camera on its present group. Manual orbit, zoom, pan and explicit recentring still work.

Each hero can queue five commands. Holding ground keeps an ally in place and reduces incoming damage by 15%. Sending a new order releases them. An attack followed by another command lands one hit, then the next order begins. A final attack continues until the target falls or a new order replaces it. Queued arts reserve focus in the order check and spend it only when executed. Cooldown timers and enemy danger circles stop while paused.

Use Glass Rain to mark a group and Crosswind to break the marks. Use Bellbreaker on a caster during a warning. Aftertone interrupts a marked foe. A timed interruption or a broken mark contributes toward Refrain, which restores standing party members. Basic attacks differ by damage type. Inspect the target to see its resistances. When an enemy is outside the view, the enemy panel can still target it.

## Module boundaries

| Module | Responsibility |
| --- | --- |
| ../types.ts and ../maps.ts | Shared contracts and authoring coordinates. North is negative Z. |
| codex.ts | Hero and enemy creation, skills, relics, mastery and resistance data. |
| encounters.ts | Named foe profiles, group behaviour and difficulty modifiers. |
| motion.ts | Exact swept tests against circular solids, visibility, clipped shores and cached path searches. |
| engine.ts | Shared campaign state, progression, equipment, save slots, recovery and travel. |
| persistence.ts | Defensive decoding and migration of the original release schema. |
| campaign.ts and chapters.ts | Dialogue, quest transitions, gates, party bonds, epilogues and afterword vignettes. |
| index.ts | Public Game facade. Runs fixed 30 Hz simulation ticks, enqueues orders, selects targets and resolves actions. |
| ../hud/index.ts | Keyboard and pointer input, pause overlays, audio cues and UI action dispatch. |
| ../hud/scene.ts | Projected labels, tactical orders, targeting and party indicators. |
| ../hud/panels.ts | Interactive map, dialogue, records, journal, orders, saves and accessibility controls. |
| ../shell/rig.ts | Projection, camera controls, paused focus and ending cameras. |
| ../world.ts and ../world/ | Three.js presentation, deployed scene geometry, characters and effects. |

Rendering reads a GameState snapshot. Loads and new games replace the state object. Scene changes increment sceneId. HUD overlays stop the simulation through Game.overlay and leave the player's explicit pause state intact. Application title and settings screens suspend gameplay through the host loop. The simulation uses 30 ticks per second and a bounded catch-up interval. The ending clock can advance independently while combat and quest progression remain stopped.

## Saves

Version 2 uses the existing version 1 key prefix. The manual slot, automatic checkpoint, first-contact snapshot, pre-choice save and chosen ending are distinct. A successful choice writes its own ending so browser reload can return directly to the cinematic. Reading the afterword does not replace the earlier decision or a manual save. A new voyage replaces automatic progress and clears encounter and ending history. The manual save remains available.

The browser stores progress locally on the current origin. A changed domain, browser profile or device has different storage. If the browser refuses storage, the menu reports that only this tab can retain saves. Invalid records are rejected without erasing a different valid slot. The original release's active orders and current stats are preserved during migration. Out-of-combat enemies receive the current profiles. Current geometry is reconstructed to make newly introduced landmarks available.

## Test commands

Run from the repository root with dependencies installed. The legacy-save test requires the original release commit in the checkout history. It extracts the published source only to a disposable folder inside this project.

~~~bash
mkdir -p tmp/legacy
git archive 6781f90d83355182a5da36d1a8be9226108b4666 src/game src/maps.ts src/types.ts | tar -x -C tmp/legacy
npm run check
node tools/measure.mjs navigation node --import tsx tools/verify-navigation.ts
node tools/measure.mjs campaign node --import tsx tools/verify-campaign.ts
node tools/measure.mjs crossings node --import tsx tools/verify-crossings.ts
node tools/measure.mjs balance node --import tsx tools/verify-balance.ts
node tools/measure.mjs saves node --import tsx tools/verify-saves.ts
node tools/measure.mjs tactics node --import tsx tools/verify-tactics.ts
node tools/measure.mjs camera node --import tsx tools/verify-camera.ts
~~~

The campaign simulation uses public Game commands and writes serialized end-of-route save fixtures in tmp/ending-fixtures. The alternate crossings test covers all formations, both peaceful rewards, a one-verse crossing, a deferred rescue and a return visit. A seventh crossing route fights the sentries before finding the orders. It checks the memorial dialogue and one-time reward on return. The balance test creates controlled encounter fixtures to compare three command strategies. The tactics test isolates a single opponent and exercises frozen timers, command ordering, resource limits, interrupt timing, save and reload during a cast, revival, tea and Refrain. These tests use a deterministic simulation clock. They do not estimate human reading or first-play duration.

For browser checks start the development server on port 5173 separately. The tools use Chromium and an opt-in local development interface for deterministic clock stepping. The ending test requires the campaign fixtures. The alternate mobile test discovers the folded dispatch through the map and a physical interaction. Only one heavy browser process should hold the shared test lock at a time on the development host.

~~~bash
flock -w 180 tmp/gpu.lock node tools/measure.mjs gameplayUI node tools/verify-hud.mjs
flock -w 180 tmp/gpu.lock node tools/measure.mjs compactCombat node tools/verify-layout.mjs
flock -w 180 tmp/gpu.lock node tools/measure.mjs mobileRoute node tools/verify-mobile.mjs
WATCH=1 flock -w 180 tmp/gpu.lock node tools/measure.mjs mobileDispatch node tools/verify-mobile.mjs
flock -w 180 tmp/gpu.lock node tools/measure.mjs tableaux node tools/verify-epilogues.mjs
~~~

The host can select an explicit WebGL development renderer with BACKEND=webgl. Independent release walkthroughs are documented in agent/reviews. They exercise the public build without time stepping. Logs in tmp/measure contain command runtimes and one-second host samples. Browser checks are Chromium emulation and do not certify physical phones, other engines, keyboard-only navigation, assistive technologies or sustained performance on other hardware.

## Campaign spoilers

- One recovered verse opens the northern gate. Both verses returned to Ume can free Toma and unlock the shared ending.
- A red crane behind the plum tree contains the guard’s missing orders. Follow the corresponding western posts around the northwestern pool before confronting the sentries. Peacefully relieving them grants the same experience as their encounter. Choose either an opening barrier or a charged Refrain for the final fight. If the party fought the sentries already, their names can be added to the memorial. The memorial grants 12 experience and 6 shells once, with no peaceful-route blessing.
- In the Sunken Post match white paper to the Tide lamp, blue silk to the Moon lamp and red wax to the Wind lamp. Collecting the original charter enables the fourth decision.
- The main choices are to lower Aoi to sea level, sacrifice the courier, share the burden through song or take the city under sail. Each has a distinct tableau and three short return visits. The courier remains absent in her sacrifice branch. Replay and Before the choice remain separate actions.

The peaceful route marks all three enemies as down and credited, removes them from the current area and spends the watch post. The memorial spends the same post. Both rewards also use independent one-time quest flags. On return, world objects are reconstructed from those flags. During automatic approaches to shoreline landmarks, the party temporarily closes formation. Approaching the watch post uses the western causeway to avoid sending a companion into the guard patrol on the opposite side of the pool. This does not change the formation selected in Orders.

This chapter does not cover a studio-scale campaign, hours of branching quests, voice acting, network play, a large world simulation or hardware certification across platforms.
