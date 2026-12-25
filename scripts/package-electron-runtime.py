"""Build a fresh Windows portable ZIP from the official Electron runtime ZIP.
No access to previous game releases, credentials or saved games is needed.
Usage: python scripts/package-electron-runtime.py electron-v45.8.2-win32-x64.zip Minh-Hon-v0.7.5-Windows-x64.zip
Run npm ci and npm run build first. Uses only Python standard library.
"""
import hashlib, json, re, shutil, struct, sys, zipfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
ELECTRON = "45.8.2"
SHA256 = "995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3"
if len(sys.argv) != 3:
    raise SystemExit(__doc__)
runtime, output = map(Path, sys.argv[1:])
if not runtime.is_file():
    raise SystemExit(f"Missing official Electron ZIP: {runtime}")
with runtime.open("rb") as f:
    digest = hashlib.file_digest(f, "sha256").hexdigest()
if digest != SHA256:
    raise SystemExit(f"Electron archive SHA256 mismatch. Expected {SHA256}; got {digest}")
dist = ROOT / "dist"
desktop = ROOT / "desktop"
pkg = json.loads((desktop / "package.json").read_text(encoding="utf-8"))
if not (dist / "index.html").is_file() or not (dist / "assets-packed/manifest.json").is_file():
    raise SystemExit("Run npm run build first.")
prefix = "MinhHon/"
game = prefix + "resources/app/game/"
output.parent.mkdir(parents=True, exist_ok=True)
with zipfile.ZipFile(runtime) as original, zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=3, allowZip64=True) as target:
    assert "electron.exe" in original.namelist(), "Not an official Windows raw runtime ZIP"
    for info in original.infolist():
        if info.is_dir():
            continue
        n = info.filename
        p = PurePosixPath(n)
        if p.is_absolute() or ".." in p.parts or "\\" in n:
            raise ValueError(f"Invalid archive member: {n}")
        dest = prefix + ("MinhHon.exe" if n == "electron.exe" else n)
        with original.open(info) as src, target.open(dest, "w", force_zip64=True) as dst:
            shutil.copyfileobj(src, dst, 1024 * 1024)
    for f in sorted(dist.rglob("*")):
        if f.is_file():
            target.write(f, game + f.relative_to(dist).as_posix())
    for name in ("main.cjs", "package.json"):
        target.write(desktop / name, prefix + "resources/app/" + name)
    for name in ("XEM-JUMPSCARE.bat", "XEM-LOI-3D.bat"):
        target.writestr(prefix + name, (desktop / name).read_text(encoding="utf-8").replace("\n", "\r\n"))
    target.write(desktop / "DOC-TRUOC-KHI-CHOI.txt", prefix + "DOC-TRUOC-KHI-CHOI.txt")
    for name in ("COT-TRUYEN.md", "V072-ASSET-REPAIR.md", "HUONG-MY-THUAT-HEM.md", "V074-PERFORMANCE-ENCOUNTERS.md", "V075-PLAYTEST-FIXES.md", "V075-ENCOUNTERS.md", "V075-FRAME-BUDGET.md", "V075-FILMS.md", "PLAYTEST.md"):
        target.write(ROOT / "docs" / name, prefix + name)
with zipfile.ZipFile(output) as z, zipfile.ZipFile(runtime) as original:
    if z.testzip() is not None:
        raise ValueError("Corrupt portable archive")
    names = set(z.namelist())
    assert z.getinfo(prefix + "MinhHon.exe").CRC == original.getinfo("electron.exe").CRC
    with z.open(prefix + "MinhHon.exe") as f:
        pe = f.read(4096)
        off = struct.unpack_from("<I", pe, 0x3C)[0]
        assert pe[:2] == b"MZ" and pe[off:off+4] == b"PE\0\0"
        assert struct.unpack_from("<H", pe, off+4)[0] == 0x8664
    for fn in ("index.html", "scare-preview.html", "scare-preview.css", "scare-preview.js"):
        assert game + fn in names
    for uri in re.findall(r'(?:src|href)="(/assets/[^"]+)"', z.read(game + "index.html").decode()):
        assert game + uri.lstrip("/") in names
    manifest = json.loads(z.read(game + "assets-packed/manifest.json"))
    assert len(manifest) == 55
    for asset in manifest:
        for key in ("model", "compactModel", "color", "normal", "roughness"):
            if asset.get(key):
                assert game + asset[key] in names, asset[key]
        if asset.get("distant"):
            assert game + asset["distant"]["path"] in names
        if asset.get("model"):
            assert asset["model"].endswith(".glb")
    assert sum("model" in a for a in manifest) == 41
    films = ["prologue", *[f"chapter-{i}" for i in range(6)],
             "ending-liberate", "ending-leave", "ending-accept"]
    for name in [*(f"films/{i}.webm" for i in films), "films/chapter-2-gentle.webm", "encounters/mai-door.webm"]:
        info = z.getinfo(game + name)
        assert info.file_size > 1024, name
        with z.open(info) as data:
            assert data.read(4) == b"\x1a\x45\xdf\xa3", name  # EBML/WebM
    assert game + "encounters/mai-door.webp" in names
    for name in ("courtyard", "timber-room", "step", "paper", "chair", "ceramic", "shutter"):
        info = z.getinfo(game + f"audio/{name}.wav")
        with z.open(info) as data:
            header = data.read(12)
            assert header[:4] == b"RIFF" and header[8:] == b"WAVE", name
    assert not any(n.endswith(".part.webm") for n in names), "Incomplete film included in ZIP"
    assert json.loads(z.read(prefix + "resources/app/package.json"))["version"] == pkg["version"]
    print(json.dumps({"version": pkg["version"], "electron": ELECTRON, "runtimeSha256": digest,
                      "files": len(names), "zipBytes": output.stat().st_size,
                      "verification": "ZIP CRC, PE x64, packed models, film and audio headers verified; not a Windows runtime test"}, indent=2))
