"""Small private Mandarin study service. Run behind an HTTPS reverse proxy."""

import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import sqlite3
import sys
import threading
import time
from http.cookies import CookieError, SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


BASE = Path(__file__).resolve().parent
# The isolated production runtime omits the script's own directory.
if sys.flags.isolated:
    sys.path.insert(0, str(BASE))
import studio

PUBLIC = BASE / os.environ.get("INKSTONE_PUBLIC", "public")
GATE = BASE / "gate"
KEY_PATH = Path("/run/secrets/inkstone_digest")
ORIGIN = os.environ.get("INKSTONE_ORIGIN", "https://study.example")
COOKIE = "__Host-inkstone"
SESSION_COOKIE = re.compile(rf"(?:^|;\s*){re.escape(COOKIE)}\s*=")
TTL = 30 * 24 * 60 * 60
MAX_STATE_BYTES = 4 * 1024 * 1024
SHARED = {"/river.webp", "/river.png", "/seal.svg", "/vendor/newsreader.woff2", "/vendor/dm-sans.woff2",
          "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/sw.js", "/offline.html",
          "/record.js", "/style.css"}
GATE_ASSETS = {"/gate/login.css": GATE / "login.css", "/gate/login.js": GATE / "login.js"}
TYPES = {
    ".webmanifest": "application/manifest+json", ".webp": "image/webp",
    ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
    ".html": "text/html; charset=utf-8", ".md": "text/plain; charset=utf-8",
    ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".pdf": "application/pdf",
}


NOTEBOOK_HEADER = "X-Inkstone-Notebook"


def parse_verifiers(config):
    """Each line binds a stable positive profile ID to a private key digest."""
    if re.fullmatch(rb"[0-9a-f]{64}", config):
        config = b"1:" + config
    verifiers = {}
    for line in config.splitlines():
        match = re.fullmatch(rb"([1-9][0-9]{0,17}):([0-9a-f]{64})", line)
        if not match:
            raise ValueError("Invalid profile configuration.")
        profile = int(match[1])
        verifier = bytes.fromhex(match[2].decode("ascii"))
        if profile in verifiers or verifier in verifiers.values():
            raise ValueError("Profile IDs and verifiers must be unique.")
        verifiers[profile] = verifier
    if not verifiers:
        raise ValueError("At least one access key is required.")
    return verifiers


class Sessions:
    def __init__(self, config):
        self.verifiers = parse_verifiers(config)
        self.require_binding = b":" in config
        self.active = {}
        self.lock = threading.Lock()

    def login(self, candidate):
        check = hashlib.sha256(candidate).digest()
        owner = None
        for profile, verifier in self.verifiers.items():
            if hmac.compare_digest(verifier, check):
                owner = profile
        if owner is None:
            return None
        token = secrets.token_hex(32)
        with self.lock:
            # A login from one learner cannot evict a different learner's session.
            own = [key for key, (pid, _) in self.active.items() if pid == owner]
            if len(own) >= 16:
                self.active.pop(own[0])
            self.active[hashlib.sha256(token.encode()).digest()] = (owner, time.monotonic() + TTL)
        return token

    def resolve(self, cookie, revoke=False):
        if len(SESSION_COOKIE.findall(cookie)) != 1:
            return None, 0
        jar = SimpleCookie()
        try:
            jar.load(cookie)
        except CookieError:
            return None, 0
        if COOKIE not in jar:
            return None, 0
        digest = hashlib.sha256(jar[COOKIE].value.encode()).digest()
        with self.lock:
            owner, expires = self.active.get(digest, (None, 0))
            remaining = max(0, expires - time.monotonic())
            if revoke or not remaining:
                self.active.pop(digest, None)
            return (owner if remaining else None), remaining

    def verify(self, cookie, revoke=False):
        return self.resolve(cookie, revoke)[0] is not None


