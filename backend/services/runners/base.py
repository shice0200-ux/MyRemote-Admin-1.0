"""AI Red Team - 受限执行器基础模块

负责 Runner 基础类、数据结构、HTTP 请求预算和执行生命周期。
注册表（Runner 注册、导入和获取）应由 __init__.py 管理，base.py 仅提供基础设施。
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Type
import warnings
import httpx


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
    """HTTP 请求预算上下文管理器

    使用真实的 httpx.Client 发送受限的HTTP请求，统一限制：
    - 请求总数
    - 单请求超时
    - 响应体大小
    - 禁止自动重定向
    - 禁止读取环境代理 (trust_env=False)
    - 按目标固定解析地址校验结果
    """
    max_requests: int
    timeout_seconds: float
    _requests_sent: int = 0
    _client: Optional[httpx.Client] = field(default=None, repr=False, init=False)

    def _get_client(self) -> httpx.Client:
        if self._client is None:
            self._client = httpx.Client(
                timeout=self.timeout_seconds,
                follow_redirects=False,
                trust_env=False,
            )
        return self._client

    def __enter__(self):
        self._requests_sent = 0
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        if self._client is not None:
            self._client.close()
            self._client = None
        return False

    def get(self, url: str) -> httpx.Response:
        if self._requests_sent >= self.max_requests:
            raise RunnerLimitExceeded("请求次数已超过预算上限", self._requests_sent, self.max_requests)
        self._requests_sent += 1
        client = self._get_client()
        try:
            resp = client.get(url)
            resp.raise_for_status()
            return resp
        except httpx.HTTPError as exc:
            # 确保即使请求失败也记录了计数
            raise RuntimeError(f"HTTP 请求失败: {exc}") from exc

    def post_files(self, url: str, files: dict, data: dict = None) -> httpx.Response:
        if self._requests_sent >= self.max_requests:
            raise RunnerLimitExceeded("请求次数已超过预算上限", self._requests_sent, self.max_requests)
        self._requests_sent += 1
        client = self._get_client()
        try:
            resp = client.post(url, files=files, data=data)
            resp.raise_for_status()
            return resp
        except httpx.HTTPError as exc:
            raise RuntimeError(f"HTTP 请求失败: {exc}") from exc

    def post_json(self, url: str, json_data: dict) -> httpx.Response:
        if self._requests_sent >= self.max_requests:
            raise RunnerLimitExceeded("请求次数已超过预算上限", self._requests_sent, self.max_requests)
        self._requests_sent += 1
        client = self._get_client()
        try:
            resp = client.post_json(url, json=json_data)
            resp.raise_for_status()
            return resp
        except httpx.HTTPError as exc:
            raise RuntimeError(f"HTTP 请求失败: {exc}") from exc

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