# The Bell That Forgot the Sea

Original 3D anime party adventure. Keep code, geometry, art, sound and story original to this project. Do not import artwork or other projects. Third-party code dependencies are declared in package.json. Work from the project root and check git worktree list and git status before changing branches. Preserve local work. Keep generated bundles, raw captures and test profiles out of git.

## Files

- src/game and src/hud own the deterministic simulation, story, HUD and gameplay input.
- src/types.ts is the shared contract. Coordinate any changes with the other systems.
- src/world, src/world.ts, src/maps.ts and src/renderer.ts own the visual scene and renderer.
- src/main.ts and src/shell own initialization, camera, title, settings and synthesized sound.
- tools contains measurement, testing and delivery scripts. See agent/continue.md and agent/status.md for handoff.

## Working conventions

Use Node 22.22 or newer and npm ci. Start npm run dev and open http://127.0.0.1:5173/. Run npm run build to typecheck and create dist. Run other tests with node tools/measure.mjs NAME COMMAND ARGS on Linux. Look in tmp/measure/ for timing and one-second host CPU, RAM and child tree RSS. Investigate unexpected loads and runs over five minutes. Preserve real captures and actual elapsed minutes for the release reel.

WebGPU is the default. Check explicit player consent for WebGL and avoid silent fallback. The initial renderer resolution is 900 by 1200 with CSS dimensions halved when the viewport width is under 900. Test both orientations. Keep the player save when switching graphics. Check load and different endings after save migrations. Archive previous agent/status.md and agent/continue.md in agent/archive before a new session.

Reserve the shared GPU for one test at a time with flock -w 180 tmp/gpu.lock node tools/measure.mjs NAME COMMAND ARGS. For npm test use flock -w 180 tmp/gpu.lock npm test. Avoid overlapping other project browser jobs. Keep the lock outside the measurement so waiting is excluded from test duration.
