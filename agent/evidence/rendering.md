# Browser and renderer checks

These tests measure the game in Chromium on a shared Linux laptop. They do not represent a guaranteed frame rate or a physical phone test.

## Release ac036d0

The source tree was extracted from the committed revision for a production build. The build completed in 3.546 seconds. Local production shell checks passed in 11.659 seconds and the matching public GitHub Pages revision passed in 13.578 seconds. The four forced-device failure tests passed in 8.461 seconds. A missing WebGPU API, a null adapter and an explicitly rejected device request each produced zero WebGL context requests before a user action. A simulated WebGL initialization failure made zero WebGPU adapter requests before consent. All four paths then reached the title on the chosen alternative.

The performance run used the same physical Intel UHD Graphics 620 via the Intel Vulkan profile for both backends. The script selected graphics through Settings, reloaded, started play, then sampled browser animation callbacks after warmup. Each trial used five seconds at rest followed by five seconds of ordinary keyboard movement in Kite Quay. The numbers reflect frame scheduling, including unrelated host pressure. They do not measure physical display presentation. Additional measurements would be needed to compare hardware.

| Renderer | Buffer | Idle callbacks/s | Moving callbacks/s | Moving p95 interval, ms | Host CPU mean |
|---|---|---|---|---|---|
| WebGPU | 900 × 1200 | 59.6, 45.3, 38.5 | 59.6, 39.7, 46.4 | 16.8, 66.7, 50.0 | 50.6% |
| WebGL 2 | 900 × 1200 | 52.2, 36.8, 39.3 | 34.5, 33.5, 37.4 | 83.3, 66.8, 66.6 | 59.2% |
| WebGPU | 480 × 640 | 60.0 | 60.0 | 16.7 | 35.2% |
| WebGL 2 | 480 × 640 | 56.6 | 56.8 | 16.8 | 43.0% |

## Following development iteration

The camera orbit diagnostic uses an instrumented development build. It measures CPU-side work and browser animation callbacks. The first activation of a new area took 370–455 ms for geometry construction and rendering. The new destination card paints before that work and fades after arrival. Players can skip it immediately or turn camera motion off.

| Area | Visible draws | Triangles | Orbit callbacks/s | p95 interval, ms |
|---|---:|---:|---:|---:|
| Kite Quay | 28 | 178,052 | 60.1 | 19.1 |
| Glassreed Walk | 37 | 155,768 | 59.5 | 20.3 |
| Sunken Post | 35 | 117,580 | 45.1 | 60.6 |
| Hollow Belfry | 28 | 123,760 | 48.5 | 51.6 |

Each area sample lasted 4.2 seconds on WebGPU at 900 × 1200. Host CPU averaged 75.2%. The busiest individual application function in the sampled CPU profile accounted for 1.73% of ticks. The results do not isolate the underlying cause of the longer frame intervals. The anti-aliasing switch provides a reversible choice without changing the resolution. Two short WebGPU moving samples recorded 44.1 and 55.8 callbacks/s with anti-aliasing off and 45.6 and 37.9 with it on.

A 33.365-second lifecycle test changed graphics four times, revisited all four areas in each pass and checked reduced motion. It retained one visible canvas and one scene root. The backend reported the same geometry and texture counts at every corresponding area visit. On the last three WebGPU returns, the JavaScript heap measured 21.15, 21.46 and 21.66 MiB after collection. Backing storage remained at 48.86 MiB. This short check found no large accumulating allocation. It does not establish long-session memory stability.

Conversation checks reached the scribe and ferryman by normal interface actions. Speaker positions remained above the dialogue panel across 900 × 1200, 390 × 844, 320 × 560, 844 × 390 and 1366 × 768 views. WebGPU and WebGL both passed.
