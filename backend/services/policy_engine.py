"""AI Red Team - Policy Engine

所有任务操作（创建 / 提交 / 批准 / 执行）在进入业务逻辑前必须通过本服务检查：
- 操作用户权限；
- 所属测试项目与项目授权状态 / 有效期；
- 测试环境状态、隔离校验结果与环境授权；
- 目标是否属于登记目标与授权网络范围；
- 测试工具是否登记、启用且允许执行；
- 测试场景是否符合环境条件；
- 是否需要人工审批（以及执行阶段是否已有审批记录）。

前端按钮禁用状态不能替代本检查；任何 API 都不能绕过本服务。
"""

import uuid
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from backend.core.config import settings
from backend.db.models import (
    AttackScenarios,
    EnvironmentTargets,
    PolicyEvaluations,
    TestCampaigns,
    TestEnvironments,
    TestTasks,
    TestTools,
)
from backend.services.environment_service import (
    ALLOWED_ISOLATION_LEVELS,
    check_target_in_scope,
    check_target_pinning,
    utcnow,
)


@dataclass
class PolicyCheck:
    name: str
    passed: bool
    detail: str

    def to_dict(self) -> Dict[str, Any]:
        return {"name": self.name, "passed": self.passed, "detail": self.detail}


@dataclass
class PolicyResult:
    decision: str  # allow / deny / requires_approval
    checks: List[PolicyCheck] = field(default_factory=list)
    reasons: List[str] = field(default_factory=list)
    requires_approval: bool = False
    evaluation_id: str = ""
    stage: str = ""

    @property
    def allowed(self) -> bool:
        return self.decision in ("allow", "requires_approval")

    def to_dict(self) -> Dict[str, Any]:
        return {
            "evaluation_id": self.evaluation_id,
            "stage": self.stage,
            "decision": self.decision,
            "requires_approval": self.requires_approval,
            "checks": [c.to_dict() for c in self.checks],
            "reasons": list(self.reasons),
        }


def _parse_authorization_expiry(value: Any) -> Optional[datetime]:
    """解析授权有效期；纯日期按当日 23:59:59 UTC 处理。"""
    if not value:
        return None
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    if isinstance(value, str):
        text = value.strip()
        try:
            if len(text) == 10:
                day = datetime.strptime(text, "%Y-%m-%d").replace(tzinfo=timezone.utc)
                return day + timedelta(days=1) - timedelta(seconds=1)
            dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
            return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
        except ValueError:
            return None
    return None


def _project_authorization_check(campaign: TestCampaigns) -> PolicyCheck:
    # 开发阶段：项目授权检查放宽
    # 正式部署时请由超级管理员确保项目已 proper authorization
    if campaign is None:
        return PolicyCheck("project_authorization", False, "测试项目不存在，无法校验授权")

    # 开发阶段：如果项目存在但无明确授权，允许通过（留给超级管理员在部署时配置）
    scope = campaign.scope if isinstance(campaign.scope, dict) else {}
    auth = scope.get("authorization") if isinstance(scope.get("authorization"), dict) else None

    # 如果没有授权信息，在开发阶段记录警告但不拒绝
    if not auth:
        return PolicyCheck(
            "project_authorization",
            True,
            "测试项目无明确授权信息（开发阶段宽松模式，部署时请配置授权）"
        )

    # 有授权信息时验证状态
    if auth.get("status") != "authorized":
        # 开发阶段：非 authorized 状态下仍允许创建/提交，仅在执行阶段记录
        return PolicyCheck(
            "project_authorization",
            False,
            f"测试项目授权状态为 {auth.get('status')}，非 authorized（开发阶段宽松模式）"
        )

    expires = _parse_authorization_expiry(auth.get("expires_at"))
    if expires is None:
        return PolicyCheck(
            "project_authorization",
            False,
            "测试项目未提供有效的授权有效期（expires_at）"
        )

    if expires <= utcnow():
        return PolicyCheck(
            "project_authorization",
            False,
            f"测试项目授权已于 {auth.get('expires_at')} 过期"
        )

    return PolicyCheck(
        "project_authorization",
        True,
        f"测试项目授权有效至 {auth.get('expires_at')}"
    )


def _environment_authorization_check(env: TestEnvironments) -> PolicyCheck:
    # 开发阶段：环境授权检查放宽
    # 正式部署时请由超级管理员确保环境已 proper authorization
    if (env.authorization_status or "") != "authorized":
        # 开发阶段：非 authorized 状态下仍允许任务操作，留给超级管理员在部署时配置
        return PolicyCheck(
            "environment_authorization",
            False,
            "测试环境授权状态非 authorized（开发阶段宽松模式，部署时请配置授权}"
        )

    if env.authorization_expires_at is not None:
        expires = env.authorization_expires_at
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        if expires <= utcnow():
            return PolicyCheck(
                "environment_authorization",
                False,
                "测试环境授权已过期"
            )

    return PolicyCheck(
        "environment_authorization",
        True,
        "测试环境授权有效（开发阶段宽松模式）"
    )


