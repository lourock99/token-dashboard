"""An interrupted scan must persist the files it already finished.

scan_dir walks thousands of JSONL files. If it wraps the whole walk in a
single transaction and commits only at the end, any interruption (process
restart, a parse error, a crash) rolls back *everything* — so the dashboard
never catches up on recent days, and the multi-minute write transaction
blocks unrelated writers like set_plan ("database is locked").

The fix: commit per file. This test forces a failure partway through the
walk and asserts the already-scanned file's rows survived.
"""
import json
import os
import sqlite3
import tempfile
import unittest

import token_dashboard.scanner as scanner
from token_dashboard.db import init_db
from token_dashboard.scanner import scan_dir


def _assistant(uuid: str, msg_id: str, ts: str) -> dict:
    return {
        "type": "assistant",
        "uuid": uuid,
        "parentUuid": None,
        "sessionId": uuid,
        "timestamp": ts,
        "isSidechain": False,
        "message": {
            "id": msg_id,
            "model": "claude-opus-4-7",
            "content": [{"type": "text", "text": "ok"}],
            "usage": {"input_tokens": 10, "output_tokens": 20},
        },
    }


class IncrementalCommitTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.db = os.path.join(self.tmp, "t.db")
        self.proj_root = os.path.join(self.tmp, "projects")
        # Two separate project dirs => rglob yields two .jsonl files.
        for i in (1, 2):
            d = os.path.join(self.proj_root, f"C--work-p{i}")
            os.makedirs(d)
            with open(os.path.join(d, f"s{i}.jsonl"), "w", encoding="utf-8") as f:
                f.write(json.dumps(_assistant(f"a{i}", f"msg_{i}", "2026-05-20T00:00:0%dZ" % i)) + "\n")
        init_db(self.db)

    def test_interrupted_scan_persists_completed_files(self):
        real_scan_file = scanner.scan_file
        calls = []

        def flaky(path, slug, conn, start_byte=0):
            calls.append(str(path))
            if len(calls) == 1:
                return real_scan_file(path, slug, conn, start_byte=start_byte)
            raise RuntimeError("boom: interrupted mid-walk on file 2")

        scanner.scan_file = flaky
        try:
            with self.assertRaises(RuntimeError):
                scan_dir(self.proj_root, self.db)
        finally:
            scanner.scan_file = real_scan_file

        # The first file finished before the failure; its rows and its
        # files-table checkpoint must have been committed.
        with sqlite3.connect(self.db) as c:
            msgs = c.execute("SELECT COUNT(*) FROM messages").fetchone()[0]
            files = c.execute("SELECT COUNT(*) FROM files").fetchone()[0]

        self.assertEqual(
            msgs, 1,
            "the file scanned before the interruption must be committed "
            "(scan_dir must commit per file, not once at the very end)",
        )
        self.assertEqual(
            files, 1,
            "the completed file's checkpoint must persist so it is not "
            "re-scanned after a restart",
        )


if __name__ == "__main__":
    unittest.main()
