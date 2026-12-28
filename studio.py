"""Private recording storage, separate from learner notebooks and backups."""

import array
import hashlib
import json
import os
import re
import secrets
import sqlite3
import struct
import sys
import threading
import time
from contextlib import contextmanager
from pathlib import Path


INVITE_MS = 7 * 24 * 3600 * 1000
SAMPLE_RATE = 24000
MAX_WAV = 44 + 18 * SAMPLE_RATE * 2
LINE = re.compile(r"(?P<paper>p(?:[1-9]|10)|h2-p(?:[1-9]|10))-q(?:[1-9]|1[0-9]|2[0-5])-[1-3]")
REVISION = re.compile(r"[a-f0-9]{32}")


class StudioError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def validate_wav(data):
    """Accept only canonical PCM. Reject trailing data, custom chunks and silence."""
    size = len(data) - 44
    if size < SAMPLE_RATE // 2 or size % 2 or len(data) > MAX_WAV:
        raise StudioError(400, "Record between 0.25 and 18 seconds.")
    header = struct.pack("<4sI4s4sIHHIIHH4sI", b"RIFF", size + 36, b"WAVE", b"fmt ", 16,
                         1, 1, SAMPLE_RATE, SAMPLE_RATE * 2, 2, 16, b"data", size)
    if data[:44] != header:
        raise StudioError(400, "Use 24 kHz mono PCM16 WAV.")
    samples = array.array("h")
    samples.frombytes(memoryview(data)[44:])
    if sys.byteorder != "little":
        samples.byteswap()
    if max(samples) - min(samples) < 128:
        raise StudioError(400, "Recording is too quiet. Check your microphone.")


def read_catalog(path):
    if not path.is_file():
        return {}
    lines = json.loads(path.read_text(encoding="utf-8"))
    for key, item in lines.items():
        match = LINE.fullmatch(key)
        if (not match or item["paper"] != match["paper"] or item["role"] not in ("A", "B", "N")
                or not re.fullmatch(r"[a-f0-9]{8,64}", item["version"])):
            raise ValueError("Invalid studio catalog.")
    return lines


def permitted(guest, line):
    if guest is None:
        return True
    scope = guest["paper"]
    return not line.get("builtIn") and line["role"] == guest["role"] and (
        scope == "all" or scope == line["paper"]
        or (scope == "pilot" and line["paper"] in ("p1", "h2-p1"))
    )


def now_ms():
    return int(time.time() * 1000)


