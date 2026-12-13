"""Serialize calls to the local Node tariff worker and restart it after transport failure."""
import atexit
import json
import os
import selectors
import subprocess
import threading
import time
from pathlib import Path

from ..dto.pricing import read_evaluation

_lock = threading.Lock()
_process = None


def _stop():
    global _process
    if _process is not None:
        _process.kill()
        _process.wait()
        _process.stdin.close()
        _process.stdout.close()
        _process = None


atexit.register(_stop)


def evaluate(facts, edit, saved_dates):
    global _process
    message = json.dumps({"conditions": facts, "edit": edit, "savedDates": saved_dates}, ensure_ascii=False, allow_nan=False).encode() + b"\n"
    with _lock:
        try:
            if _process is None or _process.poll() is not None:
                _stop()
                _process = subprocess.Popen(
                    ["node", str(Path(__file__).resolve().parents[2] / "worker.mjs")],
                    stdin=subprocess.PIPE,
                    stdout=subprocess.PIPE,
                )
            _process.stdin.write(message)
            _process.stdin.flush()
            deadline = time.monotonic() + 5
            reply = bytearray()
            with selectors.DefaultSelector() as selector:
                selector.register(_process.stdout, selectors.EVENT_READ)
                while not reply.endswith(b"\n"):
                    if not selector.select(max(0, deadline - time.monotonic())):
                        raise TimeoutError()
                    chunk = os.read(_process.stdout.fileno(), 65536)
                    if not chunk:
                        raise BrokenPipeError()
                    reply.extend(chunk)
            result = json.loads(reply)
        except (OSError, json.JSONDecodeError, UnicodeDecodeError) as exc:
            _stop()
            raise RuntimeError("quote engine unavailable") from exc
    return read_evaluation(result)
