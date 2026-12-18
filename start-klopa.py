"""Run the local Klopa demo with a stable browser origin."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
import webbrowser


ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1"
PORT = 8000
URL = f"http://{HOST}:{PORT}/#business/delivery"


class DemoHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        url_path = unquote(urlsplit(self.path).path)
        target = Path(self.translate_path(self.path)).resolve()
        try:
            relative = target.relative_to(ROOT)
        except ValueError:
            self.send_error(404)
            return None
        is_page = url_path in ("/", "/index.html") and relative in (
            Path("."), Path("index.html")
        )
        is_asset = relative.parts and relative.parts[0] in ("css", "img", "js") and target.is_file()
        engine = Path("klopa-floor-engine")
        is_floor_engine = target.is_file() and (
            relative == engine / "index.html"
            or relative.is_relative_to(engine / "css")
            or relative.is_relative_to(engine / "js")
        )
        if not (is_page or is_asset or is_floor_engine):
            self.send_error(404)
            return None
        return super().send_head()


def main():
    try:
        server = ThreadingHTTPServer((HOST, PORT), DemoHandler)
    except OSError as error:
        print(f"Could not start Klopa on port {PORT}: {error}")
        print(f"If Klopa is already running, open {URL}")
        return 1
    with server:
        print(f"Klopa is available at {URL}", flush=True)
        print("Keep this window open while using the demo. Press Ctrl+C to stop it.", flush=True)
        webbrowser.open(URL)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
