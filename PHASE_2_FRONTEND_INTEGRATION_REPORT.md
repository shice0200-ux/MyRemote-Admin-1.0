# Phase 2 前端真实接入报告（认证 + 项目管理）与部署前安全修复

- 日期：2026-12-20
- 范围：Phase 1 前端（保留全部 17 个页面与 UI 结构）接入已通过 HTTP 验证的后端认证与项目 CRUD；完成 3 项部署前安全修复；不进入 S4（任务/证据/报告等模块仍保持显式 Demo）
- 状态：**已完成并停止，等待验收**

---

## 1. 完成内容概览

| 类别 | 内容 | 状态 |
| --- | --- | --- |
| 认证 | 登录页改真实 `POST /api/v1/auth/login`，启动时 `GET /api/v1/auth/me` 校验身份，JWT 持久化，401 全局失效回登录页，移除 `demoLogin` / `art_demo_session` | 已完成 |
| 项目管理 | `ProjectsPage` 全量接入 `GET/POST/PUT/DELETE /api/v1/projects`，真实落库，权限不足显示后端真实错误，标注 Real | 已完成 |
| 总览 | `DashboardPage` 显示真实项目数量与当前项目（含失败降级提示），数据库状态取 `/health` 真实返回，其余模块显式 Demo | 已完成 |
| 安全 1 | 生成强 `SECRET_KEY`；非 `development/test` 环境遇弱密钥直接启动失败（`RuntimeError`） | 已完成 |
| 安全 2 | 轮换默认管理员口令（`admin123` 现返回 401）；`create_initial_admin.py` 强制密码必填、≥8 位、弱口令告警 | 已完成 |
| 安全 3 | CORS 收敛为显式来源列表（移除 `*`）；根 `.gitignore` 忽略 `backend/.env` 与 SQLite WAL/SHM 文件 | 已完成 |

---

## 2. 部署前安全修复明细

### 2.1 SECRET_KEY 强化与弱密钥启动拦截

- `backend/core/config.py`：新增 `CORS_ORIGINS`、`cors_origins_list`、`is_weak_secret_key`、`WEAK_SECRET_KEYS`；`FIRST_SUPERUSER_PASSWORD` 默认值改为空字符串（不再内置默认口令）。
- `backend/main.py`：当 `ENVIRONMENT` 不属于 `development` / `test` 时，若 `SECRET_KEY` 为弱密钥/默认值，启动阶段直接 `raise RuntimeError`，避免生产使用弱签名密钥。
- `backend/.env.example`：移除默认密码示例，补充强密钥生成方式与 `CORS_ORIGINS` 说明。
- `backend/.env`（已被 `.gitignore` 忽略，不入库）：已写入新生成的强 `SECRET_KEY`（长度 64+ 随机字符）。

### 2.2 默认管理员口令轮换

- 通过真实 API 完成管理员密码轮换（旧口令 `admin123` 现在返回 `401 用户名或密码错误`）。
- `backend/scripts/create_initial_admin.py`：密码改为必填参数，长度 < 8 拒绝创建，常见弱口令打印告警。
- 新密码仅保存在 `backend/.env` 的 `FIRST_SUPERUSER_PASSWORD`（已忽略提交），**本报告不记录任何口令与密钥**。

### 2.3 CORS 收敛与敏感文件保护

- `backend/main.py`：CORS 改为读取 `settings.cors_origins_list`，显式允许方法与请求头，不再使用 `allow_origins=["*"]`。
- 当前 `CORS_ORIGINS` 取值（非敏感）：`http://localhost:5173`、`http://127.0.0.1:5173`、`https://upgraded-potato-4q9qqgrggg6v3qggv-5173.app.github.dev`。
- 根目录新增 `.gitignore`：忽略 `backend/.env`、`*.db-shm`、`*.db-wal`。

---

## 3. 修改与新增文件清单

### 后端

| 文件 | 变更 |
| --- | --- |
| `backend/core/config.py` | 新增 `CORS_ORIGINS`、`cors_origins_list`、`is_weak_secret_key`、`WEAK_SECRET_KEYS`；默认管理员密码默认空 |
| `backend/main.py` | 弱 `SECRET_KEY` 启动拦截；CORS 改用显式来源列表 |
| `backend/.env.example` | 移除默认密码；补充强密钥与 CORS 说明 |
| `backend/scripts/create_initial_admin.py` | 密码必填、≥8 位、弱口令告警 |
| `backend/.env`（未入库） | 强 `SECRET_KEY`、新管理员口令、`CORS_ORIGINS` |

### 前端（新增）

| 文件 | 说明 |
| --- | --- |
| `frontend/src/types/api.ts` | 后端响应类型：`BackendUser`、`LoginResponse`、`ApiProject`、`ProjectScope`、创建/更新载荷 |
| `frontend/src/services/http.ts` | 统一请求层：Bearer 注入、`ApiError`、10s 超时、401 全局处理器、`art_auth_session` 存储（localStorage / sessionStorage） |
| `frontend/src/services/auth.ts` | `loginRequest`（`/auth/login`）、`fetchCurrentUser`（`/auth/me`） |
| `frontend/src/services/projects.ts` | 项目 CRUD 五个接口封装 |
| `frontend/src/utils/project.ts` | `scopeItems/scopeEnvironment/scopeOwner`、`formatDateTime`、`suggestCampaignId` |
| `frontend/src/components/DataSourceTag.tsx` | Real / Demo 数据来源标签 |
| `frontend/src/components/StatusTag.tsx`（修改） | 补充后端项目小写状态映射（attempted/executed/detected/blocked/received/failed） |

### 前端（修改）

| 文件 | 变更 |
| --- | --- |
| `frontend/src/contexts/AuthContext.tsx` | 重写：真实 `login`、`logout`、`refreshUser`、`initializing`；启动用 `/auth/me` 校验本地 token；401 全局登出；清理旧 `art_demo_session`；新增 `describeUserRole` |
| `frontend/src/contexts/BackendContext.tsx` | `BackendState` 增加真实 `database` 状态字段 |
| `frontend/src/services/api.ts` | 健康检查解析真实 `database` 字段；文案改为「已接入/未接入模块」语义；保留 `demoActionText` |
| `frontend/src/router/index.tsx` | `RequireAuth` 增加鉴权初始化等待（Spin），未登录跳转 `/login` 并记录来源 |
| `frontend/src/layouts/AdminLayout.tsx` | 顶栏与用户菜单展示真实用户名、邮箱、角色（`is_superuser`/`roles`）；退出登录清会话并跳 `/login` |
| `frontend/src/pages/LoginPage.tsx` | 真实登录；展示后端错误（401 / 连接失败 / 账户禁用）；移除演示登录提示与演示账号说明 |
| `frontend/src/pages/ProjectsPage.tsx` | 重写为真实 CRUD（列表/详情/创建/编辑/删除），字段映射与权限控制，错误与空态提示，Real 标签 |
| `frontend/src/pages/DashboardPage.tsx` | 真实项目数量与当前项目（加载中/失败/空态），数据库状态取真实健康检查，其余模块显式 Demo |
