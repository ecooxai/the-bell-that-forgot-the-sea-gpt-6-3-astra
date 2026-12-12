# The Bell That Forgot the Sea

Original 3D anime party adventure. Keep code, geometry, art, sound and story original to this project. Do not import artwork or other projects. Third-party code dependencies are declared in package.json. Work from the project root and check git worktree list and git status before changing branches. Preserve local work. Keep generated bundles, raw captures and test profiles out of git.

## Files

- src/game and src/hud own the deterministic simulation, story, HUD and gameplay input.
- src/types.ts is the shared contract. src/ferry.ts is the geometry contract between navigation, rendering and camera ray tests. Coordinate any changes with the other systems.
- src/world, src/world.ts, src/maps.ts and src/renderer.ts own the visual scene and renderer.
- src/main.ts and src/shell own initialization, camera, title, settings and synthesized sound.
- src/gallery.ts and gallery.html provide the separate animated GLB gallery. Source generators live under tools and public/media is a generated directory.
- public/showcase.html and public/showcase.css present the films and downloads. Update tools/film/showcase.mjs to regenerate the HTML. Run npm run media in a full Git clone for the generated downloads.
- tools contains measurement, testing and delivery scripts. See agent/continue.md and agent/status.md for handoff.

## Working conventions

Use Node 22.22 or newer and npm ci. Start npm run dev and open http://127.0.0.1:5173/. Run npm run build to typecheck and create dist. Run other tests with node tools/measure.mjs NAME COMMAND ARGS on Linux. Look in tmp/measure/ for timing and one-second host CPU, RAM and child tree RSS. Investigate unexpected loads and runs over five minutes. Preserve real captures and actual elapsed minutes for the release reel.

WebGPU is the default. Check explicit player consent for WebGL and avoid silent fallback. The initial renderer resolution is 900 by 1200 with CSS dimensions halved when the viewport width is under 900. Test both orientations. Keep the player save when switching graphics. Check load and different endings after save migrations. Archive previous agent/status.md and agent/continue.md in agent/archive before a new session.

Reserve the shared GPU for one test at a time with flock -w 180 tmp/gpu.lock node tools/measure.mjs NAME COMMAND ARGS. For npm test use flock -w 180 tmp/gpu.lock npm test. Avoid overlapping other project browser jobs. Keep the lock outside the measurement so waiting is excluded from test duration.


## Release checks

Keep light-weight source metadata in agent/evidence. The source branch is gpt-6.3-astra-legendary-rpg. Static output and generated media belong on the separate gh-pages branch. Source builds use a clean snapshot and copies of the corresponding media. Rebuild GLB animation exports and the gallery cache key after character motion changes. Keep credited and clean variants distinct. Check the public revision, download hashes and clips with tools/verify-pages.sh and tools/verify-media.mjs. Only publish to an authorized destination.

Exercise the campaign, navigation and migration tests plus appropriate browser checks. For the ferry validate both directions, the first touch beside the envelope and applying the lower-deck save. Exercise the Keeper from a chest approach and hold tactical pause while switching characters. Review the optional island camera, first-contact spell targets, dialogue close-ups and the explicit backend failure paths on small and large layouts. The camera and renderer diagnostics in the development server are excluded from production. Keep scores scoped to the revision and route actually assessed.

## Media integrity

Keep source and media revisions separate. The tools/film scripts combine procedural game shots with real timestamped development captures. Store the source revision, command events and measured duration of each shot. Do not change the historical clock when regenerating overlays. Preserve raw and credited copies of downloadable media. Review both 60-second cuts. Verify the static release by checking each public file against its expected hash. Keep runtime performance measurements distinct from fixed-step film rates.
