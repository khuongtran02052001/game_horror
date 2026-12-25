# Minh Hôn — Lễ cưới không người

Bản vertical slice/UI đầu tiên của một game kinh dị điều tra nguyên bản, ưu tiên desktop, góc nhìn thứ nhất. Chưa phải game thương mại hoàn chỉnh hoặc bản sao Tai Ương.

## Chạy
Node.js 22.12+ hoặc 24. `npm ci`, `npm run dev`. Mở URL Vite. `npm run build` tạo dist; `npm test` kiểm thử hệ thống trạng thái. Dùng Chrome/Edge/Firefox hỗ trợ WebGL 2 và tăng tốc phần cứng. Trình duyệt không có WebGL 2 có chế độ xem UI với một hình minh họa tĩnh, không phải 3D.

## Gameplay
- Click một lần để khóa chuột; rê chuột tự do để nhìn, WASD/phím mũi tên di chuyển, E hoặc click khi ngắm gần vật thể để xem. Nút Vật chứng là đường truy cập thay thế; J mở sổ, Esc tạm dừng.
- Sáu khu vực; 12 vật chứng, 6 manh mối mở khóa, sáu dạng giải đố; gợi ý ba cấp, ba ending. Tự lưu tiến độ bằng localStorage.
- Cảnh báo nội dung hư cấu, jumpscare bật/tắt, âm thanh tự nguyện. Chưa xác nhận phân loại tuổi hoặc chính sách quảng cáo của bất cứ nền tảng nào.

## Kiến trúc
- src/story.ts: dữ liệu kịch bản, vật chứng, đáp án, gợi ý và kết thúc.
- src/state.ts: trạng thái, điều kiện mở khóa, lưu tiến độ.
- src/scene.ts: Three.js, camera FPV, di chuyển, raycast, hình học và ánh sáng procedural.
- src/main.ts, style.css: UI overlay, puzzle widgets, recap, menu và controls.
- src/audio.ts: âm nền và sting tổng hợp qua Web Audio; chưa có bản âm thanh production.
- tests/state.test.ts: khóa khu vực, đáp án sai/đúng, 3 ending, không cho bỏ qua manh mối.

## Các mốc tiếp theo
1. Kiểm tra WebGL thật trên máy có GPU, lỗi di chuyển/raycast, thời gian khung hình, âm thanh.
2. Thay placeholder procedural bằng glTF/texture PBR nhà cổ nguyên bản, scene prop độc nhất, va chạm và bố trí tương tác.
3. Xây nhiều puzzle 3D thao tác trực tiếp, mở rộng kịch bản và các lựa chọn có hậu quả; kiểm thử thời lượng thay vì công bố ước lượng chưa đo.
4. UI test với gamepad/phím tắt, navigation không làm người chơi mất phương hướng; chỉnh jumpscare và âm thanh theo playtest.

## v0.2 — visual overhaul
- Original cinematic concept art is used on the start menu and explicitly static UI fallback only. A separate original scare still replaces the cartoon cutaway.
- All five detailed Poly Haven glTF models and three PBR sets are local, licensed CC0. See public/ASSET-LICENSES.md. No Tai Ương assets or code.
- Worn surfaces, textured walls, shadow-casting directional light, PBR environment, curtains and lens style; adjusted room scale, distinct dressing, contact shadows. These scene changes require a GPU playtest.
- FPS controls use click-once pointer locking, mouse movement without holding buttons, WASD with normalized diagonals and furniture bounds, E/click to interact, F flashlight, Esc pause. Hover-look fallback if pointer lock fails; UI inspection mode when 3D is unavailable.
- Settings include mouse sensitivity and renderer quality. Existing story, clue gating and endings unchanged. DESIGN.md is the visual and UX specification suitable for design handoff.