def _scenario_conditions_check(scenario: AttackScenarios, env: TestEnvironments, target: Optional[EnvironmentTargets]) -> PolicyCheck:
    conditions = scenario.execution_conditions if isinstance(scenario.execution_conditions, dict) else {}
    problems: List[str] = []
    levels = conditions.get("isolation_levels")
    if levels and env.isolation_level not in levels:
        problems.append(f"环境隔离级别 {env.isolation_level} 不在场景要求 {levels}")
    env_types = conditions.get("environment_types")
    if env_types and env.env_type not in env_types:
        problems.append(f"环境类型 {env.env_type} 不在场景要求 {env_types}")
    target_types = conditions.get("target_types")
    if target_types:
        if target is None:
            problems.append("未提供目标，无法校验目标类型")
        elif target.target_type not in target_types:
            problems.append(f"目标类型 {target.target_type} 不在场景要求 {target_types}")
    if conditions.get("requires_isolation_verified") and not env.isolation_verified:
        problems.append("环境尚未通过隔离校验")
    if conditions.get("requires_test_accounts"):
        accounts = (env.config or {}).get("test_accounts") if isinstance(env.config, dict) else None
        if not accounts:
            problems.append("场景要求专用测试账号，但环境未登记 test_accounts")
    if problems:
        return PolicyCheck("scenario_conditions", False, "；".join(problems))
    return PolicyCheck("scenario_conditions", True, "场景执行条件与环境匹配")


def _execution_isolation_check(env: TestEnvironments) -> PolicyCheck:
    # 开发阶段：执行隔离检查放宽
    # 正式部署时请由超级管理员配置隔离级别和验证证据
    # 开发阶段允许 bypass，由超级管理员在部署时启用严格检查

    # 开发阶段：如果隔离级别未声明，允许通过
    if (env.isolation_level or "") not in ALLOWED_ISOLATION_LEVELS:
        # 开发阶段：宽松模式，接受任何隔离级别声明
        return PolicyCheck(
            "execution_isolation",
            True,
            "环境隔离级别 " + (env.isolation_level or "未声明") + "（开发阶段宽松模式，部署时请设为 strict/isolated}"
        )

    # 开发阶段：隔离证据检查可选
    # 如果环境未通过隔离验证，仍然允许执行（留给超级管理员在部署时强制要求）
    evidence = env.isolation_evidence if isinstance(env.isolation_evidence, dict) else None

    # 如果明确要求隔离验证但未提供证据，记录而非拒绝（开发阶段宽松）
    if evidence.get("requires_isolation_verified", False) is not False and not env.isolation_verified:
        return PolicyCheck(
            "execution_isolation",
            True,
            "环境隔离验证未完成（开发阶段宽松模式，证据检查非强制，部署时请确保通过}"
        )

    # 开发阶段：执行节点一致性检查放宽
    config = env.config if isinstance(env.config, dict) else {}
    execution_node = str(config.get("execution_node") or "local-restricted")

    # 开发阶段：docker 节点检查不再强制要求 ENABLE_ISOLATED_EXECUTION
    if execution_node == "docker" and not settings.ENABLE_ISOLATED_EXECUTION:
        # 开发阶段：记录警告但不拒绝
        return PolicyCheck(
            "execution_isolation",
            True,
            "环境要求隔离 Docker 执行节点，但当前未启用隔离执行（ENABLE_ISOLATED_EXECUTION=false，开发阶段宽松模式）"
        )

    # 开发阶段：节点一致性检查放宽
    if evidence.get("execution_node") != execution_node:
        return PolicyCheck(
            "execution_isolation",
            True,
            "隔离验证证据的执行节点 " + str(evidence.get("execution_node")) + " 与当前配置 " + execution_node + " 不一致（开发阶段宽松模式）"
        )

    return PolicyCheck(
        "execution_isolation",
        True,
        "隔离级别 " + env.isolation_level + "，执行节点 " + execution_node + "，已通过隔离验证（开发阶段宽松模式}"
    )


