# Eucalyptus Home Walkthrough

[Open the walkthrough](https://jorlinsk.github.io/Eucalyptus-Home-Walkthrough/) · [Resume work](AGENTS.md) · [Realism prompt](REALISM-PROMPT.md) · [Builds and previews](https://github.com/Jorlinsk/Eucalyptus-Home-Walkthrough/actions) · [Evidence](EVIDENCE.md)

## Edit on GitHub

The checked-in index.html is the packed asset base. The latest viewer is assembled from src on GitHub. Download the site artifact for the current standalone HTML. Avoid editing the base for routine changes.

| File in src | Responsibility |
| --- | --- |
| shell.html | Layout, styles and controls markup |
| navigation.html | Model placeholder and routing |
| shaders.html | WebGL setup, shading and materials |
| geometry.js | Mesh loading and construction |
| camera.js | Follow pose and avatar |
| lighting.js | Shadow map and atlas |
| tour.js | Destinations, tour and rendering |
| movement.js | Walking, map and floor state |
| controls.html | Event bindings and startup |
| vendor.html | Bundled dependency and license |

These are concatenated fragments. Preserve their script boundaries. scene-build.cjs fixes the order and guards against overwriting changes to the base template. A structural replacement may need the separate V06 generator. Reconcile new geometry, metadata and collision data with the current viewer. Keep source plans private.

Push work/* or open a PR for validation without publishing. On main, Pages depends on the checked build. Actions retains the site and twenty-two Chromium WebGL views for seven days. For older commits rerun the workflow. Review placement, transitions and actual Safari performance separately.

## Optional local reproduction

In a clean checkout with Node 24 run the following. Extraction refuses to overwrite .viewer. Preserve any edits before removing it.

```sh
node viewer.cjs extract
node filter-obsolete.cjs
node scene-build.cjs
node viewer.cjs build
node renderer-check.cjs
node layout-check.cjs
```

For previews use Python with Playwright and Chromium, then run `python preview.py`. Set CHROME_BIN when using an installed Chrome executable. The generated index.html is a local build output. Commit edits in src and restore the unchanged packed base before committing.
