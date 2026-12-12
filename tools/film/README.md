# Capturing Aoi

The two edits use a fixed 24-frame timeline. That number is the video rate. It says nothing about real-time game performance.

## Inputs

Use an isolated checkout of the intended revision with installed npm dependencies. Keep a local Vite development server available. Production builds omit the camera helper. Start in the project root. Use a fresh empty tmp/reel for a new edit and preserve earlier footage separately.

Run the campaign script to exercise the deterministic story route. It writes the browser save for the final scene into tmp/ending-fixtures. The ending shot uses Continue on this save. The camera shots use original world geometry, game animations and the actual conversation and combat logic. The clean title and HUD takes are Chromium surface captures. Other moving shots are fed to WebCodecs with one timestamp per simulation step and checked for missing frames. Different graphics drivers and browser versions can change the result.

The original development frames are preserved with their times, original bytes and hashes in the published milestone archive. To reconstruct the edit on a fresh machine, extract the archive's ten numbered PNG files into tmp/reel/history. Keep their filenames. The matching index is agent/evidence/milestones.json. Only rebuild that index with tools/film/milestones.mjs on the original capture machine with all source files and their timestamps intact.

## Capture

~~~bash
mkdir -p tmp/reel
node tools/measure.mjs campaign node --import tsx tools/verify-campaign.ts
flock -w 300 tmp/gpu.lock node tools/measure.mjs score node tools/score.mjs
FILM_URL=http://127.0.0.1:5173/ bash tools/film/record-all.sh tall wide
~~~

The score uses the game's own Web Audio instruments and the timing of the edit. tools/score.mjs reads the project at localhost port 5173. The recorder accepts FILM_URL ending in a slash. A separate frozen development server is useful during parallel work. To retake a shot, run its command in the same environment.

~~~bash
flock -w 300 tmp/gpu.lock node tools/measure.mjs retake node tools/film/record.mjs tall quay
~~~

Actual capture time comes from the system UTC clock at each shot. tools/film/credits.mjs contains the recorded start instant for this project. Preserve the original time metadata when rebuilding the original edit. For a future project or a new round, set the start time to the actual new start. The 40 px credit and elapsed minute are rendered in a 108 px black strip. The capture reserves that area for the controls and dialogue.

## Edit and verify

~~~bash
node tools/measure.mjs edit-tall node tools/film/edit.mjs tall
node tools/measure.mjs edit-wide node tools/film/edit.mjs wide
node tools/measure.mjs verify-film node tools/film/check.mjs
~~~

Both clean and credited variants are exported to public/media. Inspect the contact sheets in tmp/reel/checks. Verify the first ten seconds, two-second introduction to iteration one, thirteen seconds of real history, five-second current cast shot, and thirty seconds of game footage. Check the cast's feet, camera paths, labels, interface and ending. The helper validates the full stream, number of frames, dimensions, duration, soundtrack, color format and any sustained black frames. The original soundtrack is mastered into the videos. The intermediate wave file is not a separate release asset.

## Stage

A release build uses the source commit and the corresponding public/media directory. Run tools/stage.sh with a new tag and local port. After testing that preview, check the revision in the compiled directory against HEAD. The optional publication script tools/promote.sh pushes the source and the standalone static branch to the project's GitHub origin. It then checks the revision on GitHub Pages, runs the browser smoke test and downloads published media to compare hashes. Use the script only for an authorized deployment.
