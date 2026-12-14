"""Single-user HTTP service. Run behind an HTTPS reverse proxy."""

import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import sqlite3
import threading
import time
from http.cookies import CookieError, SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


BASE = Path(__file__).resolve().parent
PUBLIC = BASE / os.environ.get("INKSTONE_PUBLIC", "public")
GATE = BASE / "gate"
KEY_PATH = Path("/run/secrets/inkstone_digest")
ORIGIN = os.environ.get("INKSTONE_ORIGIN", "https://study.example")
COOKIE = "__Host-inkstone"
SESSION_COOKIE = re.compile(rf"(?:^|;\s*){re.escape(COOKIE)}\s*=")
TTL = 30 * 24 * 60 * 60
MAX_STATE_BYTES = 4 * 1024 * 1024
SHARED = {"/river.webp", "/river.png", "/seal.svg", "/vendor/newsreader.woff2", "/vendor/dm-sans.woff2",
          "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/sw.js", "/offline.html"}
GATE_ASSETS = {"/gate/login.css": GATE / "login.css", "/gate/login.js": GATE / "login.js"}
TYPES = {
    ".webmanifest": "application/manifest+json", ".webp": "image/webp",
    ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
    ".html": "text/html; charset=utf-8", ".md": "text/plain; charset=utf-8",
    ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".svg": "image/svg+xml",
}


class Sessions:
    def __init__(self, digest):
        if not re.fullmatch(rb"[0-9a-f]{64}", digest):
            raise ValueError("Expected the lowercase SHA-256 digest of a random 32-byte access key.")
        self.verifier = bytes.fromhex(digest.decode("ascii"))
        self.active = {}
        self.lock = threading.Lock()

    def login(self, candidate):
        check = hashlib.sha256(candidate).digest()
        if not hmac.compare_digest(self.verifier, check):
            return None
        token = secrets.token_hex(32)
        with self.lock:
            # A small set of device sessions, revoked on logout or server restart.
            if len(self.active) >= 16:
                self.active.pop(next(iter(self.active)))
            self.active[hashlib.sha256(token.encode()).digest()] = time.monotonic() + TTL
        return token

    def remaining(self, cookie, revoke=False):
        jar = SimpleCookie()
        try:
            jar.load(cookie)
        except CookieError:
            return 0
        if COOKIE not in jar:
            return 0
        digest = hashlib.sha256(jar[COOKIE].value.encode()).digest()
        with self.lock:
            expires = self.active.get(digest, 0)
            remaining = max(0, expires - time.monotonic())
            if revoke or not remaining:
                self.active.pop(digest, None)
            return remaining

    def verify(self, cookie, revoke=False):
        return self.remaining(cookie, revoke) > 0


class StateStore:
    """One versioned snapshot shared by the learner's devices."""

    def __init__(self, path):
        if not path or Path(path).resolve().is_relative_to(PUBLIC):
            raise ValueError("INKSTONE_DB must point outside the public directory.")
        self.lock = threading.Lock()
        # The connection outlives requests so :memory: also works across threads.
        self.db = sqlite3.connect(path, check_same_thread=False)
        try:
            with self.db:
                self.db.execute("""
                    CREATE TABLE IF NOT EXISTS study_state (
                        id INTEGER PRIMARY KEY CHECK (id = 1),
                        version INTEGER NOT NULL CHECK (version >= 0),
                        data TEXT NOT NULL
                    )
                """)
                self.db.execute("INSERT OR IGNORE INTO study_state VALUES (1, 0, 'null')")
        except Exception:
            self.db.close()
            raise

    def load(self):
        with self.lock:
            version, data = self.db.execute("SELECT version, data FROM study_state WHERE id = 1").fetchone()
        return {"version": version, "data": json.loads(data)}

    def save(self, version, data):
        # The comparison and update are a single SQL write, even across processes.
        with self.lock, self.db:
            result = self.db.execute(
                "UPDATE study_state SET data = ?, version = version + 1 WHERE id = 1 AND version = ?",
                (data, version),
            )
            if result.rowcount == 1:
                return True, version + 1
            return False, self.db.execute("SELECT version FROM study_state WHERE id = 1").fetchone()[0]

    def close(self):
        with self.lock:
            self.db.close()


def unique_fields(pairs):
    fields = dict(pairs)
    if len(fields) != len(pairs):
        raise ValueError("Duplicate JSON key")
    return fields


