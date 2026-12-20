"""Alembic 迁移测试：全新库迁移到 head、种子数据、0005 状态归一与数据保留"""

import sqlite3
import uuid
from datetime import datetime, timezone

from alembic import command

from backend.db.migrate import build_alembic_config, current_revision, run_migrations

HEAD = "0005_normalize_task_statuses"

EXPECTED_TABLES = {
    "users", "roles", "permissions", "user_roles",
    "test_campaigns", "test_tasks", "test_environments", "environment_targets",
    "environment_checks", "attack_scenarios", "test_tools",
    "policy_evaluations", "task_approvals", "task_events", "task_executions",
    "evidence_records",
}


def test_fresh_database_migrates_to_head(tmp_path):
    db_path = tmp_path / "fresh.db"
    url = f"sqlite:///{db_path}"
    rev = run_migrations(url)
    assert rev == HEAD == current_revision(url)

    conn = sqlite3.connect(db_path)
    try:
        tables = {row[0] for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        assert EXPECTED_TABLES <= tables, f"缺少表: {EXPECTED_TABLES - tables}"

        plugin_keys = {row[0] for row in conn.execute("SELECT plugin_key FROM test_tools")}
        assert {"web_security_runner", "authz_runner", "data_integrity_runner"} <= plugin_keys

        scenario_count = conn.execute("SELECT COUNT(*) FROM attack_scenarios").fetchone()[0]
        assert scenario_count >= 8
    finally:
        conn.close()

    # 重复迁移幂等
    assert run_migrations(url) == HEAD


def test_legacy_status_values_normalized_and_data_preserved(tmp_path):
    db_path = tmp_path / "legacy.db"
    url = f"sqlite:///{db_path}"
    cfg = build_alembic_config(url)
    command.upgrade(cfg, "0004_seed_attack_scenarios")

    now = datetime.now(timezone.utc).isoformat()
    rows = [
        ("LEG-001", "pending", "PLANNED"),
        ("LEG-002", "in_progress", "ATTEMPTED"),
        ("LEG-003", "completed", "EXECUTED"),
        ("LEG-004", "error", "FAILED"),
        ("LEG-005", "running", "ATTEMPTED"),
        ("LEG-006", "APPROVED", "APPROVED"),
        ("LEG-007", "canceled", "CANCELLED"),
    ]
    conn = sqlite3.connect(db_path)
    try:
        for task_code, legacy_status, _ in rows:
            conn.execute(
                "INSERT INTO test_tasks (id, task_id, name, description, status, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                (str(uuid.uuid4()), task_code, f"legacy {task_code}", "历史任务", legacy_status, now),
            )
        conn.commit()
    finally:
        conn.close()

    rev = run_migrations(url)
    assert rev == HEAD

    conn = sqlite3.connect(db_path)
    try:
        got = dict(conn.execute("SELECT task_id, status FROM test_tasks").fetchall())
        assert got == {code: expected for code, _, expected in rows}
        names = dict(conn.execute("SELECT task_id, name FROM test_tasks").fetchall())
        assert names["LEG-001"] == "legacy LEG-001"  # 既有数据未丢失 / 未被改写
    finally:
        conn.close()
