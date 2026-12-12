# The Bell That Forgot the Sea

A letter washes ashore at Kite Quay, addressed to Nagi and postmarked ten winters ago. Nagi, Ren and Mio follow it across the floating islands of Aoi. The story, stylized 3D models, animation, maps, effects and music are original to this project.

This is a browser party RPG with real-time combat and tactical pause. One self-contained adventure follows three playable travelers through four areas, including an optional route through the Sunken Post.

[Play the chapter](https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/) · [Controls and tactical guide](src/game/README.md) · [Browser measurements](agent/evidence/rendering.md)

Choose **Begin voyage** and speak with Itsuki, the scribe in blue. Select one traveler with 1, 2 or 3, or the whole party with 4. Tap the ground to move. Drag to orbit the camera. Press Space or tap Pause to study enemy intentions. Choose an art, choose its target and resume. The map can route the party to people and landmarks. The log keeps the next objective available.

## Download the cast

Each character is available as an original procedural GLB. The cast showcase includes creator credits. The game itself uses its own live skinned meshes and procedural animation.

- [Nagi](https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/media/models/Aoi-Nagi-GPT6.3-Astra-ChatGPT-WTRuby-ThreeJS.glb)
- [Ren](https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/media/models/Aoi-Ren-GPT6.3-Astra-ChatGPT-WTRuby-ThreeJS.glb)
- [Mio](https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/media/models/Aoi-Mio-GPT6.3-Astra-ChatGPT-WTRuby-ThreeJS.glb)
- [The Keeper](https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/media/models/Aoi-Keeper-GPT6.3-Astra-ChatGPT-WTRuby-ThreeJS.glb)
- [Cast showcase](https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/media/models/Aoi-Cast-GPT6.3-Astra-ChatGPT-WTRuby-ThreeJS-Showcase.glb)

## Run locally

Use Node 22.22 or newer. Run `npm ci`, then `npm run dev`. Open [the development server](http://127.0.0.1:5173/). A secure origin or localhost is required for WebGPU. The title screen offers an explicit WebGL 2 option if WebGPU is unavailable. No backend switch happens without player input.

The drawing buffer is initially 900 × 1200. The CSS canvas has the same dimensions, halved below 900 CSS pixels of viewport width. The visible playfield is centered if a larger canvas extends beyond the browser edges. Open Settings to change resolution, orientation, renderer, anti-aliasing, dialogue close-ups, camera motion or audio. A smaller buffer may help a device that struggles with dense scenes. Saved games and preferences stay in the browser profile. Private windows may discard them.

## Verify

- Run `npm run build` for the TypeScript check and static production output in `dist/`.
- With the development server running, run `npm test` to exercise the shell, responsive canvas, input projection, backend switching and explicit fallback.
- Run `node tools/measure.mjs profile node tools/performance.mjs webgpu 900 1200` to measure a short rendering sample on the current host. Machine load and graphics drivers affect the result.
- The browser harness uses Playwright Core and an installed Chromium. Supply `CHROME_PATH` if necessary. The Linux development host uses the Intel Vulkan driver by default. Select `GPU=nvidia` for the tested NVIDIA WebGL path.

For reproduced CPU tests run `node tools/measure.mjs campaign node --import tsx tools/verify-campaign.ts`. Reserve the GPU with `flock -w 180 tmp/gpu.lock` on shared Linux systems before launching any renderer test. For a deployed site, set URL before running npm test. Development instrumentation is excluded from the production build.

## Creation

The implementation team used GPT-6.3 Astra at high reasoning effort through ChatGPT collaboration subagents, coordinated by GPT-6 Astra Pro. Development ran in WTRuby on Linux. TypeScript, Three.js, Vite, WebGPU, WebGL 2 and Web Audio provide the runtime. Playwright, Chromium and FFmpeg support verification and media production. No outside artwork, audio recordings, model files, generated pictures or pretrained art packs are embedded.

See [iteration notes](agent/evidence/iterations.md), [environment](agent/evidence/environment.md), and [the current status](agent/status.md). The original brief is preserved separately in task.md as historical context.