## v0.3 — Stitch-informed connected house
- One connected real-time scene with all six locations plus a side passage, based on the user-supplied Stitch floorplan. Doors open only after their corresponding puzzle; walk through the entrance of the next chapter, or use the explicit fast-travel control. Story and proofs remain intact.
- Local CC0 glTF inventory expanded to 16 models plus 3 PBR texture sets, with actual props differentiated by room. Door hinges, moving cloth, outdoor rain and ripples, subtle horror beat staging. These are interactive geometry, not the Stitch still frames.
- Stitch color and layout tokens, title navigation, standalone content advisory, evidence controls, swap-based ritual puzzle, persistent ending gallery, additional camera settings, reduced-motion preference; puzzle selection updates in place.
- The Stitch project is a visual specification rather than a 3D scene. Photorealism and full intended duration remain targets, not verified outcomes.

## v0.4 — custom 3D art and inspection
- New Blender-authored GLBs and procedural PBR materials, additional CC0 props and maps. The 3D inspection canvas uses actual GLB meshes; rotate/zoom and puzzle clicks animate named dials, switches and seals.
- Reworked architecture (corrugated/pitched roof, timber battens, worn plaster, patterned cement, damp terrain and moss), vegetation, rain and real planar reflection puddles. Bedroom gets a draped mosquito net, textured rumpled bedding, mirror, cool shutter pattern. Records receive shelf clutter and actual ledger. Altar and guest tables are differentiated. A dressed adult character replaces the former primitive silhouette; not a production-ready rig or exact concept likeness.
- GPU mode includes a handheld flashlight and distinct ending camera sequences; non-WebGL mode retains explicit UI-only gameplay.
- Build the own-source art using `python scripts/build-stitch-materials.py`, `blender -b --python scripts/build-stitch-props.py`, `blender -b --python scripts/build-mai-character.py`, then `python scripts/optimize-stitch-glb.py`. Files are already exported under public/assets.
- Optional CPU art inspection (not the live renderer): `node --experimental-strip-types scripts/export-house-inspection.ts /tmp/minh-hon-house-qa.json`, and `MH_HOUSE_JSON=/tmp/minh-hon-house-qa.json blender -b --python scripts/render-house-inspection.py`.

## Latest source: v0.6 (2026-12-24)
- Complete fictional six-chapter investigation: 24 evidence items, 6 mechanisms, 6 deductions, 3 endings.
- 10 animated in-engine cutscenes; historical ferry landing and abandoned counterpart, four original skinned period characters with 16 joints, additional hand-authored objects, lens and lighting changes.
- Reference design: Google Stitch project provided by project owner. Not a direct export of 3D models from Stitch. CC0 assets and original artwork are documented in public/ASSET-LICENSES.md.
- Local Windows/macOS play: install Node.js 22+ and run `npm ci`, then `npm run dev`. Open the local URL printed by Vite, use an accelerated WebGL2 desktop browser, and select Low graphics if needed. This avoids remote hosting transfer but does not by itself guarantee better GPU performance.
- `npm test` validates state, layout, mesh/skin metadata and cutscene behavior; `npm run build` prepares production output. Last source check: 23 tests passed. GPU performance and photoreal visual quality still require desktop testing.
- Desktop installer is a subsequent packaging step; this repository currently contains the Three.js web/game source, not a standalone executable.

## v0.7 desktop performance / Windows portable
- `npm ci`, `npm test`, `npm run build`; build includes the isolated scare preview.
- `python3 scripts/prepare-performance-textures.py` regenerates optional 768-pixel external texture alternatives (Pillow), without touching originals.
- `node scripts/test-desktop-protocol.cjs` and `node scripts/test-desktop-protocol.cjs --scare-preview` validate the desktop handler with mocked Electron APIs.
- `python3 scripts/package-windows.py /path/to/verified-v0.6-Windows-x64.zip /path/to/v0.7.zip` repackages the already verified Electron portable runtime with the new app; no credentials or old save files are included.
- Auto graphics, 30/60/120 caps, F2 diagnostics; choose High then restart for original textures. Same save v2 key and desktop product name.
- Read [v0.7 QA and narrative audit](docs/V07-KIEM-TRA.md); GPU FPS and native Windows run still require a real machine.
