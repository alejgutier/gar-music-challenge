#!/usr/bin/env python3
"""Genera la edición de Windows como ZIP y como texto Kadabra v2."""

import base64
import hashlib
import json
from pathlib import Path
import shutil
from zipfile import ZIP_DEFLATED, ZipFile

from kadabra_build import (
    BUNDLE_KIND,
    BUNDLE_NAME,
    CONTENT_END,
    CONTENT_START,
    FILE_END,
    FILE_START,
    MANIFEST_END,
    MANIFEST_START,
    REQUIRED_FILES,
    VERSION_MARKER,
)

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
OUTPUT = ROOT / "entrega"


def runtime_files() -> dict[str, bytes]:
    files = {
        name: (ROOT / name).read_bytes()
        for name in ("Iniciar.bat", "iniciar.py", "WINDOWS.md", "REPERTORIO.md")
    }
    batch = files["Iniciar.bat"].replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
    files["Iniciar.bat"] = batch
    for path in sorted(DIST.rglob("*")):
        if path.is_file():
            files[path.relative_to(ROOT).as_posix()] = path.read_bytes()
    if not REQUIRED_FILES.issubset(files):
        raise SystemExit("Falta el frontend compilado. Ejecuta npm run build.")
    return files


def write_kadabra(files: dict[str, bytes]) -> None:
    manifest = {
        "format": VERSION_MARKER,
        "kind": BUNDLE_KIND,
        "name": "GAR Music Challenge para Windows",
        "file_count": len(files),
        "included_bytes": sum(map(len, files.values())),
    }
    with (OUTPUT / BUNDLE_NAME).open("w", encoding="utf-8", newline="\n") as stream:
        print(
            VERSION_MARKER, MANIFEST_START,
            json.dumps(manifest, ensure_ascii=False, indent=2),
            MANIFEST_END, sep="\n", file=stream,
        )
        for name, data in files.items():
            digest = hashlib.sha256(data).hexdigest()
            print(
                FILE_START, f"path: {name}", "mode: 0644", f"size: {len(data)}",
                f"sha256: {digest}", "content_encoding: base64", CONTENT_START,
                sep="\n", file=stream,
            )
            encoded = base64.b64encode(data).decode("ascii")
            for offset in range(0, len(encoded), 76):
                print(encoded[offset:offset + 76], file=stream)
            print(CONTENT_END, FILE_END, sep="\n", file=stream)


def main() -> None:
    files = runtime_files()
    OUTPUT.mkdir(exist_ok=True)
    with ZipFile(OUTPUT / "GAR-Music-Challenge-Windows.zip", "w", compression=ZIP_DEFLATED) as zip_file:
        for name, data in files.items():
            zip_file.writestr(f"GAR Music Challenge/{name}", data)
    write_kadabra(files)
    shutil.copyfile(ROOT / "scripts" / "kadabra_build.py", OUTPUT / "kadabra_build.py")


if __name__ == "__main__":
    main()