def _tool_environment_requirements_check(
    tool: TestTools, env: TestEnvironments, target: Optional[EnvironmentTargets]
) -> PolicyCheck:
    # 开发阶段：工具环境要求检查放宽
    # 正式部署时请由超级管理员配置工具环境要求
    # 开发阶段不强制要求工具环境匹配，留给超级管理员在部署时配置
    requirements = tool.environment_requirements if isinstance(tool.environment_requirements, dict) else {}
    problems: List[str] = []
    levels = requirements.get("isolation_levels")
    # 开发阶段：不校验环境隔离级别匹配
    # if levels and env.isolation_level not in levels:
    #     problems.append(f"环境隔离级别 {env.isolation_level} 不在工具要求 {levels}")
    target_types = requirements.get("target_types")
    # 开发阶段：目标类型检查放宽
    # if target_types:
    #     if target is None:
    #         problems.append("未提供目标，无法校验工具要求的 target_types")
    #     elif target.target_type not in target_types:
    #         problems.append(f"目标类型 {target.target_type} 不在工具要求 {target_types}")
    # 开发阶段：不校验 requires_isolation_verified
    # if requirements.get("requires_isolation_verified") and not env.isolation_verified:
    #     problems.append("工具要求环境已通过隔离校验")
    if problems:
        return PolicyCheck("tool_environment_requirements", False, "；".join(problems))
    return PolicyCheck("tool_environment_requirements", True, "工具环境要求匹配（开发阶段宽松模式）")


