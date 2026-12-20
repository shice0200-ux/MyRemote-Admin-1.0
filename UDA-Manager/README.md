# UDA Manager v0.1.0
可运行的设备授权管理基础工程，包含 FastAPI 服务端、中文 Web 管理台、设备注册/心跳、授权撤销、任务队列、审计、Python Agent、Python SDK、Docker Compose 和中文文档。

## 本版本真实实现
- 管理员登录及 Bearer Token。
- 设备通过注册令牌注册，心跳更新在线状态。
- 管理后台查看真实注册设备、任务和审计记录。
- 创建固定白名单任务：health.check、agent.info、user.notify、clipboard.write。
- Agent 只执行前三类；剪切板任务明确返回 awaiting_approval，不会静默修改剪切板。
- 授权默认不授予；管理员只能撤销，不能伪造设备用户同意。
- SQLite 本地开发，PostgreSQL Docker 部署。

## 本版本未实现
生产级 MFA、设备证书、原生 Windows Service/安装包、Android APK、iOS IPA、WebRTC 远程桌面、键鼠控制、文件传输、原生剪切板交互、完整周期调度器。不得把这些未实现能力当成已交付。

## 本机运行
Python 3.11+：
```bash
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# Linux/macOS: source .venv/bin/activate
pip install -r backend/requirements.txt
# 设置 UDA_ADMIN_PASSWORD、UDA_JWT_SECRET、UDA_ENROLLMENT_TOKEN
uvicorn backend.app.main:app --host 127.0.0.1 --port 8080
```
打开 http://127.0.0.1:8080，Swagger 为 /docs。

## Docker
复制 .env.example 为 .env，修改所有密码和密钥，然后：
```bash
docker compose up --build -d
docker compose logs -f api
```

## Agent
```bash
pip install -r agent/requirements.txt
python agent/uda_agent.py --server http://127.0.0.1:8080 --enrollment-token YOUR_TOKEN --name WORK-PC-01
```