class InkstoneServer(ThreadingHTTPServer):
    def __init__(self, address, key, origin=ORIGIN):
        self.sessions = Sessions(key)
        self.origin = origin
        self.host = urlsplit(origin).netloc
        # Request paths are only dictionary keys. Never resolve an incoming path on disk.
        self.files = {
            "/" + path.relative_to(PUBLIC).as_posix(): path
            for path in PUBLIC.rglob("*")
            if path.is_file() and not path.is_symlink() and path.resolve().is_relative_to(PUBLIC)
            and not any(part.startswith(".") for part in path.relative_to(PUBLIC).parts)
        }
        self.files["/AUDIO.md"] = BASE / "AUDIO.md"
        self.state = StateStore(os.environ.get("INKSTONE_DB", ":memory:"))
        super().__init__(address, Handler)

    def server_close(self):
        super().server_close()
        self.state.close()


class Handler(BaseHTTPRequestHandler):
    timeout = 15
    server_version = "Inkstone"
    sys_version = ""

    def log_message(self, *args):
        # Keep paths, credentials and cookie values out of the container logs.
        pass

    def handle(self):
        try:
            super().handle()
        except ConnectionError:
            # A mobile client went offline or cancelled a navigation/download.
            pass

    def end_headers(self):
        self.send_header("Cache-Control", "private, no-store")
        self.send_header("Referrer-Policy", "same-origin")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("X-Robots-Tag", "noindex, nofollow")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        microphone = "self" if getattr(self, "app_page", False) else ""
        self.send_header("Permissions-Policy", f"camera=(), microphone=({microphone}), geolocation=()")
        self.send_header("Content-Security-Policy", (
            "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data: blob:; font-src 'self'; media-src 'self' blob:; "
            "connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; "
            "form-action 'self'; frame-ancestors 'none'"
        ))
        super().end_headers()

    def respond(self, status, body, mime="application/json; charset=utf-8", headers=None):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        for header, value in (headers or {}).items():
            self.send_header(header, value)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def session_response(self, authenticated, token=None):
        headers = {}
        if token is not None:
            headers["Set-Cookie"] = (
                f"{COOKIE}={token}; Path=/; Max-Age={TTL if token else 0}; "
                "Secure; HttpOnly; SameSite=Strict"
            )
            if not token:
                # Clear this origin's offline library and private browser storage.
                # The host-only session cookie is expired separately above.
                headers["Clear-Site-Data"] = '"cache", "storage"'
        self.respond(200, json.dumps({"authenticated": authenticated}).encode(), headers=headers)

    def state_request(self):
        # Browsers routinely omit Origin on same-origin GET and HEAD requests.
        origins = self.headers.get_all("Origin")
        check_origin = self.command == "PUT" or origins is not None
        if (self.headers.get_all("Host") != [self.server.host]
                or (check_origin and origins != [self.server.origin])
                or self.headers.get_all("Sec-Fetch-Site") not in (None, ["same-origin"], ["none"])):
            return self.respond(403, b'{"error":"Invalid origin"}')
        cookies = self.headers.get_all("Cookie", [])
        if len(cookies) != 1 or len(SESSION_COOKIE.findall(cookies[0])) != 1:
            return self.respond(401, b'{"error":"Sign in required"}')
        remaining = int(self.server.sessions.remaining(cookies[0]))
        if not remaining:
            return self.respond(401, b'{"error":"Sign in required"}')

        if self.command != "PUT":
            try:
                snapshot = self.server.state.load()
                body = json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")).encode()
            except (sqlite3.Error, ValueError, RecursionError):
                return self.respond(503, b'{"error":"Storage unavailable"}')
            return self.respond(200, body, headers={"X-Inkstone-Session-Seconds": str(remaining)})
        self.save_state()

    def save_state(self):
        types = self.headers.get_all("Content-Type", [])
        if (len(types) != 1 or "Content-Encoding" in self.headers or not re.fullmatch(
                r'application/json(?:\s*;\s*charset\s*=\s*(?:utf-8|"utf-8"))?\s*', types[0], re.I)):
            return self.respond(415, b'{"error":"UTF-8 JSON required"}')
        lengths = self.headers.get_all("Content-Length", [])
        if ("Transfer-Encoding" in self.headers or len(lengths) != 1
                or not re.fullmatch(r"[0-9]{1,16}", lengths[0])):
            return self.respond(400, b'{"error":"Invalid body length"}')
        length = int(lengths[0])
        if length > MAX_STATE_BYTES:
            return self.respond(413, b'{"error":"State too large"}')
        try:
            body = self.rfile.read(length)
            if len(body) != length:
                raise ValueError("Incomplete body")
            payload = json.loads(body.decode("utf-8"), object_pairs_hook=unique_fields)
            if (not isinstance(payload, dict) or payload.keys() != {"version", "data"}
                    or type(payload["version"]) is not int or not 0 <= payload["version"] < 2**63 - 1
                    or not isinstance(payload["data"], dict)):
                raise ValueError("Invalid snapshot")
            data = json.dumps(payload["data"], ensure_ascii=False, allow_nan=False, separators=(",", ":"))
            saved, version = self.server.state.save(payload["version"], data)
        except (ValueError, RecursionError):
            return self.respond(400, b'{"error":"Invalid state"}')
        except sqlite3.Error:
            return self.respond(503, b'{"error":"Storage unavailable"}')
        if not saved:
            return self.respond(409, json.dumps({"error": "Version conflict", "version": version}).encode())
        self.respond(200, json.dumps({"version": version}).encode())

    def do_PUT(self):
        if self.path.partition("?")[0] != "/api/state":
            return self.respond(404, b'{"error":"Not found"}')
        self.state_request()

    def do_POST(self):
        if (self.headers.get_all("Origin") != [self.server.origin]
                or self.headers.get_all("Host") != [self.server.host]):
            return self.respond(403, b'{"error":"Invalid origin"}')
        path = self.path.partition("?")[0]
        if path == "/api/logout":
            self.server.sessions.verify(self.headers.get("Cookie", ""), revoke=True)
            return self.session_response(False, "")
        if path != "/api/login":
            return self.respond(404, b'{"error":"Not found"}')
        if self.headers.get_content_type() != "application/json":
            return self.respond(415, b'{"error":"JSON required"}')
        lengths = self.headers.get_all("Content-Length", [])
        if ("Transfer-Encoding" in self.headers or len(lengths) != 1
                or not re.fullmatch(r"[0-9]{1,4}", lengths[0]) or int(lengths[0]) > 1024):
            return self.respond(400, b'{"error":"Invalid body length"}')
        try:
            data = json.loads(self.rfile.read(int(lengths[0])).decode("utf-8"))
            candidate = data["key"].encode("ascii")
        except (ValueError, KeyError, TypeError, AttributeError):
            return self.respond(400, b'{"error":"Invalid request"}')
        token = self.server.sessions.login(candidate)
        if token is None:
            return self.respond(401, b'{"error":"Invalid key"}')
        self.session_response(True, token)

    def do_GET(self):
        path = self.path.partition("?")[0]
        if path == "/api/state":
            return self.state_request()
        remaining = int(self.server.sessions.remaining(self.headers.get("Cookie", "")))
        authenticated = remaining > 0
        if path == "/api/session":
            return self.session_response(authenticated)
        if path in {"/", "/index.html"}:
            if not authenticated:
                return self.file(GATE / "index.html")
            # The worker must never mistake a 200 sign-in form for an offline app.
            self.app_page = True
            return self.respond(200, self.server.files["/index.html"].read_bytes(), TYPES[".html"],
                                {"X-Inkstone-Session-Seconds": str(remaining)})
        if path in GATE_ASSETS:
            return self.file(GATE_ASSETS[path])
        if path not in self.server.files:
            return self.respond(404, b'{"error":"Not found"}')
        if not authenticated and path not in SHARED:
            return self.respond(401, b'{"error":"Sign in required"}')
        self.file(self.server.files[path])

    do_HEAD = do_GET

    def file(self, path):
        mime = TYPES.get(path.suffix) or mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        body = path.read_bytes()
        if path.suffix != ".mp3":
            return self.respond(200, body, mime)
        # Some mobile audio players probe clips with a short byte range first.
        headers = {"Accept-Ranges": "bytes"}
        match = re.fullmatch(r"bytes=([0-9]{0,12})-([0-9]{0,12})", self.headers.get("Range", ""))
        if not match or not any(match.groups()):
            return self.respond(200, body, mime, headers)
        first, last = match.groups()
        size = len(body)
        start = int(first) if first else max(0, size - int(last))
        end = min(int(last), size - 1) if last and first else size - 1
        if start > end:
            return self.respond(416, b"", mime, {"Content-Range": f"bytes */{size}"})
        headers["Content-Range"] = f"bytes {start}-{end}/{size}"
        self.respond(206, body[start:end + 1], mime, headers)


if __name__ == "__main__":
    with InkstoneServer(("0.0.0.0", 8080), KEY_PATH.read_bytes().strip()) as server:
        server.serve_forever()
