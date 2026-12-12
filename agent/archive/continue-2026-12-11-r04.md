# Continue this project

Work on The Bell That Forgot the Sea in WTRuby, in the project/demo3d/gpt-6.3-astra/legendary-rpg-3d directory. Read AGENTS.md, this handoff and the status first. Check git status and worktrees. Preserve concurrent edits and move the previous status and continuation into agent/archive with a date when starting a new session.

The current project uses npm, Vite, TypeScript and Three.js with no external art. Keep all original models, scenery, shaders, sound and story in this project. Use the explicit WebGPU and WebGL controls and the requested fixed canvas. Test with actual desktop and mobile viewport dimensions. Retain real iteration evidence and note what remains incomplete. Run a measured build and the browser checks before publishing.

In development only, append ?debug=1&play=1 to the URL to expose window.aoi and skip the title. The game and renderer can be stepped deterministically by setting aoi.manual=true and calling aoi.frame(seconds). For independent camera captures, use aoi.render(seconds) after adjusting aoi.camera. Use the regular interface for actual player journey tests. Additional scripts live in tools and tools/film.
