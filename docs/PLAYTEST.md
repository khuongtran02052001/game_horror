# Reproduce the first-play smoke test

Use a newly extracted Windows x64 portable build. From a checkout of the matching commit:

```powershell
py -m pip install playwright==1.62.0
py scripts/playtest-smoke.py --portable C:\Games\MinhHon\MinhHon.exe --out out/playtest
```

The script launches **that executable**, using an isolated temporary profile; it does not read or replace a player's save. Close any existing Minh Hôn instance first. It attaches to an ephemeral debugging port bound to loopback, shuts down the test instance and removes the temporary profile. There is no separate Playwright browser download.

**What it checks:** unmodified content warning defaults, real compatible 3D boot, Web Audio running with measurable digital output, decoded and advancing prologue frames, first evidence via the normal accessibility menu, a first-room reveal after returning to the house, the actual lock and deduction, decoded chapter-one film, second-room ledger and saved progress. It uses ordinary UI controls, never the spoiler gallery, debug event injection, prefilled progress or clock manipulation. Artifacts include JSON diagnostics and screenshots. A screenshot is not a frame-time benchmark, and RMS at the game output is not a test of the player's speakers.

The proposed Windows playtest workflow downloads the exact portable artifact and runs the same path on Windows with `--software`. It requires authorization to change GitHub Actions. That flag requests Chromium's software GPU for repeatability; **it does not measure the user's Intel Iris Xe**. For local GPU comparison use stock settings, no software flag, identical camera/route/viewport, and a sustained F2 observation on the same PC.

For a web-only comparison, build and serve the bundled frontend first, then pass `--chromium /path/to/chrome --url http://127.0.0.1:4173`. The optional `--app` switch is for an official Electron binary plus a staged app directory. No raw player screenshots or saves are included.

## Final candidate verification (25 December 2026)

The complete UI route passed in 100.6 seconds on Linux, using the official Electron 45.8.2 binary and packaged `minhhon://game` protocol. The cloud environment forbids Unix-domain singleton sockets, so only its single-instance check was omitted in a temporary **Linux QA copy**, never in the shipped Windows application. The 480×320 viewport used SwiftShader. This run is not a GPU-performance or physical speaker test.

- The 864×486 opening 3D movie and chapter-one movie each advanced 22 decoded frames during sampling; both changed actual image pixels, not merely captions.
- New-game audio was enabled, Web Audio was running, and peak sampled RMS reached 0.0588 (absolute sample peak 0.202).
- After returning the newly discovered invitation to the journal, the player encountered Mai in the open porch with no modal, no gallery and no debug cue. Software decoding took the built-in animated WebP fallback (512×288, 36 frames). A 1.32-second audio source started within 0.2 ms of the display event. The alternative 768×432 WebM is also in the release.
- The actual lock and deduction opened chapter two. The ledger used dark ink `rgb(52, 39, 31)` on paper `#cbb489`, progress contained five clues, and neither uncaught JavaScript errors nor failed HTTP responses were observed.

The tested `index.html` has SHA-256 `6b0cea41513aa2f81c45eaed8aab5aea99f64a75d94e7ea000ef54343e5594dc`; main JavaScript: `e80bc840a37924eb70b444bfd3880f1ae59db7a1d81df9f367b90745b5126820`. Once the additional Windows smoke job is enabled in CI, it separately exercises the actual packaged Windows executable without the temporary Linux-only adjustment.
