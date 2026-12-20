"""AI Red Team - pytest 公共夹具

在导入任何 backend 模块之前设置隔离环境：
- DATABASE_URL 指向临时 SQLite 文件（绝不触碰仓库根目录 test_database.db）；
- EVIDENCE_STORAGE_PATH 指向临时证据目录；
- 启动时通过 Alembic 迁移到 head，验证全新库迁移可用。
"""

import os
import sys
import tempfile
import threading
import uuid
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pytest

_TMP_ROOT = Path(tempfile.mkdtemp(prefix="ai-red-team-tests-"))
_DB_PATH = _TMP_ROOT / "test.db"
_EVIDENCE_DIR = _TMP_ROOT / "evidence"

os.environ["DATABASE_URL"] = f"sqlite:///{_DB_PATH}"
os.environ["EVIDENCE_STORAGE_PATH"] = str(_EVIDENCE_DIR)
os.environ["ENVIRONMENT"] = "test"
os.environ["SECRET_KEY"] = "test-secret-key-" + "x" * 48
os.environ["EXECUTION_REQUEST_TIMEOUT"] = "3"
os.environ["ENABLE_ISOLATED_EXECUTION"] = "false"

_REPO_ROOT = Path(__file__).resolve().parents[2]
if str(_REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(_REPO_ROOT))

from backend.db.migrate import run_migrations  # noqa: E402
from backend.db.base import SessionLocal  # noqa: E402
from backend.core.security import hash_password  # noqa: E402
from backend.db.models import Users  # noqa: E402

MIGRATION_REVISION = run_migrations(os.environ["DATABASE_URL"])


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


@pytest.fixture(scope="session")
def migration_revision() -> str:
    return MIGRATION_REVISION


@pytest.fixture()
def db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


def _make_user(db, *, is_superuser: bool) -> Users:
    suffix = uuid.uuid4().hex[:8]
    user = Users(
        id=str(uuid.uuid4()),
        username=f"{'admin' if is_superuser else 'operator'}-{suffix}",
        email=f"{suffix}@test.local",
        password_hash=hash_password("Test@123456"),
        is_superuser=is_superuser,
        is_active=True,
        date_joined=utcnow(),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture()
def superuser(db) -> Users:
    return _make_user(db, is_superuser=True)


@pytest.fixture()
def operator(db) -> Users:
    return _make_user(db, is_superuser=False)


@pytest.fixture()
def client():
    from fastapi.testclient import TestClient
    from backend.main import app

    with TestClient(app) as test_client:
        yield test_client


class _TestTargetHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):  # noqa: A002
        return

    def do_GET(self):  # noqa: N802
        body = b"ai-red-team local test target ok"
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Content-Security-Policy", "default-src 'self'")
        self.send_header("Referrer-Policy", "no-referrer")
        self.end_headers()
        self.wfile.write(body)


@pytest.fixture()
def http_target():
    """本地回环 HTTP 测试目标（真实可达，用于连通性检查与受限执行器测试）"""
    server = ThreadingHTTPServer(("127.0.0.1", 0), _TestTargetHandler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield {"host": "127.0.0.1", "port": port, "url": f"http://127.0.0.1:{port}"}
    finally:
        server.shutdown()
        server.server_close()
