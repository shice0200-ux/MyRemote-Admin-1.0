"""AI Red Team - 测试数据工厂（仅用于 pytest）"""

import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional

from sqlalchemy.orm import Session

from backend.core.security import create_access_token
from backend.db.models import (
    AttackScenarios,
    EnvironmentTargets,
    TestCampaigns,
    TestEnvironments,
    TestTasks,
    TestTools,
)


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def auth_headers(user) -> Dict[str, str]:
    """生成测试用 JWT 认证头"""
    return {"Authorization": f"Bearer {create_access_token(subject=user.id)}"}


def make_project(
    db: Session,
    owner,
    *,
    authorized: bool = True,
    expires_at: str = "2099-12-31",
    status: str = "planned",
) -> TestCampaigns:
    code = f"PRJ-{uuid.uuid4().hex[:8].upper()}"
    scope: Dict[str, Any] = {"targets": ["127.0.0.1"]}
    if authorized:
        scope["authorization"] = {
            "status": "authorized",
            "authorized_by": owner.username,
            "reference": f"AUTH-{code}",
            "expires_at": expires_at,
        }
    project = TestCampaigns(
        id=str(uuid.uuid4()),
        campaign_id=code,
        name=f"测试项目 {code}",
        description="pytest fixture project",
        scope=scope,
        status=status,
        created_by=owner.id,
        created_at=utcnow(),
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


def make_environment(
    db: Session,
    project: TestCampaigns,
    owner,
    *,
    network_cidr: str = "127.0.0.0/8",
    isolation_level: str = "strict",
    env_type: str = "container",
    verified: bool = True,
    authorization_status: str = "authorized",
    config: Optional[Dict[str, Any]] = None,
) -> TestEnvironments:
    now = utcnow()
    env = TestEnvironments(
        id=str(uuid.uuid4()),
        environment_id=f"ENV-{uuid.uuid4().hex[:8].upper()}",
        name="pytest 隔离环境",
        env_type=env_type,
        isolation_level=isolation_level,
        project_id=project.id,
        status="active" if verified else "pending_check",
        config=config or {"execution_node": "local-restricted"},
        network_cidr=network_cidr,
        description="pytest fixture environment",
        created_by=owner.id,
        created_at=now,
        updated_at=now,
        authorization_status=authorization_status,
        authorized_by=owner.username,
        authorization_reference=f"AUTH-{uuid.uuid4().hex[:8].upper()}",
        authorization_expires_at=now + timedelta(days=30),
        isolation_verified=verified,
        last_check_status="passed" if verified else None,
        last_check_at=now if verified else None,
    )
    db.add(env)
    db.commit()
    db.refresh(env)
    return env


def make_target(
    db: Session,
    env: TestEnvironments,
    owner,
    *,
    target_type: str = "web_service",
    address: str = "127.0.0.1",
    port: Optional[int] = 8000,
    path: Optional[str] = None,
    protocol: str = "http",
    enabled: bool = True,
) -> EnvironmentTargets:
    target = EnvironmentTargets(
        id=str(uuid.uuid4()),
        target_id=f"TGT-{uuid.uuid4().hex[:8].upper()}",
        environment_id=env.id,
        name="pytest 测试目标",
        target_type=target_type,
        address=address,
        port=port,
        path=path,
        protocol=protocol,
        enabled=enabled,
        notes="pytest fixture target",
        created_by=owner.id,
        created_at=utcnow(),
    )
    db.add(target)
    db.commit()
    db.refresh(target)
    return target


def get_scenario(db: Session, scenario_id: str) -> AttackScenarios:
    scenario = db.query(AttackScenarios).filter(AttackScenarios.scenario_id == scenario_id).first()
    assert scenario is not None, f"种子场景缺失: {scenario_id}"
    return scenario


def get_tool(db: Session, plugin_key: str) -> TestTools:
    tool = db.query(TestTools).filter(TestTools.plugin_key == plugin_key).first()
    assert tool is not None, f"种子工具缺失: {plugin_key}"
    return tool


def make_task(
    db: Session,
    project: TestCampaigns,
    env: TestEnvironments,
    scenario: AttackScenarios,
    tool: TestTools,
    target: EnvironmentTargets,
    owner,
    *,
    status: str = "PLANNED",
    approved: bool = False,
    name: str = "pytest 测试任务",
) -> TestTasks:
    now = utcnow()
    task = TestTasks(
        id=str(uuid.uuid4()),
        task_id=f"TASK-{uuid.uuid4().hex[:8].upper()}",
        campaign_id=project.id,
        name=name,
        description="pytest fixture task",
        platform="attack_simulation",
        scope={"target": target.target_id},
        status=status,
        environment_id=env.id,
        scenario_id=scenario.id,
        tool_id=tool.id,
        target=target.target_id,
        priority=5,
        evidence_requirements=scenario.evidence_requirements or {},
        created_by=owner.id,
        created_at=now,
        updated_at=now,
        approved_by=owner.id if approved else None,
        approved_at=now if approved else None,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task
