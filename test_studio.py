"""Studio tests use two disposable profiles and an isolated release catalog."""

import hashlib
import io
import json
import secrets
import sqlite3
import threading
import unittest
import wave
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import studio
import test_server
from server import InkstoneServer, NOTEBOOK_HEADER


A = "p1-q11-1"
B = "p1-q11-2"
VERSION = "ffaadd11"
BASE = "/api/studio"


def wav(frames=6000, rate=24000, channels=1, samples=b"\x00\x00\x00\x12"):
    output = io.BytesIO()
    with wave.open(output, "wb") as w:
        w.setparams((channels, 2, rate, 0, "NONE", "not compressed"))
        w.writeframes(samples * (frames * channels // 2))
    return output.getvalue()


def entry(key, role, **details):
    return dict(id=key, role=role, paper=key.split("-q")[0], version=VERSION, **details)


class StudioTests(unittest.TestCase):
    request = test_server.ServerTests.request
    login = test_server.ServerTests.login

    def setUp(self):
        folder = Path(self.enterContext(TemporaryDirectory()))
        self.catalog = folder / "catalog.json"
        self.scripts = {
            A: entry(A, "A", hanzi="早饭你喝什么？", context=["早饭你喝什么？", "我喝牛奶。"], answer=2),
            B: entry(B, "B"), "h2-p1-q6-1": entry("h2-p1-q6-1", "A"),
            "p2-q11-1": entry("p2-q11-1", "A"), "p1-q1-1": entry("p1-q1-1", "N"),
            "p4-q7-1": entry("p4-q7-1", "N", builtIn=True),
        }
        self.keys = [secrets.token_urlsafe() for _ in range(2)]
        self.config = "\n".join(
            f"{i}:{hashlib.sha256(key.encode()).hexdigest()}" for i, key in enumerate(self.keys, 1)
        ).encode()
        self.enterContext(patch.dict("os.environ", INKSTONE_DB=str(folder / "study.sqlite"),
                                    INKSTONE_STUDIO_ADMIN="2", INKSTONE_STUDIO_CATALOG=str(self.catalog)))

    def test_catalog_accepts_both_levels_through_paper_ten(self):
        for key in ("h2-p6-q1-1", "h2-p10-q25-3", "p10-q20-2", "h2-p11-q1-1", "h2-p0-q1-1"):
            data = {key: entry(key, "N")}
            self.catalog.write_text(json.dumps(data), encoding="utf8")
            if key.startswith(("h2-p11-", "h2-p0-")):
                with self.assertRaises(ValueError):
                    studio.read_catalog(self.catalog)
            else:
                self.assertEqual(studio.read_catalog(self.catalog), data)

    @contextmanager
    def running(self):
        self.catalog.write_text(json.dumps(self.scripts), encoding="utf8")
        with InkstoneServer(("127.0.0.1", 0), self.config, "https://study.example") as server:
            self.app = server
            worker = threading.Thread(target=server.serve_forever, args=(0.01,), daemon=True)
            worker.start()
            try:
                self.learner, self.admin = [self.session(key) for key in self.keys]
                yield
            finally:
                server.shutdown()
                worker.join(3)

    def session(self, key):
        status, headers, _ = self.login(key)
        self.assertEqual(status, 200)
        return {"Cookie": headers["Set-Cookie"].split(";")[0], NOTEBOOK_HEADER: headers[NOTEBOOK_HEADER]}

    def info(self, auth, expected=200):
        status, headers, data = self.request(BASE, **auth)
        self.assertEqual(status, expected, data)
        self.assertIn("no-store", headers["Cache-Control"])
        return json.loads(data)

    def post(self, action, data, expected=200, auth=None):
        headers = self.admin if auth is None else auth
        status, _, result = self.request(BASE + "/" + action, "POST", json.dumps(data),
                                         **{"Content-Type": "application/json", "Origin": self.app.origin, **headers})
        self.assertEqual(status, expected, result)
        return json.loads(result)

    def invite(self, role="A", paper="pilot"):
        response = self.post("invite", {"role": role, "paper": paper})
        return {"Authorization": "Bearer " + response["token"]}, response

    def upload(self, auth, key=A, data=None, previous="new", version=VERSION, **changes):
        headers = {"Content-Type": "audio/wav", "Origin": self.app.origin,
                   "X-Inkstone-Script": version, "X-Inkstone-Revision": previous, **auth, **changes}
        status, _, result = self.request(BASE + "/draft/" + key, "PUT", wav() if data is None else data, **headers)
        return status, json.loads(result)

    def take(self, auth, key=A, **params):
        status, result = self.upload(auth, key, **params)
        self.assertEqual(status, 200, result)
        return {"id": key, "revision": result["revision"]}

    def test_authority_and_binding(self):
        with self.running():
            self.info({}, 401)
            self.info({**self.admin, "Origin": "https://cross.example"}, 403)
            self.assertFalse(self.info(self.learner)["admin"])
            self.assertTrue(self.info(self.admin)["admin"])
            self.assertTrue(self.info({"Cookie": self.admin["Cookie"], "X-Inkstone-Client": "3"})["admin"])
            self.post("invite", {"role": "A", "paper": "all"}, 403, self.learner)
            self.post("invite", {"role": "A", "paper": "all"}, 412, {"Cookie": self.admin["Cookie"]})
            stale = {**self.admin, NOTEBOOK_HEADER: self.learner[NOTEBOOK_HEADER]}
            self.assertEqual(self.upload(stale)[0], 412)
            self.assertEqual(self.upload(self.learner)[0], 403)
            self.assertEqual(self.upload(self.admin, Origin="https://cross.example")[0], 403)
            self.assertEqual(self.upload(self.admin, **{"Sec-Fetch-Site": "cross-site"})[0], 403)
            self.post("invite", {"role": "Z", "paper": "all"}, 400)
            self.post("invite", {"role": "N", "paper": "unknown"}, 400)
            self.post("invite", {"role": [], "paper": "all"}, 400)
            with patch.object(studio.Studio, "status", side_effect=sqlite3.Error("private data")):
                self.assertNotIn("private", self.info(self.admin, 503)["error"])
        with patch.dict("os.environ", INKSTONE_STUDIO_ADMIN=""), self.running():
            self.assertFalse(self.info(self.admin)["admin"])
            self.assertEqual(self.upload(self.admin)[0], 403)

    def test_guest_scope_expiry_and_revocation(self):
        with self.running():
            guest, invite = self.invite()
            self.assertFalse(self.info({**self.admin, **guest})["admin"])
            self.info({**self.admin, "Authorization": "Bearer bad"}, 401)
            info = self.info(guest)
            self.assertEqual(set(info["lines"]), {A, "h2-p1-q6-1"})
            self.assertNotIn("answer", info["lines"][A])
            self.assertEqual(info["invites"], [])
            self.assertNotIn(invite["token"], json.dumps(self.info(self.admin)))
            self.assertEqual(self.request("/api/state", **guest)[0], 401)
            self.post("invite", {"role": "B", "paper": "all"}, 403, guest)
            self.assertEqual(self.upload(guest, key=B)[0], 403)
            self.assertEqual(self.upload(guest, key="p2-q11-1")[0], 403)
            narrator, _ = self.invite("N", "all")
            self.assertNotIn("p4-q7-1", self.info(narrator)["lines"])
            self.assertEqual(self.upload(narrator, key="p4-q7-1")[0], 403)
            self.take(self.admin, "p4-q7-1")
            take = self.take(guest)
            self.post("approve", take, 403, guest)
            self.post("reject", take, 403, {**guest, **self.admin})
            with patch("studio.now_ms", return_value=invite["expires"]):
                self.info(guest, 401)
                self.assertEqual(self.upload(guest)[0], 401)
            self.post("revoke", {"id": invite["id"]})
            self.info(guest, 401)
            self.assertEqual(self.info(self.admin)["drafts"][A], take["revision"])

    def test_private_review_and_release(self):
        with self.running():
            guest, _ = self.invite("A", "p1")
            other, _ = self.invite()
            first = self.take(guest)
            revision = first["revision"]
            draft = f"{BASE}/draft/{A}/{revision}"
            audio = f"{BASE}/approved/{A}/{revision}"
            self.assertEqual(self.info(self.learner)["drafts"], {})
            self.assertEqual(self.info(other)["busy"], [A])
            self.assertEqual(self.info(guest)["drafts"], {A: revision})
            self.assertEqual(self.request(draft, **self.admin)[2], wav())
            self.assertEqual(self.request(draft, **guest)[2], wav())
            self.assertEqual(self.request(draft, **self.learner)[0], 404)
            self.assertEqual(self.request(draft, **other)[0], 404)
            self.assertEqual(self.upload(other, previous=revision)[0], 409)
            self.assertEqual(self.request(audio, **self.learner)[0], 404)
            self.post("approve", first)
            self.assertEqual(self.upload(guest)[0], 409)
            self.assertEqual(self.request(draft, **self.admin)[0], 404)
            self.assertEqual(self.request(audio)[0], 401)
            status, headers, data = self.request(audio, Cookie=self.learner["Cookie"], Range="bytes=0-3")
            self.assertEqual((status, headers["Content-Type"], data), (206, "audio/wav", b"RIFF"))
            self.assertEqual(self.request(audio, **self.learner)[2], wav())
            self.post("unpublish", first, 403, self.learner)
            self.assertEqual(self.app.state.load(2), {"version": 0, "data": None})
        with self.running():
            self.assertEqual(self.request(audio, **self.learner)[2], wav())
            self.assertEqual(self.info(guest)["approved"], {A: revision})
            self.post("unpublish", first)
            self.assertEqual(self.request(audio, **self.learner)[0], 404)
            self.assertEqual(self.info(self.admin)["approved"], {})

    def test_replace_and_reject_cannot_approve_stale_drafts(self):
        with self.running():
            first = self.take(self.admin)
            self.post("approve", first)
            second = self.take(self.admin)
            third = self.take(self.admin, previous=second["revision"])
            self.post("approve", second, 409)
            self.post("reject", second, 409)
            self.assertEqual(self.info(self.learner)["approved"][A], first["revision"])
            self.post("reject", third)
            fourth = self.take(self.admin)
            self.post("approve", fourth)
            self.post("unpublish", first, 409)
            self.assertEqual(self.info(self.learner)["approved"][A], fourth["revision"])
        self.scripts[A]["version"] = "bbaadd11"
        with self.running():
            self.assertEqual(self.info(self.admin)["approved"], {})
            self.assertEqual(self.upload(self.admin)[0], 409)
            self.take(self.admin, version="bbaadd11")

    def test_batch_only_fills_empty_lines(self):
        with self.running():
            self.assertEqual(self.upload(self.admin, key="p4-q7-1", previous="empty")[0], 409)
            first = self.take(self.admin, previous="empty")
            self.assertEqual(self.upload(self.admin, previous="empty")[0], 409)
            self.post("approve", first)
            self.assertEqual(self.upload(self.admin, previous="empty")[0], 409)
            self.take(self.admin)
            self.assertEqual(self.info(self.learner)["approved"], {A: first["revision"]})

    def test_concurrent_uploads(self):
        with self.running():
            barrier = threading.Barrier(2, timeout=3)
            def attempt(_):
                barrier.wait()
                return self.upload(self.admin)[0]
            with ThreadPoolExecutor(max_workers=2) as pool:
                self.assertCountEqual(pool.map(attempt, range(2)), [200, 409])

    def test_audio_contract(self):
        with self.running():
            for audio in (b"", wav(5998), wav(rate=16000), wav(channels=2), wav() + b"extra",
                          wav(samples=b"\xff\x00\x00\x01"), wav(samples=b"\x00\x00\x00\x00")):
                self.assertEqual(self.upload(self.admin, data=audio)[0], 400)
            self.assertEqual(self.upload(self.admin, **{"Content-Length": str(studio.MAX_WAV + 2)})[0], 413)
            self.assertEqual(self.upload(self.admin, **{"Content-Type": "application/json"})[0], 415)
            self.assertEqual(self.upload(self.admin, key="missing")[0], 403)
            self.assertEqual(self.info(self.admin)["drafts"], {})
            self.take(self.admin, data=wav(24000 * 18))

    def test_recording_page_is_public_without_exposing_app(self):
        with self.running():
            self.app.files["/record.html"] = self.catalog
            self.app.files["/record.js"] = self.catalog
            status, headers, _ = self.request("/record")
            self.assertEqual(status, 200)
            self.assertIn("microphone=(self)", headers["Permissions-Policy"])
            self.assertEqual(self.request("/record.js")[0], 200)
            self.assertEqual(self.request("/style.css")[0], 200)
            self.assertEqual(self.request("/studio-catalog.json")[0], 404)
            self.assertEqual(self.request("/app.js")[0], 401)


if __name__ == "__main__":
    unittest.main()
