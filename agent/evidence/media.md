# Films, art and distribution

Both 60-second films use an independent, native-size layout for portrait (1000 × 1200) and landscape (1600 × 1000). Original files carry short captions and the same score as the credited copies. The latter reserve a black 108-pixel strip containing the 40-pixel creator name, capture minute, team and tools. Captures are timed from 2026-12-11 22:54:31 UTC. The displayed 3.50 hours is the work elapsed when mastering began on 2026-12-12 at 02:24:45 UTC. Later verification and deployment took additional time.

## Shot list

| Time in seconds | What is on screen | Source |
| --- | --- | --- |
| 0–3 | Title | a9e83eea, actual game scene |
| 3–5 | Island camera | c39f0de, coastal orbit |
| 5–10 | The walk down and back up the ferry ramp | c39f0de, recorded map orders |
| 10–12 | First iteration card | First title frame |
| 12–25 | Fifteen chronological captures | [Original timestamps and checksums](milestones.json) |
| 25–30 | Final iteration cast | a9e83eea, moving camera with the live rigs |
| 30–33 | Glassreed Walk | a9e83eea, world camera |
| 33–38 | Ren’s permanent promise and Nagi’s ward | a9e83eea, real companion and skill controls |
| 38–45 | Gold seal, party barrier, Glass Rain and Crosswind | eb0e47f0, earned save and real command buttons |
| 45–48 | Align the harbor light | c39f0de, two turns of the lamp and the answering lights |
| 48–53 | The Keeper | a9e83eea, world camera |
| 53–60 | Sails and title | a9e83eea, earned ending save and title |

The film advances game time at 1/24 second per export frame. The underlying game ticks at 30 Hz. Camera choreography and scripted browser commands supply the shots, including a real route on the gangway and three verified 18-point barriers at local frame 58 of the gold segment in each cut. Per-shot source revisions and the recorded positions and orders are in the [film manifest](films.json). The ferry lamp sequence follows writing a line and rereading the letter. Two actual right-turn actions align the beam. The film uses the sails decision. Later acting changes to the separate courier afterword do not appear in that sequence.

## Checks

- FFmpeg and FFprobe decoded both sizes and both versions. Each has 1,440 H.264 frames at 24 fps, limited-range BT.709 YUV420p, 60.000 seconds of video and stereo AAC at 48 kHz. Audio measured −19.2 dB average and −1.7 dB peak. The two encode passes took 61.391 and 86.762 seconds. Decode checks took 10.053 and 12.091 seconds.
- The download page includes 35 separate media files with contextual labels. On release 09 Chromium and Firefox 162.0 decoded both formats and the 20-second cast turntable. Browser checks cover native controls, no autoplay, keyboard focus order, the gallery link, the GPU-unavailable panel and unloaded image previews at 1480, 844, 390 and 320 CSS pixels. Those focus checks took 8.367 and 20.634 seconds. Firefox ran with WebGPU and WebGL disabled for this page check.
- A clean source archive of 7368ec8 restored all 35 files from the locally assembled media tree, compared checksums, restored zero on repetition and preserved an intentionally changed file. That isolated check took 8.346 seconds. Browser profiles and intermediate captures stay outside source control.

See the [media hash catalog](../media-manifest.json), [cast metadata](../model-manifest.json), [capture workflow](../../tools/film/README.md) and [one-second measurements summarized by run](timings.csv).
