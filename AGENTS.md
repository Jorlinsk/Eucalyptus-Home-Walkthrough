# Walkthrough handoff

Start from the current GitHub branch and read README.md. Check the latest commit before editing. Treat the repository as authoritative across chats. Keep this file short and update the checkpoint when behavior changes.

Use viewer.cjs extract, build and check as documented. Never print the entire index.html, model, atlas, geometry or raw index diff into chat. Inspect targeted functions in the extracted viewer and summarize test results. Preserve the packed scene, offline operation and matching render and tap projection unless specifically changing them.

## Checkpoint

Viewer commit 845d13b on the V06 scene adds grazing reflections, a highlight shoulder above mapped .75, avatar hysteresis and eased tour movement. Build and check passed. Kitchen to Dining & library simulation finished in 515 frames at 60 Hz with no repeated visibility switches on either version. This route did not reproduce flicker.

c20078f hides the avatar on close eye fallback and requires 500 ms clear before showing it in tour follow mode. Simulated all 18 stops and 3 stairs at 24/30/60 Hz without skips. Visibility intervals below 240 ms fell from 5/6/4 to zero, with some 250 ms appearances remaining. Build and check passed.

Pending visual checks against the parent of 845d13b on desktop and iPhone Safari. Compare Kitchen and Dining & library room poses in eye mode with yaw offsets +.35 and +.45 radians respectively and pitch -.18, day and evening. Check bright trim, wood, floor sheen and doorway approaches. No device performance measurements yet.

Regression checkpoint: `node renderer-check.cjs` tests actual avatar hysteresis and 500 ms uninterrupted clearance, eye/wide hiding, matching render/tap FOV, and the highlight shoulder's monotonicity and unchanged midtones. Both this and `node viewer.cjs check` passed on exact index blob e0a838e. The main shader also compiled and linked under Mesa GLES2 (llvmpipe) with both normal and forced mediump precision. Cloud-browser navigation reached the deployed title but visual inspection timed out; no screenshot comparison or physical Safari FPS/thermal measurements are claimed. Prioritize those before further material tuning.

Public-build privacy: use generic room labels in the model, map, and guided tour. Keep detailed provenance and personal identifiers in the private source set, not in public HTML, model metadata, or documentation. Preserve packed geometry and atlas when making label-only edits.

Lighting pilot af6c999: ground-floor shader only; no geometry, navigation, atlas or metadata changes. Warm-neutral daylight bounce, localized kitchen countertop/task-strip and pendant spill, restrained library LEDs/pendant, and soft floor contact under existing table supports/sectional. Reference images were privately reviewed for style only, not copied into the repository. `node viewer.cjs build` and `node renderer-check.cjs` passed with exact packed assets preserved; normal and forced mediump shader compiled and linked. Optional `python render-preview.py index.html preview [portrait]` renders actual opaque packed mesh, actual sun shadow pass and scene shader using Linux Mesa EGL/GLES2, NumPy and Pillow. Compared eight fixed desktop poses before/after (Kitchen, Dining, Library, Nook × Day/Evening), rendered eight portrait after poses at 390×740 with 1024 shadow map. Glass, avatar, browser UI omitted; device performance and actual Safari visual checks still outstanding. The scene remains stylized: next major realism work is geometry, detailed furniture/appliances and window exterior environment, not further brightness tweaks.

Finish and landing update on 65d9c0d. Packed mesh and model now omit the illustrative 1.82 m fascia at the basement exit (164 isolated triangles). Preserve the stair flights and foyer ceiling. Match taupe sectional, cocoa accents, truffle wall and mocha runners on regeneration. Artwork colors live in the shader. Atlas and routes unchanged. Build and renderer checks passed. Compared desktop and portrait Mesa previews of bedroom, living room and landing, including looking up from the stairs. Physical Safari remains untested.
