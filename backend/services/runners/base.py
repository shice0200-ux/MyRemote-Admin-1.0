"""AI Red Team - 受限执行器插件基类

所有 Runner 仅允许使用 Python 标准库与 httpx 发起受限 HTTP 请求：
- 不执行系统命令、不启动子进程、不加载任意脚本、不访问未登记目标；
- 单次执行请求次数、超时、上传大小均受工具 resource_limits 约束；
- 执行前再次校验环境隔离与目标网络范围（纵深防御）。
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, Dict, List, Optional

import httpx

from backend.db.models import (
    AttackScenarios,
    EnvironmentTargets,
    TestEnvironments,
    TestTasks,
    TestTools,
)
from backend.services.environment_service import check_target_in_scope, check_target_pinning


class RunnerBlocked(Exception):
    """执行器在纵深防御校验阶段被拦截。"""


class RunnerLimitExceeded(RunnerBlocked):
    """执行器触及请求次数 / 响应大小等资源限制。"""


class HttpBudget:
    """受限 HTTP 请求预算：统一限制请求次数、单次超时与可选响应大小。

    所有 Runner 只能通过本类发起请求，禁止直接创建 httpx.Client，
    以保证 resource_limits 约束在任何代码路径上都生效。
    """

    def __init__(self, *, max_requests: int, timeout_seconds: int) -> None:
        self.max_requests = max(1, int(max_requests or 1))
        self.timeout_seconds = max(1, int(timeout_seconds or 1))
        self.requests_sent = 0
        self._client = httpx.Client(
            timeout=self.timeout_seconds,
            follow_redirects=False,
            trust_env=False,
        )

    def __enter__(self) -> "HttpBudget":
        return self

    def __exit__(self, *exc_info) -> None:
        self._client.close()

    def remaining(self) -> int:
        return max(0, self.max_requests - self.requests_sent)

    def _consume(self) -> None:
        if self.remaining() <= 0:
            raise RunnerLimitExceeded(f"超出单次执行请求次数限制 max_requests={self.max_requests}")
        self.requests_sent += 1

    def set_bearer_token(self, token: str) -> None:
        self._client.headers["Authorization"] = f"Bearer {token}"

    def get(
        self,
        url: str,
        *,
        params: Optional[Dict[str, Any]] = None,
        max_response_bytes: Optional[int] = None,
    ) -> httpx.Response:
        self._consume()
        resp = self._client.get(url, params=params)
        if max_response_bytes is not None and len(resp.content or b"") > max_response_bytes:
            raise RunnerLimitExceeded(f"响应大小超过限制 max_response_bytes={max_response_bytes}")
        return resp

    def post_json(self, url: str, payload: Dict[str, Any]) -> httpx.Response:
        self._consume()
        return self._client.post(url, json=payload)

    def post_files(
        self,
        url: str,
        *,
        files: Dict[str, Any],
        data: Dict[str, Any],
    ) -> httpx.Response:
        self._consume()
        return self._client.post(url, files=files, data=data)


@dataclass
class RunnerMetadata:
    runner_key: str
    name: str
    version: str
    purpose: str
    category: str
    authorization_requirement: str = "task-approval"
    default_max_requests: int = 6
    default_max_file_bytes: int = 4096


@dataclass
class RunnerContext:
    task: TestTasks
    environment: TestEnvironments
    target: EnvironmentTargets
    scenario: AttackScenarios
    tool: TestTools
    operator_id: str
    timeout_seconds: int
    max_requests: int
    max_file_bytes: int


@dataclass
class RunnerEvidence:
    data_type: str
    content: bytes
    source: str
    marker_id: Optional[str] = None
    access_status: str = "none"
    transfer_status: str = "none"
    received_at: Optional[datetime] = None


@dataclass
class RunnerResult:
    status: str  # executed / failed / blocked
    summary: str
    output: Dict[str, Any] = field(default_factory=dict)
    evidence: List[RunnerEvidence] = field(default_factory=list)
    error: Optional[str] = None
    cleanup: Dict[str, Any] = field(default_factory=dict)


class BaseRunner(ABC):
    metadata: RunnerMetadata

    def guard(self, ctx: RunnerContext) -> None:
        env = ctx.environment
        if (env.isolation_level or "") not in ("strict", "isolated"):
            raise RunnerBlocked("环境隔离级别不满足执行要求（需 strict / isolated）")
        if not env.isolation_verified:
            raise RunnerBlocked("环境尚未通过隔离与连通性检查")
        evidence = env.isolation_evidence if isinstance(env.isolation_evidence, dict) else None
        if not evidence or evidence.get("passed") is not True:
            raise RunnerBlocked("环境缺少有效的隔离验证证据")
        if not ctx.target.enabled:
            raise RunnerBlocked("测试目标已停用")
        in_scope, detail, _ = check_target_in_scope(ctx.target, env.network_cidr)
        if not in_scope:
            raise RunnerBlocked(f"目标不在授权网络范围: {detail}")
        pinned_ok, pinned_detail, _ = check_target_pinning(ctx.target, env.network_cidr)
        if not pinned_ok:
            raise RunnerBlocked(f"目标解析地址复核失败: {pinned_detail}")

    @abstractmethod
    def execute(self, ctx: RunnerContext) -> RunnerResult:
        raise NotImplementedError

    def cleanup(self, ctx: RunnerContext) -> Dict[str, Any]:
        return {
            "status": "completed",
            "actions": ["HTTP 客户端已关闭", "未生成本地临时文件残留"],
        }

    def run(self, ctx: RunnerContext) -> RunnerResult:
        self.guard(ctx)
        result = self.execute(ctx)
        result.cleanup = self.cleanup(ctx)
        return result
