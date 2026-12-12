# Aoi world and model handoff

GPT-6.3 Astra high · ChatGPT subagents · WTRuby · Three.js and WebGPU

## What ships

The game and gallery share the meshes and animation code in `src/world/`. The gallery loads the exported binary models. Each GLB is self-contained, uses metres with Y up and Z forward, and carries its creator metadata. The original contains a character and its rig. The showcase adds a pedestal and a two-sided black placard with white creator text. A ninth GLB stages all four characters together. The matching 20-second turntable is available as an original and a credited copy.

| Original model | Vertices | Triangles | Bones | Run cycle |
| --- | ---: | ---: | ---: | ---: |
| Nagi | 14,449 | 25,986 | 32 | 0.4674 s |
| Ren | 15,733 | 28,614 | 29 | 0.54 s |
| Mio | 16,410 | 29,584 | 32 | 0.4423 s |
| Keeper | 10,853 | 17,690 | 20 | 0.505 s |

These counts come from reloading the original GLBs. All nine files carry Idle (3.89 s), Run, Attack (0.58 s), Cast (0.7667 s), Hurt (0.4333 s) and Fall (1.41 s). Each individual hero and matching showcase use the game's unmodified stride length and travel speed. The combined four-character showcase synchronizes Run to one 0.505 s cycle. Idle and Run close their loops. The gallery holds the four action clips on their final frame with a replay button. The Keeper's discarded heart and six released paper slips move on independent bones during Fall.

Nagi and Mio have three articulated joints in their free hands. The thumb moves independently while the two rows of finger joints curl together. The skin blends across the bend on 142 vertices of each full-detail model. In the other hand, the fingers close around a handle and move with it. Both of Ren's hands carry equipment. The moving hips transfer weight to the supporting leg, the shoulders turn in opposition and the ankle rolls from heel contact to toe-off.

The game uses the TSL cel material and a distance-based mesh detail switch. The GLBs keep the full mesh and its geometric outline. They store the cel colours as vertex colours sampled at rest so viewers can draw them without the game's shader code. In-game lighting can consequently differ from the downloadable model. The exported Run stays in place so a host animation controller can apply its own travel. The game derives gait phase from actual travel.

## Rebuilding in the original WTRuby workspace

Run this from the project root with the development server on port 5173. The capture helpers expect the repository's Chromium runner. Retain a separate output folder until validation passes.

~~~bash
mkdir -p tmp/atelier tmp/models public/media/models
node tools/measure.mjs rig-contact node --import tsx tools/contact.mjs latest
node tools/measure.mjs ramp-angles node --import tsx tools/grade.mjs angles
CROSS=matrix node tools/measure.mjs ramp-crossing node --import tsx tools/grade.mjs crossing
GPU=nvidia BACKEND=webgl flock -w 720 tmp/gpu.lock node tools/measure.mjs models node tools/models.mjs build
GPU=intel BACKEND=webgpu W=942 H=632 flock -w 720 tmp/gpu.lock node tools/measure.mjs model-review node tools/models.mjs review
GPU=intel BACKEND=webgpu bash tools/turntable.sh
~~~

The export job reloads every binary and checks mesh counts, animation names and durations, normalized skin weights, finite vertex data, joint targets, hand rotations relative to rest and track validity. See `tmp/atelier/roundtrip/models.json` and 30 rendered views in that folder, including seven close views of hand poses. The turntable uses four short WebGPU capture sessions and FFmpeg. Both videos should contain 480 frames at 24 fps. The original is 1600 × 844, the credited edition 1600 × 1000.

After checking the images, copy the generated set into the site assets and run the gallery and camera checks. If replacing a published binary in place, bump its revision query in both `gallery.html` and `src/gallery.ts`. Use the same revision for CHECK_RUN in the gallery check below. Preserve the original and showcase versions in the release.

~~~bash
cp tmp/models/Aoi-*.glb tmp/models/Aoi-*.mp4 public/media/models/
chmod 644 public/media/models/Aoi-*
node tools/measure.mjs model-manifest node tools/model-manifest.mjs
GPU=intel BACKEND=webgpu FALLBACK=1 CHECK_RUN=i08 flock -w 720 tmp/gpu.lock node tools/measure.mjs gallery node tools/gallery.mjs
GPU=intel BACKEND=webgpu flock -w 720 tmp/gpu.lock node tools/measure.mjs island-orbits node tools/vistas.mjs release-orbits
GPU=intel BACKEND=webgpu flock -w 720 tmp/gpu.lock node tools/measure.mjs post-mobile node tools/post-angle.mjs
~~~

The checked-in `agent/model-manifest.json` lists SHA-256 hashes, sizes, mesh statistics and clip durations for this set. The production site copies the files to `dist/media/models/`. Check the deployed gallery against those downloads after publishing. Original and showcase URLs are relative so a project subdirectory works.

## The playable ferry

The southern exit from Kite Quay leads through a level elbow to a cedar gangway and a berth 4.68 metres below the promenade. The shared FERRY footprint and floorAt function in src/ferry.ts define the surface for walking, pointer picking and model placement. The ankle solver samples the heel and toe when crossing a join. The selection rings and shadows follow the grade. The first passenger cushion is teal. Returning Toma adds a red cushion, a red bow and a fresh binding at the letter post.

The ramp checks sample every heading in 45-degree steps and run across both deck joins at 30, 60 and 90 updates per second. The crossing test includes Nagi's speed bonus. At the recorded poses, the lowest point of a boot was at most 4.7 mm below the surface and held equipment stayed at least 24.8 mm above it. These samples complement the pointer and touch route tests. They cannot prove contact for every angle, frame sequence or item near a rail.

## Visual checks for future changes

- Review all four sides of each character, including the face in profile, the tuning staff and the held item in each downward motion. A joint clearance check cannot judge silhouettes or self-intersections.
- Keep the reunion rope attached to Toma's animated hand through the whole approach. Ume's expression is local to this scene. Toma and the bucket remain in the harbour afterward.
- Verify all five orbit captures per region. Verify the view back up the playable gangway and the changed skiff before and after the reunion. The western service jetty, aqueduct, giant sound bow and overhead town remain outside the navigable floor.
- Check the Post entrance in narrow portrait, both zoom limits, the reverse and side view. The foreground ceiling segments and attached cable spans must disappear together. The central light well remains open.
- Recheck the tactical cutaway with an actual selected party after changing a roof or tower. A cinematic camera without selected heroes follows different visibility rules.
