# Continue the chapter

## Copy this prompt

~~~text
Continue The Bell That Forgot the Sea in WTRuby at /mnt/p3/project/demo3d/gpt-6.3-astra/legendary-rpg-3d, GitHub ecooxai/the-bell-that-forgot-the-sea-gpt-6-3-astra, source gpt-6.3-astra-legendary-rpg. List models first. Use only the latest GPT-6.3 Astra high subagents for planning, code, art, tests, review and deployment. The lead coordinates. Read AGENTS.md and agent/continue.md first, then task.md, agent/status.md and the latest review. Inspect branches and worktrees, preserve local work, integrate relevant source updates and start a model-named branch. Limit worktrees to four, all siblings.

Aim for 99/100 across a larger original anime tactical RPG. Extend the connected world with a multi-level encounter where positioning and party choices change later play. Deepen builds and spending decisions. Check compact targeting, character motion, endurance and real phones where available. Preserve saves, explicit WebGL consent after WebGPU, the canvas and resolution rules, touch and reduced motion. Author everything procedurally here without imported art assets, image-generation tools or art skills. Rendered screenshots of this project are allowed for review and showcases.

Follow the latest time instructions. Plan at least two hours and wrap after four, allowing only critical fixes for up to one further hour. Measure CPU and RAM each second, log durations and independently review each iteration out of 100. Keep iterating toward 99. Only report 95 or higher when independent evidence supports it. Publish reviewed source, docs and matching dist on GitHub and gh-pages. Verify public play, hashes, originals and credited copies, including both exact 60-second films with authentic capture times. Archive and refresh the handoff.
~~~

## First milestone

Give the party a reason to take different routes through a fight. One possible addition is a two-level approach from the Post where a split party can protect a delivery while the others clear the upper path. A companion promise could change who helps on the return trip. This is a design proposal. Check the latest independent review and play the existing route before choosing the design.

1. Compare a direct arrival with a party that has completed the reeds. Give each a reason to reconsider its opening orders. Preserve viable interrupt, movement and recovery options. Check whether late equipment or currency choices change the next encounter.
2. Use the [ferry](../src/ferry.ts) as a reference for walkable elevation. Keep rendering, picking, collision, foot placement and saves consistent. Test a near camera across the whole orbit. Inspect ally overlap and ground warnings at 320 × 568, 390 × 844 and 844 × 390.
3. Carry one decision through a return visit and an afterword. Watch the scene with motion off. Verify a pre-change save and both branches before scoring it. Record accessible and physical hardware coverage separately from desktop emulation.

## Reproduce the baseline

In the original WTRuby workspace, check `git worktree list`, `git status --short --branch`, `git branch -avv` and the remote before making changes. Use Node 22.22+ and an installed Chromium. The game runs without generated media. For the gallery and films use [the full clone or ZIP instructions](../README.md#restore-the-gallery-and-films). In a clean checkout run the following from the project root.

~~~bash
npm ci
mkdir -p tmp
node tools/measure.mjs campaign node_modules/.bin/tsx tools/verify-campaign.ts
node tools/measure.mjs lit-campaign node_modules/.bin/tsx tools/verify-campaign.ts --harbour-light
node tools/measure.mjs ferry node_modules/.bin/tsx tools/verify-ferry.ts
npm run build
npm run preview
~~~

From another shell run the smoke test against that server. Pin a different URL if the preview uses a base path. Use a new run name for each Voyage. These five phases carry browser progress through the courier afterword. The [original public run](reviews/2026-12-12-release09.md) predates the lamp. Run [the lamp route](evidence/harbour-light.md) separately with a fresh note and a rescued passenger. The [iteration 10 report](reviews/2026-12-12-release10.md) explains how to use [harbour-light.mjs](reviews/harbour-light.mjs) with the earlier Voyage saves.

~~~bash
export URL=http://127.0.0.1:4173/
flock -w 180 tmp/gpu.lock npm test
name=voyage-$(date -u +%s)
for phase in quay walk post gate bell
do
  flock -w 180 tmp/gpu.lock node tools/measure.mjs "$name-$phase" node agent/reviews/voyage.mjs "$phase" "$name" || break
done
~~~

The Linux Firefox consent test uses Xvfb and Playwright Firefox. Reuse the local browser installation if present.

~~~bash
export PLAYWRIGHT_BROWSERS_PATH="$PWD/tmp/pw"
node node_modules/playwright-core/cli.js install firefox
URL=http://127.0.0.1:4173/ MOZ_ENABLE_WAYLAND=0 flock -w 360 tmp/gpu.lock node tools/measure.mjs firefox xvfb-run -a -s '-screen 0 1280x1200x24 +extension GLX' node tools/verify-firefox.mjs
~~~

The [focused Firefox review](reviews/2026-12-12-firefox-release09.md) used additional profiles earned through normal play. Local browser profiles under tmp/review2 and tmp/review4 stay private. Recreate them via the [campaign route](reviews/2026-12-12-quality.md) and [counterseal notes](evidence/counterseal.md). Use `npm run dev` and localhost-only `?debug=1&play=1` for diagnosis. Compare release behavior again through public controls.

## Delivery

Follow [AGENTS.md](../AGENTS.md), the [cast notes](model-notes.md) and [film recipe](../tools/film/README.md). Keep the 900 × 1200 drawing buffer and matching CSS size at startup, halving CSS width and height below 900 pixels of viewport width. Preserve 480, 1080, 1280, 2K and 4K options in both orientations. Never silently fall back to WebGL.

Keep the first ten seconds for the latest work, two for the first-iteration card, thirteen for real development captures, five for the last iteration and thirty for final scenes. Produce 1000 × 1200 and 1600 × 1000 originals and credited copies with the 40 px white model credit on black, elapsed minutes, tools and measured hours. Preserve historical timestamps across sessions and identify the new session's clock.

Merge reviewed source into the integration branch before running the guarded publisher. Restore or regenerate the matching media and rebuild from the exact commit. Check the [public revision](https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/revision.txt), both rendering paths, gallery, downloads and clips. Refresh [status](status.md) and this prompt with what was actually observed.