class Studio:
    """At most one pending take and one released take per script version."""

    def __init__(self, study_path, public, profiles):
        target = os.environ.get("INKSTONE_STUDIO_ADMIN")
        self.admin = next((v for v in profiles if str(v) == target), None)
        self.lines = read_catalog(Path(os.environ.get(
            "INKSTONE_STUDIO_CATALOG", public.parent / "studio-catalog.json"
        )))
        self.papers = {item["paper"] for item in self.lines.values()}
        self.lock = threading.Lock()
        path = ":memory:"
        if study_path != ":memory:" and self.admin is not None:
            path = Path(study_path).with_suffix(".studio.sqlite")
            if path.resolve().is_relative_to(public) or path.is_symlink():
                raise ValueError("Studio database must be stored outside the web directory.")
        self.db = sqlite3.connect(path, check_same_thread=False)
        self.db.row_factory = sqlite3.Row
        with self.db:
            self.db.executescript("""
                CREATE TABLE IF NOT EXISTS invitations (
                    id TEXT PRIMARY KEY, digest BLOB UNIQUE NOT NULL,
                    role TEXT NOT NULL, paper TEXT NOT NULL, expires INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS takes (
                    line TEXT NOT NULL, version TEXT NOT NULL, stage TEXT NOT NULL,
                    revision TEXT UNIQUE NOT NULL, speaker TEXT NOT NULL, audio BLOB NOT NULL,
                    PRIMARY KEY (line,version,stage)
                );
            """)

    def close(self):
        with self.lock:
            self.db.close()

    @contextmanager
    def access(self, token, *, write=False):
        # Re-check the invite in the same transaction as the write. A revocation
        # during a slow upload must prevent that upload from becoming a draft.
        with self.lock, self.db:
            if write:
                self.db.execute("BEGIN IMMEDIATE")
            guest = None
            if token is not None:
                digest = hashlib.sha256(token.encode("ascii")).digest()
                guest = self.db.execute(
                    "SELECT id,role,paper,expires FROM invitations WHERE digest=? AND expires>?",
                    (digest, now_ms()),
                ).fetchone()
                if not guest or self.admin is None:
                    raise StudioError(401, "Recording link has expired or was revoked.")
            yield guest

    def status(self, admin, token):
        result = {"admin": admin, "approved": {}, "drafts": {}, "invites": [], "busy": []}
        with self.access(token) as guest:
            if guest:
                result["guest"] = {k: guest[k] for k in ("role", "paper", "expires")}
                fields = ("id", "role", "paper", "version", "hanzi", "pinyin", "english", "context")
                result["lines"] = {
                    key: {k: line[k] for k in fields if k in line}
                    for key, line in self.lines.items() if permitted(guest, line)
                }
            if admin:
                result["invites"] = [dict(row) for row in self.db.execute(
                    "SELECT id,role,paper,expires FROM invitations WHERE expires>? ORDER BY expires DESC",
                    (now_ms(),)
                )]
            for row in self.db.execute("SELECT line,version,stage,revision,speaker FROM takes"):
                key = row["line"]
                item = self.lines.get(key)
                if not item or item["version"] != row["version"] or not permitted(guest, item):
                    continue
                if row["stage"] == "approved":
                    result["approved"][key] = row["revision"]
                elif admin or (guest and guest["id"] == row["speaker"]):
                    result["drafts"][key] = row["revision"]
                elif guest:
                    result["busy"].append(key)
        return result

    def audio(self, admin, token, stage, key, revision):
        with self.access(token) as guest:
            item = self.lines.get(key)
            if not item or not permitted(guest, item):
                raise StudioError(404, "Recording unavailable.")
            row = self.db.execute(
                "SELECT audio,speaker FROM takes WHERE line=? AND version=? AND stage=? AND revision=?",
                (key, item["version"], stage, revision),
            ).fetchone()
            if not row or (stage == "draft" and not admin and (not guest or guest["id"] != row["speaker"])):
                raise StudioError(404, "Recording unavailable.")
            return row["audio"]

    def submit(self, admin, token, key, version, previous, data):
        if not admin and token is None:
            raise StudioError(403, "Recording access required.")
        validate_wav(data)
        with self.access(token, write=True) as guest:
            line = self.lines.get(key)
            if not line or not permitted(guest, line):
                raise StudioError(403, "This line is outside your recording assignment.")
            if line["version"] != version:
                raise StudioError(409, "Script changed. Refresh before recording.")
            takes = {row["stage"]: row for row in self.db.execute(
                "SELECT stage,revision,speaker FROM takes WHERE line=? AND version=?", (key, version)
            )}
            draft = takes.get("draft")
            if guest and ("approved" in takes or (draft and draft["speaker"] != guest["id"])):
                raise StudioError(409, "Another take already covers this line. Refresh the studio.")
            if previous == "empty":
                # Batch imports may only fill missing lines. An interactive
                # admin can explicitly stage a replacement with "new".
                if takes or line.get("builtIn"):
                    raise StudioError(409, "This line already has a recording.")
            elif previous != (draft["revision"] if draft else "new"):
                raise StudioError(409, "The draft changed. Refresh before replacing it.")
            revision = secrets.token_hex(16)
            self.db.execute("""
                INSERT INTO takes (line,version,stage,revision,speaker,audio) VALUES (?,?,'draft',?,?,?)
                ON CONFLICT(line,version,stage) DO UPDATE SET
                  revision=excluded.revision, speaker=excluded.speaker, audio=excluded.audio
            """, (key, version, revision, guest["id"] if guest else "admin", data))
        return {"revision": revision}

    def manage(self, action, payload):
        with self.access(None, write=True):
            if action == "invite":
                paper, role = payload.get("paper"), payload.get("role")
                if (set(payload) != {"role", "paper"} or role not in ("A", "B", "N")
                        or paper not in self.papers | {"all", "pilot"}):
                    raise StudioError(400, "Choose a valid paper and speaker.")
                self.db.execute("DELETE FROM invitations WHERE expires<=?", (now_ms(),))
                token = secrets.token_urlsafe(32)
                key = secrets.token_hex(16)
                expires = now_ms() + INVITE_MS
                self.db.execute("INSERT INTO invitations VALUES (?,?,?,?,?)",
                                (key, hashlib.sha256(token.encode()).digest(), role, paper, expires))
                return {"id": key, "role": role, "paper": paper, "expires": expires, "token": token}

            key = payload.get("id")
            if action == "revoke":
                if set(payload) != {"id"} or not REVISION.fullmatch(key):
                    raise StudioError(400, "Choose an invitation.")
                self.db.execute("DELETE FROM invitations WHERE id=?", (key,))
                return {"ok": True}

            revision = payload.get("revision")
            if (set(payload) != {"id", "revision"} or key not in self.lines
                    or not REVISION.fullmatch(revision)):
                raise StudioError(400, "Choose a valid recording.")
            version = self.lines[key]["version"]
            # Approval swaps the published version atomically. If the draft
            # changed or disappeared the old recording remains available.
            if action == "approve":
                changed = self.db.execute("""
                    UPDATE OR REPLACE takes SET stage='approved'
                    WHERE line=? AND version=? AND stage='draft' AND revision=?
                """, (key, version, revision))
            else:
                stage = "approved" if action == "unpublish" else "draft"
                changed = self.db.execute("""
                    DELETE FROM takes WHERE line=? AND version=? AND stage=? AND revision=?
                """, (key, version, stage, revision))
            if changed.rowcount != 1:
                raise StudioError(409, "Recording changed. Refresh before reviewing it.")
            return {"ok": True}