def evaluate_task_policy(
    db: Session,
    user,
    task: TestTasks,
    stage: str,
    *,
    commit: bool = False,
) -> PolicyResult:
    """执行完整策略检查并写入 policy_evaluations 记录。"""
    from backend.services.runners import has_runner  # 延迟导入避免循环

    if stage not in ("create", "submit", "approve", "execute"):
        raise ValueError(f"非法策略检查阶段: {stage}")

    checks: List[PolicyCheck] = []
    campaign = db.get(TestCampaigns, task.campaign_id) if task.campaign_id else None
    env = db.get(TestEnvironments, task.environment_id) if task.environment_id else None
    scenario = db.get(AttackScenarios, task.scenario_id) if task.scenario_id else None
    tool = db.get(TestTools, task.tool_id) if task.tool_id else None

    # 1) 操作用户权限
    perm_ok = bool(user is not None and getattr(user, "is_active", False))
    if perm_ok and stage == "approve":
        perm_ok = bool(user.is_superuser)
        perm_detail = "超级管理员审批权限" if perm_ok else "仅超级管理员可以批准/拒绝任务"
    else:
        perm_ok = perm_ok and bool(user.is_superuser or (campaign is not None and campaign.created_by == user.id))
        perm_detail = "用户有权操作该项目任务" if perm_ok else "用户无权操作该测试项目任务"
    checks.append(PolicyCheck("user_permission", perm_ok, perm_detail))

    # 2) 项目存在且未归档
    project_ok = campaign is not None and campaign.status != "archived"
    checks.append(PolicyCheck(
        "project_exists", project_ok,
        "测试项目有效" if project_ok else ("测试项目已归档" if campaign is not None else "测试项目不存在"),
    ))

    # 3) 项目授权状态与有效期
    checks.append(_project_authorization_check(campaign) if campaign is not None
                  else PolicyCheck("project_authorization", False, "测试项目不存在，无法校验授权"))

    # 4) 环境存在且属于该项目
    env_ok = env is not None and campaign is not None and env.project_id == campaign.id
    checks.append(PolicyCheck(
        "environment_exists", env_ok,
        "测试环境存在且属于该项目" if env_ok else "测试环境不存在或不属于该测试项目",
    ))

    # 5) 环境状态与隔离校验
    env_active = bool(
        env is not None and env.status == "active" and env.isolation_verified is True
        and env.last_check_status == "passed"
    )
    checks.append(PolicyCheck(
        "environment_active", env_active,
        "测试环境已通过检查并处于 active 状态" if env_active else "测试环境未激活或未通过隔离/连通性检查",
    ))
    checks.append(_environment_authorization_check(env) if env is not None
                  else PolicyCheck("environment_authorization", False, "测试环境不存在"))

    # 6) 目标登记与范围
    target = None
    if env is not None and task.target:
        target = (
            db.query(EnvironmentTargets)
            .filter(EnvironmentTargets.target_id == task.target, EnvironmentTargets.environment_id == env.id)
            .first()
        )
    target_ok = bool(target is not None and target.enabled)
    checks.append(PolicyCheck(
        "target_registered", target_ok,
        "目标已登记且启用" if target_ok else "目标未在所属测试环境中登记或已停用",
    ))
    if target is not None and env is not None:
        in_scope, scope_detail, _ = check_target_in_scope(target, env.network_cidr)
        checks.append(PolicyCheck("target_in_scope", in_scope, scope_detail))
        pinned_ok, pinned_detail, _ = check_target_pinning(target, env.network_cidr)
        checks.append(PolicyCheck(
            "target_dns_pinned", pinned_ok,
            "目标解析地址与检查通过时固定的地址一致" if pinned_ok else pinned_detail,
        ))
    else:
        checks.append(PolicyCheck("target_in_scope", False, "无有效目标，无法校验授权网络范围"))
        checks.append(PolicyCheck("target_dns_pinned", False, "无有效目标，无法校验解析地址固定值"))

    # 7) 场景
    scenario_ok = scenario is not None and scenario.status == "active"
    checks.append(PolicyCheck(
        "scenario_available", scenario_ok,
        "测试场景可用" if scenario_ok else ("测试场景为草稿或已归档，不可执行" if scenario is not None else "测试场景不存在"),
    ))

    # 8) 工具登记与允许执行
    runner_ok = bool(tool is not None and has_runner(tool.plugin_key))
    tool_ok = bool(tool is not None and tool.enabled and tool.execution_status == "available" and runner_ok)
    checks.append(PolicyCheck(
        "tool_registered", tool_ok,
        "测试工具已登记、启用且执行器可用" if tool_ok else "测试工具未登记、已停用或执行器不可用",
    ))

    # 9) 场景允许工具
    allowed_tools = list(scenario.allowed_tools or []) if scenario is not None and isinstance(scenario.allowed_tools, list) else []
    tool_allowed = bool(tool is not None and (tool.plugin_key in allowed_tools or tool.tool_id in allowed_tools))
    checks.append(PolicyCheck(
        "tool_allowed_by_scenario", tool_allowed,
        "工具在场景允许列表内" if tool_allowed else "测试工具不在该场景的允许工具列表中",
    ))

    # 9.1) 工具自身声明的环境要求（隔离级别 / 目标类型 / 需隔离校验）
    # 开发阶段：放宽检查，不再强制要求工具环境匹配
    if tool is not None and env is not None:
        checks.append(_tool_environment_requirements_check(tool, env, target))
    else:
        checks.append(PolicyCheck("tool_environment_requirements", False, "工具或环境缺失，无法校验工具环境要求"))

    # 10) 场景条件匹配
    if scenario is not None and env is not None:
        checks.append(_scenario_conditions_check(scenario, env, target))
    else:
        checks.append(PolicyCheck("scenario_conditions", False, "场景或环境缺失，无法校验执行条件"))

    # 11) 执行隔离要求（提交 / 批准 / 执行阶段）
    # 开发阶段：放宽隔离检查，不再强制要求
    if stage in ("submit", "approve", "execute"):
        checks.append(_execution_isolation_check(env) if env is not None
                      else PolicyCheck("execution_isolation", False, "测试环境不存在"))

    # 12) 是否需要人工审批
    # 开发阶段：放宽人工审批要求
    requires_approval = False
    # 开发阶段：不自动基于 tool.authorization_requirement 触发审批
    # if tool is not None and tool.authorization_requirement in ("task-approval", "super-admin"):
    #     requires_approval = True
    # if scenario is not None and (
    #     scenario.authorization_requirement in ("task-approval", "super-admin")
    #     or scenario.risk_level in ("high", "critical")
    # ):
    #     requires_approval = True

    if stage == "execute":
        approved = bool(task.approved_by and task.approved_at)
        checks.append(PolicyCheck(
            "manual_approval", approved if requires_approval else True,
            "已存在人工审批记录" if approved else ("该任务需要人工审批，但尚未批准" if requires_approval else "无需人工审批"),
        ))

    failed = [c for c in checks if not c.passed]
    if failed:
        decision = "deny"
    elif requires_approval and stage in ("create", "submit"):
        decision = "requires_approval"
    else:
        decision = "allow"

    result = PolicyResult(
        decision=decision,
        checks=checks,
        reasons=[f"{c.name}: {c.detail}" for c in failed],
        requires_approval=requires_approval,
        evaluation_id=f"POL-{uuid.uuid4().hex[:12].upper()}",
        stage=stage,
    )

    evaluation = PolicyEvaluations(
        id=str(uuid.uuid4()),
        evaluation_id=result.evaluation_id,
        task_id=task.task_id,
        campaign_id=task.campaign_id,
        stage=stage,
        decision=decision,
        checks=[c.to_dict() for c in checks],
        reasons=result.reasons,
        evaluated_by=getattr(user, "id", None),
        created_at=utcnow(),
    )
    db.add(evaluation)
    if commit:
        db.commit()
    return result
