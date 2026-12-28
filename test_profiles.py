"""Regression tests for profile-scoped study state. Run python -B -m unittest test_profiles."""

import hashlib
import json
import secrets
import sqlite3
import threading
import unittest
from contextlib import closing, contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import test_server
from server import InkstoneServer, Sessions, StateStore


NOTEBOOK = "X-Inkstone-Notebook"
CLIENT = {"X-Inkstone-Client": "3"}


class ProfileTests(unittest.TestCase):
    # Reuse the HTTP harness without inheriting the single-profile test suite.
    request = test_server.ServerTests.request
    login = test_server.ServerTests.login

    def setUp(self):
        directory = self.enterContext(TemporaryDirectory())
        self.database = Path(directory) / "profiles.sqlite3"
        self.enterContext(patch.dict("os.environ", INKSTONE_DB=str(self.database)))
        self.keys = [secrets.token_urlsafe(32) for _ in range(2)]
        self.digests = [hashlib.sha256(key.encode()).hexdigest().encode() for key in self.keys]
        self.config = b"1:" + self.digests[0] + b"\n2:" + self.digests[1]

    @contextmanager
    def running(self, config=None):
        self.app = InkstoneServer(("127.0.0.1", 0), self.config if config is None else config,
                                  "https://study.example")
        with self.app:
            worker = threading.Thread(target=self.app.serve_forever, args=(0.02,), daemon=True)
            worker.start()
            try:
                yield
            finally:
                self.app.shutdown()
                worker.join(timeout=3)

    def sign_in(self, profile):
        status, headers, _ = self.login(self.keys[profile - 1])
        self.assertEqual(status, 200)
        cookie = headers["Set-Cookie"].split(";")[0]
        tag = headers.get(NOTEBOOK, "")
        self.assertRegex(tag, r"^[a-f0-9]{32}$")
        for path in ("/api/session", "/index.html", "/api/state"):
            status, headers, _ = self.request(path, Cookie=cookie, **CLIENT)
            self.assertEqual(status, 200, path)
            self.assertEqual(headers.get(NOTEBOOK), tag, path)
            self.assertIn("no-store", headers["Cache-Control"])
        return cookie, tag

    def read(self, session):
        cookie, tag = session
        status, headers, body = self.request("/api/state", Cookie=cookie, **{NOTEBOOK: tag})
        self.assertEqual(status, 200)
        self.assertEqual(headers[NOTEBOOK], tag)
        return json.loads(body)

    def write(self, session, version, data):
        cookie, tag = session
        headers = {"Content-Type": "application/json", "Cookie": cookie, "Origin": self.app.origin}
        if tag is not None:
            headers[NOTEBOOK] = tag
        payload = json.dumps({"version": version, "data": data}, ensure_ascii=False).encode()
        return self.request("/api/state", "PUT", payload, **headers)

    def test_sessions_share_only_their_own_notebook_and_version(self):
        with self.running():
            one, other_device, two = self.sign_in(1), self.sign_in(1), self.sign_in(2)
            self.assertNotEqual(one[0], other_device[0])
            self.assertEqual(one[1], other_device[1])
            self.assertNotEqual(one[1], two[1])
            self.assertEqual(self.login(secrets.token_urlsafe(32))[0], 401)
            self.assertEqual(self.write(one, 0, {"saved": ["书"]})[0], 200)
            self.assertEqual(self.read(other_device), {"version": 1, "data": {"saved": ["书"]}})
            self.assertEqual(self.read(two), {"version": 0, "data": None})
            self.assertEqual(self.write(two, 0, {"saved": ["茶"]})[0], 200)
            self.assertEqual(self.write(two, 1, {"saved": ["水"]})[0], 200)
            status, _, body = self.write(other_device, 0, {"saved": []})
            self.assertEqual((status, json.loads(body)["version"]), (409, 1))
            self.assertEqual(self.read(one), {"version": 1, "data": {"saved": ["书"]}})
            self.assertEqual(self.read(two), {"version": 2, "data": {"saved": ["水"]}})

    def test_stale_tab_cannot_read_overwrite_or_sign_out_another_profile(self):
        with self.running():
            first, current = self.sign_in(1), self.sign_in(2)
            self.assertEqual(self.write(first, 0, {"note": "first"})[0], 200)
            self.assertEqual(self.write(current, 0, {"note": "second"})[0], 200)
            # Both profiles have version 1. An old tab now shares the new cookie.
            cookie, stale = current[0], first[1]
            headers = {"Cookie": cookie, NOTEBOOK: stale, **CLIENT}
            status, _, body = self.request("/api/state", **headers)
            self.assertEqual(status, 412)
            self.assertNotIn(b'"second"', body)
            for tag in (None, stale):
                for version in (0, 1):
                    with self.subTest(missing=tag is None, version=version):
                        result = self.write((cookie, tag), version, {"note": "stale edit"})
                        self.assertEqual(result[0], 412)
            status, response, _ = self.request("/api/logout", "POST", Origin=self.app.origin,
                                                **headers)
            self.assertEqual(status, 412)
            self.assertNotIn("Set-Cookie", response)
            self.assertNotIn("Clear-Site-Data", response)
            self.assertEqual(self.read(current), {"version": 1, "data": {"note": "second"}})
            self.assertEqual(self.read(first), {"version": 1, "data": {"note": "first"}})
            status, _, _ = self.request("/api/logout", "POST", Cookie=cookie,
                                        Origin=self.app.origin, **{NOTEBOOK: current[1]})
            self.assertEqual(status, 200)
            self.assertEqual(self.request("/api/state", Cookie=cookie)[0], 401)
            self.assertEqual(self.read(first)["version"], 1)

    def test_old_client_cannot_bootstrap_write_or_sign_out_a_shared_browser(self):
        with self.running():
            for path in ("/api/session", "/index.html"):
                self.assertNotIn(NOTEBOOK, self.request(path)[1])
            session = self.sign_in(2)
            cookie, _ = session
            self.assertEqual(self.write(session, 0, {"note": "private"})[0], 200)
            for headers in ({}, {"X-Inkstone-Client": "2"}):
                status, _, body = self.request("/api/state", Cookie=cookie, **headers)
                self.assertEqual(status, 412)
                self.assertNotIn(b'"private"', body)
            # Even a current client cannot write or log out with a version header alone.
            for headers in ({}, CLIENT):
                base = {"Cookie": cookie, "Origin": self.app.origin, **headers}
                payload = json.dumps({"version": 1, "data": {}})
                response = self.request("/api/state", "PUT", payload,
                                        **{"Content-Type": "application/json", **base})
                self.assertEqual(response[0], 412)
                status, headers, _ = self.request("/api/logout", "POST", **base)
                self.assertEqual(status, 412)
                self.assertNotIn("Set-Cookie", headers)
                self.assertNotIn("Clear-Site-Data", headers)
            self.assertEqual(self.read(session), {"version": 1, "data": {"note": "private"}})

    def test_existing_sqlite_snapshot_migrates_once_and_remains_isolated_after_restart(self):
        previous = {"saved": ["学"], "log": [{"kind": "Words", "id": "学", "right": True}]}
        with closing(sqlite3.connect(self.database)) as db, db:
            db.execute("""
                CREATE TABLE study_state (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    version INTEGER NOT NULL CHECK (version >= 0),
                    data TEXT NOT NULL
                )
            """)
            db.execute("INSERT INTO study_state VALUES (1, 73, ?)", (json.dumps(previous),))

        with self.running():
            two, one = self.sign_in(2), self.sign_in(1)
            self.assertEqual(self.read(two), {"version": 0, "data": None})
            self.assertEqual(self.read(one), {"version": 73, "data": previous})
            self.assertEqual(self.write(one, 73, {"saved": ["我"]})[0], 200)
            self.assertEqual(self.write(two, 0, {"saved": ["你"]})[0], 200)

        # Reordering the verifier file must not reassign database rows.
        with self.running(b"\n".join(reversed(self.config.splitlines()))):
            for cookie, _ in (one, two):
                self.assertEqual(self.request("/api/state", Cookie=cookie)[0], 401)
            new_one, new_two = self.sign_in(1), self.sign_in(2)
            self.assertEqual((new_one[1], new_two[1]), (one[1], two[1]))
            self.assertEqual(self.read(new_one), {"version": 74, "data": {"saved": ["我"]}})
            self.assertEqual(self.read(new_two), {"version": 1, "data": {"saved": ["你"]}})

    def test_single_digest_upgrade_preserves_first_profile(self):
        with self.running(self.digests[0]):
            status, headers, _ = self.login(self.keys[0])
            self.assertEqual(status, 200)
            cookie = headers["Set-Cookie"].split(";")[0]
            self.assertEqual(self.login(self.keys[1])[0], 401)
            self.assertEqual(self.request("/api/state", Cookie=cookie)[0], 200)
            self.assertEqual(self.write((cookie, None), 0, {"saved": ["水"]})[0], 200)
            self.assertEqual(self.request("/api/logout", "POST", Cookie=cookie,
                                          Origin=self.app.origin)[0], 200)
        with self.running():
            self.assertEqual(self.read(self.sign_in(1)), {"version": 1, "data": {"saved": ["水"]}})
            self.assertEqual(self.read(self.sign_in(2)), {"version": 0, "data": None})

    def test_profile_switch_replaces_only_the_current_device_session(self):
        with self.running():
            browser, other_device = self.sign_in(1), self.sign_in(1)
            status, headers, _ = self.login(self.keys[1], Cookie=browser[0])
            self.assertEqual(status, 200)
            switched = headers["Set-Cookie"].split(";")[0], headers[NOTEBOOK]
            self.assertNotEqual(switched[1], browser[1])
            self.assertEqual(self.request("/api/state", Cookie=browser[0], **CLIENT)[0], 401)
            self.assertEqual(self.write((switched[0], browser[1]), 0, {})[0], 412)
            self.assertEqual(self.read(switched), {"version": 0, "data": None})
            self.assertEqual(self.read(other_device), {"version": 0, "data": None})

    def test_offline_reset_keeps_notes_and_rejects_the_previous_progress_snapshot(self):
        notes = {"saved": ["学"], "extra": [{"hanzi": "山", "note": "mountain"}],
                 "decks": [{"name": "Lesson one", "words": ["学", "山"]}],
                 "clips": [{"hanzi": "我在家。"}]}
        progress = {**notes, "log": [{"kind": "Words", "id": "学", "right": True}],
                    "reviews": {"Words|学": {"level": 1}}, "daily": {"index": 2},
                    "totals": {"2026-01-01": {"attempts": 1, "right": 1, "seconds": 10}}}
        other = {"saved": ["水"], "log": [{"kind": "Words", "id": "水", "right": False}],
                 "reviews": {"Words|水": {"level": 0}}, "daily": {"index": 1},
                 "totals": {"2026-01-01": {"attempts": 1, "right": 0, "seconds": 5}}}
        cleared = {**notes, "log": [], "reviews": {}, "daily": None, "totals": {}}
        progress["tests"] = {"current": {"paper": 1}, "history": [{"paper": 0}]}
        progress["skillHistory"] = {"2026-01-01": {"Tones": [1, 1, 10]}}
        progress["issues"] = {"id": {"count": 1}}
        progress["readingDays"] = {"2026-01-01": {"morning": 0}}
        progress["guided"] = {"1/1": {"answers": [1]}}
        progress["resume"] = {"cards": {"index": 1}}
        progress["shelf"] = {
            "morning": dict(place=2, bookmarked=True, finished=False, recent=27),
            "cat": dict(place=3, bookmarked=False, finished=True, recent=42),
        }
        cleared["shelf"] = {"morning": dict(place=0, bookmarked=True, finished=False, recent=0)}
        # Exercise maintenance only on this test's temporary database with no live server.
        with closing(StateStore(str(self.database), profiles=(1, 2))) as store:
            self.assertEqual(store.save(1, 0, json.dumps(progress)), (True, 1))
            self.assertEqual(store.save(2, 0, json.dumps(other)), (True, 1))
            original_tags = dict(store.notebooks)
            store.reset_progress(1)
            self.assertNotEqual(store.notebooks[1], original_tags[1])
            self.assertEqual(store.notebooks[2], original_tags[2])
            self.assertEqual(store.load(1), {"version": 2, "data": cleared})
            self.assertEqual(store.load(2), {"version": 1, "data": other})
            new_tag = store.notebooks[1]
        with self.running():
            fresh, unchanged = self.sign_in(1), self.sign_in(2)
            self.assertEqual(fresh[1], new_tag)
            self.assertEqual(unchanged[1], original_tags[2])
            self.assertEqual(self.write((fresh[0], original_tags[1]), 2, progress)[0], 412)
            self.assertEqual(self.write(fresh, 1, progress)[0], 409)
            self.assertEqual(self.read(fresh), {"version": 2, "data": cleared})
            self.assertEqual(self.read(unchanged), {"version": 1, "data": other})

    def test_invalid_verifier_configuration_is_rejected(self):
        first, second = self.digests
        for label, config in [
            ("empty", b""),
            ("short digest", first[:-1]),
            ("non-hex digest", b"1:" + b"z" * 64),
            ("missing id", b":" + first),
            ("non-numeric id", b"abc:" + first),
            ("non-positive id", b"0:" + first),
            ("negative id", b"-1:" + first),
            ("duplicate id", b"1:" + first + b"\n1:" + second),
            ("duplicate digest", b"1:" + first + b"\n2:" + first),
            ("mixed formats", first + b"\n2:" + second),
            ("bad second row", b"1:" + first + b"\n2:" + second[:-1]),
        ]:
            with self.subTest(label=label), self.assertRaises(ValueError):
                Sessions(config)


if __name__ == "__main__":
    unittest.main()
