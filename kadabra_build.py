#!/usr/bin/env python3
"""Restaura GAR desde un TXT Kadabra v2 con la biblioteca estándar de Python."""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
from pathlib import Path
import re
import shutil
import sys

# Marcadores del formato KADABRA_PROJECT_V2 usado en Dagflow.
VERSION_MARKER = "KADABRA_PROJECT_V2"
MANIFEST_START = "===== KADABRA MANIFEST START ====="
MANIFEST_END = "===== KADABRA MANIFEST END ====="
FILE_START = "===== KADABRA FILE START ====="
FILE_END = "===== KADABRA FILE END ====="
CONTENT_START = "===== KADABRA CONTENT START ====="
CONTENT_END = "===== KADABRA CONTENT END ====="

BUNDLE_NAME = "GAR_Music_Challenge_KADABRA.txt"
BUNDLE_KIND = "gar_windows_runtime"
REQUIRED_FILES = {"iniciar.py", "dist/index.html", "dist/sw.js"}
SAFE_COMPONENT = re.compile(r"[A-Za-z0-9_-][A-Za-z0-9._-]*")
WINDOWS_RESERVED = re.compile(r"CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9]", re.I)


def read_bundle(bundle: Path) -> dict[str, bytes]:
    raw = bundle.read_text(encoding="utf-8-sig")
    prefix, _, body = raw.partition(MANIFEST_START + "\n")
    if prefix != VERSION_MARKER + "\n":
        raise ValueError("El archivo no tiene formato Kadabra v2.")
    manifest_text, separator, body = body.partition("\n" + MANIFEST_END + "\n")
    if not separator:
        raise ValueError("El manifiesto está incompleto.")
    manifest = json.loads(manifest_text)
    if not isinstance(manifest, dict) or manifest.get("kind") != BUNDLE_KIND:
        raise ValueError("El paquete no corresponde a GAR.")

    prefix, *blocks = body.split(FILE_START + "\n")
    if prefix.strip() or len(blocks) != manifest.get("file_count"):
        raise ValueError("La cantidad de archivos no coincide con el manifiesto.")

    files: dict[str, bytes] = {}
    seen = set()
    for block in blocks:
        header_text, separator, content = block.partition(CONTENT_START + "\n")
        encoded, end, tail = content.partition(CONTENT_END + "\n" + FILE_END)
        if not separator or not end or tail.strip():
            raise ValueError("Hay un bloque de archivo incompleto.")
        headers = dict(line.split(": ", 1) for line in header_text.splitlines())
        relative = headers.get("path", "")
        parts = relative.split("/")
        if any(
            not SAFE_COMPONENT.fullmatch(part)
            or part.endswith(".")
            or WINDOWS_RESERVED.fullmatch(part.partition(".")[0])
            for part in parts
        ):
            raise ValueError(f"Ruta inválida en el paquete: {relative}")
        if relative.casefold() in seen:
            raise ValueError(f"Archivo duplicado: {relative}")
        seen.add(relative.casefold())
        if headers.get("content_encoding") != "base64":
            raise ValueError(f"Codificación desconocida en {relative}.")
        data = base64.b64decode("".join(encoded.split()), validate=True)
        if len(data) != int(headers.get("size", "-1")):
            raise ValueError(f"Tamaño incorrecto en {relative}.")
        if hashlib.sha256(data).hexdigest() != headers.get("sha256"):
            raise ValueError(f"SHA-256 incorrecto en {relative}.")
        files[relative] = data

    if (
        not REQUIRED_FILES.issubset(files)
        or sum(map(len, files.values())) != manifest.get("included_bytes")
    ):
        raise ValueError("Al paquete le faltan archivos de GAR.")
    return files


def restore(bundle: Path, target: Path) -> int:
    files = read_bundle(bundle)
    target.parent.mkdir(parents=True, exist_ok=True)
    try:
        target.mkdir()
    except FileExistsError:
        raise ValueError(f"Ya existe {target}. Elige una carpeta nueva.") from None
    try:
        for relative, data in files.items():
            path = target / relative
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    except OSError:
        shutil.rmtree(target, ignore_errors=True)
        raise
    return len(files)


def main() -> int:
    parser = argparse.ArgumentParser(description="Restaura GAR Music Challenge desde Kadabra.")
    parser.add_argument("bundle", nargs="?", type=Path, default=Path(BUNDLE_NAME))
    parser.add_argument("target", nargs="?", type=Path, default=Path("GAR Music Challenge"))
    args = parser.parse_args()
    try:
        count = restore(args.bundle, args.target)
    except (OSError, ValueError) as error:
        print(f"Kadabra: {error}", file=sys.stderr)
        return 1
    print(f"Kadabra verificó y restauró {count} archivos en {args.target.absolute()}.")
    print(r"Abre PowerShell en esa carpeta y ejecuta: py -3 .\iniciar.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
