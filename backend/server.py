import time
from http.server import ThreadingHTTPServer
from move_estimate import directory as building_index
from move_estimate.config import HOST, PORT, DATA, ADMIN, ORIGIN
from move_estimate.http import Handler
from move_estimate.storage import initialize, purge_expired

if __name__ == "__main__":
    initialize()
    building_index.build()
    if HOST == "127.0.0.1":
        (DATA / "staff.html").write_text(
            '<meta charset="utf-8"><a href="'
            + ORIGIN
            + "/?staff#"
            + ADMIN
            + '">상담 직원으로 열기</a>'
        )
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    server.timeout = 60
    print(ORIGIN, flush=True)
    next_cleanup = time.monotonic()
    while True:
        server.handle_request()
        if time.monotonic() >= next_cleanup:
            purge_expired()
            next_cleanup = time.monotonic() + 60
