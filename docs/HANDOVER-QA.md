# Verification receipt — handover source snapshot v0.7.2

- Baseline Git commit: d209a5923b0bc0320f6b66e78400067bbb1ffc8f
- Fresh archive copied source files, independent `npm ci` succeeded.
- Node.js 24.24.0 / npm 11.21.3.
- `npm test`: 38 passed, 0 failed. This includes Node GLTFLoader geometry parse with mocked image decoding (41 models), not GPU.
- `npm run build`: TypeScript and Vite passed, separate scare preview built.
- `node scripts/test-desktop-protocol.cjs`: passed.
- `node scripts/test-desktop-protocol.cjs --scare-preview`: passed.
- Official Electron win32-x64 v45.8.2 runtime SHA256 matched 995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3.
- Fresh `scripts/package-electron-runtime.py` successfully produced a portable ZIP (457 files, 324353573 bytes). CRC, PE x64, linked web assets and self-contained model paths verified.
- Windows runtime/GPU playtest: **not verified**. User reported load failure on v0.7.1; v0.7.2 repair awaiting confirmation. No measured FPS or production visual quality claim.
- ZIP source preserves originals and regenerated public/assets-packed, excludes all installed dependencies, dist, Git history, private settings, saves and runtime Electron binaries.
