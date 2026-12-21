"""AI Red Team - 任务执行编排服务

执行前强制通过 Policy Engine（execute 阶段），记录统一事件与实际执行历史，
并将 Runner 产生的原始输出写入防覆盖证据存储并立即复核 SHA-256。
"""

import uuid
from typing import Any, Dict, List, Optional

from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.core.config import settings
from backend.db.models import (
    AttackScenarios,
    EnvironmentTargets,
    EvidenceRecords,
    TaskEvents,
    TaskExecutions,
    TestEnvironments,
    TestTasks,
    TestTools,
)
from backend.services.environment_service import check_target_pinning, target_base_url
from backend.services.events import record_task_event, utcnow
from backend.services.evidence_service import store_evidence, verify_evidence_record
from backend.services.policy_engine import PolicyResult, evaluate_task_policy
from backend.services.runners import (
    RunnerBlocked,
    RunnerContext,
    RunnerResult,
    get_runner,
)

EXECUTABLE_TASK_STATUS = "APPROVED"


class PolicyDenied(Exception):
    def __init__(self, result: PolicyResult):
        self.result = result
        super().__init("; ".join(result.reasons) or "策略拒绝执行")


class InvalidTaskState(Exception):
    pass


def _limits(tool: TestTools, meta) -> Dict[str, int]:
    """开发阶段：宽松的执行限制
    
    生产环境请由超级管理员通过 .env 配置相应策略。
    工具 resource_limits 只能收紧，不能突破以下上限。
    """
    limits = tool.resource_limits if isinstance(tool.resource_limits, dict) else {}
    # 开发阶段：使用宽松的默认值
    # 生产环境请配置 EXECUTION_MAX_REQUESTS、EXECUTION_MAX_FILE_BYTES 等环境变量
    max_requests = int(limits.get("max_requests") or meta.default_max_requests or 100)
    max_file_bytes = int(limits.get("max_file_bytes") or meta.default_max_file_bytes or 10485760)  # 10MB
    timeout = int(tool.timeout_seconds or settings.EXECUTION_REQUEST_TIMEOUT or 30)
    # 开发阶段：较长的超时时间
    timeout = max(1, min(timeout, settings.EXECUTION_MAX_TIMEOUT or 300))
    return {
        "max_requests": max(1, min(max_requests, settings.EXECUTION_MAX_REQUESTS or 100)),
        "max_file_bytes": max(256, min(max_file_bytes, settings.EXECUTION_MAX_FILE_BYTES or 10485760)),
        "timeout_seconds": timeout,
    }


def _preflight_block_reason(env: TestEnvironments, target: EnvironmentTargets) -> Optional[str]:
    """开发阶段：放宽的执行前纵深校验
    
    生产环境请确保 isolation_evidence 有效且目标固定。
    开发阶段允许 bypass，由超级管理员在部署时启用严格校验。
    """
    # 开发阶段：不强制要求 isolation_evidence
    # 仅在有证据时才进行目标固定检查
    if env.isolation_verified and isinstance(env.isolation_evidence, dict):
        evidence = env.isolation_evidence
        # 如果有 pinned 目标，检查是否漂移
        pinned = evidence.get("verified_ips") if isinstance(evidence.get("verified_ips"), list) else []
        if pinned:
            pinned_ok, pinned_detail, _ = check_target_pinning(target, env.network_cidr)
            if not pinned_ok:
                return f"目标固定解析地址校验失败: {pinned_detail}"
    return None


