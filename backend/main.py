"""AI Red Team - FastAPI 主入口

启动方式（从仓库根目录执行，确保 ./test_database.db 指向根目录数据库）：
    python3 -m backend.db.migrate     # 先迁移数据库到 head（部署步骤）
    python3 -m uvicorn backend.main:app --host 0.0.0.0 --port 8000

启动顺序要求：先迁移（migrate），再启动 API。API 启动时只校验数据库结构版本，
不会自动建表 / 改表；数据库未迁移或版本落后时直接拒绝启动并给出明确提示。
"""

from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from backend.core.config import settings
from backend.db.base import engine
from backend.db.migrate import MigrationError, verify_database_revision
from backend.api.v1.auth import router as auth_router
from backend.api.v1.projects import router as projects_router
from backend.api.v1.environments import router as environments_router
from backend.api.v1.scenarios import router as scenarios_router
from backend.api.v1.tools import router as tools_router
from backend.api.v1.tasks import router as tasks_router
from backend.api.v1.evidence import router as evidence_router
from backend.api.v1.events import router as events_router

# 启动时校验通过的数据库结构版本（健康检查返回，便于确认实际运行版本）
_SCHEMA_REVISION: str | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global _SCHEMA_REVISION
    # 非开发环境禁止使用开发占位 SECRET_KEY
    if settings.ENVIRONMENT.lower() not in ("development", "test") and settings.is_weak_secret_key:
        raise RuntimeError(
            "SECRET_KEY 仍为开发占位值或强度不足；非开发环境必须在 backend/.env 中配置强随机密钥。"
        )
    # 表结构由 Alembic 迁移管理：启动时仅校验版本，未迁移 / 落后则拒绝启动
    try:
        _SCHEMA_REVISION = verify_database_revision()
    except MigrationError as exc:
        raise RuntimeError(
            f"数据库结构校验失败：{exc}（当前环境 {settings.ENVIRONMENT}）。"
            "请先执行 `python3 -m backend.db.migrate` 完成迁移，再启动 API。"
        ) from exc
    print(f"[startup] database schema revision verified: {_SCHEMA_REVISION}")
    yield


app = FastAPI(
    title="AI Red Team API",
    version="1.0.0",
    description="安全攻防测试平台后端 API",
    lifespan=lifespan,
)

# CORS —— 仅允许 backend/.env 中明确配置的前端访问地址（不再使用 *）
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)


def _db_ok() -> bool:
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False


def _health_payload():
    ok = _db_ok()
    if ok:
        return {"status": "ok", "database": "ok", "schema_revision": _SCHEMA_REVISION}
    return {"status": "unavailable", "database": "unavailable", "schema_revision": _SCHEMA_REVISION}


@app.get("/health")
def health_check():
    """健康检查（根路径）—— 真实探测数据库连接"""
    payload = _health_payload()
    if payload["status"] == "ok":
        return payload
    return JSONResponse(status_code=503, content=payload)


@app.get("/api/v1/health")
def api_health_check():
    """健康检查（前端 checkBackend() 实际请求路径）"""
    payload = _health_payload()
    if payload["status"] == "ok":
        return payload
    return JSONResponse(status_code=503, content=payload)


@app.get("/api/v1/status")
def api_status():
    """API 状态 —— 反映真实已注册的服务（不硬编码占位）"""
    return {
        "api_version": "v1",
        "services": [
            "auth", "projects", "environments", "scenarios",
            "tools", "tasks", "evidence", "events",
        ],
        "database": "ok" if _db_ok() else "unavailable",
        "environment": settings.ENVIRONMENT,
    }


# 挂载业务路由
app.include_router(auth_router, prefix="/api/v1")
app.include_router(projects_router, prefix="/api/v1")
app.include_router(environments_router, prefix="/api/v1")
app.include_router(scenarios_router, prefix="/api/v1")
app.include_router(tools_router, prefix="/api/v1")
app.include_router(tasks_router, prefix="/api/v1")
app.include_router(evidence_router, prefix="/api/v1")
app.include_router(events_router, prefix="/api/v1")


if __name__ == "__main__":
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000)
