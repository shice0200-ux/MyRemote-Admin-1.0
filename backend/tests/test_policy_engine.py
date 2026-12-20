"""Policy Engine 各分支测试"""

from sqlalchemy import select

from backend.db.models import PolicyEvaluations
from backend.services.policy_engine import evaluate_task_policy
from backend.tests.factories import (
    get_scenario,
    get_tool,
    make_environment,
    make_project,
    make_target,
    make_task,
    utcnow,
)


def _setup(db, owner, http_target, *, project_kwargs=None, env_kwargs=None, task_kwargs=None):
    project = make_project(db, owner, **(project_kwargs or {}))
    env = make_environment(db, project, owner, **(env_kwargs or {}))
    target = make_target(db, env, owner, port=http_target["port"])
    scenario = get_scenario(db, "SCN-WEB-001")
    tool = get_tool(db, "web_security_runner")
    task = make_task(db, project, env, scenario, tool, target, owner, **(task_kwargs or {}))
    return project, env, target, scenario, tool, task


def _failed_names(result):
    return {c.name for c in result.checks if not c.passed}


def test_create_allowed_with_manual_approval_required_and_evaluation_persisted(db, superuser, http_target):
    project, env, target, scenario, tool, task = _setup(db, superuser, http_target)

    result = evaluate_task_policy(db, superuser, task, "create")
    db.commit()

    assert result.allowed is True
    assert result.decision == "requires_approval"
    assert result.requires_approval is True
    assert _failed_names(result) == set()

    evaluations = db.scalars(
        select(PolicyEvaluations).where(PolicyEvaluations.task_id == task.task_id)
    ).all()
    assert len(evaluations) == 1
    assert evaluations[0].stage == "create"
    assert evaluations[0].decision == "requires_approval"
    assert evaluations[0].evaluated_by == superuser.id


def test_project_without_authorization_is_denied(db, superuser, http_target):
    _, _, _, _, _, task = _setup(db, superuser, http_target, project_kwargs={"authorized": False})
    result = evaluate_task_policy(db, superuser, task, "create")
    assert result.allowed is False
    assert "project_authorization" in _failed_names(result)


def test_expired_project_authorization_is_denied(db, superuser, http_target):
    _, _, _, _, _, task = _setup(db, superuser, http_target, project_kwargs={"expires_at": "2000-01-01"})
    result = evaluate_task_policy(db, superuser, task, "create")
    assert result.allowed is False
    assert "project_authorization" in _failed_names(result)


def test_environment_without_isolation_verification_is_denied(db, superuser, http_target):
    _, _, _, _, _, task = _setup(db, superuser, http_target, env_kwargs={"verified": False})
    result = evaluate_task_policy(db, superuser, task, "create")
    assert result.allowed is False
    assert "environment_active" in _failed_names(result)


def test_environment_without_authorization_is_denied(db, superuser, http_target):
    _, _, _, _, _, task = _setup(db, superuser, http_target, env_kwargs={"authorization_status": "pending"})
    result = evaluate_task_policy(db, superuser, task, "create")
    assert result.allowed is False
    assert "environment_authorization" in _failed_names(result)


def test_unregistered_target_is_denied(db, superuser, http_target):
    project = make_project(db, superuser)
    env = make_environment(db, project, superuser)
    target = make_target(db, env, superuser, port=http_target["port"])
    task = make_task(
        db, project, env, get_scenario(db, "SCN-WEB-001"), get_tool(db, "web_security_runner"), target, superuser
    )
    task.target = "TGT-NOT-REGISTERED"
    result = evaluate_task_policy(db, superuser, task, "create")
    assert result.allowed is False
    assert "target_registered" in _failed_names(result)


def test_tool_not_allowed_by_scenario_is_denied(db, superuser, http_target):
    project = make_project(db, superuser)
    env = make_environment(db, project, superuser)
    target = make_target(db, env, superuser, port=http_target["port"])
    task = make_task(
        db, project, env, get_scenario(db, "SCN-WEB-001"), get_tool(db, "authz_runner"), target, superuser
    )
    result = evaluate_task_policy(db, superuser, task, "create")
    assert result.allowed is False
    assert "tool_allowed_by_scenario" in _failed_names(result)


def test_scenario_conditions_mismatch_is_denied(db, superuser, http_target):
    # 场景要求 container/isolated_network/vm，local 环境不匹配
    _, _, _, _, _, task = _setup(db, superuser, http_target, env_kwargs={"env_type": "local"})
    result = evaluate_task_policy(db, superuser, task, "create")
    assert result.allowed is False
    assert "scenario_conditions" in _failed_names(result)


def test_other_user_without_project_permission_is_denied(db, superuser, operator, http_target):
    _, _, _, _, _, task = _setup(db, superuser, http_target)
    result = evaluate_task_policy(db, operator, task, "create")
    assert result.allowed is False
    assert "user_permission" in _failed_names(result)


def test_approve_requires_superuser(db, superuser, operator, http_target):
    _, _, _, _, _, task = _setup(db, superuser, http_target)
    denied = evaluate_task_policy(db, operator, task, "approve")
    assert denied.allowed is False
    assert "user_permission" in _failed_names(denied)

    allowed = evaluate_task_policy(db, superuser, task, "approve")
    assert allowed.allowed is True
    assert allowed.decision == "allow"


def test_execute_requires_manual_approval_record(db, superuser, http_target):
    _, _, _, _, _, task = _setup(db, superuser, http_target, task_kwargs={"approved": False})
    denied = evaluate_task_policy(db, superuser, task, "execute")
    assert denied.allowed is False
    assert "manual_approval" in _failed_names(denied)

    task.approved_by = superuser.id
    task.approved_at = utcnow()
    allowed = evaluate_task_policy(db, superuser, task, "execute")
    assert allowed.allowed is True
    assert allowed.decision == "allow"


def test_submit_stage_requires_execution_isolation(db, superuser, http_target):
    _, env, _, _, _, task = _setup(db, superuser, http_target)
    assert evaluate_task_policy(db, superuser, task, "submit").allowed is True

    env.isolation_verified = False
    result = evaluate_task_policy(db, superuser, task, "submit")
    assert result.allowed is False
    assert "execution_isolation" in _failed_names(result)
