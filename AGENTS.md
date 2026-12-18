# Walkthrough handoff

Start from the current GitHub branch and read README.md. Check the latest commit before editing. Treat the repository as authoritative across chats. Keep this file short and update the checkpoint when behavior changes.

Use viewer.cjs extract, build and check as documented. Never print the entire index.html, model, atlas, geometry or raw index diff into chat. Inspect targeted functions in the extracted viewer and summarize test results. Preserve the packed scene, offline operation and matching render and tap projection unless specifically changing them.

## Checkpoint

V07 viewer on the V06 scene. Next review covers material reflections, highlight compression and tour camera behavior. Verify the math and test the rendered viewer before publishing. Device performance requires real device measurements.
