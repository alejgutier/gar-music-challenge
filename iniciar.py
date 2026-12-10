"""Sirve la edición compilada en el equipo del organizador con Python 3."""
import os
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent / "dist"
ADDRESS = ("127.0.0.1", 4285)
URL = "http://127.0.0.1:4285/"

def main():
    if not (ROOT / "index.html").is_file():
        raise SystemExit("Falta la edición compilada. Ejecuta npm ci y npm run build.")
    handler = partial(SimpleHTTPRequestHandler, directory=os.fspath(ROOT))
    try:
        server = ThreadingHTTPServer(ADDRESS, handler)
    except OSError:
        try:
            with urlopen(URL, timeout=2) as response:
                current = response.read(4096).decode("utf-8")
        except OSError:
            current = ""
        if "<title>gar music challenge" in current.lower():
            webbrowser.open(URL)
            return
        raise SystemExit("El puerto 4285 está ocupado. Ciérralo y vuelve a iniciar.")
    print("GAR Music Challenge · " + URL, flush=True)
    print("Mantén esta ventana abierta durante el concurso. Ctrl+C para cerrar.")
    webbrowser.open(URL)
    with server:
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__ == "__main__":
    main()
