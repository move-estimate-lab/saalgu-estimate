"""A slow new submission must not block another write or overwrite a winning retry."""
from concurrent.futures import ThreadPoolExecutor
import os
from pathlib import Path
import sys
import tempfile
from threading import Event
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
with tempfile.TemporaryDirectory() as folder:
    os.environ["QUOTE_DATA"] = folder
    from move_estimate.application import api
    from move_estimate.config import ADMIN
    from move_estimate.quotes import PreparedEstimate

    for same_owner in (True, False):
        started, release = Event(), Event()
        request_id = ("a" if same_owner else "b") * 32
        record = dict(name="first", phone="01000000001", consents=dict(partner=True, contact=True))
        slow = dict(id=request_id, editKey="s" * 32, record=record)
        fast = dict(id=request_id, editKey=("s" if same_owner else "f") * 32,
                    record=dict(record, name="winner", phone="01000000002"))

        def calculate(data):
            if data["name"] == "first":
                started.set()
                assert release.wait(8)
            return PreparedEstimate(record=data, quote={"label": data["name"]})

        with patch("move_estimate.requests.prepare_estimate", side_effect=calculate), ThreadPoolExecutor(2) as pool:
            waiting = pool.submit(api, "submit", slow)
            try:
                assert started.wait(3)
                winner = pool.submit(api, "submit", fast).result(timeout=3)
                assert winner["quote"] == {"label": "winner"}
                assert api("staff", dict(key=ADMIN, id=request_id))["name"] == "winner"
            finally:
                release.set()
            if same_owner:
                assert waiting.result() == winner
            else:
                assert isinstance(waiting.exception(), PermissionError)
        assert api("submit", fast) == winner
print("concurrent submission, quote ownership and replay PASS")
