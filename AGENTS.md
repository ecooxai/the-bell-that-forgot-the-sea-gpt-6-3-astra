# The Bell That Forgot the Sea

Read [the handoff](agent/continue.md) first, then [status](agent/status.md) and [the original brief](task.md). Keep task.md verbatim. Follow the latest user instructions for timing, permissions and delivery. Preserve previous status and handoff files in agent/archive with the UTC date and release number before replacing them.

## Working together

- Use WTRuby in the existing project. List available models first. Use the latest GPT-6.3 Astra at high reasoning effort for planning, implementation, testing, debugging, art, independent reviews and deployment. Keep the main agent on coordination. Divide ownership by file and assign separate 3D objects to individual contributors.
- Inspect git worktree list, status, branches and remotes. Preserve user changes. Reconcile relevant local and remote source work with the integration branch gpt-6.3-astra-legendary-rpg before starting a model-named task branch. Keep at most four worktrees, with extra trees beside the project. Keep gh-pages separate for built output.
- Create original characters, environments, motion, stories, effects and music within this project. Use clean silhouettes, restrained cel shading and a light blue default sky. Review all sides in motion. No external assets, other projects, generated pictures or art skills. Inspect reference images visually. Keep dependencies declared in package.json. Keep media, profiles, captures, builds and credentials out of source commits. Keep base64 out of terminal output.

## Source map

| Area | Files |
| --- | --- |
| Simulation, quests, saves, controls and HUD | src/game, src/hud and src/types.ts |
| Shared ferry terrain, movement and picking | src/ferry.ts |
| Scene, models and rendering | src/world, src/world.ts, src/maps.ts and src/renderer.ts |
| Startup, settings, camera and synthesized score | src/main.ts and src/shell |
| Animated gallery and downloads | src/gallery.ts, gallery.html and public/media |
| Films and download page | tools/film, public/showcase.css and generated public/showcase.html |

Coordinate changes to the shared contracts across consumers. Regenerate the download page with tools/film/showcase.mjs. Review model changes against the six exported clips and refresh affected GLBs and gallery cache keys. Runtime-only dialogue poses and exported animation take different paths.

## Build and review

Use Node 22.22+ and npm ci. Start npm run dev at http://127.0.0.1:5173/. Run npm run build for type checking and dist. npm test, npm run build and npm run media include the Linux monitor. Wrap other tests in `node tools/measure.mjs NAME COMMAND ARGS`. Reserve the shared GPU **before** starting the timer with `flock -w 180 tmp/gpu.lock` in front of the measured command. Create tmp first. Run one browser job at a time. Keep timings and one-second CPU, memory and process-tree RSS samples in tmp/measure. Investigate abnormal load and jobs over five minutes before repeating them.

- Keep WebGPU first and require explicit consent for WebGL 2. Start at 900 × 1200 with matching CSS dimensions, both halved below 900 CSS pixels of viewport width. Retain portrait and landscape resolution presets. Test backend failure, saving across switches, touch and keyboard controls, narrow layouts and reduced motion.
- Check campaign branches, legacy saves, tactical pause, queued targets, companion promises and afterwords. On the lower ferry verify both directions, tap beside the envelope, save on the slope and try the light before and after rescue. Check the counterseal, Keeper from the chest, View island, close orbit and compact dialogue.
- Use normal player input on a frozen build for independent reviews. Development-only diagnostics can isolate a problem. Keep each score out of 100 tied to the scope and revision checked. Show iteration and score at bottom right in the preview. Reassess after improvements. A passing build alone gives no chapter rating.

## Publication

Keep original and credited media pairs with model and tool names. Follow [the film workflow](tools/film/README.md) and the exact timeline in task.md. Retain real capture times, command logs, source revisions and measured durations. Distinguish capture minutes, mastering hours, session duration, movie frame rate and interactive performance.

Use [the restoration instructions](README.md#restore-the-gallery-and-films) before building the complete site. Keep the manifest and lightweight evidence in agent. Integrate reviewed changes on the source branch and publish the matching clean dist to the authorized GitHub Pages branch. Verify revision.txt, public controls, download hashes and playback. See tools/pages.sh, tools/verify-pages.sh and tools/verify-media.mjs.