def body(handler, mime, limit):
    headers = handler.headers
    if len(headers.get_all("Content-Type", [])) != 1 or headers.get_content_type() != mime:
        raise StudioError(415, f"Expected {mime}.")
    lengths = headers.get_all("Content-Length", [])
    if ("Transfer-Encoding" in headers or len(lengths) != 1
            or not re.fullmatch(r"[0-9]{1,16}", lengths[0])):
        raise StudioError(400, "Invalid body length.")
    length = int(lengths[0])
    if length > limit:
        raise StudioError(413, "Recording or request too large.")
    data = handler.rfile.read(length)
    if len(data) != length:
        raise StudioError(400, "Incomplete upload.")
    return data


def dispatch(handler, path, profile, token, unique_fields):
    studio = handler.server.studio
    admin = profile is not None and profile == studio.admin and token is None
    if handler.command in ("GET", "HEAD"):
        if path == "/api/studio":
            return studio.status(admin, token)
        match = re.fullmatch(r"/api/studio/(draft|approved)/([^/]+)/([a-f0-9]{32})", path)
        if match:
            return studio.audio(admin, token, *match.groups())
    elif handler.command == "PUT":
        match = re.fullmatch(r"/api/studio/draft/([^/]+)", path)
        if match:
            scripts = handler.headers.get_all("X-Inkstone-Script", [])
            previous = handler.headers.get_all("X-Inkstone-Revision", [])
            if len(scripts) != 1 or len(previous) != 1:
                raise StudioError(400, "Missing script or recording revision.")
            if not admin and token is None:
                raise StudioError(403, "Recording access required.")
            return studio.submit(admin, token, match[1], scripts[0], previous[0],
                                 body(handler, "audio/wav", MAX_WAV))
    elif handler.command == "POST":
        if not admin:
            raise StudioError(403, "Studio administrator required.")
        action = path.removeprefix("/api/studio/")
        if action in ("approve", "reject", "unpublish", "invite", "revoke"):
            try:
                data = json.loads(body(handler, "application/json", 1024).decode("utf8"),
                                  object_pairs_hook=unique_fields)
                if not isinstance(data, dict) or not all(
                        isinstance(value, str) and value.isascii() for value in data.values()):
                    raise ValueError()
            except (ValueError, RecursionError):
                raise StudioError(400, "Invalid studio request.") from None
            return studio.manage(action, data)
    raise StudioError(404, "Unknown studio request.")
