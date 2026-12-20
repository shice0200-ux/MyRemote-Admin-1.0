"""AI Red Team - 测试项目管理 API 路由 (S3)"""

import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from backend.core.security import get_current_user, get_current_active_superuser
from backend.db.base import get_db
from backend.db.models import Users, TestCampaigns, TestTasks

router = APIRouter(prefix="/projects", tags=["projects"])

# 统一状态枚举（与 PROJECT_ARCHITECTURE 第九章一致）
PROJECT_STATUSES = {
    "planned", "approved", "attempted", "executed",
    "detected", "blocked", "received", "failed", "unknown",
    "paused", "completed", "archived",
}


# --- Pydantic 模型 ---

class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    campaign_id: str = Field(..., min_length=1, max_length=50)
    description: Optional[str] = Field(None, max_length=1000)
    scope: Optional[Dict[str, Any]] = None
    start_date: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    end_date: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    scope: Optional[Dict[str, Any]] = None
    status: Optional[str] = None
    start_date: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    end_date: Optional[str] = Field(None, pattern=r"^\d{4}-\d{2}-\d{2}$")


# --- 辅助函数 ---

def _parse_date(value: Optional[str]) -> Optional[datetime]:
    if not value:
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d")
    except ValueError:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="日期格式必须为 YYYY-MM-DD")


def _fmt_date(value) -> Optional[str]:
    if not value:
        return None
    if isinstance(value, str):
        return value[:10]
    return value.strftime("%Y-%m-%d")


def _project_to_dict(p: TestCampaigns) -> dict:
    return {
        "id": p.id,
        "campaign_id": p.campaign_id,
        "name": p.name,
        "description": p.description,
        "scope": p.scope,
        "status": p.status,
        "start_date": _fmt_date(p.start_date),
        "end_date": _fmt_date(p.end_date),
        "created_by": p.created_by,
        "created_at": p.created_at,
    }


# --- 端点 ---

@router.post("", status_code=status.HTTP_201_CREATED)
async def create_project(
    project: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: Users = Depends(get_current_active_superuser),
):
    """创建测试项目（仅超级管理员）"""
    existing = db.scalar(
        select(TestCampaigns).where(TestCampaigns.campaign_id == project.campaign_id)
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="项目编号已存在")

    db_project = TestCampaigns(
        id=str(uuid.uuid4()),
        campaign_id=project.campaign_id,
        name=project.name,
        description=project.description,
        scope=project.scope,
        status="planned",
        start_date=_parse_date(project.start_date),
        end_date=_parse_date(project.end_date),
        created_by=current_user.id,
        created_at=datetime.now(timezone.utc),
    )
    db.add(db_project)
    db.commit()
    db.refresh(db_project)
    return _project_to_dict(db_project)


@router.get("")
async def list_projects(
    db: Session = Depends(get_db),
    current_user: Users = Depends(get_current_user),
    status_filter: Optional[str] = None,
):
    """查询项目列表（超级管理员看全部，普通用户看自己创建的）"""
    query = select(TestCampaigns)
    if not current_user.is_superuser:
        query = query.where(TestCampaigns.created_by == current_user.id)
    if status_filter:
        query = query.where(TestCampaigns.status == status_filter)
    result = db.execute(query.order_by(TestCampaigns.created_at.desc()))
    return [_project_to_dict(p) for p in result.scalars().all()]


@router.get("/{project_id}")
async def get_project(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: Users = Depends(get_current_user),
):
    """获取单个项目详情"""
    project = db.scalar(select(TestCampaigns).where(TestCampaigns.id == project_id))
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="项目不存在")
    if not current_user.is_superuser and project.created_by != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权查看此项目")
    return _project_to_dict(project)


@router.put("/{project_id}")
async def update_project(
    project_id: str,
    project_update: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: Users = Depends(get_current_user),
):
    """编辑项目"""
    project = db.scalar(select(TestCampaigns).where(TestCampaigns.id == project_id))
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="项目不存在")
    if not current_user.is_superuser and project.created_by != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权修改此项目")

    if project_update.status is not None:
        if project_update.status not in PROJECT_STATUSES:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="非法的项目状态")
        project.status = project_update.status
    if project_update.name is not None:
        project.name = project_update.name
    if project_update.description is not None:
        project.description = project_update.description
    if project_update.scope is not None:
        project.scope = project_update.scope
    if project_update.start_date is not None:
        project.start_date = _parse_date(project_update.start_date)
    if project_update.end_date is not None:
        project.end_date = _parse_date(project_update.end_date)

    db.add(project)
    db.commit()
    db.refresh(project)
    return _project_to_dict(project)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: Users = Depends(get_current_active_superuser),
):
    """删除项目（仅超级管理员）；若有关联任务则转为归档"""
    project = db.scalar(select(TestCampaigns).where(TestCampaigns.id == project_id))
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="项目不存在")

    task_count = db.scalar(
        select(func.count()).select_from(TestTasks).where(TestTasks.campaign_id == project.id)
    )
    if task_count and task_count > 0:
        project.status = "archived"
        project.description = (project.description or "") + " (archived: has linked tasks)"
        db.add(project)
        db.commit()
        return

    db.delete(project)
    db.commit()
