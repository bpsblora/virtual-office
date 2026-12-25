"""Build a standalone Pages ZIP. Only include public V2 files and registered PNGs."""

import argparse
import json
from pathlib import Path
import re
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "assets"
DEMO_CONFIG = "export const ENDPOINT = null;\n"


def public_files():
    for file in (
        "art-source/people.js", "art-source/motion.js", "art-source/pixels.js", "art-source/office.js",
        "maps/layout.json",
        "index.html", "aset.html", "karakter.html", "assets/logo.svg", "assets/pack.json",
        "vendor/phaser.min.js", "vendor/LICENSE.md",
        "vendor/pixel-ui/PixelifySans-Bold.woff2", "vendor/pixel-ui/OFL.txt",
        "vendor/pixel-ui/LICENSE-icons.txt", "vendor/pixel-ui/map.svg",
        "vendor/pixel-ui/target.svg", "vendor/pixel-ui/plus.svg", "vendor/pixel-ui/minus.svg",
        "maps/lantai1.json", "maps/lantai2.json", "maps/colliders.json",
    ):
        yield ROOT / file
    yield from (ROOT / "js").rglob("*.js")
    yield from (ROOT / "css").glob("*.css")
    yield from (ASSETS / "templates").glob("*.png")
    config = json.loads((ASSETS / "pack.json").read_text(encoding="utf-8-sig"))
    groups = [config.get(name, {}) for name in ("character", "office", "portraits")]
    groups.extend(config.get("variants", {}).values())
    for group in groups:
        for paths in group.values():
            for path in ([paths] if isinstance(paths, str) else paths):
                if not re.fullmatch(r"([a-zA-Z0-9_-]+/)+[a-zA-Z0-9_-]+\.png", path):
                    raise ValueError(path)
                yield ASSETS / path


def build(target, *, demo_only=False):
    files = sorted(set(public_files()))
    for file in files:
        if not file.is_file() or file.resolve() != file:
            raise ValueError(f"Periksa berkas {file}")
    if demo_only:
        for file in files:
            if file == ROOT / "js/network/config.js":
                continue
            if file.suffix in {".js", ".json", ".html", ".css", ".svg"}:
                content = file.read_bytes().lower()
                if any(host in content for host in (b"script.google.com", b"script.googleusercontent.com", b"docs.google.com/spreadsheets")):
                    raise ValueError(f"Referensi Google ditemukan di {file}")
    with ZipFile(target, "x", ZIP_DEFLATED, compresslevel=9) as archive:
        for file in files:
            name = file.relative_to(ROOT).as_posix()
            if demo_only and name == "js/network/config.js":
                archive.writestr(name, DEMO_CONFIG)
            else:
                archive.write(file, name)
        archive.writestr(".nojekyll", b"")
    with ZipFile(target) as archive:
        assert archive.testzip() is None
        assert "index.html" in archive.namelist()
        if demo_only and archive.read("js/network/config.js") != DEMO_CONFIG.encode():
            raise ValueError("Konfigurasi simulasi tidak sesuai.")
        print(f"{target} · {len(archive.namelist())} berkas")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--demo-only", action="store_true", help="Kunci simulasi tanpa alamat Apps Script.")
    parser.add_argument("zip", type=Path, help="Nama ZIP baru, misalnya SIREJA-V2-Pages.zip")
    args = parser.parse_args()
    if args.zip.suffix.lower() != ".zip":
        parser.error("Gunakan nama berakhiran .zip")
    build(args.zip.resolve(), demo_only=args.demo_only)
