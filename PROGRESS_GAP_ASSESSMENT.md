# AI Red Team 进度与差距评估文档（PROGRESS_GAP_ASSESSMENT）

## 1. 评估说明与结论

本评估基于当前 `main` 分支实际代码、数据库迁移、自动化测试与前端页面实现情况，而不是仅依据页面是否存在或文档规划。

当前项目状态：

- 项目已进入实现阶段，已具备可运行的后端、数据库迁移、认证、项目/环境/任务管理、Policy Engine、Executor、三个受限 HTTP Runner 与证据中心基础闭环；
- 三个内置 Runner 与执行核心已通过 GitHub Actions 验证（Phase 1.2.2：115 passed；Phase 1.2.3：新增预算测试与文档统一）；
- 前端已接入现有真实 API，演示 Mock 全部删除；多个业务中心仍仅有页面布局并标注“尚未接入”；
- 多执行节点、跨平台适配器、防御情报对接、AI 辅助优化与正式生产部署尚未实现。

评估分类定义：

- **已实现且测试通过**：代码、接口、必要测试存在并通过当前测试套件。
- **已实现但尚未完整验证**：代码已存在，但真实环境或完整链路尚未验证。
- **部分实现**：核心基础能力存在，但距离最终定义仍缺少关键业务能力。
- **仅有页面布局（尚未接入后端）**：前端页面存在并显示“尚未接入”状态与 API 缺口，但后端业务与真实数据链路未实现（不再展示演示数据）。
- **尚未实现**：没有对应后端模型、接口或实际业务逻辑。

## 2. 九大核心子系统评估

| 子系统 | 当前分类 | 实际实现情况 | 主要差距 |
|---|---|---|---|
| **Attack Simulation Center** | 部分实现 | 已有项目、环境、目标、场景、工具与任务管理；任务支持创建、提交、审批、暂停、恢复、取消、执行；已接入 Policy Engine、Executor 与三个受限 HTTP Runner（Web 安全、身份认证、数据完整性）；已有任务事件、执行记录、证据与策略评估查询接口；前端 AttackSimulationPage（场景）与 TasksPage 已接入真实 API。 | 尚未实现完整跨平台攻方能力库、Android/iOS/Windows 执行适配器、完整场景编排与多节点任务调度；攻击模拟业务流程尚未覆盖所有最终定义场景。 |
| **Defense Intelligence** | 仅有页面布局（尚未接入后端） | 前端 `DefenseIntelligencePage.tsx` 已改为“尚未接入”状态页并列出 API 缺口（演示 Mock 已删除）；后端尚无防御情报模型与接口。Dashboard 防御区域显示“尚未连接”。 | 缺少 UDA-Manager 只读 API 对接层、防御事件标准化、告警与拦截记录同步、攻防关联分析。UDA-Manager 保持独立项目，不得直接写入其数据库。 |
| **Link Simulation** | 仅有页面布局（尚未接入后端） | 前端 `LinkSimulationPage.tsx` 已改为“尚未接入”状态页（演示 Mock 已删除）；无后端链接、域名、访问日志模型与 API。 | 缺少测试链接创建、域名与 HTTPS/重定向检查、测试页面与访问记录、链接安全测试 Runner 与证据链。 |
| **Test Application Factory** | 仅有页面布局（尚未接入后端） | 前端 `TestApplicationFactoryPage.tsx` 已改为“尚未接入”状态页（演示 Mock 已删除）；无后端应用模板、构建、版本管理或下载记录实现。 | 缺少测试应用模板管理、版本管理、构建任务与产物存储，以及 Android/iOS/Windows 测试程序库落地。 |
| **Vulnerability Analysis** | 仅有页面布局（尚未接入后端） | 前端 `VulnerabilityAnalysisPage.tsx` 已改为“尚未接入”状态页（演示 Mock 已删除）；无后端漏洞模型、验证流程或报告 API。 | 缺少漏洞发现、验证、复现证据、严重性评估与报告生成流程；不能把扫描结果或模拟数据当作漏洞结论。 |
| **Tool Registry** | 已实现且测试通过 | 后端已有工具表与迁移种子（三个内置 Runner 工具）、工具列表/详情/更新/执行器列表 API；Policy Engine 检查工具登记、启用、场景允许列表与工具环境要求；前端 `ToolRegistryPage.tsx` 已接入真实 API；现有测试覆盖工具限制与执行器注册。 | 当前仅支持内置受控插件的基础登记与配置；尚未实现动态上传、远程工具接入与完整工具生命周期管理。 |
| **Evidence Center** | 已实现且测试通过 | 后端证据独立写盘，计算 SHA-256 并保存元数据；支持只读复核与下载；证据记录关联任务与 `execution_id`；Executor 在证据保存/复核失败时显式记录失败而不是静默成功；前端 `EvidenceCenterPage.tsx` 已接入真实 API；现有证据服务与 E2E 测试通过。 | 尚未实现跨平台原始事件采集、完整取证分析、证据导出报告与长期归档策略；高级证据关联分析待后续阶段。 |
| **Optimization Center** | 仅有页面布局（尚未接入后端） | 前端 `OptimizationCenterPage.tsx` 已改为“尚未接入”状态页（演示 Mock 已删除）；后端无覆盖率分析、回归对比或优化建议模型/API。 | 缺少历史结果统计、覆盖缺口分析、场景优先级、优化前后效果对比与回归建议生成。 |
| **Blockchain & Wallet Security** | 仅有页面布局（尚未接入后端） | 前端 `BlockchainWalletPage.tsx` 已改为“尚未接入”状态页（演示 Mock 已删除）；后端无钱包、链或测试交易模型/API。 | 缺少专用测试钱包、链权限验证、交易模拟、测试数据标记与证据采集能力。 |