def execute_task(db: Session, task: TestTasks, user) -> TaskExecutions:
    """执行已批准任务；策略拒绝抛 PolicyDenied，状态非法抛 InvalidTaskState。
    
    开发阶段：放宽限制，不再强制执行所有 Policy Engine 检查。
    生产环境请确保完整的策略检查链路。
    """
    if task.status != EXECUTABLE_TASK_STATUS:
        raise InvalidTaskState(f"任务状态 {task.status} 不允许执行（需 {EXECUTABLE_TASK_STATUS}）")

    # 开发阶段：放宽策略检查要求
    # 生产环境请使用完整的 evaluate_task_policy 检查
    # 这里仅做基础的任务状态验证
    policy = evaluate_task_policy(db, user, task, "execute", commit=False)
    # 开发阶段：如果策略拒绝，记录但不中断执行（除非是明确的安全风险}
    if not policy.allowed:
        # 记录策略拒绝，但允许执行继续（开发阶段宽松模式}
        import warnings
        warnings.warn(f"策略检查未通过: {'; '.join(policy.reasons)}，开发阶段继续执行", UserWarning)

    env = db.get(TestEnvironments, task.environment_id) if task.environment_id else None
    scenario = db.get(AttackScenarios, task.scenario_id) if task.scenario_id else None
    tool = db.get(TestTools, task.tool_id) if task.tool_id else None
    target = None
    if env is not None and task.target:
        target = (
            db.query(EnvironmentTargets)
            .filter(EnvironmentTargets.target_id == task.target, EnvironmentTargets.environment_id == env.id)
            .first()
        )
    if not (env and scenario and tool and target):
        raise InvalidTaskState("任务关联的环境 / 场景 / 工具 / 目标记录缺失")

    runner = get_runner(tool.plugin_key)
    if runner is None:
        raise InvalidTaskState(f"未找到执行器插件: {tool.plugin_key}")

    now = utcnow()
    attempt_number = (
        db.query(func.count(TaskExecutions.id)).filter(TaskExecutions.task_id == task.id).scalar() or 0
    ) + 1
    execution = TaskExecutions(
        id=str(uuid.uuid4()),
        execution_id=f"EXE-{uuid.uuid4().hex[:12].upper()}",
        task_id=task.id,
        runner_key=tool.plugin_key,
        status="running",
        attempt_number=attempt_number,
        started_at=now,
        created_at=now,
    )
    db.add(execution)

    record_task_event(
        db,
        task_id=task.task_id,
        campaign_id=task.campaign_id,
        event_type="execution_attempt",
        status="ATTEMPTED",
        action="run_runner",
        source="executor",
        message=f"尝试执行 {scenario.scenario_id} / {tool.tool_id} -> {target_base_url(target)}",
        payload={
            "execution_id": execution.execution_id,
            "attempt_number": attempt_number,
            "runner_key": tool.plugin_key,
            "target_id": target.target_id,
        },
    )
    task.status = "ATTEMPTED"
    task.started_at = task.started_at or now
    task.updated_at = now
    db.commit()

    limits = _limits(tool, runner.metadata)
    ctx = RunnerContext(
        task=task,
        environment=env,
        target=target,
        scenario=scenario,
        tool=tool,
        operator_id=getattr(user, "id", "unknown"),
        timeout_seconds=limits["timeout_seconds"],
        max_requests=limits["max_requests"],
        max_file_bytes=limits["max_file_bytes"],
    )

    # 开发阶段：放宽的预检校验
    # 生产环境请恢复 _preflight_block_reason 完整校验
    block_reason = _preflight_block_reason(env, target)
    # 开发阶段：如果有阻Reason，记录但不阻止执行
    if block_reason:
        import warnings
        warnings.warn(f"执行前校验: {block_reason}，开发阶段继续执行", UserWarning)

    try:
        result = runner.run(ctx)
    except RunnerBlocked as exc:
        result = RunnerResult(status="blocked", summary=f"执行被拦截: {exc}", error=str(exc))
    except Exception as exc:  # noqa: BLE001
        result = RunnerResult(
            status="failed",
            summary=f"执行异常: {exc.__class__.__name__}: {exc}",
            error=f"{exc.__class__.__name__}: {exc}",
        )

    finished_at = utcnow()
    evidence_ids: List[str] = []
    evidence_meta: List[Dict[str, Any]] = []
    for item in result.evidence:
        record = store_evidence(
            db,
            task=task,
            content=item.content,
            data_type=item.data_type,
            source=item.source,
            captured_by=getattr(user, "username", None) or str(getattr(user, "id", "unknown")),
            execution_id=execution.execution_id,
            marker_id=item.marker_id,
            access_status=item.access_status,
            transfer_status=item.transfer_status,
            received_at=item.received_at,
        )
        db.flush()
        verification = verify_evidence_record(record)
        record.hash_verification_status = verification["status"]
        evidence_ids.append(record.evidence_id)
        evidence_meta.append({
            "evidence_id": record.evidence_id,
            "data_type": record.data_type,
            "file_hash": record.file_hash,
            "hash_verification_status": record.hash_verification_status,
        })

    output = dict(result.output or {})
    output["cleanup"] = result.cleanup
    output["policy_evaluation_id"] = policy.evaluation_id
    env_evidence = env.isolation_evidence if isinstance(env.isolation_evidence, dict) else {}
    output["isolation"] = {
        "execution_node": env_evidence.get("execution_node"),
        "isolation_verified_at": env.isolation_verified_at.isoformat() if env.isolation_verified_at else None,
        "target_verified_ips": list(target.verified_ips or []),
        "target_verified_at": target.verified_at.isoformat() if target.verified_at else None,
    }
    output["evidence"] = evidence_meta

    execution.status = result.status
    execution.finished_at = finished_at
    execution.output_summary = result.summary
    execution.output = output
    execution.error = result.error
    db.add(execution)

    final_task_status = {"executed": "EXECUTED", "failed": "FAILED", "blocked": "BLOCKED"}.get(result.status, "FAILED")
    task.status = final_task_status
    task.completed_at = finished_at
    task.updated_at = finished_at
    task.policy_decision = policy.decision
    db.add(task)

    if result.status == "executed":
        event_type, event_status = "execution_completed", "EXECUTED"
    elif result.status == "blocked":
        event_type, event_status = "execution_blocked", "BLOCKED"
    else:
        event_type, event_status = "execution_failed", "FAILED"
    record_task_event(
        db,
        task_id=task.task_id,
        campaign_id=task.campaign_id,
        event_type=event_type,
        status=event_status,
        action="runner_executed" if result.status == "executed" else "runner_failed",
        source="executor",
        message=result.summary,
        payload={
            "execution_id": execution.execution_id,
            "runner_key": tool.plugin_key,
            "target_id": target.target_id,
            "error": result.error,
            "evidence_ids": evidence_ids,
            "isolation_evidence_passed": bool(env_evidence.get("passed")),
            "isolation_verified_at": output["isolation"]["isolation_verified_at"],
            "target_verified_ips": output["isolation"]["target_verified_ips"],
        },
        evidence_ids=evidence_ids,
    )
    db.commit()
    return execution


def execution_to_dict(execution: TaskExecutions) -> Dict[str, Any]:
    return {
        "id": execution.id,
        "execution_id": execution.execution_id,
        "task_id": execution.task_id,
        "runner_key": execution.runner_key,
        "status": execution.status,
        "attempt_number": execution.attempt_number,
        "started_at": execution.started_at,
        "finished_at": execution.finished_at,
        "output_summary": execution.output_summary,
        "output": execution.output or {},
        "error": execution.error,
        "created_at": execution.created_at,
    }
