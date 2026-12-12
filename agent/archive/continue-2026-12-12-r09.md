# Continue the chapter

## Prompt for the next implementation team

Continue The Bell That Forgot the Sea as an original 3D anime party RPG. Work in WTRuby at /mnt/p3/project/demo3d/gpt-6.3-astra/legendary-rpg-3d or clone the matching GitHub source from ecooxai/the-bell-that-forgot-the-sea-gpt-6-3-astra. Use GPT-6.3 Astra high implementation and independent review agents. Keep the main agent focused on coordination. Read AGENTS.md, task.md as the historical brief, agent/status.md and the dated review reports. Inspect git worktree list, git status and remote branch state before changes. Preserve unrelated local work and keep the generated gh-pages tree separate from source. Archive this handoff and status by date before starting a new session.

Build on the original geometry and procedural music. Add no outside art, models, audio or generated images. Keep WebGPU first, require an explicit user choice before WebGL and preserve the 900 × 1200 initial canvas, half CSS size on narrow screens and selectable resolutions. Keep save migration, touch and keyboard input, tactical pause and reduced motion working. Choose the next substantial improvements from independent feedback. Prioritize distinct encounters, long-lived party choices, stronger emotional staging and physical device validation. Report a defensible score for the scope verified and identify remaining gaps.

Use Node 22.22+, npm ci and npm run dev. Keep tests under the one-second CPU and RAM monitor. On the shared Linux GPU use flock -w 300 tmp/gpu.lock node tools/measure.mjs NAME COMMAND ARGS. Use the normal browser route from the latest review with its documented URL. The localhost-only ?debug=1&play=1 host exposes window.aoi for focused tests. Only use these tests to supplement normal player input. Inspect tools/verify-campaign.ts for the four ending saves and the source GLB exporters for local gallery restoration. Build dist with npm run build. Deploy a clean commit only when authorized. Verify the public revision, real controls, both backends and asset hashes. Update this handoff with actual observations and timing, without promising a hardware frame rate or rating unevaluated builds.

## Media and encounter coverage

After a full clone, run npm run media to restore the exact releases in agent/media-manifest.json. On the source branch keep all captures and generated models outside git. See tools/film/README.md for the recordings and tools/verify-restore.mjs for an isolated source check. Changes affecting an existing scene require reviewing that segment before publishing the next film.

Check the lower Post counterseal with a saved queued order, a hero walking onto gold, a stun interruption and a legacy mid-cast save. Keep the choice optional. Follow agent/evidence/counterseal.md for the earned save route. Preserve real commands, historical frame times and the scope of any review.

## Camera and input checks

The shared ferry plane lives in src/ferry.ts. Keep movement, terrain, projection, picking and HUD positions aligned. Preserve the existing save semantics of companion replies. See agent/evidence/projection-and-input.md for a browser-specific map-label regression and the real save used to verify compact tactical framing.

On Linux the separate Firefox smoke uses the following commands with a running production preview. Set the URL to the root of the correct preview.

~~~bash
mkdir -p tmp
export PLAYWRIGHT_BROWSERS_PATH="$PWD/tmp/pw"
node node_modules/playwright-core/cli.js install firefox
URL=http://127.0.0.1:4296/ MOZ_ENABLE_WAYLAND=0 flock -w 360 tmp/gpu.lock node tools/measure.mjs firefox xvfb-run -a -s '-screen 0 1280x1200x24 +extension GLX' node tools/verify-firefox.mjs
~~~

The browser harness uses genuine saved journeys under tmp/review2/release06. Recreate missing browser states from the input flows in agent/reviews/2026-12-12-quality.md. Do not publish storage profiles. Rebuild the cast as described in agent/model-notes.md. Keep preview score text tied to the latest reviewed build. Record actual elapsed work from the start of each session. When a session ends with major work outstanding, update this prompt and leave a concrete next milestone.
