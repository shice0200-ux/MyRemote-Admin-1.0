"""AI Red Team - 数据库会话与建表管理"""

from sqlalchemy import inspect

from backend.db.base import Base, engine
# 导入所有模型，确保它们注册到 Base.metadata
from backend.db import models  # noqa: F401


def create_tables():
    """仅创建数据库里尚不存在的表，不修改/覆盖已有表"""
    inspector = inspect(engine)
    existing_tables = set(inspector.get_table_names())

    new_tables = [t for t in Base.metadata.tables.keys() if t not in existing_tables]
    if new_tables:
        Base.metadata.create_all(
            bind=engine,
            tables=[Base.metadata.tables[t] for t in new_tables],
        )
    return new_tables


def drop_and_create_tables():
    """删除所有表并重建 —— 仅用于隔离测试环境，禁止对现有开发库调用"""
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
