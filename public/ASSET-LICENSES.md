# Third party assets
Poly Haven assets under CC0: https://polyhaven.com/license
- Wooden Table 02 — Serhii Khromov — https://polyhaven.com/a/wooden_table_02
- Painted Wooden Chair 02 — Kirill Sannikov — https://polyhaven.com/a/painted_wooden_chair_02
- Vintage Oil Lamp — Monsta3D — https://polyhaven.com/a/vintage_oil_lamp
- Treasure Chest — https://polyhaven.com/a/treasure_chest
- Vintage Cabinet 01 — https://polyhaven.com/a/vintage_cabinet_01
- Old Planks 02 — https://polyhaven.com/a/old_planks_02
- Plaster Brick 01 — https://polyhaven.com/a/plaster_brick_01
- Worn Tile Floor — https://polyhaven.com/a/worn_tile_floor
All assets are packaged locally. Download script verifies MD5 and glTF dependencies. Fontsource Be Vietnam Pro and Noto Serif are SIL Open Font License; retain license files.
The room and scare illustration are original generated concept artwork, not screenshots.

## v0.3 additional Poly Haven CC0 models
See public/assets/manifest.json for the individual source URLs and license label; 1K glTF dependencies and published MD5 validated by the fetch script:
- Tea Set 01; Brass Candleholders; Old Bed Frame; Vintage Suitcase
- Ornate Mirror 01; Binder Notebook; Wooden Bucket 01; Ceramic Pot
- Desk Lamp Arm 01; Wooden Broom; Wooden Bowl 01
Faustina and Red Hat Mono: Fontsource distributions, SIL Open Font License; licenses included under public/licenses.

## v0.4 — original Stitch-adapted models and additional materials
- Authored GLB assets: ritual lockbox, signal box, carved seal, family ledger, red invitation, offering tray, draped bedding, mosquito net, flashlight, Mai bride. Modeled in Blender from the user-provided Stitch concept descriptions and images. No asset ripped from any commercial game.
- Mai exposed adult head and hands use MakeHuman core base mesh and adult Asian-female target files, CC0. The rest (áo dài, headwrap, hair, fabric, styling) is original authored geometry. Licensed sources: https://static.makehumancommunity.org/about/license.html ; https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md. Source assets and license retained under art/source/makehuman.
- Additional CC0 models: Poly Haven wooden_bookshelf_worn, book_encyclopedia_set_01, chinese_tea_table, chinese_console_table, fern_02, ceramic_vase_01.
- Additional CC0 PBR maps: dark_wooden_planks, rusty_corrugated_iron, clay_roof_tiles_02, mossy_brick, brown_mud_leaves_01, worn_mossy_plasterwall. Individual source URLs in manifest.
- Original procedural gạch bông, tarnished brass, aged wedding silk, linen and paper PBR maps are authored data. GLB exports contain actual mesh/UV/material data; named moving parts retained by texture-only optimization.

## v0.6 historical cast and props
Mai living, Lan young/elder and Phúc are four separately authored, anatomically referenced clothed models with a 16-joint Blender armature and vertex weights. Derived exposed head/hands use original MakeHuman core CC0 geometry and existing CC0 targets (see art/source/makehuman/LICENSE.md); clothes, hair, skin shading, skeletal weights and runtime pose code authored for the game. Boat, tablets, pen and key are original Blender geometry based on the user-provided concept art, with local CC0 Poly Haven maps and original materials where used. No actual GLB was exported from Stitch. References only.

## Original environmental Foley
The seven local PCM files in `public/audio/` are original procedural sound designs for Minh Hôn. Rain on the roof, damp wood, ceramic, paper and footfalls were synthesized with `scripts/make-house-foley.py`; there are no third-party recordings, music samples or extracted trailer sounds.

**Threshold memory (v0.7.5).** `encounters/mai-door.webm` and its animated WebP decoder fallback are original renders of this project’s Mai bride mesh, with a newly authored head turn, shutter animation, model lighting and colour grade. The source MakeHuman portions retain the credits above. No external film, music or recording is embedded. Rebuild with `scripts/render-encounter-fragment.py` and `scripts/encode-encounter-fragment.sh`.
