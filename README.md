# The Bell That Forgot the Sea

A letter washes ashore at Kite Quay, addressed to Nagi and postmarked ten winters ago. Nagi, Ren and Mio follow it across the floating islands of Aoi. The story, stylized 3D models, animation, maps, effects and music are original to this project.

This is a browser party RPG with real-time combat and tactical pause. Development is in progress. The scope is one self-contained adventure with three party members and four areas, including an optional route through the Sunken Post.

## Run locally

Use Node 22.22 or newer. Run `npm ci`, then `npm run dev`. Open [the development server](http://127.0.0.1:5173/). A secure origin or localhost is required for WebGPU. The title screen offers an explicit WebGL 2 option if WebGPU is unavailable. No backend switch happens without player input.

The drawing buffer is initially 900 × 1200. The CSS canvas has the same dimensions, halved below 900 CSS pixels of viewport width. The visible playfield is centered if a larger canvas extends beyond the browser edges. Open Settings to change resolution, orientation, renderer, camera easing or audio. Saved games and preferences stay in the browser profile. Private windows may discard them.

## Verify

- Run `npm run build` for the TypeScript check and static production output in `dist/`.
- With the development server running, run `npm test` to exercise the shell, responsive canvas, input projection, backend switching and explicit fallback.
- Run `node tools/measure.mjs profile node tools/performance.mjs webgpu 900 1200` to measure a short rendering sample on the current host. Machine load and graphics drivers affect the result.
- The browser harness uses Playwright Core and an installed Chromium. Supply `CHROME_PATH` if necessary. The Linux development host uses the Intel Vulkan driver by default. Select `GPU=nvidia` for the tested NVIDIA WebGL path.

## Creation

The implementation team used GPT-6.3 Astra at high reasoning effort through ChatGPT collaboration subagents, coordinated by GPT-6 Astra Pro. Development ran in WTRuby on Linux. TypeScript, Three.js, Vite, WebGPU, WebGL 2 and Web Audio provide the runtime. Playwright, Chromium and FFmpeg support verification and media production. No outside artwork, audio recordings, model files, generated pictures or pretrained art packs are embedded.

See [iteration notes](agent/evidence/iterations.md), [environment](agent/evidence/environment.md), and [the current status](agent/status.md). The original brief is preserved separately in task.md as historical context.
