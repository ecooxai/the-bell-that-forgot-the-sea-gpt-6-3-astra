# Iteration reviews

Numbers are project-specific working assessments, not independent ratings. Times use the UTC clock from the start on 2026-12-11 at 22:54:31. The actual build, integration and story checks are recorded separately. Each reel uses the recorded elapsed minute, with original captures retained under tmp/iterations during editing.

| Round | First capture UTC | Elapsed minutes | Score | Findings and next changes |
|---|---|---:|---:|---|
| 01 | 23:03:50.867 | 9.33 | 13/100 | Hardware WebGPU renders original hero heads and a scene blockout. Settings fit the phone view. Models are incomplete, title spacing overlaps scenery and gameplay controls are still pending. Restage the three travelers, finish bodies, add audio and integrate the HUD. |
| 02 | 23:16:46.929 | 22.27 | 40/100 | All three travelers have animated bodies. The harbor gained its sky, ships and tiled ground. The score is playable, and the initial browser consent tests passed. Temporary scenery and pending HUD work still prevent a full player journey. Finish the scene, integrate controls and check the adventure through normal input. |
| 03 | 23:22:53.751 | 28.38 | 52/100 | First functional HUD, tactical interactions and map navigation. Desktop browser tests exercised touch and keyboard commands, dialogue, saving, pause and spell targeting. Concurrent GPU testing and auto-reload caused intermittent failures. Serialize tests and disable automatic reload while measuring. Further scene, performance and long-session verification are pending. |
| 04 | 23:35:01 | 40.50 | 70/100 | Independent review snapshot of the four-area candidate. An actual Story route reached all four endings and optional encounters. The reviewer identified a moving target problem during tactical pause, overlapping labels and repeated ending compositions. The second public candidate incorporates fixes and new epilogue scenes. The initial review does not validate every later change. |
