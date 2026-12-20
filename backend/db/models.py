"""AI Red Team - ORM 模型

映射到现有 SQLite 表 + Phase 2 新增表。
主键统一为 TEXT (UUID 字符串)，与数据库现有结构一致。
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, String, Text, Boolean, Integer, DateTime, JSON, ForeignKey, func
from sqlalchemy.orm import relationship

from backend.db.base import Base


def _utcnow():
    return datetime.now(timezone.utc)


def _new_uuid():
    return str(uuid.uuid4())


# --- 用户 / 权限 ---

class Users(Base):
    """用户表"""
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=_new_uuid)
    username = Column(String, unique=True, nullable=False, index=True)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    is_superuser = Column(Boolean, default=False, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    date_joined = Column(DateTime, default=_utcnow, nullable=False)
    last_login = Column(DateTime, nullable=True)

    roles = relationship("UserRoles", back_populates="user", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<User {self.username}>"


class Roles(Base):
    """角色表"""
    __tablename__ = "roles"

    id = Column(String, primary_key=True, default=_new_uuid)
    name = Column(String, unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)
    is_system_role = Column(Boolean, default=False, nullable=False)

    user_roles = relationship("UserRoles", back_populates="role", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Role {self.name}>"


class Permissions(Base):
    """权限表"""
    __tablename__ = "permissions"

    id = Column(String, primary_key=True, default=_new_uuid)
    name = Column(String, unique=True, nullable=False, index=True)
    codename = Column(String, unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)

    def __repr__(self):
        return f"<Permission {self.codename}>"


class UserRoles(Base):
    """用户-角色关联表"""
    __tablename__ = "user_roles"

    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    role_id = Column(String, ForeignKey("roles.id", ondelete="CASCADE"), primary_key=True)
    assigned_at = Column(DateTime, default=_utcnow, nullable=False)

    user = relationship("Users", back_populates="roles")
    role = relationship("Roles", back_populates="user_roles")


# --- 项目 / 任务 / 环境 ---

class TestCampaigns(Base):
    """测试项目（campaign）表 —— 对应现有 test_campaigns 表"""
    __tablename__ = "test_campaigns"

    id = Column(String, primary_key=True, default=_new_uuid)
    campaign_id = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    scope = Column(JSON, nullable=True)
    status = Column(String(20), default="planned", nullable=False)
    start_date = Column(DateTime, nullable=True)
    end_date = Column(DateTime, nullable=True)
    created_by = Column(String, nullable=True)
    created_at = Column(DateTime, default=_utcnow, nullable=False)

    def __repr__(self):
        return f"<TestCampaign {self.campaign_id}>"


class TestTasks(Base):
    """测试任务表 —— 对应现有 test_tasks 表"""
    __tablename__ = "test_tasks"

    id = Column(String, primary_key=True, default=_new_uuid)
    task_id = Column(String(50), unique=True, nullable=False, index=True)
    campaign_id = Column(String, ForeignKey("test_campaigns.id", ondelete="CASCADE"), nullable=True)
    name = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    platform = Column(String(20), nullable=True)
    scope = Column(JSON, nullable=True)
    technique = Column(String(100), nullable=True)
    status = Column(String(20), default="PLANNED", nullable=False)
    ai_agent_id = Column(String, nullable=True)
    approved_at = Column(DateTime, nullable=True)
    approved_by = Column(String, nullable=True)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    evidence_requirements = Column(JSON, nullable=True, default=dict)
    priority = Column(Integer, default=5)
    created_at = Column(DateTime, default=_utcnow, nullable=False)

    # --- Phase 2 攻方能力新增字段（由 Alembic 迁移 0002 添加） ---
    environment_id = Column(String, nullable=True)
    scenario_id = Column(String, nullable=True)
    tool_id = Column(String, nullable=True)
    target = Column(String(255), nullable=True)
    created_by = Column(String, nullable=True)
    updated_at = Column(DateTime, nullable=True)
    submitted_at = Column(DateTime, nullable=True)
    paused_at = Column(DateTime, nullable=True)
    reject_reason = Column(Text, nullable=True)
    policy_decision = Column(String(20), nullable=True)

    def __repr__(self):
        return f"<TestTask {self.task_id}>"


class TestEnvironments(Base):
    """测试环境表 —— Phase 2 新增表"""
    __tablename__ = "test_environments"

    id = Column(String, primary_key=True, default=_new_uuid)
    environment_id = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String, nullable=False)
    env_type = Column(String(30), nullable=False)  # local / container / node / isolated_network
    isolation_level = Column(String(30), nullable=True)
    project_id = Column(String, ForeignKey("test_campaigns.id", ondelete="SET NULL"), nullable=True)
    status = Column(String(20), default="inactive", nullable=False)
    config = Column(JSON, nullable=True)
    network_cidr = Column(String(64), nullable=True)
    description = Column(Text, nullable=True)
    created_by = Column(String, nullable=True)
    created_at = Column(DateTime, default=_utcnow, nullable=False)
    updated_at = Column(DateTime, nullable=True)

    # --- Phase 2 攻方能力新增字段（由 Alembic 迁移 0002 添加） ---
    authorization_status = Column(String(20), default="pending", nullable=True)
    authorized_by = Column(String, nullable=True)
    authorization_reference = Column(String(100), nullable=True)
    authorization_expires_at = Column(DateTime, nullable=True)
    isolation_verified = Column(Boolean, default=False, nullable=True)
    last_check_status = Column(String(20), nullable=True)
    last_check_at = Column(DateTime, nullable=True)
    # --- 隔离验证证据（Alembic 迁移 0006）：没有真实证据不得标记 isolation_verified ---
    isolation_evidence = Column(JSON, nullable=True)
    isolation_verified_at = Column(DateTime, nullable=True)

    def __repr__(self):
        return f"<TestEnvironment {self.environment_id}>"




# --- Phase 2 攻方能力新增表 ---

class EnvironmentTargets(Base):
    """测试环境登记的测试目标"""
    __tablename__ = "environment_targets"

    id = Column(String, primary_key=True, default=_new_uuid)
    target_id = Column(String(50), unique=True, nullable=False, index=True)
    environment_id = Column(String, ForeignKey("test_environments.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String, nullable=False)
    target_type = Column(String(30), nullable=False)  # web_service / auth_service / receiver_endpoint
    address = Column(String(255), nullable=False)  # host 或完整 URL
    port = Column(Integer, nullable=True)
    path = Column(String(255), nullable=True)
    protocol = Column(String(10), default="http", nullable=True)
    enabled = Column(Boolean, default=True, nullable=False)
    notes = Column(Text, nullable=True)
    created_by = Column(String, nullable=True)
    created_at = Column(DateTime, default=_utcnow, nullable=False)
    # --- 检查通过时解析并固定的目标 IP（Alembic 迁移 0006）：执行前用于检测地址漂移 ---
    verified_ips = Column(JSON, nullable=True)
    verified_at = Column(DateTime, nullable=True)


class EnvironmentChecks(Base):
    """环境隔离 / 连通性检查记录"""
    __tablename__ = "environment_checks"

    id = Column(String, primary_key=True, default=_new_uuid)
    check_id = Column(String(50), unique=True, nullable=False, index=True)
    environment_id = Column(String, ForeignKey("test_environments.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(20), nullable=False)  # passed / failed
    checks = Column(JSON, nullable=True)  # 各项检查结果
    results = Column(JSON, nullable=True)  # 各目标连通性结果
    checked_by = Column(String, nullable=True)
    checked_at = Column(DateTime, default=_utcnow, nullable=False)


class AttackScenarios(Base):
    """攻击模拟场景库"""
    __tablename__ = "attack_scenarios"

    id = Column(String, primary_key=True, default=_new_uuid)
    scenario_id = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String, nullable=False)
    category = Column(String(50), nullable=False, index=True)
    version = Column(String(20), default="1.0", nullable=False)
    description = Column(Text, nullable=True)
    execution_conditions = Column(JSON, nullable=True)
    allowed_tools = Column(JSON, nullable=True)
    authorization_requirement = Column(String(30), default="task-approval", nullable=False)
    expected_result = Column(Text, nullable=True)
    evidence_requirements = Column(JSON, nullable=True)
    risk_level = Column(String(20), default="low", nullable=False)
    status = Column(String(20), default="active", nullable=False)
    created_by = Column(String, nullable=True)
    created_at = Column(DateTime, default=_utcnow, nullable=False)
    updated_at = Column(DateTime, nullable=True)


class TestTools(Base):
    """已登记的安全测试工具（插件）"""
    __tablename__ = "test_tools"

    id = Column(String, primary_key=True, default=_new_uuid)
    tool_id = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String, nullable=False)
    category = Column(String(50), nullable=True)
    purpose = Column(Text, nullable=True)
    version = Column(String(20), nullable=False)
    plugin_key = Column(String(50), unique=True, nullable=False, index=True)
    runtime = Column(String(50), nullable=True)
    environment_requirements = Column(JSON, nullable=True)
    authorization_requirement = Column(String(30), default="task-approval", nullable=False)
    resource_limits = Column(JSON, nullable=True)
    timeout_seconds = Column(Integer, default=10)
    execution_status = Column(String(20), default="available", nullable=False)
    enabled = Column(Boolean, default=True, nullable=False)
    risk_level = Column(String(20), default="low", nullable=False)
    created_at = Column(DateTime, default=_utcnow, nullable=False)
    updated_at = Column(DateTime, nullable=True)


class PolicyEvaluations(Base):
    """Policy Engine 策略检查记录"""
    __tablename__ = "policy_evaluations"

    id = Column(String, primary_key=True, default=_new_uuid)
    evaluation_id = Column(String(50), unique=True, nullable=False, index=True)
    task_id = Column(String, nullable=True, index=True)
    campaign_id = Column(String, nullable=True)
    stage = Column(String(20), nullable=False)  # create / submit / approve / execute
    decision = Column(String(20), nullable=False)  # allow / deny / requires_approval
    checks = Column(JSON, nullable=True)
    reasons = Column(JSON, nullable=True)
    evaluated_by = Column(String, nullable=True)
    created_at = Column(DateTime, default=_utcnow, nullable=False)


class TaskApprovals(Base):
    """任务审批记录"""
    __tablename__ = "task_approvals"

    id = Column(String, primary_key=True, default=_new_uuid)
    approval_id = Column(String(50), unique=True, nullable=False, index=True)
    task_id = Column(String, ForeignKey("test_tasks.id", ondelete="CASCADE"), nullable=False, index=True)
    action = Column(String(20), nullable=False)  # submitted / approved / rejected
    actor_id = Column(String, nullable=False)
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime, default=_utcnow, nullable=False)


class TaskEvents(Base):
    """统一测试事件记录（计划 / 审批 / 尝试 / 实际执行 / 检测 / 拦截 / 失败）"""
    __tablename__ = "task_events"

    id = Column(String, primary_key=True, default=_new_uuid)
    event_id = Column(String(50), unique=True, nullable=False, index=True)
    task_id = Column(String, nullable=True, index=True)
    campaign_id = Column(String, nullable=True, index=True)
    event_category = Column(String(50), nullable=True)
    event_type = Column(String(50), nullable=True)
    source = Column(String(50), nullable=True)
    action = Column(String(100), nullable=True)
    status = Column(String(20), nullable=True)
    message = Column(Text, nullable=True)
    payload = Column(JSON, nullable=True)
    evidence_ids = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=_utcnow, nullable=False)


class TaskExecutions(Base):
    """任务实际执行历史"""
    __tablename__ = "task_executions"

    id = Column(String, primary_key=True, default=_new_uuid)
    execution_id = Column(String(50), unique=True, nullable=False, index=True)
    task_id = Column(String, ForeignKey("test_tasks.id", ondelete="CASCADE"), nullable=False, index=True)
    runner_key = Column(String(50), nullable=False)
    status = Column(String(20), nullable=False)  # executed / failed / blocked
    attempt_number = Column(Integer, default=1, nullable=False)
    started_at = Column(DateTime, nullable=True)
    finished_at = Column(DateTime, nullable=True)
    output_summary = Column(Text, nullable=True)
    output = Column(JSON, nullable=True)
    error = Column(Text, nullable=True)
    created_at = Column(DateTime, default=_utcnow, nullable=False)


class EvidenceRecords(Base):
    """原始证据记录 —— 映射现有 evidence_records 表（原始文件独立保存，禁止业务覆盖）"""
    __tablename__ = "evidence_records"

    id = Column(String, primary_key=True, default=_new_uuid)
    evidence_id = Column(String(50), unique=True, nullable=False, index=True)
    task_id = Column(String, ForeignKey("test_tasks.id", ondelete="CASCADE"), nullable=True)
    event_id = Column(String(50), nullable=False)
    marker_id = Column(String(50), nullable=True)
    file_hash = Column(String(64), nullable=False)
    file_size = Column(Integer, nullable=True)
    data_type = Column(String(50), nullable=False)
    access_status = Column(String(20), default="none")
    transfer_status = Column(String(20), default="none")
    received_at = Column(DateTime, nullable=True)
    original_hash_at_capture = Column(String(64), nullable=False)
    hash_verification_status = Column(String(20), default="pending")
    source_platform = Column(String(20), nullable=False)
    source_device_id = Column(String, nullable=False)
    captured_at = Column(DateTime, default=_utcnow)
    captured_by = Column(String(50), nullable=False)
    storage_location = Column(String(100), nullable=False)
    storage_path = Column(String(255), nullable=False)
    # --- 关联具体一次执行（Alembic 迁移 0006）：task_executions.execution_id ---
    execution_id = Column(String(50), nullable=True, index=True)