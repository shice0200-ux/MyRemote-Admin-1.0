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
    status = Column(String(20), default="pending", nullable=False)
    ai_agent_id = Column(String, nullable=True)
    approved_at = Column(DateTime, nullable=True)
    approved_by = Column(String, nullable=True)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    evidence_requirements = Column(JSON, nullable=True, default=dict)
    priority = Column(Integer, default=5)
    created_at = Column(DateTime, default=_utcnow, nullable=False)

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

    def __repr__(self):
        return f"<TestEnvironment {self.environment_id}>"
