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

from pipeline.analyzer import analyze_text, get_health_status
from pipeline.classifier import ModelNotLoadedError, is_model_loaded
from pipeline.retrieval import IndexNotLoadedError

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
            self._send_json(200, get_health_status())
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

        if self.path != "/analyze":
            self._send_json(404, {"detail": "Not found. Use POST /analyze or GET /health."})
            return

        text = data.get("text", "")
        if not isinstance(text, str) or not text.strip():
            self._send_json(400, {"detail": "Field 'text' must be a non-empty string."})
            return

        if len(text.strip()) > MAX_CHARS:
            self._send_json(400, {"detail": f"Passage exceeds {MAX_CHARS} characters."})
            return

        try:
            result = analyze_text(text)
            self._send_json(200, result)
        except (ModelNotLoadedError, IndexNotLoadedError) as exc:
            self._send_json(503, {"detail": str(exc)})


if __name__ == "__main__":
    model_status = (
        "Trained TF-IDF + Logistic Regression (LIME enabled)"
        if is_model_loaded()
        else "Fallback keyword dummy (run train_model.py first)"
    )
    server = HTTPServer((HOST, PORT), DummyBackendHandler)
    print(f"ClaimLens backend running on http://{HOST}:{PORT}")
    print(f"ML Classifier: {model_status}")
    print("Endpoints: GET /health, POST /analyze")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down dummy backend.")
        server.server_close()
