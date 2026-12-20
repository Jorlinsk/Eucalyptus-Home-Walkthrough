# Walkthrough evidence guide

This public viewer combines architectural drawings, construction observations, and design studies. It depicts a design proposal, not a measured survey or a construction specification.

- Use drawings to verify dimensions, openings, and circulation.
- Use construction observations to reconcile visible finishes and as-built details.
- Treat furniture, lighting, materials, and exterior scenery as illustrative unless confirmed privately.
- Verify clearances, stairs, railings, and proposed structural changes before relying on the model.

Detailed source records are kept separately. Do not add personal names, original filenames, private links, plans, photos, or videos to the public viewer, its embedded metadata, or this guide.

## Recording validation
For each material change, save a compact dated entry with commit, Actions run, affected rooms, checks passed, visual comparison findings, and unresolved issues. Link generated previews in Actions and describe their important findings in text because artifacts expire. A passing technical check does not establish fidelity to a private design render. Keep raw private references outside this repository.

- Baseline e66bd8c: GitHub Actions run [50551230551](https://github.com/Jorlinsk/Eucalyptus-Home-Walkthrough/actions/runs/50551230551) passed build, route and renderer checks, captured six desktop/portrait WebGL room previews, and deployed. Visual agreement for the foyer, laundry and master closet and physical iPhone Safari remain open.

- Realism investigation: commit 928fa32, [run 50552015448](https://github.com/Jorlinsk/Eucalyptus-Home-Walkthrough/actions/runs/50552015448), passed build, routes, renderer and eight simulated desktop/phone captures. Private reference review: laundry joinery and stacked machines are provisional; closet style includes open white shelving, bench and mirror. The new appliance door is circular, but striping from overlapping surfaces remains and the frame shows only part of the stack. The added wardrobe view is too close to judge cabinetry against its reference. Neither change is accepted for deployment; room-wide viewpoints and geometry correction are next. Physical iPhone Safari and confirmed fit remain untested.

- Repair in progress: remove obsolete packed laundry and closet meshes using digest-guarded, floor-preserving bounds, and shift room arrivals back. Automated rendering and private-reference review remain pending.

- Initial repair commit 909373b, run [50552624401](https://github.com/Jorlinsk/Eucalyptus-Home-Walkthrough/actions/runs/50552624401): desktop images show the duplicated laundry surfaces removed and both closet runs visible from the entry. The closet still needs details and usable opposing wardrobe geometry. The kitchen check found an obsolete tall packed backsplash covering the lower window; repair and updated captures are in progress.

- Review commit 21d9914, [run 50552921903](https://github.com/Jorlinsk/Eucalyptus-Home-Walkthrough/actions/runs/50552921903): passed route/renderer checks and ten Chromium WebGL captures. Desktop and simulated-phone views show both laundry doors, opposing closet shelving with center drawers and the kitchen window clear of the former full-height backsplash. The closet mirror is only a dark approximation, clothing remains stylized and laundry fit and safe door clearance are not verified. The upper laundry surround retained fine overlap artifacts; the next commit removes its older packed mesh as well. Private plans and reference render were inspected outside this public repository.

- Final feature commit 9c3d7ad, [run 50553301691](https://github.com/Jorlinsk/Eucalyptus-Home-Walkthrough/actions/runs/50553301691): build, route and renderer checks passed; reviewed desktop and simulated phone images. The prior striping above the laundry stack is absent, both appliance doors remain visible, the closet center shelves contain folded linens, and the kitchen window is unobstructed. These are design-development representations; physical iPhone Safari, furniture fit and protected-door clearance remain untested. The mirror is still a dark proxy rather than a true reflection.

- Feature 0573955, [run 50589734246](https://github.com/Jorlinsk/Eucalyptus-Home-Walkthrough/actions/runs/50589734246): route and renderer checks passed, plus ten desktop/phone-sized Chromium captures and a test that the reflection changes with the viewpoint and disables outside the closet. Reviewed captures show the previously dark mirror reflecting the closet/doorway, warm wardrobe strips, and larger appliance doors with a center control panel. Reflection is low-resolution, throttled and excludes the avatar and transparent objects; device performance, actual iPhone Safari and safe laundry fit remain unverified. Reference render and cabinetry elevation were compared privately.

- Current work: the owner identified the children’s-floor service room as the main laundry and requested a foyer, warmer finish and unblocked bedroom paths. The controlling floor plan shows a laundry fixture in that room. The main stack is moved upstairs; basement provision is conditional. A kitchen-side return is modeled from the entry plan; beds/desks are rearranged around the existing wardrobe footprints. Developer and proposed furniture drawings were reviewed privately; exact approved children’s-wardrobe locations were requested because the available elevation drawings do not establish room positions. Model checks use collision-aware routes and estimated wardrobe-front clearances; visual and physical verification remain pending.
