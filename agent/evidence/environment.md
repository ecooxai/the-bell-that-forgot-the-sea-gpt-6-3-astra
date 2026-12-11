# Development environment

At session start on 2026-12-11 22:54:31 UTC the project path was new. There was no parent repository, remote branch or prior worktree. A single development branch named gpt-6.3-astra-legendary-rpg was initialized. The WTRuby Linux host reported 8 processors, 39 GiB RAM, 35 GiB free on the project volume, Intel Vulkan and an NVIDIA GeForce MX110 with 2048 MiB. Node 22.22.2, npm 10.9.7, Chromium 150.0.7871.114 and FFmpeg were available.

The initial dependency installs took 2.52 and 21.84 seconds. See package-lock.json for versions. The included monitor samples aggregate CPU and RAM for the whole shared system. Its Linux subtree RSS includes shared pages once for each process and excludes GPU memory. Short jobs can complete between samples. These figures are useful for diagnosing pressure, not isolated process benchmarks.

## Initial checks

The Intel profile found a physical Intel UHD Graphics 620 with the Gen9 WebGPU adapter. The NVIDIA profile selected a GeForce MX110 for WebGL but SwiftShader for WebGPU. The mixed EGL profile timed out on this host. Use the Intel profile unless explicitly evaluating NVIDIA WebGL. An emulated phone viewport tests browser layout, not physical phone GPU performance.

The initial camera check on the simplified stage at 900 × 1200 reported 60.1 frames per second with 9 draws and 114,115 triangles. The second sky iteration at the same size reported 56.2 frames per second and 27.3 ms at the 95th percentile with 22 draws and 252,445 triangles. These are short desktop frame-cadence samples, not GPU timing queries. The host was shared and busy.

In the first consent test, the harness disabled WebGPU. No WebGL context was requested until the player explicitly selected the button. Both live backend switches and display sizing at 1366 × 768, 899 × 768, 390 × 844 and 900 × 1200 passed. The first full simulation and HUD playthrough is a separate check.

The first offline score export exceeded the browser download waiting period. A second attempt was interrupted by the live server reloading. Scheduling music in four-second blocks and streaming PCM directly to the recorder completed the 60-second render in 11.51 seconds. The initial proof exported H.264 video and AAC stereo, with a separate 40-pixel white model credit on a black footer. The proof is excluded from release media.