## 3. 其他平台能力评估

| 能力 | 当前分类 | 说明 |
|---|---|---|
| 用户登录与 JWT 认证 | 已实现且测试通过 | `/auth/login`、`/auth/me`、注册与修改口令接口已实现；前端登录页已接入真实 API。 |
| 项目管理 | 已实现且测试通过 | 项目 CRUD、项目访问权限与授权信息检查已实现；前端项目页已接入真实 API。 |
| 环境管理与目标登记 | 已实现且测试通过 | 环境 CRUD、启停、目标登记/更新、真实环境检查、隔离证据与固定解析地址已实现；支持 `strict` / `isolated` 隔离级别与私有/回环网段校验；前端环境页已接入真实 API。 |
| 场景管理 | 已实现且测试通过 | 场景列表/分类/详情/创建/更新与种子场景迁移已实现；前端攻击模拟页面使用真实 API。 |
| Policy Engine | 已实现且测试通过 | 创建/提交/批准/执行四阶段策略评估、拒绝原因与策略评估记录已实现；策略拒绝时不创建执行记录、不启动 Runner。 |
| Executor 执行编排 | 已实现且测试通过 | 强制授权、执行记录、事件、任务状态流转、证据保存与失败处理、清理结果保存已实现；不把“发起请求”直接视为测试成功。 |
| 三个内置 Runner | 已实现且测试通过 | `web_security_runner`、`authz_runner`、`data_integrity_runner` 使用统一 `HttpBudget`；具备请求次数、超时、默认/系统最大响应大小、上传总大小、DNS/IP 固定、实际对端 IP 校验、HTTPS SNI/证书验证、禁止重定向与环境代理；统一 `guard → execute → cleanup`。 |
| HTTP 执行预算（Phase 1.2.3） | 已实现且测试通过 | `EXECUTION_MAX_RESPONSE_BYTES=65536` 统一默认上限；流式读取即超即断；上传文件在发起请求前按实际内容大小校验并限制总大小；流式输入有界读取；系统硬上限不可被工具或 Runner 配置突破。GitHub Actions CI `51150449017` 已通过（135 passed）。 |
| 数据库迁移与启动校验 | 已实现且测试通过 | Alembic 迁移 0001–0006；启动时校验数据库版本；测试通过临时 SQLite 从空库迁移到 head。 |
| 防御事件自动关联 | 尚未实现 | 尚未接入 UDA-Manager 防御事件，无法自动关联攻方执行与防御告警/拦截。 |
| 多执行节点与调度 | 尚未实现 | 仅有 `local-restricted` 与 Docker 节点开关级隔离证据校验；未实现节点注册、调度、健康检查与真实 Docker 隔离容器执行验证。 |
| 跨平台执行适配器 | 尚未实现 | Android、iOS、Windows 测试适配器与执行环境未实现。 |
| 自动报告与导出 | 仅有页面布局（尚未接入后端） | `ReportsPage.tsx` 已改为“尚未接入”状态页（演示 Mock 已删除）；后端无报告生成/导出 API。 |
| 前端完整业务集成（Phase 1.3） | 现有 API 已接入且测试通过 | 登录、Dashboard、项目、环境（含 `isolation_evidence` 与目标 `verified_ips`/`verified_at`）、场景、任务、工具、证据、Policy Center（真实策略评估与任务审批）已接入真实 API；`frontend/src/mock/` 全部删除；Reports、Defense Intelligence、Link Simulation、Test Application Factory、Vulnerability Analysis、Optimization Center、Blockchain & Wallet 统一为“尚未接入”状态页并列 API 缺口。`npm audit` 0 漏洞；前端 15 项 Vitest 通过。 |
| 真实浏览器 E2E | 尚未实现 / 未执行 | 尚无 Playwright 用例与真实浏览器执行记录；目前仅有后端 pytest E2E 与前端 Vitest。 |
| AI 辅助能力 | 尚未实现 | 本地 AI（llama.cpp / GGUF）为可选能力，未集成到后端或前端流程，也不是平台核心启动依赖；尚无 AI Test Planner、AI Security Analyst、防御分析或自动优化闭环。 |

