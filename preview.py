"""Serve only the current standalone simulator through the owner preview."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

app = Path(__file__).with_name("index.html")


class Simulator(BaseHTTPRequestHandler):
    def do_HEAD(self):
        if self.path.partition("?")[0] not in ("/", "/index.html"):
            self.send_error(404)
            return
        data = app.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "private, no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        return data

    def do_GET(self):
        data = self.do_HEAD()
        if data is not None:
            self.wfile.write(data)


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 3000), Simulator).serve_forever()
