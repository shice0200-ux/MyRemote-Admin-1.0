"""AI Red Team - 配置管理 (pydantic-settings v2)"""

from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_DIR = Path(__file__).resolve().parent.parent

# 开发阶段使用的占位密钥，禁止用于任何公开/生产部署
WEAK_SECRET_KEYS = {
    "change-this-to-a-secure-random-key-in-production",
    "dev-only-change-me-before-any-real-deployment",
    "secret",
    "changeme",
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(_BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # Environment - development default, production should override via .env
    ENVIRONMENT: str = "development"

    # Database (relative path resolves against the process CWD -> repo root)
    DATABASE_URL: str = "sqlite:///./test_database.db"

    # Security
    SECRET_KEY: str = "change-this-to-a-secure-random-key-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    # CORS —— 明确列出的前端访问地址（逗号分隔），不再使用通配符 *
    # 开发阶段允许 localhost 访问，生产环境请通过 .env 配置
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000"

    # First superuser (bootstrap only; password must be provided via .env)
    FIRST_SUPERUSER_USERNAME: str = "admin"
    FIRST_SUPERUSER_PASSWORD: str = ""

    # Evidence storage
    EVIDENCE_STORAGE_PATH: str = "./evidence"

    # Execution mode - development defaults
    # 开发阶段：默认不启用项目自身的执行限制
    # 正式部署时请由超级管理员通过 .env 设置 ENABLE_ISOLATED_EXECUTION=true
    # 并配置相应的 Docker/隔离环境参数
    ENABLE_ISOLATED_EXECUTION: bool = False

    # 隔离执行节点（docker）的守护进程地址，仅用于本地连通性验证
    # 开发阶段无需固定；部署时由超级管理员根据实际环境配置
    DOCKER_SOCKET_PATH: str = "/var/run/docker.sock"

    # 执行器单次网络请求超时（秒）与默认任务超时
    # 开发阶段设置合理的默认值，生产环境请根据实际负载调整
    EXECUTION_REQUEST_TIMEOUT: int = 30
    EXECUTION_MAX_TIMEOUT: int = 300

    # 执行器硬上限（工具 resource_limits 只能收紧，不能突破以下上限）
    # 开发阶段设置宽松上限，不妨碍开发任务执行
    # 部署时由超级管理员根据安全策略调整
    EXECUTION_MAX_REQUESTS: int = 100
    EXECUTION_MAX_FILE_BYTES: int = 10485760  # 10MB for development

    # Logging
    LOG_LEVEL: str = "INFO"

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def is_weak_secret_key(self) -> bool:
        return self.SECRET_KEY in WEAK_SECRET_KEYS or len(self.SECRET_KEY) < 32


settings = Settings()
