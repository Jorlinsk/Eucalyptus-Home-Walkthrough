# Eucalyptus Home Walkthrough

[Open the walkthrough](https://jorlinsk.github.io/Eucalyptus-Home-Walkthrough/) · [Evidence and outstanding decisions](EVIDENCE.md)

The V07 viewer includes smoother tour arrivals and movement on the V06 packed scene. The model version shown in the data is intentional. The app is self-contained in index.html. No package install, account, backend or private files are needed to view it.

## Run and edit

From the repository root use Python 3 and Node 20 or newer.

```sh
node viewer.cjs check
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/ in a WebGL browser. For phone testing use the Pages link.

1. Run `node viewer.cjs extract` once in a clean checkout. It creates an ignored .viewer directory and refuses to overwrite it.
2. Edit .viewer/viewer.html for controls, navigation, lighting and tour behavior. Search for tickTour, roundTourRoute, animateTourWalk and tourLookAhead. Leave the three %% placeholders intact.
3. Run `node viewer.cjs build` to validate and replace index.html. Review the diff and commit index.html. Before another extraction move .viewer aside to preserve edits. Build refuses to overwrite a changed base.
4. Check desktop and portrait phone layouts. Start Tour, watch the approach and pause in the first rooms, cross a stair, cancel mid-walk, then select a destination. Check map, day/evening and perspective. Automated checks cover data and routes, not visual quality or device performance.

## Scene changes

The extracted model.json is single-line navigation and scene metadata. Keep it compact. geometry.b64 is gzip-compressed indexed geometry with baked shading. atlas.b64 is the 512 × 256 luminance texture. Metadata changes alone cannot rebuild visible architecture. For structural edits use the separate V06 generator package, repack the scene and reconcile its output with the V07 viewer. Never overwrite the viewer with an older generated page.

The Pages workflow publishes from this repository. Keep private project materials outside the checkout.
