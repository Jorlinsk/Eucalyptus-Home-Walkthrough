"""Capture real WebGL room views without copying the packed scene into reports."""
import base64
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path("previews")
out.mkdir(exist_ok=True)
rooms = [(1, "Foyer"), (0, "Laundry room"), (3, "Terrace-side closet")]
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME_BIN"),
        args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    page = browser.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)[:180]))
    page.route("**/*", lambda route: route.continue_() if route.request.url.startswith("file:") else route.abort())
    page.goto(Path("index.html").resolve().as_uri() + "#entrance")
    if errors:
        raise RuntimeError(errors)
    for width, height in [(1024, 720), (390, 740)]:
        page.set_viewport_size({"width": width, "height": height})
        for level, name in rooms:
            image = page.evaluate("""([i, name]) => {
                const r = MODEL.levels[i].rooms.find(r => r.name === name);
                if (!r) throw Error(name);
                setFloor(i);
                setViewMode('eye');
                const p = nav.nearest(i,r.x,r.z);
                if (!p) throw Error('Unreachable '+name);
                Object.assign(camera, {x:p[0], z:p[1], y:MODEL.levels[i].elevation+nav.eye(i,...p),
                    yaw:r.yaw, pitch:-.12});
                resetFollow();
                render();
                if(gl.isContextLost() || gl.getError()) throw Error('WebGL error');
                return canvas.toDataURL('image/jpeg',.9).split(',')[1];
            }""", [level, name])
            (out / f"{width}-{name}.jpg").write_bytes(base64.b64decode(image))
    browser.close()
if errors:
    raise RuntimeError(errors)
print("Captured six WebGL views. Check the images for placement and visibility.")