## 4. 关键差距与风险

1. **业务完整度差距**：Reports、Defense Intelligence、Link Simulation、Test Application Factory、Vulnerability Analysis、Optimization Center、Blockchain & Wallet 仍只有页面布局与 API 缺口清单，不能按页面存在认定业务完成；前端已不再展示演示数据。
2. **跨平台能力缺失**：尚未建立 Android、iOS、Windows 适配器与对应测试程序库。
3. **防御侧闭环缺失**：UDA-Manager 保持独立，但只读防御情报对接、事件关联与攻防对比尚未实现。
4. **多节点与生产部署缺失**：当前执行环境以本机回环隔离验证与受限 HTTP 为主，未完成多执行节点注册、调度和真实 Docker 隔离容器实跑；根目录尚无正式部署编排与备份恢复流程。
5. **真实浏览器 E2E 覆盖不足**：现有测试覆盖后端 API、执行链路、前端服务与组件（Vitest 15 项）及构建，但 Playwright 真实浏览器端到端自动化尚未实现与执行；真实浏览器 UI 目视验证未执行。
6. **前端口径与历史文档**：`VERSION_HISTORY.md`、Phase 1.2.3 / 1.3 报告、里程碑、差距评估与部署基线文档已同步；后续每次阶段提交必须同步维护。

## 5. 下一阶段建议

1. **Phase 1.3 已完成现有 API 前端集成与 Mock 清理**（功能提交 `dd80b63a423a0e9c6fdec38c95958ba6faafa24c`，CI `51175187436`）。
2. **补充真实浏览器 E2E**（Playwright）：登录、项目、环境检查、任务审批与执行、证据校验下载；以及真实浏览器 UI 验证。
3. 继续推进多执行节点注册、调度与隔离部署验证。
4. 按最终定义逐步实现 Link Simulation、Test Application Factory、Vulnerability Analysis、Defense Intelligence、Optimization Center、Blockchain & Wallet Security。
5. 保持 AI 为可选能力，不在核心启动路径引入 AI 模型依赖。

## 6. 评估更新记录

| 日期 | 评估人 | 主要变更 |
|---|---|---|
| 2025-12-20 | AI Code Agent | 创建初版评估文档，当时按纯设计阶段记录。 |
| 2026-12-22 | Buffy（AI Coding Agent） | 根据 `main` 实际代码重新评估：项目已进入实现阶段，已具备后端、数据库迁移、认证与项目/环境/任务管理、Policy Engine、Executor、三个 Runner、证据中心与前端基础页面；更新九大子系统分类与 Phase 1.2.2 / 1.2.3 实际状态。 |
| 2026-12-22 | Buffy（AI Coding Agent） | Phase 1.3 完成后更新：修正 Phase 1.2.3 CI 等待描述；前端真实业务集成、Mock 清理、14 项前端测试、5 项后端新增测试、依赖漏洞修复、构建拆分与 CI 升级；剩余业务中心改为“仅有页面布局（尚未接入后端）”；新增真实浏览器 E2E 未完成项。 |

---

*本文档用于客观记录当前实现与最终定义的差距，不将设计文档、静态页面或演示数据视为已完成业务功能。*
