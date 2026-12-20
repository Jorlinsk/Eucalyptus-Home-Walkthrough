"""Capture real WebGL room views without copying the packed scene into reports."""
import base64
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path("previews")
out.mkdir(exist_ok=True)
rooms = [(0, "Playroom", None, "playroom"), (0, "Mudroom", None, "mudroom"), (0, "Guest bathroom", None, "guest-bath"), (0, "Guest bedroom", None, "guest"), (1, "Foyer", 2.35, "entry"),
         (1, "Kitchen", None, "kitchen"), (1, "Living room", None, "living"),
         (2, "Laundry room", None, "laundry"), (2, "Bedroom 3", None, "bed3"),
         (2, "Bedroom 4", None, "bed4"), (2, "Bedroom 5", None, "bed5"),
         (2, "Infill bedroom", None, "bed-infill"), (2, "Infill bedroom", -.9, "bed-infill-opposite"), (2, "Boys’ bathroom", None, "boys-bath"), (2, "Bedroom 5 ensuite", None, "ensuite"), (3, "Master bathroom", None, "master-bath"), (3, "Office", None, "office"), (3, "Master bedroom", None, "master"),
         (3, "Terrace-side closet", -1.57079632679, "closet")]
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
    for width, height in [(1024, 720), (390, 844)]:
        page.set_viewport_size({"width": width, "height": height})
        for level, name, yaw, view in rooms:
            image = page.evaluate("""([i, name, yaw, view]) => {
                const r = MODEL.levels[i].rooms.find(r => r.name === name);
                if (!r) throw Error(name);
                setFloor(i);
                setViewMode('eye');
                const target=name==='Foyer'?[-.55,4.28]:view==='bed-infill-opposite'?[6.05,6.75]:[r.x,r.z];
                const p = nav.nearest(i,...target);
                if (!p) throw Error('Unreachable '+name);
                Object.assign(camera, {x:p[0], z:p[1], y:MODEL.levels[i].elevation+nav.eye(i,...p),
                    yaw:yaw === null ? r.yaw : yaw, pitch:name === "Laundry room" || name.includes('bedroom') || name.startsWith('Bedroom') ? -.30 : -.12});
                resetFollow();
                render();
                if(gl.isContextLost() || gl.getError()) throw Error('WebGL error');
                if(name==='Terrace-side closet' && (!mirrorActive || !closetReflection || !closetReflection.matrix)) throw Error('Closet reflection unavailable');
                return canvas.toDataURL('image/jpeg',.9).split(',')[1];
            }""", [level, name, yaw, view])
            (out / f"{width}-{name}-{view}.jpg").write_bytes(base64.b64decode(image))
    # Check the actual reflection texture changes as the viewer moves, then releases
    # its special render path outside the closet.
    page.evaluate("""() => {
        const read = () => {
            const pixels = new Uint8Array(closetReflection.size * closetReflection.size * 4);
            gl.bindFramebuffer(gl.FRAMEBUFFER, closetReflection.fb);
            gl.readPixels(0,0,closetReflection.size,closetReflection.size,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
            gl.bindFramebuffer(gl.FRAMEBUFFER,null);
            return pixels;
        };
        const before=read();
        camera.z+=.18; if(!nav.valid(3,camera.x,camera.z)) throw Error('Reflection test pose blocked');
        closetReflection.last=-Infinity; resetFollow(); render();
        const after=read(); let delta=0;
        for(let i=0;i<before.length;i+=16) delta+=Math.abs(before[i]-after[i]);
        if(delta<1000 || gl.getError()) throw Error('Reflection did not respond to viewpoint');
        setFloor(0); render(); if(mirrorActive || gl.getError()) throw Error('Reflection not disabled outside closet');
    }""")
    for width, height in [(1024, 720), (390, 844)]:
        page.set_viewport_size({"width": width, "height": height})
        page.locator("#floors button").nth(2).click()
        assert page.evaluate("floor") == 2
        page.locator("#tour").click()
        result = page.evaluate("""() => {
            if(!tour) throw Error('Tour control did not start');
            const reached=new Set(), steps=tour.steps.length;
            for(let i=0;i<30000&&tour;i++){
                if(walking){
                    if(walking.settling)walking.settling=performance.now()-1000;
                    const was=walking;
                    animateWalk(.055);
                    if(!walking&&!was.stair)reached.add(was.label);
                }else{tour.next=0;tickTour(performance.now());}
            }
            if(tour||reached.size!==steps||floor!==3)throw Error('Tour did not reach every destination: '+reached.size+'/'+steps);
            return reached.size;
        }""")
        print(f"{width}px: floor switch and guided tour reached {result} stops")
        page.locator("#tour").click()
        page.locator("#tour").click()
        assert page.evaluate("tour===null")
    browser.close()
if errors:
    raise RuntimeError(errors)
print(f"Captured {len(rooms)*2} WebGL views. Check the images for placement and visibility.")
