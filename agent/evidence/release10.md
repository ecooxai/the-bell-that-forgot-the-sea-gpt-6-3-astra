# Iteration 10 distribution check

On 12 December 2026 GitHub Pages built [distribution ff01f1e](https://github.com/ecooxai/the-bell-that-forgot-the-sea-gpt-6-3-astra/commit/ff01f1e48d4071fc9eafc36d85d707d73738b87f) from [source caca307](https://github.com/ecooxai/the-bell-that-forgot-the-sea-gpt-6-3-astra/commit/caca30748436e405495112c4f2d5506fc6e0670b). The root game, gallery, film page and download stylesheet matched the production build byte for byte. The canonical [live revision](https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/revision.txt) returned the source SHA. This record was prepared at 02:35:28 UTC, 220.95 minutes after work began on 11 December at 22:54:31 UTC.

The [public download record](release10-files.json) gives each exact URL, SHA-256 and byte count. All 35 files matched the [source catalog](../media-manifest.json), for 222,657,041 bytes across 18 images, six videos, nine animated GLBs and two evidence ZIPs. Each GLB carried six named clips. Each of the four edited films responded to a 2,048-byte range request with HTTP 206, the video/mp4 content type and the expected leading bytes. The reviewer independently matched the hosted hashes against all four fully decoded film files and the ZIP containing 15 development captures, their credited copies and the index. The [shot list](media.md) explains how playback time, capture minutes and work elapsed at mastering differ.

The [independent review](../reviews/2026-12-12-release10.md) rated the playable chapter at 95/100. It covers the tested gameplay revision c39f0de and the two final edits. Release 10 adds the reviewed score to the development preview and to the optional public [preview link](https://ecooxai.github.io/the-bell-that-forgot-the-sea-gpt-6-3-astra/?preview=1). Both production smoke checks verified the lower-right label, WebGPU dimensions, keyboard dismissal, beginning a voyage and the explicit WebGL 2 choice on a browser without WebGPU. Mobile controls were exercised using browser emulation.

After publication an independent 39.510-second browser check started a fresh party, wrote the ferry note, aligned the beam, observed the answering rail and confirmed the solved state after Save and Continue with no additional reward. An existing Glassreed Walk save from public release 09 preserved its rank, XP, currency, peaceful watch, reeds, rescue, letter and companion decisions, with the lamp still unsolved. The [complete fresh campaign](../reviews/2026-12-12-release09.md) was tested on the previous release.

## Timing

| Start UTC | Check | Seconds |
| --- | --- | ---: |
| 02:31:09 | TypeScript and Vite production build | 3.114 |
| 02:31:27 | Local production game | 9.323 |
| 02:31:36 | Production preview of the film page and gallery link | 4.924 |
| 02:31:41 | Source and distribution uploads | 89.808 |
| 02:33:39 | Complete checks of both GitHub branch ZIPs | 23.432 |
| 02:34:03 | Public game | 9.559 |
| 02:34:08 | Restoring an archive and preserving local edits | 6.282 |
| 02:34:13 | Independent public lamp and existing-save check | 39.510 |
| 02:34:13 | Public media byte comparisons and GLB animation checks | 46.318 |
| 02:34:14 | Byte ranges on four direct film links | 3.773 |
| 02:34:53 | Public media player and keyboard checks | 8.843 |
| 02:35:00 | Independent comparison of reviewed and hosted hashes | 0.061 |

These are separately measured jobs. Several ran concurrently. The [timing ledger](timings.csv) includes intermediate failures, process memory and system load measured at one-second intervals.

## Recoverability

At the tested revisions the GitHub source archive contained 220 files and the site archive contained 46. All entries were extracted as streams and compared with Git tree hashes. The clean restoration check matched 35 objects on the distribution branch, populated a fresh archive from the repository, verified it without Git history, repeated the command without rewriting files and refused to replace a deliberately edited fixture. A ZIP-only installation needs the separate media folder for the gallery and films. See the [setup instructions](../../README.md#restore-the-gallery-and-films).

The source branch contains this additional documentation commit after the reviewed build. This receipt and its data leave game code and published assets unchanged.
