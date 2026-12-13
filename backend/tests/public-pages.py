"""Exercise the HTTP representation of standalone pages without any intake command."""
import gzip
import http.client
import os
from pathlib import Path
import sys
import tempfile
from threading import Thread
from http.server import ThreadingHTTPServer

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def verify():
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        os.environ.update(QUOTE_DATA=str(root / "data"), FRONTEND_DIST=folder)
        from move_estimate import http as web

        page = root / "index.html"
        original = "<main>이사 견적</main>".encode() * 500
        page.write_bytes(original)
        search = b"<main>Search</main>" * 500
        (root / "search.html").write_bytes(search)
        with ThreadingHTTPServer(("127.0.0.1", 0), web.Handler) as server:
            host, port = server.server_address
            web.ORIGIN = f"http://{host}:{port}"
            thread = Thread(target=server.serve_forever, args=(0.03,), daemon=True)
            thread.start()

            def get(path, *accepted, status=200):
                connection = http.client.HTTPConnection(host, port, timeout=3)
                try:
                    connection.putrequest("GET", path, skip_accept_encoding=True)
                    for value in accepted:
                        connection.putheader("Accept-Encoding", value)
                    connection.endheaders()
                    response = connection.getresponse()
                    data = response.read()
                    assert response.status == status
                    assert int(response.headers["Content-Length"]) == len(data)
                    assert response.headers["Cache-Control"] == "no-store"
                    if status == 404:
                        assert response.headers.get_content_type() == "application/json"
                        assert "Content-Encoding" not in response.headers
                        return data
                    assert response.headers.get_content_type() == "text/html"
                    assert response.headers["Vary"] == "Accept-Encoding"
                    if response.headers.get("Content-Encoding") == "gzip":
                        assert len(data) < len(gzip.decompress(data))
                        return gzip.decompress(data)
                    assert "Content-Encoding" not in response.headers
                    return data
                finally:
                    connection.close()

            try:
                assert get("/") == original
                assert get("/?staff", "Br, GZIP, deflate") == original
                assert get("/cs/estimate/", "gzip") == original
                assert web._compressed_document.cache_info().hits == 1
                assert get("/search.html", "br", "gzip;q=0.8") == search
                assert get("/index.html", "*") == original
                assert web._compressed_document.cache_info().hits == 2
                assert get("/", "gzip;q=0, *;q=1") == original
                assert get("/", "gzip;q=0.2,identity;q=0.9") == original
                assert get("/", "br,deflate") == original
                assert get("/", "identity;q=0, gzip;q=0", status=406) == b""
                assert get("/", "gzip;q=not-a-number") == original
                assert web._compressed_document.cache_info().hits == 2
                updated = original.replace(b"main", b"code")
                alternate = root / "next.html"
                alternate.write_bytes(updated)
                alternate.replace(page)
                assert get("/", "gzip") == updated
                page.unlink()
                assert get("/", "gzip", status=404) == b"{}"
                assert get("/api/anything", "gzip", status=404) == b"{}"
                assert web._compressed_document.cache_info().currsize == 2
            finally:
                server.shutdown()
                thread.join()


if __name__ == "__main__":
    verify()
    print("PASS gzip and identity, aliases, refused encodings, rebuild and missing pages")
