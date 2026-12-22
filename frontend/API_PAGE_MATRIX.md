# 前端页面与后端 API 对应关系表（Phase 1.3）

说明：
- 所有真实请求经 `frontend/src/services/http.ts` 发出，统一附带 JWT Bearer 认证头；401 清除会话并回到登录页；403 显示权限不足；422 / 404 / 500 与网络异常均展示后端返回的 `detail` 或明确错误信息。
- 所有业务数据来自后端 `/api/v1`，前端不使用 `setState` 冒充持久化。

## 已接入真实 API 的页面

| 页面 | 文件 | 读取接口 | 写入 / 操作接口 | 主要返回字段 | 状态 |
|---|---|---|---|---|---|
| 登录 | `pages/LoginPage.tsx` + `contexts/AuthContext.tsx` | `GET /auth/me` | `POST /auth/login`；退出登录清除本地 JWT | `access_token`、`user{id,username,email,is_superuser,is_active,roles}` | 真实 JWT，已移除演示登录 |
| Dashboard | `pages/DashboardPage.tsx` | `GET /projects`、`GET /tasks`、`GET /evidence?limit=200`、`GET /events?limit=8`、`GET /health` | 无（仅导航与刷新） | 项目数、任务状态计数、证据数量与哈希状态、最近事件、待审批数（SUBMITTED） | 真实统计；防御/执行节点/AI 明确显示“尚未连接/未启用” |
| 测试项目管理 | `pages/ProjectsPage.tsx` | `GET /projects`、`GET /projects/{id}` | `POST /projects`、`PUT /projects/{id}`、`DELETE /projects/{id}` | `campaign_id`、`name`、`scope`、`status`、`created_by`、`created_at` | 真实 CRUD；有任务时删除后重新查询，显示后端归档结果 |
| 测试环境管理 | `pages/EnvironmentsPage.tsx` | `GET /environments`、`GET /environments/{id}` | `POST /environments`、`PUT /environments/{id}`（服务层）、`POST /environments/{id}/disable|enable`、`POST /environments/{id}/check`、`POST /environments/{id}/targets`、`PUT /environments/{id}/targets/{targetId}` | `status`、`isolation_level`、`authorization_status`、`isolation_verified`、`isolation_evidence`、`isolation_verified_at`、`latest_check`、目标 `verified_ips`/`verified_at` | 真实；明确区分“已创建 / 检查完成 / 检查通过 / 隔离证据验证通过” |
| 攻击模拟中心 | `pages/AttackSimulationPage.tsx` | `GET /scenarios`、`GET /scenarios/categories`、`GET /scenarios/{ref}`、`GET /tools` | `POST /scenarios`、`PUT /scenarios/{ref}`（仅超管） | `scenario_id`、`status`、`risk_level`、`authorization_requirement`、`allowed_tools` | 真实场景 API |
| 测试任务管理 | `pages/TasksPage.tsx` | `GET /tasks`、`GET /tasks/{ref}`、`GET /tasks/{ref}/events`、`GET /tasks/{ref}/executions`、`GET /tasks/{ref}/evidence`、`GET /tasks/{ref}/policy-evaluations`、`GET /tasks/{ref}/approvals`、`GET /events` | `POST /tasks`、`PUT /tasks/{ref}`、`POST /tasks/{ref}/submit|approve|reject|execute|pause|resume|cancel` | 任务状态、策略决策、执行记录、时间线、证据、策略评估、审批记录 | 真实；状态以后端返回为准 |
| 安全测试工具中心 | `pages/ToolRegistryPage.tsx` | `GET /tools`、`GET /tools/runners`、`GET /tools/{ref}`（服务层） | `PUT /tools/{ref}`（仅超管启停 / 参数） | `plugin_key`、`runnable`、`executor_available`、`environment_requirements`、`resource_limits` | 真实；不提供动态上传 / 任意脚本入口 |
| 测试证据中心 | `pages/EvidenceCenterPage.tsx` | `GET /evidence`、`GET /evidence/{ref}`（服务层）、`GET /evidence/{ref}/verify` | 下载 `GET /evidence/{ref}/download`（只读） | `evidence_id`、`task_id`、`data_type`、`file_hash`、`hash_verification_status`、`read_only` | 真实校验与下载；mismatch / 文件缺失清晰展示 |
| 策略与权限（Policy Center） | `pages/PolicyPage.tsx` | `GET /tasks`、`GET /tasks/{ref}/policy-evaluations` | `POST /tasks/{ref}/approve`、`POST /tasks/{ref}/reject`（仅超管） | `evaluation_id`、`stage`、`decision`、`checks`、`reasons`、待审批任务字段 | 真实评估与审批；策略规则 CRUD 标注“后续开发”，无规则开关 |
| 系统设置 | `pages/SettingsPage.tsx` | `GET /health` | 无 | 连接状态、数据库状态、API 基础地址 | 后端探测为真实；配置保存接口未提供并明确标注 |
| 通知中心（布局） | `layouts/AdminLayout.tsx` | `GET /events?limit=6` | 无 | 最近事件 `event_type`、`status`、`message`、`task_id` | 真实事件，已移除演示通知 |

## 尚未接入后端业务的页面（保留页面与导航）

统一使用 `components/ModuleStatusPage.tsx`，显示“尚未接入”和后端 API 缺口清单，不展示演示业务数据，不提供假写入入口。

| 页面 | 文件 | 状态 | 后端 API 缺口（供 Phase 1.4+） |
|---|---|---|---|
| 测试报告 Reports | `pages/ReportsPage.tsx` | 尚未接入 | 报告模型与 `GET/POST /reports`、`/reports/{id}/export` |
| 防御情报 Defense Intelligence | `pages/DefenseIntelligencePage.tsx` | 尚未接入 | UDA-Manager 只读客户端、防御产品/响应/攻防关联 API |
| 链接安全模拟 Link Simulation | `pages/LinkSimulationPage.tsx` | 尚未接入 | 链接/域名/测试页面/访问日志模型与 API、链接测试 Runner |
| 测试应用工厂 Test Application Factory | `pages/TestApplicationFactoryPage.tsx` | 尚未接入 | 应用模板、构建任务、产物存储与下载 API |
| 漏洞分析 Vulnerability Analysis | `pages/VulnerabilityAnalysisPage.tsx` | 尚未接入 | 漏洞模型、验证/复测 API、与任务证据关联 |
| 测试优化中心 Optimization Center | `pages/OptimizationCenterPage.tsx` | 尚未接入 | 覆盖率、优化建议、回归对比统计 API |
| 区块链与钱包安全 Blockchain & Wallet | `pages/BlockchainWalletPage.tsx` | 尚未接入 | 测试链、测试钱包、测试用例 API、钱包测试 Runner |

## 前端 Mock 清理情况

| 清理项 | 处理 |
|---|---|
| `frontend/src/mock/*.ts`（13 个文件） | 已全部删除，前端不再包含演示业务数据 |
| `frontend/src/hooks/useDemoAction.ts` | 已删除 |
| `frontend/src/types/index.ts`（旧 Mock 类型） | 已删除 |
| `AdminLayout` 演示通知 | 改为 `GET /events?limit=6` 真实最近事件 |
| Dashboard `demoDefenseResponses` | 已移除，改为“尚未连接 UDA-Manager” |
| PolicyPage `demoPolicies` / `demoApprovals` | 已移除，改为真实策略评估与任务审批 |
| 其余未接入页面 | 统一为 `ModuleStatusPage`“尚未接入”状态，无演示数据 |
