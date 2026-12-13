import gzip
import json
import mimetypes
import re
from functools import lru_cache
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlsplit
from .application import api
from .errors import BookingPriceChanged
from .validation import json_dump
from .config import ORIGIN, WEB


def _document_encoding(accepted):
    # Honor an explicit opt-out before any wildcard or implicit identity fallback.
    weights = {}
    for part in accepted.lower().split(","):
        name, separator, parameter = part.partition(";")
        weight = 1.0
        if separator:
            match = re.fullmatch(r"q\s*=\s*(0(?:\.[0-9]{0,3})?|1(?:\.0{0,3})?)", parameter.strip())
            weight = float(match[1]) if match else 0.0
        weights[name.strip()] = weight
    compressed = weights.get("gzip", weights.get("*", 0.0))
    if compressed and compressed >= weights.get("identity", 0.0):
        return "gzip"
    if weights.get("identity", weights.get("*", 1.0)) > 0:
        return "identity"
    return None


@lru_cache(maxsize=2)
def _compressed_document(path, version):
    # Only the two public build documents reach this cache. Keeping the file
    # revision in the key also handles replacing the bundle while serving it.
    return gzip.compress(path.read_bytes(), compresslevel=6, mtime=0)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send(self, status, body, kind="application/json", *, encoding=None):
        if not isinstance(body, bytes):
            body = json_dump(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        if kind == "text/html":
            self.send_header("Vary", "Accept-Encoding")
            if encoding == "gzip":
                self.send_header("Content-Encoding", "gzip")
        self.send_header(
            "Cache-Control",
            "no-store"
            if kind == "application/json" or kind.startswith("text/html")
            else "private, max-age=3600",
        )
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        self.end_headers()
        self.wfile.write(body)

    def valid(self):
        return self.headers.get("Host") == urlsplit(ORIGIN).netloc

    def do_GET(self):
        if not self.valid():
            return self.send(403, {})
        path = urlsplit(self.path).path
        if path in ("/cs/estimate", "/cs/estimate/"):
            path = "/"
        if path in ("/", "/index.html", "/search.html"):
            return self._document(WEB / (path[1:] or "index.html"))
        if path.startswith("/assets/"):
            f = (WEB / path[1:]).resolve()
            if WEB / "assets" not in f.parents:
                return self.send(404, {})
        else:
            return self.send(404, {})
        if not f.is_file():
            return self.send(404, {})
        self.send(
            200,
            f.read_bytes(),
            mimetypes.guess_type(str(f))[0] or "application/octet-stream",
        )

    def _document(self, path):
        accepted = ",".join(self.headers.get_all("Accept-Encoding", []))
        encoding = _document_encoding(accepted)
        if encoding is None:
            return self.send(406, b"", "text/html")
        try:
            if encoding == "gzip":
                stat = path.stat()
                version = (stat.st_ino, stat.st_size, stat.st_mtime_ns, stat.st_ctime_ns)
                body = _compressed_document(path, version)
            else:
                body = path.read_bytes()
        except (FileNotFoundError, IsADirectoryError):
            return self.send(404, {})
        self.send(200, body, "text/html", encoding=encoding)

    def do_POST(self):
        if (
            not self.valid()
            or self.headers.get("Origin") != ORIGIN
            or self.headers.get_content_type() != "application/json"
            or not self.path.startswith("/api/")
        ):
            return self.send(403, {})
        try:
            n = int(self.headers.get("Content-Length", 0))
            if not 0 < n <= 5500000:
                return self.send(413, {})
            result = api(self.path[5:], json.loads(self.rfile.read(n)))
        except BookingPriceChanged:
            return self.send(409, {"reason": "booking_price_changed"})
        except PermissionError:
            return self.send(403, {})
        except (ValueError, TypeError, KeyError, AttributeError, IndexError):
            return self.send(400, {})
        except RuntimeError:
            return self.send(503, {})
        self.send(200, result)
