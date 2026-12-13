import os, secrets
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PORT = int(os.getenv("PORT", "48762"))
HOST = os.getenv("BIND", "127.0.0.1")
ORIGIN = os.getenv("PUBLIC_ORIGIN", f"http://127.0.0.1:{PORT}").rstrip("/")
DATA = Path(os.getenv("QUOTE_DATA", str(Path.home() / ".saalgu-estimate-demo")))
os.umask(0o077)
DATA.mkdir(parents=True, exist_ok=True)
key = DATA / "staff.key"
if not key.exists():
    key.write_text(secrets.token_urlsafe(32))
ADMIN = key.read_text().strip()
WEB = Path(os.getenv("FRONTEND_DIST", ROOT.parent / "frontend" / "dist")).resolve()
