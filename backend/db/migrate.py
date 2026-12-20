"""AI Red Team - Alembic 迁移入口

用法（从仓库根目录执行）：
    python3 -m backend.db.migrate            # 升级到最新版本
    python3 -m backend.db.migrate current    # 查看当前版本
"""

import sys
from pathlib import Path

from alembic import command
from alembic.config import Config
from alembic.runtime.migration import MigrationContext
from sqlalchemy import create_engine

_BACKEND_DIR = Path(__file__).resolve().parent.parent
_REPO_ROOT = _BACKEND_DIR.parent
if str(_REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(_REPO_ROOT))

from backend.core.config import settings  # noqa: E402


def build_alembic_config(database_url: str | None = None) -> Config:
    cfg = Config(str(_BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(_BACKEND_DIR / "alembic"))
    url = database_url or settings.DATABASE_URL
    cfg.set_main_option("sqlalchemy.url", url.replace("%", "%%"))
    return cfg


def current_revision(database_url: str | None = None) -> str | None:
    url = database_url or settings.DATABASE_URL
    engine = create_engine(url, connect_args={"check_same_thread": False} if "sqlite" in url else {})
    try:
        with engine.connect() as conn:
            ctx = MigrationContext.configure(conn)
            return ctx.get_current_revision()
    finally:
        engine.dispose()


def run_migrations(database_url: str | None = None) -> str | None:
    """执行 alembic upgrade head，返回升级后的版本号。"""
    cfg = build_alembic_config(database_url)
    command.upgrade(cfg, "head")
    return current_revision(database_url)


if __name__ == "__main__":
    action = sys.argv[1] if len(sys.argv) > 1 else "upgrade"
    if action == "current":
        print(current_revision() or "(no revision)")
    else:
        rev = run_migrations()
        print(f"[migrate] database upgraded to revision: {rev}")
