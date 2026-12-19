"""Capture real WebGL room views without copying the packed scene into reports."""
import base64
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path("previews")
out.mkdir(exist_ok=True)
rooms = [(1, "Foyer", None, "entry"), (1, "Kitchen", None, "window"), (0, "Laundry room", None, "appliances"),
         (3, "Terrace-side closet", -1.57079632679, "overview"), (3, "Terrace-side closet", -2.10, "wardrobe")]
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
        for level, name, yaw, view in rooms:
            image = page.evaluate("""([i, name, yaw]) => {
                const r = MODEL.levels[i].rooms.find(r => r.name === name);
                if (!r) throw Error(name);
                setFloor(i);
                setViewMode('eye');
                const p = nav.nearest(i,r.x,r.z);
                if (!p) throw Error('Unreachable '+name);
                Object.assign(camera, {x:p[0], z:p[1], y:MODEL.levels[i].elevation+nav.eye(i,...p),
                    yaw:yaw === null ? r.yaw : yaw, pitch:name === "Laundry room" ? -.30 : -.12});
                resetFollow();
                render();
                if(gl.isContextLost() || gl.getError()) throw Error('WebGL error');
                return canvas.toDataURL('image/jpeg',.9).split(',')[1];
            }""", [level, name, yaw])
            (out / f"{width}-{name}-{view}.jpg").write_bytes(base64.b64decode(image))
    browser.close()
if errors:
    raise RuntimeError(errors)
print("Captured ten WebGL views. Check the images for placement and visibility.")
