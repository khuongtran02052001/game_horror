# Minh Hôn v0.7.5: encounter regression notes (spoilers)

The v0.7.4 exploration beat required a novel ray-picked object, could reject the first clue (36%), and later required a look towards one fixed world point. Assisted inspection never armed it. A player could finish a whole room and see no encounter.

In v0.7.5, free exploration is enough; any novel physical **or assisted** clue shortens the waiting window. Only active play counts, not a film, journal, evidence screen or hidden tab. The opening uses an original 36-frame, 1.5-second render of the game's own model under the shutter. If the porch is still in sight when the memory releases, the living figure crosses the porch in 3D. Later chapters first attempt their distinct world beat. The director checks distance, view angle, actual camera projection and geometry occlusion; it rechecks on the first visible frame. A blocked view does not silently spend the event. After a bounded wait, a pre-rendered memory can deliver it independent of the camera angle. There is no warning overlay, pre-scare cue, camera seizure, strobe, or required story action. Disable jumpscares or enable reduced motion to opt out.

The media accent is emitted only when the video has decoded/presented, the animated fallback loads, or the visible 3D beat starts. The offline video is muted; scene audio mixes the accent. Opening a modal stops the clip. An interrupted first frame does not consume the encounter. The optional spoiler gallery uses the same opening clip.

## Reproducing the checks

- Run `node --experimental-strip-types --test tests/encounter-media.test.ts tests/encounter-renderers.test.ts tests/scare-direction.test.ts tests/slice-art.test.ts`: 14 tests passed. This includes both renderer state machines, a real Three.js camera/cupboard obstruction, no duplicate sting, and opt-out/restart.
- With Playwright installed and a local build served, run `python scripts/smoke-encounter.py http://127.0.0.1:4173 --chromium /path/to/chromium`; optionally add `--ui-only`, `--decode-failure`, or `--no-scares`.
- Chromium 158 Linux: fresh profile, explicit WebGL-disabled fallback, normal Start → skip film → enter → read invitation → put it away. Exactly one visible encounter fired with no dialog open; video decoded at 768 px and cleared. With the WebM request deliberately blocked in a production build, the same flow displayed the 512 px animated WebP and cleared. With jumpscares unticked at the opening warning, no reveal occurred. Explicitly not a native Windows GPU or physical speaker test.
- The shipped WebM decodes to 36 distinct frames at 768×432, 24 fps. It has no music or audio track. See the render and encoding scripts for the reproducible Blender/FFmpeg pipeline.
