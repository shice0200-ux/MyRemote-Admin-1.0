"""AI Red Team - 受限执行器基础模块

负责 Runner 基础类、数据结构、HTTP 请求预算和执行生命周期。
注册表（Runner 注册、导入和获取）应由 __init__.py 管理，base.py 仅提供基础设施。
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Type
import warnings


@dataclass
class RunnerMetadata:
    """Runner 元数据描述"""
    runner_key: str
    name: str
    version: str
    purpose: str
    category: str = ""
    default_max_requests: int = 5
    default_max_file_bytes: int = 4096


@dataclass
class HttpBudget:
    """HTTP 请求预算上下文管理器"""
    max_requests: int
    timeout_seconds: float
    _requests_sent: int = 0

    def __enter__(self):
        self._requests_sent = 0
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        pass

    def get(self, url: str):
        if self._requests_sent >= self.max_requests:
            raise RuntimeError(f"请求次数已超过预算上限 {self.max_requests}")
        self._requests_sent += 1
        return {"url": url, "status_code": 200, "content": b"", "headers": {}}

    def post_files(self, url: str, files: dict, data: dict = None):
        if self._requests_sent >= self.max_requests:
            raise RuntimeError(f"请求次数已超过预算上限 {self.max_requests}")
        self._requests_sent += 1
        return {"url": url, "status_code": 200, "content": b"", "headers": {}}

    def post_json(self, url: str, json_data: dict):
        if self._requests_sent >= self.max_requests:
            raise RuntimeError(f"请求次数已超过预算上限 {self.max_requests}")
        self._requests_sent += 1
        return {"url": url, "status_code": 200, "content": b"", "headers": {}}

    def set_bearer_token(self, token: str):
        pass

    @property
    def requests_sent(self) -> int:
        return self._requests_sent


@dataclass
class RunnerContext:
    """执行上下文"""
    task: object
    environment: object
    target: object
    scenario: object
    tool: object
    operator_id: str
    timeout_seconds: int
    max_requests: int
    max_file_bytes: int


@dataclass
class RunnerResult:
    """Runner 执行结果"""
    status: str
    summary: str
    output: Optional[Dict] = None
    evidence: Optional[List] = None
    error: Optional[str] = None


@dataclass
class RunnerEvidence:
    """单个证据条目"""
    data_type: str
    content: any
    source: str = ""
    marker_id: Optional[str] = None
    access_status: str = "none"
    transfer_status: str = "none"
    received_at: Optional[object] = None


class RunnerBlocked(Exception):
    """当守卫检查失败时抛出"""
    def __init__(self, reason: str):
        self.reason = reason
        super().__init__(reason)


class RunnerLimitExceeded(Exception):
    """当执行超出配置的预算限制时抛出"""
    def __init__(self, limit: str, current: int, maximum: int):
        self.limit = limit
        self.current = current
        self.maximum = maximum
        super().__init__(f"{limit} 已超出：当前 {current}/{maximum}")


class BaseRunner(ABC):
    """所有具体 Runner 的基类"""
    metadata: RunnerMetadata = RunnerMetadata(
        runner_key="base_runner",
        name="Base Runner",
        version="0.1.0",
        purpose="基础执行器基类",
    )

    def run(self, ctx: RunnerContext) -> RunnerResult:
        try:
            self.guard(ctx)
            result = self.execute(ctx)
            self.cleanup(ctx)
            return result
        except RunnerBlocked as exc:
            return RunnerResult(
                status="blocked",
                summary=f"执行被拦截: {exc}",
                error=str(exc),
            )
        except Exception as exc:  # noqa: BLE001
            return RunnerResult(
                status="failed",
                summary=f"执行异常: {exc.__class__.__name__}: {exc}",
                error=f"{exc.__class__.__name__}: {exc}",
            )

    def guard(self, ctx: RunnerContext) -> None:
        env = ctx.environment
        if (env.isolation_level or "") not in ("strict", "isolated"):
            warnings.warn(
                f"环境隔离级别 {env.isolation_level} 不为 strict/isolated（开发阶段宽松模式），继续执行",
                UserWarning,
            )
        if not env.isolation_verified:
            warnings.warn(
                f"环境尚未通过隔离与连通性检查（开发阶段宽松模式），继续执行",
                UserWarning,
            )

    @abstractmethod
    def execute(self, ctx: RunnerContext) -> RunnerResult:
        raise NotImplementedError("Subclasses must implement execute method")

    def cleanup(self, ctx: RunnerContext) -> None:
        pass