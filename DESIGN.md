# MINH HÔN · Cinematic desktop game design system · v0.2

## Intent
Original Vietnamese supernatural mystery. Aim for the camera language of live-action psychological horror: realism, spatial legibility, anticipation, selective UI. Public reference only: the official [Tai Ương Steam page](https://store.steampowered.com/app/2456350/The_Scourge/) describes a first-person atmospheric puzzle story; its engine, assets and source are not reused or inferred. This is an original house, cast, story and visual system.

Density 3/10 (gameplay), 5/10 (journal); asymmetry 7/10; motion 5/10. Avoid low-poly decorative blocks, cartoon faces, tile dashboards, badges everywhere, neon or generic gradients. Do not compromise legibility for horror.

## Palette
- Charcoal `#100D0B` — neutral menu base, overlay surface.
- Warm parchment `#F0E6D5` — body, narrative, inventory text.
- Dust `#B4A48E` — secondary, keyboard prompts, subdued objective.
- Oxblood `#7B2D30` — single emotional accent, primary action/ceremony.
- Muted neutral outlines `#92836A55` — separation. Diegetic light may be amber and blue-grey; UI never adds neon color.

## Typography
Local open fonts Be Vietnam Pro for clear Vietnamese UI and Noto Serif for restrained editorial narrative. Title only: serif 64–118 px, tight spacing, quiet hierarchy, 2-line title. HUD 13 px (task) / 24 px location; menus 16–17 px; body 16–18 px and line-height 1.7; documents 18 px. Keypad monospace for digits. Remain readable at 1366×768 and 1920×1080.

## Screen grammar
- **Title**: original photographic environment artwork full-bleed, title and action left aligned, one primary action, clear content advisory and toggles. The artwork is not a gameplay screenshot.
- **Explore**: real-time Three.js camera occupies the entire viewport. A tiny reticle and prompt at the object the player looks at. Only current objective/location and time are persistent. Journal/pause accessed via keyboard. No floating giant object labels. Pointer lock / hover-look; WASD; E; F toggles light; Escape pause. Pause frees mouse.
- **Evidence**: inspect a worn paper object, a tactile grain and readable text; add to notebook without forcing extra steps. Document and return actions are consistent. Journal is a chronological record, not six cards in a grid.
- **Puzzle**: diegetic appearance where possible (aged metal keypad, analog lights, carved rings), feedback directly beneath controls; tiered hints optional. Incorrect answer never erases progress. Revisit evidence freely.
- **Ending**: final choices after corroborating all clues. No timer; endings can be replayed from choice without replaying the chapter.
- **Safety**: fictional content advisory before start; audio and jumpscares toggles; no strobe; reduced-motion respects OS. This is UX advice, not an official age classification.

## Motion and graphics
GPU-rendered PBR with locally served glTF/normal/roughness textures, static architecture, warm lamp light, cool ambient fill, shadow maps, fog and contact shading. Camera smooth, subtle walking bob respecting reduced motion; no obligatory drag. Keep renderer pixel ratio capped; quality selector and adjustable mouse sensitivity; avoid excessive post-processing. Use CSS transforms and opacity for interface transitions under 220ms (reduce motion suppresses). Ambient motion should never obscure essential clues. Distinguish static fallback art from actual 3D. Do not claim photoreal quality, FPS or native device support until a real GPU playtest.

## Resource policy
Free CC0 assets listed in public/assets/manifest.json, with source attribution. Cover/art assets original generated imagery. No proprietary assets, cloned layouts, paid tooling or network-dependent third-party CDNs at runtime.

## v0.3 — Stitch handoff and spatial map
Directly reviewed the user's project (six clean concept keyframes, six HUDs, six puzzle screens, three ending frames, character/prop sheets, house floorplan and horror-beat storyboard). The project provides design concepts, not an exported 3D asset pack. Use its visible palette (#141210 surface, #822529 ritual accent, #D9B46B lamplight, #E5D9C3 paper) and restrained edge HUD. Do not reproduce answers already displayed on its solved-state mockups before the player unlocks them.

Spatial layout follows the floorplan: porch at the front, guest room central, Mai's room to the left, files to the right, altar beyond guest, yard behind altar, with an outdoor side passage allowing the player to reach the yard before unlocking the altar. Navigation physically crosses doors (and retains an accessible fast-travel button). Gates are bound to puzzle completion. Distinct room dressing uses local CC0 assets.

Motion: weather lines and water ripples in outdoor spaces, hinge door animation, cloth deformation, lamp flicker, optional shadow beats, camera height 1.65m and FOV 65–90°. UI micro-interaction 120ms, panel entrance 260ms; do not rerender an entire puzzle panel on each selection. Settings include brightness and reduced motion. Actual GPU playtest remains mandatory before claiming photoreal quality.

## v0.4 — concept-to-geometry art pass
Compared all six Stitch environment keyframes and both character/prop concept sheets directly. Priority: visible cool/warm contrast, angled rainy porch with upright plank battens, patterned cement tiles and traditional ornamented table in the guest room, blue shutter light and net/rumpled bed with vanity in Mai's room, actually full shelves and stacks in records, mossy brick and plants around the well, dark timber and candles in the altar. New custom GLBs are real 3D props, and a dressed human mesh replaces the geometric ghost silhouette. Actual in-game model inspection renders the brass lockbox, five-light box, carved cylinder, ritual tray and ledger, with named dial/switch/ring animations driven by puzzle state. The standalone flashlight is a camera-held 3D object. Three.js planar reflection puddles, gently animated rain and room-specific fills improve depth. Ending camera sequences are staged in the live 3D world; maintain static UI fallback when WebGL2 fails.

Independent Blender CPU renders are art-QA views of exported game meshes and the same GLB placements, not WebGL screenshots. Comparisons against Stitch remain approximate: silhouette character rig/face detail, photoreal lighting, props, runtime shaders and GPU performance require actual hardware playtest and further art production. Never call the concept images playable 3D.

## v0.5 — narrative full route, not filler
A coherent fictional case connects 24 physical evidence papers across the existing six rooms. Six mechanisms expose evidence; six separate evidence deductions unlock the next room. The player is Lan's grandchild. Both Mai and Khải are dead before the ceremony; the cause of Mai's death is intentionally unresolved and explicitly distinguished from the documented in-game coercion and forgery. All evidence is fictional; cultural historical inspiration is linked in Credits and docs/COT-TRUYEN.md. 
The prologue, six progressive revelations, three branch epilogues are scripted in-engine camera films with subtitles, genuine 3D scene and proof closeups. Films can be skipped, paused, advanced shot-by-shot and replayed from the journal; reduced motion uses stationary shots and disables the optional sudden reveal. The bride uses articulated local head/limb pivots on the authored GLB for restrained spectral movement, not a fully skinned character or mocap. New narrative uses a separate save key, retaining previous settings and ending gallery; the active v0.4 investigation starts again to avoid contradictory records.
Physical evidence remains the primary route; the object list guides location and offers explicit assisted reading for accessibility. Existing fallback UI remains labeled when WebGL2 is unavailable. Final duration and hardware realism need a desktop playtest. docs/STITCH-DESIGN-BRIEF.md specifies the art still missing for actor-based flashbacks.

## v0.6 — historical reconstruction pass from the completed Stitch production sheet
Directly inspected the new Stitch project: living Mai turnaround (brown rough cotton blouse, black loose trousers, tied hair), spectral bride, Lan young/elder, Phúc dark cotton, Khải portrait, river keyframe, 1968/current modular specs, seven-scene shot/lens blocking, nine diegetic evidence specs, eleven animation instructions and master handoff. The project explicitly provides reference art/HTML/specification, not GLB/FBX. Existing Bến Bà Dừa name from the story remains canon rather than changing it to the Rạch Sỏi name proposed in the visual reference. No change to truth/fiction disclaimer or plot. 

Implemented four separately authored GLBs with actual skins, 16 deform joints, weighted cloth/head/hands and procedural real-time actions; use CC0 MakeHuman core exposed face and hands plus authored clothing/hair. The 1968 characters approximate the reference silhouettes, not photoreal or exact likeness. Runtime uses SkeletonUtils to clone independently skinned meshes. Motion is authored directly on bones for breathing, turning, walking, reaching, waiting, handing evidence, signing and hiding, not a claim of finished mocap or facial lip-sync.

The ferry is a separate true 3D film set, not a new mandatory gameplay room. The 6.4m x 1.4m dock, 2.3m lamppost, river surface 0.9m below land, modular pilings, bamboo, palms, and curved original sampan GLB follow the new visual reference. Two versions share the same camera pose; 1968 warm lamplight, waiting Lan and departing boat; abandoned version missing three planks, unlit lantern, reeds and no boat. Original geometry, PBR and actual physical props. The current house floorplan remains unchanged. Interior flashbacks reuse the same room architecture with warm lantern meshes/lighting and period performers, while gameplay remains rainy present-day. Real-time lens changes (32–75° FOV), proof cards, camera-state restoration and reduced-motion safeguards. Added actual memorial tablet pair, pen/key props, evidence-specific paper shapes/colors. The inherited v0.5 save stays compatible and all ten films have the new staging; existing film unlocks remain replayable.

QA: Blender CPU art-inspection render from exported real Three.js geometry and exact model placements (lighting approximation, not live gameplay), automated skeleton/weight/layout/film-and-state coverage. WebGL runtime visuals, acting precision and hardware performance remain to be checked on real desktop.
