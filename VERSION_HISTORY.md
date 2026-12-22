# MyRemote-Admin-1.0 版本历史记录（VERSION_HISTORY）

本文档是项目版本历史的主要索引，记录每个开发阶段的基线、提交、验证结果与后续阶段。所有 Commit SHA 均保存完整值，不使用短 SHA。

## 版本记录规则

从 Phase 1.2.3 开始，后续每个开发阶段必须遵循以下规则：

1. 开发开始前确定 Git 基线 SHA。
2. 每个阶段必须有唯一阶段编号。
3. 每阶段必须新增或更新阶段报告。
4. 每阶段必须更新 `VERSION_HISTORY.md`。
5. 每阶段必须更新 `MILESTONE_PROGRESS.md`。
6. 每阶段必须更新 `PROGRESS_GAP_ASSESSMENT.md`。
7. 代码修改与文档修改必须一起提交。
8. 测试结果必须引用真实 GitHub Actions 运行记录。
9. 未通过验收的阶段不得标记为完成。
10. 不得覆盖历史版本记录。
11. 版本历史必须包含完整 Commit SHA，不得只保存短 SHA。

## 版本历史总表

| 版本编号 | 开发阶段 | Commit SHA（完整） | 提交日期 | 核心修改内容 | 修改文件范围 | 后端测试结果 | 前端构建结果 | GitHub Actions 链接 | 验收状态 | 后续阶段 |
|---|---|---|---|---|---|---|---|---|---|---|
| Phase 1.2.1 | 历史开发阶段 Runner 宽松配置（已废弃） | `73aa8ffe2cf06f60344315cb9ba949e4a418a7e1`（主提交；后续修正见 `505356ca0f626a1795c0bb24111cabd47c49cd1d`） | 2026-12-21 | 为开发阶段放宽 Runner、Policy Engine、Executor、环境检查限制；放松超时、请求次数、文件大小、隔离与授权校验。该宽松策略已被 Phase 1.2.2 取代。 | `backend/core/config.py`、`backend/services/environment_service.py`、`backend/services/policy_engine.py`、`backend/services/executor.py`、`backend/services/runners/base.py`、`PHASE_1_2_1_RUNNER_DEVELOPMENT_UNRESTRICTED_REPORT.md` | 历史阶段未形成当前严格验收记录（报告已标注部分测试预期需适配，且未运行 GitHub Actions 验收） | 未记录 | 无对应验收运行记录 | 已废弃：宽松配置不代表当前有效安全配置，已被 Phase 1.2.2 取代 | Phase 1.2.2 |
| Phase 1.2.2 | 后端执行核心稳定性与安全边界修复 | `b5c798a9bc255b25bb8ec3694d8e771221e40c77` | 2026-12-22 | 恢复严格 `environment_service` / `policy_engine` / `executor`；重写真实 `HttpBudget`（请求计数、真实 GET/POST/JSON/multipart、Bearer Token、超时、响应大小限制、禁止重定向与环境代理、客户端关闭）；恢复 DNS/IP 固定、实际对端 IP 校验与 HTTPS SNI/证书验证；统一 `guard → execute → cleanup` 生命周期并保留 `RunnerResult.cleanup`；Executor 恢复 Policy Engine 强制授权与 `policy_denied` 事件；移除失效的 `llama.cpp` gitlink；新增 16 项专项测试。 | 11 个文件：`.gitignore`、`backend/core/config.py`、`backend/services/environment_service.py`、`backend/services/executor.py`、`backend/services/policy_engine.py`、`backend/services/runners/authz.py`、`backend/services/runners/base.py`、`backend/services/runners/data_integrity.py`、`backend/services/runners/web_security.py`、`backend/tests/test_phase_1_2_2_hardening.py`、`llama.cpp`（gitlink 移除） | **115 passed, 0 failed**（GitHub Actions 实测） | **Build passed**（`npm ci && npm run build`） | [运行 51135228118](https://github.com/shice0200-ux/MyRemote-Admin-1.0/actions/runs/51135228118) | 已通过：必需 Job（Backend tests、Frontend type-check and build）全部成功 | Phase 1.2.3 |
| Phase 1.2.3 | HTTP 执行预算完善与项目版本文档统一 | `42a243dbf47f7870b3720cc7f263943de2846388` | 2026-12-22 | 新增 `EXECUTION_MAX_RESPONSE_BYTES`（默认 65536）统一响应上限；`HttpBudget` 默认响应限制、系统硬上限钳制、流式响应读取与超限即断、上传文件总大小与流有界读取预检；三个内置 Runner 统一预算参数；Executor 证据保存失败显式降级记录并补齐执行关联字段；新增 20 项专项测试；建立版本历史、Phase 1.2.2 报告，更新里程碑、差距分析、Phase 1.2.1 过时标注与部署基线文档。 | 14 个文件：`backend/core/config.py`、`backend/services/runners/base.py`、`backend/services/runners/web_security.py`、`backend/services/runners/authz.py`、`backend/services/runners/data_integrity.py`、`backend/services/executor.py`、`backend/tests/factories.py`、`backend/tests/test_phase_1_2_3_budget.py`（新增）、`VERSION_HISTORY.md`（新增）、`PHASE_1_2_2_EXECUTION_CORE_HARDENING_REPORT.md`（新增）、`PHASE_1_2_1_RUNNER_DEVELOPMENT_UNRESTRICTED_REPORT.md`、`MILESTONE_PROGRESS.md`、`PROGRESS_GAP_ASSESSMENT.md`、`项目部署核心.md` | **135 passed, 0 failed**（GitHub Actions 实测：135 passed, 1 warning in 79.76s） | **Build passed**（`npm ci && npm run build`） | [运行 51150449017](https://github.com/shice0200-ux/MyRemote-Admin-1.0/actions/runs/51150449017) | 已通过：Backend tests (pytest) 与 Frontend type-check and build 全部成功 | Phase 1.3（前端与后端真实业务集成） |

## 说明

- Phase 1.2.1 为历史宽松配置阶段，其报告文件 `PHASE_1_2_1_RUNNER_DEVELOPMENT_UNRESTRICTED_REPORT.md` 顶部已增加醒目的过时说明，原始内容保留。
- Phase 1.2.2 的详细记录见 `PHASE_1_2_2_EXECUTION_CORE_HARDENING_REPORT.md`。
- 当前有效安全基线以 `main` 最新代码为准：`backend/core/config.py`、`backend/services/environment_service.py`、`backend/services/policy_engine.py`、`backend/services/executor.py` 与 `backend/services/runners/`。
