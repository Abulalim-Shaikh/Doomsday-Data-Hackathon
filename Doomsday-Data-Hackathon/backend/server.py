"""
Zero-dependency dummy backend server using Python's built-in HTTP server.
This lets you test the full frontend <-> backend connection immediately without
installing any extra Python packages yet.

Run with:
    python server.py
(or on Windows with MSYS2 Python: "C:\\msys64\\mingw64\\bin\\python.exe" server.py)
"""

import json
import os
from http.server import BaseHTTPRequestHandler, HTTPServer

from pipeline.analyzer import analyze_text
from pipeline.url_extractor import extract_text_from_url

HOST = os.environ.get("HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", "8000"))
MAX_CHARS = 10000


class DummyBackendHandler(BaseHTTPRequestHandler):
    """Handles CORS preflight, GET /health, and POST /analyze requests."""

    def _send_cors_headers(self):
        # Allow local Vite dev server (localhost:5173) to call this backend.
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _send_json(self, status_code: int, payload: dict):
        body = json.dumps(payload, indent=2).encode("utf-8")
        self.send_response(status_code)
        self._send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors_headers()
        self.end_headers()

    def do_GET(self):
        if self.path == "/health":
            self._send_json(200, {"status": "ok", "mode": "dummy-python-stdlib"})
            return
        self._send_json(404, {"detail": "Not found. Use POST /analyze or GET /health."})

    def do_POST(self):
        try:
            content_length = int(self.headers.get("Content-Length", "0"))
            raw_body = self.rfile.read(content_length).decode("utf-8")
            data = json.loads(raw_body) if raw_body else {}
        except (ValueError, UnicodeDecodeError):
            self._send_json(400, {"detail": "Request body must be valid JSON."})
            return

        if self.path == "/extract-url":
            url = data.get("url", "")
            if not isinstance(url, str) or not url.strip():
                self._send_json(400, {"detail": "Field 'url' must be a non-empty string."})
                return
            try:
                extracted = extract_text_from_url(url)
                self._send_json(200, extracted)
            except ValueError as exc:
                self._send_json(422, {"detail": str(exc)})
            return

        if self.path != "/analyze":
            self._send_json(404, {"detail": "Not found. Use POST /analyze or POST /extract-url."})
            return

        text = data.get("text", "")
        if not isinstance(text, str) or not text.strip():
            self._send_json(400, {"detail": "Field 'text' must be a non-empty string."})
            return

        if len(text.strip()) > MAX_CHARS:
            self._send_json(400, {"detail": f"Passage exceeds {MAX_CHARS} characters."})
            return

        result = analyze_text(text)
        self._send_json(200, result)


if __name__ == "__main__":
    server = HTTPServer((HOST, PORT), DummyBackendHandler)
    print(f"Dummy backend running on http://{HOST}:{PORT}")
    print("Endpoints: GET /health, POST /analyze, POST /extract-url")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down dummy backend.")
        server.server_close()
