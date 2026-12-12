# The courier's harbor visit

A silent gesture uses the existing visit clock. Ume glances down once. Ren lowers his gaze, then lifts it toward Mio, who turns her head to listen. The line is visible in full, so the gesture has no word cues. Disabling camera motion holds the reflective pose. The first frame after a cut clears the previous head and brow targets, even when the game opens paused.

## Reproduction

Continue a saved courier ending. Read the epilogue and visit the harbor, Post office and Travellers. Watch the first five seconds in each visit. Go back, return to Travellers, replay the ending and load Before the choice. Repeat with Camera motion off. The controls, saves, text, bodies, camera and models are unchanged.

The isolated production build used ef5e23b plus the actor file in this commit (Git blob a005d0be38d44df00fcdac5761cc34df65de26cc). Independent normal input on main-BZFxmXzp.js passed in 78.450 s. Ume looked down at 1.51 s and lifted by 4.66 s. Ren and Mio looked toward each other, Nagi stayed absent, and phone portrait, reduced motion, Back, revisit, Replay and Continue passed.

A separate Chromium WebGPU comparison used the earned release 05 bell save in landscape and the later two-promise ending in portrait. Fixed visit times of 1.6 and 4.3 s and oblique inspection cameras were development checks. Both profiles kept their original lines. Reduced-motion faces held through 25 s. Re-entry differed by at most 1.74 × 10⁻¹⁸ radians. Local captures are under tmp/courier/warm and tmp/courier/verify. Profiles and renders stay out of Git.

The original and revised actors matched on 14,995 sampled frames outside the affected visits. Twelve immediate transitions across three actors cleared the gesture. All 2,313 exporter tracks matched byte for byte across the six motions for four actors plus the three common-cadence runs. The comparison covered 550,504 bytes of sample times and values. No new GLBs were required.

## Measurements

The project monitor sampled Linux CPU, memory and process tree RSS each second. GPU lock waits are excluded. CPU and used memory include concurrent work on the host.

| Run | Seconds | Host CPU mean / peak | Peak host MiB | Peak tree MiB |
| --- | ---: | ---: | ---: | ---: |
| courier-base | 56.873 | 83.0 / 97.6% | 19302 | 1475 |
| courier-warm | 18.791 | 71.3 / 96.0% | 18528 | 1439 |
| courier-pose | 44.640 | 52.6 / 79.2% | 18914 | 1464 |
| courier-verify | 52.931 | 54.5 / 88.5% | 18765 | 1457 |
| courier-build | 1.547 | 55.7 / 62.4% | 18476 | 216 |
| courier-parity | 12.421 | 83.8 / 95.6% | 19546 | 267 |
| courier-compare | 7.205 | 75.1 / 90.8% | 19426 | 266 |

The initial control failed during a split Vite dependency optimization on an incomplete scratch copy and an exact body-yaw comparison. Restoring the missing gallery entry, allowing warmup and measuring face transforms separately cleared both issues. The first parity run required bitwise equality for a recomputed angle. The corrected check uses 10⁻¹² tolerance for poses and retains exact exporter byte comparisons. Neither retry required a renderer or gameplay change.
