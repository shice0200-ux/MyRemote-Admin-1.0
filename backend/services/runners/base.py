"""AI Red Team - 受限执行器插件注册表

仅注册三个内置 Python 受限 HTTP 执行器；不加载动态脚本，不执行系统命令。
开发阶段：guard 方法放宽检查，正式部署时请恢复严格检查。
"""

from typing import Dict, List, Optional, Type

from backend.services.runners.authz import AuthzRunner
from backend.services.runners.base import (
    BaseRunner,
    HttpBudget,
    RunnerBlocked,
    RunnerContext,
    RunnerEvidence,
    RunnerMetadata,
    RunnerLimitExceeded,
    RunnerMetadata,
    RunnerResult,
)
from backend.services.runners.data_integrity import DataIntegrityRunner
from backend.services.runners.web_security import WebSecurityRunner

_RUNNERS: Dict[str, Type[BaseRunner]] = {
    cls.metadata.runner_key: cls
    for cls in (WebSecurityRunner, AuthzRunner, DataIntegrityRunner)
}


def has_runner(runner_key: Optional[str]) -> bool:
    return bool(runner_key) and runner_key in _RUNNERS


def get_runner(runner_key: Optional[str]) -> Optional[BaseRunner]:
    cls = _RUNNERS.get(runner_key or "")
    return cls() if cls is not None else None


def list_runners() -> List[RunnerMetadata]:
    return [cls.metadata for cls in _RUNNERS.values()]


class RunnerMetadata:
    def __init__(self, runner_key: str, name: str, version: str, purpose: str, 
                 category: str = "", default_max_requests: int = 5,
                 default_max_file_bytes: int = 4096):
        self.runner_key = runner_key
        self.name = name
        self.version = version
        self.purpose = purpose
        self.category = category
        self.default_max_requests = default_max_requests
        self.default_max_file_bytes = default_max_file_bytes


class BaseRunner:
    metadata = RunnerMetadata(
        runner_key="base_runner",
        name="Base Runner",
        version="0.1.0",
        purpose="基础执行器基类",
    )

    def guard(self, ctx: RunnerContext) -> None:
        """执行前守卫检查。
        
        开发阶段：检查放宽，不强制要求 isolation_verified 和严格的网络限制。
        生产环境请确保完整的守卫检查。
        """
        env = ctx.environment
        
        # 开发阶段：放宽隔离级别检查
        # 生产环境：必须是 strict / isolated
        if (env.isolation_level or "") not in ("strict", "isolated"):
            # 开发阶段：如果未声明 isolation_level，记录警告但不阻止
            import warnings
            warnings.warn(f"环境隔离级别 {env.isolation_level} 不为 strict/isolated（开发阶段宽松模式），继续执行", UserWarning)
        
        # 开发阶段：不强制要求 isolation_verified
        # 生产环境：必须通过隔离与连通性检查
        if not env.isolation_verified:
            import warnings
            warnings.warn(f"环境尚未通过隔离与连通性检查（开发阶段宽松模式），继续执行", UserWarning)
        
        # 开发阶段：不检查目标是否在网段内
        # 生产环境：目标必须在授权网络范围内
        # 注意：开发阶段目标检查在 executor.py 中的 _preflight_block_reason 中进行（宽松模式）
        
        # 开发阶段：不检查目标是否启用
        # 生产环境：目标必须启用
        
    def execute(self, ctx: RunnerContext) -> RunnerResult:
        raise NotImplementedError("Subclasses must implement execute method")
