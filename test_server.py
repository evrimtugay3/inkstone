"""Run with python -B -m unittest test_server from the project root."""

import gzip
import hashlib
import json
import sqlite3
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from http.client import HTTPConnection
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from server import InkstoneServer, MAX_STATE_BYTES, TTL


class ServerTests(unittest.TestCase):
    def setUp(self):
        # Never run tests against a database configured by the caller.
        self.enterContext(patch.dict("os.environ", INKSTONE_DB=":memory:", INKSTONE_TEXTBOOKS=""))
        self.start_server()

    def start_server(self):
        digest = hashlib.sha256(b"x" * 43).hexdigest().encode()
        self.app = InkstoneServer(("127.0.0.1", 0), digest, "https://study.example")
        self.addCleanup(self.app.server_close)
        threading.Thread(target=self.app.serve_forever, args=(0.02,), daemon=True).start()
        self.addCleanup(self.app.shutdown)

    def request(self, path, method="GET", body=None, **headers):
        conn = HTTPConnection(*self.app.server_address, timeout=3)
        try:
            conn.request(method, path, body, {"Host": self.app.host, **headers})
            response = conn.getresponse()
            return response.status, response.headers, response.read()
        finally:
            conn.close()

    def login(self, key="x" * 43, **headers):
        defaults = {"Origin": self.app.origin, "Content-Type": "application/json"}
        return self.request("/api/login", "POST", json.dumps({"key": key}), **{**defaults, **headers})

    def cookie(self):
        return self.login()[1]["Set-Cookie"].split(";")[0]

    def save(self, cookie, version, data):
        body = json.dumps({"version": version, "data": data}, ensure_ascii=False).encode()
        return self.request("/api/state", "PUT", body, Origin=self.app.origin, Cookie=cookie,
                            **{"Content-Type": "application/json; charset=utf-8"})

    def load(self, cookie):
        status, headers, body = self.request("/api/state", Cookie=cookie)
        self.assertEqual(status, 200)
        self.assertIn("no-store", headers["Cache-Control"])
        return json.loads(body)

    def test_state_access(self):
        cookie = self.cookie()
        for method in ("GET", "HEAD", "PUT"):
            for changes, code in [
                ({"Cookie": ""}, 401),
                ({"Cookie": cookie + "; " + cookie}, 401),
                ({"Origin": "https://other.example"}, 403),
                ({"Host": "other.example"}, 403),
                ({"Sec-Fetch-Site": "cross-site"}, 403),
            ]:
                with self.subTest(method=method, headers=list(changes)):
                    headers = {"Origin": self.app.origin, "Cookie": cookie, **changes}
                    self.assertEqual(self.request("/api/state", method, **headers)[0], code)
        self.assertEqual(self.request("/api/state", "PUT", Cookie=cookie)[0], 403)
        self.assertEqual(self.request("/api/state", "HEAD", Cookie=cookie)[2], b"")
        self.assertEqual(self.request("/api/logout", "POST", Cookie=cookie, Origin=self.app.origin)[0], 200)
        self.assertEqual(self.request("/api/state", Cookie=cookie)[0], 401)
        self.assertEqual(self.save(cookie, 0, {})[0], 401)

    def test_state_round_trip_and_conflict(self):
        first, second = self.cookie(), self.cookie()
        self.assertEqual(self.load(first), {"version": 0, "data": None})
        data = {"notes": ["学生", "xuésheng", "it's a word"], "cards": {"1": [False, 3, None]}}
        status, _, body = self.save(first, 0, data)
        self.assertEqual((status, json.loads(body)), (200, {"version": 1}))
        status, _, body = self.save(second, 0, {"notes": []})
        self.assertEqual((status, json.loads(body)["version"]), (409, 1))
        self.assertEqual(self.load(second), {"version": 1, "data": data})
        self.assertEqual(self.save(second, 1, {})[0], 200)
        self.assertEqual(self.load(first), {"version": 2, "data": {}})

    def test_simultaneous_saves(self):
        cookie = self.cookie()
        barrier = threading.Barrier(2, timeout=3)

        def save_from_device(device):
            barrier.wait()
            return self.save(cookie, 0, {"device": device})[0]

        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(save_from_device, [0, 1]))
        self.assertCountEqual(results, [200, 409])
        self.assertEqual(self.load(cookie), {"version": 1, "data": {"device": results.index(200)}})

    def test_state_survives_restart_but_cookie_does_not(self):
        folder = self.enterContext(TemporaryDirectory())
        with patch.dict("os.environ", INKSTONE_DB=str(Path(folder) / "state.sqlite3")):
            self.start_server()
            cookie = self.cookie()
            self.assertEqual(self.save(cookie, 0, {"word": "老师"})[0], 200)
            self.app.shutdown()
            self.app.server_close()
            self.start_server()
            self.assertEqual(self.request("/api/state", Cookie=cookie)[0], 401)
            self.assertEqual(self.load(self.cookie()), {"version": 1, "data": {"word": "老师"}})

    def test_invalid_state(self):
        cookie = self.cookie()
        headers = {"Cookie": cookie, "Origin": self.app.origin, "Content-Type": "application/json"}
        for body in [
            b"", b"\xff", b"[]", b"null", b"{}", b'{"version":0,"data":null}',
            b'{"version":false,"data":{}}', b'{"version":0.0,"data":{}}',
            b'{"version":-1,"data":{}}', b'{"version":9223372036854775808,"data":{}}',
            b'{"version":0,"data":[]}', b'{"version":0,"data":{},"extra":true}',
            b'{"version":0,"data":{},"data":{}}', b'{"version":0,"data":{"value":NaN}}',
            b'{"version":0,"data":{"value":1e999}}', b'{"version":0,"data":{"word":"\\ud800"}}',
        ]:
            with self.subTest(body=body):
                self.assertEqual(self.request("/api/state", "PUT", body, **headers)[0], 400)
        for changes, expected in [
            ({"Content-Type": "text/plain"}, 415),
            ({"Content-Type": "application/json; charset=iso-8859-1"}, 415),
            ({"Content-Encoding": "gzip"}, 415),
            ({"Transfer-Encoding": "chunked"}, 400),
            ({"Content-Length": "-1"}, 400),
            ({"Content-Length": str(MAX_STATE_BYTES + 1)}, 413),
        ]:
            with self.subTest(changes=changes):
                result = self.request("/api/state", "PUT", b"", **{**headers, **changes})
                self.assertEqual(result[0], expected)
        self.assertEqual(self.load(cookie), {"version": 0, "data": None})
        body = b'{"version":0,"data":{}}'.ljust(MAX_STATE_BYTES)
        self.assertEqual(self.request("/api/state", "PUT", body, **headers)[0], 200)

    def test_storage_failure(self):
        cookie = self.cookie()
        with patch.object(self.app.state, "save", side_effect=sqlite3.OperationalError("private details")):
            status, _, body = self.save(cookie, 0, {})
            self.assertEqual(status, 503)
            self.assertNotIn(b"private details", body)
        self.assertEqual(self.load(cookie), {"version": 0, "data": None})

    def test_gate(self):
        _, headers, body = self.request("/")
        self.assertIn(b"Access key", body)
        self.assertNotIn("X-Inkstone-Session-Seconds", headers)
        self.assertIn("microphone=()", headers["Permissions-Policy"])
        self.assertIn("worker-src 'self'", headers["Content-Security-Policy"])
        for path in ["/gate/login.css", "/gate/login.js", "/seal.svg", "/vendor/dm-sans.woff2"]:
            self.assertEqual(self.request(path)[0], 200)
        for path in ["/app.js", "/theme.js", "/AUDIO.md", "/audio/ma1.mp3"]:
            self.assertEqual(self.request(path)[0], 401)
        self.assertFalse(json.loads(self.request("/api/session")[2])["authenticated"])
        self.assertEqual(self.login("wrong")[0], 401)
        self.assertEqual(self.login(Origin="https://other.example")[0], 403)
        self.assertEqual(self.login(Host="other.example")[0], 403)
        self.assertEqual(self.request("/api/login", "POST")[0], 403)

    def test_authenticated(self):
        status, headers, _ = self.login()
        self.assertEqual(status, 200)
        cookie = headers["Set-Cookie"]
        for option in ["HttpOnly", "Secure", "SameSite=Strict", "Path=/", f"Max-Age={TTL}"]:
            self.assertIn(option, cookie)
        session = {"Cookie": cookie.split(";")[0]}
        self.assertTrue(json.loads(self.request("/api/session", **session)[2])["authenticated"])
        _, headers, body = self.request("/", **session)
        self.assertIn(b"app.js", body)
        self.assertTrue(0 < int(headers["X-Inkstone-Session-Seconds"]) <= TTL)
        self.assertIn("microphone=(self)", headers["Permissions-Policy"])
        self.assertIn("media-src 'self' blob:", headers["Content-Security-Policy"])
        self.assertEqual(self.request("/AUDIO.md", **session)[0], 200)
        self.assertEqual(self.request("/app.js?version=1", **session)[0], 200)
        status, headers, body = self.request("/audio/ma1.mp3", Range="bytes=0-1", **session)
        self.assertEqual((status, len(body)), (206, 2))
        self.assertIn("no-store", headers["Cache-Control"])
        for path in ["/server.py", "/../server.py", "/%2e%2e/server.py", "/gate/index.html", "/ARTWORK.md"]:
            self.assertEqual(self.request(path, **session)[0], 404)
        self.assertEqual(self.request("/api/logout", "POST", **session)[0], 403)
        status, headers, _ = self.request("/api/logout", "POST", Origin=self.app.origin, **session)
        self.assertEqual(status, 200)
        self.assertIn("Max-Age=0", headers["Set-Cookie"])
        self.assertEqual(headers["Clear-Site-Data"], '"cache", "storage"')
        self.assertEqual(self.request("/app.js", **session)[0], 401)

    def test_textbook_is_private_and_only_named_files_are_available(self):
        root = Path(self.enterContext(TemporaryDirectory()))
        course = root / "textbooks" / "sin123"
        course.mkdir(parents=True)
        for name in ["1.webp", "21-marked.webp", "141.webp", "142.webp", "book.pdf", "extra.pdf"]:
            (course / name).write_bytes(b"sample")
        with patch.dict("os.environ", INKSTONE_DB=str(root / "study.sqlite")):
            self.start_server()
        cookie = self.cookie()
        prefix = "/api/textbooks/sin123/"
        for method in ("GET", "HEAD"):
            for name in ["1.webp", "21-marked.webp", "book.pdf", "missing.pdf"]:
                self.assertEqual(self.request(prefix + name, method)[0], 401)
            for name in ["1.webp", "21-marked.webp", "141.webp"]:
                status, headers, body = self.request(prefix + name, method, Cookie=cookie)
                self.assertEqual((status, headers["Content-Type"]), (200, "image/webp"))
                self.assertEqual(headers["Cache-Control"], "private, no-store")
                self.assertEqual(body, b"" if method == "HEAD" else b"sample")
        for name in ["", "0.webp", "2.webp", "1-marked.webp", "142.webp", "01.webp", "extra.pdf",
                     "../sin123/1.webp", "%2e%2e/sin123/1.webp", "../../study.sqlite"]:
            self.assertEqual(self.request(prefix + name, Cookie=cookie)[0], 404)
        url = prefix + "book.pdf"
        self.assertEqual(self.request(url, Cookie=cookie, Origin="https://other.example")[0], 403)
        self.assertEqual(self.request(url, Cookie=cookie + "; " + cookie)[0], 401)
        self.request("/api/logout", "POST", Origin=self.app.origin, Cookie=cookie)
        self.assertEqual(self.request(url, Cookie=cookie, Range="bytes=0-2")[0], 401)

    def test_sin107_titles_are_private_and_have_distinct_scans_and_pdf_ranges(self):
        root = Path(self.enterContext(TemporaryDirectory()))
        books = [("sin107-1", 149), ("sin107-2", 151)]
        for book, pages in books:
            folder = root / book
            folder.mkdir()
            for name in ["1.webp", f"{pages}.webp", f"{pages + 1}.webp", "1-marked.webp",
                         "01.webp", "0.webp", "book.pdf", "extra.pdf"]:
                (folder / name).write_bytes(book.encode())
        with patch.dict("os.environ", INKSTONE_TEXTBOOKS=str(root)):
            self.start_server()
        cookie = self.cookie()
        for book, pages in books:
            base = f"/api/textbooks/{book}/"
            with self.subTest(book=book):
                for method in ["GET", "HEAD"]:
                    for name in ["1.webp", f"{pages}.webp", "book.pdf"]:
                        self.assertEqual(self.request(base + name, method)[0], 401)
                        status, headers, body = self.request(base + name, method, Cookie=cookie)
                        self.assertEqual(status, 200)
                        self.assertEqual(headers["Cache-Control"], "private, no-store")
                        self.assertEqual(body, b"" if method == "HEAD" else book.encode())
                for name in [f"{pages + 1}.webp", "1-marked.webp", "01.webp", "0.webp", "extra.pdf"]:
                    self.assertEqual(self.request(base + name, Cookie=cookie)[0], 404)
                url = base + "book.pdf"
                status, headers, body = self.request(url, Range="bytes=-1", Cookie=cookie)
                self.assertEqual((status, headers["Content-Type"], body),
                                 (206, "application/pdf", book[-1].encode()))
                self.assertEqual(self.request(url, Cookie=cookie, Origin="https://other.example")[0], 403)
        self.request("/api/logout", "POST", Origin=self.app.origin, Cookie=cookie)
        for book, _ in books:
            self.assertEqual(self.request(f"/api/textbooks/{book}/1.webp", Cookie=cookie)[0], 401)

    def test_textbook_pdf_range(self):
        root = Path(self.enterContext(TemporaryDirectory()))
        (root / "sin123").mkdir()
        sample = b"%PDF-1.5"
        (root / "sin123" / "book.pdf").write_bytes(sample)
        with patch.dict("os.environ", INKSTONE_TEXTBOOKS=str(root)):
            self.start_server()
        cookie = self.cookie()
        url = "/api/textbooks/sin123/book.pdf"
        status, headers, body = self.request(url, "HEAD", Cookie=cookie)
        self.assertEqual((status, headers["Content-Length"], body), (200, "8", b""))
        for requested, expected, content_range, payload in [
            ("bytes=0-2", 206, "bytes 0-2/8", b"%PD"),
            ("bytes=-2", 206, "bytes 6-7/8", b".5"),
            ("bytes=5-", 206, "bytes 5-7/8", b"1.5"),
            ("bytes=6-99", 206, "bytes 6-7/8", b".5"),
            ("bytes=8-", 416, "bytes */8", b""),
            ("bytes=5-2", 416, "bytes */8", b""),
            ("bytes=-0", 416, "bytes */8", b""),
            ("bytes=1-2,5-6", 200, None, sample),
            ("", 200, None, sample),
        ]:
            with self.subTest(requested=requested):
                status, headers, body = self.request(url, Cookie=cookie, Range=requested)
                self.assertEqual((status, headers["Content-Range"], body), (expected, content_range, payload))
                self.assertEqual(headers["Content-Length"], str(len(payload)))
                self.assertEqual(headers["Content-Type"], "application/pdf")
                self.assertEqual(headers["Cache-Control"], "private, no-store")
                self.assertEqual(headers["Accept-Ranges"], "bytes")

    def test_textbook_progress_reset_keeps_bookmarks_and_schedule(self):
        prefs = {"start": "2026-09-01", "bookmarks": {"27": "Review"}}
        scope = dict(mode="workbook", units=[1], chars="你")
        activity = {"728535ae-4bc8-4968-88eb-7a1de6668b2f": {"2026-09-01": [1, 1, 8]}}
        book = dict(prefs, page=30, tasks={"1-read": True}, activity=activity,
                    review={"你": dict(hits=1, misses=0, streak=1,
                                      last="2026-09-01", due="2026-09-02")},
                    rounds={"728535ae-4bc8-4968-88eb-7a1de6668b2f":
                            dict(scope, date="2026-09-01", correct=1, wrong="")},
                    session=dict(scope, seed=42, answers=[]))
        cookie = self.cookie()
        standard_prefs = dict(start="2026-09-01", pace="paired",
                              bookmarks={"1-27": "", "2-27": "Second volume"})
        syntax = dict(standard_prefs, volume=2, pages={"1": 46, "2": 27}, selected={"2": 1},
                      tasks={"16-notes": True}, review={}, rounds={}, simulator={"cursor": 2}, activity=activity,
                      lab={"builder-1-0": dict(hits=1, misses=0, streak=1, last="2026-09-01")})
        books = {"sin123": book, "sin107": syntax}
        self.assertEqual(self.save(cookie, 0, {"courseBooks": books})[0], 200)
        store = self.app.state
        self.assertEqual(store.load(1)["data"]["courseBooks"]["sin123"], book)
        self.app.shutdown()
        store.reset_progress(1)
        self.assertEqual(store.load(1)["data"]["courseBooks"]["sin123"], dict(prefs, page=1, tasks={}))
        self.assertEqual(store.load(1)["data"]["courseBooks"]["sin107"], dict(standard_prefs, tasks={}))

    def test_expiry(self):
        with patch("server.time.monotonic", return_value=42):
            cookie = self.app.sessions.login(b"x" * 43)
        with patch("server.time.monotonic", return_value=42 + TTL):
            self.assertFalse(self.app.sessions.verify("__Host-inkstone=" + cookie))

    def test_precompressed_assets(self):
        # Exercise the build layout without requiring Node or a Brotli decoder.
        root = Path(self.enterContext(TemporaryDirectory()))
        script = b"const word = 'study';"
        bodies = {None: script, "gzip": gzip.compress(script), "br": b"opaque brotli bytes"}
        (root / "app.js").write_bytes(script)
        (root / ".app.js.gz").write_bytes(bodies["gzip"])
        (root / ".app.js.br").write_bytes(bodies["br"])
        (root / "style.css").write_bytes(b"body {}")
        (root / ".style.css.gz").write_bytes(gzip.compress(b"body {}"))
        (root / "dictionary.txt.gz").write_bytes(gzip.compress(b"study"))
        with patch("server.PUBLIC", root):
            self.start_server()
        cookie = self.cookie()
        browser = {"Accept-Encoding": "gzip, deflate, br, zstd"}
        self.assertEqual(self.request("/app.js", **browser)[0], 401)
        for path in ["/.app.js.gz", "/.app.js.br", "/.style.css.gz"]:
            self.assertEqual(self.request(path, Cookie=cookie)[0], 404)
        for accept, expected in [
            ("", None), ("identity", None), ("deflate", None),
            ("gzip, br", "br"), ("gzip;q=1, br;q=0.7", "gzip"),
            ("Br; Q=0, GZIP", "gzip"), ("gzip;q=0, br;q=0", None),
            ("br;q=0.5, identity;q=1", None), ("br;q=0, *;q=1", "gzip"),
            ("*;q=0, gzip;q=0.1", "gzip"), ("br;q=invalid", None),
        ]:
            with self.subTest(accept=accept):
                status, headers, body = self.request("/app.js?v=1", Cookie=cookie,
                                                     **{"Accept-Encoding": accept})
                self.assertEqual((status, body), (200, bodies[expected]))
                self.assertEqual(headers["Content-Encoding"], expected)
                self.assertEqual(headers["Content-Length"], str(len(body)))
                self.assertEqual(headers["Content-Type"], "text/javascript; charset=utf-8")
                self.assertEqual(headers["Vary"], "Accept-Encoding")
                self.assertIn("no-store", headers["Cache-Control"])
        for accept in ["*;q=0", "gzip;q=0, identity;q=0"]:
            status, headers, body = self.request("/app.js", Cookie=cookie, **{"Accept-Encoding": accept})
            self.assertEqual((status, headers["Vary"], body), (406, "Accept-Encoding", b""))
        status, headers, body = self.request("/style.css", **browser)
        self.assertEqual((status, headers["Content-Encoding"], gzip.decompress(body)), (200, "gzip", b"body {}"))
        status, head, empty = self.request("/style.css", "HEAD", **browser)
        self.assertEqual((status, head["Content-Encoding"], empty), (200, "gzip", b""))
        self.assertEqual(head["Content-Length"], str(len(body)))
        status, headers, body = self.request("/dictionary.txt.gz", Cookie=cookie, **browser)
        self.assertEqual((status, headers["Content-Encoding"], gzip.decompress(body)), (200, None, b"study"))

    def test_offline_deadline_matches_session_without_extension(self):
        cookie = self.cookie()
        _, expires = next(iter(self.app.sessions.active.values()))
        with patch("server.time.monotonic", return_value=expires - 61):
            for path in ["/", "/index.html", "/api/state"]:
                status, headers, _ = self.request(path, Cookie=cookie)
                self.assertEqual(status, 200)
                self.assertEqual(headers["X-Inkstone-Session-Seconds"], "61")
        with patch("server.time.monotonic", return_value=expires):
            self.assertEqual(self.request("/api/state", Cookie=cookie)[0], 401)
            self.assertNotIn("X-Inkstone-Session-Seconds", self.request("/", Cookie=cookie)[1])


if __name__ == "__main__":
    unittest.main()