class StateStore:
    """One revision sequence per profile, with a separate offline identity per reset."""

    def __init__(self, path, profiles=(1,)):
        if not path or Path(path).resolve().is_relative_to(PUBLIC):
            raise ValueError("INKSTONE_DB must point outside the public directory.")
        self.lock = threading.Lock()
        self.db = sqlite3.connect(path, check_same_thread=False)
        try:
            with self.db:
                self.db.execute("BEGIN IMMEDIATE")
                columns = [col[1] for col in self.db.execute("PRAGMA table_info(study_state)")]
                legacy = columns == ["id", "version", "data"]
                if legacy:
                    # v1/v2 only allowed id = 1. Preserve its entire snapshot on upgrade.
                    self.db.execute("ALTER TABLE study_state RENAME TO previous_state")
                self.db.execute("""
                    CREATE TABLE IF NOT EXISTS study_state (
                        id INTEGER PRIMARY KEY CHECK (id > 0),
                        version INTEGER NOT NULL CHECK (version >= 0),
                        data TEXT NOT NULL,
                        notebook TEXT UNIQUE NOT NULL
                    )
                """)
                if legacy:
                    self.db.execute("""
                        INSERT INTO study_state (id, version, data, notebook)
                        SELECT id, version, data, ? FROM previous_state
                    """, (secrets.token_hex(16),))
                    self.db.execute("DROP TABLE previous_state")
                for profile in profiles:
                    self.db.execute("""
                        INSERT INTO study_state (id, version, data, notebook) VALUES (?, 0, 'null', ?)
                        ON CONFLICT(id) DO NOTHING
                    """, (profile, secrets.token_hex(16)))
                self.notebooks = dict(self.db.execute("SELECT id, notebook FROM study_state"))
        except Exception:
            self.db.close()
            raise

    def load(self, profile):
        with self.lock:
            version, data = self.db.execute(
                "SELECT version, data FROM study_state WHERE id = ?", (profile,)
            ).fetchone()
        return {"version": version, "data": json.loads(data)}

    def save(self, profile, version, data):
        with self.lock, self.db:
            result = self.db.execute(
                "UPDATE study_state SET data = ?, version = version + 1 WHERE id = ? AND version = ?",
                (data, profile, version),
            )
            if result.rowcount == 1:
                return True, version + 1
            return False, self.db.execute(
                "SELECT version FROM study_state WHERE id = ?", (profile,)
            ).fetchone()[0]

    def reset_progress(self, profile):
        """Offline maintenance only. Stop the service before resetting a learner."""
        with self.lock, self.db:
            self.db.execute("BEGIN IMMEDIATE")
            row = self.db.execute("SELECT data FROM study_state WHERE id = ?", (profile,)).fetchone()
            if not row:
                raise ValueError("Unknown profile.")
            snapshot = json.loads(row[0]) or {}
            if "shelf" in snapshot:
                snapshot["shelf"] = {
                    key: dict(place=0, bookmarked=True, finished=False, recent=0)
                    for key, item in snapshot["shelf"].items() if item.get("bookmarked")
                }
            books = snapshot.get("courseBooks")
            if isinstance(books, dict):
                for name, book in books.items():
                    if isinstance(book, dict):
                        book.update(tasks={})
                        if name == "sin107":
                            for cursor in ("volume", "pages", "selected", "simulator", "lab"):
                                book.pop(cursor, None)
                        else:
                            book["page"] = 1
                        for key in ("review", "rounds", "session", "activity"):
                            book.pop(key, None)
            for field in ("tests", "skillHistory", "issues", "readingDays", "resume", "guided"):
                snapshot.pop(field, None)
            snapshot.update(log=[], reviews={}, daily=None, totals={})
            notebook = secrets.token_hex(16)
            self.db.execute(
                "UPDATE study_state SET data = ?, version = version + 1, notebook = ? WHERE id = ?",
                (json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")), notebook, profile),
            )
            self.notebooks[profile] = notebook

    def close(self):
        with self.lock:
            self.db.close()


def unique_fields(pairs):
    fields = dict(pairs)
    if len(fields) != len(pairs):
        raise ValueError("Duplicate JSON key")
    return fields


def select_encoding(header, variants):
    """Prefer Brotli on ties. An implicit identity is the fallback, unless excluded."""
    weights = {}
    for entry in header.lower().split(","):
        name, sep, param = entry.partition(";")
        weight = 1
        if sep:
            match = re.fullmatch(r"q\s*=\s*(0(?:\.[0-9]{0,3})?|1(?:\.0{0,3})?)", param.strip())
            weight = float(match[1]) if match else 0
        weights[name.strip()] = weight
    scores = {name: weights.get(name, weights.get("*", 0)) for name in variants}
    best = max(scores, key=scores.get)
    if scores[best] > 0 and scores[best] >= weights.get("identity", 0):
        return best
    if weights.get("identity", weights.get("*", 1)) > 0:
        return "identity"
    return None


def textbook_files(database):
    """Map exact routes to private files. Never scan the volume for other titles."""
    override = os.environ.get("INKSTONE_TEXTBOOKS")
    if not override and database == ":memory:":
        return {}
    root = Path(override or Path(database).parent / "textbooks").resolve()
    if root.is_relative_to(PUBLIC.resolve()):
        raise ValueError("INKSTONE_TEXTBOOKS must point outside the public directory.")
    files = {}
    for book, pages in [("sin123", 141), ("sin107-1", 149), ("sin107-2", 151)]:
        base = f"/api/textbooks/{book}/"
        files[base + "book.pdf"] = root / book / "book.pdf"
        for page in range(1, pages + 1):
            files[base + f"{page}.webp"] = root / book / f"{page}.webp"
            if book == "sin123":
                files[base + f"{page}-marked.webp"] = root / book / f"{page}-marked.webp"
    return files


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
        # Hidden build files have no route of their own. Only select a variant
        # after checking access to the original script or stylesheet.
        self.encodings = {}
        for path in self.files.values():
            if path.suffix in {".js", ".css"}:
                for encoding, ext in (("br", "br"), ("gzip", "gz")):
                    variant = path.with_name(f".{path.name}.{ext}")
                    if variant.is_file() and not variant.is_symlink():
                        self.encodings.setdefault(path, {})[encoding] = variant
        path = os.environ.get("INKSTONE_DB", ":memory:")
        self.textbooks = textbook_files(path)
        self.state = StateStore(path, self.sessions.verifiers)
        self.studio = studio.Studio(path, PUBLIC, self.sessions.verifiers)
        super().__init__(address, Handler)

    def server_close(self):
        super().server_close()
        self.state.close()
        self.studio.close()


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

    def begin_response(self, status, length, mime, headers):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(length))
        for header, value in (headers or {}).items():
            self.send_header(header, value)
        self.end_headers()

    def respond(self, status, body, mime="application/json; charset=utf-8", headers=None):
        self.begin_response(status, len(body), mime, headers)
        if self.command != "HEAD":
            self.wfile.write(body)

    def session_response(self, authenticated, token=None, profile=None):
        headers = {}
        if authenticated:
            headers[NOTEBOOK_HEADER] = self.server.state.notebooks[profile]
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

    def binding_matches(self, profile, *, initial=False):
        # Only the cookie determines the profile. The extra header prevents a stale
        # tab from acting on a replacement cookie after a different learner logs in.
        tags = self.headers.get_all(NOTEBOOK_HEADER)
        if tags is not None:
            return tags == [self.server.state.notebooks[profile]]
        if not self.server.sessions.require_binding:
            return True
        return initial and self.headers.get_all("X-Inkstone-Client") == ["3"]

    def same_origin(self):
        # Browsers routinely omit Origin on same-origin GET and HEAD requests.
        origins = self.headers.get_all("Origin")
        return (self.headers.get_all("Host") == [self.server.host]
                and (origins == [self.server.origin] or
                     (origins is None and self.command in ("GET", "HEAD")))
                and self.headers.get_all("Sec-Fetch-Site") in (None, ["same-origin"], ["none"]))

    def studio_request(self, path):
        if not self.same_origin():
            return self.respond(403, b'{"error":"Invalid origin"}')
        token = profile = None
        auth = self.headers.get_all("Authorization")
        if auth is not None:
            # An invitation never inherits privileges from the browser's cookies.
            if len(auth) != 1 or not re.fullmatch(r"Bearer [a-zA-Z0-9_-]{43}", auth[0]):
                return self.respond(401, b'{"error":"Invalid recording link"}')
            token = auth[0][7:]
        else:
            cookies = self.headers.get_all("Cookie", [])
            if len(cookies) == 1:
                profile, _ = self.server.sessions.resolve(cookies[0])
            if profile is None:
                return self.respond(401, b'{"error":"Sign in required"}')
            read = self.command in ("GET", "HEAD")
            # A media element may only send cookies for released audio. Mutations
            # must always bind to the original notebook, even on a single-key host.
            bound = self.headers.get_all(NOTEBOOK_HEADER)
            if bound != [self.server.state.notebooks[profile]] and not (
                    read and bound is None and (path.startswith("/api/studio/approved/")
                                                or self.binding_matches(profile, initial=True))):
                return self.respond(412, b'{"error":"Reopen the notebook"}')
        try:
            result = studio.dispatch(self, path, profile, token, unique_fields)
        except studio.StudioError as error:
            return self.respond(error.status, json.dumps({"error": str(error)}).encode())
        except sqlite3.Error:
            return self.respond(503, b'{"error":"Studio storage unavailable"}')
        if isinstance(result, bytes):
            return self.audio_response(result, "audio/wav")
        self.respond(200, json.dumps(result, ensure_ascii=False, separators=(",", ":")).encode())

    def state_request(self):
        if not self.same_origin():
            return self.respond(403, b'{"error":"Invalid origin"}')
        cookies = self.headers.get_all("Cookie", [])
        if len(cookies) != 1 or len(SESSION_COOKIE.findall(cookies[0])) != 1:
            return self.respond(401, b'{"error":"Sign in required"}')
        profile, seconds = self.server.sessions.resolve(cookies[0])
        remaining = int(seconds)
        if not remaining:
            return self.respond(401, b'{"error":"Sign in required"}')

        if not self.binding_matches(profile, initial=self.command != "PUT"):
            return self.respond(412, b'{"error":"Reopen the notebook"}')
        if self.command != "PUT":
            try:
                snapshot = self.server.state.load(profile)
                body = json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")).encode()
            except (sqlite3.Error, ValueError, RecursionError):
                return self.respond(503, b'{"error":"Storage unavailable"}')
            return self.respond(200, body, headers={"X-Inkstone-Session-Seconds": str(remaining),
                                                    NOTEBOOK_HEADER: self.server.state.notebooks[profile]})
        self.save_state(profile)

    def save_state(self, profile):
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
            saved, version = self.server.state.save(profile, payload["version"], data)
        except (ValueError, RecursionError):
            return self.respond(400, b'{"error":"Invalid state"}')
        except sqlite3.Error:
            return self.respond(503, b'{"error":"Storage unavailable"}')
        if not saved:
            return self.respond(409, json.dumps({"error": "Version conflict", "version": version}).encode())
        self.respond(200, json.dumps({"version": version}).encode())

    def do_PUT(self):
        path = self.path.partition("?")[0]
        if path.startswith("/api/studio/"):
            return self.studio_request(path)
        if path != "/api/state":
            return self.respond(404, b'{"error":"Not found"}')
        self.state_request()

    def do_POST(self):
        if (self.headers.get_all("Origin") != [self.server.origin]
                or self.headers.get_all("Host") != [self.server.host]):
            return self.respond(403, b'{"error":"Invalid origin"}')
        path = self.path.partition("?")[0]
        if path.startswith("/api/studio/"):
            return self.studio_request(path)
        if path == "/api/logout":
            cookie = self.headers.get("Cookie", "")
            profile, _ = self.server.sessions.resolve(cookie)
            if profile is not None and not self.binding_matches(profile):
                return self.respond(412, b'{"error":"Reopen the notebook"}')
            self.server.sessions.verify(cookie, revoke=True)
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
        profile, _ = self.server.sessions.resolve(f"{COOKIE}={token}")
        if profile is None:
            return self.respond(401, b'{"error":"Sign in again"}')
        self.server.sessions.verify(self.headers.get("Cookie", ""), revoke=True)
        self.session_response(True, token, profile)

    def do_GET(self):
        path = self.path.partition("?")[0]
        if path == "/api/state":
            return self.state_request()
        if path == "/api/studio" or path.startswith("/api/studio/"):
            return self.studio_request(path)
        if path in ("/record", "/record.html") and "/record.html" in self.server.files:
            self.app_page = True
            return self.file(self.server.files["/record.html"])
        profile, seconds = self.server.sessions.resolve(self.headers.get("Cookie", ""))
        remaining = int(seconds)
        authenticated = remaining > 0
        if path == "/api/session":
            return self.session_response(authenticated, profile=profile)
        if path.startswith("/api/textbooks/"):
            if not self.same_origin():
                return self.respond(403, b'{"error":"Invalid origin"}')
            if not authenticated or len(self.headers.get_all("Cookie", [])) != 1:
                return self.respond(401, b'{"error":"Sign in required"}')
            asset = self.server.textbooks.get(path)
            if not asset or not asset.is_file() or asset.resolve() != asset:
                return self.respond(404, b'{"error":"Not found"}')
            return self.file(asset)
        if path in {"/", "/index.html"}:
            if not authenticated:
                return self.file(GATE / "index.html")
            # The worker must never mistake a 200 sign-in form for an offline app.
            self.app_page = True
            return self.respond(200, self.server.files["/index.html"].read_bytes(), TYPES[".html"],
                                {"X-Inkstone-Session-Seconds": str(remaining),
                                 NOTEBOOK_HEADER: self.server.state.notebooks[profile]})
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
        if path.suffix == ".mp3":
            return self.audio_response(path.read_bytes(), mime)
        headers = {}
        if variants := self.server.encodings.get(path):
            headers["Vary"] = "Accept-Encoding"
            choice = select_encoding(",".join(self.headers.get_all("Accept-Encoding", [])), variants)
            if choice is None:
                return self.respond(406, b"", mime, headers)
            if choice != "identity":
                headers["Content-Encoding"] = choice
                path = variants[choice]
        # Stream large files, including PDF seeks, without buffering a whole book.
        with path.open("rb") as source:
            size = os.fstat(source.fileno()).st_size
            status, start, count = 200, 0, size
            if path.suffix == ".pdf":
                status, start, count = self.byte_range(size, headers)
            self.begin_response(status, count, mime, headers)
            if self.command != "HEAD" and count:
                self.connection.sendfile(source, offset=start, count=count)

    def byte_range(self, size, headers):
        """Support a single byte range for native PDF and audio players."""
        headers["Accept-Ranges"] = "bytes"
        ranges = self.headers.get_all("Range", [])
        if self.command != "GET" or len(ranges) != 1 or "If-Range" in self.headers:
            return 200, 0, size
        match = re.fullmatch(r"bytes=([0-9]{0,12})-([0-9]{0,12})", ranges[0], re.I)
        if not match or not any(match.groups()):
            return 200, 0, size
        first, last = match.groups()
        start = int(first) if first else max(0, size - int(last))
        end = min(int(last), size - 1) if last and first else size - 1
        if start > end:
            headers["Content-Range"] = f"bytes */{size}"
            return 416, 0, 0
        headers["Content-Range"] = f"bytes {start}-{end}/{size}"
        return 206, start, end - start + 1

    def audio_response(self, body, mime):
        headers = {}
        status, start, count = self.byte_range(len(body), headers)
        self.respond(status, body[start:start + count], mime, headers)


if __name__ == "__main__":
    with InkstoneServer(("0.0.0.0", 8080), KEY_PATH.read_bytes().strip()) as server:
        server.serve_forever()
